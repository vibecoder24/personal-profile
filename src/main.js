// The house in section. Each room is one floor and one full-screen frame;
// scroll drives the camera down the building, one storey per frame, and
// snaps to each floor. No text on the frames beyond a small game-style HUD,
// one caption per room, and a Play button on rooms that can be played.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rooms } from './content.js';
import { C } from './room.js';
import { Person } from './person.js';
import { House, H, WALL_H } from './house.js';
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
// the default three-quarter view of a room; rooms may override it with their own `camera`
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
key.shadow.radius = 5;
key.shadow.blurSamples = 20;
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
const gotoRoom = (i, smooth = true) => scrollTo({ top: i * vh(), behavior: smooth ? 'smooth' : 'auto' });
initSoundToggle(document.getElementById('sound'));
const playBtn = document.getElementById('play');
const panel = document.getElementById('panel');
const panelModes = document.getElementById('panel-modes');
const caption = document.getElementById('caption');
// the picker: pictures of the selected piece's options; it opens the moment a piece is selected
const panelSwap = document.getElementById('panel-swap');
let pickerKind = null;
function fillPicker(sel) {
  pickerKind = sel.kind;
  panelSwap.innerHTML = '';
  for (const o of sel.options) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'opt'; b.title = o.label; b.dataset.index = o.index;
    const img = document.createElement('img'); img.src = o.src; img.alt = o.label; b.appendChild(img);
    b.addEventListener('click', () => playing?.swapTo?.(o.index));
    panelSwap.appendChild(b);
  }
}
// leaving play: Escape, or simply scrolling on (there is no Exit button, by request)
addEventListener('keydown', (e) => { if (e.key === 'Escape' && playing) exitPlay(); });
const leaveOnScroll = () => { if (playing && !playing.dragging && !orbit.drag) exitPlay(); };
addEventListener('wheel', leaveOnScroll, { passive: true });
canvas.addEventListener('wheel', leaveOnScroll, { passive: true });
canvas.addEventListener('touchmove', () => { if (playing && !playing.dragging) exitPlay(); }, { passive: true });

// the mini-map: the house in elevation, one box per floor, the lit one is where you are
const map = document.getElementById('map');
const FLOOR_PX = 18, MAP_TOP = 18, MAP_X = 9, MAP_W = 42;
const svgNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs) => { const e = document.createElementNS(svgNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
map.setAttribute('viewBox', `0 0 60 ${MAP_TOP + N * FLOOR_PX + 8}`);
map.appendChild(el('polygon', { class: 'roof', points: `2,${MAP_TOP} 30,3 58,${MAP_TOP}` }));
const marker = el('rect', { class: 'here', x: MAP_X, y: MAP_TOP, width: MAP_W, height: FLOOR_PX - 2, rx: 3 });
map.appendChild(marker);
const floorEls = rooms.map((r, i) => {
  const g = el('g', { class: 'floor', 'data-i': i });
  g.appendChild(el('rect', { x: MAP_X, y: MAP_TOP + i * FLOOR_PX, width: MAP_W, height: FLOOR_PX - 2, rx: 3 }));
  const title = document.createElementNS(svgNS, 'title'); title.textContent = r.hud; g.appendChild(title);
  g.addEventListener('click', () => { if (!playing) gotoRoom(i); });
  map.appendChild(g);
  return g;
});

// ----------------------------------------------------------------- scroll → floor
let f = 0;                 // scroll position in floors (0 = the study), smoothed
let view = -1;             // the floor nearest the camera
let settled = false;       // the camera is resting on a floor
const cssMood = { bg: '', ink: '' };

function applyMood(m) {
  hemi.color.copy(m.sky); hemi.groundColor.copy(m.ground);
  key.color.copy(m.key); key.intensity = m.keyI;
  fill.intensity = m.fillI;
  scene.environmentIntensity = m.env;
  const bg = `#${m.bg.getHexString()}`, ink = `#${m.ink.getHexString()}`;
  if (bg === cssMood.bg && ink === cssMood.ink) return;
  cssMood.bg = bg; cssMood.ink = ink;
  const root = document.documentElement.style;
  root.setProperty('--bg', bg);
  root.setProperty('--ink', ink);
  root.setProperty('--muted', `#${new THREE.Color().lerpColors(m.ink, m.bg, 0.38).getHexString()}`);
}

function setView(i) {
  const was = view;
  view = i;
  house.ensure(i);
  const r = rooms[i];
  floorEls.forEach((g, j) => g.classList.toggle('on', j === i));
  fillCaption(i);
  if (was >= 0) snap({ pitch: 0.7, volume: 0.2 });
}
/** The one line a room gets to say; in play mode it becomes the how-to. */
function fillCaption(i, play = false) {
  const r = rooms[i];
  const text = play && r.playCaption ? r.playCaption : r.caption;
  caption.hidden = !text;
  caption.innerHTML = text ? text + (r.link ? ` <a href="${r.link.href}" target="_blank" rel="noopener">${r.link.label} ↗</a>` : '') : '';
}

// ----------------------------------------------------------------- play mode
let playing = null;        // the room's play API while in play mode
let lookingThrough = false; // the floor above is hidden for a plan view
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const camTarget = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
const camNow = { pos: new THREE.Vector3(), look: new THREE.Vector3() };

function enterPlay() {
  const inst = house.rooms[view].inst;
  if (!inst?.play || playing || !settled) return;
  playing = inst.play;
  orbit.yaw = 0; orbit.pitch = 0; orbit.drag = null;
  const info = playing.enter({ renderer });
  pickerKind = null;
  document.body.classList.add('playing');
  document.body.style.overflow = 'hidden';
  // the panel only shows when there is something to put in it: modes to flip, or a picker
  panel.hidden = !(info.modes.length > 1 || playing.selection);
  panelModes.hidden = info.modes.length < 2;
  playBtn.hidden = true;
  fillCaption(view, true);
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
  playing = null;
  if (lookingThrough) { lookingThrough = false; house.hideAbove(view, false); }
  if (orbit.open) { orbit.open = 0; house.openSide(view, 0); }
  document.body.classList.remove('playing');
  document.body.style.overflow = '';
  panel.hidden = true;
  fillCaption(view);
  canvas.style.cursor = '';
}
playBtn.addEventListener('click', enterPlay);

function rayAt(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.ray;
}
// orbit: in play mode a drag that starts on nothing turns the camera round the room
const orbit = { yaw: 0, pitch: 0, drag: null, open: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (!playing) return;
  canvas.setPointerCapture(e.pointerId);
  if (playing.down(rayAt(e))) { canvas.style.cursor = 'grabbing'; return; }
  if (playing.camera().orbit) { orbit.drag = { x: e.clientX, y: e.clientY, yaw: orbit.yaw, pitch: orbit.pitch }; canvas.style.cursor = 'move'; }
});
canvas.addEventListener('pointermove', (e) => {
  if (!playing) return;
  if (orbit.drag) {
    // kept within the open front of the room: further round and the side wall fills the view
    orbit.yaw = clamp(orbit.drag.yaw - (e.clientX - orbit.drag.x) * 0.004, -0.6, 0.6);
    orbit.pitch = clamp(orbit.drag.pitch + (e.clientY - orbit.drag.y) * 0.003, -0.2, 0.35);
    return;
  }
  const r = rayAt(e);
  if (playing.dragging) playing.move(r);
  else canvas.style.cursor = playing.hover(r) ? 'grab' : '';
});
canvas.addEventListener('pointerup', (e) => { if (!playing) return; orbit.drag = null; playing.up(); canvas.style.cursor = playing.hover(rayAt(e)) ? 'grab' : ''; });
canvas.addEventListener('pointercancel', () => { orbit.drag = null; playing?.up(); });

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

// ----------------------------------------------------------------- camera
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const _p = new THREE.Vector3(), _l = new THREE.Vector3();
/** The resting camera for floor i, in world space: the room's own framing or the default, a storey down per floor. */
function roomCam(i, pos, look) {
  const rc = house.rooms[i]?.inst?.camera;
  const base = innerWidth < 820 ? CAM_MOBILE : CAM;
  if (rc) {
    pos.set(rc.pos[0], rc.pos[1], rc.pos[2]);
    look.set(rc.look[0], rc.look[1], rc.look[2]);
    if (innerWidth < 820) { pos.z += 2.2; pos.y += 0.3; look.y += 0.3; }
  } else { pos.copy(base.pos); look.copy(base.look); }
  pos.y -= i * H; look.y -= i * H;
}
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ----------------------------------------------------------------- loop
const timer = new THREE.Timer();
let booted = false;
let nextGlance = 6, glanceUntil = 0;
const look = { x: 0, y: 0 };
let fig = house.figure(0);
const anchorV = new THREE.Vector3();

function frame() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta());
  const t = timer.getElapsed();
  const dbg = window.__portfolio;

  pointer.x = damp(pointer.x, target.x, 5, dt);
  pointer.y = damp(pointer.y, target.y, 5, dt);

  // scroll → floors. The page snaps a frame per floor; the camera follows with a little damping.
  if (dbg.debugProgress != null) f = clamp(dbg.debugProgress, 0, N - 1);       // the review harness pins a position
  else if (!playing) f = damp(f, clamp(scrollY / vh(), 0, N - 1), 12, dt);
  const near = clamp(Math.round(f), 0, N - 1);
  if (near !== view) setView(near);
  const off = Math.abs(f - view);
  settled = off < 0.02;

  // the figure is on the nearest floor; he fades out as it leaves and in as the next arrives
  fig = house.figure(view);
  person.group.position.set(fig.x, fig.y ?? 0, fig.z);
  person.group.rotation.y = fig.ry;
  person.fade(1 - smoothstep(0.2, 0.34, off));
  if (t > nextGlance) { glanceUntil = t + 1.6; nextGlance = t + 7 + Math.random() * 6; }
  const glancing = t < glanceUntil && fig.type > 0.5;
  const lookScale = 0.5 - 0.3 * fig.stand;
  look.x = damp(look.x, glancing ? -1.1 : pointer.x * lookScale, glancing ? 6 : 4, dt);
  look.y = damp(look.y, glancing ? -0.2 : pointer.y * lookScale * 0.8, glancing ? 6 : 4, dt);
  person.pose({ stand: fig.stand, walk: 0, stride: 0, rest: 0, type: fig.type * (glancing ? 0.2 : 1), lounge: fig.lounge ?? 0, phase: t, lookX: look.x, lookY: look.y, breathe: t });
  house.update(t, pointer, f);

  // mood and lights ride with the camera
  applyMood(house.moodAt(f));
  const dy = -f * H;
  key.position.set(-3.5, 6.5 + dy, 4.5); key.target.position.set(0, dy, 0);
  fill.position.set(4, 2.5 + dy, 3); fill.target.position.set(0, dy, 0);

  if (dbg.debugCam) {
    camera.position.set(...dbg.debugCam.pos);
    camera.lookAt(...dbg.debugCam.look);
  } else if (playing) {
    const c = playing.camera();
    // a play camera above the ceiling (the plan view) needs the floor above out of the way
    const through = c.pos[1] > WALL_H;
    if (through !== lookingThrough) { lookingThrough = through; house.hideAbove(view, through); }
    camTarget.look.set(c.look[0], c.look[1] - view * H, c.look[2]);
    camTarget.pos.set(c.pos[0], c.pos[1] - view * H, c.pos[2]);
    if (c.orbit) {
      // swing the camera round the look point by the orbit yaw, and tilt it by the pitch
      _p.subVectors(camTarget.pos, camTarget.look);
      const r = Math.hypot(_p.x, _p.z), a = Math.atan2(_p.x, _p.z) + orbit.yaw;
      const el = Math.atan2(_p.y, r) + orbit.pitch, d = Math.hypot(r, _p.y);
      camTarget.pos.set(camTarget.look.x + Math.sin(a) * Math.cos(el) * d, camTarget.look.y + Math.sin(el) * d, camTarget.look.z + Math.cos(a) * Math.cos(el) * d);
      // past a few degrees the side wall nearest the camera gets in the way: open it, dollhouse style
      const side = orbit.yaw > 0.12 ? 1 : orbit.yaw < -0.12 ? -1 : 0;
      if (side !== orbit.open) { orbit.open = side; house.openSide(view, side); }
    }
    const k = dbg.debugProgress != null ? 1 : 1 - Math.exp(-6 * dt);   // the harness snaps; users get the dolly
    camNow.pos.lerp(camTarget.pos, k); camNow.look.lerp(camTarget.look, k);
    camera.position.copy(camNow.pos);
    camera.lookAt(camNow.look);
    camLook.copy(camNow.look);
  } else {
    // Between two floors: first the scene recedes (the camera pulls back and the room drifts
    // up with parallax), then the next floor rises and the camera closes in on it so it
    // grows to fill the frame. Travel is slow at first and fast in the middle, so a small
    // scroll is a drift and a full one lands a floor down.
    const i = clamp(Math.floor(f), 0, N - 1), frac = clamp(f - i, 0, 1);
    roomCam(i, camPos, camLook);
    if (frac > 0 && i < N - 1) {
      roomCam(i + 1, _p, _l);
      const travel = 0.25 * frac + 0.75 * smoothstep(0.2, 0.85, frac);
      camPos.lerp(_p, travel); camLook.lerp(_l, travel);
      const out = Math.sin(frac * Math.PI);               // pull back mid-way, in again on arrival
      camPos.z += out * 1.8; camPos.y += out * 0.4;
    }
    camPos.x += pointer.x * 0.2;
    camPos.y -= pointer.y * 0.1;
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  // the picker follows the selection
  if (playing) {
    const sel = playing.selection?.();
    panelSwap.hidden = !sel || !sel.options.length;
    if (sel) {
      if (sel.kind !== pickerKind) fillPicker(sel);
      for (const b of panelSwap.children) b.classList.toggle('on', +b.dataset.index === sel.index);
    } else pickerKind = null;
  }

  // the HUD: the caption and Play only when the camera rests on a floor
  caption.style.opacity = (1 - smoothstep(0.02, 0.2, off)).toFixed(3);
  playBtn.hidden = playing || !settled || !house.rooms[view].inst?.play;
  if (!playBtn.hidden) {
    const a = house.rooms[view].inst.play.anchor;
    if (a) {
      anchorV.set(a[0], a[1] - view * H, a[2]).project(camera);
      playBtn.style.left = `${((anchorV.x + 1) / 2 * 100).toFixed(2)}%`;
      playBtn.style.top = `${((1 - anchorV.y) / 2 * 100).toFixed(2)}%`;
      playBtn.classList.add('anchored');
    } else playBtn.classList.remove('anchored');
  }
  marker.setAttribute('y', (MAP_TOP + f * FLOOR_PX).toFixed(2));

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
  play: enterPlay, exitPlay,
  get playing() { return playing; },
  debugInfo: () => ({ view, f: +f.toFixed(3), playing: !!playing, fig, cam: camera.position.toArray().map((v) => +v.toFixed(2)), rooms: house.rooms.map((r) => r.state) }),
};
