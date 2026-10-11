// The room under renovation: the Zermit room. One wall stripped to studs with a
// stack of drywall waiting, a step ladder, paint half-way up the other wall, a
// sawhorse with tools and a hard hat, a wheelbarrow of rubble, a drop cloth, a work
// light, and a rolled plan on the floor. Nothing on the walls says Zermit: the
// permit story is in the card. Play: drag drywall sheets onto the studs, click the
// rolled plan to see what is being built.

import * as THREE from 'three';
import { clay, rb, sphere, cyl, capsule, contactPool } from './room.js';
import { snap } from './audio.js';
import { clamp, lerp } from './util.js';

const WOOD = 0xd9a86c, WOOD_DARK = 0xb8824a, INK = 0x2a2d36, CREAM = 0xf6efe2, STEEL = 0x9ea3ad, YELLOW = 0xf5c400, SAFETY = 0xf29a1f;
const BOARD = 0xe6dfd2;

export function build({ index = 2, accent = YELLOW } = {}) {
  const g = new THREE.Group();
  const wood = clay(WOOD, 0.85), woodDark = clay(WOOD_DARK, 0.85), steel = clay(STEEL, 0.5), ink = clay(INK, 0.7);

  // ---- the stripped wall: the cavity, studs, plates, a little insulation, one sheet already up
  const STUDS = [-2.7, -2.1, -1.5, -0.9, -0.3, 0.3];
  const WALL_Z = -1.1, SHEET = { w: 0.56, h: 3.2, t: 0.035 };
  const cavity = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 3.3), clay(0x8d7b68, 1)); cavity.position.set(-1.2, 1.65, -1.235); cavity.receiveShadow = true; g.add(cavity);
  for (const x of STUDS) { const s = rb(0.09, 3.3, 0.1, wood, 0.01); s.position.set(x, 1.65, WALL_Z); g.add(s); }
  for (const y of [0.05, 3.25]) { const p = rb(3.12, 0.09, 0.1, wood, 0.01); p.position.set(-1.2, y, WALL_Z); g.add(p); }
  for (const i of [1, 3]) { const batt = rb(0.5, 3.0, 0.06, clay(0xf3b7c0, 1), 0.02); batt.position.set((STUDS[i] + STUDS[i + 1]) / 2, 1.65, WALL_Z - 0.03); batt.castShadow = false; g.add(batt); }
  const bayX = (i) => (STUDS[i] + STUDS[i + 1]) / 2;
  const sheetMat = clay(BOARD, 0.95);
  const makeSheet = () => { const s = rb(SHEET.w, SHEET.h, SHEET.t, sheetMat, 0.006); return s; };
  const fixed = makeSheet(); fixed.position.set(bayX(0), SHEET.h / 2 + 0.05, WALL_Z + 0.07); g.add(fixed);
  for (const y of [0.9, 2.3]) for (const dx of [-0.15, 0.15]) { const screw = sphere(0.012, ink, 8); screw.position.set(bayX(0) + dx, y, WALL_Z + 0.09); g.add(screw); }

  // ---- the stack of sheets leaning on the painted half of the wall, waiting
  const STACK = { x: 2.0, z: -0.95 };
  const sheets = [];
  for (let i = 0; i < 3; i++) {
    const s = makeSheet();
    const home = new THREE.Vector3(STACK.x - i * 0.01, SHEET.h / 2 - 0.02, STACK.z + i * 0.05);
    s.position.copy(home); s.rotation.x = -0.14;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(SHEET.w + 0.1, SHEET.h, 0.2), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    hit.castShadow = hit.receiveShadow = false; s.add(hit);
    g.add(s);
    sheets.push({ mesh: s, home, bay: -1, target: null, targetRot: -0.14 });
  }
  g.add(contactPool(0.4, 0.3, 0.3)).position.set(STACK.x, 0.004, STACK.z + 0.1);

  // ---- the painted wall: the right half is going yellow, roller stripes, a tray and a roller
  const paint = clay(accent, 0.9);
  // rolled from the ceiling down, each roller width stopping at its own height, so the edge is ragged
  const TOP = 3.38;
  for (const [x0, cols] of [[0.6, [2.2, 2.0, 2.35, 2.1]], [1.6, [2.7, 2.9, 2.6, 2.75]], [2.5, [1.8, 2.0, 1.7]]]) {
    cols.forEach((h, i) => { const p = rb(0.25, h, 0.012, paint, 0.004); p.position.set(x0 + 0.125 + i * 0.25, TOP - h / 2, -1.244); p.castShadow = false; g.add(p); });
  }
  const tray = rb(0.5, 0.06, 0.32, steel, 0.01); tray.position.set(1.3, 0.03, 0.6); g.add(tray);
  const pool = rb(0.42, 0.03, 0.22, paint, 0.01); pool.position.set(1.3, 0.055, 0.63); pool.castShadow = false; g.add(pool);
  const roller = new THREE.Group(); roller.position.set(1.75, 0, 0.1); roller.rotation.z = 0.35; g.add(roller);
  const pole = cyl(0.014, 0.014, 1.5, wood, 10); pole.position.y = 0.75; roller.add(pole);
  const sleeve = cyl(0.045, 0.045, 0.24, paint, 16); sleeve.rotation.z = Math.PI / 2; sleeve.position.set(0.13, 1.5, 0); roller.add(sleeve);
  const cans = [[0.9, 1.15, accent], [1.15, 1.0, 0xf4f0e6], [1.05, 1.4, 0xb9d6c4]];
  for (const [x, z, lid] of cans) {
    const can = cyl(0.13, 0.13, 0.17, steel, 24); can.position.set(x, 0.085, z); g.add(can);
    const top = cyl(0.12, 0.12, 0.02, clay(lid, 0.6), 24); top.position.set(x, 0.18, z); g.add(top);
    const drip = capsule(0.02, 0.05, clay(lid, 0.6)); drip.position.set(x + 0.11, 0.1, z + 0.05); g.add(drip);
    g.add(contactPool(0.17, 0.17, 0.28)).position.set(x, 0.004, z);
  }

  // ---- the step ladder, open, mid-room
  const ladder = new THREE.Group(); ladder.position.set(-0.6, 0, 0.6); ladder.rotation.y = -0.35; g.add(ladder);
  const LH = 1.9, spread = 0.55;
  for (const side of [-1, 1]) {
    for (const s of [-1, 1]) {
      const rail = rb(0.05, LH, 0.04, clay(SAFETY, 0.8), 0.01);
      rail.position.set(s * 0.26, LH / 2, side * spread / 4); rail.rotation.x = -side * Math.atan2(spread / 2, LH); ladder.add(rail);   // feet apart, tops together
    }
    if (side < 0) for (let i = 1; i <= 5; i++) { const rung = rb(0.5, 0.035, 0.09, clay(0xf4f0e6, 0.8), 0.01); const y = i * LH / 6; rung.position.set(0, y, -(spread / 2) * (1 - y / LH)); ladder.add(rung); }
  }
  const topStep = rb(0.56, 0.04, 0.2, clay(SAFETY, 0.8), 0.01); topStep.position.y = LH; ladder.add(topStep);
  const paintPot = cyl(0.07, 0.07, 0.1, steel, 16); paintPot.position.set(0.1, LH + 0.07, 0); ladder.add(paintPot);
  ladder.add(contactPool(0.5, 0.5, 0.16));

  // ---- the sawhorses with a plank: tools, a tape, a hard hat
  const bench = new THREE.Group(); bench.position.set(1.9, 0, 1.6); bench.rotation.y = 0.15; g.add(bench);
  for (const x of [-0.6, 0.6]) {
    const top = rb(0.08, 0.08, 0.8, woodDark, 0.01); top.position.set(x, 0.76, 0); bench.add(top);
    for (const s of [-1, 1]) { const leg = rb(0.05, 0.78, 0.05, woodDark, 0.01); leg.position.set(x, 0.38, s * 0.22); leg.rotation.x = s * 0.3; bench.add(leg); }
  }
  const plank = rb(1.8, 0.05, 0.42, wood, 0.01); plank.position.y = 0.825; bench.add(plank);
  const hat = new THREE.Group(); hat.position.set(-0.45, 0.85, 0.02); bench.add(hat);
  const dome = sphere(0.17, clay(accent, 0.55), 24); dome.scale.set(1, 0.75, 1.1); dome.position.y = 0.05; hat.add(dome);
  const brim = cyl(0.21, 0.21, 0.025, clay(accent, 0.55), 28); brim.scale.z = 1.25; hat.add(brim);
  const hammerH = cyl(0.015, 0.015, 0.3, wood, 10); hammerH.rotation.z = Math.PI / 2; hammerH.rotation.y = 0.4; hammerH.position.set(0.25, 0.87, 0.05); bench.add(hammerH);
  const hammerHead = rb(0.06, 0.05, 0.1, ink, 0.01); hammerHead.position.set(0.39, 0.88, 0.0); hammerHead.rotation.y = 0.4; bench.add(hammerHead);
  const tape = cyl(0.045, 0.045, 0.05, clay(accent, 0.6), 20); tape.rotation.x = Math.PI / 2; tape.position.set(0.0, 0.875, -0.12); bench.add(tape);
  const tapeClip = rb(0.1, 0.05, 0.01, steel, 0.004); tapeClip.position.set(0.0, 0.875, -0.145); bench.add(tapeClip);
  const drill = new THREE.Group(); drill.position.set(0.62, 0.85, -0.08); drill.rotation.y = -0.6; bench.add(drill);
  const dBody = rb(0.2, 0.08, 0.07, clay(0x3f7ee8, 0.7), 0.02); dBody.position.y = 0.07; drill.add(dBody);
  const dGrip = rb(0.06, 0.1, 0.06, ink, 0.015); dGrip.position.set(0.02, 0.02, 0); drill.add(dGrip);
  const dBit = cyl(0.01, 0.01, 0.1, steel, 8); dBit.rotation.z = Math.PI / 2; dBit.position.set(-0.14, 0.07, 0); drill.add(dBit);
  bench.add(contactPool(0.95, 0.5, 0.3));

  // ---- the wheelbarrow of rubble by the door
  // the wheel at the front (+x), the tub over it, two handles running back from the tub, two legs under the back
  const barrow = new THREE.Group(); barrow.position.set(-2.0, 0, 1.45); barrow.rotation.y = 0.9; g.add(barrow);
  const tub = rb(0.72, 0.32, 0.56, clay(0x4f6fa8, 0.7), 0.07); tub.position.set(0.0, 0.42, 0); tub.rotation.z = 0.1; barrow.add(tub);
  const tubLip = rb(0.76, 0.04, 0.6, clay(0x3f5c90, 0.7), 0.015); tubLip.position.set(0.0, 0.58, 0); tubLip.rotation.z = 0.1; barrow.add(tubLip);
  const wheel = cyl(0.16, 0.16, 0.07, ink, 20); wheel.rotation.z = Math.PI / 2; wheel.position.set(0.42, 0.16, 0); barrow.add(wheel);
  const hub = cyl(0.05, 0.05, 0.09, steel, 12); hub.rotation.z = Math.PI / 2; hub.position.copy(wheel.position); barrow.add(hub);
  const axle = rb(0.5, 0.035, 0.035, steel, 0.01); axle.position.set(0.1, 0.22, 0); axle.rotation.z = 0.35; barrow.add(axle);
  for (const s of [-1, 1]) {
    const handle = rb(0.7, 0.04, 0.04, steel, 0.012); handle.position.set(-0.6, 0.46, s * 0.24); handle.rotation.z = -0.1; barrow.add(handle);
    const grip = rb(0.14, 0.05, 0.05, ink, 0.02); grip.position.set(-0.9, 0.49, s * 0.24); barrow.add(grip);
    const leg = rb(0.04, 0.36, 0.04, steel, 0.01); leg.position.set(-0.3, 0.18, s * 0.22); barrow.add(leg);
  }
  for (let i = 0; i < 7; i++) { const r = sphere(0.06 + (i % 3) * 0.02, clay(i % 2 ? 0xb7b0a6 : 0xc9c2b7, 1), 10); r.position.set(-0.18 + (i % 4) * 0.13, 0.6, -0.15 + Math.floor(i / 2) * 0.1); r.scale.y = 0.7; barrow.add(r); }
  barrow.add(contactPool(0.6, 0.32, 0.3));

  // ---- the drop cloth, a work light, a toolbox, a cone, the rolled plan
  // the drop cloth: a few overlapping soft-edged sheets, thrown down rather than laid out
  for (const [x, z, w, d, ry] of [[0.3, 1.5, 2.0, 1.3, 0.05], [-0.3, 1.2, 1.3, 1.0, -0.25], [0.9, 1.75, 1.2, 1.1, 0.3], [0.1, 2.0, 1.5, 0.7, -0.08]]) {
    const cloth = rb(w, 0.035, d, clay(0xf1ebdd, 1), 0.017, 6); cloth.position.set(x, 0.0175, z); cloth.rotation.y = ry; cloth.castShadow = false; g.add(cloth);
  }
  for (const [x, z, r, l] of [[-0.4, 1.0, 0.03, 0.6], [0.9, 1.9, 0.025, 0.4], [0.2, 2.0, 0.03, 0.5]]) { const fold = capsule(r, l, clay(0xece4d2, 1)); fold.rotation.z = Math.PI / 2; fold.rotation.y = r * 7; fold.position.set(x, 0.035, z); g.add(fold); }
  const lamp = new THREE.Group(); lamp.position.set(-2.4, 0, 0.0); g.add(lamp);
  for (let i = 0; i < 3; i++) { const leg = rb(0.025, 0.85, 0.025, ink, 0.005); const a = i * 2.09; leg.position.set(Math.cos(a) * 0.13, 0.42, Math.sin(a) * 0.13); leg.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22); lamp.add(leg); }
  const lampPost = cyl(0.02, 0.02, 0.3, ink, 8); lampPost.position.y = 0.95; lamp.add(lampPost);
  const lampHead = rb(0.36, 0.26, 0.14, clay(accent, 0.6), 0.03); lampHead.position.set(0.0, 1.15, 0.05); lampHead.rotation.x = -0.4; lamp.add(lampHead);
  const lampFace = rb(0.3, 0.2, 0.02, new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xfff0c0, emissiveIntensity: 1.2, roughness: 0.4 }), 0.01); lampFace.position.set(0, 1.17, 0.125); lampFace.rotation.x = -0.4; lampFace.castShadow = false; lamp.add(lampFace);
  const glow = new THREE.PointLight(0xffe6b0, 1.4, 4.5, 2); glow.position.set(0.2, 1.2, 0.6); lamp.add(glow);
  const box = rb(0.5, 0.22, 0.26, clay(0xd64b5a, 0.7), 0.03); box.position.set(-1.6, 0.11, 2.0); box.rotation.y = -0.3; g.add(box);
  const boxHandle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 20, Math.PI), ink); boxHandle.position.set(-1.6, 0.22, 2.0); boxHandle.rotation.y = -0.3; g.add(boxHandle);
  const cone = cyl(0.02, 0.14, 0.42, clay(SAFETY, 0.8), 20); cone.position.set(1.55, 0.21, 2.3); g.add(cone);
  const coneBase = rb(0.3, 0.025, 0.3, ink, 0.01); coneBase.position.set(1.55, 0.0125, 2.3); g.add(coneBase);
  const coneBand = cyl(0.075, 0.095, 0.07, clay(0xf4f0e6, 0.8), 20); coneBand.position.set(1.55, 0.27, 2.3); g.add(coneBand);

  // the plan: rolled on the floor, unrolls on a click
  const planTex = planTexture();
  const roll = new THREE.Group(); roll.position.set(-1.4, 0, 1.0); roll.rotation.y = 0.5; g.add(roll);
  const tube = cyl(0.07, 0.07, 0.9, clay(0xfbf6ea, 0.9), 20); tube.rotation.z = Math.PI / 2; tube.position.y = 0.07; roll.add(tube);
  const band = cyl(0.075, 0.075, 0.06, clay(0xd64b5a, 0.8), 20); band.rotation.z = Math.PI / 2; band.position.set(0.2, 0.07, 0); roll.add(band);
  const rollHit = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 0.3), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); rollHit.position.y = 0.1; rollHit.castShadow = rollHit.receiveShadow = false; roll.add(rollHit);
  roll.add(contactPool(0.5, 0.12, 0.3));
  const sheetPlan = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.85), new THREE.MeshStandardMaterial({ map: planTex, roughness: 0.95, side: THREE.DoubleSide }));
  sheetPlan.rotation.x = -Math.PI / 2; sheetPlan.rotation.z = 0.5; sheetPlan.position.set(-1.0, 0.03, 1.15); sheetPlan.scale.set(0.01, 1, 1); sheetPlan.visible = false; sheetPlan.castShadow = false; g.add(sheetPlan);
  let unrolled = false;

  // ---- play: hang the drywall, read the plan
  let playing = false, held = null, hot = null, lastT = 0;
  const ray = new THREE.Raycaster();
  const carryPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3(), _w = new THREE.Vector3();
  const pickables = sheets.map((s) => s.mesh);
  function pick(worldRay) {
    ray.ray.copy(worldRay);
    const hits = ray.intersectObjects(pickables, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !pickables.includes(o)) o = o.parent;
    return sheets.find((s) => s.mesh === o) ?? null;
  }
  const openBays = () => [1, 2, 3, 4].filter((b) => !sheets.some((s) => s.bay === b));
  function sendHome(s) { s.bay = -1; s.target = s.home.clone(); s.targetRot = -0.14; }
  function hang(s, bay) { s.bay = bay; s.target = new THREE.Vector3(bayX(bay), SHEET.h / 2 + 0.05, WALL_Z + 0.07); s.targetRot = 0; }
  const bayGlow = new THREE.Mesh(new THREE.PlaneGeometry(SHEET.w, SHEET.h), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, depthWrite: false }));
  bayGlow.position.set(0, SHEET.h / 2 + 0.05, WALL_Z + 0.1); g.add(bayGlow);
  const nearestBay = (x) => { const open = openBays(); if (!open.length) return -1; return open.reduce((a, b) => Math.abs(bayX(b) - x) < Math.abs(bayX(a) - x) ? b : a); };

  const play = {
    get dragging() { return !!held; },
    anchor: [-1.2, 2.6, -0.9],
    enter() { playing = true; hot = null; carryPlane.constant = -(g.getWorldPosition(_w).y + 1.7); return { modes: [], mode: 'build' }; },
    exit() { playing = false; held = null; hot = null; bayGlow.material.opacity = 0; for (const s of sheets) sendHome(s); if (unrolled) { unrolled = false; } },
    setMode() {},
    camera() { return { pos: [0.6, 2.7, 7.4], look: [-0.5, 1.3, -0.2], orbit: true }; },
    hover(worldRay) {
      if (held) { hot = null; return false; }
      hot = pick(worldRay);
      if (hot) return true;
      ray.ray.copy(worldRay);
      return ray.intersectObject(rollHit, false).length > 0;
    },
    down(worldRay) {
      const s = pick(worldRay) ?? hot;
      if (s) { held = s; s.target = null; s.bay = -1; return true; }
      ray.ray.copy(worldRay);
      if (ray.intersectObject(rollHit, false).length) { unrolled = !unrolled; snap({ pitch: unrolled ? 1.1 : 0.8, volume: 0.25 }); return true; }
      return false;
    },
    move(worldRay) {
      if (!held || !worldRay.intersectPlane(carryPlane, hit)) return;
      g.worldToLocal(hit);
      held.mesh.position.set(clamp(hit.x, -2.8, 2.8), 1.7, clamp(hit.z, -0.8, 2.3));
      held.mesh.rotation.x = lerp(held.mesh.rotation.x, 0, 0.3);
      const bay = held.mesh.position.z < 0.3 && held.mesh.position.x < 0.7 ? nearestBay(held.mesh.position.x) : -1;
      bayGlow.material.opacity = bay >= 0 ? 0.3 : 0;
      if (bay >= 0) bayGlow.position.x = bayX(bay);
    },
    up() {
      if (!held) return;
      const s = held; held = null; bayGlow.material.opacity = 0;
      const bay = s.mesh.position.z < 0.3 && s.mesh.position.x < 0.7 ? nearestBay(s.mesh.position.x) : -1;
      if (bay >= 0) { hang(s, bay); snap({ pitch: 1.2, volume: 0.3 }); } else { sendHome(s); snap({ pitch: 0.9, volume: 0.25 }); }
    },
  };

  return {
    group: g,
    spot: { x: 0.2, z: 0.9, ry: 0.4, mode: 'stand' },
    play,
    update(t) {
      const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
      const k = 1 - Math.exp(-9 * dt);
      lampFace.material.emissiveIntensity = 1.1 + Math.sin(t * 7) * 0.08;
      for (const s of sheets) {
        if (!s.target) continue;
        const m = s.mesh, d = m.position.distanceTo(s.target);
        m.position.lerp(s.target, k);
        m.rotation.x = lerp(m.rotation.x, s.targetRot, k);
        if (d < 0.004) { m.position.copy(s.target); m.rotation.x = s.targetRot; s.target = null; }
      }
      if (playing) for (const s of sheets) if (!s.target && s !== held && s.bay < 0) s.mesh.position.y = lerp(s.mesh.position.y, s.home.y + (s === hot ? 0.06 : 0), k);
      // the plan unrolls (scales out along its length) and the roll shrinks away, and back
      const want = unrolled ? 1 : 0.01;
      sheetPlan.visible = sheetPlan.scale.x > 0.02 || unrolled;
      sheetPlan.scale.x = lerp(sheetPlan.scale.x, want, k);
      roll.scale.setScalar(lerp(roll.scale.x, unrolled ? 0.001 : 1, k));
      roll.visible = roll.scale.x > 0.01;
    },
    dispose() { planTex.dispose(); },
  };
}

/** The drawing on the rolled plan: a small house plan in ink on cream, no words. */
function planTexture() {
  const Wd = 512, Hd = 360, c = document.createElement('canvas'); c.width = Wd; c.height = Hd;
  const x = c.getContext('2d');
  x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, Wd, Hd);
  x.strokeStyle = '#2a2d36'; x.lineWidth = 5; x.lineJoin = 'round';
  x.strokeRect(60, 50, 392, 250);
  x.lineWidth = 3;
  x.beginPath(); x.moveTo(60, 180); x.lineTo(230, 180); x.moveTo(230, 50); x.lineTo(230, 300); x.moveTo(340, 180); x.lineTo(452, 180); x.stroke();
  x.beginPath(); x.moveTo(230, 120); x.arc(230, 120, 40, 0, Math.PI / 2); x.stroke();   // a door swing
  x.setLineDash([8, 6]); x.strokeStyle = '#d64b5a'; x.beginPath(); x.rect(250, 70, 180, 90); x.stroke(); x.setLineDash([]);   // the new wall, in red
  x.strokeStyle = '#2a2d36'; x.lineWidth = 2;
  x.beginPath(); x.moveTo(60, 325); x.lineTo(452, 325); x.moveTo(60, 318); x.lineTo(60, 332); x.moveTo(452, 318); x.lineTo(452, 332); x.stroke();
  x.fillStyle = '#2a2d36'; for (let i = 0; i < 3; i++) x.fillRect(470, 60 + i * 16, 24, 6);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
