// The house, seen as a dollhouse. The page is one long scroll: a landing with the
// roof peeking in, the whole house, then one beat per room where the camera glides
// in and a glass card tells the story, then the house again, then flat sections.
// "Step inside" on a card hands the room to its play mode.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { rooms, hero, story, contact, profile } from './content.js';
import { easeInOutCubic } from './util.js';
import { C } from './room.js';
import { House, H, WALL_H, FLOORS, SLAB } from './house.js';
import { snap } from './audio.js';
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
scene.environmentIntensity = 0.5;
scene.fog = new THREE.Fog(0xeedfd0, 34, 80);

const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 120);

// ----------------------------------------------------------------- lights
// a low warm key from the front-left, a pink sky bounce, a cool fill from the right
const hemi = new THREE.HemisphereLight(0xfff4ea, 0xd8b8ae, 0.6);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffe2c2, 2.4);
key.position.set(-13, 17, 21);
key.target.position.set(0, 5, 0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = key.shadow.camera.bottom = -14;
key.shadow.camera.right = key.shadow.camera.top = 14;
key.shadow.camera.near = 4; key.shadow.camera.far = 70;
key.shadow.radius = 4;
key.shadow.blurSamples = 16;
key.shadow.bias = -0.0012;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight(0xd6e4ff, 0.4);
fill.position.set(14, 6, 8);
scene.add(fill, fill.target);

// ----------------------------------------------------------------- world
const house = new House(scene);
const N = rooms.length;

// clouds: soft clusters drifting behind and beside the house
const clouds = [];
{
  // white, lit like clay, outside the fog so they stay white against the blue
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.28, fog: false });
  let seed = 11; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  // big and high, behind the roof line, drifting left to right at a walking pace
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const s = 1.05 + rnd() * 0.95;
    for (const [dx, dy, r] of [[0, 0, 1.1], [-1.1, 0.25, 0.8], [1.2, 0.15, 0.9], [0.3, -0.5, 0.75], [-0.4, 0.55, 0.65], [2.1, -0.1, 0.7]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r * s, 18, 14), mat); m.position.set(dx * s, dy * s, 0); m.castShadow = false; g.add(m);
    }
    g.position.set((rnd() - 0.5) * 80, 19 + rnd() * 13, -24 - rnd() * 20);
    g.userData.speed = 0.45 + rnd() * 0.45;
    g.userData.bob = rnd() * 6.28;
    scene.add(g); clouds.push(g);
  }
}

// ----------------------------------------------------------------- copy
document.getElementById('hero-title').textContent = hero.title;
document.getElementById('hero-line').textContent = hero.line1;
document.getElementById('story-beat-1').textContent = hero.story.lines[0];
document.getElementById('story-beat-2').textContent = hero.story.lines[1];
document.getElementById('hero-cta').textContent = hero.cta;

// The copy streams in a word at a time, like a chat answer, with a caret that blinks until the
// last word lands. Each word becomes a span; streaming sets a staggered delay and a class.
const TOK_MS = 60;
function tokenize(el) {
  const words = el.textContent.split(/(\s+)/); el.textContent = '';
  for (const w of words) {
    if (!w.trim()) { el.appendChild(document.createTextNode(w)); continue; }
    const t = document.createElement('span'); t.className = 'tok'; t.textContent = w; el.appendChild(t);
  }
  const caret = document.createElement('span'); caret.className = 'caret'; el.appendChild(caret);
}
function stream(container, on) {
  if (container._on === on) return; container._on = on;
  for (const t of container._timers ?? []) clearTimeout(t); container._timers = [];
  const toks = container.querySelectorAll('.tok'); const carets = container.querySelectorAll('.caret');
  toks.forEach((t, i) => { t.style.transitionDelay = on ? `${120 + i * TOK_MS}ms` : '0ms'; t.classList.toggle('on', on); });
  // one caret per block, shown only while that block is being typed
  carets.forEach((c) => c.classList.remove('on'));
  if (!on) return;
  let i = 0;
  carets.forEach((c) => {
    const n = c.parentElement.querySelectorAll('.tok').length, start = 120 + i * TOK_MS, end = start + n * TOK_MS + 200; i += n;
    container._timers.push(setTimeout(() => c.classList.add('on'), start), setTimeout(() => c.classList.remove('on'), end));
  });
}
for (const id of ['hero-title', 'hero-line', 'story-beat-1', 'story-beat-2']) tokenize(document.getElementById(id));
document.getElementById('hero-cta').classList.add('tok');
document.getElementById('story-title').textContent = story.title;
document.getElementById('story-steps').innerHTML = story.steps.map((s) => `<li><span class="n">${s.years}</span><div><h3>${s.role}</h3><p class="org">${s.org}</p></div><p class="body">${s.body}</p></li>`).join('');
document.getElementById('contact-title').textContent = contact.title;
document.getElementById('contact-cards').innerHTML = contact.cards.map((c) => `<a href="${c.href}" target="_blank" rel="noopener"><span class="arrow">→</span><b>${c.label}</b><span>${c.sub}</span></a>`).join('');
document.getElementById('foot-rooms').innerHTML = rooms.map((r, i) => `<li><a data-goto="${3 + i}">${r.label}</a></li>`).join('');
document.getElementById('foot-links').innerHTML = profile.links.map((l) => `<li><a href="${l.href}" target="_blank" rel="noopener">${l.label}</a></li>`).join('');
document.getElementById('year').textContent = new Date().getFullYear();

// ----------------------------------------------------------------- scroll beats
// 0 hero, 1 hero's second line, 2 the house, 3..3+N-1 the rooms, 3+N the house again
const BEATS = 3 + N + 1;
const ROOM0 = 3, OUTRO = 3 + N;
const scroller = document.getElementById('scroller');
for (let i = 0; i < BEATS; i++) { const b = document.createElement('div'); b.className = 'beat'; scroller.appendChild(b); }
const vh = () => scroller.offsetHeight / BEATS;
// Scrolling is ours inside the beats. The wheel, the keys and touch swipes never move the page
// themselves: each gesture asks for the next beat, and the page glides there on a slow eased
// tween (~1.8 s a beat) while further gestures are ignored until it has nearly landed. Past the
// last beat the flat sections scroll natively, and a wheel up at their top glides back in.
const STEP_MS = 1800;
let tween = null, programmatic = false, lastScrollAt = -1e9, anchorBeat = 0, scrolling = false;
function gotoBeat(i, smooth = true) {
  const to = clamp(i, 0, BEATS - 1) * vh();
  if (!smooth) { programmatic = true; scrollTo(0, to); programmatic = false; return; }
  const dist = Math.abs(to - scrollY) / vh();
  const quick = Math.max(scrollY, to) <= 1.02 * vh();   // the landing to the description is a short dolly: faster
  tween = { from: scrollY, to, t0: performance.now(), dur: (quick ? 1000 : STEP_MS) + Math.min(1200, Math.max(0, dist - 1) * 300) };
}
const atBeat = () => scrollY / vh();
const inBeats = () => atBeat() < BEATS - 1 + 0.02;
const tweenBusy = () => tween && (performance.now() - tween.t0) / tween.dur < 0.75;
let wheelAcc = 0, wheelAt = 0;
function step(dir) {
  if (tweenBusy()) return;
  const cur = tween ? Math.round(tween.to / vh()) : Math.round(atBeat());
  const target = cur + dir;
  if (target > BEATS - 1) { tween = { from: scrollY, to: scroller.offsetHeight, t0: performance.now(), dur: STEP_MS }; return; }   // on into the flat sections
  gotoBeat(clamp(target, 0, BEATS - 1));
}
addEventListener('wheel', (e) => {
  if (playing) return;
  const dy = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
  if (inBeats()) {
    e.preventDefault();
    const now = performance.now();
    if (now - wheelAt > 400) wheelAcc = 0;   // a new gesture
    wheelAt = now;
    if (tweenBusy()) { wheelAcc = 0; return; }
    wheelAcc += dy;
    if (Math.abs(wheelAcc) > 40) { step(Math.sign(wheelAcc)); wheelAcc = 0; }
  } else if (dy < 0 && scrollY <= scroller.offsetHeight + 8 && !tween) {
    e.preventDefault();
    gotoBeat(BEATS - 1);
  }
}, { passive: false });
addEventListener('keydown', (e) => {
  if (playing || !inBeats() || e.target.closest?.('input, textarea')) return;
  if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); step(1); }
  if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
});
let touchY = null;
addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', (e) => { if (!playing && inBeats() && e.cancelable) e.preventDefault(); }, { passive: false });
addEventListener('touchend', (e) => {
  if (playing || touchY == null || !inBeats()) { touchY = null; return; }
  const dy = touchY - e.changedTouches[0].clientY; touchY = null;
  if (Math.abs(dy) > 40) step(Math.sign(dy));
}, { passive: true });
// the tween runs on its own clock, so the page keeps gliding even when a render frame hitches
function scrollTick() {
  const now = performance.now();
  if (tween) {
    const k = easeInOutCubic(clamp((now - tween.t0) / tween.dur, 0, 1));
    programmatic = true; scrollTo(0, tween.from + (tween.to - tween.from) * k); programmatic = false;
    if (k >= 1) { tween = null; scrolling = false; }
  } else if (scrolling && !playing && now - lastScrollAt > 220) {
    scrolling = false;
    const at = atBeat();
    if (at < BEATS - 0.6 && Math.abs(at - Math.round(at)) > 0.01) gotoBeat(Math.round(at));
  }
}
setInterval(scrollTick, 16);
// the scrollbar still works: a native scroll that ends inside the beats snaps to the nearest one
addEventListener('scroll', () => {
  if (programmatic || tween) return;
  const now = performance.now();
  if (now - lastScrollAt > 260) anchorBeat = Math.round(atBeat());
  lastScrollAt = now; scrolling = true;
}, { passive: true });
for (const el of document.querySelectorAll('[data-goto]')) el.addEventListener('click', (e) => { e.preventDefault(); if (playing) exitPlay(); gotoBeat(+el.dataset.goto); });

// camera keyframes, world space: computed from the house so a layout change moves them
const centreOfHouse = new THREE.Vector3(0, (FLOORS * H) / 2 - 0.3, 0.5);
const K = [];
const kf = (pos, look) => ({ pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look) });
const C0 = centreOfHouse;
const _c = new THREE.Vector3();
let portrait = false;
// a phone held upright sees a narrow slice, so it gets a wider lens, a further camera and
// a look point on the room's centre instead of off to one side (the card sits below the room there)
function buildKeys() {
  portrait = innerWidth < innerHeight;
  const d = portrait ? 1.35 : 1;
  // lower and closer than a plan view: the rooms keep their depth and the house fills the frame
  const OVER = kf([C0.x + 7.5 * d, C0.y + 7.6 * d, C0.z + 30 * d], [C0.x + 0.5, C0.y - 0.7, C0.z]);
  const lift = (k, dy) => kf([k.pos.x, k.pos.y + dy, k.pos.z], [k.look.x, k.look.y + dy, k.look.z]);
  // the landing: the camera sits level with the top floor so its rooms show at the bottom of the frame, not the roof
  // a touch above the roof line so some of the roof shows; the first scroll dollies in toward the
  // same look point (the house stays put in the frame, only nearer)
  const TOP = FLOORS * H - SLAB;
  const look0 = [C0.x + 0.5, TOP + 2.2, C0.z];
  const dir0 = new THREE.Vector3(7.5 * d, 1.2, 31 * d);
  K[0] = kf([look0[0] + dir0.x, look0[1] + dir0.y, look0[2] + dir0.z], look0);
  K[1] = kf([look0[0] + dir0.x * 0.64, look0[1] + dir0.y * 0.64, look0[2] + dir0.z * 0.64], look0);
  K[2] = OVER;
  for (let i = 0; i < N; i++) {
    house.centre(i, _c);
    const right = house.rooms[i].slot.side > 0;   // the outer wall is on the camera's side there: come in nearer the centre
    K[ROOM0 + i] = portrait
      ? kf([_c.x + (right ? 0.6 : 1.8), _c.y + 3.0, _c.z + 12.5], [_c.x, _c.y + 0.1, _c.z - 0.4])
      : kf([_c.x + (right ? 1.5 : 3.0), _c.y + 1.9, _c.z + 8.2], [_c.x - (right ? 0.5 : 1.2), _c.y - 0.15, _c.z - 0.4]);
  }
  K[OUTRO] = OVER;
  camera.fov = portrait ? 42 : 30;
  camera.updateProjectionMatrix();
}
buildKeys();

// ----------------------------------------------------------------- ui pieces
const heroEl = document.getElementById('hero'), hero2El = document.getElementById('hero2'), storyBeatEl = hero2El.querySelector('.story-beat');
const hintEl = document.getElementById('hint');
const hotspotsEl = document.getElementById('hotspots');
const hotspots = rooms.map((r, i) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'hotspot'; b.innerHTML = `+<span>${r.label}</span>`;
  b.addEventListener('click', () => gotoBeat(ROOM0 + i));
  hotspotsEl.appendChild(b);
  return b;
});
const card = document.getElementById('card');
const cardTitle = document.getElementById('card-title'), cardBody = document.getElementById('card-body'), cardBullets = document.getElementById('card-bullets');
const cardEnter = document.getElementById('card-enter'), cardLink = document.getElementById('card-link');
const pager = document.getElementById('pager');
document.getElementById('pager-house').addEventListener('click', () => gotoBeat(2));
document.getElementById('pager-prev').addEventListener('click', () => gotoBeat(Math.max(2, Math.round(s) - 1)));
document.getElementById('pager-next').addEventListener('click', () => gotoBeat(Math.min(OUTRO, Math.round(s) + 1)));
let cardFor = -1;
function fillCard(i) {
  cardFor = i;
  const r = rooms[i];
  cardTitle.textContent = r.panel.title;
  cardBody.textContent = r.panel.body;
  cardBullets.innerHTML = r.panel.bullets.map((b) => `<li>${b}</li>`).join('');
  cardEnter.hidden = !house.rooms[i].inst?.play;
  cardLink.hidden = !r.panel.link;
  if (r.panel.link) { cardLink.textContent = r.panel.link.label + ' ↗'; cardLink.href = r.panel.link.href; }
}
cardEnter.addEventListener('click', () => enterPlay(cardFor));

// ----------------------------------------------------------------- play mode
let playing = null, playRoom = -1;
let lookingThrough = false;
const tools = document.getElementById('tools');
const panelModes = document.getElementById('panel-modes');
const panelSwap = document.getElementById('panel-swap');
const caption = document.getElementById('caption');
const leaveBtn = document.getElementById('leave');
leaveBtn.addEventListener('click', () => exitPlay());
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const camTarget = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
const camNow = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
const orbit = { yaw: 0, pitch: 0, drag: null, open: 0 };
let pickerKind = null;

function enterPlay(i) {
  const inst = house.rooms[i]?.inst;
  if (!inst?.play || playing) return;
  playing = inst.play; playRoom = i;
  orbit.yaw = 0; orbit.pitch = 0; orbit.drag = null; orbit.open = 0;
  const info = playing.enter({ renderer });
  pickerKind = null;
  document.body.classList.add('playing');
  document.body.style.overflow = 'hidden';
  tools.hidden = !(info.modes.length > 1 || playing.selection);
  panelModes.hidden = info.modes.length < 2;
  panelModes.innerHTML = '';
  for (const m of info.modes) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = m.label; b.dataset.mode = m.id;
    b.classList.toggle('on', m.id === info.mode);
    b.addEventListener('click', () => { playing.setMode(m.id); [...panelModes.children].forEach((c) => c.classList.toggle('on', c === b)); });
    panelModes.appendChild(b);
  }
  caption.hidden = !rooms[i].playCaption;
  caption.textContent = rooms[i].playCaption ?? '';
  leaveBtn.hidden = false;
  camNow.pos.copy(camera.position); camNow.look.copy(camLook);
}
function exitPlay() {
  if (!playing) return;
  playing.exit();
  if (lookingThrough) { lookingThrough = false; house.hideAbove(playRoom, false); }
  if (orbit.open) { orbit.open = 0; house.openSide(playRoom, 0); }
  playing = null; playRoom = -1;
  document.body.classList.remove('playing');
  document.body.style.overflow = '';
  tools.hidden = true; caption.hidden = true; leaveBtn.hidden = true;
  canvas.style.cursor = '';
}
addEventListener('keydown', (e) => { if (e.key === 'Escape' && playing) exitPlay(); });
const leaveOnScroll = () => { if (playing && !playing.dragging && !orbit.drag) exitPlay(); };
addEventListener('wheel', leaveOnScroll, { passive: true });
canvas.addEventListener('touchmove', leaveOnScroll, { passive: true });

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

function rayAt(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return raycaster.ray;
}
canvas.addEventListener('pointerdown', (e) => {
  if (!playing) return;
  canvas.setPointerCapture(e.pointerId);
  if (playing.down(rayAt(e))) { canvas.style.cursor = 'grabbing'; return; }
  if (playing.camera().orbit) { orbit.drag = { x: e.clientX, y: e.clientY, yaw: orbit.yaw, pitch: orbit.pitch }; canvas.style.cursor = 'move'; }
});
canvas.addEventListener('pointermove', (e) => {
  if (!playing) return;
  if (orbit.drag) {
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
  buildKeys();
});

// ----------------------------------------------------------------- loop
const timer = new THREE.Timer();
let booted = false, s = 0;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const _p = new THREE.Vector3(), _v = new THREE.Vector3();
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function frame() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta());
  const t = timer.getElapsed();
  const dbg = window.__portfolio;
  pointer.x = damp(pointer.x, target.x, 5, dt);
  pointer.y = damp(pointer.y, target.y, 5, dt);

  // scroll → beats, damped so the camera glides
  const raw = dbg.debugProgress != null ? dbg.debugProgress : scrollY / vh();
  s = dbg.debugProgress != null ? raw : damp(s, clamp(raw, 0, BEATS - 1), 7, dt);
  const i = clamp(Math.floor(s), 0, BEATS - 2), frac = clamp(s - i, 0, 1);

  house.update(t, pointer);
  for (const c of clouds) { c.position.x += c.userData.speed * dt; if (c.position.x > 40) c.position.x = -40; c.position.y += Math.cos(t * 0.5 + c.userData.bob) * 0.004; }

  // the camera
  if (dbg.debugCam) {
    camera.position.set(...dbg.debugCam.pos);
    camera.lookAt(...dbg.debugCam.look);
  } else if (playing) {
    const c = playing.camera(), o = house.rooms[playRoom].origin;
    const through = c.pos[1] > WALL_H;
    if (through !== lookingThrough) { lookingThrough = through; house.hideAbove(playRoom, through); }
    camTarget.look.set(o.x + c.look[0], o.y + c.look[1], o.z + c.look[2]);
    camTarget.pos.set(o.x + c.pos[0], o.y + c.pos[1], o.z + c.pos[2]);
    if (c.orbit) {
      _p.subVectors(camTarget.pos, camTarget.look);
      const r = Math.hypot(_p.x, _p.z), a = Math.atan2(_p.x, _p.z) + orbit.yaw;
      const el = Math.atan2(_p.y, r) + orbit.pitch, d = Math.hypot(r, _p.y);
      camTarget.pos.set(camTarget.look.x + Math.sin(a) * Math.cos(el) * d, camTarget.look.y + Math.sin(el) * d, camTarget.look.z + Math.cos(a) * Math.cos(el) * d);
      const side = orbit.yaw > 0.12 ? 1 : orbit.yaw < -0.12 ? -1 : 0;
      if (side !== orbit.open) { orbit.open = side; house.openSide(playRoom, side); }
    }
    const k = dbg.debugProgress != null ? 1 : 1 - Math.exp(-6 * dt);
    camNow.pos.lerp(camTarget.pos, k); camNow.look.lerp(camTarget.look, k);
    camera.position.copy(camNow.pos);
    camera.lookAt(camNow.look);
    camLook.copy(camNow.look);
  } else {
    const A = K[i], B = K[Math.min(i + 1, BEATS - 1)], k = smoothstep(0, 1, frac);
    camPos.lerpVectors(A.pos, B.pos, k);
    camLook.lerpVectors(A.look, B.look, k);
    camPos.x += pointer.x * 0.35; camPos.y -= pointer.y * 0.2;
    // the scene is never quite still: a slow sway, like a hand-held long lens
    // the house turns slowly under the camera: the position circles the look point a few degrees either way, and bobs
    _p.subVectors(camPos, camLook);
    const ang = Math.sin(t * 0.3) * 0.09, ca = Math.cos(ang), sa = Math.sin(ang);
    camPos.set(camLook.x + _p.x * ca + _p.z * sa, camPos.y + Math.sin(t * 0.37 + 1) * 0.18, camLook.z - _p.x * sa + _p.z * ca);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
  }

  // the picker follows the selection
  if (playing) {
    const sel = playing.selection?.();
    panelSwap.hidden = !sel || !sel.options.length;
    if (sel) { if (sel.kind !== pickerKind) fillPicker(sel); for (const b of panelSwap.children) b.classList.toggle('on', +b.dataset.index === sel.index); }
    else pickerKind = null;
  }

  // the HTML layer follows the beat
  heroEl.style.opacity = (1 - smoothstep(0.1, 0.7, s)).toFixed(3);
  if (booted) { stream(heroEl, s < 0.55); stream(storyBeatEl, s > 0.6 && s < 1.5); }
  storyBeatEl.style.opacity = (smoothstep(0.55, 0.95, s) * (1 - smoothstep(1.15, 1.6, s))).toFixed(3);
  hero2El.style.pointerEvents = s > 0.6 && s < 1.5 ? 'auto' : 'none';
  // past the scroller the flat sections take over: everything fixed goes away
  const past = dbg.debugProgress == null && scrollY / vh() > OUTRO + 0.4;
  document.body.classList.toggle('past', past);
  const atHouse = past ? 0 : Math.max(1 - Math.abs(s - 2) / 0.6, 1 - Math.abs(s - OUTRO) / 0.6);
  hintEl.style.opacity = clamp(atHouse, 0, 1).toFixed(3);
  hotspotsEl.classList.toggle('off', atHouse < 0.3);
  if (atHouse >= 0.3) {
    for (let r = 0; r < N; r++) {
      house.hotspot(r, _v).project(camera);
      hotspots[r].style.left = `${((_v.x + 1) / 2 * 100).toFixed(2)}%`;
      hotspots[r].style.top = `${((1 - _v.y) / 2 * 100).toFixed(2)}%`;
    }
  }
  const roomIdx = clamp(Math.round(s) - ROOM0, 0, N - 1), roomOff = Math.abs(s - (ROOM0 + roomIdx));
  const onRoom = s > ROOM0 - 0.5 && s < OUTRO - 0.5;
  if (onRoom) { if (cardFor !== roomIdx) fillCard(roomIdx); card.hidden = false; card.classList.toggle('off', roomOff > 0.35); }
  else { card.classList.add('off'); }
  pager.classList.toggle('off', past || !(s > 2.5 && s < OUTRO + 0.5));

  renderer.render(scene, camera);
  if (!booted && house.ready) { booted = true; document.getElementById('loader').classList.add('done'); }
  requestAnimationFrame(frame);
}

const pct = document.getElementById('loader-pct');
house.buildAll((f) => { pct.textContent = `${Math.round(f * 100)}%`; }).then(() => { pct.textContent = '100%'; });
requestAnimationFrame(frame);

window.__portfolio = {
  scene, camera, house, C, renderer, key, K,
  debugCam: null,
  debugProgress: null,
  goto: gotoBeat,
  play: (i) => enterPlay(i ?? cardFor), exitPlay,
  get playing() { return playing; },
  get scroll() { return { tween: tween && { to: +(tween.to / vh()).toFixed(2), k: +((performance.now() - tween.t0) / tween.dur).toFixed(2) }, at: +atBeat().toFixed(3), scrolling, programmatic }; },
  debugInfo: () => ({ s: +s.toFixed(3), playing: !!playing, playRoom, cam: camera.position.toArray().map((v) => +v.toFixed(2)), rooms: house.rooms.map((r) => r.state) }),
};
