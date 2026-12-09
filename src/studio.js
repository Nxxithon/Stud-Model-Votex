import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createCinematicRenderer, createCinematicStage } from './cinematic.js';
import { createDragon, meshStats } from './dragon.js';
import { createEffects, defaultFlightLegDrop, durations, poseDragon } from './motion.js';
import { createSeraphicWings, createWingSamples, createWingSparks, flightBeatDuration, poseFlightWings, poseWings,
  poseWingSparks, wingFrames, wingLoopDuration } from './seraphic-wings.js';
import './studio.css';

const icons = {
  flame: '<path fill="currentColor" stroke="none" d="M13 2c.8 4.6-3.6 6-2.7 9.2 1.9-1 2.8-2.4 3.2-4 2.5 2.1 5 4.8 5 8.4a6.5 6.5 0 1 1-13 0c0-2.6 1.2-4.8 2.7-6.5-.3 2.6 0 3.3.9 4.5C7.6 7.3 12.1 6.3 13 2Zm-.6 11.8c-1.4 1.6-3.1 2.8-3.1 4.6a2.6 2.6 0 0 0 5.3 0c0-1.3-.9-2.8-2.2-4.6Z"/>',
  cube: '<path d="m12 3 8.5 5v8L12 21l-8.5-5V8L12 3Zm0 9 8.5-4M12 12 3.5 8M12 12v9"/>',
  frame: '<path d="M8 4H4v4m12-4h4v4m0 8v4h-4m-12-4v4h4m4-11v6m-3-3h6"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="var(--paper)"/><circle cx="15" cy="12" r="2" fill="var(--paper)"/><circle cx="9" cy="18" r="2" fill="var(--paper)"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
};
document.querySelectorAll('[data-icon]').forEach(node => {
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[node.dataset.icon]}</svg>`;
});

const byId = id => document.getElementById(id);
const host = byId('scene');
const stagePicker = byId('stage-style');
const bloomToggle = byId('bloom');
const rendererState = byId('renderer-state');
const viewName = byId('view-name');
const timeline = byId('timeline-fill');
const cameraButtons = [...document.querySelectorAll('[data-camera]')];
const exportButtons = [...document.querySelectorAll('[data-export]')];
const captions = { idle: 'Divine stance', fly: 'Patrol cycle', inferno: 'Inferno breath cycle', static: 'Neutral pose' };
const views = {
  hero: new THREE.Vector3(0.62, 0.33, 1),
  front: new THREE.Vector3(0, 0, 1),
  side: new THREE.Vector3(1, 0, 0),
  top: new THREE.Vector3(0, 1, 0.0001),
};
const dragons = {
  dragon: createDragon(),
  membrane: createDragon({ wingStyle: 'membrane' }),
};
const effects = createEffects();
const wingPreview = createSeraphicWings();
const previewSparks = createWingSparks();
const wingSamples = createWingSamples();
const wingDisplay = new THREE.Group();
wingDisplay.add(wingPreview.root, previewSparks.root, wingSamples);
const scene = new THREE.Scene();
scene.add(dragons.dragon.root, dragons.membrane.root, effects.root, wingDisplay);
const toggles = Object.fromEntries(['vfx', 'flare', 'studs', 'edges', 'wire', 'rotate'].map(id => [id, byId(id)]));
const format = new Intl.NumberFormat('en');
const viewPicker = byId('studio-view');
const wingAnimation = byId('wing-animation');
const flightLegs = byId('flight-legs');
const legButtons = [...flightLegs.querySelectorAll('[data-leg-drop]')];
const initialView = new URLSearchParams(location.search).get('view');
let sceneView = ['membrane', 'wings', 'exploded'].includes(initialView) ? initialView : 'dragon';
const dragonView = () => Object.hasOwn(dragons, sceneView);
let activeMode = byId('animation').value;
let legDrop = defaultFlightLegDrop;
let frameIndex = 0;
let started = performance.now();

const frameButtons = wingFrames.map((frame, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `F${index + 1}`;
  button.title = frame.label;
  button.setAttribute('aria-label', `F${index + 1} ${frame.label}`);
  button.setAttribute('aria-pressed', 'false');
  byId('wing-frames').append(button);
  return button;
});

legButtons.forEach(button => button.addEventListener('click', () => {
  legDrop = Number(button.dataset.legDrop);
  legButtons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
}));

function updateStats() {
  const counts = meshStats(dragonView() ? dragons[sceneView].root : wingPreview.root);
  if (!dragonView() && wingSamples.visible) {
    const samples = meshStats(wingSamples);
    counts.meshes += samples.meshes;
    counts.triangles += samples.triangles;
  }
  byId('mesh-count').textContent = format.format(counts.meshes);
  byId('triangle-count').textContent = format.format(counts.triangles);
}

function updateAnimationLabel() {
  const selected = wingAnimation.value;
  flightLegs.hidden = !dragonView() || activeMode !== 'fly';
  byId('animation-caption').textContent = dragonView() ? captions[activeMode]
    : selected === 'frame' ? wingFrames[frameIndex].label
    : { static: 'Static pose', flight: 'Power stroke · Recovery', loop: 'Six-frame sprite loop' }[selected];
  frameButtons.forEach((button, index) => button.setAttribute('aria-pressed',
    String(selected === 'frame' && index === frameIndex)));
}

function updateView() {
  viewPicker.value = sceneView;
  const fullDragon = dragonView();
  document.querySelectorAll('[data-dragon-view]').forEach(node => { node.hidden = !fullDragon; });
  document.querySelectorAll('[data-wing-view]').forEach(node => { node.hidden = fullDragon; });
  for (const [view, dragon] of Object.entries(dragons)) dragon.root.visible = view === sceneView;
  wingDisplay.visible = !fullDragon;
  effects.root.visible = fullDragon && toggles.vfx.checked;
  byId('stats-name').textContent = sceneView === 'membrane' ? 'Membrane dragon' : fullDragon ? 'Dragon geometry' : 'Wing geometry';
  cameraButtons.find(button => button.dataset.camera === 'front').textContent = fullDragon ? 'Front' : 'Front X-View';
  updateAnimationLabel();
}

exportButtons.forEach(button => button.addEventListener('click', async () => {
  const status = byId('export-status');
  const wingStyle = sceneView === 'membrane' ? 'membrane' : 'seraphic';
  const poseOptions = { wingStyle, legDrop };
  exportButtons.forEach(control => { control.disabled = true; });
  status.textContent = 'Preparing download…';
  try {
    const { exportAsset } = await import('./export.js');
    const { name, blob } = await exportAsset(button.dataset.export, poseOptions);
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    status.textContent = `Downloaded ${name}`;
  } catch (error) {
    console.error(error);
    status.textContent = 'Export failed. Try again.';
  } finally {
    exportButtons.forEach(control => { control.disabled = false; });
  }
}));

function showError(message) {
  const failure = byId('viewport-error');
  failure.textContent = message;
  failure.hidden = false;
  rendererState.classList.remove('ready');
  rendererState.lastChild.textContent = ' Viewport unavailable';
}

function initializeViewport() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.07;
  host.append(renderer.domElement);

  const camera = new THREE.OrthographicCamera(-8, 8, 6, -6, 0.1, 132);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.095;
  controls.minZoom = 0.38;
  controls.maxZoom = 4.0;
  controls.autoRotateSpeed = 1.3;
  controls.autoRotate = toggles.rotate.checked;
  controls.maxPolarAngle = Math.PI * 0.58;
  controls.minPolarAngle = 0.0001;

  const ambient = new THREE.HemisphereLight('#F5F7FF', '#A88B7C', 1.63);
  scene.add(ambient);
  function light(color, intensity, position) {
    const lamp = new THREE.DirectionalLight(color, intensity);
    lamp.position.set(...position);
    scene.add(lamp);
    return lamp;
  }
  const key = light('#FFF3E4', 2.37, [-5.4, 10, 7.0]);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  key.shadow.camera.far = 27;
  key.shadow.normalBias = 0.027;
  key.shadow.bias = -0.00013;
  key.shadow.intensity = 0.45;
  const fill = light('#D7E8FF', 1.03, [7, 4.1, 5.5]);
  const rim = light('#FFE5C3', 1.70, [1, 7.2, -6]);

  const grid = new THREE.GridHelper(32, 40, '#879CB2', '#9CB0C1');
  grid.material.transparent = true;
  grid.material.opacity = 0.30;
  grid.material.depthWrite = false;
  grid.position.y = -0.007;
  scene.add(grid);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), new THREE.ShadowMaterial({ opacity: 0.25 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.013;
  ground.receiveShadow = true;
  scene.add(ground);
  const stage = createCinematicStage();
  scene.add(stage.root);
  const stageLight = new THREE.PointLight('#ff915b', 11, 8.5, 2);
  stageLight.position.set(1.3, 0.78, -0.70);
  stage.root.add(stageLight);
  const post = renderer.extensions.has('EXT_color_buffer_float') ? createCinematicRenderer(renderer, scene, camera) : null;
  const effectPixelRatio = Math.min(renderer.getPixelRatio(), 1.35);
  post?.setPixelRatio(effectPixelRatio);
  const stageGlow = new Map();
  for (const actor of [dragons.dragon.root, dragons.membrane.root, effects.root]) {
    actor.traverse(node => {
      const material = node.material;
      if (material?.emissiveIntensity > 0) stageGlow.set(material, material.emissiveIntensity);
    });
  }
  let cinematic = false;
  function updateStage() {
    const stageAvailable = dragonView();
    cinematic = stageAvailable && stagePicker.value === 'volcanic';
    byId('stage-control').hidden = !stageAvailable;
    byId('bloom-control').hidden = !cinematic || !post;
    host.parentElement.classList.toggle('is-cinematic', cinematic);
    stage.root.visible = cinematic;
    scene.background = cinematic ? stage.background : null;
    scene.fog = cinematic ? stage.fog : null;
    grid.visible = ground.visible = !cinematic;
    renderer.toneMapping = cinematic ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping;
    renderer.toneMappingExposure = cinematic ? 1.06 : 1.07;
    ambient.color.set(cinematic ? '#E2D8FC' : '#F5F7FF');
    ambient.groundColor.set(cinematic ? '#A4553A' : '#A88B7C');
    ambient.intensity = cinematic ? 1.12 : 1.63;
    key.color.set(cinematic ? '#FFE1C7' : '#FFF3E4');
    key.intensity = cinematic ? 2.60 : 2.37;
    fill.color.set(cinematic ? '#B3CDFF' : '#D7E8FF');
    fill.intensity = cinematic ? 0.82 : 1.03;
    rim.color.set(cinematic ? '#FFAD78' : '#FFE5C3');
    rim.intensity = cinematic ? 2.45 : 1.70;
  }
  stagePicker.addEventListener('change', updateStage);

  const studioSize = new THREE.Vector2();
  let preset = 'hero';
  let orbiting = false;
  let lastFrame = performance.now();
  let frameTween;
  let exploded = sceneView === 'exploded' ? 1 : 0;
  let explodeTween;

  function poseScene(elapsed, separation = exploded) {
    if (dragonView()) {
      poseDragon(dragons[sceneView], effects, activeMode, elapsed, toggles.vfx.checked, { legDrop });
      effects.wingSparks.root.visible &&= toggles.flare.checked;
      return;
    }
    const selected = wingAnimation.value;
    const phase = elapsed / wingLoopDuration;
    const inspection = selected === 'frame' ? frameIndex : undefined;
    const still = selected === 'static';
    wingPreview.root.position.y = 2.43 + separation * 0.84;
    if (selected === 'loop') wingPreview.root.position.y += 0.038 * Math.sin(phase * Math.PI * 2);
    let charge = 0;
    if (selected === 'flight') poseFlightWings(wingPreview, elapsed / flightBeatDuration, { explode: separation });
    else charge = poseWings(wingPreview, { phase, frame: inspection, staticPose: still, explode: separation });
    poseWingSparks(previewSparks, wingPreview, charge, inspection === undefined ? elapsed : inspection * 0.6);
    previewSparks.root.visible &&= toggles.flare.checked;
    wingSamples.position.set(0, 2.1 + separation * 0.20, 0.66);
    const showSamples = separation > 0.035;
    if (wingSamples.visible !== showSamples) {
      wingSamples.visible = showSamples;
      updateStats();
    }
    wingSamples.scale.setScalar(Math.max(separation, 0.001));
  }

  function fitCamera(animate = true, preserveDirection = false, separation = exploded) {
    const dragon = dragons[sceneView];
    const direction = !dragonView() && preset === 'hero' ? new THREE.Vector3(0.34, 0.17, 1) : views[preset];
    const facing = preserveDirection
      ? frameTween?.direction.clone() ?? camera.position.clone().sub(controls.target).normalize()
      : direction.clone().normalize();
    const projector = new THREE.Matrix4().lookAt(facing, new THREE.Vector3(), camera.up);
    projector.invert();
    const bounds = new THREE.Box3();
    const vertex = new THREE.Vector3();
    const collect = root => root.traverseVisible(node => {
      if (!node.isMesh) return;
      const attribute = node.geometry.getAttribute('position');
      for (let i = 0; i < attribute.count; i++) {
        node.getVertexPosition(i, vertex).applyMatrix4(node.matrixWorld).applyMatrix4(projector);
        bounds.expandByPoint(vertex);
      }
    });
    function collectVisiblePose() {
      scene.updateMatrixWorld(true);
      if (dragonView()) collect(dragon.root);
      else {
        collect(wingPreview.root);
        collect(wingSamples);
        if (wingAnimation.value === 'frame' && toggles.flare.checked) collect(previewSparks.root);
      }
    }
    const flying = dragonView() ? activeMode === 'fly' : wingAnimation.value === 'flight';
    const breathingFire = dragonView() && activeMode === 'inferno' && toggles.vfx.checked;
    if (flying || breathingFire) {
      const elapsed = (performance.now() - started) / 1000;
      // Frame the full stroke or the full fire jet, regardless of when the camera is moved.
      const samples = flying ? Array.from({ length: 8 }, (_, i) => flightBeatDuration * i / 8)
        : [0, 1.14, 1.88, 2.26, 3.22, 4.40];
      for (const sample of samples) {
        poseScene(sample, separation);
        collectVisiblePose();
        if (breathingFire && effects.breath.visible) collect(effects.breath);
      }
      poseScene(elapsed, separation);
    } else {
      collectVisiblePose();
    }
    const size = bounds.getSize(new THREE.Vector3());
    const target = bounds.getCenter(new THREE.Vector3()).applyMatrix4(projector.invert());
    const aspect = studioSize.x / studioSize.y || 1;
    const padding = studioSize.x < 570 ? 1.14 : 1.19;
    const margin = dragonView() && activeMode === 'fly' ? 0.7
      : !dragonView() && wingAnimation.value === 'loop' ? 0.90 : 0.44;
    const span = Math.max(size.x / aspect, size.y) * padding + margin;
    const desired = { target, position: facing.multiplyScalar(21).add(target), halfHeight: span / 2 };
    if (!animate) {
      frameTween = undefined;
      camera.position.copy(desired.position);
      controls.target.copy(target);
      camera.zoom = 1;
      camera.top = desired.halfHeight;
      camera.bottom = -desired.halfHeight;
      camera.left = camera.bottom * aspect;
      camera.right = camera.top * aspect;
      camera.updateProjectionMatrix();
      controls.update();
      return;
    }
    frameTween = {
      start: performance.now(),
      fromDirection: camera.position.clone().sub(controls.target).normalize(),
      fromTarget: controls.target.clone(),
      fromHeight: camera.top / camera.zoom,
      direction: desired.position.clone().sub(target).normalize(),
      ...desired,
    };
  }

  function updateDisplay() {
    for (const actor of [dragons.dragon.root, dragons.membrane.root, effects.root, wingDisplay]) {
      actor.traverse(node => {
        if (node.userData.stud) node.visible = toggles.studs.checked;
        if (node.userData.edge) node.visible = toggles.edges.checked && !toggles.wire.checked;
        if (node.isMesh) node.material.wireframe = toggles.wire.checked;
      });
    }
    effects.root.visible = dragonView() && toggles.vfx.checked;
    controls.autoRotate = toggles.rotate.checked;
    updateStats();
  }
  Object.values(toggles).forEach(toggle => toggle.addEventListener('change', updateDisplay));
  byId('animation').addEventListener('change', event => {
    activeMode = event.target.value;
    started = performance.now();
    updateAnimationLabel();
    poseScene(0);
    fitCamera(true, true);
  });
  function selectWingAnimation() {
    started = performance.now();
    updateAnimationLabel();
    poseScene(0);
    fitCamera(true, true);
  }
  wingAnimation.addEventListener('change', selectWingAnimation);
  frameButtons.forEach((button, index) => button.addEventListener('click', () => {
    frameIndex = index;
    wingAnimation.value = 'frame';
    selectWingAnimation();
  }));
  viewPicker.addEventListener('change', () => {
    const wasDragon = dragonView();
    sceneView = viewPicker.value;
    const url = new URL(location.href);
    if (sceneView === 'dragon') url.searchParams.delete('view');
    else url.searchParams.set('view', sceneView);
    history.replaceState(null, '', url);
    byId('export-status').textContent = '';
    started = performance.now();
    const target = sceneView === 'exploded' ? 1 : 0;
    if (wasDragon || dragonView()) exploded = 0;
    explodeTween = { from: exploded, to: target, start: started };
    updateView();
    updateStage();
    if (cameraButtons.some(button => button.getAttribute('aria-pressed') === 'true')) {
      viewName.textContent = cameraButtons.find(button => button.dataset.camera === preset).textContent.trim();
    }
    poseScene(0, target);
    updateDisplay();
    fitCamera(true, viewName.textContent === 'Free orbit', target);
    poseScene(0);
  });
  cameraButtons.forEach(button => button.addEventListener('click', () => {
    preset = button.dataset.camera;
    cameraButtons.forEach(control => control.setAttribute('aria-pressed', String(control === button)));
    viewName.textContent = button.textContent.trim();
    fitCamera();
  }));
  byId('frame-model').addEventListener('click', () => fitCamera(true, true));
  controls.addEventListener('start', () => {
    orbiting = true;
    frameTween = undefined;
  });
  controls.addEventListener('end', () => { orbiting = false; });
  controls.addEventListener('change', () => {
    if (!orbiting && !controls.autoRotate) return;
    cameraButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
    viewName.textContent = 'Free orbit';
  });

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    studioSize.set(width, height);
    renderer.setSize(width, height, false);
    post?.setSize(width, height);
    stage.resize(width, height, cinematic && post && bloomToggle.checked ? effectPixelRatio : renderer.getPixelRatio());
    fitCamera(false, viewName.textContent === 'Free orbit');
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  updateStage();
  poseScene(0);
  updateDisplay();
  resize();

  const frame = now => {
    const elapsed = (now - started) / 1000;
    if (explodeTween) {
      const amount = THREE.MathUtils.smoothstep(now - explodeTween.start, 0, 520);
      exploded = THREE.MathUtils.lerp(explodeTween.from, explodeTween.to, amount);
      if (amount >= 1) explodeTween = undefined;
    }
    poseScene(elapsed);
    const wingDuration = { flight: flightBeatDuration, loop: wingLoopDuration }[wingAnimation.value];
    const length = dragonView() ? durations[activeMode] : wingDuration;
    const progress = !dragonView() && wingAnimation.value === 'frame' ? (frameIndex + 1) / wingFrames.length : 0;
    timeline.style.transform = `scaleX(${length ? (elapsed % length) / length : progress})`;
    if (frameTween) {
      const tween = frameTween;
      const amount = THREE.MathUtils.smoothstep(now - tween.start, 0, 440);
      const arc = new THREE.Quaternion().setFromUnitVectors(tween.fromDirection, tween.direction);
      const direction = tween.fromDirection.clone().applyQuaternion(new THREE.Quaternion().slerp(arc, amount));
      controls.target.lerpVectors(tween.fromTarget, tween.target, amount);
      camera.position.copy(controls.target).addScaledVector(direction, 21);
      const aspect = studioSize.x / studioSize.y;
      camera.zoom = 1;
      camera.top = THREE.MathUtils.lerp(tween.fromHeight, tween.halfHeight, amount);
      camera.bottom = -camera.top;
      camera.left = camera.bottom * aspect;
      camera.right = camera.top * aspect;
      camera.updateProjectionMatrix();
      if (amount >= 1) frameTween = undefined;
    }
    const delta = Math.min(0.06, (now - lastFrame) / 1000);
    controls.update(delta);
    lastFrame = now;
    if (cinematic) {
      const fire = effects.root.visible && effects.breath.visible ? Math.min(1, effects.breath.scale.z) : 0;
      stage.update(now / 1000, camera, controls.target, fire);
      for (const material of stageGlow.keys()) {
        const intensity = material.emissiveIntensity;
        stageGlow.set(material, intensity);
        material.emissiveIntensity = Math.min(1.02, intensity * 1.72);
      }
      try {
        if (post && bloomToggle.checked) post.render(delta);
        else renderer.render(scene, camera);
      } finally {
        for (const [material, intensity] of stageGlow) material.emissiveIntensity = intensity;
      }
    } else {
      renderer.render(scene, camera);
    }
  };

  const setOnline = () => {
    byId('viewport-error').hidden = true;
    rendererState.classList.add('ready');
    rendererState.lastChild.textContent = ' WebGL ready';
    renderer.setAnimationLoop(frame);
  };
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer.setAnimationLoop(null);
    showError('The WebGL connection was lost. The viewport will resume if the browser restores it.');
  });
  renderer.domElement.addEventListener('webglcontextrestored', setOnline);
  setOnline();
}

wingSamples.visible = sceneView === 'exploded';
updateView();
updateStats();
try {
  initializeViewport();
} catch (error) {
  console.error(error);
  showError('WebGL is unavailable in this browser. You can still download the model from Export.');
}
