// The house as a stack of frames. Each room is one full-screen frame; scroll
// snaps from frame to frame and the cut is a hard vertical wipe. No text on
// the frames: a small game-style HUD names the room, and rooms that can be
// played expose a Play button that hands the pointer to the room.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rooms } from './content.js';
import { C } from './room.js';
import { Person } from './person.js';
import { House, W } from './house.js';
import { initSoundToggle, snap } from './audio.js';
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
// one frame per room: the same three-quarter view shifted by W along x
const CAM = { pos: new THREE.Vector3(2.6, 2.7, 5.4), look: new THREE.Vector3(-0.2, 0.95, -0.3) };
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
const scroller = document.getElementById('scroller');
for (let i = 0; i < N; i++) { const s = document.createElement('div'); s.className = 'frame'; scroller.appendChild(s); }
const vh = () => scroller.offsetHeight / N;
const gotoRoom = (i) => scrollTo({ top: i * vh(), behavior: 'auto' });
initSoundToggle(document.getElementById('sound'));
const dots = document.getElementById('dots');
const dotEls = rooms.map((r, i) => {
  const a = document.createElement('a');
  a.href = `#${r.id}`;
  a.innerHTML = `<span>${r.label}</span>`;
  a.addEventListener('click', (e) => { e.preventDefault(); gotoRoom(i); });
  dots.appendChild(a);
  return a;
});
const hudIdx = document.getElementById('hud-idx');
const hudName = document.getElementById('hud-name');
const playBtn = document.getElementById('play');
const panel = document.getElementById('panel');
const panelModes = document.getElementById('panel-modes');
const caption = document.getElementById('caption');
const curtain = document.getElementById('curtain');
document.getElementById('panel-reset').addEventListener('click', () => playing?.reset?.());
document.getElementById('panel-exit').addEventListener('click', () => exitPlay());
addEventListener('keydown', (e) => { if (e.key === 'Escape' && playing) exitPlay(); });

// ----------------------------------------------------------------- frames and the cut
let view = 0;              // the room on screen
let cutting = false;       // a wipe is running
let pending = null;        // a room requested while a wipe was running
const mood = {};           // current (snapped) mood

function applyMood(m) {
  hemi.color.set(m.sky); hemi.groundColor.set(m.ground);
  key.color.set(m.key); key.intensity = m.keyI;
  fill.intensity = m.fillI;
  scene.environmentIntensity = m.env;
  const bg = `#${new THREE.Color(m.bg).getHexString()}`, ink = `#${new THREE.Color(m.ink).getHexString()}`;
  document.documentElement.style.setProperty('--bg', bg);
  document.documentElement.style.setProperty('--ink', ink);
  document.documentElement.style.setProperty('--muted', `#${new THREE.Color().lerpColors(new THREE.Color(m.ink), new THREE.Color(m.bg), 0.38).getHexString()}`);
}

function showRoom(i) {
  view = i;
  house.ensure(i);
  applyMood(house.rooms[i].mood);
  const r = rooms[i];
  hudIdx.textContent = `${String(i + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;
  hudName.textContent = r.hud;
  dotEls.forEach((a, j) => a.classList.toggle('on', j === i));
  playBtn.hidden = !house.rooms[i].inst?.play;
  // the one line a room gets to say, on the frame and in play mode alike
  caption.hidden = !r.caption;
  caption.innerHTML = r.caption ? r.caption + (r.link ? ` <a href="${r.link.href}" target="_blank" rel="noopener">${r.link.label} ↗</a>` : '') : '';
  // rooms may load a moment after the cut; re-check once ready
  if (!house.rooms[i].inst) setTimeout(() => { if (view === i) playBtn.hidden = !house.rooms[i].inst?.play; }, 400);
}

/** Hard cut with a vertical wipe: the next frame comes up from below (or down from above).
 *  Driven from the render loop (see stepCut) so it cannot stall. */
const COVER = 0.21, REVEAL = 0.26;
let cut = null;      // { to, dir, t, swapped }
function cutTo(i) {
  if (i === view && !cut) return;
  if (cut) { pending = i; return; }
  cut = { to: i, dir: i > view ? 1 : -1, t: 0, swapped: false };
  cutting = true;
  curtain.style.background = `#${new THREE.Color(house.rooms[i].mood.bg).getHexString()}`;
  curtain.style.transform = `translateY(${cut.dir * 100}%)`;
}
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
function stepCut(dt) {
  if (!cut) return;
  cut.t += dt;
  if (cut.t < COVER) {
    curtain.style.transform = `translateY(${cut.dir * (1 - easeInOut(cut.t / COVER)) * 100}%)`;
    return;
  }
  if (!cut.swapped) { cut.swapped = true; showRoom(cut.to); snap({ pitch: 0.7, volume: 0.25 }); }
  const r = clamp((cut.t - COVER) / REVEAL, 0, 1);
  curtain.style.transform = `translateY(${-cut.dir * easeInOut(r) * 100}%)`;
  if (r >= 1) {
    cut = null; cutting = false;
    if (pending != null && pending !== view) { const p = pending; pending = null; cutTo(p); } else pending = null;
  }
}
showRoom(0);

// ----------------------------------------------------------------- play mode
let playing = null;        // the room's play API while in play mode
let playInst = null;
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const camTarget = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
const camNow = { pos: new THREE.Vector3(), look: new THREE.Vector3() };

function enterPlay() {
  const inst = house.rooms[view].inst;
  if (!inst?.play || playing) return;
  playing = inst.play; playInst = inst;
  const info = playing.enter();
  document.body.classList.add('playing');
  document.body.style.overflow = 'hidden';
  panel.hidden = false;
  playBtn.hidden = true;
  panelModes.innerHTML = '';
  for (const m of info.modes) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = m.label; b.dataset.mode = m.id;
    b.classList.toggle('on', m.id === info.mode);
    b.addEventListener('click', () => { playing.setMode(m.id); [...panelModes.children].forEach((c) => c.classList.toggle('on', c === b)); });
    panelModes.appendChild(b);
  }
  camNow.pos.copy(camera.position); camNow.look.copy(camLook);
}
function exitPlay() {
  if (!playing) return;
  playing.exit();
  playing = null; playInst = null;
  document.body.classList.remove('playing');
  document.body.style.overflow = '';
  panel.hidden = true;
  playBtn.hidden = false;
  canvas.style.cursor = '';
}
playBtn.addEventListener('click', enterPlay);

function rayAt(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.ray;
}
canvas.addEventListener('pointerdown', (e) => { if (!playing) return; canvas.setPointerCapture(e.pointerId); if (playing.down(rayAt(e))) canvas.style.cursor = 'grabbing'; });
canvas.addEventListener('pointermove', (e) => {
  if (!playing) return;
  const r = rayAt(e);
  if (playing.dragging) playing.move(r);
  else canvas.style.cursor = playing.hover(r) ? 'grab' : '';
});
canvas.addEventListener('pointerup', (e) => { if (!playing) return; playing.up(); canvas.style.cursor = playing.hover(rayAt(e)) ? 'grab' : ''; });
canvas.addEventListener('pointercancel', () => playing?.up());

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
let fig = house.figure(0);

function frame() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta());
  const t = timer.getElapsed();
  const base = innerWidth < 820 ? CAM_MOBILE : CAM;
  const dbg = window.__portfolio;

  pointer.x = damp(pointer.x, target.x, 5, dt);
  pointer.y = damp(pointer.y, target.y, 5, dt);

  // scroll → which frame. Snap scrolling lands on whole frames; we cut when the nearest changes.
  let want = clamp(Math.round(scrollY / vh()), 0, N - 1);
  if (dbg.debugProgress != null) {
    // the review harness pins a frame: cut instantly, no wipe (headless frames are seconds long)
    want = clamp(Math.round(dbg.debugProgress), 0, N - 1);
    if (want !== view && !playing) { cut = null; cutting = false; curtain.style.transform = 'translateY(100%)'; showRoom(want); }
  } else if (!playing && want !== view && want !== cut?.to) cutTo(want);
  stepCut(dt);

  // the figure is parked at the room's spot; seated and typing in the study
  fig = house.figure(view);
  person.group.position.set(fig.x, fig.y ?? 0, fig.z);
  person.group.rotation.y = fig.ry;
  if (t > nextGlance) { glanceUntil = t + 1.6; nextGlance = t + 7 + Math.random() * 6; }
  const glancing = t < glanceUntil && fig.type > 0.5;
  const lookScale = 0.5 - 0.3 * fig.stand;
  look.x = damp(look.x, glancing ? -1.1 : pointer.x * lookScale, glancing ? 6 : 4, dt);
  look.y = damp(look.y, glancing ? -0.2 : pointer.y * lookScale * 0.8, glancing ? 6 : 4, dt);
  person.pose({ stand: fig.stand, walk: 0, stride: 0, rest: 0, type: fig.type * (glancing ? 0.2 : 1), lounge: fig.lounge ?? 0, phase: t, lookX: look.x, lookY: look.y, breathe: t });
  house.update(t, pointer, view);

  // camera and lights sit on the current frame
  const dx = view * W;
  key.position.set(-3.5 + dx, 6.5, 4.5); key.target.position.set(dx, 0, 0);
  fill.position.set(4 + dx, 2.5, 3); fill.target.position.set(dx, 0, 0);
  if (dbg.debugCam) {
    camera.position.set(...dbg.debugCam.pos);
    camera.lookAt(...dbg.debugCam.look);
  } else if (playing) {
    const c = playing.camera();
    camTarget.pos.set(c.pos[0] + dx, c.pos[1], c.pos[2]);
    camTarget.look.set(c.look[0] + dx, c.look[1], c.look[2]);
    const k = dbg.debugProgress != null ? 1 : 1 - Math.exp(-6 * dt);   // the harness snaps; users get the dolly
    camNow.pos.lerp(camTarget.pos, k); camNow.look.lerp(camTarget.look, k);
    camera.position.copy(camNow.pos);
    camera.lookAt(camNow.look);
    camLook.copy(camNow.look);
  } else {
    // a room may frame itself (room-local pos/look); phones pull back the same way the default does
    const rc = house.rooms[view].inst?.camera;
    if (rc) {
      camPos.set(rc.pos[0], rc.pos[1], rc.pos[2]);
      camLook.set(rc.look[0], rc.look[1], rc.look[2]);
      if (innerWidth < 820) { camPos.z += 2.2; camPos.y += 0.3; camLook.y += 0.3; }
    } else {
      camPos.copy(base.pos);
      camLook.copy(base.look);
    }
    camPos.x += dx + pointer.x * 0.2;
    camPos.y -= pointer.y * 0.1;
    camera.position.copy(camPos);
    camLook.x += dx;
    camera.lookAt(camLook);
  }

  // the Play button sits in the scene, over the room, where the room says
  if (!playBtn.hidden) {
    const a = house.rooms[view].inst?.play?.anchor;
    if (a) {
      anchorV.set(a[0] + dx, a[1], a[2]).project(camera);
      playBtn.style.left = `${((anchorV.x + 1) / 2 * 100).toFixed(2)}%`;
      playBtn.style.top = `${((1 - anchorV.y) / 2 * 100).toFixed(2)}%`;
      playBtn.classList.add('anchored');
    } else playBtn.classList.remove('anchored');
  }

  renderer.render(scene, camera);
  if (!booted && house.ready(0)) { booted = true; document.getElementById('loader').classList.add('done'); }
  requestAnimationFrame(frame);
}
const anchorV = new THREE.Vector3();
requestAnimationFrame(frame);

window.__portfolio = {
  scene, camera, house, person, C, renderer, key,
  debugCam: null,
  debugProgress: null,
  goto: gotoRoom,
  play: enterPlay, exitPlay,
  get playing() { return playing; },
  debugInfo: () => ({ view, playing: !!playing, fig, cam: camera.position.toArray().map((v) => +v.toFixed(2)), rooms: house.rooms.map((r) => r.state) }),
};
