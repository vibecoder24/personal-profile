// The house, seen from one high three-quarter angle. Scroll glides the camera
// from room to room; the figure walks through the doorway ahead of it; the
// light and the page colours cross-fade to the next room's mood.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rooms } from './content.js';
import { C } from './room.js';
import { Person } from './person.js';
import { House, W } from './house.js';
import { initSoundToggle } from './audio.js';
import { damp, clamp } from './util.js';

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
// the vignette sits in the right two-thirds; copy owns the left. Room 0 frame;
// every other room is the same frame shifted by W along x.
const CAM = { pos: new THREE.Vector3(2.6, 2.7, 5.4), look: new THREE.Vector3(-1.05, 0.95, -0.3) };
const CAM_MOBILE = { pos: new THREE.Vector3(2.4, 3.0, 7.6), look: new THREE.Vector3(0.35, 1.25, -0.3) };

// ----------------------------------------------------------------- lights
const hemi = new THREE.HemisphereLight(0xfff7ea, 0xd9c6a6, 0.75);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff2df, 2.0);
key.position.set(-3.5, 6.5, 4.5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = key.shadow.camera.bottom = -4.5;
key.shadow.camera.right = key.shadow.camera.top = 4.5;
key.shadow.camera.near = 1; key.shadow.camera.far = 20;
key.shadow.radius = 8;
key.shadow.blurSamples = 16;
// VSM stores half-float depth and draws receivers into the map too; a bias
// under one half-float step lets the floor shadow itself in patches.
key.shadow.bias = -0.0012;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xdfe9ff, 0.5);
fill.position.set(4, 2.5, 3);
scene.add(fill, fill.target);

// ----------------------------------------------------------------- world
const house = new House(scene);
house.ensure(0);
const person = new Person();
scene.add(person.group);

// ----------------------------------------------------------------- ui
const N = rooms.length;
document.documentElement.style.setProperty('--rooms', N);
const overlay = document.getElementById('overlay');
const foldEls = rooms.map((r, i) => {
  const s = document.createElement('section');
  s.className = 'fold' + (i === 0 ? ' fold-hero' : '');
  s.dataset.fold = r.id;
  const cta = r.cta ? `<a class="cta" href="${r.cta.href}"${r.cta.href === '#' ? ' aria-disabled="true"' : ''}>${r.cta.label}</a>` : '';
  // only the study gets the big headline; every other room keeps its copy quiet
  const heading = i === 0 ? `<h1>${r.headline}</h1>` : `<h2>${r.headline}</h2>`;
  s.innerHTML = `<div class="copy">${heading}<p>${r.line}</p>${cta}</div>`;
  overlay.appendChild(s);
  return s;
});
initSoundToggle(document.getElementById('sound'));
const scroller = document.getElementById('scroller');
const gotoRoom = (i) => scrollTo({ top: i * (scroller.offsetHeight / N), behavior: 'smooth' });
const dots = document.getElementById('dots');
const dotEls = rooms.map((r, i) => {
  const a = document.createElement('a');
  a.href = `#${r.id}`;
  a.innerHTML = `<span>${r.label}</span>`;
  a.addEventListener('click', (e) => { e.preventDefault(); gotoRoom(i); });
  dots.appendChild(a);
  return a;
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
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
let f = 0;                       // damped scroll progress, in rooms
let fig = house.figure(0);
const cssVars = { bg: '', ink: '', muted: '' };
const mutedCol = new THREE.Color();

function setVar(name, value) {
  if (cssVars[name] === value) return;
  cssVars[name] = value;
  document.documentElement.style.setProperty(`--${name}`, value);
}

function frame() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta());
  const t = timer.getElapsed();
  const base = innerWidth < 820 ? CAM_MOBILE : CAM;
  const dbg = window.__portfolio;

  pointer.x = damp(pointer.x, target.x, 5, dt);
  pointer.y = damp(pointer.y, target.y, 5, dt);

  // scroll → progress. One fold of scroll per room.
  const fTarget = clamp(scrollY / (scroller.offsetHeight / N), 0, N - 1);
  f = damp(f, fTarget, 6, dt);
  if (Math.abs(f - fTarget) < 1e-4) f = fTarget;
  if (dbg.debugProgress != null) f = dbg.debugProgress;
  const fCam = house.cameraProgress(f);
  const cur = Math.round(fCam);
  house.ensure(cur);

  // the figure: seated and typing in the study, otherwise standing or walking
  fig = house.figure(f);
  person.group.position.set(fig.x, 0, fig.z);
  person.group.rotation.y = fig.ry;
  // mostly watching the screens; every so often a glance over the shoulder
  if (t > nextGlance) { glanceUntil = t + 1.6; nextGlance = t + 7 + Math.random() * 6; }
  const glancing = t < glanceUntil && fig.type > 0.5;
  const lookScale = 0.5 - 0.3 * fig.stand;
  look.x = damp(look.x, glancing ? -1.1 : pointer.x * lookScale, glancing ? 6 : 4, dt);
  look.y = damp(look.y, glancing ? -0.2 : pointer.y * lookScale * 0.8, glancing ? 6 : 4, dt);
  person.pose({ stand: fig.stand, walk: fig.walk, stride: fig.stride, rest: fig.leave, type: fig.type * (glancing ? 0.2 : 1), phase: t, lookX: look.x, lookY: look.y, breathe: t });
  house.applyLeave(fig);
  house.update(t, pointer, fCam);

  // mood: lights and page colours cross-fade at the threshold
  const m = house.moodAt(fCam);
  hemi.color.copy(m.sky); hemi.groundColor.copy(m.ground);
  key.color.copy(m.key); key.intensity = m.keyI;
  fill.intensity = m.fillI;
  scene.environmentIntensity = m.env;
  setVar('bg', `#${m.bg.getHexString()}`);
  setVar('ink', `#${m.ink.getHexString()}`);
  setVar('muted', `#${mutedCol.lerpColors(m.ink, m.bg, 0.38).getHexString()}`);

  // camera and lights glide along the house
  const dx = fCam * W;
  key.position.set(-3.5 + dx, 6.5, 4.5); key.target.position.set(dx, 0, 0);
  fill.position.set(4 + dx, 2.5, 3); fill.target.position.set(dx, 0, 0);
  // debug hook: window.__portfolio.debugCam = { pos: [x,y,z], look: [x,y,z] } pins the camera
  if (dbg.debugCam) {
    camera.position.set(...dbg.debugCam.pos);
    camera.lookAt(...dbg.debugCam.look);
  } else {
    camPos.copy(base.pos);
    camPos.x += dx + pointer.x * 0.2;
    camPos.y -= pointer.y * 0.1;
    camera.position.copy(camPos);
    camLook.copy(base.look); camLook.x += dx;
    camera.lookAt(camLook);
  }

  // copy: each room's fold is legible only while the camera is in that room
  foldEls.forEach((el, j) => {
    const d = fCam - j;
    const op = clamp(1 - Math.abs(d) * 2.4, 0, 1);
    el.style.opacity = op.toFixed(3);
    el.style.visibility = op > 0.02 ? '' : 'hidden';
    el.style.transform = `translate3d(0, ${(-d * 40).toFixed(1)}px, 0)`;
  });
  dotEls.forEach((a, j) => a.classList.toggle('on', j === cur));

  renderer.render(scene, camera);
  if (!booted && house.ready(0)) { booted = true; document.getElementById('loader').classList.add('done'); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__portfolio = {
  scene, camera, house, person, C, renderer, key,
  debugCam: null,
  debugProgress: null,
  goto: gotoRoom,
  debugInfo: () => ({ f, fCam: house.cameraProgress(f), fig, cam: camera.position.toArray().map((v) => +v.toFixed(2)), rooms: house.rooms.map((r) => r.state) }),
};
