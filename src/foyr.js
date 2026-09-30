// Room two: the design studio (Foyr Neo). The frame itself is the room being
// furnished. On arrival the furniture flies in from a delivery pile by the
// front edge and lands in place; then the room "renders": a warm light from
// the window comes up and the white clay takes its colours.
// Play: drag the furniture around the floor, flip to a top-down plan.
//
// Room-local space: x in [-3, 3], back wall at z = -1.25, front edge z = 2.6.

import * as THREE from 'three';
import { clay, rb, sphere, cyl } from './room.js';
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
function sofa(accent) {
  const g = new THREE.Group();
  const base = piece(1.8, 0.16, 0.8, accent, 0.05); base.position.y = 0.2; g.add(base);
  const seat = piece(1.5, 0.16, 0.6, accent, 0.06); seat.position.set(0, 0.34, 0.06); g.add(seat);
  const back = piece(1.8, 0.5, 0.2, accent, 0.06); back.position.set(0, 0.5, -0.3); g.add(back);
  for (const s of [-1, 1]) { const arm = piece(0.16, 0.42, 0.8, accent, 0.06); arm.position.set(s * 0.82, 0.33, 0); g.add(arm); }
  const c1 = piece(0.42, 0.28, 0.16, 0xf2b45a, 0.05); c1.position.set(-0.42, 0.55, -0.12); c1.rotation.set(-0.15, 0, 0.1); g.add(c1);
  const c2 = piece(0.42, 0.28, 0.16, 0xf7dcae, 0.05); c2.position.set(0.4, 0.55, -0.12); c2.rotation.set(-0.15, 0, -0.08); g.add(c2);
  for (const [x, z] of [[-0.75, -0.3], [0.75, -0.3], [-0.75, 0.3], [0.75, 0.3]]) { const l = piece(0.06, 0.12, 0.06, WOOD, 0.01); l.position.set(x, 0.06, z); g.add(l); }
  return g;
}
function rug() {
  const g = new THREE.Group();
  const r = piece(2.4, 0.03, 1.7, 0xf0b45b, 0.015); r.position.y = 0.015; g.add(r);
  const r2 = piece(1.9, 0.032, 1.2, 0xe39a3b, 0.015); r2.position.y = 0.016; g.add(r2);
  return g;
}
function coffeeTable() {
  const g = new THREE.Group();
  const top = piece(1.0, 0.06, 0.55, WOOD, 0.02); top.position.y = 0.4; g.add(top);
  const shelf = piece(0.8, 0.03, 0.4, WOOD, 0.01); shelf.position.y = 0.16; g.add(shelf);
  for (const [x, z] of [[-0.42, -0.2], [0.42, -0.2], [-0.42, 0.2], [0.42, 0.2]]) { const l = piece(0.05, 0.4, 0.05, INK, 0.01); l.position.set(x, 0.2, z); g.add(l); }
  const book = piece(0.24, 0.04, 0.18, 0x3f7ee8, 0.01); book.position.set(0.2, 0.45, 0.05); book.rotation.y = 0.3; g.add(book);
  const bowl = pieceSphere(0.09, 0xd8d2c8, 16); bowl.scale.set(1, 0.5, 1); bowl.position.set(-0.25, 0.46, 0); g.add(bowl);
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
  for (let i = 0; i < 6; i++) {
    const l = pieceSphere(0.17, i % 2 ? 0x8fc94b : 0x6faf3a, 16);
    l.scale.set(1, 0.7, 1);
    l.position.set(Math.cos(i * 1.05) * 0.16, 0.5 + (i % 3) * 0.1, Math.sin(i * 1.05) * 0.16);
    g.add(l);
  }
  return g;
}

export function build({ index = 1, accent = 0x3f7ee8 } = {}) {
  const g = new THREE.Group();
  const white = clay(WHITE, 0.75), wood = clay(WOOD, 0.85), ink = clay(INK, 0.6);

  // ---- the room's fixed pieces: a window in the back wall, skirting, drawings on the wall
  const winFrame = rb(1.7, 1.3, 0.06, white, 0.02); winFrame.position.set(-1.2, 1.75, -1.22); g.add(winFrame);
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshStandardMaterial({ color: 0xdfeeff, emissive: 0xdfeeff, emissiveIntensity: 0.35, roughness: 0.4 }));
  winGlass.position.set(-1.2, 1.75, -1.185); g.add(winGlass);
  const mullion = rb(0.04, 1.1, 0.03, white, 0.01); mullion.position.set(-1.2, 1.75, -1.17); g.add(mullion);
  const sill = rb(1.8, 0.05, 0.14, white, 0.015); sill.position.set(-1.2, 1.08, -1.16); g.add(sill);
  const skirting = rb(6, 0.1, 0.03, white, 0.01); skirting.position.set(0, 0.05, -1.235); g.add(skirting);

  // curtains: a rod above the window with a soft panel drawn back to each side
  const CURTAIN = 0xe9a86a;
  const rod = cyl(0.016, 0.016, 2.3, ink, 12); rod.rotation.z = Math.PI / 2; rod.position.set(-1.2, 2.52, -1.1); g.add(rod);
  for (const s of [-1, 1]) {
    const finial = sphere(0.035, ink, 12); finial.position.set(-1.2 + s * 1.15, 2.52, -1.1); g.add(finial);
    const cx = -1.2 + s * 0.95;
    const panel = rb(0.3, 1.62, 0.1, clay(CURTAIN, 0.9), 0.05); panel.position.set(cx, 1.71, -1.12); g.add(panel);
    // three soft folds down the front of the panel
    for (const f of [-1, 0, 1]) { const fold = cyl(0.045, 0.045, 1.58, clay(CURTAIN, 0.9), 12); fold.position.set(cx + f * 0.095, 1.71, -1.07); g.add(fold); }
    // a tieback holds it open
    const tie = rb(0.34, 0.05, 0.14, clay(0xd9a86c, 0.8), 0.02); tie.position.set(cx, 1.15, -1.1); g.add(tie);
  }

  // paintings: a big landscape over the sofa, a small one by the lamp. Wood frame, canvas inset.
  const painting = (w, h, x, y, variant) => {
    const frame = rb(w + 0.08, h + 0.08, 0.04, wood, 0.01); frame.position.set(x, y, -1.225); g.add(frame);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: artTexture(w / h, variant), roughness: 0.9 }));
    art.position.set(x, y, -1.2); g.add(art);
  };
  painting(1.1, 0.7, 0.3, 1.82, 0);
  painting(0.42, 0.52, 2.2, 1.3, 1);

  // the designer's drawing, pinned to the side wall by the door
  const sheet = (w, h, z, y, rot, variant) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: planTexture(w / h, variant), roughness: 0.95 }));
    m.position.set(2.975, y, z); m.rotation.set(0, -Math.PI / 2, rot); m.receiveShadow = true; g.add(m);
    const pin = sphere(0.02, clay(0xd64b5a, 0.5), 12); pin.position.set(2.955, y + h / 2 - 0.03, z); g.add(pin);
  };
  sheet(0.6, 0.42, -0.5, 1.75, -0.03, 0);
  // a rolled plan and a tape measure by the wall: the designer's things
  const roll = cyl(0.04, 0.04, 0.8, clay(0xf7f2ea, 0.9), 16); roll.position.set(2.7, 0.4, -0.95); roll.rotation.z = 0.2; g.add(roll);
  const band = cyl(0.043, 0.043, 0.04, clay(accent, 0.7), 16); band.position.set(2.67, 0.55, -0.95); band.rotation.z = 0.2; g.add(band);
  const tape = cyl(0.06, 0.06, 0.04, clay(0xf1c65a, 0.7), 20); tape.position.set(2.35, 0.02, -1.0); g.add(tape);

  // ---- the furniture: it arrives from a delivery pile at the front-right and lands in place
  const kinds = [
    ['rug', rug(), new THREE.Vector3(0.3, 0, 0.55)],
    ['sofa', sofa(0x4f6fa8), new THREE.Vector3(0.3, 0, -0.55)],
    ['table', coffeeTable(), new THREE.Vector3(0.3, 0, 0.7)],
    ['lamp', floorLamp(), new THREE.Vector3(1.75, 0, -0.65)],
    ['plant', plant(), new THREE.Vector3(-1.85, 0, -0.55)],
  ];
  const parts = kinds.map(([k, mesh, to], i) => {
    const from = new THREE.Vector3(2.5 + (i % 2) * 0.3, 0.02 + i * 0.02, 1.4 + i * 0.22);
    return { mesh, from, to, fromRot: new THREE.Euler(0, -0.6 + i * 0.25, 0), toRot: new THREE.Euler(0, 0, 0) };
  });
  const assembly = new Assembly(g, parts, { delay: 0, step: 0.22, duration: 0.55, arc: 0.9 });
  const sofaMesh = parts[1].mesh;
  // the designer sits on the left cushion and goes wherever the sofa goes: in on the
  // delivery, and around the room when it is dragged. Hips ride 0.11 below the group
  // origin so they land on the seat (0.42 high, HIPS_SIT is 0.53).
  const seatOff = new THREE.Vector3(-0.42, 0, 0.02), _seat = new THREE.Vector3();
  const seatSpot = () => {
    _seat.copy(seatOff).applyEuler(sofaMesh.rotation).add(sofaMesh.position);
    return { x: _seat.x, y: _seat.y - 0.11, z: _seat.z, ry: sofaMesh.rotation.y, mode: 'sit', type: 0, lounge: 1 };
  };
  const tinted = [];
  for (const p of parts) p.mesh.traverse((o) => { if (o.userData.tint) tinted.push(o); });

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

  // ---- play: drag the furniture on the floor, flip to the plan
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3(), grabOff = new THREE.Vector3();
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
  const play = {
    get dragging() { return !!held; },
    // where the Play button sits: over the coffee table, clear of the figure on the sofa
    anchor: [1.2, 0.5, 1.05],
    enter() {
      playing = true;
      assembly.time = assembly.total; assembly.update(0);
      setRender(1);
      return { modes: [{ id: '3d', label: '3D' }, { id: 'plan', label: 'Plan' }], mode };
    },
    exit() { playing = false; held = null; play.setMode('3d'); },
    setMode(id) { mode = id; plan.visible = id === 'plan'; },
    camera() {
      return mode === 'plan'
        ? { pos: [0, 9.6, 0.62], look: [0, 0, 0.6] }
        : { pos: [1.7, 3.0, 6.1], look: [0.0, 0.55, 0.25] };
    },
    hover(worldRay) { return !!pick(worldRay); },
    down(worldRay) {
      held = pick(worldRay);
      if (!held) return false;
      if (worldRay.intersectPlane(floorPlane, hit)) { g.worldToLocal(hit); grabOff.copy(held.mesh.position).sub(hit); grabOff.y = 0; }
      else grabOff.set(0, 0, 0);
      held.mesh.position.y = 0.06;
      return true;
    },
    move(worldRay) {
      if (!held || !worldRay.intersectPlane(floorPlane, hit)) return;
      g.worldToLocal(hit).add(grabOff);
      held.mesh.position.x = clamp(hit.x, FLOOR.x0 + 0.3, FLOOR.x1 - 0.3);
      held.mesh.position.z = clamp(hit.z, FLOOR.z0 + 0.3, FLOOR.z1 - 0.3);
    },
    up() {
      if (!held) return;
      held.mesh.position.y = 0;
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
    // the designer sits on the sofa, wherever it is right now
    get spot() { return seatSpot(); },
    // the wide shot: the whole room in frame, window at the left, lamp at the right
    camera: { pos: [1.3, 3.1, 6.6], look: [-0.35, 0.75, 0.15] },
    play,
    /** local = frame offset: 0 while this room is on screen. */
    update(t, pointer, local = 0) {
      if (playing) return;                         // the user owns the furniture
      if (local !== 0) {
        if (onScreen) { onScreen = false; assembly.time = 0; assembly.update(0); assembly._snapped.clear(); setRender(0); }
        return;
      }
      if (!onScreen) { onScreen = true; since = t; }
      // a beat after the cut the furniture flies in one by one; then the room renders
      const elapsed = t - since - 0.5;
      const a = clamp(elapsed / 2.4, 0, 1);
      assembly.time = a * assembly.total;
      assembly.update(0);
      const k = smooth((elapsed - 2.5) / 0.8);
      if (k !== renderK) setRender(k);
    },
    dispose() { for (const o of tinted) o.material.dispose(); plan.material.map.dispose(); },
  };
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
