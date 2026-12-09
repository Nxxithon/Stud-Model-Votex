import { Quaternion, Vector3 } from 'three';
import { block, group, haloGeometry, sculpt, spike, stud, surface } from './geometry.js';
import { createSeraphicWings } from './seraphic-wings.js';

function buildTorso(torso) {
  sculpt(torso, 'Barrel_Chest', [
    [0, 1.86, -1.9, 0.56, 0.52], [0, 1.94, -1.46, 0.88, 0.76],
    [0, 2.04, -0.54, 1.04, 0.91], [0, 2.16, 0.58, 1.09, 1.01],
    [0, 2.08, 1.32, 0.85, 0.96], [0, 1.96, 1.64, 0.62, 0.61],
  ], 'crimson', 8);
  const scutes = [
    [[0, 1.42, 1.53, 0.80, 0.20], [0, 1.97, 1.76, 0.70, 0.18]],
    [[0, 1.12, 1.04, 0.85, 0.23], [0, 1.51, 1.61, 0.80, 0.20]],
    [[0, 1.04, 0.40, 0.87, 0.25], [0, 1.19, 1.11, 0.84, 0.23]],
    [[0, 1.09, -0.39, 0.83, 0.26], [0, 1.08, 0.53, 0.87, 0.25]],
    [[0, 1.22, -1.36, 0.65, 0.22], [0, 1.12, -0.27, 0.83, 0.25]],
  ];
  scutes.forEach((profile, i) => sculpt(torso, `Belly_Scute_${i + 1}`, profile, 'tan', 5));
  for (let i = 0; i < 5; i++) {
    const z = 0.53 - i * 0.51;
    const y = [3.04, 2.99, 2.84, 2.72, 2.48][i];
    spike(torso, `Dorsal_Crest_${i + 1}`, [0, y, z], [0, y + 0.43 - i * 0.035, z - 0.31], 0.25 - i * 0.018, 'maroon');
    for (const side of [-1, 1]) {
      stud(torso, `Dorsal_Stud_${i + 1}_${side}`, [side * 0.43, y - 0.048, z + 0.04],
        [side * 0.37, 1, -0.15], 0.105, 0.07);
    }
  }
}

function buildNeck(root) {
  const neck = group(root, 'Neck_Group', [0, 2.28, 1.01]);
  const sections = [
    [[0, -0.42, 0.14, 0.72, 0.55], [0, -0.06, 0.21, 0.76, 0.65], [0, 0.62, 0.20, 0.66, 0.61]],
    [[0, 0.45, 0.20, 0.64, 0.58], [0, 0.86, 0.19, 0.59, 0.57], [0, 1.22, 0.29, 0.51, 0.51]],
    [[0, 1.03, 0.24, 0.50, 0.52], [0, 1.44, 0.37, 0.51, 0.49], [0, 1.95, 0.56, 0.58, 0.48]],
  ];
  sections.forEach((profile, i) => sculpt(neck, `Neck_Segment_${i + 1}`, profile, 'crimson', 6));
  for (let i = 0; i < 5; i++) {
    const y = -0.24 + i * 0.405;
    const z = [0.75, 0.78, 0.74, 0.77, 0.88][i];
    const width = [0.68, 0.60, 0.51, 0.44, 0.40][i];
    sculpt(neck, `Throat_Scute_${i + 1}`, [
      [0, y - 0.25, z + 0.03, width * 1.07, 0.21],
      [0, y + 0.22, z + 0.012, width * 0.93, 0.17],
    ], 'tan', 5);
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.53 + i * 0.45;
    spike(neck, `Neck_Crest_${i + 1}`, [0, y, -0.30 + i * 0.066],
      [0, y + 0.21, -0.7 + i * 0.10], 0.22, 'maroon');
    for (const side of [-1, 1]) {
      stud(neck, `Neck_Stud_${i + 1}_${side}`, [side * (0.60 - i * 0.057), y, 0.10 + i * 0.1],
        [side, 0.12, -0.15], 0.108, 0.082);
    }
  }
  return neck;
}

function buildHead(neck) {
  const head = group(neck, 'Head_Main', [0, 1.88, 0.48]);
  sculpt(head, 'Skull', [
    [0, 0.02, -0.51, 0.49, 0.45], [0, 0.13, -0.24, 0.72, 0.57],
    [0, 0.14, 0.16, 0.77, 0.60], [0, 0.07, 0.64, 0.62, 0.43],
  ], 'crimson');
  sculpt(head, 'Upper_Muzzle', [
    [0, -0.095, 0.23, 0.65, 0.30], [0, -0.13, 0.69, 0.57, 0.28],
    [0, -0.14, 1.14, 0.51, 0.24], [0, -0.13, 1.54, 0.50, 0.22],
    [0, -0.14, 1.65, 0.38, 0.16],
  ], 'crimson');
  sculpt(head, 'Nasal_Bridge', [
    [0, 0.43, 0.25, 0.29, 0.20], [0, 0.28, 0.74, 0.26, 0.10],
    [0, 0.105, 1.43, 0.31, 0.08],
  ], 'ruby', 6);
  spike(head, 'Nasal_Horn', [0, 0.07, 1.43], [0, 0.39, 1.40], 0.145, 'gold');
  spike(head, 'Crown_Crest', [0, 0.57, 0.13], [0, 1.00, -0.03], 0.18, 'gold');

  for (const side of [-1, 1]) {
    const suffix = side < 0 ? 'Left' : 'Right';
    const mirror = (x, y, z) => [side * x, y, z];
    const upper = mirror(0.40, 0.51, -0.15);
    sculpt(head, `Crown_Horn_${suffix}`, [
      [...upper, 0.22, 0.22], [...mirror(0.59, 0.74, -0.31), 0.27, 0.21],
      [...mirror(0.79, 0.94, -0.58), 0.18, 0.16], [...mirror(0.89, 1.13, -0.77), 0.105, 0.106],
      [...mirror(0.95, 1.58, -0.91), 0.008, 0.008],
    ], 'gold', 6);
    sculpt(head, `Cheek_Horn_${suffix}`, [
      [...mirror(0.58, 0.04, -0.03), 0.20, 0.17], [...mirror(0.85, 0.13, -0.23), 0.17, 0.13],
      [...mirror(1.13, 0.31, -0.62), 0.11, 0.105], [...mirror(1.27, 0.51, -0.85), 0.008, 0.008],
    ], 'gold', 6, [0, 1, 0]);
    spike(head, `Swept_Cheek_Spike_${suffix}`, mirror(0.56, -0.17, -0.13),
      mirror(1.10, -0.10, -0.51), 0.17, 'maroon');
    spike(head, `Lower_Cheek_Spike_${suffix}`, mirror(0.53, -0.32, -0.21),
      mirror(0.83, -0.38, -0.51), 0.13, 'brass');
    sculpt(head, `Cheek_Ridge_${suffix}`, [
      [...mirror(0.64, -0.15, -0.21), 0.15, 0.15],
      [...mirror(0.65, -0.10, 0.21), 0.16, 0.17],
      [...mirror(0.49, -0.13, 0.65), 0.115, 0.10],
    ], 'ruby', 6);
    const eye = group(head, `Eye_${suffix}`, mirror(0.55, 0.23, 0.58));
    eye.rotation.set(-0.16, side * 0.60, side * 0.34);
    sculpt(eye, 'Recessed_Socket', [[0, 0, -0.017, 0.202, 0.137], [0, 0, 0.071, 0.190, 0.119]], 'mouth', 5);
    sculpt(eye, 'Solar_Iris', [[0, -0.019, 0.045, 0.151, 0.085],
      [0, -0.022, 0.102, 0.128, 0.069]], 'gold', 5, undefined, 0.42);
    const brow = block(eye, 'Heavy_Brow', [0.53, 0.159, 0.225], 0.053, 'maroon', [-0.025 * side, 0.124, 0.052]);
    brow.rotation.z = side * 0.13;
    const nostril = group(head, `Nostril_${suffix}`, mirror(0.255, -0.035, 1.575));
    nostril.rotation.set(-0.35, side * 0.36, side * -0.39);
    sculpt(nostril, 'Nostril_Indent', [[0, 0, -0.036, 0.085, 0.043],
      [0, 0, 0.039, 0.073, 0.034]], 'maroon', 5);
    for (let i = 0; i < 4; i++) {
      const z = 0.54 + i * 0.24;
      const x = 0.46 - i * 0.017;
      spike(head, `Upper_Fang_${suffix}_${i + 1}`, mirror(x, -0.30, z),
        mirror(x - 0.042, -0.41 - (i === 2 ? 0.15 : 0.07), z - 0.04), i === 2 ? 0.12 : 0.088, 'ivory');
    }
    spike(head, `Incisor_${suffix}`, mirror(0.22, -0.30, 1.52),
      mirror(0.22, -0.465, 1.49), 0.075, 'ivory');
  }

  const jaw = group(head, 'Jaw_Lower', [0, -0.26, 0.02]);
  jaw.userData.rest = -0.132;
  sculpt(jaw, 'Mandible', [
    [0, -0.17, -0.15, 0.48, 0.18], [0, -0.29, 0.36, 0.47, 0.18],
    [0, -0.37, 0.96, 0.40, 0.13], [0, -0.36, 1.41, 0.43, 0.13],
    [0, -0.29, 1.56, 0.35, 0.09],
  ], 'crimson');
  sculpt(jaw, 'Mouth_Soft_Tissue', [
    [0, -0.09, 0.14, 0.40, 0.05], [0, -0.20, 0.75, 0.35, 0.07],
    [0, -0.24, 1.44, 0.33, 0.065],
  ], 'mouth', 6);
  sculpt(jaw, 'Warm_Inner_Mouth', [
    [0, -0.105, 0.19, 0.25, 0.09], [0, -0.158, 0.56, 0.25, 0.055],
    [0, -0.208, 1.12, 0.13, 0.023],
  ], 'vermilion', 6, undefined, 0.28);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = 0.29 + i * 0.25;
      const x = (i === 4 ? 0.31 : 0.42 - i * 0.035) * side;
      const y = -0.16 - i * 0.019;
      spike(jaw, `Lower_Fang_${side}_${i + 1}`, [x, y, a],
        [x - side * 0.033, y + (i === 3 ? 0.22 : 0.13), a - 0.033], i === 3 ? 0.10 : 0.075, 'ivory');
    }
  }

  const halo = group(head, 'Divine_HaloRing', [0, 2.03, -0.02]);
  halo.rotation.x = -Math.PI / 18;
  surface(halo, 'Octagonal_Golden_Ring', haloGeometry(0.95), 'gold', { glow: 0.37, edges: true });
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4;
    const r = 0.95 * 1.081 * Math.cos(Math.PI / 8);
    stud(halo, `Halo_Stud_${i + 1}`, [r * Math.cos(a), 0.098, r * Math.sin(a)],
      [0, 1, 0], 0.049, 0.057, 'brass', 0.26);
  }
  return { head, jaw, halo };
}

function buildLeg(root, side, hind) {
  const limb = `${hind ? 'Back' : 'Front'}${side < 0 ? 'Left' : 'Right'}`;
  const leg = group(root, `Leg_${limb}`,
    [side * (hind ? 0.78 : 0.83), hind ? 1.84 : 2.04, hind ? -1.28 : 0.97]);
  const m = (x, y, z) => [side * x, y, z];
  const relative = (from, x, y, z) => m(x - from[0], y - from[1], z - from[2]);
  const width = hind ? 0.55 : 0.46;
  const joint = hind ? [0.27, -0.89, 0.37] : [0.22, -0.88, -0.21];
  sculpt(leg, hind ? 'Angled_Haunch' : 'Shoulder_Muscle', [
    [...m(0.005, 0.24, -0.052), width * 0.68, 0.37],
    [...m(0.17, -0.10, 0.0), width, hind ? 0.53 : 0.425],
    [...m(0.24, -0.54, joint[2] * 0.8), width * 0.88, 0.40],
    [...m(...joint), 0.27, 0.25],
  ], 'crimson', 6);
  const bend = hind ? [0.34, -1.17, -0.18] : [0.26, -1.24, -0.09];
  const ankle = hind ? [0.38, -1.59, -0.05] : [0.33, -1.75, 0.17];
  const midJoint = group(leg, `${hind ? 'Knee' : 'Elbow'}_${limb}`, m(...joint));
  let hock;
  if (hind) {
    hock = group(midJoint, `Hock_${limb}`, relative(joint, ...bend));
    sculpt(midJoint, 'Hind_Shank', [[0, 0, 0, 0.30, 0.30],
      [...relative(joint, ...bend), 0.26, 0.25]], 'crimson', 6);
    sculpt(hock, 'Hind_Metatarsus', [[0, 0.045, -0.025, 0.25, 0.25],
      [...relative(bend, ...ankle), 0.24, 0.22]], 'crimson', 5);
  } else {
    sculpt(midJoint, 'Elbow_And_Forearm', [[0, 0, 0, 0.30, 0.30],
      [...relative(joint, ...bend), 0.25, 0.25], [...relative(joint, ...ankle), 0.24, 0.22]], 'crimson', 6);
  }
  const paw = group(hock ?? midJoint, `${hind ? 'Ankle' : 'Wrist'}_${limb}`, relative(hind ? bend : joint, ...ankle));
  const atPaw = (x, y, z) => relative(ankle, x, y, z);
  const pawY = hind ? -1.64 : -1.84;
  const pawZ = hind ? 0.18 : 0.32;
  block(paw, 'Planted_Paw', [0.77, 0.37, 0.75], 0.095, 'crimson', atPaw(0.35, pawY, pawZ));
  for (let i = -1; i <= 1; i++) {
    const x = 0.35 + i * 0.235;
    const z = pawZ + 0.25 - Math.abs(i) * 0.036;
    sculpt(paw, `Toe_${i + 2}`, [
      [...atPaw(x, pawY - 0.025, z - 0.085), 0.15, 0.16],
      [...atPaw(x + i * 0.008, pawY - 0.042, z + 0.19), 0.115, 0.11],
    ], 'ruby', 4);
    sculpt(paw, `Curved_Claw_${i + 2}`, [
      [...atPaw(x, pawY - 0.02, z + 0.15), 0.114, 0.11],
      [...atPaw(x + i * 0.018, pawY - 0.05, z + 0.29), 0.101, 0.088],
      [...atPaw(x + i * 0.034, pawY - 0.15, z + 0.42), 0.006, 0.006],
    ], 'gold', 5);
  }
  for (let row = 0; row < (hind ? 3 : 2); row++) {
    for (let col = 0; col < 2; col++) {
      const y = -0.11 - row * 0.197;
      const z = (hind ? row * 0.088 : -row * 0.09) + (col - 0.5) * 0.225;
      const x = (hind ? 0.673 : 0.588) + row * 0.012;
      stud(leg, `Muscle_Stud_${row + 1}_${col + 1}`, m(x, y, z),
        m(1, (1 - row) * 0.16, (col - 0.5) * 0.31), 0.108, 0.075);
    }
  }
  if (!hind) spike(midJoint, 'Elbow_Spur', relative(joint, 0.36, -1.04, -0.23),
    relative(joint, 0.48, -0.91, -0.44), 0.12, 'brass');
  return { root: leg, midJoint, hock, paw, hind };
}

function buildTail(root) {
  const tail = [];
  const segments = [
    { anchor: [0, 1.91, -1.55], delta: [0, -0.57, -1.04], radii: [0.63, 0.43] },
    { delta: [0, -0.24, -0.92], radii: [0.45, 0.34] },
    { delta: [0, 0.17, -0.83], radii: [0.36, 0.25] },
    { delta: [0, 0.65, -0.74], radii: [0.27, 0.103] },
  ];
  for (let i = 0; i < segments.length; i++) {
    const { anchor, delta, radii: [a, b] } = segments[i];
    const node = group(tail.at(-1) ?? root, `Tail_Segment${i + 1}`, anchor ?? segments[i - 1].delta);
    tail.push(node);
    const [, y, z] = delta;
    const middle = (a + b) / 2;
    sculpt(node, 'Tapered_Skin', [[0, 0, 0.10, a, a * 0.91],
      [0, y * 0.49 - 0.04, z * 0.51, middle, middle * 0.97], [0, y, z - 0.075, b, b]], 'crimson', 6);
    sculpt(node, 'Under_Tail_Scute', [[0, -a * 0.80, 0.03, a * 0.69, a * 0.32],
      [0, y - b * 0.70, z - 0.055, b * 0.74, b * 0.22]], 'tan', 6);
    spike(node, 'Tail_Ridge', [0, y * 0.37 + middle * 0.81, z * 0.37],
      [0, y * 0.37 + middle * 1.62, z * 0.55], middle * 0.51, 'maroon');
  }
  const tip = group(tail.at(-1), 'Tail_FlameTip', segments.at(-1).delta);
  sculpt(tip, 'Flame_Outer', [[0, -0.12, 0.09, 0.12, 0.11], [0, 0.28, -0.12, 0.33, 0.26],
    [0, 0.64, -0.18, 0.24, 0.21], [0, 0.91, -0.41, 0.13, 0.125], [0, 1.29, -0.36, 0.008, 0.008]], 'vermilion', 6, undefined, 0.27);
  sculpt(tip, 'Flame_Amber', [[0, 0.02, 0.12, 0.10, 0.09], [0, 0.29, 0.015, 0.26, 0.225],
    [0.06, 0.50, -0.04, 0.16, 0.15], [0.12, 0.90, -0.09, 0.008, 0.008]], 'amber', 6, undefined, 0.34);
  sculpt(tip, 'Flame_Gold', [[0, 0.08, 0.22, 0.07, 0.06], [0, 0.30, 0.13, 0.15, 0.14],
    [-0.065, 0.64, 0.14, 0.008, 0.008]], 'gold', 5, undefined, 0.38);
  spike(tip, 'Flame_Hook', [0.11, 0.31, -0.08], [0.34, 0.76, -0.34], 0.168, 'vermilion', 4);
  return { tail, tip };
}

function mountWings(torso, wingStyle) {
  const organic = wingStyle === 'membrane';
  const rig = createSeraphicWings({ mounted: true, organic });
  rig.root.position.set(0, 2.56, organic ? -0.22 : 0.205);
  torso.add(rig.root);
  for (const side of [-1, 1]) {
    const [upper, lower] = rig.wings.filter(wing => wing.side === side);
    const center = upper.root.position.clone().lerp(lower.root.position, 0.5);
    const socketAxis = upper.root.position.clone().sub(lower.root.position).normalize();
    // Follow the shoulder surface: the upper socket is closer to the spine and farther forward.
    const shoulderAxis = organic ? new Vector3(side * -0.34, 0.426, 0.36)
      : new Vector3(side * -0.265, 0.463, 0.365);
    const turn = new Quaternion().setFromUnitVectors(socketAxis, shoulderAxis.normalize());
    const mount = new Vector3(side * (organic ? 0.755 : 0.807), 0, 0);
    for (const { node, rest } of rig.pieces) {
      if (Math.sign(rest.x) !== side) continue;
      rest.sub(center).applyQuaternion(turn).add(mount);
      node.position.copy(rest);
    }
  }
  return rig;
}

export function createDragon({ wingStyle = 'seraphic' } = {}) {
  const root = group(null, 'BossRoot');
  const torso = group(root, 'Torso_Main');
  buildTorso(torso);
  const neck = buildNeck(root);
  const face = buildHead(neck);
  const legs = [-1, 1].flatMap(side => [buildLeg(root, side, false), buildLeg(root, side, true)]);
  const caudal = buildTail(root);
  const wingRig = mountWings(torso, wingStyle);
  return { root, torso, neck, legs, wingRig, wings: wingRig.wings.map(wing => wing.root), ...face, ...caudal };
}

export function meshStats(root) {
  let meshes = 0;
  let triangles = 0;
  root.traverseVisible(node => {
    if (!node.isMesh) return;
    meshes++;
    triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3;
  });
  return { meshes, triangles };
}
