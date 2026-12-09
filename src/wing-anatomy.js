import * as THREE from 'three';
import { facetedGeometry, sculpt, stud, surface, vector } from './geometry.js';

const upper = {
  wrist: [1.42, 0.44, -0.65],
  rim: [[3.94, 0.92, -1.59], [3.58, 0.11, -2.31], [2.87, -0.35, -2.73],
    [2.00, -0.68, -2.68], [1.30, -0.78, -2.37], [0.60, -0.50, -1.82], [-0.19, -0.19, -0.68]],
  rootWeb: [-0.22, -0.13, 0.10],
  flame: [[0, 0.39, 0.46], [1, 0.53, 0.47], [2, 0.61, 0.43], [3, 0.66, 0.35]],
};

const lower = {
  wrist: [1.02, 0.04, -0.51],
  rim: [[2.83, -0.26, -1.41], [2.37, -0.68, -1.96], [1.74, -0.83, -2.03],
    [1.13, -0.80, -1.77], [0.51, -0.61, -1.30], [-0.15, -0.15, -0.48]],
  rootWeb: [-0.23, -0.09, 0.12],
  flame: [[0, 0.45, 0.37], [1, 0.56, 0.36], [2, 0.64, 0.31]],
};

const mirror = ([x, y, z], side) => [side * x, y, z];
const along = (a, b, t) => vector(a).lerp(vector(b), t);

function createMembrane(wing, shoulder, wrist, layout, side) {
  const { rim, rootWeb } = layout;
  const palm = layout.wrist;
  const points = [palm, ...rim, rootWeb];
  const panels = [];
  const folds = [];
  for (let i = 0; i < rim.length - 1; i++) {
    const edge = along(rim[i], rim[i + 1], 0.50);
    // Scooped trailing edges and a shallow camber make one sail between the fingers.
    const scallop = edge.clone().lerp(vector(palm), i === rim.length - 2 ? 0.14 : 0.24);
    const center = vector(palm).lerp(scallop, 0.55);
    center.y -= 0.10;
    const a = i + 1;
    const b = i + 2;
    const crease = points.push(center.toArray()) - 1;
    const valley = points.push(scallop.toArray()) - 1;
    panels.push([0, a, crease], [crease, valley, b]);
    folds.push([a, valley, crease], [0, crease, b]);
  }
  panels.push([0, rim.length, rim.length + 1]);
  const worldPoints = points.map(point => mirror(point, side));
  const skeleton = new THREE.Skeleton([shoulder, wrist]);
  for (const [name, paint, faces] of [
    ['Wing_Membrane', '#C45547', panels], ['Membrane_Folds', '#A43A37', folds],
  ]) {
    const geometry = facetedGeometry(worldPoints, side < 0 ? faces.map(([a, b, c]) => [a, c, b]) : faces);
    const positions = geometry.getAttribute('position');
    const indices = [];
    const weights = [];
    for (let i = 0; i < positions.count; i++) {
      const outer = THREE.MathUtils.smoothstep(Math.abs(positions.getX(i)), palm[0] - 0.22, palm[0] + 0.67);
      indices.push(0, 1, 0, 0);
      weights.push(1 - outer, outer, 0, 0);
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    const membrane = surface(wing, name, geometry, paint, { doubleSided: true, skinned: true });
    membrane.frustumCulled = false;
    wing.updateWorldMatrix(true, true);
    membrane.bind(skeleton);
  }
}

export function buildWingAnatomy(wing, side, isLower) {
  const layout = isLower ? lower : upper;
  const { wrist: palm, rim } = layout;
  const shoulder = new THREE.Bone();
  shoulder.name = 'Wing_Shoulder_Bone';
  wing.add(shoulder);
  const wrist = new THREE.Bone();
  wrist.name = 'Wing_Wrist_Bone';
  wrist.position.set(...mirror(palm, side));
  shoulder.add(wrist);
  const proximal = isLower ? 0.73 : 1;
  sculpt(shoulder, 'Scapular_Muscle', [
    [...mirror([-0.25, -0.095, 0.135], side), 0.23 * proximal, 0.28 * proximal],
    [...mirror([0.11, 0.03, -0.07], side), 0.32 * proximal, 0.30 * proximal],
    [...mirror([0.56, isLower ? 0.04 : 0.22, -0.29], side), 0.19 * proximal, 0.17 * proximal],
    [...mirror(palm, side), 0.125 * proximal, 0.135 * proximal],
  ], 'crimson', 7, [0, 1, 0]);
  const relative = point => mirror(point.map((value, index) => value - palm[index]), side);
  const fingerCount = isLower ? 4 : 5;
  for (let i = 0; i < fingerCount; i++) {
    const tip = rim[i];
    const bend = along(palm, tip, i === 0 ? 0.48 : 0.54);
    bend.y += i === 0 ? 0.065 : 0.035;
    const radius = (i === 0 ? 0.12 : 0.079) * proximal;
    sculpt(wrist, i === 0 ? 'Leading_Wing_Tendon' : `Membrane_Finger_${i}`, [
      [0, 0, 0, radius, radius], [...relative(bend.toArray()), radius * 0.60, radius * 0.58],
      [...relative(tip), 0.008, 0.008],
    ], i === 0 ? 'crimson' : 'ruby', i === 0 ? 6 : 4, [0, 1, 0]);
  }
  for (const [i, offset] of [[0.13, 0.21, -0.00], [0.31, 0.22, -0.11]].slice(0, isLower ? 1 : 2).entries()) {
    stud(shoulder, `Shoulder_Scale_${i + 1}`, mirror(offset, side),
      mirror([0.26, 0.64, 0.71], side), 0.085 * proximal, 0.067 * proximal);
  }
  createMembrane(wing, shoulder, wrist, layout, side);
  const flameBlades = layout.flame.map(([index, start, width]) => {
    const tip = rim[index];
    const base = along(palm, tip, start);
    base.y += 0.044;
    const end = along(palm, tip, 1.035);
    end.y += 0.013;
    return [base.toArray(), end.toArray(), width];
  });
  return { wrist, flameBlades };
}
