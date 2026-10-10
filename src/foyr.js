// Room two: the design studio (Foyr Neo). The frame itself is the room being
// furnished. On arrival the furniture flies in from a delivery pile by the
// front edge and lands in place; then the room "renders": a warm light from
// the window comes up and the white clay takes its colours.
// Play: drag the furniture around the floor, flip to a top-down plan.
//
// Room-local space: x in [-3, 3], back wall at z = -1.25, front edge z = 2.6.

import * as THREE from 'three';
import { clay, rb, sphere, cyl, contactPool } from './room.js';
import { Assembly } from './assembly.js';
import { snap } from './audio.js';
import { clamp } from './util.js';

const WHITE = 0xf4f4f2, WOOD = 0xd9a86c, INK = 0x2a2d36;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// meshes that start as white clay and take their colour on render
function piece(w, h, d, color, r = 0.03) { const m = rb(w, h, d, clay(WHITE, 0.85), r); m.userData.tint = new THREE.Color(color); return m; }
function pieceSphere(rad, color, s = 20) { const m = sphere(rad, clay(WHITE, 0.85), s); m.userData.tint = new THREE.Color(color); return m; }
function pieceCyl(rt, rbt, h, color, s = 24) { const m = cyl(rt, rbt, h, clay(WHITE, 0.85), s); m.userData.tint = new THREE.Color(color); return m; }

// ---- full-size furniture, built at the origin, facing +z (toward the viewer)
// A sofa of any width: a deep base, two seat cushions, a tall back, chunky rounded arms,
// two back cushions. The seat top is SEAT_TOP, which the figure uses to sit on it.
export const SEAT_TOP = 0.46;
function sofa(width, accent, cushions = [0xf2b45a, 0xf7dcae]) {
  const g = new THREE.Group();
  const D = 0.95;
  const base = piece(width, 0.16, D, accent, 0.06); base.position.y = 0.2; g.add(base);
  const cw = (width - 0.5) / 2 - 0.03;
  for (const s of [-1, 1]) { const seat = piece(cw, 0.18, 0.62, accent, 0.07); seat.position.set(s * (cw / 2 + 0.03), 0.37, 0.1); g.add(seat); }
  const back = piece(width - 0.44, 0.56, 0.22, accent, 0.08); back.position.set(0, 0.56, -0.36); g.add(back);
  for (const s of [-1, 1]) { const arm = piece(0.24, 0.5, D, accent, 0.1); arm.position.set(s * (width / 2 - 0.12), 0.39, 0); g.add(arm); }
  cushions.forEach((c, i) => {
    const s = i ? 1 : -1;
    const cu = piece(cw * 0.8, 0.34, 0.16, c, 0.06); cu.position.set(s * (cw / 2 + 0.03), 0.64, -0.2); cu.rotation.set(-0.18, 0, s * 0.06); g.add(cu);
  });
  for (const [x, z] of [[-1, -0.35], [1, -0.35], [-1, 0.35], [1, 0.35]]) { const l = pieceCyl(0.03, 0.035, 0.12, WOOD, 10); l.position.set(x * (width / 2 - 0.15), 0.06, z); g.add(l); }
  g.userData.width = width;
  return g;
}
function rug() {
  const g = new THREE.Group();
  const r = piece(2.6, 0.03, 1.8, 0xf0b45b, 0.015); r.position.y = 0.015; g.add(r);
  const r2 = piece(2.1, 0.032, 1.3, 0xe39a3b, 0.015); r2.position.y = 0.016; g.add(r2);
  return g;
}
function stripedRug() {
  const g = new THREE.Group();
  const r = piece(2.6, 0.03, 1.8, 0xf4f0e6, 0.015); r.position.y = 0.015; g.add(r);
  for (let i = 0; i < 6; i++) { const s = piece(2.4, 0.032, 0.14, i % 2 ? 0x4f6fa8 : 0x8fb3d9, 0.01); s.position.set(0, 0.016, -0.7 + i * 0.28); g.add(s); }
  return g;
}
function roundRug() {
  const g = new THREE.Group();
  const r = pieceCyl(1.1, 1.1, 0.03, 0xe8c9a0, 56); r.position.y = 0.015; g.add(r);
  const r2 = pieceCyl(0.8, 0.8, 0.032, 0xd98a46, 48); r2.position.y = 0.016; g.add(r2);
  const r3 = pieceCyl(0.45, 0.45, 0.034, 0xe8c9a0, 40); r3.position.y = 0.017; g.add(r3);
  return g;
}
// A square dark table on a cross base, with a bowl
function squareTable() {
  const g = new THREE.Group();
  const top = piece(0.9, 0.05, 0.9, INK, 0.02); top.position.y = 0.42; g.add(top);
  for (const r of [0, Math.PI / 2]) { const b = piece(1.1, 0.06, 0.08, WOOD, 0.01); b.position.y = 0.03; b.rotation.y = r + Math.PI / 4; g.add(b); const u = piece(0.08, 0.36, 0.08, WOOD, 0.01); u.position.set(0, 0.21, 0); g.add(u); }
  const bowl = pieceSphere(0.14, 0xf7dcae, 20); bowl.scale.set(1, 0.45, 1); bowl.position.set(0.1, 0.47, 0.05); g.add(bowl);
  for (let i = 0; i < 4; i++) { const f = pieceSphere(0.045, i % 2 ? 0xd98a46 : 0x8fc94b, 10); f.position.set(0.1 + Math.cos(i * 1.6) * 0.06, 0.52, 0.05 + Math.sin(i * 1.6) * 0.06); g.add(f); }
  return g;
}
// An oval light-wood table on two slab legs, with a stack of magazines
function ovalTable() {
  const g = new THREE.Group();
  const top = pieceCyl(0.5, 0.5, 0.05, 0xf1dcb8, 48); top.scale.set(1.2, 1, 0.7); top.position.y = 0.42; g.add(top);
  for (const s of [-1, 1]) { const l = piece(0.06, 0.4, 0.5, 0xf1dcb8, 0.015); l.position.set(s * 0.4, 0.2, 0); g.add(l); }
  const m1 = piece(0.3, 0.02, 0.22, 0x4f6fa8, 0.005); m1.position.set(-0.1, 0.455, 0.02); m1.rotation.y = 0.2; g.add(m1);
  const m2 = piece(0.28, 0.02, 0.2, 0xd64b5a, 0.005); m2.position.set(-0.08, 0.475, 0.0); m2.rotation.y = -0.1; g.add(m2);
  return g;
}
// A lamp on a curved arm reaching over the room
function arcLamp() {
  const g = new THREE.Group();
  const base = pieceCyl(0.2, 0.22, 0.04, 0xf4f4f2, 24); base.position.y = 0.02; g.add(base);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.018, 10, 40, Math.PI / 2), clay(WHITE, 0.6)); arc.userData.tint = new THREE.Color(INK); arc.castShadow = true;
  arc.position.set(0, 0.95, 0.9); arc.rotation.set(0, Math.PI / 2, 0); arc.rotation.x = 0; g.add(arc);
  const post = pieceCyl(0.018, 0.018, 0.95, INK, 10); post.position.set(0, 0.5, 0); g.add(post);
  const shade = pieceCyl(0.08, 0.22, 0.24, 0xf2d38a, 28); shade.position.set(0, 1.72, 0.9); g.add(shade);
  return g;
}
// A lamp on three splayed wooden legs with a drum shade
function tripodLamp() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = i * (Math.PI * 2 / 3); const l = pieceCyl(0.018, 0.024, 1.3, WOOD, 10); l.position.set(Math.cos(a) * 0.16, 0.65, Math.sin(a) * 0.16); l.rotation.set(Math.sin(a) * 0.24, 0, -Math.cos(a) * 0.24); g.add(l); }
  const shade = pieceCyl(0.24, 0.24, 0.3, 0xf4f4f2, 32); shade.position.y = 1.45; g.add(shade);
  const band = pieceCyl(0.245, 0.245, 0.03, 0xd98a46, 32); band.position.y = 1.3; g.add(band);
  return g;
}
// A broad-leaved plant in a terracotta pot
function monstera() {
  const g = new THREE.Group();
  const pot = pieceCyl(0.21, 0.17, 0.4, 0xd98a46, 24); pot.position.y = 0.2; g.add(pot);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, h = 0.6 + (i % 3) * 0.25;
    const stem = pieceCyl(0.01, 0.014, h, 0x5f9c4a, 8); stem.position.set(Math.cos(a) * 0.08, 0.4 + h / 2, Math.sin(a) * 0.08); stem.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(stem);
    const leaf = pieceSphere(0.2, i % 2 ? 0x6faf3a : 0x4f8d52, 16); leaf.scale.set(1.3, 0.25, 0.9); leaf.position.set(Math.cos(a) * (0.08 + h * 0.34), 0.4 + h, Math.sin(a) * (0.08 + h * 0.34)); leaf.rotation.set(Math.sin(a) * 0.4, -a, -Math.cos(a) * 0.4); g.add(leaf);
  }
  return g;
}
// A tall cactus with two arms in a pale pot
function cactus() {
  const g = new THREE.Group();
  const pot = pieceCyl(0.2, 0.16, 0.34, 0xd8d2c8, 24); pot.position.y = 0.17; g.add(pot);
  const soil = pieceCyl(0.18, 0.18, 0.02, 0x6b4a2b, 20); soil.position.y = 0.34; g.add(soil);
  const body = pieceCyl(0.11, 0.12, 1.1, 0x5f9c4a, 20); body.position.y = 0.88; g.add(body);
  const cap = pieceSphere(0.11, 0x5f9c4a, 16); cap.position.y = 1.43; g.add(cap);
  for (const [s, y, h] of [[-1, 0.9, 0.4], [1, 1.1, 0.3]]) {
    const out = pieceCyl(0.06, 0.06, 0.22, 0x5f9c4a, 12); out.rotation.z = Math.PI / 2; out.position.set(s * 0.19, y, 0); g.add(out);
    const up = pieceCyl(0.06, 0.06, h, 0x5f9c4a, 12); up.position.set(s * 0.28, y + h / 2, 0); g.add(up);
    const tip = pieceSphere(0.06, 0x5f9c4a, 12); tip.position.set(s * 0.28, y + h, 0); g.add(tip);
  }
  const flower = pieceSphere(0.05, 0xf26d8a, 12); flower.position.y = 1.5; g.add(flower);
  return g;
}
// A round coffee table: a thick wooden top on three splayed legs, a lower shelf, a vase of flowers and two books
function coffeeTable() {
  const g = new THREE.Group();
  const top = pieceCyl(0.46, 0.46, 0.05, WOOD, 48); top.position.y = 0.42; g.add(top);
  const lip = pieceCyl(0.47, 0.44, 0.02, WOOD, 48); lip.position.y = 0.385; g.add(lip);
  const shelf = pieceCyl(0.3, 0.3, 0.03, WOOD, 40); shelf.position.y = 0.17; g.add(shelf);
  for (let i = 0; i < 3; i++) {
    const a = i * (Math.PI * 2 / 3) + 0.5;
    const l = pieceCyl(0.022, 0.034, 0.4, INK, 12);
    l.position.set(Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3);
    l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
    g.add(l);
  }
  const bowl = pieceSphere(0.11, 0xf4f0e6, 20); bowl.scale.set(1, 0.4, 1); bowl.position.set(-0.14, 0.46, -0.04); g.add(bowl);
  for (let i = 0; i < 3; i++) { const f = pieceSphere(0.04, i ? 0xf29a4a : 0x8fc94b, 10); f.position.set(-0.14 + Math.cos(i * 2.1) * 0.045, 0.5, -0.04 + Math.sin(i * 2.1) * 0.045); g.add(f); }
  const book = piece(0.26, 0.035, 0.2, 0xd64b5a, 0.008); book.position.set(0.15, 0.462, 0.08); book.rotation.y = 0.35; g.add(book);
  const book2 = piece(0.22, 0.03, 0.17, 0xf7dcae, 0.008); book2.position.set(0.15, 0.495, 0.08); book2.rotation.y = 0.15; g.add(book2);
  return g;
}
function floorLamp() {
  const g = new THREE.Group();
  const base = pieceCyl(0.16, 0.18, 0.03, INK, 24); base.position.y = 0.015; g.add(base);
  const post = pieceCyl(0.02, 0.02, 1.5, INK, 12); post.position.y = 0.78; g.add(post);
  const shade = pieceCyl(0.16, 0.24, 0.3, 0xf2d38a, 28); shade.position.y = 1.62; g.add(shade);
  return g;
}
function plant() {
  const g = new THREE.Group();
  const pot = pieceCyl(0.19, 0.15, 0.36, 0xd8d2c8, 24); pot.position.y = 0.18; g.add(pot);
  const band = pieceCyl(0.195, 0.195, 0.06, 0xb9b2a6, 24); band.position.y = 0.33; g.add(band);
  // a little foliage at the base, then one tall sunflower with a big face turned to the room.
  // The stem sits behind the head (z < head z) so it never crosses the face.
  for (let i = 0; i < 3; i++) {
    const l = pieceSphere(0.15, i % 2 ? 0x8fc94b : 0x6faf3a, 16);
    l.scale.set(1, 0.6, 1);
    l.position.set(Math.cos(i * 2.1) * 0.1, 0.44, Math.sin(i * 2.1) * 0.1 - 0.02);
    g.add(l);
  }
  const stem = pieceCyl(0.016, 0.022, 1.0, 0x5f9c4a, 10); stem.position.set(0, 0.36 + 0.5, -0.04); g.add(stem);
  const leaf = pieceSphere(0.12, 0x6faf3a, 14); leaf.scale.set(1.5, 0.3, 0.7); leaf.position.set(-0.14, 0.95, -0.02); leaf.rotation.z = -0.45; g.add(leaf);
  const head = new THREE.Group(); head.position.set(0, 1.4, 0.1); head.rotation.x = 0.35; g.add(head);
  const disc = pieceCyl(0.17, 0.17, 0.06, 0x5b3a1e, 36); disc.rotation.x = Math.PI / 2; head.add(disc);
  const inner = pieceCyl(0.1, 0.1, 0.064, 0x3e2714, 28); inner.rotation.x = Math.PI / 2; head.add(inner);
  for (let i = 0; i < 18; i++) {
    const a = i * (Math.PI * 2 / 18);
    const petal = pieceSphere(0.09, i % 2 ? 0xf7c948 : 0xf2b53a, 12);
    petal.scale.set(0.5, 1.4, 0.26);
    petal.position.set(Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.0);
    petal.rotation.z = a - Math.PI / 2;
    head.add(petal);
  }
  return g;
}

export function build({ index = 1, accent = 0x3f7ee8 } = {}) {
  const g = new THREE.Group();
  const white = clay(WHITE, 0.75), wood = clay(WOOD, 0.85), ink = clay(INK, 0.6);

  // ---- the room's fixed pieces: wallpaper on the back wall (with the window cut out of it), the window, the garden beyond
  const WIN = { x: -1.2, y: 1.75, w: 1.5, h: 1.1 };    // the shell's OPENINGS entry is 6 cm bigger all round; the frame covers the edge
  const paperMat = new THREE.MeshStandardMaterial({ map: wallpaperTexture(), alphaMap: wallMask(WIN), alphaTest: 0.5, roughness: 0.95 });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.4), paperMat);
  paper.position.set(0, 1.7, -1.244); paper.receiveShadow = true; g.add(paper);
  // the frame is four bars round the opening, not a slab, so the hole stays open
  const bar = (w, h, x, y) => { const m = rb(w, h, 0.07, white, 0.015); m.position.set(x, y, -1.22); g.add(m); };
  bar(WIN.w + 0.2, 0.1, WIN.x, WIN.y + WIN.h / 2 + 0.05); bar(WIN.w + 0.2, 0.1, WIN.x, WIN.y - WIN.h / 2 - 0.05);
  bar(0.1, WIN.h, WIN.x - WIN.w / 2 - 0.05, WIN.y); bar(0.1, WIN.h, WIN.x + WIN.w / 2 + 0.05, WIN.y);
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(WIN.w, WIN.h), new THREE.MeshStandardMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.14, roughness: 0.1, depthWrite: false }));
  winGlass.position.set(WIN.x, WIN.y, -1.2); g.add(winGlass);
  const mullion = rb(0.04, WIN.h, 0.04, white, 0.01); mullion.position.set(WIN.x, WIN.y, -1.2); g.add(mullion);
  const sill = rb(1.8, 0.05, 0.14, white, 0.015); sill.position.set(WIN.x, WIN.y - WIN.h / 2 - 0.12, -1.16); g.add(sill);
  g.add(garden());

  // curtains: a rod above the window with a soft panel drawn back to each side; each hangs
  // from the rod in its own group so it can sway (see update)
  const CURTAIN = 0xe9a86a;
  const rod = cyl(0.016, 0.016, 2.3, ink, 12); rod.rotation.z = Math.PI / 2; rod.position.set(-1.2, 2.52, -1.1); g.add(rod);
  // untied: each panel hangs loose from the rod in folds, and the folds drift in the air (see update)
  const curtains = [];
  for (const s of [-1, 1]) {
    const finial = sphere(0.035, ink, 12); finial.position.set(-1.2 + s * 1.15, 2.52, -1.1); g.add(finial);
    const cx = -1.2 + s * 0.98;
    const cur = new THREE.Group(); cur.position.set(cx, 2.52, -1.1); g.add(cur);
    const folds = [];
    for (const f of [-2, -1, 0, 1, 2]) {
      const fold = cyl(0.05, 0.06, 1.7, clay(CURTAIN, 0.9), 14);
      fold.position.set(f * 0.085, -0.85, (f % 2 ? 0.0 : 0.045));
      cur.add(fold); folds.push(fold);
    }
    curtains.push({ group: cur, folds, side: s });
  }

  // one big framed drawing over the sofa: the floor plan of this very room, drafted in ink
  {
    const w = 1.3, h = 0.85, x = 1.25, y = 1.95;
    const frame = rb(w + 0.1, h + 0.1, 0.05, ink, 0.01); frame.position.set(x, y, -1.225); g.add(frame);
    const mount = rb(w + 0.02, h + 0.02, 0.052, white, 0.005); mount.position.set(x, y, -1.222); g.add(mount);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.12), new THREE.MeshStandardMaterial({ map: roomPlanArt(), roughness: 0.95 }));
    art.position.set(x, y, -1.195); g.add(art);
  }

  // the designer's drawing, pinned to the side wall by the door
  const sheet = (w, h, z, y, rot, variant) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: planTexture(w / h, variant), roughness: 0.95 }));
    m.position.set(2.975, y, z); m.rotation.set(0, -Math.PI / 2, rot); m.receiveShadow = true; g.add(m);
    const pin = sphere(0.02, clay(0xd64b5a, 0.5), 12); pin.position.set(2.955, y + h / 2 - 0.03, z); g.add(pin);
  };
  sheet(0.6, 0.42, -0.5, 1.75, -0.03, 0);

  // ---- the furniture: it arrives from a delivery pile at the front-right and lands in place.
  // Each kind has alternatives the player can swap through; a kind's label names the current one.
  const VARIANTS = {
    rug: [['Yellow rug', rug], ['Striped rug', stripedRug], ['Round rug', roundRug]],
    sofa: [['Blue sofa', () => sofa(2.3, 0x4f6fa8)], ['Sage sofa', () => sofa(2.0, 0x8fb39a, [0xf2b45a, 0xf7dcae])], ['Terracotta sofa', () => sofa(2.6, 0xd98a46, [0xf7dcae, 0x4f6fa8])]],
    loveseat: [['Sand loveseat', () => sofa(1.5, 0xe8c9a0, [0x4f6fa8, 0xf2b45a])], ['Blue armchair', () => sofa(1.1, 0x4f6fa8, [0xf7dcae, 0xf2b45a])], ['Mustard loveseat', () => sofa(1.5, 0xe0a04a, [0x4f6fa8, 0xf4f0e6])]],
    table: [['Round table', coffeeTable], ['Square table', squareTable], ['Oval table', ovalTable]],
    lamp: [['Floor lamp', floorLamp], ['Arc lamp', arcLamp], ['Tripod lamp', tripodLamp]],
    plant: [['Sunflower', plant], ['Monstera', monstera], ['Cactus', cactus]],
  };
  const SOLID = { rug: false };     // the rug is walked on; everything else pushes
  const kinds = [
    ['rug', new THREE.Vector3(0.2, 0, 0.6), 0],
    ['sofa', new THREE.Vector3(0.1, 0, -0.5), 0],
    ['loveseat', new THREE.Vector3(1.8, 0, 0.8), -Math.PI / 2],
    ['table', new THREE.Vector3(0.2, 0, 0.78), 0],
    ['lamp', new THREE.Vector3(-2.5, 0, -0.7), 0],
    ['plant', new THREE.Vector3(-1.75, 0, -0.8), 0],
  ];
  const _box = new THREE.Box3();
  // build variant v of a kind, measure its footprint, hang its contact shadow under it
  function makePiece(p, v) {
    const mesh = VARIANTS[p.kind][v][1]();
    _box.setFromObject(mesh);
    p.hx = (_box.max.x - _box.min.x) / 2; p.hz = (_box.max.z - _box.min.z) / 2;
    if (p.solid) mesh.add(contactPool(p.hx + 0.12, p.hz + 0.12, 0.3, 0.036));
    p.variant = v;
    return mesh;
  }
  const parts = kinds.map(([k, to, ry], i) => {
    const from = new THREE.Vector3(2.4 + (i % 2) * 0.35, 0.02 + i * 0.02, 1.3 + i * 0.2);
    const p = { kind: k, mesh: null, from, to, fromRot: new THREE.Euler(0, -0.6 + i * 0.25, 0), toRot: new THREE.Euler(0, ry, 0), hx: 0, hz: 0, solid: SOLID[k] ?? true, variant: 0 };
    p.mesh = makePiece(p, 0);
    return p;
  });
  const assembly = new Assembly(g, parts, { delay: 0, step: 0.22, duration: 0.55, arc: 0.9 });
  const sofaMesh = () => parts[1].mesh;
  // the designer sits on the left cushion and goes wherever the sofa goes: in on the
  // delivery, and around the room when it is dragged. Hips sit 0.07 above the seat top
  // (the thigh's radius), and HIPS_SIT is where the figure keeps them; far enough forward
  // that the knees clear the seat's front edge and the shins hang in front of it.
  const _seat = new THREE.Vector3();
  const seatSpot = () => {
    const s = sofaMesh();
    _seat.set(-(s.userData.width / 2 - 0.6), 0, 0.17).applyEuler(s.rotation).add(s.position);
    return { x: _seat.x, y: _seat.y + SEAT_TOP + 0.07 - 0.53, z: _seat.z, ry: s.rotation.y, mode: 'sit', type: 0, lounge: 1 };
  };
  let tinted = [];
  const collectTint = (mesh) => mesh.traverse((o) => { if (o.userData.tint) tinted.push(o); });
  for (const p of parts) collectTint(p.mesh);

  // ---- the "render" light: warm sun through the window, off until the furniture is in
  const sun = new THREE.SpotLight(0xffd9a6, 0, 12, 0.7, 0.5, 1.0);
  sun.position.set(-1.4, 3.6, 2.2);
  sun.target.position.set(0.3, 0, 0.2);
  g.add(sun, sun.target);

  // ---- the plan overlay: a drafted grid over the whole floor, shown in plan mode
  const FLOOR = { x0: -2.9, x1: 2.9, z0: -1.15, z1: 2.5 };
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR.x1 - FLOOR.x0, FLOOR.z1 - FLOOR.z0), new THREE.MeshBasicMaterial({ map: planOverlayTexture(), transparent: true, opacity: 0.85, depthWrite: false }));
  plan.rotation.x = -Math.PI / 2;
  plan.position.set((FLOOR.x0 + FLOOR.x1) / 2, 0.012, (FLOOR.z0 + FLOOR.z1) / 2);
  plan.visible = false;
  g.add(plan);

  // ---- state
  let renderK = 0;
  const _c = new THREE.Color();
  function setRender(k) {
    renderK = k;
    sun.intensity = 9 * k;
    winGlass.material.emissiveIntensity = 0.35 + 0.5 * k;
    for (const o of tinted) o.material.color.lerpColors(_c.set(WHITE), o.userData.tint, k);
  }
  let onScreen = false, since = 0;
  let playing = false, mode = '3d';

  // ---- play: drag the furniture on the floor, turn it by its handle, flip to the plan
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3(), grabOff = new THREE.Vector3();
  let held = null;          // { part, how: 'move' | 'turn' }
  let selected = null;      // the part wearing the rotate ring
  let pickables = parts.map((p) => p.mesh);
  const ray = new THREE.Raycaster();
  // swap the selected piece for the next (or previous) alternative of its kind, in place
  function swap(p, dir) {
    const list = VARIANTS[p.kind];
    const v = (p.variant + dir + list.length) % list.length;
    const old = p.mesh;
    const mesh = makePiece(p, v);
    mesh.position.copy(old.position); mesh.position.y = 0; mesh.rotation.copy(old.rotation);
    g.remove(old);
    old.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    tinted = tinted.filter((o) => { let a = o; while (a && a !== old) a = a.parent; return a !== old; });
    g.add(mesh); p.mesh = mesh; collectTint(mesh);
    mesh.traverse((o) => { if (o.userData.tint) o.material.color.copy(o.userData.tint); });   // the room is rendered: full colour
    mesh.userData.popAt = -1;           // playTick pops it in
    mesh.scale.setScalar(0.3);
    pickables = parts.map((q) => q.mesh);
    settle(p); select(p);
    snap({ pitch: 1.3, volume: 0.3 });
  }
  function pick(worldRay) {
    ray.ray.copy(worldRay);
    const hits = ray.intersectObjects(pickables, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !pickables.includes(o)) o = o.parent;
    return parts.find((p) => p.mesh === o) ?? null;
  }

  // the rotate ring: a flat ring round the selected piece with a knob on its front; drag the knob to turn it
  const gizmo = new THREE.Group(); gizmo.visible = false; g.add(gizmo);
  const ringMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.85, depthWrite: false });
  let ring = null;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), new THREE.MeshStandardMaterial({ color: accent, roughness: 0.5 }));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), ringMat);
  stem.rotation.x = Math.PI / 2;
  gizmo.add(knob, stem);
  const ringRadius = (p) => Math.hypot(p.hx, p.hz) + 0.14;
  function select(p) {
    selected = p;
    gizmo.visible = !!p;
    if (!p) return;
    const R = ringRadius(p);
    if (ring) { gizmo.remove(ring); ring.geometry.dispose(); }
    ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.014, 8, 72), ringMat);
    ring.rotation.x = -Math.PI / 2;
    gizmo.add(ring);
    stem.position.set(0, 0, R + 0.08);
    knob.position.set(0, 0, R + 0.2);
    followGizmo();
  }
  function followGizmo() {
    if (!selected) return;
    gizmo.position.set(selected.mesh.position.x, 0.03, selected.mesh.position.z);
    gizmo.rotation.y = selected.mesh.rotation.y;
  }
  function knobHit(worldRay) {
    if (!selected) return false;
    ray.ray.copy(worldRay);
    return ray.intersectObject(knob).length > 0;
  }
  // discoverability: when Play opens every piece hops once in turn; the piece under the
  // pointer lifts a little and wears a thin ring, so it is plain that it can be moved
  let hot = null, enterPending = false, enteredAt = -1;
  const hint = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 64), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45, depthWrite: false }));
  hint.rotation.x = -Math.PI / 2; hint.visible = false; g.add(hint);
  function playTick(t) {
    if (enterPending) { enterPending = false; enteredAt = t; }
    parts.forEach((p, i) => {
      const m = p.mesh;
      // a swapped-in piece pops up to size with a little overshoot
      if (m.userData.popAt != null) {
        if (m.userData.popAt < 0) m.userData.popAt = t;
        const k = clamp((t - m.userData.popAt) / 0.35, 0, 1);
        const s = 0.3 + 0.7 * (1 + 1.7 * Math.pow(k - 1, 3) + 0.7 * Math.pow(k - 1, 2)) ;   // ease out back
        m.scale.setScalar(k >= 1 ? 1 : s);
        if (k >= 1) delete m.userData.popAt;
      }
      const hop = enteredAt >= 0 ? Math.sin(clamp((t - enteredAt - 0.15 - i * 0.12) / 0.45, 0, 1) * Math.PI) * 0.1 : 0;
      const want = (held?.part === p ? 0.06 : hot === p && !held ? 0.03 : 0) + hop;
      m.position.y += (want - m.position.y) * 0.35;
    });
    const h = hot && !held ? hot : null;
    hint.visible = !!h && h !== selected;
    if (h) { const R = ringRadius(h) - 0.06; hint.scale.set(R, R, 1); hint.position.set(h.mesh.position.x, 0.025, h.mesh.position.z); }
  }

  // push-apart: the moving piece may not overlap another solid piece, nor leave the floor.
  // Footprints are axis-aligned boxes of the turned piece, resolved along the shallower axis,
  // and always back toward where the piece last sat (`prev`), so dragging the pointer across a
  // table slides the piece round it rather than through it.
  const ext = (p, out) => { const c = Math.abs(Math.cos(p.mesh.rotation.y)), s = Math.abs(Math.sin(p.mesh.rotation.y)); out.x = p.hx * c + p.hz * s; out.z = p.hx * s + p.hz * c; return out; };
  const ea = { x: 0, z: 0 }, eb = { x: 0, z: 0 }, prev = new THREE.Vector3();
  function overlaps(p) {
    if (!p.solid) return false;
    ext(p, ea);
    for (const o of parts) {
      if (o === p || !o.solid) continue;
      ext(o, eb);
      if (ea.x + eb.x - Math.abs(p.mesh.position.x - o.mesh.position.x) > 0 && ea.z + eb.z - Math.abs(p.mesh.position.z - o.mesh.position.z) > 0) return true;
    }
    return false;
  }
  function settle(p) {
    const m = p.mesh.position;
    ext(p, ea);
    for (let pass = 0; pass < 3 && p.solid; pass++) {
      for (const o of parts) {
        if (o === p || !o.solid) continue;
        ext(o, eb);
        const dx = m.x - o.mesh.position.x, dz = m.z - o.mesh.position.z;
        const ox = ea.x + eb.x - Math.abs(dx), oz = ea.z + eb.z - Math.abs(dz);
        if (ox <= 0 || oz <= 0) continue;
        const px = prev.x - o.mesh.position.x, pz = prev.z - o.mesh.position.z;
        if (ox < oz) m.x = o.mesh.position.x + (px < 0 ? -1 : 1) * (ea.x + eb.x + 0.01);
        else m.z = o.mesh.position.z + (pz < 0 ? -1 : 1) * (ea.z + eb.z + 0.01);
      }
    }
    // the walls have the last word: a piece never leaves the room
    m.x = clamp(m.x, FLOOR.x0 + ea.x, FLOOR.x1 - ea.x);
    m.z = clamp(m.z, FLOOR.z0 + ea.z, FLOOR.z1 - ea.z);
    prev.copy(m);
  }

  const STEP = Math.PI / 12;   // turns snap to 15°
  const play = {
    get dragging() { return !!held; },
    // where the Play button sits: over the rug beside the table, clear of the figure on the sofa
    anchor: [1.2, 0.5, 1.05],
    enter({ renderer } = {}) {
      playing = true; enterPending = true; hot = null;
      thumbRenderer = renderer ?? thumbRenderer;
      // the drag plane is this floor's surface in world space (rooms are stacked in y)
      floorPlane.constant = -g.getWorldPosition(hit).y;
      assembly.time = assembly.total; assembly.update(0);
      setRender(1);
      return { modes: [{ id: '3d', label: '3D' }, { id: 'plan', label: 'Plan' }], mode };
    },
    exit() { playing = false; held = null; hot = null; hint.visible = false; enteredAt = -1; for (const p of parts) { p.mesh.position.y = 0; p.mesh.scale.setScalar(1); delete p.mesh.userData.popAt; } select(null); play.setMode('3d'); },
    setMode(id) { mode = id; plan.visible = id === 'plan'; },
    camera() {
      return mode === 'plan'
        ? { pos: [0, 9.6, 0.62], look: [0, 0, 0.6] }
        : { pos: [1.9, 3.5, 8.0], look: [0.0, 0.6, 0.2], orbit: true };
    },
    hover(worldRay) { if (knobHit(worldRay)) { hot = null; return true; } hot = pick(worldRay); return !!hot; },
    down(worldRay) {
      if (knobHit(worldRay)) { held = { part: selected, how: 'turn' }; prev.copy(selected.mesh.position); return true; }
      const p = pick(worldRay);
      select(p);
      if (!p) return false;
      held = { part: p, how: 'move' };
      prev.copy(p.mesh.position);
      if (worldRay.intersectPlane(floorPlane, hit)) { g.worldToLocal(hit); grabOff.copy(p.mesh.position).sub(hit); grabOff.y = 0; }
      else grabOff.set(0, 0, 0);
      return true;
    },
    move(worldRay) {
      if (!held || !worldRay.intersectPlane(floorPlane, hit)) return;
      g.worldToLocal(hit);
      const m = held.part.mesh;
      if (held.how === 'turn') {
        // the knob follows the pointer round the piece
        const a = Math.atan2(hit.x - m.position.x, hit.z - m.position.z);
        const was = m.rotation.y, wasAt = prev.clone();
        m.rotation.y = Math.round(a / STEP) * STEP;
        settle(held.part);
        // a turn that cannot fit (squeezed between a wall and another piece) is refused
        if (overlaps(held.part)) { m.rotation.y = was; m.position.copy(wasAt); prev.copy(wasAt); }
      } else {
        // sweep from where it last sat in short steps so it stops at an obstacle instead of hopping over it
        // Each step re-aims from wherever the piece settled, so a blocked piece slides along the obstacle.
        hit.add(grabOff);
        const n = Math.ceil(Math.hypot(hit.x - prev.x, hit.z - prev.z) / 0.1) + 2;
        for (let i = 0; i < n; i++) {
          const dx = hit.x - m.position.x, dz = hit.z - m.position.z, d = Math.hypot(dx, dz);
          if (d < 1e-4) break;
          const s = Math.min(1, 0.1 / d);
          m.position.x += dx * s; m.position.z += dz * s;
          settle(held.part);
        }
      }
      followGizmo();
    },
    up() {
      if (!held) return;
      const m = held.part.mesh;
      m.scale.setScalar(1);
      settle(held.part); followGizmo();
      held = null;
      snap({ pitch: 1.1, volume: 0.3 });
    },
    /** The selected piece, for the picker: which kind, which option is current, and the options as pictures. */
    selection() { return selected ? { kind: selected.kind, index: selected.variant, options: thumbs(selected.kind) } : null; },
    swap(dir) { if (selected && !held) swap(selected, dir); },
    swapTo(i) { if (selected && !held && i !== selected.variant) swap(selected, i - selected.variant); },
  };

  // ---- option pictures: each alternative rendered once, small, from a three-quarter view
  const thumbCache = {};
  let thumbRenderer = null;
  function thumbs(kind) {
    if (thumbCache[kind]) return thumbCache[kind];
    if (!thumbRenderer) return [];
    const W = 192, H = 144;
    const rt = new THREE.WebGLRenderTarget(W, H, { colorSpace: THREE.SRGBColorSpace });
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf6efe2);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd9c6a6, 1.4));
    const sun = new THREE.DirectionalLight(0xfff2df, 2.2); sun.position.set(-2, 4, 3); scene.add(sun);
    const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
    const buf = new Uint8Array(W * H * 4);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const out = VARIANTS[kind].map(([label, make], index) => {
      const m = make();
      m.traverse((o) => { if (o.userData.tint) o.material.color.copy(o.userData.tint); });
      scene.add(m);
      _box.setFromObject(m);
      const size = _box.getSize(new THREE.Vector3()), centre = _box.getCenter(new THREE.Vector3());
      const d = Math.max(size.x, size.y, size.z) * 1.6 + 0.4;
      cam.position.set(centre.x + d * 0.75, centre.y + d * 0.55, centre.z + d * 0.85); cam.lookAt(centre);
      thumbRenderer.setRenderTarget(rt); thumbRenderer.render(scene, cam);
      thumbRenderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
      const img = x.createImageData(W, H);
      for (let row = 0; row < H; row++) img.data.set(buf.subarray(row * W * 4, (row + 1) * W * 4), (H - 1 - row) * W * 4);   // GL rows run bottom-up
      x.putImageData(img, 0, 0);
      scene.remove(m); m.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      return { label, index, src: c.toDataURL('image/png') };
    });
    thumbRenderer.setRenderTarget(null);
    rt.dispose();
    return (thumbCache[kind] = out);
  }

  return {
    group: g,
    __parts: parts,         // for the review harness
    // the designer sits on the sofa, wherever it is right now
    get spot() { return seatSpot(); },
    // the wide shot: the whole room in frame, window at the left, lamp at the right
    camera: { pos: [1.7, 3.6, 8.4], look: [-0.1, 0.85, 0.05] },
    play,
    /** local = scroll position relative to this floor: 0 on screen, ±1 a floor away. */
    update(t, pointer, local = 0) {
      // the curtains move in the air from the open window: the whole panel swings out from the
      // wall, and each fold drifts on its own phase so the cloth ripples rather than rocks
      curtains.forEach((c, i) => {
        c.group.rotation.x = 0.05 + Math.sin(t * 0.8 + i * 2.1) * 0.05;
        c.group.rotation.z = c.side * (0.03 + Math.sin(t * 0.55 + i) * 0.02);
        c.folds.forEach((f, j) => { f.rotation.x = Math.sin(t * 1.3 + j * 0.9 + i) * 0.03; f.position.z = (j % 2 ? 0.0 : 0.045) + Math.sin(t * 1.1 + j * 1.4) * 0.02; });
      });
      if (playing) { playTick(t); return; }        // the user owns the furniture; we only lift and hop
      const away = Math.abs(local);
      if (away > 0.6) {
        // mostly out of frame: wind back so the delivery replays next time
        if (onScreen) { onScreen = false; assembly.time = 0; assembly.update(0); assembly._snapped.clear(); setRender(0); }
        return;
      }
      if (!onScreen) { if (away > 0.35) return; onScreen = true; since = t; }   // the delivery starts once the floor is mostly in view
      // a beat after arriving the furniture flies in one by one; then the room renders
      const elapsed = t - since - 0.3;
      const a = clamp(elapsed / 2.4, 0, 1);
      assembly.time = a * assembly.total;
      assembly.update(0);
      const k = smooth((elapsed - 2.5) / 0.8);
      if (k !== renderK) setRender(k);
    },
    dispose() { for (const o of tinted) o.material.dispose(); plan.material.map.dispose(); ring?.geometry.dispose(); ringMat.dispose(); },
  };
}

/** The garden outside the window, in real depth: ground, three hills at three distances, a tree,
 *  clouds, a sun and a sky backdrop. All of it sits behind the back wall and inside the house's
 *  width, so it only ever shows through the opening. */
function garden() {
  // A diorama box behind the window: sky at the back, ground, two low hills, small trees, a
  // sun, a cloud. It is boxed in on all sides in the wall colour so, with the house seen from
  // outside, nothing shows except through the window.
  const g = new THREE.Group();
  const BX = -1.2, BW = 2.6, BH = 2.3, BD = 1.6, BY = 0.6;      // the box: centred on the window
  const skyC = document.createElement('canvas'); skyC.width = 8; skyC.height = 256;
  const sx = skyC.getContext('2d');
  const grad = sx.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, '#8fc3ea'); grad.addColorStop(0.65, '#d6ecfb'); grad.addColorStop(1, '#f3efe3');
  sx.fillStyle = grad; sx.fillRect(0, 0, 8, 256);
  const skyTex = new THREE.CanvasTexture(skyC); skyTex.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: skyTex }));
  sky.position.set(BX, BY + BH / 2, -1.41 - BD + 0.01); g.add(sky);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(BW, BD), new THREE.MeshStandardMaterial({ color: 0x9ccf7e, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(BX, BY + 0.01, -1.41 - BD / 2); g.add(ground);
  const hill = (x, y, z, sx2, sy, sz, col) => { const h = sphere(1, clay(col, 1), 24); h.scale.set(sx2, sy, sz); h.position.set(BX + x, BY + y, z); h.castShadow = false; g.add(h); };
  hill(-0.5, -0.25, -2.75, 1.3, 0.55, 0.35, 0xb9dc9c);
  hill(0.7, -0.2, -2.85, 1.0, 0.5, 0.3, 0x9ccb82);
  const tree = (x, z, s) => {
    const trunk = cyl(0.02 * s, 0.028 * s, 0.3 * s, clay(0x8b5e3c, 0.9), 8); trunk.position.set(BX + x, BY + 0.28 + 0.15 * s, z); trunk.castShadow = false; g.add(trunk);
    const crown = sphere(0.16 * s, clay(0x6faf5a, 1), 14); crown.position.set(BX + x, BY + 0.28 + 0.38 * s, z); crown.scale.set(1, 1.25, 1); crown.castShadow = false; g.add(crown);
  };
  tree(-0.9, -2.6, 0.7); tree(-0.5, -2.65, 0.55); tree(0.5, -2.7, 0.6); tree(0.95, -2.6, 0.45);
  const sun = sphere(0.16, new THREE.MeshBasicMaterial({ color: 0xfbe9a8 }), 20); sun.position.set(BX + 0.55, BY + 1.75, -2.9); g.add(sun);
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const [dx, dy, r] of [[0, 0, 0.16], [-0.18, 0.04, 0.11], [0.19, 0.02, 0.12]]) { const c = sphere(r, cloudMat, 12); c.position.set(BX - 0.7 + dx, BY + 1.6 + dy, -2.85); g.add(c); }
  // the box: floor, lid, two sides, in the room's wall colour, so the diorama is sealed from outside
  const shell = clay(0xd6e2dc, 0.95);
  const panel = (w, h, d, x, y, z) => { const m = rb(w, h, d, shell, 0.01); m.position.set(x, y, z); m.castShadow = m.receiveShadow = false; g.add(m); };
  panel(BW + 0.2, 0.08, BD + 0.1, BX, BY - 0.04, -1.41 - BD / 2);
  panel(BW + 0.2, 0.08, BD + 0.1, BX, BY + BH + 0.04, -1.41 - BD / 2);
  panel(0.08, BH + 0.16, BD + 0.1, BX - BW / 2 - 0.04, BY + BH / 2, -1.41 - BD / 2);
  panel(0.08, BH + 0.16, BD + 0.1, BX + BW / 2 + 0.04, BY + BH / 2, -1.41 - BD / 2);
  panel(BW + 0.2, BH + 0.16, 0.08, BX, BY + BH / 2, -1.41 - BD - 0.04);
  return g;
}

/** The drawing over the sofa: this room's floor plan, drafted in ink on cream. No words. */
function roomPlanArt() {
  const W = 1024, H = 672;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#f7f1e4'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#d9d2c2'; x.lineWidth = 1;
  for (let i = 0; i < W; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j < H; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  // the room: 6 × 3.85 m, drawn 128 px/m, walls as thick ink
  const px = 128, ox = 128, oy = 96, rw = 6 * px, rh = 3.85 * px;
  x.strokeStyle = '#1c2340'; x.lineWidth = 12; x.strokeRect(ox, oy, rw, rh);
  // window gap in the back wall and a door swing on the left
  x.strokeStyle = '#f7f1e4'; x.lineWidth = 14; x.beginPath(); x.moveTo(ox + 1.05 * px, oy); x.lineTo(ox + 2.55 * px, oy); x.stroke();
  x.strokeStyle = '#1c2340'; x.lineWidth = 3; x.beginPath(); x.moveTo(ox + 1.05 * px, oy - 10); x.lineTo(ox + 2.55 * px, oy - 10); x.moveTo(ox + 1.05 * px, oy + 10); x.lineTo(ox + 2.55 * px, oy + 10); x.stroke();
  x.strokeStyle = '#f7f1e4'; x.lineWidth = 14; x.beginPath(); x.moveTo(ox, oy + 1.3 * px); x.lineTo(ox, oy + 2.25 * px); x.stroke();
  x.strokeStyle = '#1c2340'; x.lineWidth = 3; x.beginPath(); x.moveTo(ox, oy + 1.3 * px); x.lineTo(ox + 0.95 * px, oy + 1.3 * px); x.arc(ox, oy + 1.3 * px, 0.95 * px, 0, Math.PI / 2); x.stroke();
  // furniture outlines, in the plan's own symbols
  const rr = (cx, cy, w, h, r) => { x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, r); x.stroke(); };
  x.lineWidth = 4;
  rr(ox + 3.1 * px, oy + 0.75 * px, 2.3 * px, 0.95 * px, 16);            // sofa
  rr(ox + 3.1 * px, oy + 0.6 * px, 1.86 * px, 0.3 * px, 10);             // its back cushions
  rr(ox + 4.8 * px, oy + 2.05 * px, 0.95 * px, 1.5 * px, 16);            // loveseat
  x.beginPath(); x.arc(ox + 3.2 * px, oy + 2.03 * px, 0.46 * px, 0, Math.PI * 2); x.stroke();   // round table
  x.setLineDash([10, 8]); rr(ox + 3.2 * px, oy + 1.85 * px, 2.6 * px, 1.8 * px, 6); x.setLineDash([]);   // rug
  x.beginPath(); x.arc(ox + 0.5 * px, oy + 0.55 * px, 0.18 * px, 0, Math.PI * 2); x.stroke();     // lamp
  x.beginPath(); x.arc(ox + 1.25 * px, oy + 0.45 * px, 0.2 * px, 0, Math.PI * 2); x.stroke();     // plant
  // a dimension line under the plan, and a north arrow
  x.lineWidth = 2; x.beginPath(); x.moveTo(ox, oy + rh + 40); x.lineTo(ox + rw, oy + rh + 40); x.moveTo(ox, oy + rh + 30); x.lineTo(ox, oy + rh + 50); x.moveTo(ox + rw, oy + rh + 30); x.lineTo(ox + rw, oy + rh + 50); x.stroke();
  x.beginPath(); x.moveTo(W - 90, 110); x.lineTo(W - 72, 150); x.lineTo(W - 90, 140); x.lineTo(W - 108, 150); x.closePath(); x.fillStyle = '#1c2340'; x.fill();
  x.beginPath(); x.arc(W - 90, 130, 34, 0, Math.PI * 2); x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A mask for the wallpaper plane: white everywhere but the window opening. */
function wallMask(win) {
  const W = 600, H = 340;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#000';
  const u = (win.x - win.w / 2 + 3) / 6 * W, v = (1 - (win.y + win.h / 2) / 3.4) * H;
  x.fillRect(u, v, win.w / 6 * W, win.h / 3.4 * H);
  return new THREE.CanvasTexture(c);
}

/** Wallpaper for the back wall: a dusty blue ground with white leaf sprigs on a diagonal grid. */
function wallpaperTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#c9dbe4'; x.fillRect(0, 0, S, S);
  x.fillStyle = 'rgba(255,255,255,0.75)';
  const sprig = (cx, cy, rot) => {
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.fillRect(-2, -36, 4, 72);
    for (let i = -2; i <= 2; i++) { for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 14, i * 14, 12, 6, s * 0.6, 0, Math.PI * 2); x.fill(); } }
    x.restore();
  };
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) sprig(64 + i * 128 + (j % 2) * 64, 64 + j * 128, (i + j) % 2 ? 0.5 : -0.5);
  x.fillStyle = 'rgba(255,255,255,0.5)';
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(i * 128 + (j % 2) * 64, 64 + j * 128, 4, 0, Math.PI * 2); x.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A soft painting: 0 = hills under a low sun, 1 = a still life of arcs. No words. */
function artTexture(aspect, variant) {
  const H = 512, W = Math.round(H * aspect);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  if (variant === 0) {
    const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#fbe7c8'); sky.addColorStop(1, '#f6d3a6');
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    x.fillStyle = '#f29a4a'; x.beginPath(); x.arc(W * 0.68, H * 0.38, H * 0.16, 0, Math.PI * 2); x.fill();
    const hill = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, r, r * 0.55, 0, 0, Math.PI * 2); x.fill(); };
    hill(W * 0.2, H * 0.95, W * 0.5, '#8fbf7a');
    hill(W * 0.85, H * 1.0, W * 0.45, '#6fa863');
    hill(W * 0.5, H * 1.12, W * 0.55, '#4f8d52');
    x.fillStyle = '#2f5d46';
    for (const [tx, ty, s] of [[0.3, 0.72, 1], [0.36, 0.74, 0.8], [0.72, 0.8, 1.1]]) { x.beginPath(); x.moveTo(W * tx, H * (ty - 0.16 * s)); x.lineTo(W * tx - 22 * s, H * ty); x.lineTo(W * tx + 22 * s, H * ty); x.fill(); }
  } else {
    x.fillStyle = '#f4ede0'; x.fillRect(0, 0, W, H);
    const arc = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, Math.PI, 0); x.fill(); };
    arc(W * 0.5, H * 0.78, W * 0.42, '#4f6fa8');
    arc(W * 0.5, H * 0.78, W * 0.3, '#f2b45a');
    arc(W * 0.5, H * 0.78, W * 0.17, '#f4ede0');
    x.fillStyle = '#2a2d36'; x.fillRect(W * 0.1, H * 0.78, W * 0.8, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** A drafted floor plan: walls, a door swing, a few furniture outlines. */
function planTexture(aspect, variant) {
  const H = 512, W = Math.round(H * aspect);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#c9d3e2'; x.lineWidth = 1;
  for (let i = 0; i < W; i += 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j < H; j += 24) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  x.strokeStyle = '#1c2340'; x.lineWidth = 8;
  const m = 48;
  x.strokeRect(m, m, W - 2 * m, H - 2 * m);
  x.lineWidth = 6;
  if (variant === 0) {
    x.beginPath(); x.moveTo(W * 0.55, m); x.lineTo(W * 0.55, H * 0.6); x.stroke();
    x.beginPath(); x.moveTo(m, H * 0.6); x.lineTo(W * 0.35, H * 0.6); x.stroke();
  } else {
    x.beginPath(); x.moveTo(m, H * 0.45); x.lineTo(W * 0.6, H * 0.45); x.stroke();
  }
  x.lineWidth = 3; x.strokeStyle = '#3f7ee8';
  x.beginPath(); x.arc(W * 0.55, H * 0.6, 60, Math.PI / 2, Math.PI); x.stroke();
  x.strokeStyle = '#f29a4a'; x.lineWidth = 4;
  x.strokeRect(m + 30, m + 30, W * 0.22, H * 0.12);
  x.strokeRect(W * 0.62, m + 40, W * 0.2, H * 0.3);
  x.beginPath(); x.arc(W * 0.3, H * 0.8, 26, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#7a8090'; x.font = '500 18px Inter, sans-serif';
  x.fillText('4.2 m', W * 0.45, m - 14); x.save(); x.translate(m - 14, H * 0.55); x.rotate(-Math.PI / 2); x.fillText('3.6 m', 0, 0); x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Grid, dimensions and a north arrow, laid over the floor in plan mode. */
function planOverlayTexture() {
  const W = 1160, H = 730;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(251,250,246,0.92)'; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(63,126,232,0.25)'; x.lineWidth = 1;
  for (let i = 0; i <= W; i += 50) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j <= H; j += 50) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  x.strokeStyle = '#1c2340'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6);
  x.fillStyle = '#7a8090'; x.font = '600 26px Inter, sans-serif'; x.textAlign = 'center';
  x.fillText('5.8 m', W / 2, 40);
  x.save(); x.translate(34, H / 2); x.rotate(-Math.PI / 2); x.fillText('3.6 m', 0, 0); x.restore();
  x.fillStyle = '#1c2340'; x.beginPath(); x.moveTo(W - 60, 90); x.lineTo(W - 44, 130); x.lineTo(W - 60, 120); x.lineTo(W - 76, 130); x.closePath(); x.fill();
  x.font = '700 22px Inter, sans-serif'; x.fillText('N', W - 60, 76);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
