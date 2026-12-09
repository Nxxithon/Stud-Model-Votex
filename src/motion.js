import * as THREE from 'three';
import { block, group, sculpt, stud } from './geometry.js';
import { createWingSparks, flightBeatDuration, poseFlightWings, poseWings, poseWingSparks } from './seraphic-wings.js';

const tau = Math.PI * 2;
const radians = THREE.MathUtils.degToRad;
const flightTailPitch = [-0.005, -0.05, -0.25, -0.41];
const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.11);
const mouthPosition = new THREE.Vector3(0, -0.45, 1.16);
const pulse = (time, start, end) => THREE.MathUtils.smoothstep(time, start, end);
export const durations = { idle: 8, fly: flightBeatDuration * 3, inferno: 6.4 };
export const defaultFlightLegDrop = 1;

export function createEffects() {
  const root = group(null, 'VFX_Group');
  const breath = group(root, 'Faceted_FireBreath');
  const flameShapes = [
    ['Vermilion_Shell', 'vermilion', 0.27, [[0, 0, 0, 0.15, 0.15], [0, 0.025, 0.60, 0.26, 0.19], [-0.07, 0.06, 1.37, 0.43, 0.24], [0.13, 0.13, 2.22, 0.57, 0.36], [0.18, 0.04, 2.74, 0.44, 0.41], [-0.015, 0.20, 3.48, 0.007, 0.007]]],
    ['Amber_Front', 'amber', 0.35, [[0, 0.096, 0.12, 0.125, 0.102], [0, 0.20, 1.08, 0.25, 0.17], [0.14, 0.35, 2.18, 0.46, 0.22], [0.16, 0.24, 2.73, 0.36, 0.21], [0.045, 0.52, 3.24, 0.007, 0.007]]],
    ['Golden_Mantle', 'gold', 0.42, [[0, 0.16, 0.19, 0.09, 0.08], [0, 0.31, 1.05, 0.16, 0.13], [0.15, 0.49, 2.19, 0.30, 0.14], [0.26, 0.35, 2.81, 0.12, 0.11], [0.22, 0.46, 3.06, 0.006, 0.006]]],
    ['Ivory_Core', 'ivory', 0.50, [[0, 0.19, 0.12, 0.047, 0.055], [-0.08, 0.31, 0.63, 0.11, 0.10], [0.07, 0.43, 1.66, 0.17, 0.096], [0.11, 0.50, 2.19, 0.08, 0.083], [0.21, 0.55, 2.66, 0.006, 0.006]]],
  ];
  const flame = flameShapes.map(([name, paint, glow, sections]) =>
    sculpt(breath, name, sections, paint, 7, undefined, glow));
  const tongues = [-1, 1].map(side => sculpt(breath, `Flame_Tongue_${side}`, [
    [0.08 * side, 0.09, 0.86, 0.11, 0.11], [0.39 * side, 0.03, 1.83, 0.22, 0.19],
    [0.52 * side, 0.21, 2.24, 0.18, 0.14], [0.80 * side, 0.02, 2.78, 0.007, 0.007],
  ], 'vermilion', 5, undefined, 0.32));
  const sparkGroup = group(root, 'Solar_StudSparks');
  const sparks = Array.from({ length: 6 }, (_, i) => {
    const spark = group(sparkGroup, `Orbit_Spark_${i + 1}`);
    block(spark, 'Beveled_Ember', [0.115, 0.12, 0.115], 0.027, i % 2 ? 'amber' : 'gold',
      [0, 0, 0], [0, 0, 0], 0.38);
    stud(spark, 'Solar_Stud', [0, 0.07, 0], [0, 1, 0], 0.028, 0.029, 'gold', 0.32);
    return spark;
  });
  const smokeGroup = group(root, 'Ember_SmokeBlocks');
  const smoke = [[-3.38, 0.66, 1.89], [3.83, 0.66, 1.0], [1.90, 0.52, 3.03]].map((at, i) => {
    const cluster = group(smokeGroup, `Smoke_Cluster_${i + 1}`, at);
    const size = 0.23 + i * 0.036;
    block(cluster, 'Smoke_Base', [size, size * 0.88, size], 0.034, '#D7DCE1', [0, 0, 0], [0.15, 0.34, 0.18]);
    block(cluster, 'Smoke_Crest', [size * 0.8, size, size * 0.81], 0.033, 'ivory',
      [(i - 1) * 0.07, size * 0.7, 0.07], [0.39, 0.17, 0.38]);
    cluster.userData.anchor = at;
    return cluster;
  });
  const wingSparks = createWingSparks();
  root.add(wingSparks.root);
  return { root, breath, flame, tongues, sparks, smoke, wingSparks };
}

export function poseDragon(dragon, effects, mode, elapsed, showVfx = true, { legDrop = defaultFlightLegDrop } = {}) {
  const { root, torso, neck, head, halo, jaw, legs, wingRig, tail, tip } = dragon;
  const isStatic = mode === 'static';
  const flying = mode === 'fly';
  const inferno = mode === 'inferno';
  const duration = durations[mode] ?? durations.idle;
  const time = isStatic ? 0 : elapsed % duration;
  const phase = time / duration * tau;
  const beat = time / flightBeatDuration;
  const inhale = inferno ? pulse(time, 0.18, 1.14) * (1 - pulse(time, 1.16, 1.68)) : 0;
  const roar = inferno ? pulse(time, 1.27, 1.90) * (1 - pulse(time, 4.35, 5.28)) : 0;
  const beam = inferno ? pulse(time, 1.60, 2.20) * (1 - pulse(time, 4.03, 4.78)) : 0;
  const breathing = isStatic ? 0 : flying ? Math.sin(phase * 3) : Math.sin(phase * 2);

  const pitch = flying ? radians(15.5 + 1.1 * Math.sin(tau * (beat - 0.14))) : -0.047 * inhale + 0.026 * roar;
  // Offset the ground-level actor pivot so pitch in flight reads as rotation around the torso.
  const lift = 1.13 + 0.075 * Math.cos(tau * (beat - 0.54));
  root.position.set(0, flying ? lift + 2 * (1 - Math.cos(pitch)) : 0,
    flying ? 0.16 * Math.sin(phase) - 2 * Math.sin(pitch) : 0);
  root.rotation.set(pitch, 0, 0);
  torso.scale.set(1 + 0.018 * breathing + 0.055 * inhale, 1 + 0.012 * breathing, 1);
  const neckPitch = flying ? radians(35 + breathing) : -0.31 * inhale + 0.19 * roar + 0.03 * breathing;
  neck.rotation.set(neckPitch, 0, 0);
  head.rotation.set(flying ? radians(3 + 0.6 * breathing) - pitch - neckPitch
    : -0.08 * inhale - 0.21 * roar + 0.022 * breathing, 0, 0);
  const jawOpen = flying ? 0.09 + 0.012 * breathing : 0.18 + 0.034 * breathing + 0.77 * roar + 0.06 * inhale;
  jaw.rotation.set(jaw.userData.rest + (isStatic ? 0 : jawOpen), 0, 0);
  halo.position.y = 2.03 + (isStatic ? 0 : 0.059 * Math.sin(phase * 2) + 0.055 * roar);
  // Eightfold symmetry lets the spin complete whole eighth-turns on a loop.
  const spin = inferno ? phase + (tau / 2) * pulse(time, 1.12, 4.95) : phase / (flying ? 8 : 4);
  halo.rotation.set(-Math.PI / 18, spin, 0);
  halo.scale.setScalar(1 + roar * (0.033 + 0.021 * Math.cos(phase * 14)));

  if (isStatic || inferno) {
    poseWings(wingRig, { frame: 4, staticPose: isStatic, strength: roar, flare: 0.94 * beam });
  } else {
    poseFlightWings(wingRig, flying ? beat : time / duration * 2, { amplitude: flying ? 1 : 0.12, cruise: flying });
  }
  poseWingSparks(effects.wingSparks, wingRig, beam, time);
  for (const { root: leg, midJoint, hock, paw, hind } of legs) {
    const lag = Math.sin(tau * (beat - (hind ? 0.24 : 0.19)));
    const jointDrop = (hind ? 2 : 3) * legDrop;
    const upperDrop = 2 * legDrop;
    leg.rotation.x = flying ? radians((hind ? 66 : 36) + lag * 2.3 - upperDrop) : 0.017 * inhale;
    midJoint.rotation.x = flying ? radians((hind ? -42 : 44) - lag * 2.4 - jointDrop) : 0;
    if (hock) hock.rotation.x = flying ? radians(58 + lag * 2) : 0;
    // Compensate at the wrist or ankle so every height keeps the same rearward toe angle.
    paw.rotation.x = flying ? radians((hind ? 71 : 74) - lag * 1.1 + upperDrop + jointDrop) : 0;
  }
  tail.forEach((segment, i) => {
    const wave = isStatic ? 0 : Math.sin(phase * (flying ? 2 : 1) - (i + 1) * 0.64);
    const posture = flying ? flightTailPitch[i] : 0;
    segment.rotation.set(posture + wave * (flying ? 0.059 : 0.028), wave * (flying ? 0.09 : 0.037), 0);
  });
  tip.scale.setScalar(isStatic ? 1 : 1 + 0.059 * Math.sin(phase * 10) + 0.055 * Math.cos(phase * 17));

  effects.root.visible = showVfx;
  effects.breath.visible = beam > 0.001;
  head.localToWorld(effects.breath.position.copy(mouthPosition));
  head.getWorldQuaternion(effects.breath.quaternion).multiply(tilt);
  const flicker = 1 + Math.sin(phase * 19) * 0.075 + Math.cos(phase * 37) * 0.035;
  effects.breath.scale.set(
    Math.max(0.0001, Math.sqrt(beam) * flicker),
    Math.max(0.0001, Math.sqrt(beam) / flicker),
    Math.max(0.0001, beam * (0.98 + 0.06 * Math.sin(phase * 23))),
  );
  [...effects.flame, ...effects.tongues].forEach((layer, i) => {
    layer.rotation.z = Math.sin(phase * 22 + i * 0.65) * (0.024 + i * 0.007);
    layer.scale.y = 1 + Math.sin(phase * 28 + i * 0.8) * 0.095;
  });
  effects.sparks.forEach((spark, i) => {
    const a = phase + i * tau / effects.sparks.length;
    const r = 2.43 + 0.27 * Math.sin(a * 3);
    spark.position.set(r * Math.cos(a), 3.35 + 1.35 * Math.sin(a + 0.81) + root.position.y, r * Math.sin(a));
    spark.rotation.set(a * 2, a, a * 3);
  });
  effects.smoke.forEach((cluster, i) => {
    const [x, y, z] = cluster.userData.anchor;
    const a = phase + i * 2.37;
    cluster.position.set(x + 0.23 * Math.sin(a), y + 0.22 * (1 + Math.sin(a - 0.6)), z + 0.15 * Math.cos(a));
    cluster.rotation.y = 0.27 * Math.sin(a);
    cluster.scale.setScalar(0.82 + 0.18 * Math.cos(a));
  });
}
