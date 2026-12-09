import * as THREE from 'three';

export const palette = {
  maroon: '#5C1116', crimson: '#9E1B1E', ruby: '#C9302C', tan: '#E8C07D',
  vermilion: '#D94E1F', amber: '#FF9F1C', gold: '#FFE66D', ivory: '#FFF8E7',
  brass: '#E5B94C', mouth: '#3A0A0E',
};

const materials = new Map();
const outlines = new WeakMap();
const edgeMaterial = new THREE.LineBasicMaterial({
  color: '#3A0A0E', transparent: true, opacity: 0.35, depthWrite: false,
});
const axisY = new THREE.Vector3(0, 1, 0);
export const vector = value => new THREE.Vector3(...value);

export function group(parent, name, position = [0, 0, 0]) {
  const node = new THREE.Group();
  node.name = name;
  node.position.set(...position);
  parent?.add(node);
  return node;
}

export function surface(parent, name, geometry, paint, {
  glow = 0, edges = false, stud = false, doubleSided = false, skinned = false,
} = {}) {
  const color = palette[paint] ?? paint;
  const key = `${color}/${glow}/${doubleSided}`;
  if (!materials.has(key)) {
    materials.set(key, new THREE.MeshStandardMaterial({
      color, roughness: 0.65, metalness: 0.05, flatShading: true,
      side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
      emissive: glow ? color : 0, emissiveIntensity: glow,
    }));
  }
  const Mesh = skinned ? THREE.SkinnedMesh : THREE.Mesh;
  const mesh = new Mesh(geometry, materials.get(key));
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = !glow;
  mesh.userData.stud = stud;
  if (edges) addEdges(mesh, geometry);
  parent.add(mesh);
  return mesh;
}

export function addEdges(parent, geometry) {
  if (!outlines.has(geometry)) outlines.set(geometry, new THREE.EdgesGeometry(geometry, 28));
  const line = new THREE.LineSegments(outlines.get(geometry), edgeMaterial);
  line.userData.edge = true;
  parent.add(line);
}

export function createBeveledExtrude(points, depth, bevel) {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  points.slice(1).forEach(point => shape.lineTo(...point));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, steps: 1, bevelEnabled: true,
    bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1,
  });
  geometry.translate(0, 0, -depth / 2 + bevel);
  if (depth > 2 * bevel) return geometry;
  // The two chamfers meet at the center. The coincident side-wall strip has zero area.
  const source = geometry.getAttribute('position');
  const vertices = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < source.count; i += 3) {
    a.fromBufferAttribute(source, i);
    b.fromBufferAttribute(source, i + 1).sub(a);
    c.fromBufferAttribute(source, i + 2).sub(a);
    if (b.cross(c).lengthSq() > 1e-12) vertices.push(i, i + 1, i + 2);
  }
  for (const name of ['position', 'normal', 'uv']) {
    const attribute = geometry.getAttribute(name);
    const values = vertices.flatMap(index => Array.from(
      attribute.array.subarray(index * attribute.itemSize, (index + 1) * attribute.itemSize),
    ));
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, attribute.itemSize));
  }
  geometry.clearGroups();
  return geometry;
}

export function createBeveledBlock(w, h, d, bevel) {
  const x = w / 2 - bevel;
  const y = h / 2 - bevel;
  return createBeveledExtrude([[-x, -y], [x, -y], [x, y], [-x, y]], d, bevel);
}

export function facetedGeometry(points, triangles) {
  const position = triangles.flatMap(face => face.flatMap(index => points[index]));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Join corresponding points on each ring, then close the ends with triangle fans.
function closedRings(rings) {
  const sides = rings[0].length;
  const faces = [];
  const pointed = ring => ring.every(point => point.every((value, axis) => Math.abs(value - ring[0][axis]) < 0.000001));
  for (let ring = 0; ring < rings.length - 1; ring++) {
    const fromPoint = pointed(rings[ring]);
    const toPoint = pointed(rings[ring + 1]);
    for (let side = 0; side < sides; side++) {
      const a = ring * sides + side;
      const b = ring * sides + (side + 1) % sides;
      if (!fromPoint) faces.push([a, b, b + sides]);
      if (!toPoint) faces.push([a, b + sides, a + sides]);
    }
  }
  const last = (rings.length - 1) * sides;
  for (let side = 1; side < sides - 1; side++) {
    if (!pointed(rings[0])) faces.push([0, side + 1, side]);
    if (!pointed(rings.at(-1))) faces.push([last, last + side, last + side + 1]);
  }
  return facetedGeometry(rings.flat(), faces);
}

// Sections are [x, y, z, half-width, half-depth]. The local cross-section follows the curve.
export function loft(sections, sides = 8, widthAxis = [1, 0, 0], phase = sides % 2 ? Math.PI / 2 : Math.PI / sides) {
  const centers = sections.map(section => vector(section.slice(0, 3)));
  const rings = sections.map(([, , , width, depth], index) => {
    if (width <= 0.015 && depth <= 0.015) return Array.from({ length: sides }, () => centers[index].toArray());
    const tangent = centers[Math.min(index + 1, centers.length - 1)].clone()
      .sub(centers[Math.max(index - 1, 0)]).normalize();
    const u = vector(widthAxis).addScaledVector(tangent, -vector(widthAxis).dot(tangent)).normalize();
    const v = new THREE.Vector3().crossVectors(tangent, u);
    return Array.from({ length: sides }, (_, side) => {
      const angle = side * Math.PI * 2 / sides + phase;
      return centers[index].clone()
        .addScaledVector(u, width * Math.cos(angle)).addScaledVector(v, depth * Math.sin(angle)).toArray();
    });
  });
  return closedRings(rings);
}

export function sculpt(parent, name, sections, paint, sides = 8, widthAxis, glow = 0) {
  return surface(parent, name, loft(sections, sides, widthAxis), paint, { edges: !glow, glow });
}

export function block(parent, name, size, bevel, paint, at, rotation = [0, 0, 0], glow = 0) {
  const mesh = surface(parent, name, createBeveledBlock(...size, bevel), paint, { edges: !glow, glow });
  mesh.position.set(...at);
  mesh.rotation.set(...rotation);
  return mesh;
}

// The tapered underside of each eight-sided stud is seated inside its host surface.
const studCylinder = new THREE.CylinderGeometry(1, 0, 1, 8, 1, true);
const studPoints = Array.from({ length: 9 }, (_, i) =>
  new THREE.Vector3().fromBufferAttribute(studCylinder.attributes.position, i).toArray());
studPoints[8] = [0, -0.5, 0];
const studFaces = Array.from({ length: 8 }, (_, i) => [i, 8, (i + 1) % 8]);
for (let i = 1; i < 7; i++) studFaces.push([0, i, i + 1]);
const studGeometry = facetedGeometry(studPoints, studFaces);
studCylinder.dispose();
export function stud(parent, name, position, normal, radius, height, paint = 'ruby', glow = 0) {
  const mesh = surface(parent, name, studGeometry, paint, { edges: !glow, glow, stud: true });
  mesh.position.set(...position);
  mesh.scale.set(radius, height, radius);
  mesh.quaternion.setFromUnitVectors(axisY, vector(normal).normalize());
  return mesh;
}

export function spike(parent, name, base, tip, radius, paint, sides = 4) {
  const mesh = surface(parent, name, new THREE.ConeGeometry(radius, 1, sides, 1, true), paint, { edges: paint !== 'ivory' });
  const direction = vector(tip).sub(vector(base));
  mesh.position.copy(vector(base).addScaledVector(direction, 0.5));
  mesh.quaternion.setFromUnitVectors(axisY, direction.clone().normalize());
  mesh.scale.y = direction.length();
  return mesh;
}

export function haloGeometry(radius) {
  const profile = [[1.018, -0.075], [1.128, -0.075], [1.158, -0.044],
    [1.158, 0.044], [1.128, 0.075], [1.018, 0.075]];
  const points = [];
  const faces = [];
  for (const [r, y] of profile) {
    for (let side = 0; side < 8; side++) {
      const angle = side * Math.PI / 4;
      points.push([radius * r * Math.cos(angle), y, radius * r * Math.sin(angle)]);
    }
  }
  profile.forEach((_, ring) => {
    for (let side = 0; side < 8; side++) {
      const a = ring * 8 + side;
      const b = ring * 8 + (side + 1) % 8;
      const c = (a + 8) % points.length;
      const d = (b + 8) % points.length;
      faces.push([a, d, b], [a, c, d]);
    }
  });
  return facetedGeometry(points, faces);
}
