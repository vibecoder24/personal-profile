// The house: seven rooms stacked as floors, seen in section like a dollhouse
// with the front wall off. Room i sits at y = -i * H. This module owns the
// shell (floor slabs, back and side walls, a door, the roof), loads and
// disposes room contents as the camera moves, blends the mood between the
// two floors the camera is between, and places the figure.

import * as THREE from 'three';
import * as study from './room.js';
import { clay, rb, sphere } from './room.js';
import { rooms } from './content.js';
import { clamp, lerp } from './util.js';

export const W = 6;            // room width along x, centred on 0
export const BACK_Z = -1.25;   // face of the back wall
export const FRONT_Z = 2.6;    // front edge of the floor, where the missing wall would be
export const WALL_H = 3.4;     // floor to ceiling
export const SLAB = 0.3;       // floor slab thickness
export const H = WALL_H + SLAB; // one storey: room i is at y = -i * H
export const WALL_T = 0.16;
export const DOOR = { z: 0.55, w: 0.95, h: 2.1 };  // a door in the left wall of every room

// One mood per room: page colours, the three lights, the shell tints, the accent.
export const moods = {
  desk:    { bg: 0xf6efe2, ink: 0x1c2340, sky: 0xfff7ea, ground: 0xd9c6a6, key: 0xfff2df, keyI: 2.0, fillI: 0.5, env: 0.45, floor: 0xe8dbc4, wall: 0xf1e7d5, accent: 0xf29a4a },
  gallery: { bg: 0x362d28, ink: 0xf6efe2, sky: 0x9a8371, ground: 0x3a2f28, key: 0xffd6a0, keyI: 1.5, fillI: 0.2,  env: 0.2,  floor: 0x67574a, wall: 0x7b695b, accent: 0xf2b45a },
  foyr:    { bg: 0xeef3f1, ink: 0x1c2340, sky: 0xffffff, ground: 0xdfe6f0, key: 0xffffff, keyI: 2.3, fillI: 0.7, env: 0.6,  floor: 0xe6dac6, wall: 0xd6e2dc, accent: 0x3f7ee8 },
  zermit:  { bg: 0xebe5da, ink: 0x1c2340, sky: 0xfff3e0, ground: 0xcbbfae, key: 0xfff0d8, keyI: 1.9, fillI: 0.4, env: 0.4,  floor: 0xd6ccbd, wall: 0xe2dbce, accent: 0xf5c400 },
  travel:  { bg: 0xf7efe0, ink: 0x1c2340, sky: 0xfff8ec, ground: 0xe6d3b0, key: 0xfff4e2, keyI: 2.1, fillI: 0.5, env: 0.5,  floor: 0xe9dabb, wall: 0xf5ecd9, accent: 0x3aa7c9 },
  about:   { bg: 0x3e322a, ink: 0xf6efe2, sky: 0xa08a74, ground: 0x3a2f28, key: 0xffd08a, keyI: 1.6, fillI: 0.15, env: 0.2,  floor: 0x6a5849, wall: 0x7e6a58, accent: 0xf2a54a },
  contact: { bg: 0xf6efe2, ink: 0x1c2340, sky: 0xfff7ea, ground: 0xd9c6a6, key: 0xfff2df, keyI: 2.0, fillI: 0.5, env: 0.45, floor: 0xe8dbc4, wall: 0xf1e7d5, accent: 0xf29a4a },
};

// Window openings in the back wall, by room id (room-local x, y of the centre, width, height).
export const OPENINGS = {
  foyr: { x: -1.2, y: 1.75, w: 1.56, h: 1.16 },
};

// What to load for each room. Each module exports build({ index, accent })
// returning { group, spot, camera?, update?, play?, dispose? }. Everything but
// the study and the studio is a grey box until its step in the build order.
// The study is in the first chunk on purpose: it is the first paint.
const registry = {
  desk: () => Promise.resolve(study),
  gallery: () => import('./greybox.js'),
  foyr: () => import('./foyr.js'),
  zermit: () => import('./greybox.js'),
  travel: () => import('./greybox.js'),
  about: () => import('./greybox.js'),
  contact: () => import('./greybox.js'),
};

export class House {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.rooms = rooms.map((r, i) => ({ id: r.id, i, mood: moods[r.id], state: 'empty', token: 0, inst: null, shell: null }));
    this.range = [-1, -1];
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
  }

  async load(r) {
    if (r.state !== 'empty') return;
    r.state = 'loading';
    const token = ++r.token;
    r.shell = this.buildShell(r);
    const mod = await registry[r.id]();
    if (r.token !== token) return;                       // unloaded while the module was in flight
    const inst = mod.build({ index: r.i, accent: r.mood.accent });
    inst.group.position.y = -r.i * H;
    this.group.add(inst.group);
    r.inst = inst;
    r.state = 'ready';
  }

  unload(r) {
    if (r.state === 'empty') return;
    r.token++;
    if (r.inst) { r.inst.dispose?.(); this.drop(r.inst.group); r.inst = null; }
    if (r.shell) { this.drop(r.shell); r.shell = null; }
    r.state = 'empty';
  }

  drop(g) {
    this.group.remove(g);
    g.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }
    });
  }

  /** Rooms get the scroll position relative to them: 0 when on screen, ±1 a floor away. */
  update(t, pointer, f = 0) {
    for (const r of this.rooms) r.inst?.update?.(t, pointer, f - r.i);
  }

  // ------------------------------------------------------------ the shell
  /** One floor of the house: the slab it stands on, back and side walls, a door on the left; the top floor gets the roof. */
  buildShell(r) {
    const g = new THREE.Group();
    g.position.y = -r.i * H;
    this.group.add(g);
    const depth = FRONT_Z - BACK_Z, span = W + 2 * WALL_T;
    // walls are plaster (a faint grain), floors are planks; both are near-white maps tinted by the mood
    const wallMat = clay(r.mood.wall, 0.95); wallMat.map = plaster();
    const slabMat = clay(0xf1e7d5, 0.95);

    // the floor slab: the room's floor on top, the storey below's ceiling underneath, a cream edge to the front
    const floorMat = clay(r.mood.floor, 0.9); floorMat.map = planks();
    const floor = rb(W, 0.04, depth, floorMat, 0.01);
    floor.position.set(0, -0.02, (BACK_Z + FRONT_Z) / 2);
    floor.castShadow = false;
    g.add(floor);
    // skirting along the back and side walls
    const skirtMat = clay(0xffffff, 0.8);
    const skirtBack = rb(W, 0.11, 0.03, skirtMat, 0.008); skirtBack.position.set(0, 0.055, BACK_Z + 0.015); skirtBack.castShadow = false; g.add(skirtBack);
    for (const s of [-1, 1]) { const sk = rb(0.03, 0.11, depth, skirtMat, 0.008); sk.position.set(s * (W / 2 - 0.015), 0.055, (BACK_Z + FRONT_Z) / 2); sk.castShadow = sk.receiveShadow = false; g.add(sk); }
    const slab = rb(span, SLAB, depth + WALL_T, slabMat, 0.03);
    slab.position.set(0, -SLAB / 2 - 0.02, (BACK_Z - WALL_T + FRONT_Z) / 2);
    slab.castShadow = false; slab.receiveShadow = false;
    g.add(slab);

    // the back wall, built around any window opening the room declares so the outside can be seen through it
    const op = OPENINGS[r.id];
    const backPiece = (x0, x1, y0, y1) => {
      if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
      const m = rb(x1 - x0, y1 - y0, WALL_T, wallMat, 0.02);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, BACK_Z - WALL_T / 2);
      m.castShadow = false;
      g.add(m);
    };
    if (!op) backPiece(-span / 2, span / 2, 0, WALL_H);
    else {
      const x0 = op.x - op.w / 2, x1 = op.x + op.w / 2, y0 = op.y - op.h / 2, y1 = op.y + op.h / 2;
      backPiece(-span / 2, x0, 0, WALL_H);
      backPiece(x1, span / 2, 0, WALL_H);
      backPiece(x0, x1, 0, y0);
      backPiece(x0, x1, y1, WALL_H);
    }

    // side walls stay out of the shadow map entirely: under VSM a receiver is
    // drawn into the map as well, and a 3 m wall would shade half its room
    for (const s of [-1, 1]) {
      const side = rb(WALL_T, WALL_H, depth + WALL_T, wallMat, 0.02);
      side.position.set(s * (W / 2 + WALL_T / 2), WALL_H / 2, (BACK_Z - WALL_T + FRONT_Z) / 2);
      side.castShadow = side.receiveShadow = false;
      side.userData.side = s;
      g.add(side);
    }

    // a door in the left wall, so every floor says "house"
    const frame = rb(0.08, DOOR.h + 0.1, DOOR.w + 0.12, clay(0xffffff, 0.9), 0.02);
    frame.position.set(-W / 2 + 0.02, (DOOR.h + 0.1) / 2, DOOR.z);
    frame.castShadow = frame.receiveShadow = false;
    g.add(frame);
    const leaf = rb(0.05, DOOR.h, DOOR.w, clay(this._a.set(r.mood.wall).lerp(this._b.set(r.mood.accent), 0.35).getHex(), 0.85), 0.02);
    leaf.position.set(-W / 2 + 0.06, DOOR.h / 2, DOOR.z);
    leaf.castShadow = leaf.receiveShadow = false;
    g.add(leaf);
    const knob = sphere(0.035, clay(0xf2d38a, 0.5), 12);
    knob.position.set(-W / 2 + 0.11, 1.0, DOOR.z + DOOR.w / 2 - 0.12);
    g.add(knob);

    // the top floor carries the roof: a slab with a small overhang
    if (r.i === 0) {
      const roof = rb(span + 0.5, SLAB, depth + WALL_T + 0.4, slabMat, 0.04);
      roof.position.set(0, WALL_H + SLAB / 2, (BACK_Z - WALL_T + FRONT_Z) / 2);
      roof.castShadow = roof.receiveShadow = false;
      roof.userData.roof = true;
      g.add(roof);
    }
    return g;
  }

  /** Hide one side wall of room i (side = -1 left, 1 right, 0 none) so an orbiting camera can look in past it. */
  openSide(i, side) {
    this.rooms[i]?.shell?.traverse((o) => { if (o.userData.side) o.visible = o.userData.side !== side; });
  }

  /** Hide what sits over room i (the floor above, or the roof) so a camera above the ceiling can look in. */
  hideAbove(i, hidden) {
    const above = this.rooms[i - 1];
    if (above) { if (above.shell) above.shell.visible = !hidden; if (above.inst) above.inst.group.visible = !hidden; }
    else this.rooms[i]?.shell?.traverse((o) => { if (o.userData.roof) o.visible = !hidden; });
  }

  // ------------------------------------------------------------ the figure
  /** Where the figure rests in room i, in world space. */
  spot(i) {
    // a room's spot may be a getter that moves (the studio's designer rides the sofa)
    const s = this.rooms[i]?.inst?.spot ?? { x: 0.0, z: 0.5, ry: 0.35, mode: 'stand' };
    return { x: s.x, y: (s.y ?? 0) - i * H, z: s.z, ry: s.ry, mode: s.mode, type: s.type, lounge: s.lounge ?? 0 };
  }

  /** Figure placement: parked at room i's spot. */
  figure(i) {
    const s = this.spot(clamp(Math.round(i), 0, this.count - 1));
    return { x: s.x, y: s.y, z: s.z, ry: s.ry, stand: s.mode === 'sit' ? 0 : 1, walk: 0, stride: 0, type: s.type ?? (s.mode === 'sit' ? 1 : 0), lounge: s.lounge, room: Math.round(i), leave: 0 };
  }

  // ------------------------------------------------------------ mood
  /** Mood blended between the two floors the camera is between. */
  moodAt(f) {
    const i = clamp(Math.floor(f), 0, this.count - 1);
    const t = clamp(f - i, 0, 1);
    const A = this.rooms[i].mood, B = this.rooms[Math.min(i + 1, this.count - 1)].mood;
    const o = this.blend;
    for (const k of ['bg', 'ink', 'sky', 'ground', 'key']) o[k].lerpColors(this._a.set(A[k]), this._b.set(B[k]), t);
    for (const k of ['keyI', 'fillI', 'env']) o[k] = lerp(A[k], B[k], t);
    return o;
  }
}

// ------------------------------------------------------------ surface maps
// Near-white canvas maps with a little variation, shared by every floor; the
// material colour (from the mood) does the tinting.
let _plaster = null, _planks = null;
function plaster() {
  if (_plaster) return _plaster;
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, S, S);
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  // soft blotches, then a fine grain
  for (let i = 0; i < 60; i++) {
    const r = 40 + rnd() * 120, gx = rnd() * S, gy = rnd() * S;
    const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r);
    const a = 0.008 + rnd() * 0.012;
    gr.addColorStop(0, `rgba(${rnd() > 0.5 ? '90,70,50' : '255,240,220'},${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(gx - r, gy - r, r * 2, r * 2);
  }
  const img = x.getImageData(0, 0, S, S), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 6; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  x.putImageData(img, 0, 0);
  _plaster = new THREE.CanvasTexture(c);
  _plaster.wrapS = _plaster.wrapT = THREE.RepeatWrapping;
  _plaster.repeat.set(3, 2);
  _plaster.colorSpace = THREE.SRGBColorSpace;
  return _plaster;
}
function planks() {
  if (_planks) return _planks;
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, S, S);
  let seed = 3;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const rows = 8, pw = S / rows;      // planks run along x; each row is one plank width
  for (let r = 0; r < rows; r++) {
    let px = -rnd() * 300;
    while (px < S) {
      const len = 250 + rnd() * 300;
      const tone = 235 + Math.floor(rnd() * 20);
      x.fillStyle = `rgb(${tone},${tone - 2},${tone - 5})`;
      x.beginPath(); x.roundRect(px + 2, r * pw + 2, len - 4, pw - 4, 6); x.fill();
      px += len;
    }
  }
  // the seams between planks, soft
  x.strokeStyle = 'rgba(120,90,60,0.26)'; x.lineWidth = 4;
  for (let r = 0; r <= rows; r++) { x.beginPath(); x.moveTo(0, r * pw); x.lineTo(S, r * pw); x.stroke(); }
  _planks = new THREE.CanvasTexture(c);
  _planks.wrapS = _planks.wrapT = THREE.RepeatWrapping;
  _planks.repeat.set(2, 2.4);
  _planks.colorSpace = THREE.SRGBColorSpace;
  _planks.anisotropy = 8;
  return _planks;
}
