// Fold 1 in the soft clay register: a rounded figure coding at a two-monitor
// desk, in a warm corner of a room. Copy on the left, vignette on the right.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { profile, folds } from './content.js';
import { Room, C } from './room.js';
import { Person } from './person.js';
import { initSoundToggle } from './audio.js';
import { damp } from './util.js';

// ----------------------------------------------------------------- renderer
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
const isMobile = innerWidth < 820;
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const camera = new THREE.PerspectiveCamera(28, innerWidth / innerHeight, 0.1, 100);
// the vignette sits in the right two-thirds; copy owns the left
const CAM = { pos: new THREE.Vector3(2.6, 2.7, 5.4), look: new THREE.Vector3(-1.05, 0.95, -0.3) };
const CAM_MOBILE = { pos: new THREE.Vector3(2.4, 3.0, 7.6), look: new THREE.Vector3(0.35, 1.25, -0.3) };

// ----------------------------------------------------------------- lights
scene.add(new THREE.HemisphereLight(0xfff7ea, 0xd9c6a6, 0.75));
const key = new THREE.DirectionalLight(0xfff2df, 2.0);
key.position.set(-3.5, 6.5, 4.5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = key.shadow.camera.bottom = -4;
key.shadow.camera.right = key.shadow.camera.top = 4;
key.shadow.camera.near = 1; key.shadow.camera.far = 20;
key.shadow.radius = 8;
key.shadow.blurSamples = 16;
key.shadow.bias = -0.0003;
scene.add(key);
const fill = new THREE.DirectionalLight(0xdfe9ff, 0.5);
fill.position.set(4, 2.5, 3);
scene.add(fill);

// ----------------------------------------------------------------- world
const room = new Room();
scene.add(room.group);
const person = new Person();
person.group.position.set(0.2, 0, 0.42);
person.group.rotation.y = Math.PI + 0.15;     // faces the monitors, matches the chair
scene.add(person.group);

// ----------------------------------------------------------------- ui
document.getElementById('hello').innerHTML = `Hi, my<br>name is ${profile.first}.`;
document.getElementById('line').textContent = profile.line;
document.getElementById('cta').href = `mailto:${profile.email}`;
initSoundToggle(document.getElementById('sound'));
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
let booted = false;
let nextGlance = 6, glanceUntil = 0;
const look = { x: 0, y: 0 };
const camPos = new THREE.Vector3();

function frame() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta());
  const t = timer.getElapsed();
  const base = innerWidth < 820 ? CAM_MOBILE : CAM;

  pointer.x = damp(pointer.x, target.x, 5, dt);
  pointer.y = damp(pointer.y, target.y, 5, dt);

  // mostly watching the screens; every so often a glance over the shoulder
  if (t > nextGlance) { glanceUntil = t + 1.6; nextGlance = t + 7 + Math.random() * 6; }
  const glancing = t < glanceUntil;
  look.x = damp(look.x, glancing ? -1.1 : pointer.x * 0.5, glancing ? 6 : 4, dt);
  look.y = damp(look.y, glancing ? -0.2 : pointer.y * 0.4, glancing ? 6 : 4, dt);
  person.pose({ type: glancing ? 0.2 : 1, phase: t, lookX: look.x, lookY: look.y, breathe: t });

  room.update(t, pointer);

  // debug hook: window.__portfolio.debugCam = { pos: [x,y,z], look: [x,y,z] } pins the camera
  const dbg = window.__portfolio?.debugCam;
  if (dbg) {
    camera.position.set(...dbg.pos);
    camera.lookAt(...dbg.look);
  } else {
    camPos.copy(base.pos);
    camPos.x += pointer.x * 0.2;
    camPos.y -= pointer.y * 0.1;
    camera.position.copy(camPos);
    camera.lookAt(base.look);
  }

  renderer.render(scene, camera);
  if (!booted) { booted = true; document.getElementById('loader').classList.add('done'); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__portfolio = { scene, camera, room, person, C };
