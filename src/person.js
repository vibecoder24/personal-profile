// A soft, rounded figure: big head, capsule limbs, matte clay materials.
// Primitives only. Three poses blended by two amounts: `stand` takes it from
// the seated typing pose to standing, `walk` swings the limbs on a stride.

import * as THREE from 'three';
import { C, clay, capsule, sphere, rb } from './room.js';

import { lerp, clamp } from './util.js';

const D = Math.PI / 180;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const HIPS_SIT = 0.53;      // hips on the chair seat
export const HIPS_STAND = 0.615;   // hips with the soles on the floor

export class Person {
  constructor() {
    this.group = new THREE.Group();
    const skin = clay(C.skin, 0.8), hoodie = clay(C.hoodie, 0.85), pants = clay(C.pants, 0.85), hair = clay(C.hair, 0.9);

    // hips sit on the chair seat
    this.hips = new THREE.Group();
    this.hips.position.y = HIPS_SIT;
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
    // with a little lift at the front. The cap covers the top ~48% of a
    // sphere; tilted -0.32 so the front edge lands on the hairline and the
    // back edge on the nape.
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.274, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.48), hair);
    cap.scale.set(1, 1, 1.05);
    cap.position.set(0, 0.03, -0.03);
    cap.rotation.x = -0.32;
    cap.castShadow = true;
    this.head.add(cap);
    // (an earlier front tuft stuck out like a visor; the cap alone reads as short hair)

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
      this.arms.push({ sh, el, side });
      if (side > 0) {
        // a mug in the right hand, for lounging; shown only when the lounge pose is on
        const mug = new THREE.Group();
        mug.position.set(0.0, -0.25, 0.07);
        el.add(mug);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.095, 24), clay(0xfafafa, 0.6)); cup.castShadow = true; mug.add(cup);
        const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 20), clay(0x5a3b22, 0.9)); coffee.position.y = 0.046; mug.add(coffee);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 8, 18, Math.PI), clay(0xfafafa, 0.6)); handle.position.set(-0.04, 0, 0); handle.rotation.set(0, 0, Math.PI / 2); mug.add(handle);
        this.steam = [];
        for (let i = 0; i < 3; i++) {
          const puff = sphere(0.014, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 1 }), 8);
          puff.castShadow = puff.receiveShadow = false;
          mug.add(puff); this.steam.push(puff);
        }
        this.mug = mug;
        mug.visible = false;
      }
    }

    // legs: thigh, shin, shoe. Local -z is behind the figure, so a negative
    // hip rotation swings the thigh forward and a positive knee bends the shin back.
    this.legs = [];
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
      this.legs.push({ hip, knee, side });
    }
    this.pose();
  }

  /** Pop the figure in or out: 1 full size, 0 gone. Used while the camera moves between floors.
   *  A scale pop instead of a fade: translucent clay shows the face through the hair. */
  fade(a) {
    a = clamp(a, 0, 1);
    if (this._alpha === a) return;
    this._alpha = a;
    const s = a * a * (3 - 2 * a);
    this.group.scale.setScalar(Math.max(0.001, s));
    this.group.visible = a > 0.01;
  }

  /**
   * stand: 0 seated at the keyboard, 1 on both feet.
   * walk:  0 still, 1 full stride; stride is the cycle phase in radians
   *        (2π per two steps), so tie it to distance travelled.
   * type:  typing amount while seated; phase drives the finger taps.
   */
  pose({ stand = 0, walk = 0, stride = 0, rest = 0, type = 1, lounge = 0, phase = 0, lookX = 0, lookY = 0, breathe = 0 } = {}) {
    const s = stand;
    const arm = Math.max(stand, rest);      // rest: hands leave the keyboard while still seated
    // lounge: sunk into a sofa. Leaning back, left arm along the armrest, right hand holding a
    // mug at the chest, and every so often a sip: the mug rises to the mouth and the head dips.
    const cycle = phase % 9;
    const sip = lounge * (cycle < 1.0 ? smooth(cycle) : cycle < 2.2 ? 1 : cycle < 3.2 ? 1 - smooth(cycle - 2.2) : 0);
    const bob = -Math.cos(stride * 2) * 0.018 * walk;
    this.hips.position.y = lerp(HIPS_SIT, HIPS_STAND + bob, s);
    this.torso.rotation.x = lerp(lerp(8, -11, lounge) * D, 3 * D + walk * 4 * D, s) + Math.sin(breathe * 1.4) * 0.5 * D;
    if (this.mug) {
      this.mug.visible = lounge > 0.5;
      // steam drifts up from the mug and fades, three puffs on their own phases
      this.steam.forEach((p, i) => { const u = ((breathe * 0.45 + i / 3) % 1); p.position.set(Math.sin((u + i) * 6) * 0.012, 0.06 + u * 0.1, 0); p.scale.setScalar(0.6 + u * 1.2); p.material.opacity = 0.35 * (1 - u) * (1 - sip); });
    }

    // seated: two-link reach from the shoulder (0.26) and forearm (0.25) to the
    // keyboard ~0.40 forward and ~0.15 below the shoulder: shoulder 38°, elbow 64°
    const tapL = Math.max(0, Math.sin(phase * 10)) * type;
    const tapR = Math.max(0, Math.sin(phase * 10 + 2.2)) * type;
    for (const { sh, el, side } of this.arms) {
      const tap = side < 0 ? tapL : tapR;
      const swing = Math.sin(stride) * 22 * D * walk * -side;   // opposite to the leg on the same side
      // lounging: the right arm holds the mug up at the chest (higher while sipping); the left
      // arm lies out along the armrest, forearm flat
      // (a positive z rotation swings a hanging arm toward +x, so "outward" for the left arm is negative)
      const lx = side > 0 ? -50 - sip * 28 : -4, lz = side > 0 ? -12 : -42, le = side > 0 ? -92 - sip * 22 : -84;
      sh.rotation.x = lerp(lerp(-38 * D - tap * 3 * D, lx * D, lounge), swing, arm);
      sh.rotation.z = lerp(lerp(-side * 13 * D, lz * D, lounge), -side * 7 * D, arm);
      el.rotation.x = lerp(lerp(-64 * D + tap * 8 * D, le * D, lounge), -14 * D - walk * 12 * D, arm);
      // the mug stays upright whatever the arm does, and tips toward the mouth for the sip
      if (side > 0 && this.mug) this.mug.rotation.x = -(sh.rotation.x + el.rotation.x + this.torso.rotation.x) + sip * 40 * D;
    }
    for (const { hip, knee, side } of this.legs) {
      const ph = stride + (side < 0 ? 0 : Math.PI);
      const swing = -Math.sin(ph) * 28 * D * walk;                    // forward at ph = π/2
      const bend = Math.max(0, Math.cos(ph)) * 55 * D * walk;         // lifts the foot mid-swing
      // on a sofa (lounge) the thighs slope down and the shins hang straight, so the feet reach the floor
      // lounging: thighs slope down, shins hang loose, knees a little apart
      hip.rotation.x = lerp(lerp(-88, -62, lounge) * D, swing, s);
      hip.rotation.z = lerp(0, side * -10 * D, lounge * (1 - s));
      knee.rotation.x = lerp(lerp(90, 60, lounge) * D, bend, s);
    }
    this.head.rotation.y = lookX * 30 * D;
    this.head.rotation.x = -lookY * 12 * D + lerp(0, 9 * D, lounge) + sip * 10 * D;   // a lounging head tilts back a touch, dips for the sip
    this.neck.rotation.y = lookX * 6 * D;
  }
}
