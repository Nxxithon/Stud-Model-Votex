import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function paintedSky() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  const [width, height] = [canvas.width, canvas.height];
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#131223');
  sky.addColorStop(0.38, '#2c202e');
  sky.addColorStop(0.76, '#592c34');
  sky.addColorStop(1, '#261721');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  function haze(x, y, rx, ry, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  haze(width * 0.35, height * 0.61, 690, 175, '#c1644b81');
  haze(width * 0.77, height * 0.34, 415, 226, '#954a4851');
  haze(width * 0.12, height * 0.12, 350, 210, '#453f6a60');

  const random = randomSequence(1749);
  for (let i = 0; i < 105; i++) {
    const x = random() * width;
    const y = 130 + random() * 370;
    haze(x, y, 42 + 190 * random(), 9 + 17 * random(),
      i % 3 ? '#25182323' : '#f0936021');
  }
  const sunX = width * 0.70, sunY = height * 0.31;
  haze(sunX, sunY, 160, 145, '#df805b64');
  ctx.save();
  ctx.shadowColor = '#ee9267';
  ctx.shadowBlur = 22;
  ctx.strokeStyle = '#f5af7bba';
  ctx.lineWidth = 1.5;
  ctx.fillStyle = '#291e2a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 51, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 300; i++) {
    const x = random() * width;
    const y = random() * height * 0.80;
    const opacity = 0.06 + random() * 0.26;
    ctx.fillStyle = `rgba(245,153,112,${opacity})`;
    ctx.fillRect(x, y, i % 16 === 0 ? 1.8 : 0.9, i % 16 === 0 ? 1.8 : 0.7);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCinematicStage() {
  const root = new THREE.Group();
  root.name = 'Volcanic sanctuary';
  const background = paintedSky();
  const fog = new THREE.Fog('#452e3a', 18, 65);
  const random = randomSequence(9713);
  const rockGeometry = new THREE.IcosahedronGeometry(1, 0);
  const stone = [
    new THREE.MeshStandardMaterial({ color: '#232131', roughness: 0.83, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#302534', roughness: 0.87, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#493439', roughness: 0.90, flatShading: true }),
  ];
  const inset = new THREE.MeshStandardMaterial({ color: '#71564d', metalness: 0.32, roughness: 0.61 });
  const ground = new THREE.MeshStandardMaterial({ color: '#2a2534', roughness: 0.91 });
  const coals = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff7935').multiplyScalar(1.9) });
  const burn = new THREE.MeshBasicMaterial({ color: new THREE.Color('#f29a60').multiplyScalar(1.25), side: THREE.DoubleSide });
  const inlay = new THREE.MeshBasicMaterial({ color: '#a86244', side: THREE.DoubleSide });

  function mesh(geometry, material, position, parent = root) {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(...position);
    parent.add(item);
    return item;
  }

  function rock(position, scale, shade, parent = root) {
    const item = mesh(rockGeometry, stone[shade], position, parent);
    item.scale.set(...scale);
    item.rotation.set(random() * 0.44, random() * Math.PI * 2, random() * 0.64 - 0.32);
    return item;
  }

  function ring(inside, outside, y, material, start = 0, angle = Math.PI * 2) {
    const item = mesh(new THREE.RingGeometry(inside, outside, 72, 1, start, angle), material, [0, y, -0.45]);
    item.rotation.x = -Math.PI / 2;
    return item;
  }

  // The feet meet the top surface at y=0. Tiered stone is visible from low orbit angles.
  const plinth = mesh(new THREE.CylinderGeometry(4.16, 4.36, 0.23, 16), ground, [0, -0.117, -0.45]);
  plinth.receiveShadow = true;
  mesh(new THREE.CylinderGeometry(4.45, 4.20, 0.12, 16), inset, [0, -0.28, -0.45]);
  mesh(new THREE.CylinderGeometry(4.54, 4.02, 0.58, 16), stone[0], [0, -0.59, -0.45]);
  mesh(new THREE.CylinderGeometry(4.04, 3.12, 0.64, 13), stone[1], [0, -1.16, -0.45]);
  ring(3.85, 3.9, 0.004, burn);
  ring(3.60, 3.62, 0.005, inlay);
  ring(2.63, 2.65, 0.004, inlay);
  ring(0.74, 0.76, 0.005, inlay);
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * 2 * i / 12;
    ring(3.68, 3.74, 0.008, burn, a, 0.17);
    const glyph = mesh(new THREE.PlaneGeometry(0.095, 0.095), inlay,
      [3.44 * Math.cos(a + 0.15), 0.009, -0.45 + 3.44 * Math.sin(a + 0.15)]);
    glyph.rotation.set(-Math.PI / 2, 0, a + Math.PI * 0.25);
  }

  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI * 2 / 24 + random() * 0.11;
    const radius = 4.26 + random() * 0.96;
    const size = 0.22 + random() * 0.68;
    rock([Math.cos(a) * radius, -0.71 - random() * 0.42, Math.sin(a) * radius - 0.45],
      [size * 1.45, size, size * 1.15], i % 3);
  }

  const ruins = new THREE.Group();
  root.add(ruins);
  for (const [x, z, height, angle] of [[-5.8, -2.7, 3.3, 0.24], [4.8, -4.1, 2.4, -0.31], [-4.9, 4.1, 2.1, 0.05]]) {
    const pillar = new THREE.Group();
    pillar.position.set(x, -1.32, z);
    pillar.rotation.y = angle;
    ruins.add(pillar);
    const base = mesh(new THREE.CylinderGeometry(0.63, 0.82, 0.40, 4), stone[1], [0, 0.11, 0], pillar);
    base.rotation.y = Math.PI / 4;
    const stem = mesh(new THREE.CylinderGeometry(0.43, 0.58, height, 4), stone[0], [0, height / 2 + 0.23, 0], pillar);
    stem.rotation.y = Math.PI / 4;
    rock([0.04, height + 0.18, 0], [0.48, 0.40, 0.44], 2, pillar);
    for (const zFace of [-1, 1]) {
      const slit = mesh(new THREE.PlaneGeometry(0.036, height * 0.50), burn,
        [0, height * 0.54, 0.371 * zFace], pillar);
      if (zFace < 0) slit.rotation.y = Math.PI;
    }
  }

  const cliffs = new THREE.Group();
  root.add(cliffs);
  for (let i = 0; i < 35; i++) {
    const a = i * Math.PI * 2 / 35 + random() * 0.15;
    const far = i % 2 === 0;
    const radius = (far ? 27 : 17) + random() * (far ? 11 : 8);
    const width = 2.6 + random() * 4.2;
    const height = (far ? 4.6 : 2.1) + random() * (far ? 6 : 3.4);
    rock([Math.cos(a) * radius, (far ? -8.1 : -6.9) - random(), Math.sin(a) * radius],
      [width, height, 2.7 + random() * 4.0], far ? i % 3 : i % 2, cliffs);
  }
  const coalPositions = Array.from({ length: 14 }, (_, i) => {
    const angle = i * 2.39996;
    const radius = 4.55 + random() * 0.5;
    return [Math.cos(angle) * radius, -0.68 + random() * 0.48, Math.sin(angle) * radius - 0.45];
  });
  for (const position of coalPositions) {
    const coal = mesh(rockGeometry, coals, position);
    coal.scale.set(0.05 + random() * 0.14, 0.035, 0.07);
    coal.rotation.y = random() * Math.PI * 2;
  }

  const emberGeometry = new THREE.BufferGeometry();
  const emberPositions = [], emberSeeds = [];
  for (let i = 0; i < 160; i++) {
    emberPositions.push((random() - 0.5) * 26, random() * 9, (random() - 0.5) * 25);
    emberSeeds.push(random());
  }
  emberGeometry.setAttribute('position', new THREE.Float32BufferAttribute(emberPositions, 3));
  emberGeometry.setAttribute('seed', new THREE.Float32BufferAttribute(emberSeeds, 1));
  const emberMaterial = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, burst: { value: 0 }, pixelRatio: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, burst, pixelRatio;
      attribute float seed;
      varying float light;
      void main() {
        vec3 p = position;
        float phase = time * (0.13 + seed * 0.32) + seed * 31.0;
        p.xz += vec2(sin(phase), cos(phase * 0.81)) * (0.3 + seed * 0.6);
        p.y = mod(p.y + time * (0.23 + seed * 0.35), 9.0) - 1.8;
        light = smoothstep(-1.7, 0.2, p.y) * (1.0 - smoothstep(4.3, 7.0, p.y))
          * (0.43 + 0.52 * sin(phase * 2.3) * sin(phase * 2.3));
        light *= 1.0 + burst * 0.65;
        gl_PointSize = (1.7 + seed * seed * 3.5) * pixelRatio;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      varying float light;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float alpha = (1.0 - smoothstep(0.17, 1.0, r)) * light;
        vec3 ember = mix(vec3(2.1, 0.27, 0.047), vec3(3.1, 1.05, 0.31), max(0.0, 1.0 - r * 1.4));
        gl_FragColor = vec4(ember, alpha);
      }`,
  });
  const embers = new THREE.Points(emberGeometry, emberMaterial);
  embers.frustumCulled = false;
  root.add(embers);

  const pulseMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff8b41').multiplyScalar(2.05), side: THREE.DoubleSide,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const shockwave = ring(3.46, 3.50, 0.02, pulseMaterial);
  shockwave.visible = false;
  let lastBreath = false;
  let pulseStarted = -10;
  const facing = new THREE.Vector3();

  function update(time, camera, center, fire) {
    facing.copy(camera.position).sub(center);
    facing.y = 0;
    facing.normalize();
    // Keep the background ruins out of the model's near-side silhouette during orbiting.
    for (const cliff of cliffs.children) cliff.visible = cliff.position.dot(facing) < -7;
    for (const pillar of ruins.children) pillar.visible = pillar.position.dot(facing) < 0.25;
    emberMaterial.uniforms.time.value = time;
    emberMaterial.uniforms.burst.value = fire;
    const breathingFire = fire > 0.18;
    if (breathingFire && !lastBreath) pulseStarted = time;
    lastBreath = breathingFire;
    const pulse = (time - pulseStarted) / 1.15;
    shockwave.visible = pulse >= 0 && pulse < 1;
    if (shockwave.visible) {
      shockwave.scale.setScalar(0.23 + 1.15 * pulse);
      pulseMaterial.opacity = (1 - pulse) * 0.62;
    }
  }

  function resize(width, height, ratio) {
    // Cover mobile and wide layouts without stretching the eclipse.
    const stretch = (width / height) / (background.image.width / background.image.height);
    background.repeat.set(Math.min(1, stretch), Math.min(1, 1 / stretch));
    background.offset.copy(background.repeat).multiplyScalar(-0.5).addScalar(0.5);
    emberMaterial.uniforms.pixelRatio.value = ratio;
  }

  return { root, background, fog, update, resize };
}

export function createCinematicRenderer(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.44, 0.57, 0.98);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  return composer;
}
