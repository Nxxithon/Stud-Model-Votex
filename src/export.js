import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { createDragon } from './dragon.js';
import { createEffects, defaultFlightLegDrop, durations, poseDragon } from './motion.js';
import { createSeraphicWings, poseWings } from './seraphic-wings.js';

function prepareAsset(root) {
  const edges = [];
  const flatGeometries = new Map();
  const solidMaterials = new Map();
  root.traverse(node => {
    if (node.userData.edge) edges.push(node);
    if (!node.isMesh) return;
    if (node.material.wireframe) {
      if (!solidMaterials.has(node.material)) {
        const solid = node.material.clone();
        solid.wireframe = false;
        solidMaterials.set(node.material, solid);
      }
      node.material = solidMaterials.get(node.material);
    }
    if (!node.geometry.index) return;
    if (!flatGeometries.has(node.geometry)) {
      const flat = node.geometry.toNonIndexed();
      flat.computeVertexNormals();
      flatGeometries.set(node.geometry, flat);
    }
    node.geometry = flatGeometries.get(node.geometry);
  });
  edges.forEach(line => line.removeFromParent());
}

function createClip(mode, dragon, effects, legDrop) {
  const duration = durations[mode];
  const frames = Math.ceil(duration * 30);
  const sampleTimes = Array.from({ length: frames + 1 }, (_, i) => i * duration / frames);
  const wingMotion = dragon.wingRig.wings.flatMap(({ hinges, primaries, coverts }) =>
    [...hinges, ...primaries, ...coverts]);
  const legMotion = dragon.legs.flatMap(({ root, midJoint, paw, hock }) => [
    root, midJoint, paw, ...(hock ? [hock] : []),
  ]);
  const nodes = [dragon.root, dragon.torso, dragon.neck, dragon.head, dragon.jaw, dragon.halo,
    ...dragon.wings, ...wingMotion, ...legMotion, ...dragon.tail, dragon.tip, effects.breath,
    ...effects.flame, ...effects.tongues, ...effects.sparks, ...effects.smoke, ...effects.wingSparks.particles];
  const channels = nodes.map(node => ({ node, position: [], quaternion: [], scale: [] }));
  for (const time of sampleTimes) {
    poseDragon(dragon, effects, mode, Math.min(time, duration - 0.000001), true, { legDrop });
    for (const channel of channels) {
      for (const property of ['position', 'quaternion', 'scale']) {
        channel[property].push(...channel.node[property].toArray());
      }
    }
  }
  const tracks = [];
  for (const channel of channels) {
    for (const property of ['position', 'quaternion', 'scale']) {
      const values = channel[property];
      const stride = property === 'quaternion' ? 4 : 3;
      const Track = property === 'quaternion' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack;
      if (!values.some((value, i) => Math.abs(value - values[i % stride]) > 0.00001)) {
        // Constant tracks preserve each clip's rest values when switching from another clip.
        tracks.push(new Track(`${channel.node.uuid}.${property}`, [0], values.slice(0, stride)));
        continue;
      }
      tracks.push(new Track(`${channel.node.uuid}.${property}`, sampleTimes, values));
    }
  }
  const titles = { idle: 'Idle (Divine Stance)', fly: 'Fly / Patrol', inferno: 'Boss Skill (Inferno Breath)' };
  return new THREE.AnimationClip(titles[mode], duration, tracks).optimize();
}

export async function exportAsset(kind, { wingStyle = 'seraphic', legDrop = defaultFlightLegDrop } = {}) {
  if (kind.startsWith('wings')) {
    const rig = createSeraphicWings();
    const asset = new THREE.Scene();
    asset.add(rig.root);
    poseWings(rig, { staticPose: true });
    if (kind === 'wings-pair') {
      for (const piece of rig.root.children.slice()) {
        if (piece.position.x > 0) piece.removeFromParent();
      }
    }
    prepareAsset(asset);
    asset.updateMatrixWorld(true);
    if (kind === 'wings-obj') {
      return { name: 'seraphic-wings.obj', blob: new Blob([new OBJExporter().parse(asset)], { type: 'text/plain' }) };
    }
    const glb = await new GLTFExporter().parseAsync(asset, { binary: true });
    const name = kind === 'wings-pair' ? 'seraphic-wings-left-pair.glb' : 'seraphic-wings.glb';
    return { name, blob: new Blob([glb], { type: 'model/gltf-binary' }) };
  }
  const dragon = createDragon({ wingStyle });
  const effects = createEffects();
  const asset = new THREE.Scene();
  asset.add(dragon.root);
  const full = kind === 'full';
  const fileStem = wingStyle === 'membrane' ? 'divine-flame-dragon-membrane' : 'divine-flame-dragon';
  if (full) asset.add(effects.root);
  const animations = full ? Object.keys(durations).map(mode => createClip(mode, dragon, effects, legDrop)) : [];
  poseDragon(dragon, effects, full ? 'inferno' : 'static', full ? 2.7 : 0);
  prepareAsset(asset);
  asset.updateMatrixWorld(true);

  if (kind === 'obj') {
    return {
      name: `${fileStem}.obj`,
      blob: new Blob([new OBJExporter().parse(asset)], { type: 'text/plain' }),
    };
  }
  const glb = await new GLTFExporter().parseAsync(asset, { binary: true, animations });
  const alternateHeight = full && legDrop !== defaultFlightLegDrop ? `-legs-${legDrop}` : '';
  return {
    name: `${fileStem}${full ? '-full' : ''}${alternateHeight}.glb`,
    blob: new Blob([glb], { type: 'model/gltf-binary' }),
  };
}
