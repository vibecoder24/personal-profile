// Fold 1 in the quiet register: a desk under soft studio light, the name
// typing itself onto the CRT, small mono labels in the corner.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { profile, folds } from './content.js';
import { Office } from './office.js';
import { initSoundToggle } from './audio.js';
import { damp } from './util.js';

// ----------------------------------------------------------------- renderer
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
const isMobile = innerWidth < 820;
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 0);           // the page gradient shows through
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

// a long lens from high and far: little perspective, like a product shot
const camera = new THREE.PerspectiveCamera(18, innerWidth / innerHeight, 0.1, 100);
const CAM = { pos: new THREE.Vector3(5.2, 5.6, 7.4), look: new THREE.Vector3(0.15, 0.45, 0.1) };
const CAM_MOBILE = { pos: new THREE.Vector3(7.4, 8.4, 10.8), look: new THREE.Vector3(0.15, 0.4, 0.1) };

// ----------------------------------------------------------------- lights
scene.add(new THREE.HemisphereLight(0xf2f3f5, 0xb8babd, 0.7));
const key = new THREE.DirectionalLight(0xffffff, 1.9);
key.position.set(-3, 7, 4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = key.shadow.camera.bottom = -3;
key.shadow.camera.right = key.shadow.camera.top = 3;
key.shadow.camera.near = 1; key.shadow.camera.far = 20;
key.shadow.radius = 9;
key.shadow.blurSamples = 16;
key.shadow.bias = -0.0003;
scene.add(key);
const rim = new THREE.DirectionalLight(0xe8ecf2, 0.5);
rim.position.set(4, 3, -5);
scene.add(rim);

// ----------------------------------------------------------------- world
const office = new Office();
scene.add(office.group);

// ----------------------------------------------------------------- ui
document.getElementById('name').textContent = profile.name;
document.getElementById('role').textContent = profile.roleShort;
initSoundToggle(document.getElementById('sound'));
const clock = document.getElementById('clock');
function tickClock() {
  clock.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' });
}
tickClock();
setInterval(tickClock, 1000);
const dots = document.getElementById('dots');
folds.forEach((f, i) => {
  const a = document.createElement('a');
  a.href = `#${f.id}`;
  a.innerHTML = `<span>${f.label}</span>`;
  if (i === 0) a.classList.add('on');
  a.addEventListener('click', (e) => e.preventDefault());
  dots.appendChild(a);
});

// ----------------------------------------------------------------- input
const pointer = new THREE.Vector2(0, 0);
const target = new THREE.Vector2(0, 0);
addEventListener('pointermove', (e) => target.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true });
addEventListener('pointerleave', () => target.set(0, 0));
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

// ----------------------------------------------------------------- loop
const timer = new THREE.Timer();
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let booted = false;
const camPos = new THREE.Vector3();

function frame() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta());
  const t = timer.getElapsed();
  const base = innerWidth < 820 ? CAM_MOBILE : CAM;

  pointer.x = damp(pointer.x, target.x, 5, dt);
  pointer.y = damp(pointer.y, target.y, 5, dt);

  office.typeTo(profile.screenLine, reduced ? 1e6 : t);
  office.update(t, pointer);

  camPos.copy(base.pos);
  camPos.x += pointer.x * 0.35;
  camPos.y -= pointer.y * 0.2;
  camera.position.copy(camPos);
  camera.lookAt(base.look);

  renderer.render(scene, camera);
  if (!booted) { booted = true; document.getElementById('loader').classList.add('done'); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__portfolio = { scene, camera, office };
