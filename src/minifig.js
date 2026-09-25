// An original toy figure built from primitives: chunky proportions, a
// cylindrical head with a printed face, clip hands. No logos, no studs.
//
// pose({ sit, type, phase, lookX, lookY })
//   sit    0..1  standing ↔ seated
//   type   0..1  hands tapping on the keyboard
//   lookX/lookY  where the head turns (-1..1), driven by the cursor

import * as THREE from 'three';
import { palette } from './content.js';
import { plastic, box, lerp } from './util.js';

const D = Math.PI / 180;

export class Minifig {
  constructor() {
    this.group = new THREE.Group();
    const skin = plastic(palette.skin, { roughness: 0.3 });
    const shirt = plastic(palette.torso);
    const pants = plastic(palette.legs, { roughness: 0.45 });

    // --- legs (rotate as a unit at the hip, like a toy)
    this.hips = new THREE.Group();
    this.hips.position.y = 0.62;
    this.group.add(this.hips);
    const belt = box(0.62, 0.14, 0.34, pants, 0.04);
    belt.position.y = -0.05;
    this.hips.add(belt);
    this.legs = [];
    for (const side of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.16, -0.1, 0);
      this.hips.add(hip);
      const leg = box(0.28, 0.52, 0.34, pants, 0.05);
      leg.position.y = -0.26;
      hip.add(leg);
      const foot = box(0.28, 0.1, 0.4, pants, 0.04);
      foot.position.set(0, -0.48, 0.03);
      hip.add(foot);
      this.legs.push(hip);
    }

    // --- torso: a tapered block (narrower at the waist) with a rounded finish
    this.torso = new THREE.Group();
    this.torso.position.y = 0.02;
    this.hips.add(this.torso);
    const chest = box(0.7, 0.62, 0.36, shirt, 0.05);
    chest.position.y = 0.31;
    chest.scale.set(1, 1, 1);
    this.torso.add(chest);
    const waist = box(0.6, 0.12, 0.34, shirt, 0.04);
    waist.position.y = 0.02;
    this.torso.add(waist);
    // a printed pocket and a little badge, so the shirt isn't a flat block
    const pocket = box(0.16, 0.14, 0.02, plastic(0x1e5fcf), 0.01);
    pocket.position.set(-0.17, 0.36, 0.18);
    this.torso.add(pocket);
    const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.015, 16), plastic(palette.red));
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0.18, 0.44, 0.185);
    this.torso.add(badge);

    // --- arms: shoulder pivot, upper arm angled out, clip hand
    this.arms = [];
    for (const side of [-1, 1]) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.38, 0.52, 0);
      this.torso.add(shoulder);
      const upper = box(0.18, 0.4, 0.18, shirt, 0.06);
      upper.position.y = -0.2;
      shoulder.add(upper);
      const elbow = new THREE.Group();
      elbow.position.y = -0.38;
      shoulder.add(elbow);
      const fore = box(0.16, 0.28, 0.16, shirt, 0.05);
      fore.position.y = -0.12;
      elbow.add(fore);
      const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), skin);
      wrist.position.y = -0.28;
      elbow.add(wrist);
      const hand = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.035, 10, 20, Math.PI * 1.5), skin);
      hand.rotation.set(Math.PI / 2, 0, Math.PI * 0.75);
      hand.position.y = -0.36;
      hand.castShadow = true;
      elbow.add(hand);
      this.arms.push({ shoulder, elbow });
    }

    // --- head: cylinder with a rounded crown and a printed face
    this.neck = new THREE.Group();
    this.neck.position.y = 0.66;
    this.torso.add(this.neck);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), skin);
    stem.position.y = 0.02;
    this.neck.add(stem);
    this.head = new THREE.Group();
    this.head.position.y = 0.06;
    this.neck.add(this.head);
    const headGeo = new THREE.LatheGeometry(
      [new THREE.Vector2(0, 0), new THREE.Vector2(0.26, 0), new THREE.Vector2(0.27, 0.06), new THREE.Vector2(0.27, 0.42), new THREE.Vector2(0.24, 0.5), new THREE.Vector2(0.14, 0.53), new THREE.Vector2(0, 0.535)],
      40,
    );
    const faceMat = new THREE.MeshStandardMaterial({ color: palette.skin, roughness: 0.3, map: faceTexture() });
    const skull = new THREE.Mesh(headGeo, faceMat);
    skull.castShadow = true;
    this.head.add(skull);
    // hair: a chunky cap with a swept fringe
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.3, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), plastic(0x2a1f1a, { roughness: 0.6 }));
    hair.position.y = 0.34;
    hair.scale.set(1, 0.85, 1);
    hair.castShadow = true;
    this.head.add(hair);
    const fringe = box(0.34, 0.1, 0.12, plastic(0x2a1f1a, { roughness: 0.6 }), 0.04);
    fringe.position.set(0.04, 0.45, 0.2);
    fringe.rotation.z = -0.15;
    this.head.add(fringe);

    this.faceMat = faceMat;
    this._blink = 0;
  }

  pose({ sit = 0, type = 0, phase = 0, lookX = 0, lookY = 0, breathe = 0 } = {}) {
    // seated: legs forward, torso upright
    for (const leg of this.legs) leg.rotation.x = lerp(0, -90 * D, sit);
    this.hips.position.y = lerp(0.62, 0.66, sit);
    this.torso.rotation.x = lerp(0, 4 * D, sit) + Math.sin(breathe * 1.6) * 0.6 * D;

    // arms reach to the keyboard when seated; tapping alternates the hands
    const tapL = Math.max(0, Math.sin(phase * 11)) * type;
    const tapR = Math.max(0, Math.sin(phase * 11 + 2.1)) * type;
    const [L, R] = this.arms;
    L.shoulder.rotation.x = lerp(0, -42 * D, sit) - tapL * 5 * D;
    R.shoulder.rotation.x = lerp(0, -42 * D, sit) - tapR * 5 * D;
    L.shoulder.rotation.z = lerp(-6 * D, -8 * D, sit);   // elbows slightly out
    R.shoulder.rotation.z = lerp(6 * D, 8 * D, sit);
    L.elbow.rotation.x = lerp(0, -50 * D, sit) + tapL * 12 * D;
    R.elbow.rotation.x = lerp(0, -50 * D, sit) + tapR * 12 * D;

    // head follows the cursor, with a little lag added by the caller
    this.head.rotation.y = lookX * 32 * D;
    this.head.rotation.x = -lookY * 14 * D;
    this.neck.rotation.y = lookX * 8 * D;
  }

  setBlink(v) {
    if (v === this._blink) return;
    this._blink = v;
    this.faceMat.map = faceTexture(v);
    this.faceMat.needsUpdate = true;
  }
}

// Face drawn once per blink state and cached. The lathe's UV wraps around the
// cylinder, so the face is painted in the middle third of the texture (front).
const faceCache = new Map();
function faceTexture(blink = 0) {
  const key = blink > 0.5 ? 1 : 0;
  if (faceCache.has(key)) return faceCache.get(key);
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#f6c94a';
  x.fillRect(0, 0, c.width, c.height);
  const cx = c.width * 0.5, cy = c.height * 0.5;
  x.fillStyle = '#1f2430';
  x.lineCap = 'round';
  // eyes
  const eyeY = cy - 14, dx = 62;
  if (key) {
    x.lineWidth = 12; x.strokeStyle = '#1f2430';
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * dx - 16, eyeY); x.lineTo(cx + s * dx + 16, eyeY); x.stroke(); }
  } else {
    for (const s of [-1, 1]) { x.beginPath(); x.ellipse(cx + s * dx, eyeY, 15, 19, 0, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#fff';
    for (const s of [-1, 1]) { x.beginPath(); x.arc(cx + s * dx + 5, eyeY - 6, 5, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#1f2430';
  }
  // brows
  x.lineWidth = 10; x.strokeStyle = '#1f2430';
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * dx - 20, eyeY - 44); x.quadraticCurveTo(cx + s * dx, eyeY - 54, cx + s * dx + 20, eyeY - 42); x.stroke(); }
  // smile
  x.lineWidth = 12;
  x.beginPath(); x.moveTo(cx - 48, cy + 52); x.quadraticCurveTo(cx, cy + 92, cx + 48, cy + 52); x.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.offset.x = 0.25;         // lathe seam sits at +x; shift so the face looks down +z
  tex.anisotropy = 4;
  faceCache.set(key, tex);
  return tex;
}
