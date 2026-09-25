// Fold 1 prototype: the minifig at the console, the name assembling on the
// big screen from tiles in the tray, head and hands following the cursor.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { profile, folds, palette } from './content.js';
import { Minifig } from './minifig.js';
import { Desk, SCREEN } from './desk.js';
import { Assembly, letterTile } from './assembly.js';
import { initSoundToggle } from './audio.js';
import { damp, clamp, lerp } from './util.js';

// ----------------------------------------------------------------- renderer
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const isMobile = innerWidth < 820;
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(palette.paper);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 60);
const CAM = { pos: new THREE.Vector3(3.9, 2.7, 3.4), look: new THREE.Vector3(0.2, 1.55, -0.7) };
const CAM_MOBILE = { pos: new THREE.Vector3(3.4, 3.2, 7.4), look: new THREE.Vector3(0.3, 1.3, -0.6) };

// ----------------------------------------------------------------- lights
scene.add(new THREE.HemisphereLight(0xffffff, 0xd8cfbf, 0.9));
const sun = new THREE.DirectionalLight(0xfff4e0, 2.2);
sun.position.set(3.5, 6, 2.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = sun.shadow.camera.bottom = -5;
sun.shadow.camera.right = sun.shadow.camera.top = 5;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 16;
sun.shadow.radius = 6;
sun.shadow.blurSamples = 12;
sun.shadow.bias = -0.0004;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xcfe0ff, 0.6);
fill.position.set(-4, 3, 3);
scene.add(fill);

// ----------------------------------------------------------------- world
const desk = new Desk();
scene.add(desk.group);

const fig = new Minifig();
fig.group.position.set(0, 0.03, 0.25);
fig.group.rotation.y = Math.PI;          // faces the screen (-z)
scene.add(fig.group);

// The name: tiles start in the tray, land in a row on the screen.
const letters = [...profile.screenName];
const tile = 0.3, gap = 0.06;
const rowW = letters.length * tile + (letters.length - 1) * gap;
desk.group.updateMatrixWorld(true);
const parts = letters.map((ch, i) => {
  const mesh = letterTile(ch, palette.tiles[i % palette.tiles.length], tile);
  // tray positions: two staggered rows, slightly jumbled
  const col = i % 4, row = Math.floor(i / 4);
  const from = new THREE.Vector3(desk.tray.position.x - 0.32 + col * 0.21, desk.tray.position.y + 0.17, desk.tray.position.z - 0.08 + row * 0.16);
  const fromRot = new THREE.Euler(-Math.PI / 2 + 0.15, (Math.random() - 0.5) * 0.5, 0);
  // slot positions: on the screen face, in screen-local space converted to world
  const local = new THREE.Vector3(-rowW / 2 + tile / 2 + i * (tile + gap), 0.3, tile * 0.15 + 0.01);
  const to = desk.screen.localToWorld(local.clone());
  const toRot = new THREE.Euler(SCREEN.tilt, 0, 0);
  return { mesh, from, to, fromRot, toRot };
});
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const assembly = new Assembly(scene, parts, { delay: 1.1, step: 0.34, duration: 0.64, arc: 0.5 });
if (reduced) assembly.finish();

// a small caption under the name once it lands
const caption = captionPlane(profile.role.toUpperCase());
caption.position.set(0, -0.02, 0.012);   // flat on the screen face, just above it
caption.material.opacity = 0;
desk.screen.add(caption);

// ----------------------------------------------------------------- ui
document.getElementById('role').textContent = `${profile.role} · ${profile.location}`;
document.getElementById('line').textContent = profile.line;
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
let nextBlink = 2.5, blinkUntil = 0;
let nextGlance = 7, glanceUntil = 0;
const look = { x: 0, y: 0 };
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();

function frame() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta());
  const t = timer.getElapsed();
  const mobile = innerWidth < 820;
  const base = mobile ? CAM_MOBILE : CAM;

  pointer.x = damp(pointer.x, target.x, 6, dt);
  pointer.y = damp(pointer.y, target.y, 6, dt);

  // occasional glance at the viewer; otherwise the head follows the cursor
  if (t > nextGlance) { glanceUntil = t + 1.4; nextGlance = t + 6 + Math.random() * 6; }
  const glancing = t < glanceUntil;
  const wantX = glancing ? 1.0 : pointer.x * 0.9;
  const wantY = glancing ? -0.25 : pointer.y * 0.7;
  look.x = damp(look.x, wantX, glancing ? 8 : 5, dt);
  look.y = damp(look.y, wantY, glancing ? 8 : 5, dt);
  if (t > nextBlink) { blinkUntil = t + 0.12; nextBlink = t + 2 + Math.random() * 4; }
  fig.setBlink(t < blinkUntil ? 1 : 0);

  // typing slows while a tile is in flight, and the hand near the tray lifts
  const flying = assembly.active;
  fig.pose({ sit: 1, type: flying ? 0.2 : 1, phase: t, lookX: look.x, lookY: look.y, breathe: t });
  if (flying) {
    // right arm reaches toward the tile in flight
    const arm = fig.arms[1];
    arm.shoulder.rotation.x = lerp(arm.shoulder.rotation.x, -110 * Math.PI / 180, 0.8);
    arm.shoulder.rotation.z = lerp(arm.shoulder.rotation.z, 40 * Math.PI / 180, 0.8);
    arm.elbow.rotation.x = lerp(arm.elbow.rotation.x, -10 * Math.PI / 180, 0.8);
  }

  assembly.update(dt);
  const p = assembly.progress;
  caption.material.opacity = clamp((p - 0.92) / 0.08, 0, 1);
  // landed tiles breathe with the cursor, as if the screen were a window
  for (const part of assembly.parts) {
    if (part.mesh.position.distanceToSquared(part.to) < 1e-4 || assembly.done) {
      part.mesh.rotation.y = pointer.x * 0.08;
      part.mesh.rotation.x = SCREEN.tilt - pointer.y * 0.05;
    }
  }

  desk.update(t);

  // camera: fixed, with a little parallax
  camPos.copy(base.pos);
  camPos.x += pointer.x * 0.25;
  camPos.y -= pointer.y * 0.12;
  camLook.copy(base.look);
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  renderer.render(scene, camera);
  if (!booted) { booted = true; document.getElementById('loader').classList.add('done'); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function captionPlane(text) {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 160;
  const x = c.getContext('2d');
  x.font = '600 64px Fredoka, Nunito, system-ui, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#2f7cf6';
  x.letterSpacing = '8px';
  x.fillText(text, 1024, 80);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 0.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  return m;
}

window.__portfolio = { scene, camera, fig, desk, assembly };
