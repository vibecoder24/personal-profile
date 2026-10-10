// The house: a three-floor cutaway seen from the front, like a dollhouse with
// the front wall off. Two rooms per floor, the floors staggered a little so
// the stack reads as a building rather than a grid. Every room is built in
// its own local space (x in [-3, 3], back wall at z = -1.25, open front at
// z = 2.6) and placed at its slot. This module owns the shell (slabs, walls,
// doors, roof, pillars), builds every room up front (they are all on screen
// at once in the wide view), and reports where each figure sits.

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
export const H = WALL_H + SLAB; // one storey
export const WALL_T = 0.16;
export const DOOR = { z: 0.55, w: 0.95, h: 2.1 };

// Where each room sits: floor (0 = ground), side (-1 left, 1 right). Floors are
// shifted a little in x and z so the stack staggers.
export const SLOTS = {
  gallery: { floor: 0, side: -1 },
  about:   { floor: 0, side: 1 },
  zermit:  { floor: 1, side: -1 },
  travel:  { floor: 1, side: 1 },
  desk:    { floor: 2, side: -1 },
  foyr:    { floor: 2, side: 1 },
};
const FLOOR_SHIFT = [{ x: 0.0, z: 0.5 }, { x: -0.9, z: 0.0 }, { x: 0.7, z: -0.4 }];
export const FLOORS = 3;

// One mood per room: the shell tints and the accent. The page colours are fixed now
// (one gradient backdrop for the whole site).
export const moods = {
  desk:    { floor: 0xe8dbc4, wall: 0xf1e7d5, accent: 0xf29a4a },
  gallery: { floor: 0x9a8574, wall: 0xb9a594, accent: 0xf2b45a },
  foyr:    { floor: 0xe6dac6, wall: 0xd6e2dc, accent: 0x3f7ee8 },
  zermit:  { floor: 0xd6ccbd, wall: 0xe2dbce, accent: 0xf5c400 },
  travel:  { floor: 0xe9dabb, wall: 0xf5ecd9, accent: 0x3aa7c9 },
  about:   { floor: 0xb08a6a, wall: 0xd9c3a8, accent: 0xf2a54a },
};

// Window openings in the back wall, by room id (room-local x, y of the centre, width, height).
export const OPENINGS = {
  foyr: { x: -1.2, y: 1.75, w: 1.56, h: 1.16 },
};

const registry = {
  desk: () => Promise.resolve(study),
  gallery: () => import('./greybox.js'),
  foyr: () => import('./foyr.js'),
  zermit: () => import('./greybox.js'),
  travel: () => import('./travel.js'),
  about: () => import('./greybox.js'),
};

/** World position of a room's local origin. */
export function slotOrigin(id) {
  const s = SLOTS[id];
  const f = FLOOR_SHIFT[s.floor];
  return new THREE.Vector3(f.x + s.side * (W / 2 + WALL_T / 2), s.floor * H, f.z);
}

export class House {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.rooms = rooms.map((r, i) => ({ id: r.id, i, mood: moods[r.id], slot: SLOTS[r.id], origin: slotOrigin(r.id), state: 'empty', inst: null, shell: null }));
    this.loaded = 0;
  }

  get count() { return this.rooms.length; }
  get ready() { return this.loaded === this.count; }

  /** Build every room. Resolves when all are in. */
  async buildAll(onProgress) {
    for (const r of this.rooms) r.shell = this.buildShell(r);
    this.buildFrame();
    await Promise.all(this.rooms.map(async (r) => {
      const mod = await registry[r.id]();
      const inst = mod.build({ index: r.i, accent: r.mood.accent });
      inst.group.position.copy(r.origin);
      this.group.add(inst.group);
      r.inst = inst; r.state = 'ready';
      this.loaded++;
      onProgress?.(this.loaded / this.count);
    }));
  }

  update(t, pointer) {
    for (const r of this.rooms) r.inst?.update?.(t, pointer, 0);
  }

  // ------------------------------------------------------------ the shell
  /** One room's shell: floor, back wall (with any window), the side wall on its outer side, a door. */
  buildShell(r) {
    const g = new THREE.Group();
    g.position.copy(r.origin);
    this.group.add(g);
    const depth = FRONT_Z - BACK_Z;
    const wallMat = clay(r.mood.wall, 0.95); wallMat.map = plaster();
    const floorMat = clay(r.mood.floor, 0.9); floorMat.map = planks();

    const floor = rb(W, 0.04, depth, floorMat, 0.01);
    floor.position.set(0, -0.02, (BACK_Z + FRONT_Z) / 2);
    floor.castShadow = false;
    g.add(floor);
    const skirtMat = clay(0xffffff, 0.8);
    const skirtBack = rb(W, 0.11, 0.03, skirtMat, 0.008); skirtBack.position.set(0, 0.055, BACK_Z + 0.015); skirtBack.castShadow = false; g.add(skirtBack);

    // the back wall, built around any window opening
    const op = OPENINGS[r.id];
    const backPiece = (x0, x1, y0, y1) => {
      if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
      const m = rb(x1 - x0, y1 - y0, WALL_T, wallMat, 0.02);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, BACK_Z - WALL_T / 2);
      m.castShadow = false;
      g.add(m);
    };
    if (!op) backPiece(-W / 2, W / 2, 0, WALL_H);
    else {
      const x0 = op.x - op.w / 2, x1 = op.x + op.w / 2, y0 = op.y - op.h / 2, y1 = op.y + op.h / 2;
      backPiece(-W / 2, x0, 0, WALL_H); backPiece(x1, W / 2, 0, WALL_H);
      backPiece(x0, x1, 0, y0); backPiece(x0, x1, y1, WALL_H);
    }

    // the outer side wall (the shared wall in the middle is built once by buildFrame) with the door
    const s = r.slot.side;
    const side = rb(WALL_T, WALL_H, depth + WALL_T, wallMat, 0.02);
    side.position.set(s * (W / 2 + WALL_T / 2), WALL_H / 2, (BACK_Z - WALL_T + FRONT_Z) / 2);
    side.castShadow = side.receiveShadow = false;
    side.userData.side = s;
    g.add(side);
    const sk = rb(0.03, 0.11, depth, skirtMat, 0.008); sk.position.set(s * (W / 2 - 0.015), 0.055, (BACK_Z + FRONT_Z) / 2); sk.castShadow = sk.receiveShadow = false; g.add(sk);
    const frame = rb(0.08, DOOR.h + 0.1, DOOR.w + 0.12, clay(0xffffff, 0.9), 0.02);
    frame.position.set(s * (W / 2 - 0.02), (DOOR.h + 0.1) / 2, DOOR.z); frame.castShadow = frame.receiveShadow = false; g.add(frame);
    const leaf = rb(0.05, DOOR.h, DOOR.w, clay(new THREE.Color(r.mood.wall).lerp(new THREE.Color(r.mood.accent), 0.35).getHex(), 0.85), 0.02);
    leaf.position.set(s * (W / 2 - 0.06), DOOR.h / 2, DOOR.z); leaf.castShadow = leaf.receiveShadow = false; g.add(leaf);
    const knob = sphere(0.035, clay(0xf2d38a, 0.5), 12); knob.position.set(s * (W / 2 - 0.11), 1.0, DOOR.z + DOOR.w / 2 - 0.12); g.add(knob);
    return g;
  }

  /** The parts shared by a floor or the whole house: slabs, the middle wall, the roof, the pillars, the ground. */
  buildFrame() {
    const g = new THREE.Group();
    this.group.add(g);
    const slabMat = clay(0xf3ebdf, 0.95), midMat = clay(0xece3d4, 0.95); midMat.map = plaster();
    const depth = FRONT_Z - BACK_Z;
    for (let f = 0; f < FLOORS; f++) {
      const sh = FLOOR_SHIFT[f];
      const span = 2 * W + 3 * WALL_T;
      // the slab this floor stands on, overhanging a touch at the front
      const slab = rb(span + 0.3, SLAB, depth + WALL_T + 0.3, slabMat, 0.06);
      slab.position.set(sh.x, f * H - SLAB / 2 - 0.02, sh.z + (BACK_Z - WALL_T + FRONT_Z) / 2 + 0.1);
      slab.castShadow = false; slab.receiveShadow = false;
      g.add(slab);
      // the wall between the two rooms
      const mid = rb(WALL_T, WALL_H, depth + WALL_T, midMat, 0.02);
      mid.position.set(sh.x, f * H + WALL_H / 2, sh.z + (BACK_Z - WALL_T + FRONT_Z) / 2);
      mid.castShadow = mid.receiveShadow = false;
      g.add(mid);
      // pillars under an overhang, where the floor below is shifted the other way
      if (f > 0) {
        const below = FLOOR_SHIFT[f - 1];
        for (const s of [-1, 1]) {
          const x = sh.x + s * (W + WALL_T);
          const supported = Math.abs(x - below.x) < W + WALL_T;
          if (supported) continue;
          const p = rb(0.22, H - SLAB, 0.22, slabMat, 0.04);
          p.position.set(x, (f - 1) * H + (H - SLAB) / 2, sh.z + FRONT_Z - 0.2);
          p.castShadow = false; p.receiveShadow = false;
          g.add(p);
        }
      }
    }
    // the roof: a thick rounded slab with a generous overhang
    const top = FLOOR_SHIFT[FLOORS - 1];
    const roof = rb(2 * W + 3 * WALL_T + 1.2, 0.5, depth + WALL_T + 1.0, slabMat, 0.2);
    roof.position.set(top.x, FLOORS * H - SLAB + 0.25, top.z + (BACK_Z - WALL_T + FRONT_Z) / 2 + 0.1);
    roof.castShadow = false; roof.receiveShadow = false;
    roof.userData.roof = true;
    g.add(roof);
    // the ground: a soft plinth the house stands on
    const ground = rb(2 * W + 8, 0.4, depth + 6, clay(0xe9d9d2, 1), 0.2);
    ground.position.set(0, -SLAB - 0.2, 0.6);
    ground.castShadow = false;
    g.add(ground);
    this.frame = g;
  }

  /** Hide what sits over room i (the floor above, or the roof) so a camera above the ceiling can look in. */
  hideAbove(i, hidden) {
    const r = this.rooms[i];
    const above = this.rooms.find((o) => o.slot.floor === r.slot.floor + 1 && o.slot.side === r.slot.side);
    if (above) { above.shell.visible = !hidden; if (above.inst) above.inst.group.visible = !hidden; }
    this.frame.traverse((o) => { if (o.userData.roof && r.slot.floor === FLOORS - 1) o.visible = !hidden; });
  }

  /** Hide a side wall of room i (its outer wall) so an orbiting camera can look in past it. */
  openSide(i, side) {
    this.rooms[i]?.shell?.traverse((o) => { if (o.userData.side) o.visible = o.userData.side !== side; });
  }

  // ------------------------------------------------------------ the figures
  /** Where the figure rests in room i, in world space. */
  spot(i) {
    const r = this.rooms[i];
    const s = r?.inst?.spot ?? { x: 0.0, z: 0.5, ry: 0.35, mode: 'stand' };
    return { x: r.origin.x + s.x, y: r.origin.y + (s.y ?? 0), z: r.origin.z + s.z, ry: s.ry, mode: s.mode, type: s.type, lounge: s.lounge ?? 0 };
  }
  figure(i) {
    const s = this.spot(i);
    return { x: s.x, y: s.y, z: s.z, ry: s.ry, stand: s.mode === 'sit' ? 0 : 1, walk: 0, stride: 0, type: s.type ?? (s.mode === 'sit' ? 1 : 0), lounge: s.lounge, room: i, leave: 0 };
  }

  /** The centre of room i's front opening, in world space: where hotspots and cameras aim. */
  centre(i, out = new THREE.Vector3()) {
    const r = this.rooms[i];
    return out.set(r.origin.x, r.origin.y + 1.3, r.origin.z + 0.6);
  }
  /** Where a room's hotspot sits: up near the ceiling, clear of the figure and the furniture. */
  hotspot(i, out = new THREE.Vector3()) {
    const r = this.rooms[i];
    return out.set(r.origin.x + 0.4, r.origin.y + 2.55, r.origin.z + 1.2);
  }
}

// ------------------------------------------------------------ surface maps
let _plaster = null, _planks = null;
function plaster() {
  if (_plaster) return _plaster;
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, S, S);
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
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
  const rows = 8, pw = S / rows;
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
  x.strokeStyle = 'rgba(120,90,60,0.26)'; x.lineWidth = 4;
  for (let r = 0; r <= rows; r++) { x.beginPath(); x.moveTo(0, r * pw); x.lineTo(S, r * pw); x.stroke(); }
  _planks = new THREE.CanvasTexture(c);
  _planks.wrapS = _planks.wrapT = THREE.RepeatWrapping;
  _planks.repeat.set(2, 2.4);
  _planks.colorSpace = THREE.SRGBColorSpace;
  _planks.anisotropy = 8;
  return _planks;
}
