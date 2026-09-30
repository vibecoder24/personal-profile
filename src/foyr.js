// Room two: the design studio (Foyr Neo). A worktable with an open room
// model on it. As the camera arrives, five pieces of furniture lift off the
// catalogue shelf and snap into the model; once they are all in, the model
// "renders": a warm spot comes up and the white clay takes its colours.
// Scroll-driven, so scrolling back replays it.
//
// Room-local space: x in [-3, 3], back wall at z = -1.25, front edge z = 2.6.

import * as THREE from 'three';
import { clay, rb, sphere, cyl } from './room.js';
import { Assembly } from './assembly.js';
import { snap } from './audio.js';
import { clamp } from './util.js';

const WHITE = 0xf4f4f2, WOOD = 0xd9a86c, INK = 0x2a2d36;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// a mesh whose material starts as white clay and can be tinted later
function piece(w, h, d, color, r = 0.02) {
  const m = rb(w, h, d, clay(WHITE, 0.85), r);
  m.userData.tint = new THREE.Color(color);
  return m;
}
function pieceSphere(rad, color, s = 20) {
  const m = sphere(rad, clay(WHITE, 0.85), s);
  m.userData.tint = new THREE.Color(color);
  return m;
}
function pieceCyl(rt, rbt, h, color, s = 20) {
  const m = cyl(rt, rbt, h, clay(WHITE, 0.85), s);
  m.userData.tint = new THREE.Color(color);
  return m;
}

// ---- miniature furniture, roughly 1:4, built at the origin facing +z
function miniSofa(accent) {
  const g = new THREE.Group();
  const seat = piece(0.42, 0.1, 0.18, accent, 0.03); seat.position.y = 0.08; g.add(seat);
  const back = piece(0.42, 0.14, 0.05, accent, 0.02); back.position.set(0, 0.17, -0.07); g.add(back);
  for (const s of [-1, 1]) { const arm = piece(0.05, 0.13, 0.18, accent, 0.02); arm.position.set(s * 0.205, 0.1, 0); g.add(arm); }
  const cushion = piece(0.12, 0.06, 0.1, 0xf2b45a, 0.02); cushion.position.set(-0.1, 0.16, -0.01); cushion.rotation.z = 0.15; g.add(cushion);
  return g;
}
function miniRug() {
  const g = new THREE.Group();
  const r = piece(0.5, 0.012, 0.34, 0xf0b45b, 0.006); r.position.y = 0.006; g.add(r);
  const r2 = piece(0.38, 0.013, 0.22, 0xe39a3b, 0.006); r2.position.y = 0.007; g.add(r2);
  return g;
}
function miniTable() {
  const g = new THREE.Group();
  const top = piece(0.22, 0.02, 0.14, WOOD, 0.006); top.position.y = 0.09; g.add(top);
  for (const [x, z] of [[-0.09, -0.05], [0.09, -0.05], [-0.09, 0.05], [0.09, 0.05]]) { const l = piece(0.015, 0.08, 0.015, INK, 0.003); l.position.set(x, 0.04, z); g.add(l); }
  return g;
}
function miniLamp() {
  const g = new THREE.Group();
  const base = pieceCyl(0.035, 0.04, 0.012, INK, 16); base.position.y = 0.006; g.add(base);
  const post = pieceCyl(0.006, 0.006, 0.26, INK, 8); post.position.y = 0.14; g.add(post);
  const shade = pieceCyl(0.035, 0.055, 0.07, 0xf2d38a, 20); shade.position.y = 0.3; g.add(shade);
  return g;
}
function miniPlant() {
  const g = new THREE.Group();
  const pot = pieceCyl(0.035, 0.028, 0.07, 0xd8d2c8, 16); pot.position.y = 0.035; g.add(pot);
  for (let i = 0; i < 4; i++) { const l = pieceSphere(0.03, i % 2 ? 0x8fc94b : 0x6faf3a, 14); l.scale.set(1, 0.7, 1); l.position.set(Math.cos(i * 1.6) * 0.025, 0.09 + (i % 2) * 0.02, Math.sin(i * 1.6) * 0.025); g.add(l); }
  return g;
}
// library pieces that stay on the shelf (already coloured: they are stock)
function miniBed() {
  const g = new THREE.Group();
  const b = rb(0.3, 0.07, 0.2, clay(WHITE, 0.85), 0.015); b.position.y = 0.035; g.add(b);
  const head = rb(0.3, 0.12, 0.02, clay(WOOD, 0.85), 0.008); head.position.set(0, 0.06, -0.09); g.add(head);
  const pillow = rb(0.1, 0.03, 0.06, clay(0x3f7ee8, 0.85), 0.01); pillow.position.set(0, 0.085, -0.06); g.add(pillow);
  return g;
}
function miniWardrobe() { const g = new THREE.Group(); const w = rb(0.16, 0.3, 0.1, clay(WOOD, 0.85), 0.01); w.position.y = 0.15; g.add(w); const h = rb(0.01, 0.06, 0.008, clay(INK, 0.6), 0.002); h.position.set(0.02, 0.15, 0.054); g.add(h); return g; }
function miniChair(c) { const g = new THREE.Group(); const s = rb(0.14, 0.09, 0.14, clay(c, 0.85), 0.03); s.position.y = 0.06; g.add(s); const b = rb(0.14, 0.12, 0.04, clay(c, 0.85), 0.02); b.position.set(0, 0.14, -0.05); g.add(b); return g; }
function miniShelf() { const g = new THREE.Group(); const s = rb(0.12, 0.26, 0.08, clay(WOOD, 0.85), 0.008); s.position.y = 0.13; g.add(s); for (let i = 0; i < 3; i++) { const b = rb(0.08, 0.05, 0.05, clay([0xf29a4a, 0x3f7ee8, 0x8fc94b][i], 0.85), 0.006); b.position.set(0, 0.05 + i * 0.08, 0.02); g.add(b); } return g; }

export function build({ index = 1, accent = 0x3f7ee8 } = {}) {
  const g = new THREE.Group();
  const white = clay(WHITE, 0.75), wood = clay(WOOD, 0.85), ink = clay(INK, 0.6);

  // ---- rug and worktable
  const rug = rb(2.8, 0.03, 1.9, clay(0xdfe6f0, 0.95), 0.02);
  rug.position.set(0.5, 0.015, 0.35);
  g.add(rug);
  const TX = 0.5, TZ = 0.0, TH = 0.8;
  const top = rb(1.9, 0.06, 1.05, white, 0.03);
  top.position.set(TX, TH - 0.03, TZ);
  g.add(top);
  for (const [x, z] of [[-0.85, -0.42], [0.85, -0.42], [-0.85, 0.42], [0.85, 0.42]]) {
    const leg = rb(0.08, TH - 0.06, 0.08, wood, 0.02);
    leg.position.set(TX + x, (TH - 0.06) / 2, TZ + z);
    g.add(leg);
  }
  // tools on the table: a tape measure, a pencil, a scale ruler
  const tape = cyl(0.045, 0.045, 0.03, clay(0xf5c400, 0.7), 20); tape.position.set(TX + 0.8, TH + 0.015, TZ + 0.42); g.add(tape);
  const pencil = cyl(0.008, 0.008, 0.18, clay(0xf29a4a, 0.7), 8); pencil.rotation.set(Math.PI / 2, 0, 0.5); pencil.position.set(TX - 0.75, TH + 0.008, TZ + 0.4); g.add(pencil);
  const ruler = rb(0.3, 0.008, 0.03, clay(0xdfe6f0, 0.6), 0.003); ruler.position.set(TX - 0.7, TH + 0.004, TZ + 0.3); ruler.rotation.y = -0.2; g.add(ruler);

  // ---- the room model: a base, two walls, a floor. It sits on the table.
  const MX = TX + 0.05, MY = TH + 0.03, MZ = TZ - 0.02;     // model origin: floor level, centre
  const model = new THREE.Group();
  model.position.set(MX, MY, MZ);
  g.add(model);
  const base = rb(1.15, 0.03, 0.8, white, 0.01); base.position.y = -0.015; model.add(base);
  {
    const fl = rb(1.09, 0.012, 0.74, clay(WHITE, 0.85), 0.004); fl.position.y = 0.006; fl.userData.tint = new THREE.Color(0xe8cfa6); model.add(fl);
    const bw = rb(1.15, 0.46, 0.03, clay(WHITE, 0.85), 0.006); bw.position.set(0, 0.23, -0.385); bw.userData.tint = new THREE.Color(0xf7f2ea); model.add(bw);
    const lw = rb(0.03, 0.46, 0.8, clay(WHITE, 0.85), 0.006); lw.position.set(-0.56, 0.23, 0); lw.userData.tint = new THREE.Color(0xf1e7d5); model.add(lw);
    const win = rb(0.22, 0.2, 0.012, clay(WHITE, 0.6), 0.004); win.position.set(0.22, 0.28, -0.37); win.userData.tint = new THREE.Color(0xc8ddf2); model.add(win);
  }
  // model-space slots for the five pieces (floor level = 0)
  const slots = {
    rug: new THREE.Vector3(0.05, 0.0, 0.05),
    sofa: new THREE.Vector3(0.05, 0.0, -0.22),
    table: new THREE.Vector3(0.05, 0.0, 0.08),
    lamp: new THREE.Vector3(0.44, 0.0, -0.28),
    plant: new THREE.Vector3(-0.42, 0.0, -0.26),
  };

  // ---- catalogue shelf on the back wall, left: two planks, the library on them
  const SX = -1.75, SZ = -1.08;
  for (const y of [1.3, 1.82]) { const plank = rb(1.6, 0.05, 0.3, wood, 0.012); plank.position.set(SX, y, SZ); g.add(plank); }
  for (const s of [-1, 1]) { const br = rb(0.04, 0.9, 0.26, wood, 0.01); br.position.set(SX + s * 0.78, 1.56, SZ); g.add(br); }
  const stock = [miniBed(), miniWardrobe(), miniChair(0xf29a4a), miniShelf(), miniChair(0x8fc94b)];
  stock.forEach((m, i) => { m.position.set(SX - 0.62 + i * 0.31, 1.845, SZ + 0.02); m.rotation.y = 0.25 - i * 0.1; g.add(m); });

  // ---- the five pieces that assemble: they start on the lower plank
  const kinds = [['rug', miniRug()], ['sofa', miniSofa(0x4f6fa8)], ['table', miniTable()], ['lamp', miniLamp()], ['plant', miniPlant()]];
  const parts = kinds.map(([k, mesh], i) => {
    const from = new THREE.Vector3(SX - 0.6 + i * 0.3, 1.325, SZ + 0.02);
    const to = slots[k].clone().add(model.position);
    return { mesh, from, to, fromRot: new THREE.Euler(0, 0.3 - i * 0.15, 0), toRot: new THREE.Euler(0, 0, 0) };
  });
  const assembly = new Assembly(g, parts, { delay: 0, step: 0.2, duration: 0.5, arc: 0.55 });
  const tinted = [];
  model.traverse((o) => { if (o.userData.tint) tinted.push(o); });
  for (const p of parts) p.mesh.traverse((o) => { if (o.userData.tint) tinted.push(o); });

  // ---- the "render" light: a warm spot over the model, off until the pieces are in
  const spot = new THREE.SpotLight(0xffd9a6, 0, 3.5, 0.55, 0.6, 1.2);
  spot.position.set(MX + 0.3, MY + 1.5, MZ + 0.6);
  spot.target.position.set(MX, MY, MZ);
  g.add(spot, spot.target);
  const lampHead = rb(0.26, 0.05, 0.26, ink, 0.02); lampHead.position.set(MX + 0.3, MY + 1.52, MZ + 0.6); g.add(lampHead);
  const lampArm = cyl(0.015, 0.015, 1.1, ink, 10); lampArm.position.set(MX + 0.3, MY + 2.08, MZ + 0.6); g.add(lampArm);

  // ---- drawings pinned on the back wall, right
  const sheet = (w, h, x, y, rot, variant) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: planTexture(w / h, variant), roughness: 0.95 }));
    m.position.set(x, y, -1.235); m.rotation.z = rot; m.receiveShadow = true; g.add(m);
    const pin = sphere(0.022, clay(0xd64b5a, 0.5), 12); pin.position.set(x, y + h / 2 - 0.03, -1.21); g.add(pin);
  };
  sheet(0.7, 0.5, 1.75, 1.95, -0.03, 0);
  sheet(0.42, 0.56, 2.45, 1.7, 0.05, 1);
  // a rolled plan leaning by the shelf
  const roll = cyl(0.04, 0.04, 0.8, clay(0xf7f2ea, 0.9), 16); roll.position.set(-2.75, 0.4, -0.9); roll.rotation.z = 0.25; g.add(roll);
  const band = cyl(0.043, 0.043, 0.04, clay(accent, 0.7), 16); band.position.set(-2.72, 0.55, -0.9); band.rotation.z = 0.25; g.add(band);

  // ---- a stool, a floor lamp, a plant by the front edge
  const stool = new THREE.Group(); stool.position.set(-1.05, 0, 1.35); g.add(stool);
  const seat = cyl(0.2, 0.2, 0.06, white, 28); seat.position.y = 0.62; stool.add(seat);
  for (let i = 0; i < 3; i++) { const l = cyl(0.02, 0.02, 0.6, wood, 10); l.position.set(Math.cos(i * 2.09) * 0.14, 0.3, Math.sin(i * 2.09) * 0.14); l.rotation.set(Math.sin(i * 2.09) * 0.12, 0, -Math.cos(i * 2.09) * 0.12); stool.add(l); }
  const post = cyl(0.025, 0.03, 1.7, ink, 12); post.position.set(2.5, 0.85, -0.6); g.add(post);
  const foot = cyl(0.16, 0.18, 0.03, ink, 24); foot.position.set(2.5, 0.015, -0.6); g.add(foot);
  const shade = cyl(0.13, 0.19, 0.24, clay(0xf7f2ea, 0.9), 24); shade.position.set(2.5, 1.72, -0.6); g.add(shade);

  // ---- the plan overlay: a drafted grid on the model floor, shown in plan mode
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(1.09, 0.74), new THREE.MeshBasicMaterial({ map: planOverlayTexture(), transparent: true, opacity: 0.85, depthWrite: false }));
  plan.rotation.x = -Math.PI / 2;
  plan.position.y = 0.016;
  plan.visible = false;
  model.add(plan);

  // ---- state
  let renderK = 0;
  const _c = new THREE.Color();
  function setRender(k) {
    renderK = k;
    spot.intensity = 6 * k;
    for (const o of tinted) o.material.color.lerpColors(_c.set(WHITE), o.userData.tint, k);
  }
  let onScreen = false, since = 0, lastT = 0;
  let playing = false, mode = '3d';

  // ---- play: drag the pieces around the model floor, flip to the plan
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);   // set to the model floor each hit
  const hit = new THREE.Vector3(), grabOff = new THREE.Vector3();
  const bounds = { x: 0.5, z: 0.32 };
  let held = null;
  const pickables = parts.map((p) => p.mesh);
  const ray = new THREE.Raycaster();
  function pick(worldRay) {
    ray.ray.copy(worldRay);
    const hits = ray.intersectObjects(pickables, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && !pickables.includes(o)) o = o.parent;
    return parts.find((p) => p.mesh === o) ?? null;
  }
  function floorHit(worldRay, out) {
    // the model floor in world space: y = group.y + model.y (the group only shifts in x)
    floorPlane.constant = -(g.position.y + model.position.y);
    return worldRay.intersectPlane(floorPlane, out);
  }
  const play = {
    get dragging() { return !!held; },
    enter() {
      playing = true;
      assembly.time = assembly.total; assembly.update(0);
      setRender(1);
      return { modes: [{ id: '3d', label: '3D' }, { id: 'plan', label: 'Plan' }], mode };
    },
    exit() { playing = false; held = null; play.setMode('3d'); },
    setMode(id) { mode = id; plan.visible = id === 'plan'; },
    camera() {
      const m = model.position;
      return mode === 'plan'
        ? { pos: [m.x, m.y + 2.3, m.z + 0.01], look: [m.x, m.y, m.z] }
        : { pos: [m.x + 1.15, m.y + 1.05, m.z + 1.7], look: [m.x, m.y + 0.08, m.z] };
    },
    hover(worldRay) { return !!pick(worldRay); },
    down(worldRay) {
      held = pick(worldRay);
      if (!held) return false;
      if (floorHit(worldRay, hit)) { g.worldToLocal(hit); grabOff.copy(held.mesh.position).sub(hit); grabOff.y = 0; }
      else grabOff.set(0, 0, 0);
      held.mesh.position.y = held.to.y + 0.05;
      return true;
    },
    move(worldRay) {
      if (!held || !floorHit(worldRay, hit)) return;
      g.worldToLocal(hit).add(grabOff);
      const m = model.position;
      held.mesh.position.x = clamp(hit.x, m.x - bounds.x, m.x + bounds.x);
      held.mesh.position.z = clamp(hit.z, m.z - bounds.z, m.z + bounds.z);
    },
    up() {
      if (!held) return;
      held.mesh.position.y = held.to.y;
      held.mesh.scale.setScalar(1);
      held = null;
      snap({ pitch: 1.1, volume: 0.3 });
    },
    reset() {
      for (const p of parts) { p.mesh.position.copy(p.to); p.mesh.rotation.copy(p.toRot); }
      snap({ pitch: 0.8, volume: 0.3 });
    },
  };

  return {
    group: g,
    // the figure stands at the table's left end, facing along it toward the model,
    // so the viewer sees its face in three-quarter and what it is looking at
    spot: { x: -0.85, z: 0.35, ry: Math.PI / 2 + 0.25, mode: 'stand' },
    play,
    /** local = frame offset: 0 while this room is on screen. */
    update(t, pointer, local = 0) {
      const dt = lastT ? Math.min(0.05, t - lastT) : 0;
      lastT = t;
      if (playing) return;                         // the user owns the pieces
      if (local !== 0) {                           // off screen: wind back so it replays next time
        if (onScreen) { onScreen = false; assembly.time = 0; assembly.update(0); assembly._snapped.clear(); setRender(0); }
        return;
      }
      if (!onScreen) { onScreen = true; since = t; }
      // a beat after the cut the pieces fly in one by one; then the model renders
      const elapsed = t - since - 0.6;
      const a = clamp(elapsed / 2.6, 0, 1);
      assembly.time = a * assembly.total;
      assembly.update(0);
      const k = smooth((elapsed - 2.7) / 0.8);
      if (k !== renderK) setRender(k);
    },
    dispose() { for (const o of tinted) o.material.dispose(); plan.material.map.dispose(); },
  };
}

/** Grid, dimensions and a north arrow, laid over the model floor in plan mode. */
function planOverlayTexture() {
  const W = 1090, H = 740;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(251,250,246,0.92)'; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(63,126,232,0.25)'; x.lineWidth = 1;
  for (let i = 0; i <= W; i += 50) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j <= H; j += 50) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  x.strokeStyle = '#1c2340'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6);
  x.fillStyle = '#7a8090'; x.font = '600 26px Inter, sans-serif'; x.textAlign = 'center';
  x.fillText('4.4 m', W / 2, 40);
  x.save(); x.translate(34, H / 2); x.rotate(-Math.PI / 2); x.fillText('3.0 m', 0, 0); x.restore();
  x.fillStyle = '#1c2340'; x.beginPath(); x.moveTo(W - 60, 90); x.lineTo(W - 44, 130); x.lineTo(W - 60, 120); x.lineTo(W - 76, 130); x.closePath(); x.fill();
  x.font = '700 22px Inter, sans-serif'; x.fillText('N', W - 60, 76);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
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
  // door swing
  x.lineWidth = 3; x.strokeStyle = '#3f7ee8';
  x.beginPath(); x.arc(W * 0.55, H * 0.6, 60, Math.PI / 2, Math.PI); x.stroke();
  // furniture outlines
  x.strokeStyle = '#f29a4a'; x.lineWidth = 4;
  x.strokeRect(m + 30, m + 30, W * 0.22, H * 0.12);
  x.strokeRect(W * 0.62, m + 40, W * 0.2, H * 0.3);
  x.beginPath(); x.arc(W * 0.3, H * 0.8, 26, 0, Math.PI * 2); x.stroke();
  // dimensions
  x.fillStyle = '#7a8090'; x.font = '500 18px Inter, sans-serif';
  x.fillText('4.2 m', W * 0.45, m - 14); x.save(); x.translate(m - 14, H * 0.55); x.rotate(-Math.PI / 2); x.fillText('3.6 m', 0, 0); x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
