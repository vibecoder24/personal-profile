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
    const ears = [-1, 1].map((s) => { const e = sphere(0.05, skin, 16); e.position.set(s * 0.25, -0.02, 0); this.head.add(e); return e; });
    // short black hair: a close cap, a neat side part, a little volume at the crown
    const cap = sphere(0.272, hair, 40);
    cap.scale.set(1, 0.82, 1);
    cap.position.y = 0.09;
    this.head.add(cap);
    const fringe = sphere(0.15, hair, 24);
    fringe.scale.set(1.45, 0.5, 0.9);
    fringe.position.set(0.03, 0.15, 0.18);
    this.head.add(fringe);
    const crown = sphere(0.12, hair, 20);
    crown.scale.set(1.2, 0.7, 1.2);
    crown.position.set(-0.03, 0.3, -0.04);
    this.head.add(crown);
    const nape = sphere(0.1, hair, 20);
    nape.scale.set(1.6, 0.6, 0.9);
    nape.position.set(0, 0.05, -0.2);
    this.head.add(nape);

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
    const [L, R] = this.arms;
    L.sh.rotation.x = -55 * D - tapL * 4 * D; L.sh.rotation.z = -12 * D;
    R.sh.rotation.x = -55 * D - tapR * 4 * D; R.sh.rotation.z = 12 * D;
    L.el.rotation.x = -35 * D + tapL * 10 * D;
    R.el.rotation.x = -35 * D + tapR * 10 * D;
    this.head.rotation.y = lookX * 30 * D;
    this.head.rotation.x = -lookY * 12 * D;
    this.neck.rotation.y = lookX * 6 * D;
  }
}
