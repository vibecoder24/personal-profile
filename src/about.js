// The reading corner: an armchair under an arc lamp, a wall of books, and a low
// table with the toolkit laid out: a wire cube (3D), a spec sheet (product), a chip
// (where it started), a book (the MBA), a mug of chai. A cat has the chair. Play:
// hover a thing on the table and a label says what it is.

import * as THREE from 'three';
import { clay, rb, sphere, cyl, capsule, contactPool } from './room.js';
import { lerp } from './util.js';

const WOOD = 0xd9a86c, WOOD_DARK = 0xa8703f, INK = 0x2a2d36, CREAM = 0xf6efe2, BRASS = 0xd9b25a, NAVY = 0x1c2340;
const BOOK_COLOURS = [0xd64b5a, 0x4f6fa8, 0xf2b45a, 0x3f7a5c, 0xf4f0e6, 0x8fb3d9, 0xe0842f, 0x6b5a4a, 0xc9683f, 0x9bbf8a];

export function build({ index = 5, accent = 0xf2a54a } = {}) {
  const g = new THREE.Group();
  const wood = clay(WOOD, 0.85), woodDark = clay(WOOD_DARK, 0.85), ink = clay(INK, 0.7), brass = clay(BRASS, 0.45);
  let seed = 41; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

  // ---- the wall of books: a tall case on the right of the back wall, five shelves
  const CASE = { x: 1.45, w: 2.7, h: 3.0, d: 0.34, z: -1.07 };
  for (const s of [-1, 1]) { const side = rb(0.05, CASE.h, CASE.d, wood, 0.01); side.position.set(CASE.x + s * (CASE.w / 2 - 0.025), CASE.h / 2, CASE.z); g.add(side); }
  const caseTop = rb(CASE.w, 0.05, CASE.d, wood, 0.01); caseTop.position.set(CASE.x, CASE.h - 0.025, CASE.z); g.add(caseTop);
  const caseBack = rb(CASE.w, CASE.h, 0.02, clay(0xe8d9bf, 0.95), 0.005); caseBack.position.set(CASE.x, CASE.h / 2, CASE.z - CASE.d / 2 + 0.01); caseBack.castShadow = false; g.add(caseBack);
  const shelfYs = [0.06, 0.66, 1.26, 1.86, 2.46];
  for (const y of shelfYs) { const sh = rb(CASE.w - 0.1, 0.04, CASE.d - 0.02, wood, 0.008); sh.position.set(CASE.x, y, CASE.z); g.add(sh); }
  for (const [i, y] of shelfYs.entries()) {
    let x = CASE.x - CASE.w / 2 + 0.1;
    const gapAt = Math.floor(rnd() * 3) + 2;
    for (let n = 0; x < CASE.x + CASE.w / 2 - 0.12; n++) {
      if (n === gapAt && i !== 0) { x += 0.45; continue; }
      const w = 0.035 + rnd() * 0.04, h = 0.26 + rnd() * 0.16;
      const b = rb(w, h, 0.22 + rnd() * 0.06, clay(BOOK_COLOURS[Math.floor(rnd() * BOOK_COLOURS.length)], 0.9), 0.006);
      b.position.set(x + w / 2, y + 0.02 + h / 2, CASE.z + 0.02);
      if (rnd() > 0.85) { b.rotation.z = -0.18; b.position.y -= 0.01; }
      g.add(b); x += w + 0.004;
    }
  }
  // a few objects in the gaps: a small plant, a framed picture, a stack of lying books
  const sp = cyl(0.06, 0.05, 0.09, clay(0xd9a07a, 0.9), 14); sp.position.set(CASE.x + 0.55, 1.93, CASE.z); g.add(sp);
  for (let i = 0; i < 4; i++) { const leaf = sphere(0.045, clay(0x5f9c4a, 0.9), 10); leaf.scale.set(1, 0.5, 1); leaf.position.set(CASE.x + 0.55 + Math.cos(i * 1.6) * 0.05, 2.0, CASE.z + Math.sin(i * 1.6) * 0.05); g.add(leaf); }
  const pic = rb(0.2, 0.16, 0.015, ink, 0.004); pic.position.set(CASE.x - 0.7, 1.4, CASE.z + 0.02); pic.rotation.y = 0.15; g.add(pic);
  const picIn = rb(0.16, 0.12, 0.017, clay(0xe8a86a, 0.9), 0.003); picIn.position.copy(pic.position); picIn.rotation.copy(pic.rotation); g.add(picIn);
  for (let i = 0; i < 3; i++) { const lb = rb(0.22, 0.035, 0.18, clay(BOOK_COLOURS[i + 2], 0.9), 0.006); lb.position.set(CASE.x + 0.1 + i * 0.01, 0.71 + i * 0.037, CASE.z); lb.rotation.y = (i - 1) * 0.1; g.add(lb); }

  // ---- the armchair, a round tub in the accent, angled to the room, a cat asleep in it
  const CHAIR = { x: -1.1, z: 0.1, ry: 0.55 };
  const chair = new THREE.Group(); chair.position.set(CHAIR.x, 0, CHAIR.z); chair.rotation.y = CHAIR.ry; g.add(chair);
  const fab = clay(accent, 0.95);
  const seat = cyl(0.42, 0.4, 0.38, fab, 32); seat.position.y = 0.26; chair.add(seat);
  const cushion = cyl(0.36, 0.36, 0.1, clay(0xf7dcae, 0.95), 32); cushion.position.y = 0.49; chair.add(cushion);
  // the back: a thick curved band round the rear half, capped on top, so it reads as a tub chair
  const backMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.95, side: THREE.DoubleSide });
  const T0 = Math.PI * 0.55, TL = Math.PI * 0.9;
  for (const r of [0.46, 0.36]) { const band = new THREE.Mesh(new THREE.CylinderGeometry(r, r - 0.02, 0.46, 32, 1, true, T0, TL), backMat); band.position.y = 0.68; band.castShadow = r > 0.4; chair.add(band); }
  const roll = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.052, 10, 48, TL), fab); roll.rotation.x = -Math.PI / 2; roll.rotation.z = T0 - Math.PI / 2; roll.position.y = 0.91; chair.add(roll);   // the padded top edge
  for (const a of [T0, T0 + TL]) { const end = rb(0.1, 0.46, 0.03, fab, 0.012); end.position.set(Math.sin(a) * 0.41, 0.68, Math.cos(a) * 0.41); end.rotation.y = a; chair.add(end); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const leg = cyl(0.025, 0.03, 0.1, woodDark, 8); leg.position.set(Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3); chair.add(leg); }
  const throwB = rb(0.34, 0.035, 0.3, clay(0x9bbf8a, 1), 0.015); throwB.position.set(0.26, 0.545, 0.12); throwB.rotation.set(0.05, 0.25, -0.1); chair.add(throwB);   // folded on the seat edge
  chair.add(contactPool(0.5, 0.5, 0.32));
  const cat = new THREE.Group(); cat.position.set(-0.04, 0.55, 0.02); cat.rotation.y = -1.3; chair.add(cat);   // head toward the room
  const fur = clay(0xe09a4a, 0.95), furDark = clay(0xc77f36, 0.95);
  const catBody = sphere(0.19, fur, 20); catBody.scale.set(1.25, 0.6, 0.95); catBody.position.y = 0.1; cat.add(catBody);
  const catHead = sphere(0.1, fur, 18); catHead.position.set(0.2, 0.15, 0.03); cat.add(catHead);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.06, 8), furDark); ear.position.set(0.21 + s * 0.0, 0.24, 0.03 + s * 0.06); ear.rotation.z = -0.3; cat.add(ear); }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 20, Math.PI * 1.2), furDark); tail.position.set(-0.18, 0.1, 0.0); tail.rotation.x = Math.PI / 2; tail.rotation.z = 0.4; cat.add(tail);
  for (let i = 0; i < 3; i++) { const stripe = rb(0.03, 0.03, 0.16, furDark, 0.01); stripe.position.set(-0.08 + i * 0.09, 0.2, 0); cat.add(stripe); }
  for (const s of [-1, 1]) { const eye = rb(0.012, 0.004, 0.025, ink, 0.002); eye.position.set(0.29, 0.16, 0.03 + s * 0.04); eye.rotation.x = 0.3; cat.add(eye); }
  const nose = sphere(0.012, clay(0xe08a8a, 0.6), 8); nose.position.set(0.3, 0.13, 0.03); cat.add(nose);

  // ---- the arc lamp over the chair
  const lamp = new THREE.Group(); lamp.position.set(-2.4, 0, -0.75); lamp.rotation.y = -0.5; g.add(lamp);
  const lampBase = cyl(0.25, 0.27, 0.06, clay(0x2a2d36, 0.6), 28); lampBase.position.y = 0.03; lamp.add(lampBase);
  const stem = cyl(0.018, 0.018, 1.1, brass, 10); stem.position.y = 0.55; lamp.add(stem);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.018, 8, 48, Math.PI / 2), brass); arc.position.set(1.2, 1.1, 0); arc.rotation.z = Math.PI / 2; lamp.add(arc);
  const shade = cyl(0.11, 0.22, 0.26, clay(CREAM, 0.9), 28); shade.position.set(1.2, 2.15, 0); lamp.add(shade);   // narrow at the top, bell below
  const glow = new THREE.PointLight(0xffdfb0, 1.3, 4.5, 2); glow.position.set(1.2, 2.0, 0); lamp.add(glow);

  // ---- the low table with the toolkit
  const TABLE = { x: 0.35, z: 1.0 };
  const top = cyl(0.55, 0.55, 0.05, woodDark, 40); top.position.set(TABLE.x, 0.4, TABLE.z); g.add(top);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; const leg = cyl(0.025, 0.03, 0.38, woodDark, 10); leg.position.set(TABLE.x + Math.cos(a) * 0.38, 0.19, TABLE.z + Math.sin(a) * 0.38); leg.rotation.set(Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18); g.add(leg); }
  g.add(contactPool(0.6, 0.6, 0.3)).position.set(TABLE.x, 0.004, TABLE.z);
  const TY = 0.425;
  const items = [];
  const item = (grp, label, hit) => { grp.add(hit); hit.castShadow = hit.receiveShadow = false; g.add(grp); items.push({ group: grp, label, hit, lift: 0, y0: grp.position.y }); return grp; };
  const hitBox = (w, h, d, y = h / 2) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.position.y = y; return m; };
  // the wire cube
  const cube = new THREE.Group(); cube.position.set(TABLE.x - 0.22, TY + 0.1, TABLE.z - 0.12); cube.rotation.y = 0.5;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.17, 0.17, 0.17)), new THREE.LineBasicMaterial({ color: NAVY })); cube.add(edges);
  for (const [sx, sy, sz] of [[-1, -1, -1], [1, -1, -1], [-1, 1, -1], [1, 1, -1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]]) { const v = sphere(0.012, clay(NAVY, 0.6), 8); v.position.set(sx * 0.085, sy * 0.085, sz * 0.085); cube.add(v); }
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshStandardMaterial({ color: 0x3f7ee8, transparent: true, opacity: 0.25, side: THREE.DoubleSide, roughness: 0.3 })); face.position.z = 0.085; cube.add(face);
  item(cube, '3D: Three.js, WebGL, real-time rendering', hitBox(0.24, 0.24, 0.24, 0));
  // the spec sheet
  const sheet = new THREE.Group(); sheet.position.set(TABLE.x + 0.12, TY, TABLE.z - 0.2); sheet.rotation.y = -0.25;
  const paper = rb(0.26, 0.006, 0.34, clay(0xfbfaf6, 0.95), 0.002); sheet.add(paper);
  for (let i = 0; i < 7; i++) { const line = rb(i === 0 ? 0.14 : 0.2 - (i % 3) * 0.03, 0.007, 0.012, clay(i === 0 ? INK : 0x9a949c, 0.9), 0.002); line.position.set(-0.03 + (i === 0 ? -0.03 : 0), 0.004, -0.13 + i * 0.038); sheet.add(line); }
  const tick = rb(0.03, 0.008, 0.03, clay(accent, 0.8), 0.004); tick.position.set(0.09, 0.004, -0.13); sheet.add(tick);
  const pen = capsule(0.007, 0.13, clay(NAVY, 0.5)); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.5; pen.position.set(0.1, 0.012, 0.1); sheet.add(pen);
  item(sheet, 'Product: specs, roadmaps, pricing, metrics', hitBox(0.3, 0.08, 0.38, 0.02));
  // the chip
  const chip = new THREE.Group(); chip.position.set(TABLE.x - 0.05, TY, TABLE.z + 0.22); chip.rotation.y = 0.3;
  const die = rb(0.13, 0.025, 0.13, ink, 0.006); die.position.y = 0.02; chip.add(die);
  const mark = rb(0.05, 0.027, 0.05, clay(0x3f4552, 0.6), 0.003); mark.position.set(-0.02, 0.02, -0.02); chip.add(mark);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const pin = rb(0.008, 0.012, 0.02, brass, 0.002); pin.position.set(-0.054 + i * 0.018, 0.01, s * 0.075); chip.add(pin); const pin2 = rb(0.02, 0.012, 0.008, brass, 0.002); pin2.position.set(s * 0.075, 0.01, -0.054 + i * 0.018); chip.add(pin2); }
  item(chip, 'Where it started: a semiconductor company', hitBox(0.22, 0.08, 0.22, 0.02));
  // the book
  const book = new THREE.Group(); book.position.set(TABLE.x + 0.3, TY, TABLE.z + 0.12); book.rotation.y = 0.15;
  const cover = rb(0.2, 0.05, 0.27, clay(0x3f7a5c, 0.9), 0.006); cover.position.y = 0.025; book.add(cover);
  const pages = rb(0.19, 0.04, 0.26, clay(0xfbfaf6, 0.95), 0.003); pages.position.set(0.008, 0.025, 0); book.add(pages);
  const spine = rb(0.02, 0.052, 0.27, clay(0x2f5f48, 0.9), 0.005); spine.position.set(-0.1, 0.026, 0); book.add(spine);
  const bookmark = rb(0.02, 0.003, 0.1, clay(accent, 0.8), 0.001); bookmark.position.set(0.03, 0.052, 0.17); book.add(bookmark);
  item(book, 'The MBA, and the switch to deciding what gets built', hitBox(0.26, 0.1, 0.32, 0.03));
  // the chai
  const mug = new THREE.Group(); mug.position.set(TABLE.x + 0.2, TY, TABLE.z - 0.42 + 0.1);
  const cup = cyl(0.045, 0.04, 0.09, clay(0xf4f0e6, 0.6), 20); cup.position.y = 0.045; mug.add(cup);
  const chai = cyl(0.04, 0.04, 0.01, clay(0xb77b4a, 0.5), 20); chai.position.y = 0.088; mug.add(chai);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16, Math.PI), clay(0xf4f0e6, 0.6)); handle.position.set(0.045, 0.045, 0); handle.rotation.z = -Math.PI / 2; mug.add(handle);
  const steam = []; for (let i = 0; i < 3; i++) { const s = sphere(0.012 + i * 0.004, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 1 }), 8); s.position.set(0, 0.12 + i * 0.04, 0); s.castShadow = false; mug.add(s); steam.push(s); }
  item(mug, 'Chai. Always chai.', hitBox(0.14, 0.14, 0.14, 0.06));

  // ---- the rug, a side stack of books with glasses on top, a small plant by the case
  const rug = cyl(1.4, 1.4, 0.03, clay(0xf1e1cc, 1), 56); rug.scale.z = 0.75; rug.position.set(-0.3, 0.015, 0.7); rug.castShadow = false; g.add(rug);
  const rugRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 6, 56), clay(0x9bbf8a, 1)); rugRing.rotation.x = -Math.PI / 2; rugRing.scale.set(1, 0.75, 0.3); rugRing.position.set(-0.3, 0.035, 0.7); rugRing.castShadow = false; g.add(rugRing);
  for (let i = 0; i < 4; i++) { const b = rb(0.28, 0.05, 0.2, clay(BOOK_COLOURS[(i * 3) % BOOK_COLOURS.length], 0.9), 0.008); b.position.set(-2.0, 0.025 + i * 0.052, 1.3); b.rotation.y = (i % 2 ? 1 : -1) * 0.15; g.add(b); }
  const glasses = new THREE.Group(); glasses.position.set(-2.0, 0.24, 1.3); glasses.rotation.y = 0.3; g.add(glasses);
  for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 6, 20), ink); ring.rotation.x = Math.PI / 2; ring.position.x = s * 0.036; glasses.add(ring); }
  const bridge = rb(0.012, 0.004, 0.004, ink, 0.001); glasses.add(bridge);
  g.add(contactPool(0.2, 0.16, 0.3)).position.set(-2.0, 0.004, 1.3);
  const bigPot = cyl(0.2, 0.16, 0.36, clay(0xd9a07a, 0.9), 24); bigPot.position.set(2.6, 0.18, 0.6); g.add(bigPot);
  for (let i = 0; i < 9; i++) { const a = i * 0.7, h = 0.4 + (i % 3) * 0.2; const blade = capsule(0.025, h, clay(i % 2 ? 0x5f9c4a : 0x4f8a3f, 0.9)); blade.position.set(2.6 + Math.cos(a) * 0.08, 0.36 + h / 2, 0.6 + Math.sin(a) * 0.08); blade.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); g.add(blade); }
  g.add(contactPool(0.26, 0.26, 0.3)).position.set(2.6, 0.004, 0.6);

  // ---- play: hover the toolkit, a label floats up
  let playing = false, hot = null;
  const ray = new THREE.Raycaster();
  const label = makeLabel();
  g.add(label.sprite);
  const hits = items.map((it) => it.hit);
  function pick(worldRay) {
    ray.ray.copy(worldRay);
    const h = ray.intersectObjects(hits, false);
    if (!h.length) return null;
    return items.find((it) => it.hit === h[0].object) ?? null;
  }
  const play = {
    get dragging() { return false; },
    anchor: [TABLE.x, 1.4, TABLE.z],
    enter() { playing = true; hot = null; return { modes: [], mode: 'look' }; },
    exit() { playing = false; hot = null; label.sprite.visible = false; },
    setMode() {},
    camera() { return { pos: [0.3, 2.0, 4.4], look: [-0.2, 0.75, 0.4], orbit: true }; },
    hover(worldRay) { hot = pick(worldRay); return !!hot; },
    down(worldRay) { const it = pick(worldRay); if (it) { hot = it; return true; } return false; },
    move() {},
    up() {},
  };

  return {
    group: g,
    spot: { x: -1.1, z: 0.1, ry: 0.55, mode: 'sit' },
    play,
    update(t) {
      // the cat breathes; the chai steams
      catBody.scale.y = 0.6 + Math.sin(t * 1.6) * 0.02;
      steam.forEach((s, i) => { s.position.y = 0.12 + i * 0.04 + ((t * 0.25 + i * 0.3) % 1) * 0.08; s.material.opacity = 0.35 * (1 - ((t * 0.25 + i * 0.3) % 1)); s.position.x = Math.sin(t * 2 + i) * 0.008; });
      glow.intensity = 1.3 + Math.sin(t * 0.9) * 0.04;
      for (const it of items) {
        it.lift = lerp(it.lift, playing && it === hot ? 1 : 0, 0.15);
        it.group.position.y = it.y0 + it.lift * 0.05;
      }
      if (hot && playing) {
        label.set(hot.label);
        label.sprite.position.set(hot.group.position.x, hot.group.position.y + 0.42, hot.group.position.z);
        label.sprite.visible = true;
      } else label.sprite.visible = false;
    },
    dispose() { label.dispose(); },
  };
}

/** A small rounded label that always faces the camera. */
function makeLabel() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.renderOrder = 10; sprite.visible = false;
  let last = '';
  return {
    sprite,
    set(text) {
      if (text === last) return; last = text;
      x.clearRect(0, 0, c.width, c.height);
      x.font = '600 44px "Plus Jakarta Sans", system-ui, sans-serif';
      const w = Math.min(c.width - 20, x.measureText(text).width + 64);
      x.fillStyle = 'rgba(28,35,64,0.92)'; x.beginPath(); x.roundRect((c.width - w) / 2, 24, w, 80, 40); x.fill();
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, 64);
      tex.needsUpdate = true;
      sprite.scale.set(1.6, 0.2, 1);
    },
    dispose() { tex.dispose(); },
  };
}
