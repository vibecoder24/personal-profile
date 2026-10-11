// The house: a three-floor cutaway seen from the front, like a dollhouse with
// the front wall off. Two rooms per floor, the floors staggered a little so
// the stack reads as a building rather than a grid. Every room is built in
// its own local space (x in [-3, 3], back wall at z = -1.25, open front at
// z = 2.6) and placed at its slot. This module owns the shell (slabs, walls,
// doors, roof, pillars), builds every room up front (they are all on screen
// at once in the wide view), and reports where each figure sits.

import * as THREE from 'three';
import * as study from './room.js';
import { clay, rb, sphere, cyl } from './room.js';
import { rooms } from './content.js';
import { clamp, lerp } from './util.js';

export const W = 6;            // room width along x, centred on 0
export const BACK_Z = -1.25;   // face of the back wall
export const FRONT_Z = 2.6;    // front edge of the floor, where the missing wall would be
export const WALL_H = 3.4;     // floor to ceiling
export const SLAB = 0.45;      // floor slab thickness: chunky, like a dollhouse
export const H = WALL_H + SLAB; // one storey
export const WALL_T = 0.28;
const CORNER_R = 0.9;          // the curved front corner some rooms get
export const DOOR = { z: 0.55, w: 0.95, h: 2.1 };

// Where each room sits: floor (0 = ground), side (-1 left, 1 right), and how far it pushes
// forward (dz, world). Rooms on one side stack with their own plates, so a room that pushes
// out gets a terrace on its roof (or a bullnose roof) and pillars under its front.
export const SLOTS = {
  gallery: { floor: 0, side: -1, dz: 0.2 },
  about:   { floor: 0, side: 1, dz: 1.5, curved: true, bull: true },
  zermit:  { floor: 1, side: -1, dz: 1.9 },
  travel:  { floor: 1, side: 1, dz: -0.4 },
  desk:    { floor: 2, side: -1, dz: -0.3 },
  foyr:    { floor: 2, side: 1, dz: 0.5, curved: true },
};
export const FLOORS = 3;
const GAP = 1.5;               // the stairwell between the two halves
const ZB = -4.4;               // the back plane of the whole house (world z)
const LIP = 0.15;              // how far a plate runs past the walls it carries
const ANNEX = { floor: 1, side: 1, w: 1.7, toZ: 0.1 };   // a closed room on the middle floor, behind and beside the traveller's room

// One mood per room: the shell tints and the accent. The page colours are fixed now
// (one gradient backdrop for the whole site).
export const moods = {
  desk:    { floor: 0xe8d3b6, wall: 0xf4d8bd, accent: 0xf29a4a },   // peach
  gallery: { floor: 0xb79a85, wall: 0xe3b9c1, accent: 0xf2b45a },   // dusty rose
  foyr:    { floor: 0xe6dac6, wall: 0xb9d6c4, accent: 0x3f7ee8 },   // sage
  zermit:  { floor: 0xd6ccbd, wall: 0xeed9ad, accent: 0xf5c400 },   // sand
  travel:  { floor: 0xe9dabb, wall: 0xb6d4e3, accent: 0x3aa7c9 },   // sea
  about:   { floor: 0xb08a6a, wall: 0x9cbfaa, accent: 0xf2a54a },   // green
};

// Window openings in the back wall, by room id (room-local x, y of the centre, width, height).
export const OPENINGS = {
  foyr: { x: -1.2, y: 1.75, w: 1.56, h: 1.16 },
};

const registry = {
  desk: () => Promise.resolve(study),
  gallery: () => import('./gallery.js'),
  foyr: () => import('./foyr.js'),
  zermit: () => import('./zermit.js'),
  travel: () => import('./travel.js'),
  about: () => import('./about.js'),
};

/** World position of a room's local origin. */
export function slotOrigin(id) {
  const s = SLOTS[id];
  return new THREE.Vector3(s.side * (W / 2 + WALL_T / 2 + GAP / 2), s.floor * H, s.dz);
}
/** World z of a room's open front edge. */
const frontOf = (slot) => slot.dz + FRONT_Z;
/** The plate x extent on one side: from the stairwell to just past the outer wall. */
const OUTER = W + 1.5 * WALL_T + LIP;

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
  /** One room's shell: floor, back wall (with any window), the outer side wall in the room's colour, a door. */
  buildShell(r) {
    const g = new THREE.Group();
    g.position.copy(r.origin);
    this.group.add(g);
    const depth = FRONT_Z - BACK_Z;
    const wallMat = clay(r.mood.wall, 0.95); wallMat.map = plaster();
    const floorMat = clay(r.mood.floor, 0.9); floorMat.map = planks();
    const s = r.slot.side;
    const curved = !!r.slot.curved;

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
      m.castShadow = true;
      g.add(m);
    };
    if (!op) backPiece(-W / 2, W / 2, 0, WALL_H);
    else {
      const x0 = op.x - op.w / 2, x1 = op.x + op.w / 2, y0 = op.y - op.h / 2, y1 = op.y + op.h / 2;
      backPiece(-W / 2, x0, 0, WALL_H); backPiece(x1, W / 2, 0, WALL_H);
      backPiece(x0, x1, 0, y0); backPiece(x0, x1, y1, WALL_H);
    }

    // two walls only: the back and the outer side. The inner side is open to the stair core.
    // the outer side wall with the door; on the floor's sticking-out side it turns the front corner
    const straight = curved ? depth + WALL_T - CORNER_R : depth + WALL_T;
    const side = rb(WALL_T, WALL_H, straight, wallMat, 0.02);
    side.position.set(s * (W / 2 + WALL_T / 2), WALL_H / 2, BACK_Z - WALL_T + straight / 2);
    side.castShadow = true; side.receiveShadow = false;
    side.userData.side = s;
    g.add(side);
    if (curved) {
      const R = CORNER_R + WALL_T / 2;
      const arcMat = new THREE.MeshStandardMaterial({ color: r.mood.wall, roughness: 0.95, map: plaster(), side: THREE.DoubleSide });
      const centre = new THREE.Vector3(s * (W / 2 + WALL_T / 2 - CORNER_R), WALL_H / 2, FRONT_Z - CORNER_R);
      for (const rad of [R, CORNER_R - WALL_T / 2]) {   // the outer and inner faces of the curved wall
        const arc = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, WALL_H, 24, 1, true, s > 0 ? 0 : -Math.PI / 2, Math.PI / 2), arcMat);
        arc.position.copy(centre); arc.userData.side = s; arc.receiveShadow = false; arc.castShadow = true;
        g.add(arc);
      }
      const cap = new THREE.Mesh(new THREE.RingGeometry(CORNER_R - WALL_T / 2, R, 24, 1, s > 0 ? -Math.PI / 2 : Math.PI, Math.PI / 2), clay(r.mood.wall, 0.95));
      cap.rotation.x = -Math.PI / 2; cap.position.copy(centre); cap.position.y = WALL_H; cap.userData.side = s;
      g.add(cap);
      const end = rb(WALL_T, WALL_H, WALL_T, wallMat, 0.02);   // the cut end of the wall at the front
      end.position.set(centre.x, WALL_H / 2, FRONT_Z - WALL_T / 2); end.userData.side = s; end.castShadow = end.receiveShadow = false;
      g.add(end);
    }
    const sk = rb(0.03, 0.11, straight - WALL_T, skirtMat, 0.008); sk.position.set(s * (W / 2 - 0.015), 0.055, BACK_Z + (straight - WALL_T) / 2); sk.castShadow = sk.receiveShadow = false; g.add(sk);
    const frame = rb(0.08, DOOR.h + 0.1, DOOR.w + 0.12, clay(0xffffff, 0.9), 0.02);
    frame.position.set(s * (W / 2 - 0.02), (DOOR.h + 0.1) / 2, DOOR.z); frame.castShadow = frame.receiveShadow = false; g.add(frame);
    const leaf = rb(0.05, DOOR.h, DOOR.w, clay(new THREE.Color(r.mood.wall).lerp(new THREE.Color(r.mood.accent), 0.35).getHex(), 0.85), 0.02);
    leaf.position.set(s * (W / 2 - 0.06), DOOR.h / 2, DOOR.z); leaf.castShadow = leaf.receiveShadow = false; g.add(leaf);
    const knob = sphere(0.035, clay(0xf2d38a, 0.5), 12); knob.position.set(s * (W / 2 - 0.11), 1.0, DOOR.z + DOOR.w / 2 - 0.12); g.add(knob);

    // the dark line where wall meets floor: a soft gradient strip along the three walls
    const strip = (len, x, z, ry) => {   // laid flat, its dark edge turned (by ry) to face the wall
      const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.55), new THREE.MeshBasicMaterial({ map: edgeTexture(), transparent: true, opacity: 0.28, depthWrite: false, color: 0x4a3324 }));
      m.rotation.order = 'YXZ'; m.rotation.y = ry; m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.006, z); m.renderOrder = 1;
      g.add(m);
    };
    strip(W, 0, BACK_Z + 0.275, 0);
    strip(straight - WALL_T, s * (W / 2 - 0.275), BACK_Z + (straight - WALL_T) / 2, -s * Math.PI / 2);
    return g;
  }

  /** The parts between and around the rooms: plates, wings, pillars, railings, the stair core, the roof, the ground. */
  buildFrame() {
    const g = new THREE.Group();
    this.group.add(g);
    const slabMat = clay(0xf4ece2, 0.95);
    const wingMat = clay(0xf0e4d8, 0.95); wingMat.map = plaster();
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fc3d8, roughness: 0.3, metalness: 0.1, emissive: 0x9fc3d8, emissiveIntensity: 0.15 });
    const groundTop = -SLAB - 0.02;
    const at = (f, side) => this.rooms.find((r) => r.slot.floor === f && r.slot.side === side);
    this.plates = [];
    const addPlate = (mesh, side, level) => { mesh.userData.plate = { side, level }; mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh); this.plates.push(mesh); };

    for (const side of [-1, 1]) {
      // one plate per level: the floor of the room above and the ceiling of the room below, running to whichever pushes further
      for (let L = 0; L < FLOORS; L++) {
        const below = L > 0 ? at(L - 1, side) : null, above = at(L, side);
        const front = Math.max(below ? frontOf(below.slot) : -1e9, above ? frontOf(above.slot) : -1e9) + LIP;
        const d = front - ZB;
        const cx = side * (GAP / 2 + OUTER / 2), cz = ZB + d / 2;
        if (below?.slot.bull) {
          // a bullnose: the plate's front edge is a half-round, and it hangs lower than a flat plate
          const t = 0.75;
          const m = new THREE.Mesh(beam(OUTER, d, t), slabMat);
          m.position.set(cx, L * H - 0.02, cz);
          addPlate(m, side, L);
        } else {
          const rOut = 0.3, rIn = 0.04;
          const radii = side > 0 ? [rIn, rOut, rOut, rIn] : [rOut, rIn, rIn, rOut];   // back-left, back-right, front-right, front-left
          const m = new THREE.Mesh(plate(OUTER, d, SLAB, radii, 0.07), slabMat);
          m.position.set(cx, L * H - 0.02, cz);
          addPlate(m, side, L);
        }
        // a terrace where the room below pushes out past the one above: a railing along its edge
        if (below && above && !below.slot.bull && frontOf(below.slot) - frontOf(above.slot) > 0.6) {
          railing(g, { side, y: L * H - 0.02, x0: side * (GAP / 2 + 0.12), x1: side * (OUTER - 0.12), zBack: frontOf(above.slot) + 0.05, zFront: front - 0.1 }, slabMat);
        }
        // pillars under a room that pushes out past the one below, down to the first plate that carries them
        if (above && below && frontOf(above.slot) - frontOf(below.slot) > 0.9) {
          const z = frontOf(above.slot) - 0.3;
          for (const x of [side * (GAP / 2 + 0.3), side * (OUTER - LIP - 0.25)]) {
            let base = groundTop;
            for (let b = L - 1; b >= 0; b--) { const rb_ = at(b, side); if (rb_ && frontOf(rb_.slot) + LIP > z + 0.1) { base = b * H - 0.02; break; } }
            const top = L * H - 0.02 - SLAB, h = top - base;
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, h + 0.02, 20), slabMat);
            p.position.set(x, base + h / 2, z);
            p.castShadow = true; p.receiveShadow = false;
            g.add(p);
          }
        }
      }
      // the closed back half of each room: a solid block behind its back wall, a window on its outer end
      for (let f = 0; f < FLOORS; f++) {
        const r = at(f, side); if (!r) continue;
        const zFront = r.slot.dz + BACK_Z - WALL_T, d = zFront - ZB;
        const wing = rb(OUTER - LIP, WALL_H, d, wingMat, 0.03);
        wing.position.set(side * (GAP / 2 + (OUTER - LIP) / 2), f * H + WALL_H / 2, ZB + d / 2);
        wing.castShadow = true; wing.receiveShadow = false;
        g.add(wing);
        const win = rb(0.06, 1.0, 0.8, glass, 0.02);
        win.position.set(side * (GAP / 2 + OUTER - LIP + 0.01), f * H + 1.9, ZB + d / 2);
        win.castShadow = win.receiveShadow = false; g.add(win);
        const sill = rb(0.14, 0.08, 0.95, slabMat, 0.03); sill.position.set(win.position.x, f * H + 1.36, win.position.z); sill.castShadow = false; g.add(sill);
      }
    }

    // the closed room on the middle floor: a solid box beside the back of its neighbour, its own plates, a window each way
    {
      const a = ANNEX, x0 = a.side * (GAP / 2 + OUTER - LIP), x1 = x0 + a.side * a.w, d = a.toZ - ZB;
      const box = rb(a.w, WALL_H, d, wingMat, 0.03);
      box.position.set((x0 + x1) / 2, a.floor * H + WALL_H / 2, ZB + d / 2); box.castShadow = true; box.receiveShadow = false;
      g.add(box);
      for (const [lvl, t] of [[a.floor, SLAB], [a.floor + 1, SLAB]]) {
        const pl = new THREE.Mesh(plate(a.w + LIP, d + LIP, t, a.side > 0 ? [0.04, 0.3, 0.3, 0.04] : [0.3, 0.04, 0.04, 0.3], 0.07), slabMat);
        pl.position.set((x0 + x1) / 2 + a.side * LIP / 2, lvl * H - 0.02, ZB - LIP / 2 + (d + LIP) / 2 + 0.0);
        addPlate(pl, a.side, lvl);
      }
      const front = rb(0.8, 1.0, 0.06, glass, 0.02); front.position.set((x0 + x1) / 2, a.floor * H + 1.9, a.toZ + 0.01); front.castShadow = front.receiveShadow = false; g.add(front);
      const fSill = rb(0.95, 0.08, 0.14, slabMat, 0.03); fSill.position.set(front.position.x, a.floor * H + 1.36, a.toZ); fSill.castShadow = false; g.add(fSill);
      const end = rb(0.06, 1.0, 0.8, glass, 0.02); end.position.set(x1 + a.side * 0.01, a.floor * H + 1.9, ZB + d * 0.55); end.castShadow = end.receiveShadow = false; g.add(end);
      const eSill = rb(0.14, 0.08, 0.95, slabMat, 0.03); eSill.position.set(end.position.x, a.floor * H + 1.36, end.position.z); eSill.castShadow = false; g.add(eSill);
    }

    // the stair core between the halves: a floor, a landing at the back of each upper floor, a flight up to it
    const stairFront = 2.6;
    const core = new THREE.Mesh(plate(GAP + 0.02, stairFront + 0.2 - ZB, SLAB, [0.04, 0.04, 0.2, 0.2], 0.07), slabMat);
    core.position.set(0, -0.02, ZB + (stairFront + 0.2 - ZB) / 2); core.castShadow = false; g.add(core);
    const backWall = rb(GAP + 0.04, FLOORS * H - SLAB, 0.3, wingMat, 0.03);
    backWall.position.set(0, (FLOORS * H - SLAB) / 2, ZB + 0.15); backWall.castShadow = backWall.receiveShadow = false; g.add(backWall);
    const tallWin = rb(GAP - 0.5, FLOORS * H - SLAB - 1.2, 0.06, glass, 0.02); tallWin.position.set(0, (FLOORS * H - SLAB) / 2, ZB + 0.32); tallWin.castShadow = tallWin.receiveShadow = false; g.add(tallWin);
    const landingD = 1.9, stepMat = clay(0xead9c9, 0.9);
    for (let f = 1; f < FLOORS; f++) {
      const landing = new THREE.Mesh(plate(GAP + 0.02, landingD, SLAB, [0.04, 0.04, 0.1, 0.1], 0.07), slabMat);
      landing.position.set(0, f * H - 0.02, ZB + landingD / 2); landing.castShadow = false; g.add(landing);
    }
    for (let f = 0; f < FLOORS - 1; f++) {
      const n = 13, rise = H / n, z0 = stairFront - 0.2, z1 = ZB + landingD, run = (z0 - z1) / n;
      for (let i = 0; i < n; i++) {
        const step = rb(GAP - 0.1, rise, run + 0.02, stepMat, 0.02);
        step.position.set(0, f * H + (i + 0.5) * rise, z0 - (i + 0.5) * run);
        step.castShadow = step.receiveShadow = true;
        g.add(step);
      }
      const rail = rb(0.05, 0.05, Math.hypot(z0 - z1, H) , slabMat, 0.02);
      rail.position.set(0, f * H + H / 2 + 0.95, (z0 + z1) / 2); rail.rotation.x = Math.atan2(H, z0 - z1); rail.castShadow = false; g.add(rail);
      for (let i = 1; i < n; i += 3) {
        const post = cyl(0.025, 0.025, 0.95, slabMat, 8);
        post.position.set(0, f * H + i * rise + 0.475, z0 - i * run); post.castShadow = false; g.add(post);
      }
    }

    // the roof: one thick rounded plate over everything, a generous overhang, a chimney
    const topFront = Math.max(...this.rooms.filter((r) => r.slot.floor === FLOORS - 1).map((r) => frontOf(r.slot))) + 0.7;
    const roofD = topFront - ZB + 0.6, roofW = 2 * OUTER + GAP + 1.2;
    const roof = new THREE.Mesh(plate(roofW, roofD, 0.6, [0.6, 0.6, 0.9, 0.9], 0.14), slabMat);
    roof.position.set(0, FLOORS * H - SLAB + 0.6, ZB - 0.6 + roofD / 2);
    roof.castShadow = true; roof.receiveShadow = false;
    roof.userData.roof = true;
    g.add(roof);
    const chimney = rb(0.55, 0.9, 0.55, slabMat, 0.06);
    chimney.position.set(OUTER - 1.2, FLOORS * H - SLAB + 0.6 + 0.4, ZB + 1.4);
    chimney.castShadow = false; chimney.userData.roof = true;
    g.add(chimney);
    const flue = cyl(0.14, 0.14, 0.3, clay(0xd9c1b4, 0.8), 16); flue.position.set(chimney.position.x, chimney.position.y + 0.55, chimney.position.z); flue.userData.roof = true; g.add(flue);
    // the ground: a soft plinth the house stands on
    const groundD = topFront + 4 - ZB + 3;
    const ground = new THREE.Mesh(plate(2 * OUTER + GAP + 9, groundD, 0.5, [1.2, 1.2, 1.2, 1.2], 0.14), clay(0xe8d6ce, 1));
    ground.position.set(0.3, groundTop, ZB - 3 + groundD / 2);
    ground.castShadow = false;
    g.add(ground);
    this.frame = g;
  }

  /** Hide what sits over room i (the floor above, or the roof) so a camera above the ceiling can look in. */
  hideAbove(i, hidden) {
    const r = this.rooms[i];
    for (const o of this.rooms) if (o.slot.side === r.slot.side && o.slot.floor > r.slot.floor) { o.shell.visible = !hidden; if (o.inst) o.inst.group.visible = !hidden; }
    for (const p of this.plates) if (p.userData.plate.side === r.slot.side && p.userData.plate.level > r.slot.floor) p.visible = !hidden;
    this.frame.traverse((o) => { if (o.userData.roof) o.visible = !hidden; });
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
  /** Where a room's hotspot sits: the middle of the room, a little above eye height. */
  hotspot(i, out = new THREE.Vector3()) {
    const r = this.rooms[i];
    return out.set(r.origin.x, r.origin.y + 1.75, r.origin.z + 0.5);
  }
}

// ------------------------------------------------------------ shapes
/** A flat plate (slab, roof, ground) with its own radius per corner and a bevelled edge. Top at y = 0. */
function plate(w, d, t, [rBL, rBR, rFR, rFL], bevel) {
  const sh = new THREE.Shape();
  const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;   // shape y is world z
  sh.moveTo(x0 + rBL, z0);
  sh.lineTo(x1 - rBR, z0); sh.absarc(x1 - rBR, z0 + rBR, rBR, -Math.PI / 2, 0, false);
  sh.lineTo(x1, z1 - rFR); sh.absarc(x1 - rFR, z1 - rFR, rFR, 0, Math.PI / 2, false);
  sh.lineTo(x0 + rFL, z1); sh.absarc(x0 + rFL, z1 - rFL, rFL, Math.PI / 2, Math.PI, false);
  sh.lineTo(x0, z0 + rBL); sh.absarc(x0 + rBL, z0 + rBL, rBL, Math.PI, Math.PI * 1.5, false);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: t - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 16 });
  geo.rotateX(Math.PI / 2);              // extrusion runs down -y, shape y becomes world z
  geo.translate(0, -bevel, 0);           // top face at y = 0 (the bevel poked above it)
  return geo;
}

/** A little balustrade along the front and outer end of a terrace, and a pot plant in its corner. */
function railing(g, t, mat) {
  const h = 0.95, post = (x, z) => { const p = cyl(0.025, 0.025, h, mat, 8); p.position.set(x, t.y + h / 2, z); p.castShadow = false; g.add(p); };
  const rail = (len, x, z, ry) => { const m = rb(len, 0.07, 0.07, mat, 0.03); m.position.set(x, t.y + h, z); m.rotation.y = ry; m.castShadow = false; g.add(m); };
  const n = Math.max(2, Math.round(Math.abs(t.x1 - t.x0) / 0.32));
  for (let i = 0; i <= n; i++) post(t.x0 + (i / n) * (t.x1 - t.x0), t.zFront);
  rail(Math.abs(t.x1 - t.x0) + 0.05, (t.x0 + t.x1) / 2, t.zFront, 0);
  const m = Math.max(1, Math.round((t.zFront - t.zBack) / 0.32));
  for (let i = 1; i < m; i++) post(t.x1, t.zBack + (i / m) * (t.zFront - t.zBack));
  rail(t.zFront - t.zBack, t.x1, (t.zFront + t.zBack) / 2, Math.PI / 2);
  const pot = cyl(0.17, 0.13, 0.3, clay(0xd9a07a, 0.9), 16); pot.position.set(t.x1 - t.side * 0.45, t.y + 0.15, t.zFront - 0.45); g.add(pot);
  const bush = sphere(0.3, clay(0x6fa86a, 0.95), 16); bush.position.set(pot.position.x, t.y + 0.52, pot.position.z); bush.scale.y = 0.8; g.add(bush);
}

/** A plate with a half-round front edge (a bullnose roof), extruded along x. Top at y = 0, back at z = -d/2. */
function beam(w, d, t) {
  const r = t / 2, sh = new THREE.Shape();   // profile in (z, y)
  sh.moveTo(-d / 2, 0); sh.lineTo(d / 2 - r, 0);
  sh.absarc(d / 2 - r, -r, r, Math.PI / 2, -Math.PI / 2, true);
  sh.lineTo(-d / 2, -t); sh.lineTo(-d / 2, 0);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 24 });
  geo.rotateY(-Math.PI / 2);             // profile x → world z, the extrusion runs along -x
  geo.translate(w / 2, -0.05, 0);        // centred on x, top face at y = 0 (the bevel poked above it)
  return geo;
}

// ------------------------------------------------------------ surface maps
let _plaster = null, _planks = null, _edge = null;
/** A one-way fade, dark at the top edge, clear at the bottom: the corner shade strip. */
function edgeTexture() {
  if (_edge) return _edge;
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 4, 64);
  _edge = new THREE.CanvasTexture(c);
  return _edge;
}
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
