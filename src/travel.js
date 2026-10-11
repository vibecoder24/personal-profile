// Room five: the traveller's room. A bedroom that says travel at a glance: an open
// suitcase on the bed, a wall map with pins and string, shelves of souvenir landmarks
// with Charminar at the centre as home, a globe on the nightstand, a backpack by the door.
// Play: pack the suitcase by dragging souvenirs into it. Charminar stays on the shelf.
//
// Room-local space: x in [-3, 3], back wall at z = -1.25, front edge z = 2.6.

import * as THREE from 'three';
import { clay, rb, sphere, cyl, contactPool } from './room.js';
import { snap } from './audio.js';
import { clamp, lerp } from './util.js';

const SAND = 0xe8d5b0, WOOD = 0xd9a86c, WOOD_DARK = 0xb8824a, INK = 0x2a2d36, WHITE = 0xfafafa, CREAM = 0xf6efe2;
const STONE = 0xd8cdb8, IRON = 0x6b5a4a, RED = 0xd64b5a, BRICK = 0xc9683f, GOLD = 0xe4b55a;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---- the souvenirs, each ~0.25 m tall on a little disc, built at the origin facing +z
function base(g, r = 0.09, col = WOOD_DARK) { const b = cyl(r, r * 1.05, 0.02, clay(col, 0.8), 24); b.position.y = 0.01; g.add(b); }
function eiffel() {
  const g = new THREE.Group(); base(g);
  const m = clay(IRON, 0.7);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = cyl(0.008, 0.012, 0.13, m, 8); leg.position.set(sx * 0.04, 0.085, sz * 0.04); leg.rotation.set(-sz * 0.42, 0, sx * 0.42); g.add(leg); }
  const p1 = rb(0.1, 0.012, 0.1, m, 0.003); p1.position.y = 0.14; g.add(p1);
  const mid = cyl(0.012, 0.03, 0.08, m, 4); mid.position.y = 0.185; mid.rotation.y = Math.PI / 4; g.add(mid);
  const p2 = rb(0.045, 0.01, 0.045, m, 0.002); p2.position.y = 0.225; g.add(p2);
  const top = cyl(0.004, 0.012, 0.06, m, 4); top.position.y = 0.255; top.rotation.y = Math.PI / 4; g.add(top);
  const tip = cyl(0.002, 0.004, 0.04, m, 6); tip.position.y = 0.3; g.add(tip);
  return g;
}
function colosseum() {
  const g = new THREE.Group(); base(g, 0.1);
  const m = clay(STONE, 0.9);
  const ring = cyl(0.085, 0.09, 0.09, m, 32); ring.position.y = 0.065; g.add(ring);
  const inner = cyl(0.06, 0.06, 0.092, clay(0xc4b89f, 0.95), 24); inner.position.y = 0.065; g.add(inner);
  // the broken side: a higher wall round two thirds, lower round the rest
  const high = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.09, 0.05, 32, 1, false, 0.6, Math.PI * 1.35), m); high.position.y = 0.135; high.castShadow = true; g.add(high);
  for (let i = 0; i < 14; i++) { const a = i * (Math.PI * 2 / 14); const arch = rb(0.016, 0.03, 0.01, clay(0x8f7f68, 0.9), 0.004); arch.position.set(Math.sin(a) * 0.088, 0.07, Math.cos(a) * 0.088); arch.rotation.y = a; g.add(arch); }
  return g;
}
function bigBen() {
  const g = new THREE.Group(); base(g, 0.07);
  const m = clay(0xcfb98a, 0.85);
  const tower = rb(0.06, 0.24, 0.06, m, 0.006); tower.position.y = 0.14; g.add(tower);
  const belfry = rb(0.07, 0.05, 0.07, m, 0.006); belfry.position.y = 0.275; g.add(belfry);
  const spire = cyl(0.002, 0.045, 0.07, clay(0x6b7a4a, 0.8), 4); spire.position.y = 0.335; spire.rotation.y = Math.PI / 4; g.add(spire);
  for (const r of [0, Math.PI / 2]) { const face = cyl(0.024, 0.024, 0.074, clay(WHITE, 0.6), 20); face.rotation.set(Math.PI / 2, 0, r); face.position.y = 0.23; g.add(face); }
  const hand = rb(0.003, 0.018, 0.002, clay(INK, 0.6), 0.001); hand.position.set(0, 0.238, 0.038); g.add(hand);
  return g;
}
function charminar() {
  const g = new THREE.Group(); base(g, 0.11, 0xf29a4a);
  const m = clay(0xe9c99a, 0.85), dark = clay(0xb88a5a, 0.9);
  const body = rb(0.13, 0.11, 0.13, m, 0.008); body.position.y = 0.075; g.add(body);
  for (const r of [0, Math.PI / 2]) { const arch = rb(0.045, 0.07, 0.134, dark, 0.02); arch.position.y = 0.05; arch.rotation.y = r; g.add(arch); }
  const gallery = rb(0.14, 0.02, 0.14, m, 0.004); gallery.position.y = 0.135; g.add(gallery);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const min = cyl(0.014, 0.017, 0.2, m, 12); min.position.set(sx * 0.055, 0.22, sz * 0.055); g.add(min);
    const ring = cyl(0.02, 0.02, 0.012, dark, 12); ring.position.set(sx * 0.055, 0.25, sz * 0.055); g.add(ring);
    const dome = sphere(0.018, m, 12); dome.position.set(sx * 0.055, 0.325, sz * 0.055); g.add(dome);
    const fin = cyl(0.002, 0.002, 0.02, clay(GOLD, 0.6), 6); fin.position.set(sx * 0.055, 0.35, sz * 0.055); g.add(fin);
  }
  return g;
}
function taj() {
  const g = new THREE.Group(); base(g, 0.11, STONE);
  const m = clay(WHITE, 0.7);
  const plinth = rb(0.2, 0.02, 0.2, m, 0.004); plinth.position.y = 0.03; g.add(plinth);
  const body = rb(0.12, 0.09, 0.12, m, 0.008); body.position.y = 0.085; g.add(body);
  for (const r of [0, Math.PI / 2]) { const iwan = rb(0.04, 0.06, 0.124, clay(0xd9d2c5, 0.9), 0.015); iwan.position.y = 0.07; iwan.rotation.y = r; g.add(iwan); }
  const drum = cyl(0.045, 0.045, 0.03, m, 20); drum.position.y = 0.145; g.add(drum);
  const dome = sphere(0.05, m, 20); dome.scale.set(1, 1.15, 1); dome.position.y = 0.195; g.add(dome);
  const fin = cyl(0.002, 0.004, 0.03, clay(GOLD, 0.6), 6); fin.position.y = 0.265; g.add(fin);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const d = sphere(0.018, m, 12); d.scale.set(1, 0.8, 1); d.position.set(sx * 0.05, 0.145, sz * 0.05); g.add(d); const min = cyl(0.007, 0.009, 0.15, m, 10); min.position.set(sx * 0.09, 0.115, sz * 0.09); g.add(min); const cap = sphere(0.01, m, 8); cap.position.set(sx * 0.09, 0.195, sz * 0.09); g.add(cap); }
  return g;
}
function goldenGate() {
  const g = new THREE.Group(); base(g, 0.1, 0x3aa7c9);
  const m = clay(0xd9663d, 0.7);
  const deck = rb(0.26, 0.01, 0.03, m, 0.002); deck.position.y = 0.09; g.add(deck);
  for (const s of [-1, 1]) {
    const tower = rb(0.016, 0.22, 0.03, m, 0.003); tower.position.set(s * 0.07, 0.11, 0); g.add(tower);
    for (const y of [0.13, 0.18]) { const bar = rb(0.016, 0.008, 0.034, m, 0.002); bar.position.set(s * 0.07, y, 0); g.add(bar); }
  }
  // the main cable: a shallow curve between the towers and down to the ends
  const pts = [new THREE.Vector3(-0.13, 0.095, 0), new THREE.Vector3(-0.07, 0.215, 0), new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(0.07, 0.215, 0), new THREE.Vector3(0.13, 0.095, 0)];
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.003, 6, false), m); cable.castShadow = true; g.add(cable);
  for (let i = -5; i <= 5; i++) { if (Math.abs(i) === 3) continue; const x = i * 0.023; const h = Math.abs(i) < 3 ? 0.025 + (3 - Math.abs(i)) * 0.03 * (Math.abs(i) / 3 + 0.3) : 0.05 + (5 - Math.abs(i)) * 0.03; const s = cyl(0.0015, 0.0015, h, m, 4); s.position.set(x, 0.095 + h / 2, 0); g.add(s); }
  return g;
}
function marinaBay() {
  const g = new THREE.Group(); base(g, 0.1);
  const m = clay(0xdfe6ef, 0.5);
  for (let i = -1; i <= 1; i++) { const t = rb(0.035, 0.2, 0.05, m, 0.004); t.position.set(i * 0.05, 0.11, 0); t.rotation.z = -0.06; g.add(t); }
  const park = rb(0.22, 0.014, 0.06, clay(0x8fc94b, 0.8), 0.006); park.position.set(0.02, 0.22, 0); g.add(park);
  const tree = sphere(0.012, clay(0x6faf3a, 0.8), 8); tree.position.set(0.1, 0.24, 0); g.add(tree);
  return g;
}
function watArun() {
  const g = new THREE.Group(); base(g, 0.1, STONE);
  const m = clay(0xece2cf, 0.8), gold = clay(GOLD, 0.6);
  const plat = rb(0.16, 0.03, 0.16, m, 0.005); plat.position.y = 0.035; g.add(plat);
  const prang = cyl(0.012, 0.05, 0.24, m, 10); prang.position.y = 0.17; g.add(prang);
  for (let i = 0; i < 4; i++) { const r = cyl(0.045 - i * 0.009, 0.05 - i * 0.009, 0.012, gold, 10); r.position.y = 0.08 + i * 0.045; g.add(r); }
  const tip = cyl(0.001, 0.008, 0.04, gold, 6); tip.position.y = 0.31; g.add(tip);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = cyl(0.006, 0.02, 0.1, m, 8); p.position.set(sx * 0.06, 0.1, sz * 0.06); g.add(p); }
  return g;
}
function matterhorn() {
  const g = new THREE.Group(); base(g, 0.11, 0x8fc94b);
  const rock = cyl(0.0, 0.09, 0.24, clay(0x8a8378, 0.95), 5); rock.position.y = 0.13; rock.rotation.y = 0.3; g.add(rock);
  const snow = cyl(0.0, 0.04, 0.1, clay(WHITE, 0.9), 5); snow.position.y = 0.2; snow.rotation.y = 0.3; g.add(snow);
  const hut = rb(0.04, 0.02, 0.03, clay(WOOD_DARK, 0.9), 0.003); hut.position.set(0.07, 0.03, 0.05); g.add(hut);
  const roof = cyl(0.0, 0.03, 0.02, clay(RED, 0.8), 4); roof.position.set(0.07, 0.05, 0.05); roof.rotation.y = Math.PI / 4; g.add(roof);
  return g;
}
function dubrovnik() {
  const g = new THREE.Group(); base(g, 0.11, 0x3aa7c9);
  const wall = clay(0xe3d6bb, 0.9), roof = clay(0xd1663a, 0.85);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 32), wall); ring.rotation.x = Math.PI / 2; ring.position.y = 0.035; ring.castShadow = true; g.add(ring);
  const tower = cyl(0.022, 0.024, 0.08, wall, 16); tower.position.set(0.07, 0.04, 0.03); g.add(tower);
  const cap = cyl(0.0, 0.026, 0.025, roof, 16); cap.position.set(0.07, 0.092, 0.03); g.add(cap);
  let seed = 3; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 9; i++) { const a = rnd() * Math.PI * 2, r = rnd() * 0.045; const h = rb(0.02, 0.02, 0.016, wall, 0.002); h.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r); h.rotation.y = rnd(); g.add(h); const rf = cyl(0.0, 0.014, 0.012, roof, 4); rf.position.set(Math.cos(a) * r, 0.046, Math.sin(a) * r); rf.rotation.y = h.rotation.y + Math.PI / 4; g.add(rf); }
  return g;
}

// the places on the map (lon, lat); Hyderabad is home
const HOME = [78.5, 17.4];
const PLACES = [[12.5, 41.9], [2.3, 48.9], [100.5, 13.7], [98.4, 7.9], [8.2, 46.8], [116.4, 39.9], [114.2, 22.3], [121.5, 25.0], [16.4, 43.5], [-0.1, 51.5], [-4.2, 56.5], [-122.3, 47.6], [-122.4, 37.8], [-118.2, 34.1], [-74.0, 40.7], [-77.0, 38.9], [-81.7, 41.5], [-87.6, 41.9], [-110.5, 44.4], [4.9, 52.4], [103.8, 1.3], [77.2, 28.6], [72.9, 19.1], [78.0, 27.2], [74.0, 15.3], [75.8, 26.9]];

export function build({ index = 4, accent = 0x3aa7c9 } = {}) {
  const g = new THREE.Group();
  const wood = clay(WOOD, 0.85), woodDark = clay(WOOD_DARK, 0.85), white = clay(WHITE, 0.7);

  // ---- the bed, against the back wall on the right, headboard to the wall
  const BED = { x: 1.55, z: -0.45, w: 1.9, d: 1.4, top: 0.5 };
  const frame = rb(BED.w, 0.22, BED.d, woodDark, 0.03); frame.position.set(BED.x, 0.3, BED.z); g.add(frame);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = rb(0.08, 0.2, 0.08, woodDark, 0.015); leg.position.set(BED.x + sx * (BED.w / 2 - 0.08), 0.1, BED.z + sz * (BED.d / 2 - 0.08)); g.add(leg); }
  const mattress = rb(BED.w - 0.1, 0.16, BED.d - 0.1, clay(0xf4ede0, 0.95), 0.05); mattress.position.set(BED.x, 0.44, BED.z); g.add(mattress);
  const duvet = rb(BED.w - 0.16, 0.08, BED.d - 0.5, clay(accent, 0.95), 0.04); duvet.position.set(BED.x, 0.54, BED.z + 0.16); g.add(duvet);
  const fold = rb(BED.w - 0.16, 0.05, 0.3, clay(0xf4ede0, 0.95), 0.02); fold.position.set(BED.x, 0.585, BED.z - 0.4); g.add(fold);
  const pillow = rb(0.6, 0.12, 0.38, clay(WHITE, 0.95), 0.05); pillow.position.set(BED.x - 0.45, 0.6, BED.z - 0.45); pillow.rotation.y = 0.05; g.add(pillow);
  const pillow2 = rb(0.6, 0.12, 0.38, clay(WHITE, 0.95), 0.05); pillow2.position.set(BED.x + 0.35, 0.6, BED.z - 0.45); pillow2.rotation.y = -0.08; g.add(pillow2);
  const head = rb(BED.w + 0.1, 0.9, 0.08, woodDark, 0.02); head.position.set(BED.x, 0.6, -1.19); g.add(head);
  const bedPool = contactPool(BED.w / 2 + 0.1, BED.d / 2 + 0.1, 0.3); bedPool.position.set(BED.x, 0.004, BED.z); g.add(bedPool);

  // ---- the suitcase, open on the bed, half packed
  const CASE = { x: 1.95, z: -0.15, w: 0.72, d: 0.5 };
  const suitcase = new THREE.Group(); suitcase.position.set(CASE.x, BED.top + 0.12, CASE.z); g.add(suitcase);
  const shell = clay(0x3a7fa3, 0.6);
  const tub = rb(CASE.w, 0.2, CASE.d, shell, 0.03); suitcase.add(tub);
  const liner = rb(CASE.w - 0.06, 0.19, CASE.d - 0.06, clay(0xf0e4cc, 0.95), 0.02); liner.position.y = 0.012; suitcase.add(liner);
  const lid = new THREE.Group(); lid.position.set(0, 0.1, -CASE.d / 2); lid.rotation.x = -1.95; suitcase.add(lid);
  const lidShell = rb(CASE.w, 0.09, CASE.d, shell, 0.03); lidShell.position.set(0, 0, CASE.d / 2); lid.add(lidShell);
  const lidLiner = rb(CASE.w - 0.06, 0.03, CASE.d - 0.06, clay(0xf0e4cc, 0.95), 0.01); lidLiner.position.set(0, 0.035, CASE.d / 2); lid.add(lidLiner);
  for (const s of [-1, 1]) { const strap = rb(0.03, 0.012, CASE.d - 0.1, clay(0x4a4f5c, 0.8), 0.004); strap.position.set(s * 0.18, 0.05, CASE.d / 2); lid.add(strap); }
  const handle = rb(0.2, 0.03, 0.04, clay(INK, 0.6), 0.012); handle.position.set(0, 0.0, CASE.d / 2 + 0.03); suitcase.add(handle);
  for (const s of [-1, 1]) { const wheel = cyl(0.025, 0.025, 0.02, clay(INK, 0.6), 12); wheel.rotation.x = Math.PI / 2; wheel.position.set(s * 0.3, -0.09, -CASE.d / 2 - 0.01); suitcase.add(wheel); }
  // folded clothes, packed on the left half; the right half waits for the souvenirs
  const stack = [[0xf2b45a, 0], [0xf4f0e6, 1], [0x4f6fa8, 2], [0xd64b5a, 3]];
  for (const [c, i] of stack) { const t = rb(0.26, 0.035, 0.36, clay(c, 0.95), 0.012); t.position.set(-0.18, 0.12 - 0.09 + i * 0.038, 0.0); t.rotation.y = (i % 2 ? 1 : -1) * 0.04; suitcase.add(t); }
  // boarding passes on the lid liner
  for (const [dx, r] of [[-0.08, 0.15], [0.06, -0.1]]) {
    const pass = rb(0.2, 0.004, 0.085, clay(CREAM, 0.95), 0.002); pass.position.set(dx, 0.055, CASE.d / 2 - 0.05); pass.rotation.y = r; lid.add(pass);
    const stripe = rb(0.2, 0.0045, 0.02, clay(accent, 0.9), 0.001); stripe.position.set(dx, 0.056, CASE.d / 2 - 0.05 - 0.03); stripe.rotation.y = r; lid.add(stripe);
  }

  // ---- the map on the wall above the bed: pins where I've been, string from home
  const map = new THREE.Group(); map.position.set(BED.x, 2.05, -1.2); g.add(map);
  const MAPW = 1.7, MAPH = 0.95;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(MAPW, MAPH), new THREE.MeshStandardMaterial({ map: mapTexture(), roughness: 0.95 })); paper.receiveShadow = true; map.add(paper);
  const mapFrame = rb(MAPW + 0.08, MAPH + 0.08, 0.03, woodDark, 0.01); mapFrame.position.z = -0.018; map.add(mapFrame);
  const toMap = ([lon, lat]) => new THREE.Vector3((lon / 180) * MAPW / 2, (lat / 90) * MAPH / 2 * 1.0, 0.012);
  const home = toMap(HOME);
  const pinMat = clay(RED, 0.5), homeMat = clay(0xf29a4a, 0.5), stringMat = clay(RED, 0.8);
  const pins = [];
  for (const p of PLACES) {
    const v = toMap(p);
    const pin = sphere(0.014, pinMat, 10); pin.position.copy(v); map.add(pin); pins.push(pin);
    const pts = [home.clone(), new THREE.Vector3((home.x + v.x) / 2, (home.y + v.y) / 2, 0.03), v.clone()];
    const str = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.0025, 4, false), stringMat); str.castShadow = false; map.add(str);
  }
  const homePin = sphere(0.022, homeMat, 12); homePin.position.copy(home); map.add(homePin);
  const homeNeedle = cyl(0.004, 0.004, 0.03, clay(INK, 0.6), 6); homeNeedle.rotation.x = Math.PI / 2; homeNeedle.position.set(home.x, home.y, 0.0); map.add(homeNeedle);

  // ---- shelves on the back wall, left, with the souvenirs. Charminar centre of the middle shelf.
  const SHELF = { x: -1.55, w: 2.2, ys: [0.95, 1.5, 2.05] };
  const BASE = 1.3;   // the souvenirs' resting scale: a third bigger than built, so they read from the room beat
  for (const y of SHELF.ys) {
    const sh = rb(SHELF.w, 0.04, 0.3, wood, 0.01); sh.position.set(SHELF.x, y, -1.1); g.add(sh);
    for (const s of [-1, 1]) { const br = rb(0.03, 0.12, 0.26, woodDark, 0.006); br.position.set(SHELF.x + s * (SHELF.w / 2 - 0.1), y - 0.08, -1.11); g.add(br); }
  }
  // [name, builder, shelf row, x offset along the shelf, hover label]
  const SOUVENIRS = [
    ['eiffel', eiffel, 2, -0.85, 'Paris'],
    ['bigben', bigBen, 2, -0.3, 'London'],
    ['marina', marinaBay, 2, 0.3, 'Singapore'],
    ['watarun', watArun, 2, 0.85, 'Bangkok'],
    ['taj', taj, 1, -0.75, 'Agra'],
    ['charminar', charminar, 1, 0.0, 'Hyderabad, home'],
    ['gate', goldenGate, 1, 0.78, 'San Francisco'],
    ['colosseum', colosseum, 0, -0.78, 'Rome'],
    ['matterhorn', matterhorn, 0, -0.2, 'Zermatt'],
    ['dubrovnik', dubrovnik, 0, 0.5, 'Dubrovnik'],
  ];
  const _bb = new THREE.Box3(), _sz = new THREE.Vector3(), _ct = new THREE.Vector3();
  const items = SOUVENIRS.map(([id, make, row, dx, label]) => {
    const mesh = make(); mesh.scale.setScalar(BASE);
    // an invisible, slightly padded box round each souvenir, so thin spires are easy to grab
    _bb.setFromObject(mesh); _bb.getSize(_sz); _bb.getCenter(_ct);
    const hitBox = new THREE.Mesh(new THREE.BoxGeometry(_sz.x + 0.06, _sz.y + 0.04, _sz.z + 0.06), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    hitBox.position.copy(_ct); hitBox.castShadow = hitBox.receiveShadow = false; mesh.add(hitBox);
    const homePos = new THREE.Vector3(SHELF.x + dx, SHELF.ys[row] + 0.02, -1.1);
    mesh.position.copy(homePos);
    mesh.rotation.y = (dx > 0 ? -1 : 1) * 0.15;
    g.add(mesh);
    return { id, mesh, home: homePos, homeRot: mesh.rotation.y, label, packed: false, target: null, targetScale: BASE, isHome: id === 'charminar' };
  });

  // ---- nightstand with the globe and the phone; a lamp on the wall above it
  const NS = { x: 0.3, z: -0.9 };
  const ns = rb(0.5, 0.55, 0.42, wood, 0.02); ns.position.set(NS.x, 0.275, NS.z); g.add(ns);
  const drawer = rb(0.4, 0.12, 0.01, woodDark, 0.005); drawer.position.set(NS.x, 0.38, NS.z + 0.215); g.add(drawer);
  const knob = sphere(0.015, clay(INK, 0.6), 8); knob.position.set(NS.x, 0.38, NS.z + 0.225); g.add(knob);
  const globe = new THREE.Group(); globe.position.set(NS.x - 0.08, 0.55 + 0.26, NS.z - 0.05); g.add(globe);
  const gBase = cyl(0.07, 0.08, 0.02, clay(INK, 0.6), 24); gBase.position.y = -0.25; globe.add(gBase);
  const gPost = cyl(0.01, 0.01, 0.12, clay(INK, 0.6), 8); gPost.position.y = -0.19; globe.add(gPost);
  const gArc = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.008, 8, 32, Math.PI), clay(INK, 0.6)); gArc.rotation.z = Math.PI / 2 - 0.4; gArc.rotation.y = 0; globe.add(gArc);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 24), new THREE.MeshStandardMaterial({ map: mapTexture(false), roughness: 0.8 })); ball.castShadow = true; ball.rotation.z = -0.4; globe.add(ball);
  const phone = rb(0.07, 0.008, 0.14, clay(INK, 0.5), 0.008); phone.position.set(NS.x + 0.14, 0.554, NS.z + 0.05); phone.rotation.y = -0.4; g.add(phone);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.125), new THREE.MeshStandardMaterial({ map: phoneTexture(), emissive: 0xffffff, emissiveMap: phoneTexture(), emissiveIntensity: 0.5, roughness: 0.4 }));
  screen.rotation.x = -Math.PI / 2; screen.rotation.z = -0.4; screen.position.set(NS.x + 0.14, 0.5585, NS.z + 0.05); g.add(screen);
  const sconcePlate = cyl(0.07, 0.07, 0.02, clay(INK, 0.6), 20); sconcePlate.rotation.x = Math.PI / 2; sconcePlate.position.set(NS.x, 1.82, -1.24); sconcePlate.castShadow = false; g.add(sconcePlate);
  const sconceArm = rb(0.05, 0.05, 0.16, clay(INK, 0.6), 0.015); sconceArm.position.set(NS.x, 1.82, -1.16); g.add(sconceArm);
  const sconce = cyl(0.06, 0.1, 0.12, clay(0xf2d38a, 0.8), 20); sconce.position.set(NS.x, 1.72, -1.09); g.add(sconce);
  const glow = new THREE.PointLight(0xffd9a0, 0.9, 3, 2); glow.position.set(NS.x, 1.6, -1.0); g.add(glow);

  // ---- a backpack by the door, a rug beside the bed, a hat on the headboard post
  const pack = new THREE.Group(); pack.position.set(2.55, 0, 1.3); pack.rotation.y = -0.6; g.add(pack);   // by the door, in the right wall
  const pBody = rb(0.32, 0.42, 0.2, clay(0x4f8f6f, 0.9), 0.07); pBody.position.y = 0.23; pBody.rotation.x = 0.12; pack.add(pBody);
  const pPocket = rb(0.24, 0.18, 0.08, clay(0x3f7a5c, 0.9), 0.04); pPocket.position.set(0, 0.15, 0.13); pPocket.rotation.x = 0.12; pack.add(pPocket);
  const pTop = rb(0.3, 0.1, 0.22, clay(0x3f7a5c, 0.9), 0.04); pTop.position.set(0, 0.46, -0.02); pack.add(pTop);
  const pHandle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 16, Math.PI), clay(INK, 0.7)); pHandle.position.set(0, 0.52, -0.02); pack.add(pHandle);
  for (const s of [-1, 1]) { const strap = rb(0.05, 0.3, 0.02, clay(INK, 0.8), 0.01); strap.position.set(s * 0.09, 0.26, -0.11); strap.rotation.x = -0.25; pack.add(strap); }
  pack.add(contactPool(0.22, 0.18, 0.3));
  const rugMat = clay(0xffffff, 0.95); rugMat.map = runnerTexture();
  const rug = rb(1.3, 0.025, 0.7, rugMat, 0.01); rug.position.set(BED.x - 0.2, 0.0125, BED.z + BED.d / 2 + 0.5); rug.castShadow = false; g.add(rug);
  // the sun hat sits on the floor by the backpack, ready to go
  const hat = new THREE.Group(); hat.position.set(2.15, 0, 1.7); hat.rotation.y = 0.4; g.add(hat);
  const crown = cyl(0.11, 0.12, 0.08, clay(0xe8c9a0, 0.9), 24); crown.position.y = 0.05; hat.add(crown);
  const brim = cyl(0.19, 0.19, 0.012, clay(0xe8c9a0, 0.9), 28); brim.position.y = 0.012; hat.add(brim);
  const band = cyl(0.115, 0.115, 0.025, clay(INK, 0.8), 24); band.position.y = 0.03; hat.add(band);
  hat.add(contactPool(0.22, 0.22, 0.25));
  const post = rb(0.06, 1.1, 0.06, woodDark, 0.01); post.position.set(BED.x + BED.w / 2 + 0.02, 0.55, -1.19); g.add(post);
  const post2 = rb(0.06, 1.1, 0.06, woodDark, 0.01); post2.position.set(BED.x - BED.w / 2 - 0.02, 0.55, -1.19); g.add(post2);

  // ---- play: pack the suitcase
  let playing = false;
  const ray = new THREE.Raycaster();
  const carryPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  let held = null, hot = null, lastT = 0;
  const pickables = items.map((it) => it.mesh);
  function pick(worldRay) {
    ray.ray.copy(worldRay);
    const hits = ray.intersectObjects(pickables, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !pickables.includes(o)) o = o.parent;
    return items.find((it) => it.mesh === o) ?? null;
  }
  // slots in the right half of the suitcase, in local suitcase space, filled in order
  const SLOTS = [[0.12, -0.12], [0.26, -0.12], [0.12, 0.1], [0.26, 0.1], [0.19, 0.0], [0.05, 0.0]];
  const packedOrder = [];
  const _w = new THREE.Vector3();
  function sendHome(it) { it.target = it.home.clone(); it.targetRot = it.homeRot; it.targetScale = BASE; it.packed = false; const i = packedOrder.indexOf(it); if (i >= 0) packedOrder.splice(i, 1); }
  function packItem(it) {
    const slot = SLOTS[Math.min(packedOrder.length, SLOTS.length - 1)];
    packedOrder.push(it);
    it.packed = true;
    it.target = new THREE.Vector3(CASE.x + slot[0], BED.top + 0.12 + 0.02, CASE.z + slot[1]);
    it.targetRot = (Math.random() - 0.5) * 0.6;
    it.targetScale = 0.62 * BASE;
  }
  const overCase = (v) => Math.abs(v.x - CASE.x) < CASE.w / 2 + 0.1 && Math.abs(v.z - CASE.z) < CASE.d / 2 + 0.15;
  const hint = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.008, 6, 48), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.5, depthWrite: false }));
  hint.rotation.x = -Math.PI / 2; hint.visible = false; g.add(hint);
  const caseGlow = new THREE.Mesh(new THREE.PlaneGeometry(CASE.w + 0.2, CASE.d + 0.3), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.0, depthWrite: false }));
  caseGlow.rotation.x = -Math.PI / 2; caseGlow.position.set(CASE.x, BED.top + 0.12 + 0.11, CASE.z); g.add(caseGlow);

  const play = {
    get dragging() { return !!held; },
    anchor: [CASE.x, BED.top + 0.45, CASE.z + 0.2],
    enter() {
      playing = true; hot = null;
      carryPlane.constant = -(g.getWorldPosition(_w).y + 1.05);
      return { modes: [], mode: 'pack' };
    },
    exit() { playing = false; held = null; hot = null; hint.visible = false; caseGlow.material.opacity = 0; for (const it of items) sendHome(it); },
    setMode() {},
    camera() { return { pos: [0.5, 3.0, 6.6], look: [-0.1, 1.15, -0.4], orbit: true }; },
    hover(worldRay) { hot = held ? null : pick(worldRay); return !!hot; },
    down(worldRay) {
      const it = pick(worldRay) ?? hot;
      if (!it) return false;
      held = it; it.target = null;
      if (it.packed) { it.packed = false; const i = packedOrder.indexOf(it); if (i >= 0) packedOrder.splice(i, 1); }
      return true;
    },
    move(worldRay) {
      if (!held || !worldRay.intersectPlane(carryPlane, hit)) return;
      g.worldToLocal(hit);
      held.mesh.position.set(clamp(hit.x, -2.9, 2.9), 1.05, clamp(hit.z, -1.0, 2.3));
      held.mesh.scale.setScalar(lerp(held.mesh.scale.x, 0.85 * BASE, 0.3));
      caseGlow.material.opacity = overCase(held.mesh.position) ? 0.28 : 0.1;
    },
    up() {
      if (!held) return;
      const it = held; held = null;
      caseGlow.material.opacity = 0;
      if (overCase(it.mesh.position) && !it.isHome) { packItem(it); snap({ pitch: 1.2, volume: 0.3 }); }
      else { sendHome(it); snap({ pitch: it.isHome ? 0.7 : 0.9, volume: 0.25 }); }
    },
  };

  return {
    group: g,
    __items: items,         // for the review harness
    // sitting on the edge of the bed by the suitcase, turned to the viewer, hands busy
    spot: { x: 1.0, y: BED.top + 0.07 - 0.53, z: 0.22, ry: 0.25, mode: 'sit', type: 0 },
    camera: { pos: [1.4, 3.3, 8.2], look: [-0.1, 0.95, -0.1] },
    play,
    update(t, pointer, local = 0) {
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
      const k = 1 - Math.exp(-9 * dt);          // time-based ease, so flights take the same ~0.5 s at any frame rate
      // the globe turns slowly; pins on the map glow in turn
      ball.rotation.y = t * 0.15;
      pins.forEach((p, i) => { const q = 0.5 + 0.5 * Math.sin(t * 1.2 - i * 0.45); p.scale.setScalar(0.85 + q * 0.4); });
      // souvenirs fly to where they are sent, with a little arc
      for (const it of items) {
        if (!it.target) continue;
        const m = it.mesh;
        const d = m.position.distanceTo(it.target);
        m.position.lerp(it.target, k);
        m.position.y += Math.min(d, 0.4) * k * 0.7;
        m.rotation.y = lerp(m.rotation.y, it.targetRot, k);
        m.scale.setScalar(lerp(m.scale.x, it.targetScale, k));
        if (d < 0.004) { m.position.copy(it.target); m.scale.setScalar(it.targetScale); it.target = null; }
      }
      if (playing) {
        const h = hot && !held ? hot : null;
        hint.visible = !!h;
        if (h) { hint.position.set(h.mesh.position.x, h.mesh.position.y + 0.005, h.mesh.position.z); }
        for (const it of items) if (!it.target && it !== held) it.mesh.position.y = lerp(it.mesh.position.y, (it.packed ? BED.top + 0.14 : it.home.y) + (it === hot ? 0.03 : 0), k);
      }
    },
    dispose() { paper.material.map.dispose(); ball.material.map.dispose(); screen.material.map.dispose(); rugMat.map.dispose(); },
  };
}

/** The world map: cream paper, sand continents, a faint graticule. Pins are 3D, not drawn. */
let _mapPins = null, _mapPlain = null;
function mapTexture(withGrid = true) {
  if (withGrid && _mapPins) return _mapPins;
  if (!withGrid && _mapPlain) return _mapPlain;
  const W = 1440, H = 720;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = withGrid ? '#f3ead6' : '#8fc3e3'; x.fillRect(0, 0, W, H);
  if (withGrid) { x.strokeStyle = 'rgba(58,167,201,0.18)'; x.lineWidth = 1; for (let i = 0; i <= 12; i++) { x.beginPath(); x.moveTo(i * W / 12, 0); x.lineTo(i * W / 12, H); x.stroke(); } for (let j = 0; j <= 6; j++) { x.beginPath(); x.moveTo(0, j * H / 6); x.lineTo(W, j * H / 6); x.stroke(); } }
  const P = (lon, lat) => [(lon + 180) / 360 * W, (90 - lat) / 180 * H];
  const land = [
    [[-168, 66], [-140, 70], [-95, 72], [-60, 60], [-55, 47], [-75, 35], [-82, 25], [-97, 20], [-105, 22], [-118, 32], [-125, 48], [-150, 60]],
    [[-80, 10], [-62, 10], [-50, 0], [-35, -6], [-40, -22], [-48, -28], [-58, -38], [-68, -52], [-74, -45], [-78, -20], [-80, -5]],
    [[-10, 36], [-9, 43], [-5, 48], [0, 51], [8, 54], [10, 58], [20, 60], [30, 70], [40, 68], [45, 55], [40, 45], [30, 40], [25, 36], [15, 38], [0, 37]],
    [[-17, 15], [-5, 35], [10, 37], [32, 31], [43, 12], [51, 12], [40, -5], [35, -25], [28, -34], [18, -34], [12, -15], [8, 5], [-8, 5]],
    [[30, 70], [60, 75], [100, 77], [140, 72], [180, 66], [160, 60], [135, 45], [122, 30], [110, 20], [105, 10], [100, 5], [95, 15], [80, 8], [72, 20], [60, 25], [50, 28], [45, 40], [40, 45], [45, 55], [40, 68]],
    [[114, -22], [130, -12], [142, -11], [152, -25], [150, -37], [140, -38], [130, -32], [115, -34]],
    [[-45, 60], [-20, 70], [-35, 83], [-70, 78], [-55, 65]],
    [[-5, 50], [1, 52], [-2, 58], [-6, 56]],
    [[130, 32], [140, 36], [142, 42], [135, 35]],
  ];
  x.fillStyle = withGrid ? '#dcc69a' : '#8fc073';
  x.strokeStyle = withGrid ? '#b8a070' : '#6faf5a'; x.lineWidth = 3; x.lineJoin = 'round';
  for (const poly of land) {
    x.beginPath();
    poly.forEach(([lon, lat], i) => { const [px, py] = P(lon, lat); i ? x.lineTo(px, py) : x.moveTo(px, py); });
    x.closePath(); x.fill(); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (withGrid) _mapPins = t; else _mapPlain = t;
  return t;
}

/** The phone on the nightstand: a trip planner open, a route on a map and a card. No name. */
let _phone = null;
function phoneTexture() {
  if (_phone) return _phone;
  const W = 240, H = 500;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#eef4ee'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#cfe3cf'; for (const [cx, cy, r] of [[60, 120, 70], [180, 90, 50], [150, 230, 80], [40, 300, 60]]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
  x.strokeStyle = '#3aa7c9'; x.lineWidth = 6; x.setLineDash([12, 8]); x.beginPath(); x.moveTo(50, 110); x.lineTo(110, 150); x.lineTo(130, 230); x.lineTo(190, 280); x.stroke(); x.setLineDash([]);
  for (const [cx, cy] of [[50, 110], [130, 230], [190, 280]]) { x.fillStyle = '#d64b5a'; x.beginPath(); x.arc(cx, cy, 9, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(14, 340, W - 28, 140, 18); x.fill();
  x.fillStyle = '#1c2340'; x.beginPath(); x.roundRect(30, 360, 120, 14, 7); x.fill();
  x.fillStyle = '#c9d3e2'; for (let i = 0; i < 3; i++) { x.beginPath(); x.roundRect(30, 390 + i * 24, 150 - i * 30, 10, 5); x.fill(); }
  x.fillStyle = '#f29a4a'; x.beginPath(); x.roundRect(W - 90, 430, 60, 30, 15); x.fill();
  _phone = new THREE.CanvasTexture(c);
  _phone.colorSpace = THREE.SRGBColorSpace;
  return _phone;
}

/** A striped runner beside the bed. */
function runnerTexture() {
  const W = 1024, H = 560;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#efe3cc'; x.fillRect(0, 0, W, H);
  const cols = ['#3aa7c9', '#e8d5b0', '#f29a4a', '#e8d5b0', '#1c2340', '#e8d5b0'];
  for (let i = 0; i < 12; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(60 + i * 76, 50, 40, H - 100); }
  x.strokeStyle = 'rgba(120,70,20,0.08)'; x.lineWidth = 1;
  for (let y = 0; y < H; y += 4) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
