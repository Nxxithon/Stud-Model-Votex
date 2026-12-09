import * as THREE from 'three';
import { addEdges, block, createBeveledExtrude, facetedGeometry, group, sculpt, stud, surface, vector } from './geometry.js';
import { buildWingAnatomy } from './wing-anatomy.js';

const frameGold = '#E8C44C';
const ivoryLight = new THREE.Color('#FFF8E7');
const flightFeathering = new THREE.Quaternion();
const sockets = [[0.96, 0.31, 0.02], [0.96, -0.32, -0.14]];
const upperBlades = [
  [[1.04, 1.46, -0.59], [3.86, 2.57, -1.79], 0.61],
  [[1.01, 1.34, -0.63], [3.73, 1.67, -1.65], 0.63],
  [[0.89, 1.16, -0.56], [3.39, 0.78, -1.57], 0.65],
  [[0.76, 0.92, -0.46], [2.79, 0.13, -1.45], 0.64],
  [[0.59, 0.68, -0.37], [2.02, -0.28, -1.22], 0.58],
  [[0.36, 0.43, -0.23], [1.23, -0.49, -0.88], 0.48],
];
const lowerBlades = [
  [[1.06, -0.055, -0.59], [2.93, -0.94, -1.52], 0.54],
  [[0.87, -0.07, -0.49], [2.37, -1.38, -1.37], 0.55],
  [[0.69, -0.16, -0.38], [1.75, -1.55, -1.23], 0.55],
  [[0.46, -0.14, -0.25], [1.13, -1.47, -1.00], 0.48],
  [[0.24, -0.09, -0.18], [0.62, -1.13, -0.82], 0.43],
];

const mirror = ([x, y, z], side) => [x * side, y, z];
const radians = THREE.MathUtils.degToRad;

function beveledPart(parent, name, profile, side, bevel, paint, depthAt = () => 0) {
  const geometry = createBeveledExtrude(profile.map(([x, y]) => [x * side, y]), bevel * 2, bevel);
  const points = geometry.getAttribute('position');
  for (let i = 0; i < points.count; i++) points.setZ(i, points.getZ(i) + depthAt(points.getX(i) * side, points.getY(i)));
  geometry.computeVertexNormals();
  return surface(parent, name, geometry, paint, { edges: true });
}

function makeBlade(parent, name, start, end, width, side, short = null, organic = false) {
  const node = group(parent, name, mirror(start, side));
  const direction = vector(end).sub(vector(start));
  const normal = organic ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  const across = new THREE.Vector3().crossVectors(normal, direction).normalize();
  const point = (length, offset, z = 0) => mirror(direction.clone().multiplyScalar(length)
    .addScaledVector(across, offset * width).addScaledVector(normal, z).toArray(), side);
  const thickness = width * 0.19;
  const points = short
    ? [point(0, 0), point(0.45, 0.45), point(1, -0.04), point(0.63, -0.47),
      point(0.61, 0.01, thickness), point(0.64, 0, -thickness)]
    : [point(0, 0), point(0.24, 0.43), point(0.70, 0.48), point(1, 0.015),
      point(0.65, -0.52), point(0.22, -0.32), point(0.47, 0.035, thickness), point(0.49, 0, -thickness * 0.84)];
  const count = short ? 4 : 6;
  const colors = new Map();
  const faces = [];
  for (const front of [true, false]) {
    const ridge = front ? count : count + 1;
    const flip = front === (side > 0);
    const emberPalette = { crimson: 'crimson', ruby: 'ruby', vermilion: 'ruby', amber: 'vermilion', gold: 'amber' };
    const face = (a, b, c, color) => {
      const paint = organic ? emberPalette[color] : color;
      const triangle = flip ? [a, c, b] : [a, b, c];
      if (!colors.has(paint)) colors.set(paint, []);
      colors.get(paint).push(triangle);
      faces.push(triangle);
    };
    if (short) {
      for (let i = 0; i < count; i++) {
        face(ridge, i, (i + 1) % count, ['crimson', 'ruby', short, 'ruby'][i]);
      }
    } else {
      const inner = points.length;
      // Split the ridge toward its tip so the seam runs through the blade on both faces.
      points.push(vector(points[ridge]).lerp(vector(points[3]), 0.48).toArray());
      face(ridge, 0, 1, 'vermilion');
      face(ridge, 1, 2, 'amber');
      face(ridge, 2, inner, 'gold');
      face(inner, 2, 3, 'ruby');
      face(ridge, inner, 4, 'amber');
      face(inner, 3, 4, 'vermilion');
      face(ridge, 4, 5, 'vermilion');
      face(ridge, 5, 0, 'crimson');
    }
  }
  const glow = { vermilion: 0.25, amber: 0.32, gold: 0.42, ivory: 0.45 };
  for (const [paint, triangles] of colors) {
    const mesh = surface(node, `Facet_${paint}`, facetedGeometry(points, triangles), paint, { glow: glow[paint] ?? 0 });
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.userData.flame = glow[paint] ?? 0;
  }
  const outline = facetedGeometry(points, faces);
  addEdges(node, outline);
  outline.dispose();
  return node;
}

function mount(root, side) {
  const bracket = group(root, `Bracket_${side < 0 ? 'Left' : 'Right'}`, mirror([0.95, 0, -0.025], side));
  beveledPart(bracket, 'Beveled_Socket_Plate', [[-0.14, -0.35], [0.14, -0.35], [0.14, 0.35], [-0.14, 0.35]],
    side, 0.065, 'gold');
  for (const [i, y] of [-0.22, 0.22].entries()) {
    stud(bracket, `Socket_Stud_${i + 1}`, [0, y, 0.072], [0, 0, 1], 0.07, 0.05, frameGold);
  }
  for (const [i, [, y, z]] of sockets.entries()) {
    const axle = surface(bracket, i === 0 ? 'Upper_Socket_Axle' : 'Lower_Socket_Axle',
      new THREE.OctahedronGeometry(1), 'maroon', { edges: true });
    axle.position.set(0.04 * side, y, z - 0.11);
    axle.scale.set(0.17, 0.13, 0.115);
  }
  return bracket;
}

function buildFrame(wing, side, lower) {
  if (lower) {
    beveledPart(wing, 'Frame_LowerArch', [
      [0, 0.05], [0.54, -0.095], [1.16, 0.075], [1.88, -0.36],
      [0.55, -0.22], [0, -0.09],
    ], side, 0.043, frameGold, x => -0.48 * x);
    for (const [i, [x, y]] of [[0.54, -0.146], [1.17, -0.019]].entries()) {
      stud(wing, `Arch_Stud_${i + 1}`, mirror([x, y, -0.48 * x + 0.048], side),
        mirror([0.42, 0, 1], side), 0.065, 0.043, 'gold');
    }
    return null;
  }
  const depth = x => -0.58 * x;
  beveledPart(wing, 'Frame_UpperArm', [
    [0, 0.08], [0.57, 0.50], [0.96, 1.49], [1.09, 1.43], [0.02, -0.08],
  ], side, 0.066, frameGold, depth);
  const elbow = group(wing, 'Elbow_DiamondGem', mirror([1.00, 1.43, depth(1.00)], side));
  beveledPart(elbow, 'Beveled_Diamond_Boss',
    [[0, -0.20], [0.19, 0], [0, 0.22], [-0.19, 0]], side, 0.060, 'gold').position.z = 0.162;
  beveledPart(elbow, 'Frame_Forearm', [
    [0.02, 0.075], [1.58, 0.78], [1.44, 0.53], [0.02, -0.147],
  ], side, 0.052, frameGold, x => -0.42 * x + 0.13);
  const normals = mirror([0.39, 0.13, 1], side);
  for (const [i, [x, y]] of [[0.34, 0.26], [0.68, 0.54]].entries()) {
    stud(wing, `UpperArm_Stud_${i + 1}`, mirror([x, y, depth(x) + 0.064], side), normals, 0.059, 0.043, 'gold');
  }
  for (const [i, [x, y]] of [[0.49, 0.176], [0.99, 0.415]].entries()) {
    stud(elbow, `Forearm_Stud_${i + 1}`, mirror([x, y, -0.42 * x + 0.184], side), normals, 0.056, 0.043, 'gold');
  }
  return elbow;
}

function attachScapularMuscle(wing, lower, side) {
  const profile = lower
    ? [[-0.24, -0.08, 0.085, 0.20, 0.23], [0.10, -0.06, -0.06, 0.225, 0.22],
      [0.55, -0.15, -0.26, 0.059, 0.064]]
    : [[-0.25, -0.09, 0.12, 0.22, 0.25], [0.08, 0.055, -0.035, 0.265, 0.25],
      [0.40, 0.31, -0.23, 0.17, 0.155], [0.69, 0.52, -0.40, 0.08, 0.078]];
  return sculpt(wing, 'Scapular_Muscle', profile.map(([x, y, z, height, depth]) =>
    [x * side, y, z, height, depth]), 'crimson', 5, [0, 1, 0]);
}

function buildWing(parent, lower, side, organic, mounted) {
  const root = group(parent, `Wing_${lower ? 'Lower' : 'Upper'}${side < 0 ? 'Left' : 'Right'}`,
    mirror(sockets[Number(lower)], side));
  const anatomy = organic ? buildWingAnatomy(root, side, lower) : null;
  const elbow = anatomy?.wrist ?? buildFrame(root, side, lower);
  if (!organic && mounted) {
    const spanScale = lower ? 1.20 : 1.24;
    root.scale.setScalar(spanScale);
    // Preserve the fitted shoulder volume while the rest of the wing scales from its root.
    const muscle = attachScapularMuscle(root, lower, side);
    muscle.scale.setScalar((lower ? 0.98 : 0.92) / spanScale);
  }
  const restTilt = mounted && !organic ? (lower ? 5 : -30) : 0;
  const restPitch = mounted && !organic ? 12 : 0;
  const row = group(root, lower ? 'FeatherArray_Lower' : 'FeatherArray_Upper');
  const primaryRow = group(row, 'Primary_Outer_Row');
  const covertRow = organic ? null : group(row, 'Secondary_Inner_Glow_Row');
  const hingePosition = elbow?.position.toArray() ?? mirror([1.16, -0.025, -0.54], side);
  const primaryHinge = group(primaryRow, 'Outer_Primary_Hinge', hingePosition);
  const covertHinge = covertRow && group(covertRow, 'Outer_Covert_Hinge', hingePosition);
  const hinges = [elbow, primaryHinge, covertHinge].filter(Boolean);
  const blades = anatomy?.flameBlades ?? (lower ? lowerBlades : upperBlades);
  const primaries = blades.map(([start, end, width], i) =>
    makeBlade(primaryRow, `Primary_${i + 1}`, start, end, width, side, null, organic));
  const coverts = organic ? [] : blades.slice(0, 5).map(([start, end, width], i) => {
    const top = vector(start).lerp(vector(end), lower ? 0.56 : 0.52).toArray();
    const depth = lower ? 0.102 : 0.128;
    return makeBlade(covertRow, `Covert_${i + 1}`, [start[0] - 0.09, start[1], start[2] + depth],
      [top[0], top[1] - (lower ? 0.09 : 0.12), top[2] + depth], width * 0.78, side, i % 2 ? 'gold' : 'amber');
  });
  const outerCount = organic ? primaries.length : lower ? 2 : 3;
  for (const [hinge, feathers] of [[primaryHinge, primaries], [covertHinge, coverts]]) {
    for (const blade of feathers.slice(0, outerCount)) {
      hinge.add(blade);
      blade.position.sub(hinge.position);
    }
  }
  const leadingSpan = vector(mirror(blades[0][1], side));
  const tip = leadingSpan.clone().sub(primaryHinge.position);
  const featherAxis = mounted && !organic ? leadingSpan.normalize() : null;
  return { root, hinges, primaries, coverts, lower, side, restTilt, restPitch, featherAxis, tip, primaryHinge };
}

export function createSeraphicWings({ organic = false, mounted = false } = {}) {
  const root = group(null, 'SeraphicWingsRoot');
  const brackets = organic || mounted ? [] : [-1, 1].map(side => mount(root, side));
  const wings = [false, true].flatMap(lower => [-1, 1].map(side => buildWing(root, lower, side, organic, mounted)));
  const materials = new Map();
  root.traverse(node => {
    if (!node.userData.flame) return;
    let entry = materials.get(node.material);
    if (!entry) {
      entry = { material: node.material.clone(), intensity: node.userData.flame };
      materials.set(node.material, entry);
    }
    node.material = entry.material;
  });
  const pieces = [...brackets, ...wings.map(wing => wing.root)].map(node => ({ node, rest: node.position.clone() }));
  return { root, brackets, wings, pieces, mounted, glowMaterials: [...materials.values()] };
}

export const wingFrames = [
  { label: 'Rest / Primed', lift: 0, lower: 0, sweep: 0, feather: 0, flare: 0 },
  { label: 'Upstroke / Initiation', lift: 17, lower: 13, sweep: 13, feather: -6, flare: 0.12 },
  { label: 'Max Extension', lift: 9, lower: -4, sweep: -11, feather: 9, flare: 0 },
  { label: 'Downstroke Power', lift: -29, lower: -17, sweep: 7, feather: -9, flare: 0 },
  { label: 'Inferno Flare / Discharge', lift: 13, lower: -10, sweep: -17, feather: 8, flare: 1 },
  { label: 'Recovery / Sweep', lift: -7, lower: 7, sweep: 15, feather: -3, flare: 0 },
];
export const wingLoopDuration = 3.6;
export const flightBeatDuration = 1.10;
const powerStrokePortion = 0.37;
const toUnit = phase => THREE.MathUtils.euclideanModulo(phase, 1);

function cycleAt(time, delay = 0) {
  const offset = toUnit(time - delay) * wingFrames.length;
  const index = Math.floor(offset);
  const from = wingFrames[index];
  const to = wingFrames[(index + 1) % wingFrames.length];
  const t = THREE.MathUtils.smoothstep(offset - index, 0, 1);
  return Object.fromEntries(['lift', 'lower', 'sweep', 'feather', 'flare'].map(key =>
    [key, THREE.MathUtils.lerp(from[key], to[key], t)]));
}

function positionPieces(rig, explode) {
  for (const { node, rest } of rig.pieces) {
    const side = Math.sign(rest.x);
    const isBracket = rig.brackets.includes(node);
    const lower = rest.y < 0;
    node.position.set(rest.x + side * explode * (isBracket ? -0.37 : 0.96),
      rest.y + (isBracket ? 0 : explode * (lower ? -1.10 : 0.75)), rest.z + explode * (isBracket ? 0.72 : 0));
  }
}

function lightFeathers(rig, charge) {
  rig.glowMaterials.forEach(({ material, intensity }) => {
    material.emissiveIntensity = intensity + (0.75 - intensity) * charge;
    material.emissive.copy(material.color).lerp(ivoryLight, charge * 0.40);
  });
}

export function poseWings(rig, { phase = 0, frame, staticPose = false, strength = 1, flare, explode = 0 } = {}) {
  const state = staticPose ? wingFrames[0] : frame === undefined ? cycleAt(phase) : wingFrames[frame];
  const charge = flare ?? state.flare;
  const lagged = Array.from({ length: 6 }, (_, i) => staticPose || frame !== undefined ? state : cycleAt(phase, i * 0.017));
  positionPieces(rig, explode);
  rig.wings.forEach(wing => {
    const { root, hinges, primaries, coverts, lower, side, restTilt, restPitch } = wing;
    root.rotation.set(radians(restPitch + strength * state.sweep * (lower ? 0.19 : -0.23)),
      side * strength * radians(state.sweep), side * radians(restTilt + strength * (lower ? state.lower : state.lift)),
      restPitch ? 'ZYX' : 'XYZ');
    for (const hinge of hinges) hinge.rotation.set(0, 0, side * strength * radians(state.feather * 0.25));
    [...primaries, ...coverts].forEach((blade, i) => {
      const lag = lagged[i % primaries.length];
      const fan = (i % primaries.length - 1.7) / primaries.length;
      blade.rotation.y = side * strength * radians(lag.sweep * fan * 0.48);
      blade.rotation.z = side * strength * radians(lag.feather * fan);
      const isCovert = i >= primaries.length;
      blade.scale.setScalar(isCovert ? 1 + 0.10 * charge : 1);
    });
  });
  lightFeathers(rig, charge);
  return charge;
}

function strokeLift(phase) {
  if (phase < powerStrokePortion) return Math.cos(Math.PI * phase / powerStrokePortion);
  return -Math.cos(Math.PI * (phase - powerStrokePortion) / (1 - powerStrokePortion));
}

export function poseFlightWings(rig, phase, { amplitude = 1, explode = 0, cruise = false } = {}) {
  positionPieces(rig, explode);
  for (const { root, hinges, primaries, coverts, lower, side, restTilt, restPitch, featherAxis } of rig.wings) {
    const beat = toUnit(phase - (lower ? 0.10 : 0));
    const lift = strokeLift(beat);
    const afterShoulder = strokeLift(toUnit(beat - 0.065));
    const recovery = beat > powerStrokePortion
      ? Math.sin(Math.PI * (beat - powerStrokePortion) / (1 - powerStrokePortion))
      : 0;
    // Power comes from the front-to-back shoulder axis. The wrist trails it and folds on recovery.
    const stroke = rig.mounted ? (lower ? 13 * lift - 5 : 24 * lift - 6)
      : (lower ? 16 * lift - 4 : 33 * lift - 9);
    root.rotation.set(radians(restPitch + amplitude * (-4 + 8 * recovery)),
      side * amplitude * radians(1.5 + 4 * recovery), side * radians(restTilt + amplitude * stroke), 'ZYX');
    if (cruise && featherAxis) {
      // Feather the fan around its own leading span without redirecting the power stroke.
      const feathering = (lower ? 37 : 40) + 4 * lift + 5 * recovery;
      root.quaternion.multiply(flightFeathering.setFromAxisAngle(featherAxis, side * radians(feathering)));
    }
    const flex = (afterShoulder - lift) * (rig.mounted ? 7 : lower ? 8 : 13);
    for (const hinge of hinges) {
      hinge.rotation.set(0, side * amplitude * radians((rig.mounted ? 8 : lower ? 7 : 12) * recovery),
        side * amplitude * radians(flex), 'ZYX');
    }
    for (const blades of [primaries, coverts]) {
      blades.forEach((blade, index) => {
        const fan = index / (blades.length - 1) - 0.5;
        blade.rotation.set(0, 0, side * amplitude * radians(fan * (1.8 * flex - 3 * recovery)));
        blade.scale.setScalar(1);
      });
    }
  }
  lightFeathers(rig, 0);
}

export function createWingSamples() {
  const samples = group(null, 'Sample_Feather_Blades');
  const colors = ['crimson', 'vermilion', 'amber', 'gold'];
  colors.forEach((color, index) => {
    const feather = makeBlade(samples, `Sample_${color}`, [0, 0, 0], [0.16, -1.10, -0.12], 0.29, 1, index === 0 ? 'ruby' : null);
    feather.position.x = (index - 1.5) * 0.51;
    feather.traverse(node => {
      if (!node.isMesh) return;
      node.material = node.material.clone();
      node.material.color.set({ crimson: '#9E1B1E', vermilion: '#D94E1F', amber: '#FF9F1C', gold: '#FFE66D' }[color]);
      node.material.emissive.copy(node.material.color);
      node.material.emissiveIntensity = [0, 0.25, 0.33, 0.42][index];
    });
  });
  return samples;
}

export function createWingSparks() {
  const root = group(null, 'Wing_Flare_Sparks');
  const particles = Array.from({ length: 12 }, (_, i) => {
    const size = 0.062 + 0.019 * (i % 3);
    return block(root, `Flare_Spark_${i + 1}`, [size, size * 1.42, size], size * 0.23,
      i % 3 === 0 ? 'ivory' : i % 3 === 1 ? 'gold' : 'amber', [0, 0, 0], [0, 0, 0], 0.45);
  });
  return { root, particles };
}

export function poseWingSparks(sparks, rig, charge, time) {
  sparks.root.visible = charge > 0.025;
  sparks.particles.forEach((particle, i) => {
    const wing = rig.wings[Math.floor(i / 3)];
    const phase = toUnit(time * 1.7 + (i % 3) / 3);
    const drift = 0.23 + phase * 0.78;
    particle.position.copy(wing.tip);
    particle.position.x += wing.side * drift;
    particle.position.y += (wing.lower ? -1 : 1) * drift * 0.43 + 0.11 * (i % 3);
    particle.position.z += drift * 0.40;
    wing.primaryHinge.localToWorld(particle.position);
    particle.rotation.set(phase * 6, phase * 3 + i, phase * 5 - i);
    particle.scale.setScalar(Math.max(0.0001, charge * Math.sin(Math.PI * phase) ** 0.65));
  });
}
