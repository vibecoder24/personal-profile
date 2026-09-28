// A soft, rounded figure seated at the desk, seen mostly from behind.
// Big head, capsule limbs, matte clay materials. Primitives only.

import * as THREE from 'three';
import { C, clay, capsule, sphere, rb } from './room.js';

import { lerp } from './util.js';

const D = Math.PI / 180;

export class Person {
  constructor() {
    this.group = new THREE.Group();
    const skin = clay(C.skin, 0.8), hoodie = clay(C.hoodie, 0.85), pants = clay(C.pants, 0.85), hair = clay(C.hair, 0.9);

    // hips sit on the chair seat
    this.hips = new THREE.Group();
    this.hips.position.y = 0.53;
    this.group.add(this.hips);

    // torso: a capsule leaning slightly forward, with a hood bump
    this.torso = new THREE.Group();
    this.hips.add(this.torso);
    const body = capsule(0.19, 0.2, hoodie);
    body.position.y = 0.26;
    body.scale.set(1, 1, 0.85);
    this.torso.add(body);
    const hood = sphere(0.13, hoodie, 24);
    hood.scale.set(1.3, 0.7, 0.9);
    hood.position.set(0, 0.5, -0.1);
    this.torso.add(hood);

    // head
    this.neck = new THREE.Group();
    this.neck.position.y = 0.5;
    this.torso.add(this.neck);
    this.head = new THREE.Group();
    this.head.position.y = 0.2;
    this.neck.add(this.head);
    const skull = sphere(0.26, skin, 40);
    skull.scale.set(1, 1.05, 1);
    this.head.add(skull);
    for (const s of [-1, 1]) { const e = sphere(0.05, skin, 16); e.position.set(s * 0.25, -0.02, 0); this.head.add(e); }

    // face: eyes with highlights, brows, a small nose, a smile. Local +z is the front.
    const ink = clay(0x1b1612, 0.6), white = clay(0xffffff, 0.5);
    for (const s of [-1, 1]) {
      const eye = sphere(0.032, ink, 18);
      eye.scale.set(1, 1.35, 0.6);
      eye.position.set(s * 0.095, 0.02, 0.245);
      this.head.add(eye);
      const glint = sphere(0.009, white, 10);
      glint.position.set(s * 0.095 + 0.012, 0.035, 0.268);
      this.head.add(glint);
      const brow = rb(0.075, 0.016, 0.02, clay(C.hair, 0.8), 0.007);
      brow.position.set(s * 0.1, 0.085, 0.245);
      brow.rotation.z = s * 0.12;
      this.head.add(brow);
    }
    const nose = sphere(0.028, clay(0x9a6742, 0.8), 16);
    nose.scale.set(0.9, 1, 0.8);
    nose.position.set(0, -0.045, 0.26);
    this.head.add(nose);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 8, 20, Math.PI * 0.8), ink);
    smile.position.set(0, -0.095, 0.245);
    smile.rotation.set(0, 0, Math.PI + Math.PI * 0.1);
    this.head.add(smile);

    // short black hair: one cap that stops above the brow and behind the ears,
    // with a little lift at the front
    // the cap covers the top ~40% of the sphere; tilted back so the front edge
    // sits high on the forehead and the back reaches the nape
    // cap edge at 0.48π from the top; tilted -0.32 so the front edge lands at
    // ~0.38π (hairline) and the back edge at ~0.58π (below the ears, on the nape)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.274, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.48), hair);
    cap.scale.set(1, 1, 1.05);
    cap.position.set(0, 0.03, -0.03);
    cap.rotation.x = -0.32;
    cap.castShadow = true;
    this.head.add(cap);
    const front = sphere(0.08, hair, 20);
    front.scale.set(2.0, 0.5, 0.8);
    front.position.set(0, 0.19, 0.16);
    front.rotation.x = -0.3;
    this.head.add(front);

    // arms: shoulder → elbow → hand
    this.arms = [];
    for (const side of [-1, 1]) {
      const sh = new THREE.Group();
      sh.position.set(side * 0.2, 0.4, 0);
      this.torso.add(sh);
      const upper = capsule(0.06, 0.16, hoodie);
      upper.position.y = -0.13;
      sh.add(upper);
      const el = new THREE.Group();
      el.position.y = -0.26;
      sh.add(el);
      const fore = capsule(0.055, 0.15, hoodie);
      fore.position.y = -0.12;
      el.add(fore);
      const hand = sphere(0.065, skin, 20);
      hand.position.y = -0.25;
      el.add(hand);
      this.arms.push({ sh, el });
    }

    // legs: thigh forward, shin down, shoe
    for (const side of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.1, 0.02, 0.02);
      this.hips.add(hip);
      const thigh = capsule(0.085, 0.18, pants);
      thigh.position.y = -0.14;
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -0.28;
      hip.add(knee);
      const shin = capsule(0.07, 0.2, pants);
      shin.position.y = -0.16;
      knee.add(shin);
      const shoe = rb(0.14, 0.09, 0.24, clay(C.shoe, 0.6), 0.04);
      shoe.position.set(0, -0.3, 0.05);
      knee.add(shoe);
      const sole = rb(0.15, 0.03, 0.25, clay(C.sole, 0.6), 0.012);
      sole.position.set(0, -0.34, 0.05);
      knee.add(sole);
      hip.rotation.x = -88 * D;
      knee.rotation.x = 90 * D;
    }
  }

  pose({ type = 1, phase = 0, lookX = 0, lookY = 0, breathe = 0 } = {}) {
    this.torso.rotation.x = 8 * D + Math.sin(breathe * 1.4) * 0.5 * D;
    const tapL = Math.max(0, Math.sin(phase * 10)) * type;
    const tapR = Math.max(0, Math.sin(phase * 10 + 2.2)) * type;
    // two-link reach from the shoulder (0.26) and forearm (0.25) to the keyboard,
    // ~0.40 forward and ~0.15 below the shoulder: shoulder 38° forward, elbow 64°
    const [L, R] = this.arms;
    L.sh.rotation.x = -38 * D - tapL * 3 * D; L.sh.rotation.z = 13 * D;    // hands drift inward over the keys
    R.sh.rotation.x = -38 * D - tapR * 3 * D; R.sh.rotation.z = -13 * D;
    L.el.rotation.x = -64 * D + tapL * 8 * D;
    R.el.rotation.x = -64 * D + tapR * 8 * D;
    this.head.rotation.y = lookX * 30 * D;
    this.head.rotation.x = -lookY * 12 * D;
    this.neck.rotation.y = lookX * 6 * D;
  }
}
