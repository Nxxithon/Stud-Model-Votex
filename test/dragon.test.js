import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Quaternion, Raycaster, Vector3 } from 'three';
import { createDragon, meshStats } from '../src/dragon.js';
import { createEffects, durations, poseDragon } from '../src/motion.js';
import { createSeraphicWings, poseWings, wingFrames } from '../src/seraphic-wings.js';

test('builds the named four-wing hierarchy inside the triangle budget', () => {
  const { root, head, halo, wings, tail } = createDragon();
  assert.equal(root.name, 'BossRoot');
  assert.equal(halo.parent, head);
  assert.equal(head.parent.name, 'Neck_Group');
  assert.equal(wings.length, 4);
  for (const wing of wings) {
    assert.equal(wing.parent.parent.name, 'Torso_Main');
    assert.match(wing.name, /^Wing_(Upper|Lower)(Left|Right)$/);
  }
  tail.slice(1).forEach((segment, index) => assert.equal(segment.parent, tail[index]));
  const { triangles } = meshStats(root);
  assert.ok(triangles >= 2000 && triangles <= 4000, `Dragon has ${triangles} triangles`);
});

test('standalone wing assembly has centered pivots, paired socket brackets and layered blade fans', () => {
  const rig = createSeraphicWings();
  assert.equal(rig.root.name, 'SeraphicWingsRoot');
  assert.deepEqual(rig.root.position.toArray(), [0, 0, 0]);
  assert.deepEqual(rig.brackets.map(node => node.name), ['Bracket_Left', 'Bracket_Right']);
  const { triangles } = meshStats(rig.root);
  assert.ok(triangles >= 800 && triangles <= 1400, `Wings have ${triangles} triangles`);
  assert.equal(rig.wings.length, 4);
  for (const wing of rig.wings) {
    assert.equal(wing.primaries.length, wing.lower ? 5 : 6);
    assert.equal(wing.coverts.length, 5);
    for (const blade of [...wing.primaries, ...wing.coverts]) {
      assert.ok(blade.children.length > 0);
      blade.traverse(node => {
        if (!node.isMesh) return;
        assert.ok(node.material.flatShading);
        assert.equal(node.material.map, null);
      });
    }
  }
  for (const [left, right] of [[0, 1], [2, 3]]) {
    const a = rig.wings[left].root.position;
    const b = rig.wings[right].root.position;
    assert.deepEqual(a.toArray(), [-b.x, b.y, b.z]);
  }
});

test('six direct frames match the looping keyframes and the flare restores to static', () => {
  const rig = createSeraphicWings();
  assert.equal(wingFrames.length, 6);
  poseWings(rig, { frame: 4 });
  const wing = rig.wings[0];
  assert.equal(wing.coverts[0].scale.x, 1.1);
  assert.ok(rig.glowMaterials.some(({ material }) => material.emissiveIntensity > 0.5));
  const flare = wing.root.quaternion.toArray();
  poseWings(rig, { phase: 4 / 6 });
  assert.deepEqual(wing.root.quaternion.toArray(), flare);
  poseWings(rig, { staticPose: true });
  assert.equal(wing.coverts[0].scale.x, 1);
  assert.ok(rig.wings.every(({ root }) => root.quaternion.angleTo(rig.root.quaternion) < 1e-6));
});

test('motion changes the jaw, moves the wings, and restores the same static pose', () => {
  const dragon = createDragon();
  const effects = createEffects();
  poseDragon(dragon, effects, 'static', 0);
  const rest = dragon.wings.map(wing => wing.quaternion.toArray());
  poseDragon(dragon, effects, 'fly', 0.28);
  assert.notDeepEqual(dragon.wings.map(wing => wing.quaternion.toArray()), rest);
  assert.ok(dragon.root.position.y > 0);
  poseDragon(dragon, effects, 'inferno', 2.5);
  assert.ok(dragon.jaw.rotation.x - dragon.jaw.userData.rest > 0.45);
  assert.ok(effects.breath.visible);
  assert.equal(effects.root.parent, null);
  poseDragon(dragon, effects, 'static', 20);
  assert.deepEqual(dragon.wings.map(wing => wing.quaternion.toArray()), rest);
  assert.equal(dragon.jaw.rotation.x, dragon.jaw.userData.rest);
  assert.equal(dragon.root.position.length(), 0);
  assert.equal(effects.breath.visible, false);
});

test('Seraphic wing sockets sit up by the shoulders with the leading edge tilted down', () => {
  const dragon = createDragon();
  poseDragon(dragon, createEffects(), 'static', 0);
  dragon.root.updateMatrixWorld(true);
  const body = dragon.torso.getObjectByName('Barrel_Chest');
  const sockets = dragon.wings.map(wing => wing.getWorldPosition(new Vector3()));
  for (const socket of sockets) {
    const side = Math.sign(socket.x);
    const ray = new Raycaster(new Vector3(side * 2, socket.y, socket.z), new Vector3(-side, 0, 0));
    const surface = ray.intersectObject(body, false)[0]?.point;
    assert.ok(surface && Math.abs(socket.x - surface.x) < 0.11, 'Each socket meets the skin');
  }
  assert.ok(sockets[0].z > 0.30, 'Upper wing sockets sit over the forward shoulders');
  assert.ok(sockets[2].z > -0.10, 'Lower wing sockets also move forward');
  assert.ok(sockets[0].z - sockets[2].z > 0.28, 'Lower wing sockets sit aft');
  for (const wing of dragon.wings) {
    const forwards = new Vector3(0, 0, 1).applyQuaternion(wing.quaternion);
    assert.ok(forwards.y < -0.12, 'The forward edge tips down in the standing pose');
  }
});

test('flight has one mirrored power stroke per beat, delayed lower wings and fixed sockets', () => {
  const dragon = createDragon();
  const effects = createEffects();
  const stroke = durations.fly / 3;
  const [, right, , lower] = dragon.wings;
  const snapshots = [0, 0.12, 0.23, 0.37, 0.55, 0.78, 0.99].map(phase => {
    poseDragon(dragon, effects, 'fly', phase * stroke);
    const axis = wing => wing.tip.clone().add(wing.primaryHinge.position).normalize()
      .applyQuaternion(wing.root.quaternion);
    const leftAxis = axis(dragon.wingRig.wings[0]);
    const rightAxis = axis(dragon.wingRig.wings[1]);
    assert.ok(leftAxis.distanceTo(new Vector3(-rightAxis.x, rightAxis.y, rightAxis.z)) < 1e-6);
    assert.ok(Math.abs(rightAxis.z) < 0.56, 'The leading span remains extended out to the side');
    return { lift: rightAxis.y, lower: axis(dragon.wingRig.wings[3]).y, socket: right.position.clone() };
  });
  assert.ok(snapshots.slice(1, 4).every((sample, i) => sample.lift < snapshots[i].lift));
  assert.ok(snapshots.slice(4).every((sample, i) => sample.lift > snapshots[i + 3].lift));
  assert.ok(snapshots[4].lower < snapshots[3].lower, 'Lower pair keeps pressing after the upper pair reverses');
  assert.ok(snapshots.every(sample => sample.socket.distanceTo(snapshots[0].socket) < 1e-6));
  assert.ok(Math.abs(snapshots.at(-1).lift - snapshots[0].lift) < 0.005);
});

test('the default dragon retains Seraphic feathers and a shallow rearward mounting angle', () => {
  const dragon = createDragon();
  const effects = createEffects();
  poseDragon(dragon, effects, 'static', 0);
  for (const wing of dragon.wingRig.wings) {
    const shoulder = wing.root.getWorldPosition(new Vector3());
    const span = wing.primaryHinge.localToWorld(wing.tip.clone()).sub(shoulder);
    assert.ok(span.z < -0.9, 'Tips trail behind the shoulder');
    assert.ok(Math.abs(span.y) < Math.abs(span.x) * 0.28, 'The resting spread is nearly lateral');
    assert.ok(wing.root.getObjectByName('Scapular_Muscle'));
    assert.equal(wing.primaries.length, wing.lower ? 5 : 6);
    assert.equal(wing.coverts.length, 5);
    assert.equal(Boolean(wing.root.getObjectByName('Beveled_Diamond_Boss')), !wing.lower);
    assert.equal(wing.root.getObjectByName('Wing_Membrane'), undefined);
  }
  poseDragon(dragon, effects, 'fly', 0);
  const upper = dragon.wingRig.wings[1];
  const high = upper.primaryHinge.localToWorld(upper.tip.clone()).sub(upper.root.getWorldPosition(new Vector3()));
  assert.ok(Math.atan2(high.y, Math.hypot(high.x, high.z)) < Math.PI * 0.20);
});

test('the optional membrane dragon keeps the soft tissue and wrist skinning', () => {
  const dragon = createDragon({ wingStyle: 'membrane' });
  poseDragon(dragon, createEffects(), 'static', 0);
  for (const wing of dragon.wingRig.wings) {
    assert.ok(wing.root.getObjectByName('Scapular_Muscle'));
    const membrane = wing.root.getObjectByName('Wing_Membrane');
    assert.ok(membrane?.isSkinnedMesh);
    assert.ok(membrane.skeleton.bones.some(bone => bone.name === 'Wing_Wrist_Bone'));
    assert.equal(wing.root.getObjectByName('Beveled_Diamond_Boss'), undefined);
  }
  assert.equal(dragon.wingRig.root.getObjectByName('Beveled_Socket_Plate'), undefined);
});

test('the mounted Seraphic wings have a broad upper span and clear the floor through a flight stroke', () => {
  const dragon = createDragon();
  const effects = createEffects();
  const span = pair => pair.reduce((box, wing) => box.expandByObject(wing, true), new Box3()).getSize(new Vector3()).x;
  poseDragon(dragon, effects, 'static', 0);
  dragon.root.updateMatrixWorld(true);
  assert.ok(span(dragon.wings.slice(0, 2)) > 12);
  assert.ok(span(dragon.wings.slice(2)) > 9);
  for (let i = 0; i < 16; i++) {
    poseDragon(dragon, effects, 'fly', durations.fly * i / 48);
    dragon.root.updateMatrixWorld(true);
    assert.ok(new Box3().setFromObject(dragon.wingRig.root, true).min.y > 0);
  }
});

test('forward flight folds all four paws aft and restores their standing positions', () => {
  const dragon = createDragon();
  const effects = createEffects();
  const names = ['Leg_FrontLeft', 'Leg_FrontRight', 'Leg_BackLeft', 'Leg_BackRight'];
  const legs = names.map(name => dragon.root.getObjectByName(name));
  const paws = legs.map(leg => leg.getObjectByName('Planted_Paw'));
  const positions = () => paws.map(paw => dragon.root.worldToLocal(paw.getWorldPosition(new Vector3())));
  poseDragon(dragon, effects, 'static', 0);
  const standing = positions();
  for (const phase of [0, 0.23, 0.55, 0.82]) {
    poseDragon(dragon, effects, 'fly', phase * durations.fly / 3, true, { legDrop: 0 });
    assert.ok(dragon.root.rotation.x > 0.23, 'The chest leads with a forward pitch');
    const airborne = positions();
    legs.forEach((leg, index) => {
      assert.ok(airborne[index].z < leg.position.z - 0.9, 'The paw trails its own shoulder or hip');
      const lift = airborne[index].y - standing[index].y;
      assert.ok(lift > 0.60 && lift < 0.80, 'The paw stays slightly below the folded leg');
      assert.ok(new Vector3(0, 0, 1).applyQuaternion(paws[index].getWorldQuaternion(new Quaternion())).z < -0.6,
        'The toes point rearwards with the folded leg');
    });
  }
  poseDragon(dragon, effects, 'static', 0);
  positions().forEach((paw, index) => assert.ok(paw.distanceTo(standing[index]) < 1e-6));
});

test('flight leg presets lower every paw in small steps while keeping the toes rearward', () => {
  const dragon = createDragon();
  const effects = createEffects();
  const positions = () => dragon.legs.map(({ paw }) => {
    const pad = paw.getObjectByName('Planted_Paw');
    return {
      height: dragon.root.worldToLocal(pad.getWorldPosition(new Vector3())).y,
      heading: new Vector3(0, 0, 1).applyQuaternion(pad.getWorldQuaternion(new Quaternion())).z,
    };
  });
  for (const fraction of [0, 0.25, 0.55, 0.83]) {
    const time = fraction * durations.fly / 3;
    const choices = [0, 1, 2, 3].map(legDrop => {
      poseDragon(dragon, effects, 'fly', time, true, { legDrop });
      return positions();
    });
    choices.slice(1).forEach((paws, step) => paws.forEach((paw, index) => {
      const difference = choices[step][index].height - paw.height;
      assert.ok(difference > 0.07 && difference < 0.13, 'Each step lowers the paw slightly');
      assert.ok(Math.abs(paw.heading - choices[0][index].heading) < 1e-6, 'The toe angle stays rearward');
    }));
    poseDragon(dragon, effects, 'fly', time);
    assert.deepEqual(positions(), choices[1]);
  }
});

test('cruise keeps the neck and tail in line and feathers the trailing edge aft', () => {
  const dragon = createDragon();
  const effects = createEffects();
  const upper = dragon.wingRig.wings[1];
  for (const phase of [0, 0.19, 0.37, 0.62, 0.89]) {
    poseDragon(dragon, effects, 'fly', phase * durations.fly / 3);
    const neck = dragon.head.getWorldPosition(new Vector3()).sub(dragon.neck.getWorldPosition(new Vector3()));
    const tail = dragon.tip.getWorldPosition(new Vector3()).sub(dragon.tail[0].getWorldPosition(new Vector3()));
    assert.ok(neck.z > 0 && Math.atan2(neck.y, neck.z) < Math.PI / 5.5, 'The neck reaches forwards');
    assert.ok(tail.z < 0 && Math.abs(Math.atan2(tail.y, -tail.z)) < Math.PI / 12, 'The tail trails close to level');
    const span = upper.tip.clone().add(upper.primaryHinge.position).normalize();
    // The fourth blade is on the trailing side of the upper fan.
    const chord = new Vector3(2.79, 0.13, -1.45);
    chord.addScaledVector(span, -chord.dot(span)).normalize().applyQuaternion(upper.root.getWorldQuaternion(new Quaternion()));
    assert.ok(chord.z < -0.8 && Math.abs(chord.y) < 0.32, 'The feather fan lies aft rather than hanging down');
  }
});
