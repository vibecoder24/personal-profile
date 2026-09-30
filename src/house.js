// The house: seven rooms in a row along +x, seen like a dollhouse with the
// front wall removed. This module owns the shell (floors, back walls, the
// shared side walls with their doorways), loads and disposes room contents
// as the camera moves, blends the mood per room, and plots the figure's
// walk from one room's spot through the doorway to the next.

import * as THREE from 'three';
import * as study from './room.js';
import { clay, rb } from './room.js';
import { rooms } from './content.js';
import { clamp, lerp } from './util.js';

export const W = 6;            // room width along x; room i is centred at x = i * W
export const BACK_Z = -1.25;   // face of the back wall
export const FRONT_Z = 2.6;    // front edge of the floor, where the missing wall would be
export const WALL_H = 3.0;
export const WALL_T = 0.14;
export const DOOR = { z: 0.55, w: 1.0, h: 2.1 };  // the doorway in every shared wall, mid-depth

// One mood per room: page colours, the three lights, the shell tints, the accent.
export const moods = {
  desk:    { bg: 0xf6efe2, ink: 0x1c2340, sky: 0xfff7ea, ground: 0xd9c6a6, key: 0xfff2df, keyI: 2.0, fillI: 0.5, env: 0.45, floor: 0xe8dbc4, wall: 0xf1e7d5, accent: 0xf29a4a },
  gallery: { bg: 0x362d28, ink: 0xf6efe2, sky: 0x9a8371, ground: 0x3a2f28, key: 0xffd6a0, keyI: 1.5, fillI: 0.2,  env: 0.2,  floor: 0x67574a, wall: 0x7b695b, accent: 0xf2b45a },
  foyr:    { bg: 0xf4f7fb, ink: 0x1c2340, sky: 0xffffff, ground: 0xdfe6f0, key: 0xffffff, keyI: 2.3, fillI: 0.7, env: 0.6,  floor: 0xe3e8ef, wall: 0xf5f7fa, accent: 0x3f7ee8 },
  zermit:  { bg: 0xebe5da, ink: 0x1c2340, sky: 0xfff3e0, ground: 0xcbbfae, key: 0xfff0d8, keyI: 1.9, fillI: 0.4, env: 0.4,  floor: 0xd6ccbd, wall: 0xe2dbce, accent: 0xf5c400 },
  travel:  { bg: 0xf7efe0, ink: 0x1c2340, sky: 0xfff8ec, ground: 0xe6d3b0, key: 0xfff4e2, keyI: 2.1, fillI: 0.5, env: 0.5,  floor: 0xe9dabb, wall: 0xf5ecd9, accent: 0x3aa7c9 },
  about:   { bg: 0x3e322a, ink: 0xf6efe2, sky: 0xa08a74, ground: 0x3a2f28, key: 0xffd08a, keyI: 1.6, fillI: 0.15, env: 0.2,  floor: 0x6a5849, wall: 0x7e6a58, accent: 0xf2a54a },
  contact: { bg: 0xf6efe2, ink: 0x1c2340, sky: 0xfff7ea, ground: 0xd9c6a6, key: 0xfff2df, keyI: 2.0, fillI: 0.5, env: 0.45, floor: 0xe8dbc4, wall: 0xf1e7d5, accent: 0xf29a4a },
};

// What to load for each room. Each module exports build({ index, accent })
// returning { group, spot, update?, leave?, dispose? }. Everything but the
// study is a grey box until its step in the build order. The study is in the
// first chunk on purpose: it is the first paint.
const registry = {
  desk: () => Promise.resolve(study),
  gallery: () => import('./greybox.js'),
  foyr: () => import('./foyr.js'),
  zermit: () => import('./greybox.js'),
  travel: () => import('./greybox.js'),
  about: () => import('./greybox.js'),
  contact: () => import('./greybox.js'),
};

const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const lerpAngle = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

// How a fold of scroll is spent: the figure sets off first and is through the
// doorway before the camera is halfway across.
const FIGURE_SPAN = 0.97;                 // the walk takes nearly the whole fold
const CAMERA_START = 0.05, CAMERA_SPAN = 0.95;
const RISE_SIT = 0.15;                    // share of the walk spent swivelling and standing up
const RISE_STAND = 0.05;

export class House {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.rooms = rooms.map((r, i) => ({ id: r.id, i, mood: moods[r.id], state: 'empty', token: 0, inst: null, shell: null }));
    this.walls = new Map();
    this.range = [-1, -1];
    this.paths = new Map();
    this.blend = { bg: new THREE.Color(), ink: new THREE.Color(), sky: new THREE.Color(), ground: new THREE.Color(), key: new THREE.Color(), keyI: 1, fillI: 1, env: 1 };
    this._a = new THREE.Color(); this._b = new THREE.Color();
  }

  get count() { return this.rooms.length; }
  ready(i) { return this.rooms[i]?.state === 'ready'; }

  // ------------------------------------------------------------ residency
  /** Keep room i and its two neighbours built; dispose everything else. */
  ensure(i) {
    const lo = Math.max(0, i - 1), hi = Math.min(this.count - 1, i + 1);
    if (lo === this.range[0] && hi === this.range[1]) return;
    this.range = [lo, hi];
    for (const r of this.rooms) (r.i >= lo && r.i <= hi) ? this.load(r) : this.unload(r);
    // wall k stands between room k-1 and room k; the rooms in range need lo..hi+1
    for (let k = 0; k <= this.count; k++) {
      const wanted = k >= lo && k <= hi + 1;
      if (wanted && !this.walls.has(k)) this.walls.set(k, this.buildWall(k));
      else if (!wanted && this.walls.has(k)) { this.drop(this.walls.get(k)); this.walls.delete(k); }
    }
  }

  async load(r) {
    if (r.state !== 'empty') return;
    r.state = 'loading';
    const token = ++r.token;
    r.shell = this.buildShell(r);
    const mod = await registry[r.id]();
    if (r.token !== token) return;                       // unloaded while the module was in flight
    const inst = mod.build({ index: r.i, accent: r.mood.accent });
    inst.group.position.x = r.i * W;
    this.group.add(inst.group);
    r.inst = inst;
    r.state = 'ready';
    this.paths.clear();
  }

  unload(r) {
    if (r.state === 'empty') return;
    r.token++;
    if (r.inst) { r.inst.dispose?.(); this.drop(r.inst.group); r.inst = null; }
    if (r.shell) { this.drop(r.shell); r.shell = null; }
    r.state = 'empty';
    this.paths.clear();
  }

  drop(g) {
    this.group.remove(g);
    g.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }
    });
  }

  /** Rooms get the frame index relative to them: 0 on screen, otherwise off. */
  update(t, pointer, view = 0) {
    for (const r of this.rooms) r.inst?.update?.(t, pointer, view - r.i);
  }

  // ------------------------------------------------------------ the shell
  buildShell(r) {
    const g = new THREE.Group();
    g.position.x = r.i * W;
    this.group.add(g);
    const depth = FRONT_Z - BACK_Z;
    const floor = rb(W, 0.16, depth, clay(r.mood.floor, 0.95), 0.02);
    floor.position.set(0, -0.08, (BACK_Z + FRONT_Z) / 2);
    floor.castShadow = false;
    g.add(floor);
    const back = rb(W, WALL_H, WALL_T, clay(r.mood.wall, 0.95), 0.02);
    back.position.set(0, WALL_H / 2, BACK_Z - WALL_T / 2);
    back.castShadow = false;
    g.add(back);
    return g;
  }

  buildWall(k) {
    const g = new THREE.Group();
    g.position.x = (k - 0.5) * W;
    this.group.add(g);
    // a shared wall takes the tint halfway between its two rooms
    const A = this.rooms[Math.max(0, k - 1)].mood.wall, B = this.rooms[Math.min(k, this.count - 1)].mood.wall;
    const mat = clay(new THREE.Color().lerpColors(this._a.set(A), this._b.set(B), 0.5), 0.95);
    const z0 = BACK_Z - WALL_T, z1 = FRONT_Z;
    const piece = (za, zb, y0, y1) => {
      const m = rb(WALL_T, y1 - y0, zb - za, mat, 0.02);
      m.position.set(0, (y0 + y1) / 2, (za + zb) / 2);
      // side walls stay out of the shadow map entirely: under VSM a receiver is
      // drawn into the map as well, and a 3 m wall would shade half its room
      m.castShadow = m.receiveShadow = false;
      g.add(m);
    };
    if (k === 0 || k === this.count) piece(z0, z1, 0, WALL_H);          // the ends of the house are solid
    else {
      const d0 = DOOR.z - DOOR.w / 2, d1 = DOOR.z + DOOR.w / 2;
      piece(z0, d0, 0, WALL_H);
      piece(d1, z1, 0, WALL_H);
      piece(d0, d1, DOOR.h, WALL_H);
    }
    return g;
  }

  // ------------------------------------------------------------ the walk
  /** Where the figure rests in room i, in world space. */
  spot(i) {
    // a room's spot may be a getter that moves (the studio's designer rides the sofa)
    const s = this.rooms[i]?.inst?.spot ?? { x: 0.0, z: 0.5, ry: 0.35, mode: 'stand' };
    return { x: s.x + i * W, y: s.y ?? 0, z: s.z, ry: s.ry, mode: s.mode, type: s.type, lounge: s.lounge ?? 0 };
  }

  /** The curve from room i's spot, through the doorway, to room i+1's spot. */
  path(i) {
    if (this.paths.has(i)) return this.paths.get(i);
    const a = this.spot(i), b = this.spot(i + 1);
    const doorX = (i + 0.5) * W;
    // a seated figure swivels to face +x and stands up one step forward first
    const start = a.mode === 'sit' ? { x: a.x + 0.75, z: a.z } : a;
    const pts = [start, { x: doorX - 1.0, z: DOOR.z }, { x: doorX, z: DOOR.z }, { x: doorX + 1.0, z: DOOR.z }, b]
      .map((p) => new THREE.Vector3(p.x, 0, p.z));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const P = { curve, len: curve.getLength(), a, b, start };
    this.paths.set(i, P);
    return P;
  }

  /** Camera progress (float room index) for scroll progress f. */
  cameraProgress(f) {
    const i = clamp(Math.floor(f), 0, this.count - 1);
    return i + smooth((f - i - CAMERA_START) / CAMERA_SPAN);
  }

  /** Figure placement for the frame on screen: parked at that room's spot. */
  figure(i) {
    const s = this.spot(clamp(Math.round(i), 0, this.count - 1));
    return { x: s.x, y: s.y, z: s.z, ry: s.ry, stand: s.mode === 'sit' ? 0 : 1, walk: 0, stride: 0, type: s.type ?? (s.mode === 'sit' ? 1 : 0), lounge: s.lounge, room: Math.round(i), leave: 0 };
  }

  /** The walk, kept for reference; frames now cut instead of walking. */
  figureWalking(f) {
    const i = clamp(Math.floor(f), 0, this.count - 1);
    const frac = clamp(f - i, 0, 1);
    const parked = (s, room) => ({ x: s.x, z: s.z, ry: s.ry, stand: s.mode === 'sit' ? 0 : 1, walk: 0, stride: 0, type: s.mode === 'sit' ? 1 : 0, room, leave: 0 });
    if (i >= this.count - 1 || frac < 1e-4) return parked(this.spot(i), i);
    const w = smooth(frac / FIGURE_SPAN);
    if (w >= 1) return parked(this.spot(i + 1), i + 1);

    const P = this.path(i);
    const rise = P.a.mode === 'sit' ? RISE_SIT : RISE_STAND;
    const out = { room: i, type: 0 };
    if (w < rise) {
      const q = w / rise;
      if (P.a.mode === 'sit') {
        // first half: the chair swivels to the door; second half: up and one step out
        const k = smooth(q / 0.5), s = smooth((q - 0.5) / 0.5);
        out.leave = k;
        out.stand = s;
        out.ry = lerpAngle(P.a.ry, Math.PI / 2, k);
        out.x = lerp(P.a.x, P.start.x, s);
        out.z = lerp(P.a.z, P.start.z, s);
        out.type = 1 - k;
      } else {
        out.leave = 0; out.stand = 1;
        out.x = P.a.x; out.z = P.a.z;
        out.ry = lerpAngle(P.a.ry, headingAt(P.curve, 0), smooth(q));
      }
      out.walk = 0; out.stride = 0;
      return out;
    }
    const u = clamp((w - rise) / (1 - rise), 0, 1);
    const p = P.curve.getPointAt(u);
    let ry = headingAt(P.curve, u);
    if (u > 0.88) ry = lerpAngle(ry, P.b.ry, smooth((u - 0.88) / 0.12));
    out.x = p.x; out.z = p.z; out.ry = ry;
    out.stand = 1;
    out.leave = 1;
    out.walk = smooth(Math.min(u / 0.08, (1 - u) / 0.12));
    out.stride = (u * P.len / 1.05) * Math.PI * 2;      // one full cycle per ~1.05 m
    return out;
  }

  /** Rooms the figure has left keep their furniture in the "left" state. */
  applyLeave(fig) {
    for (const r of this.rooms) {
      if (!r.inst?.leave) continue;
      r.inst.leave(r.i < fig.room ? 1 : r.i > fig.room ? 0 : fig.leave);
    }
  }

  // ------------------------------------------------------------ mood
  /** Mood blended between the two rooms the camera is between. */
  moodAt(fCam) {
    const i = clamp(Math.floor(fCam), 0, this.count - 1);
    const t = clamp(fCam - i, 0, 1);
    const A = this.rooms[i].mood, B = this.rooms[Math.min(i + 1, this.count - 1)].mood;
    const o = this.blend;
    for (const k of ['bg', 'ink', 'sky', 'ground', 'key']) o[k].lerpColors(this._a.set(A[k]), this._b.set(B[k]), t);
    for (const k of ['keyI', 'fillI', 'env']) o[k] = lerp(A[k], B[k], t);
    return o;
  }
}

function headingAt(curve, u) {
  const tan = curve.getTangentAt(u);
  return Math.atan2(tan.x, tan.z);      // the figure's local +z is its front
}
