import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { ChristmasAudioEngine } from './audio.js';
import { createAuroraBorealis, createSnowGlitter } from './shaders.js';
import { buildVillageScene, getGroundHeight } from './village.js';

// =========================================================
// UI Elements
// =========================================================
const canvas = document.getElementById('christmas-canvas');
const preloaderEl = document.getElementById('preloader');
const stringLightsEl = document.getElementById('string-lights');
const heroOverlayEl = document.getElementById('hero-overlay');
const dockWrapperEl = document.getElementById('dock-wrapper');
const toastEl = document.getElementById('interaction-toast');
const fallbackEl = document.getElementById('webgl-fallback');

const musicBtn = document.getElementById('music-btn');
const musicLabel = document.getElementById('music-label');
const carolBtn = document.getElementById('carol-btn');
const carolLabel = document.getElementById('carol-label');
const viewBtn = document.getElementById('view-btn');
const viewLabel = document.getElementById('view-label');
const fireworksBtn = document.getElementById('fireworks-btn');
const lightsBtn = document.getElementById('lights-btn');
const lightsLabel = document.getElementById('lights-label');
const snowBtn = document.getElementById('snow-btn');
const snowLabel = document.getElementById('snow-label');
const qualityBtn = document.getElementById('quality-btn');
const qualityLabel = document.getElementById('quality-label');
const hideUiBtn = document.getElementById('hide-ui-btn');
const showUiBtn = document.getElementById('show-ui-btn');
const sceneHintEl = document.getElementById('scene-hint');
const giftCardEl = document.getElementById('gift-card');
const giftCardTitleEl = document.getElementById('gift-card-title');
const giftCardMessageEl = document.getElementById('gift-card-message');
const giftCardCloseBtn = document.getElementById('gift-card-close');

const isTouchDevice = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const isMobileViewport = () => window.innerWidth < 768;
if (isTouchDevice && sceneHintEl) {
  sceneHintEl.textContent = 'Drag to orbit · Pinch to zoom · Tap tree, gifts, or sky';
}

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2500);
}

let giftCardTimer = null;
function showGiftCard(title, message) {
  giftCardTitleEl.textContent = title;
  giftCardMessageEl.textContent = message;
  giftCardEl.hidden = false;
  requestAnimationFrame(() => giftCardEl.classList.add('is-visible'));
  clearTimeout(giftCardTimer);
  giftCardTimer = window.setTimeout(hideGiftCard, 7000);
}

function hideGiftCard() {
  giftCardEl.classList.remove('is-visible');
  clearTimeout(giftCardTimer);
  window.setTimeout(() => {
    if (!giftCardEl.classList.contains('is-visible')) {
      giftCardEl.hidden = true;
    }
  }, 280);
}

giftCardCloseBtn.addEventListener('click', hideGiftCard);

const LIGHT_MODES = [
  { name: 'Classic', colors: [0xff4d5a, 0xffd166, 0x3ddc97, 0x6ec6ff] },
  { name: 'Warm Gold', colors: [0xffe08a, 0xffbe55, 0xfff3c4, 0xf2a649] },
  { name: 'Frost', colors: [0x8ef9f3, 0x89b4ff, 0xffffff, 0xc3b1ff] },
];
let lightModeIdx = 0;

function renderStringLights() {
  const count = Math.max(16, Math.min(36, Math.floor(window.innerWidth / 44)));
  const hexColors = LIGHT_MODES[lightModeIdx].colors.map(
    (c) => `#${c.toString(16).padStart(6, '0')}`
  );
  stringLightsEl.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const bulb = document.createElement('span');
    bulb.className = 'string-bulb';
    bulb.style.setProperty('--bulb-color', hexColors[i % hexColors.length]);
    bulb.style.setProperty('--dur', `${1.7 + (i % 5) * 0.4}s`);
    bulb.style.setProperty('--del', `${(i % 7) * 0.25}s`);
    stringLightsEl.appendChild(bulb);
  }
}

const music = new ChristmasAudioEngine();

// =========================================================
// WebGL Renderer, Scene & Post-Processing Bloom
// =========================================================
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  } catch {
    preloaderEl.classList.add('is-done');
    fallbackEl.hidden = false;
    throw new Error('WebGL unavailable');
  }
}

let highQuality = true;
const getTargetDpr = () =>
  highQuality ? Math.min(window.devicePixelRatio, isMobileViewport() ? 1.5 : 2) : 1;

renderer.setPixelRatio(getTargetDpr());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050b18);
scene.fog = new THREE.FogExp2(0x071226, 0.0135);

const getResponsiveFov = (aspect) => (aspect < 0.8 ? 58 : aspect < 1.1 ? 52 : 48);
const initialAspect = window.innerWidth / window.innerHeight;
const camera = new THREE.PerspectiveCamera(getResponsiveFov(initialAspect), initialAspect, 0.1, 180);

const CAMERA_PRESETS = [
  {
    name: 'Village',
    pos: new THREE.Vector3(0, 8.2, 23.0),
    target: new THREE.Vector3(0, 3.2, 0),
    autoRotate: true,
    followSleigh: false,
  },
  {
    name: 'Tree & Gifts',
    pos: new THREE.Vector3(5.6, 4.4, 9.2),
    target: new THREE.Vector3(0, 3.4, 0),
    autoRotate: true,
    followSleigh: false,
  },
  {
    name: 'Follow Sleigh',
    pos: new THREE.Vector3(12, 14, 14),
    target: new THREE.Vector3(0, 11, 0),
    autoRotate: false,
    followSleigh: true,
  },
  {
    name: 'Frozen Pond',
    pos: new THREE.Vector3(-12.5, 4.2, 14.5),
    target: new THREE.Vector3(-3.0, 2.0, 3.0),
    autoRotate: false,
    followSleigh: false,
  },
];

function getPresetCameraPos(preset, aspect) {
  if (aspect >= 0.85 || preset.followSleigh) return preset.pos.clone();
  const offset = preset.pos.clone().sub(preset.target).multiplyScalar(1.22);
  return preset.target.clone().add(offset);
}

let presetIdx = 0;
camera.position.copy(getPresetCameraPos(CAMERA_PRESETS[0], initialAspect));

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(CAMERA_PRESETS[0].target);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.enablePan = false;
controls.minDistance = 7;
controls.maxDistance = 44;
controls.maxPolarAngle = Math.PI * 0.468;
controls.minPolarAngle = 0.16;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.34;
controls.touches = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN,
};

let activeTween = null;
let followSleighMode = false;
let resumeRotateTimer = null;

controls.addEventListener('start', () => {
  activeTween = null;
  followSleighMode = false;
  controls.autoRotate = false;
  clearTimeout(resumeRotateTimer);
});
controls.addEventListener('end', () => {
  if (!followSleighMode) {
    resumeRotateTimer = window.setTimeout(() => {
      controls.autoRotate = true;
    }, 5500);
  }
});

// Post-processing pipeline
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.52, // strength
  0.45, // radius
  0.76  // threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// =========================================================
// Lights, Shaders & Village Assembly
// =========================================================
const hemiLight = new THREE.HemisphereLight(0x5276b8, 0x162436, 0.72);
scene.add(hemiLight);

const moonLight = new THREE.DirectionalLight(0xc2daff, 1.05);
moonLight.position.set(-18, 22, -24);
moonLight.castShadow = true;
const shadowRes = isMobileViewport() ? 512 : 1024;
moonLight.shadow.mapSize.set(shadowRes, shadowRes);
moonLight.shadow.camera.near = 2;
moonLight.shadow.camera.far = 75;
moonLight.shadow.camera.left = -28;
moonLight.shadow.camera.right = 28;
moonLight.shadow.camera.top = 28;
moonLight.shadow.camera.bottom = -28;
scene.add(moonLight);

const aurora = createAuroraBorealis();
scene.add(aurora.mesh);

const snowGlitter = createSnowGlitter(getGroundHeight, 780);
scene.add(snowGlitter.points);

const village = buildVillageScene(scene, LIGHT_MODES);

// =========================================================
// Sleigh Stardust Trail, Falling Snow & Fireworks
// =========================================================
const sleighTrail = [];
const trailGeo = new THREE.SphereGeometry(0.09, 6, 6);

function emitSleighSpark(pos) {
  const p = new THREE.Mesh(
    trailGeo,
    new THREE.MeshBasicMaterial({
      color: Math.random() > 0.3 ? 0xffe48f : 0xffffff,
      transparent: true,
      opacity: 0.9,
    })
  );
  p.position
    .copy(pos)
    .add(
      new THREE.Vector3(
        (Math.random() - 0.5) * 0.65,
        (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.65
      )
    );
  p.userData = { life: 1.0 };
  scene.add(p);
  sleighTrail.push(p);
}

const MAX_SNOW = isMobileViewport() ? 1300 : 2200;
const GENTLE_SNOW = isMobileViewport() ? 650 : 1050;
let activeSnowCount = GENTLE_SNOW;
const snowPositions = new Float32Array(MAX_SNOW * 3);
const snowSpeeds = new Float32Array(MAX_SNOW);

for (let i = 0; i < MAX_SNOW; i++) {
  snowPositions[i * 3] = (Math.random() - 0.5) * 60;
  snowPositions[i * 3 + 1] = Math.random() * 28;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 60;
  snowSpeeds[i] = 1.4 + Math.random() * 2.2;
}

const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
snowGeo.setDrawRange(0, activeSnowCount);
const snowPoints = new THREE.Points(
  snowGeo,
  new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.86 })
);
scene.add(snowPoints);

const fireworks = [];
const fwColors = [0xffd166, 0xff4d5a, 0x3ddc97, 0x70d6ff, 0xf7a8ff];

function launchFirework(targetX, targetY, targetZ) {
  const ox = targetX ?? (Math.random() - 0.5) * 28;
  const oy = targetY ?? 11 + Math.random() * 8;
  const oz = targetZ ?? -8 - Math.random() * 14;

  const count = isMobileViewport() ? 55 : 85;
  const positions = new Float32Array(count * 3);
  const velocities = [];
  const color = new THREE.Color(fwColors[Math.floor(Math.random() * fwColors.length)]);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = ox;
    positions[i * 3 + 1] = oy;
    positions[i * 3 + 2] = oz;

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const speed = 3.2 + Math.random() * 5.4;

    velocities.push(
      new THREE.Vector3(
        speed * Math.sin(phi) * Math.cos(theta),
        speed * Math.cos(phi),
        speed * Math.sin(phi) * Math.sin(theta)
      )
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size: 0.36,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);
  fireworks.push({ points, velocities, life: 1.0 });
  music.chime(880 + Math.random() * 320, 0.55, 0.045);
}

// =========================================================
// 3D Raycasting Interactions
// =========================================================
const raycaster = new THREE.Raycaster();
const pointerDownPos = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos.set(e.clientX, e.clientY);
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 14) return;

  const ndc = new THREE.Vector2(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(village.interactiveTargets, false);

  if (hits.length > 0) {
    const hit = hits[0].object;
    const type = hit.userData.interactiveType;
    if (type === 'tree') {
      treePulseTimer = 1.0;
      music.chime(659.25 + Math.random() * 320, 0.9, 0.075);
      showToast('The Christmas tree shimmers with golden warmth!');
    } else if (type === 'gift') {
      const group = hit.userData.giftGroup;
      group.userData.bounce = 1.0;
      music.chime(783.99, 0.75, 0.075);
      showGiftCard(group.userData.title, group.userData.message);
    } else if (type === 'sleigh') {
      for (let i = 0; i < 14; i++) emitSleighSpark(village.sleighSystem.position);
      music.chime(1046.5, 0.9, 0.08);
      window.setTimeout(() => music.chime(1318.5, 0.8, 0.065), 110);
      showToast("Ho Ho Ho! Santa's sleigh jingles across the stars!");
    }
    return;
  }

  const skyPoint = raycaster.ray.origin
    .clone()
    .add(raycaster.ray.direction.clone().multiplyScalar(28));
  if (skyPoint.y > 4) {
    launchFirework(skyPoint.x, Math.min(21, Math.max(8, skyPoint.y)), skyPoint.z);
  }
});

// =========================================================
// Dock Controls
// =========================================================
musicBtn.addEventListener('click', () => {
  const isOn = music.toggle();
  musicBtn.setAttribute('aria-pressed', String(isOn));
  musicLabel.textContent = isOn ? 'Music: On' : 'Music: Off';
  showToast(isOn ? `Playing: ${music.currentCarol.title}` : 'Music paused');
});

carolBtn.addEventListener('click', () => {
  const carol = music.cycleCarol();
  carolLabel.textContent = carol.short;
  showToast(`Carol selected: ${carol.title}`);
});

viewBtn.addEventListener('click', () => {
  presetIdx = (presetIdx + 1) % CAMERA_PRESETS.length;
  const preset = CAMERA_PRESETS[presetIdx];
  viewLabel.textContent = `View: ${preset.name}`;
  followSleighMode = preset.followSleigh;
  controls.autoRotate = preset.autoRotate;
  activeTween = {
    pos: getPresetCameraPos(preset, window.innerWidth / window.innerHeight),
    target: preset.target.clone(),
  };
  showToast(`Camera view: ${preset.name}`);
});

fireworksBtn.addEventListener('click', () => {
  launchFirework();
  window.setTimeout(() => launchFirework(), 220);
  window.setTimeout(() => launchFirework(), 440);
  showToast('Festive fireworks launched!');
});

lightsBtn.addEventListener('click', () => {
  lightModeIdx = (lightModeIdx + 1) % LIGHT_MODES.length;
  lightsLabel.textContent = `Lights: ${LIGHT_MODES[lightModeIdx].name}`;
  village.applyLightPalette(lightModeIdx);
  renderStringLights();
});

let blizzard = false;
snowBtn.addEventListener('click', () => {
  blizzard = !blizzard;
  activeSnowCount = blizzard ? MAX_SNOW : GENTLE_SNOW;
  snowGeo.setDrawRange(0, activeSnowCount);
  snowLabel.textContent = blizzard ? 'Snow: Flurry' : 'Snow: Gentle';
});

qualityBtn.addEventListener('click', () => {
  highQuality = !highQuality;
  renderer.setPixelRatio(getTargetDpr());
  qualityLabel.textContent = highQuality ? 'Quality: Bloom' : 'Quality: Saver';
  showToast(highQuality ? 'Cinematic bloom enabled' : 'Battery-saver rendering mode');
});

function setPhotoMode(hidden) {
  heroOverlayEl.classList.toggle('is-ui-hidden', hidden);
  dockWrapperEl.classList.toggle('is-ui-hidden', hidden);
  showUiBtn.hidden = !hidden;
}

hideUiBtn.addEventListener('click', () => setPhotoMode(true));
showUiBtn.addEventListener('click', () => setPhotoMode(false));

// =========================================================
// Animation Loop
// =========================================================
let treePulseTimer = 0;
let lastTime = performance.now();
let elapsed = 0;
let firstFrameRendered = false;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  // Update Shaders
  aurora.uniforms.uTime.value = elapsed;
  snowGlitter.uniforms.uTime.value = elapsed;

  // Smooth Camera Preset Tweening or Follow-Sleigh Tracking
  if (followSleighMode) {
    const sPos = village.sleighSystem.position;
    const desiredTarget = sPos.clone();
    const offset = new THREE.Vector3(-4.5, 2.2, -7.5).applyQuaternion(
      village.sleighSystem.quaternion
    );
    const desiredCam = sPos.clone().add(offset);
    camera.position.lerp(desiredCam, 0.05);
    controls.target.lerp(desiredTarget, 0.08);
  } else if (activeTween) {
    camera.position.lerp(activeTween.pos, 0.07);
    controls.target.lerp(activeTween.target, 0.07);
    if (
      camera.position.distanceTo(activeTween.pos) < 0.08 &&
      controls.target.distanceTo(activeTween.target) < 0.08
    ) {
      activeTween = null;
    }
  }
  controls.update();

  // Tree Lights & Ornaments
  treePulseTimer = Math.max(0, treePulseTimer - dt * 1.4);
  village.starTopper.rotation.y += dt * (0.9 + treePulseTimer * 3.0);
  village.treePointLight.intensity =
    6.0 + Math.sin(elapsed * 2.5) * 0.65 + treePulseTimer * 4.5;

  for (let i = 0; i < village.treeOrnaments.length; i++) {
    const orb = village.treeOrnaments[i];
    orb.material.emissiveIntensity =
      0.7 + 0.5 * Math.sin(elapsed * 2.8 + orb.userData.phase) + treePulseTimer * 1.8;
  }

  for (let i = 0; i < village.garlandBulbs.length; i++) {
    const b = village.garlandBulbs[i];
    b.material.emissiveIntensity = 1.1 + 0.7 * Math.sin(elapsed * 3.1 + b.userData.phase);
  }

  // Gifts & Snowman
  village.giftBoxes.forEach((g) => {
    if (g.userData.bounce > 0) {
      g.userData.bounce = Math.max(0, g.userData.bounce - dt * 2.2);
      g.position.y = g.userData.baseY + Math.sin(g.userData.bounce * Math.PI) * 0.55;
      g.rotation.y += dt * 4.2;
    } else {
      g.position.y = g.userData.baseY;
    }
  });
  village.snowman.rotation.z = Math.sin(elapsed * 1.6) * 0.04;

  // Santa Sleigh Orbit + Banking + Galloping Reindeer Legs
  const sleighAngle = elapsed * 0.24;
  const sx = Math.cos(sleighAngle) * 19.0;
  const sz = Math.sin(sleighAngle) * 14.0 - 3.0;
  const sy = 12.2 + Math.sin(sleighAngle * 2) * 1.5;
  const prevPos = village.sleighSystem.position.clone();
  village.sleighSystem.position.set(sx, sy, sz);

  const nextA = sleighAngle + 0.04;
  const lookTarget = new THREE.Vector3(
    Math.cos(nextA) * 19.0,
    12.2 + Math.sin(nextA * 2) * 1.5,
    Math.sin(nextA) * 14.0 - 3.0
  );
  village.sleighSystem.lookAt(lookTarget);
  village.sleighSystem.rotateZ(0.14); // Gentle inward bank while turning

  for (let i = 0; i < village.deerLegs.length; i++) {
    const leg = village.deerLegs[i];
    leg.rotation.x = Math.sin(elapsed * 10.5 + leg.userData.phase) * 0.65;
  }

  if (Math.random() < 0.5 && prevPos.lengthSq() > 0) {
    emitSleighSpark(village.sleighSystem.position);
  }

  for (let i = sleighTrail.length - 1; i >= 0; i--) {
    const p = sleighTrail[i];
    p.userData.life -= dt * 0.85;
    p.position.y -= dt * 0.35;
    p.material.opacity = Math.max(0, p.userData.life);
    p.scale.setScalar(Math.max(0.01, p.userData.life));
    if (p.userData.life <= 0) {
      scene.remove(p);
      p.material.dispose();
      sleighTrail.splice(i, 1);
    }
  }

  // Chimney Smoke
  village.smokeParticles.forEach((puff) => {
    puff.userData.life += dt * 0.24;
    if (puff.userData.life > 1) puff.userData.life = 0;
    const t = puff.userData.life;
    puff.position.set(
      puff.userData.origin.x + Math.sin(t * 6 + elapsed) * 0.22 + t * 0.4,
      puff.userData.origin.y + t * 2.8,
      puff.userData.origin.z + Math.cos(t * 4) * 0.15
    );
    puff.scale.setScalar(0.6 + t * 1.4);
    puff.material.opacity = (1 - t) * 0.34;
  });

  // Falling 3D Snow
  const sPos = snowGeo.attributes.position.array;
  const speedMult = blizzard ? 1.85 : 1.0;
  for (let i = 0; i < activeSnowCount; i++) {
    const idx = i * 3;
    sPos[idx + 1] -= snowSpeeds[i] * speedMult * dt;
    sPos[idx] += Math.sin(elapsed * 0.8 + i) * 0.35 * dt;
    if (sPos[idx + 1] < 0) {
      sPos[idx + 1] = 28;
      sPos[idx] = (Math.random() - 0.5) * 60;
      sPos[idx + 2] = (Math.random() - 0.5) * 60;
    }
  }
  snowGeo.attributes.position.needsUpdate = true;

  // Fireworks
  for (let i = fireworks.length - 1; i >= 0; i--) {
    const fw = fireworks[i];
    fw.life -= dt * 0.72;
    const arr = fw.points.geometry.attributes.position.array;
    for (let j = 0; j < fw.velocities.length; j++) {
      const v = fw.velocities[j];
      v.y -= 2.9 * dt;
      v.multiplyScalar(0.985);
      arr[j * 3] += v.x * dt;
      arr[j * 3 + 1] += v.y * dt;
      arr[j * 3 + 2] += v.z * dt;
    }
    fw.points.geometry.attributes.position.needsUpdate = true;
    fw.points.material.opacity = Math.max(0, fw.life);

    if (fw.life <= 0) {
      scene.remove(fw.points);
      fw.points.geometry.dispose();
      fw.points.material.dispose();
      fireworks.splice(i, 1);
    }
  }

  if (highQuality) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }

  if (!firstFrameRendered) {
    firstFrameRendered = true;
    window.setTimeout(() => preloaderEl.classList.add('is-done'), 250);
  }
}

function handleViewportResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / h;
  camera.fov = getResponsiveFov(aspect);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  const dpr = getTargetDpr();
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
  snowGlitter.uniforms.uPixelRatio.value = dpr;
  renderStringLights();
}

window.addEventListener('resize', handleViewportResize);
window.addEventListener('orientationchange', () => {
  window.setTimeout(handleViewportResize, 150);
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    lastTime = performance.now();
  }
});

renderStringLights();
requestAnimationFrame(animate);
