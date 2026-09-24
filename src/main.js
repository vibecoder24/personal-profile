// Entry point. Owns the renderer, both worlds, both characters, the camera
// choreography, and the seam where the desk's screen becomes the viewport.

import * as THREE from 'three';
import { Desk, MONITOR } from './world/Desk.js';
import { Inner, L } from './world/Inner.js';
import { Character } from './Character.js';
import { Overlay } from './ui/overlay.js';
import { profile } from './content.js';
import { scroll, updateScroll, within, range, lerp, smooth, easeInOutCubic, easeOutCubic, easeOutBack } from './scroll.js';
import { COLORS } from './util.js';

// ----------------------------------------------------------------- renderer
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const isMobile = innerWidth < 820;
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const FOV = 46;
const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.05, 200);

// The screen shows the inner world rendered from a second camera whose
// vertical FOV equals the main one, so the dive is a straight cut.
const RT_H = isMobile ? 512 : 800;
const rt = new THREE.WebGLRenderTarget(Math.round(RT_H * (MONITOR.w / MONITOR.h)), RT_H, { samples: isMobile ? 0 : 4 });
rt.texture.colorSpace = THREE.SRGBColorSpace;
const screenCam = new THREE.PerspectiveCamera(FOV, MONITOR.w / MONITOR.h, 0.05, 200);

// ----------------------------------------------------------------- worlds
const desk = new Desk(renderer);
desk.setScreenTexture(rt.texture);
const inner = new Inner(profile.photo);

const deskChar = new Character();
deskChar.group.position.set(0, 0, 0.25);
deskChar.group.rotation.y = Math.PI;         // face the monitor (-z)
desk.scene.add(deskChar.group);

const innerChar = new Character();
innerChar.group.rotation.y = Math.PI;
inner.scene.add(innerChar.group);

const overlay = new Overlay();

// ----------------------------------------------------------------- input
const mouse = new THREE.Vector2();
const mouseTarget = new THREE.Vector2();
addEventListener('pointermove', (e) => { mouseTarget.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

// ----------------------------------------------------------------- camera choreography
// Distance at which the monitor exactly fills the viewport height (or width on
// very wide viewports), so the RT and the direct render line up at the seam.
function seamDistance() {
  const vf = THREE.MathUtils.degToRad(FOV);
  const dh = (MONITOR.h / 2) / Math.tan(vf / 2);
  const hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  const dw = (MONITOR.w / 2) / Math.tan(hf / 2);
  return Math.min(dh, dw) * 0.985;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const corridorCamStart = { pos: V(0.2, 1.7, 3.4), look: V(0.9, 1.3, -2) };
const corridorCamEnd = { pos: V(0.2, 1.7, L.corridorEnd - 2.2), look: V(0.9, 1.3, L.corridorEnd - 7.6) };
const faceCam = { pos: V(0, 1.9, L.faceZ + 4.8), look: V(0.9, 1.9, L.faceZ) };
const skillsCam = { pos: V(0.4, 2.6, L.skillsZ + 9.0), look: V(1.2, 3.0, L.skillsZ) };
const CHAR_X = 0.55;                     // where the inner character walks in the corridor
const timelineSpan = Math.max(6, (inner.milestones.length - 1) * 2.2);

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();

function mix(out, a, b, k) { return out.copy(a).lerp(b, k); }

/** Fills camPos/camLook for the desk world (t < 0.2). */
function deskCamera(t) {
  if (t < 0.1) {
    const p = easeInOutCubic(within('hero', t));
    mix(camPos, V(2.8, 1.85, 3.0), V(2.3, 1.7, 1.8), p);
    mix(camLook, V(0, 1.05, -0.2), V(0, 1.1, -0.4), p);
  } else {
    const p = within('dive', t);
    // 0..0.45 swing high over the character's shoulder; 0.45..1 push into the screen
    const a = easeInOutCubic(range(p, 0, 0.45));
    const b = easeInOutCubic(range(p, 0.45, 1));
    const seam = MONITOR.pos.clone().add(V(0, 0, seamDistance()));
    mix(tmpA, V(2.3, 1.7, 1.8), V(1.1, 2.15, 1.35), a);
    mix(camPos, tmpA, seam, b);
    mix(tmpB, V(0, 1.1, -0.4), V(0, 1.25, -0.55), a);
    mix(camLook, tmpB, MONITOR.pos, b);
  }
}

/** Fills camPos/camLook for the inner world (t >= 0.2). */
function innerCamera(t) {
  if (t < 0.56) {
    const p = within('projects', t);
    mix(camPos, corridorCamStart.pos, corridorCamEnd.pos, p);
    mix(camLook, corridorCamStart.look, corridorCamEnd.look, p);
  } else if (t < 0.7) {
    const p = easeInOutCubic(within('about', t));
    mix(camPos, corridorCamEnd.pos, faceCam.pos, p);
    mix(camLook, corridorCamEnd.look, faceCam.look, p);
  } else if (t < 0.82) {
    const p = within('skills', t);
    const e = easeInOutCubic(range(p, 0, 0.4));
    mix(camPos, faceCam.pos, skillsCam.pos, e);
    mix(camLook, faceCam.look, skillsCam.look, e);
    // slow orbit while the section holds
    const o = range(p, 0.4, 1) * Math.PI * 0.3;
    camPos.x += Math.sin(o) * 2.6 * e;
    camPos.z -= (1 - Math.cos(o)) * 1.4 * e;
  } else if (t < 0.93) {
    const p = within('timeline', t);
    const e = easeInOutCubic(range(p, 0, 0.25));
    const from = V(skillsCam.pos.x + Math.sin(Math.PI * 0.3) * 2.6, skillsCam.pos.y, skillsCam.pos.z - (1 - Math.cos(Math.PI * 0.3)) * 1.4);
    mix(camPos, from, V(-timelineSpan / 2 + 1, 2.1, L.timelineZ + 5.6), e);
    mix(camLook, skillsCam.look, V(-timelineSpan / 2 + 1, 2.1, L.timelineZ), e);
    // pan along the path
    const pan = easeInOutCubic(range(p, 0.25, 1)) * (timelineSpan - 2);
    camPos.x += pan * e;
    camLook.x += pan * e;
  } else {
    const p = easeInOutCubic(within('contact', t));
    mix(camPos, V(timelineSpan / 2 - 1, 2.1, L.timelineZ + 5.6), V(-2.0, 1.7, L.contactZ + 5.0), p);
    mix(camLook, V(timelineSpan / 2 - 1, 2.1, L.timelineZ), V(-1.6, 1.3, L.contactZ), p);
  }
}

// ----------------------------------------------------------------- characters
const walkPhase = { desk: 0, inner: 0 };

function updateDeskCharacter(t, time) {
  const c = deskChar;
  c.visible = true;
  if (t < 0.1) {
    c.apply({ sit: 1, type: 1, breathe: time });
    c.group.position.set(0, 0, 0.25);
    c.group.rotation.y = Math.PI;
    c.dissolve(0);
    return;
  }
  const p = within('dive', t);
  const stand = easeInOutCubic(range(p, 0, 0.3));           // rise from the chair
  const step = easeInOutCubic(range(p, 0.3, 0.55));          // step onto the desk edge
  const leap = range(p, 0.55, 0.9);                          // launch into the screen
  c.apply({ sit: 1 - stand, walk: step > 0 && step < 1 ? 1 : 0, phase: step * Math.PI * 2, breathe: time });
  // path: chair → desk front → screen
  const y = lerp(0, 0.77, step) + Math.sin(leap * Math.PI) * 0.5 - leap * 0.2;
  const z = lerp(0.25, -0.05, step) + lerp(0, MONITOR.pos.z - (-0.05), easeInOutCubic(leap));
  c.group.position.set(0, y, z);
  c.group.rotation.y = Math.PI;
  c.group.rotation.x = -leap * 0.9;                          // pitch forward into the dive
  const shrink = 1 - easeInOutCubic(leap) * 0.85;
  c.group.scale.setScalar(shrink);
  c.dissolve(range(p, 0.86, 0.98));                          // burst as they cross the glass
}

function updateInnerCharacter(t, time, dt) {
  const c = innerChar;
  c.group.rotation.x = 0;
  c.group.scale.setScalar(1);
  c.visible = t >= 0.19;
  if (!c.visible) return;

  if (t < 0.56) {
    // materialise, then walk the corridor 3.4 units ahead of the camera
    const p = within('projects', t);
    const z = lerp(corridorCamStart.pos.z, corridorCamEnd.pos.z, p) - 5.2;
    c.group.position.set(CHAR_X, 0, z);
    c.group.rotation.y = Math.PI;
    const moving = Math.min(1, Math.abs(scroll.velocity) * 14);
    walkPhase.inner -= scroll.velocity * 0.54;
    c.apply({ walk: moving, phase: walkPhase.inner, breathe: time });
    c.dissolve(1 - easeOutCubic(range(t, 0.2, 0.24)));
  } else if (t < 0.7) {
    // walk into the chamber and dissolve into the face
    const p = within('about', t);
    const k = easeInOutCubic(range(p, 0, 0.35));
    const z = lerp(corridorCamEnd.pos.z - 5.2, L.faceZ + 1.2, k);
    c.group.position.set(lerp(CHAR_X, 1.5, k), 0, z);
    c.group.rotation.y = Math.PI;
    const moving = 1 - range(p, 0.3, 0.38);
    walkPhase.inner += dt * 9 * moving;
    c.apply({ walk: moving, phase: walkPhase.inner, breathe: time });
    c.dissolve(range(p, 0.38, 0.62));
    inner.face.assemble = easeOutCubic(range(p, 0.42, 0.85));
    inner.face.opacity = 1;
  } else if (t < 0.82) {
    const p = within('skills', t);
    c.visible = false;
    inner.face.assemble = 1 - easeInOutCubic(range(p, 0, 0.35));
    inner.face.opacity = 1 - range(p, 0.2, 0.45);
    const k = easeOutBack(range(p, 0.05, 0.45));
    inner.skillsRoot.scale.setScalar(Math.max(0.001, k));
  } else if (t < 0.93) {
    // reappear and walk the timeline
    const p = within('timeline', t);
    inner.skillsRoot.scale.setScalar(Math.max(0.001, 1 - easeInOutCubic(range(p, 0, 0.2))));
    const walkP = easeInOutCubic(range(p, 0.25, 1));
    const x = -timelineSpan / 2 + 2.4 + walkP * (timelineSpan - 2.2);   // leads the camera pan
    c.group.position.set(x, 0, L.timelineZ - 1.2);
    c.group.rotation.y = Math.PI / 2;                      // walking +x
    const moving = Math.min(1, Math.abs(scroll.velocity) * 14) * (p > 0.25 ? 1 : 0);
    walkPhase.inner += Math.abs(scroll.velocity) * 0.36 * (p > 0.25 ? 1 : 0);
    c.apply({ walk: moving, phase: walkPhase.inner, breathe: time });
    c.dissolve(1 - easeOutCubic(range(p, 0.12, 0.3)));
  } else {
    const p = within('contact', t);
    inner.skillsRoot.scale.setScalar(0.001);
    const walkP = easeInOutCubic(range(p, 0, 0.45));
    const from = new THREE.Vector3(timelineSpan / 2 + 0.2, 0, L.timelineZ - 1.2);
    const to = new THREE.Vector3(-0.4, 0.04, L.contactZ);
    c.group.position.copy(from).lerp(to, walkP);
    // face the direction of travel, then turn to the viewer and wave
    const turn = easeInOutCubic(range(p, 0.45, 0.6));
    c.group.rotation.y = lerp(Math.PI * 0.85, 0, turn);
    const moving = walkP > 0 && walkP < 1 ? 1 : 0;
    walkPhase.inner += dt * 9 * moving;
    c.apply({ walk: moving, phase: walkPhase.inner, wave: easeOutBack(range(p, 0.6, 0.8)), breathe: time });
    c.dissolve(0);
  }
}

// ----------------------------------------------------------------- flash at the seam
const flash = document.getElementById('flash');
function updateFlash(t) {
  const d = Math.abs(t - 0.2);
  flash.style.opacity = (Math.max(0, 1 - d / 0.006) * 0.85).toFixed(3);
}

// ----------------------------------------------------------------- loop
const timer = new THREE.Timer();
let booted = false;

function frame() {
  timer.update();
  const dt = Math.min(0.05, timer.getDelta());
  const time = timer.getElapsed();
  updateScroll(dt);
  const t = scroll.t;
  mouse.lerp(mouseTarget, 0.08);

  desk.update(time);
  updateDeskCharacter(t, time);
  updateInnerCharacter(t, time, dt);
  updateFlash(t);

  const inDesk = t < 0.2;
  if (inDesk) {
    // what the monitor shows: the corridor start, gently swaying, converging on
    // the exact seam pose as the dive completes
    const sway = 1 - smooth(range(t, 0.12, 0.2));
    screenCam.position.copy(corridorCamStart.pos).add(tmpA.set(Math.sin(time * 0.5) * 0.35 * sway, Math.sin(time * 0.33) * 0.12 * sway, 0));
    screenCam.lookAt(corridorCamStart.look);
    inner.update(time, mouse, corridorCamStart.pos.z);
    renderer.setRenderTarget(rt);
    renderer.render(inner.scene, screenCam);
    renderer.setRenderTarget(null);

    deskCamera(t);
    camera.position.copy(camPos);
    // subtle parallax only while at the desk
    const par = 1 - range(t, 0.1, 0.16);
    camera.position.x += mouse.x * 0.12 * par;
    camera.position.y -= mouse.y * 0.06 * par;
    camera.lookAt(camLook);
    renderer.render(desk.scene, camera);
  } else {
    innerCamera(t);
    camera.position.copy(camPos);
    camera.position.x += mouse.x * 0.15;
    camera.position.y -= mouse.y * 0.08;
    camera.lookAt(camLook);
    // fill light travels just ahead of the character so their front is lit
    inner.follow.position.copy(innerChar.group.position).add(tmpA.set(0.8, 2.2, 1.6));
    inner.update(time, mouse, camLook.z);
    renderer.render(inner.scene, camera);
  }

  overlay.update(camera);
  if (!booted) { booted = true; document.getElementById('loader').classList.add('done'); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose a little for debugging from the console.
window.__portfolio = { scroll, camera, inner, desk, COLORS };
