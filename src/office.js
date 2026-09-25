// The desk, in the quiet register: real proportions, muted materials, one
// detailed object on a soft grey studio floor. Everything is still primitives
// so it loads instantly; the materials and the lighting do the work.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const M = {
  deskTop: mat(0x2b2b2e, 0.55),
  metal: mat(0x9d9ea1, 0.4, 0.35),
  drawer: mat(0xb9babd, 0.55),
  beige: mat(0xd9d6ce, 0.6),
  beigeDark: mat(0xc9c6bd, 0.65),
  black: mat(0x1c1c1e, 0.5),
  paper: mat(0xf4f3ef, 0.9),
  paperStack: mat(0xe9e8e3, 0.9),
  tray: mat(0x6f665c, 0.7),
  binder: mat(0x5e3f2e, 0.7),
  binderLabel: mat(0xe8e2d6, 0.8),
  mug: mat(0xf2f2f0, 0.35),
  pot: mat(0xe9e7e2, 0.7),
  soil: mat(0x3a2f27, 0.95),
  leaf: mat(0x6d8f62, 0.8),
  leather: mat(0xa4743f, 0.6),
  chairDark: mat(0x3a3a3d, 0.45, 0.4),
};

function mat(color, roughness = 0.6, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}
function rbox(w, h, d, material, r = 0.01) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) / 2.2)), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, material, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export class Office {
  constructor() {
    this.group = new THREE.Group();
    const g = this.group;

    // ---- shadow catcher: invisible floor that only receives shadow
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.22 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);
    // soft ambient-occlusion pool under the furniture
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.6), new THREE.MeshBasicMaterial({ map: radialTexture(), transparent: true, opacity: 0.35, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0.3, 0.002, 0.2);
    g.add(pool);

    // ---- desk: dark top, grey frame legs, a two-drawer pedestal on the left
    const W = 2.4, D = 1.0, H = 0.74;
    const top = rbox(W, 0.05, D, M.deskTop, 0.008);
    top.position.set(0, H - 0.025, 0);
    g.add(top);
    const legs = [[-W / 2 + 0.05, -D / 2 + 0.05], [-W / 2 + 0.05, D / 2 - 0.05], [W / 2 - 0.05, -D / 2 + 0.05], [W / 2 - 0.05, D / 2 - 0.05]];
    for (const [x, z] of legs) { const l = rbox(0.06, H - 0.05, 0.06, M.metal, 0.006); l.position.set(x, (H - 0.05) / 2, z); g.add(l); }
    for (const z of [-D / 2 + 0.05, D / 2 - 0.05]) { const rail = rbox(W - 0.1, 0.05, 0.04, M.metal, 0.005); rail.position.set(0, H - 0.075, z); g.add(rail); }
    const ped = rbox(0.5, 0.42, D - 0.16, M.drawer, 0.006);
    ped.position.set(-W / 2 + 0.33, H - 0.05 - 0.21, 0);
    g.add(ped);
    for (let i = 0; i < 2; i++) {
      const face = rbox(0.46, 0.17, 0.02, M.drawer, 0.004);
      face.position.set(-W / 2 + 0.33, H - 0.05 - 0.115 - i * 0.2, D / 2 - 0.08 + 0.012);
      g.add(face);
      const handle = rbox(0.12, 0.014, 0.02, M.black, 0.004);
      handle.position.set(-W / 2 + 0.33, H - 0.05 - 0.115 - i * 0.2, D / 2 - 0.08 + 0.03);
      g.add(handle);
    }

    // ---- computer: a case, a CRT with a recessed screen, keyboard, mouse
    const cx = 0.25, cz = -0.22;
    const box = rbox(0.62, 0.14, 0.5, M.beige, 0.006);
    box.position.set(cx, H + 0.07, cz);
    g.add(box);
    const slot = rbox(0.28, 0.02, 0.01, M.beigeDark, 0.002);
    slot.position.set(cx - 0.1, H + 0.09, cz + 0.255);
    g.add(slot);
    const crtBase = rbox(0.34, 0.03, 0.3, M.beigeDark, 0.005);
    crtBase.position.set(cx, H + 0.155, cz);
    g.add(crtBase);
    const crt = new THREE.Group();
    crt.position.set(cx, H + 0.17, cz);
    g.add(crt);
    const front = rbox(0.5, 0.42, 0.14, M.beige, 0.012);
    front.position.set(0, 0.22, 0.1);
    crt.add(front);
    const back = rbox(0.42, 0.36, 0.34, M.beige, 0.02);
    back.position.set(0, 0.21, -0.12);
    crt.add(back);
    const bezel = rbox(0.4, 0.32, 0.02, M.beigeDark, 0.006);
    bezel.position.set(0, 0.235, 0.165);
    crt.add(bezel);
    this.screenTex = screenTexture();
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.28), new THREE.MeshStandardMaterial({ map: this.screenTex, emissiveMap: this.screenTex, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.3 }));
    this.screen.position.set(0, 0.235, 0.177);
    crt.add(this.screen);
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.005, 12), new THREE.MeshBasicMaterial({ color: 0x53c26a }));
    led.position.set(0.17, 0.045, 0.171);
    crt.add(led);
    const glow = new THREE.PointLight(0xdfe6ee, 0.35, 1.4, 2);
    glow.position.set(cx, H + 0.4, cz + 0.4);
    g.add(glow);

    const kb = rbox(0.5, 0.025, 0.17, M.beige, 0.005);
    kb.position.set(cx + 0.02, H + 0.0125, cz + 0.5);
    g.add(kb);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 15; c++) {
      const k = rbox(0.026, 0.01, 0.026, M.beigeDark, 0.002);
      k.position.set(cx + 0.02 - 0.22 + c * 0.03 + (r % 2) * 0.006, H + 0.03, cz + 0.5 - 0.06 + r * 0.035);
      g.add(k);
    }
    const mouse = rbox(0.06, 0.03, 0.1, M.beige, 0.012);
    mouse.position.set(cx + 0.42, H + 0.015, cz + 0.5);
    g.add(mouse);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(cx + 0.42, H + 0.02, cz + 0.45), new THREE.Vector3(cx + 0.38, H + 0.015, cz + 0.2), new THREE.Vector3(cx + 0.3, H + 0.02, cz + 0.05)]), 16, 0.004, 6), M.beigeDark);
    g.add(cable);

    // ---- paper trays and loose sheets on the left
    const tx = -0.75, tz = 0.05;
    for (let i = 0; i < 2; i++) {
      const y = H + 0.02 + i * 0.09;
      const base = rbox(0.36, 0.012, 0.28, M.tray, 0.003);
      base.position.set(tx, y, tz);
      g.add(base);
      for (const s of [-1, 1]) { const side = rbox(0.012, 0.07, 0.28, M.tray, 0.003); side.position.set(tx + s * 0.174, y + 0.035, tz); g.add(side); }
      const backW = rbox(0.36, 0.07, 0.012, M.tray, 0.003); backW.position.set(tx, y + 0.035, tz - 0.134); g.add(backW);
      const stack = rbox(0.3, 0.04 + i * 0.01, 0.22, M.paperStack, 0.002); stack.position.set(tx + 0.01, y + 0.03, tz + 0.01); g.add(stack);
    }
    const stack2 = rbox(0.28, 0.06, 0.2, M.paperStack, 0.002);
    stack2.position.set(tx + 0.42, H + 0.03, tz - 0.02);
    stack2.rotation.y = 0.05;
    g.add(stack2);
    for (let i = 0; i < 2; i++) {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297), new THREE.MeshStandardMaterial({ map: sheetTexture(), roughness: 0.95 }));
      sheet.rotation.set(-Math.PI / 2, 0, 0.35 + i * 0.5);
      sheet.position.set(-0.32 + i * 0.16, H + 0.002 + i * 0.001, 0.32);
      sheet.receiveShadow = true;
      g.add(sheet);
    }

    // ---- binders behind the computer, a mug, a plant
    for (let i = 0; i < 2; i++) {
      const b = rbox(0.06, 0.3, 0.25, M.binder, 0.006);
      b.position.set(0.86 + i * 0.075, H + 0.15, -0.28);
      b.rotation.y = 0.08 * (i ? -1 : 1);
      g.add(b);
      const lab = rbox(0.008, 0.16, 0.05, M.binderLabel, 0.002);
      lab.position.set(0.86 + i * 0.075 + 0.026, H + 0.17, -0.13);
      g.add(lab);
    }
    const mug = cyl(0.04, 0.036, 0.09, M.mug, 28);
    mug.position.set(1.0, H + 0.045, 0.05);
    g.add(mug);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 20, Math.PI), M.mug);
    handle.position.set(1.043, H + 0.045, 0.05);
    handle.rotation.set(0, 0, -Math.PI / 2);
    g.add(handle);

    this.plant = new THREE.Group();
    this.plant.position.set(1.42, 0, -0.35);
    g.add(this.plant);
    const pot = cyl(0.13, 0.11, 0.24, M.pot, 32);
    pot.position.y = 0.12;
    this.plant.add(pot);
    const soil = cyl(0.12, 0.12, 0.02, M.soil, 32);
    soil.position.y = 0.235;
    this.plant.add(soil);
    this.leaves = [];
    for (let i = 0; i < 11; i++) {
      const a = i * 0.57 + 0.3, len = 0.26 + (i % 3) * 0.07, tilt = 0.5 + (i % 2) * 0.3;
      const stem = new THREE.Group();
      stem.position.y = 0.24;
      stem.rotation.set(0, a, 0);
      this.plant.add(stem);
      const s = cyl(0.006, 0.008, len, M.leaf, 8);
      s.position.set(0, len / 2, 0);
      s.rotation.z = -tilt;
      s.position.x = Math.sin(tilt) * len / 2; s.position.y = Math.cos(tilt) * len / 2;
      stem.add(s);
      const leaf = new THREE.Mesh(leafGeometry(), M.leaf);
      leaf.scale.setScalar(0.55 + (i % 3) * 0.1);
      leaf.position.set(Math.sin(tilt) * len, Math.cos(tilt) * len, 0);
      leaf.rotation.set(0.3, 0, -tilt + 0.4);
      leaf.castShadow = true;
      stem.add(leaf);
      this.leaves.push({ stem, base: a });
    }

    // ---- chair, pulled out and turned a little
    this.chair = new THREE.Group();
    this.chair.position.set(0.8, 0, 0.62);
    this.chair.rotation.y = -0.55;
    this.chair.scale.setScalar(0.86);
    g.add(this.chair);
    const seat = rbox(0.46, 0.08, 0.46, M.leather, 0.035);
    seat.position.y = 0.46;
    this.chair.add(seat);
    const backrest = rbox(0.42, 0.4, 0.07, M.leather, 0.035);
    backrest.position.set(0, 0.7, -0.22);
    backrest.rotation.x = -0.12;
    this.chair.add(backrest);
    const spine = rbox(0.06, 0.34, 0.03, M.chairDark, 0.005);
    spine.position.set(0, 0.56, -0.235);
    spine.rotation.x = -0.12;
    this.chair.add(spine);
    const post = cyl(0.025, 0.03, 0.4, M.chairDark, 16);
    post.position.y = 0.22;
    this.chair.add(post);
    for (let i = 0; i < 5; i++) {
      const arm = rbox(0.3, 0.03, 0.04, M.chairDark, 0.006);
      arm.position.set(Math.cos(i * 1.2566) * 0.15, 0.035, Math.sin(i * 1.2566) * 0.15);
      arm.rotation.y = -i * 1.2566;
      this.chair.add(arm);
      const wheel = cyl(0.025, 0.025, 0.02, M.chairDark, 12);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(Math.cos(i * 1.2566) * 0.29, 0.025, Math.sin(i * 1.2566) * 0.29);
      this.chair.add(wheel);
    }
  }

  /** Type `text` onto the CRT over time; returns true when finished. */
  typeTo(text, t, { start = 0.8, cps = 14 } = {}) {
    const n = Math.max(0, Math.min(text.length, Math.floor((t - start) * cps)));
    const blink = Math.floor(t * 2) % 2 === 0;
    const key = `${n}|${blink}`;
    if (key !== this._typedKey) { this._typedKey = key; drawScreen(this.screenTex, text.slice(0, n), blink && n < text.length + 40); }
    return n >= text.length;
  }

  update(time, pointer) {
    // the chair turns a little toward the cursor, the leaves breathe
    this.chair.rotation.y = -0.55 + pointer.x * 0.12;
    for (const { stem, base } of this.leaves) stem.rotation.y = base + Math.sin(time * 0.6 + base) * 0.03;
  }
}

/** A monstera-ish leaf: a fat teardrop with three notches per side. */
function leafGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.09, 0.02, 0.13, 0.1, 0.11, 0.18);
  s.lineTo(0.075, 0.16); s.lineTo(0.1, 0.24);
  s.lineTo(0.05, 0.22); s.lineTo(0.06, 0.3);
  s.bezierCurveTo(0.03, 0.31, -0.03, 0.31, -0.06, 0.3);
  s.lineTo(-0.05, 0.22); s.lineTo(-0.1, 0.24);
  s.lineTo(-0.075, 0.16); s.lineTo(-0.11, 0.18);
  s.bezierCurveTo(-0.13, 0.1, -0.09, 0.02, 0, 0);
  const geo = new THREE.ShapeGeometry(s, 6);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  return t;
}

function sheetTexture() {
  const c = document.createElement('canvas');
  c.width = 210; c.height = 297;
  const x = c.getContext('2d');
  x.fillStyle = '#f4f3ef';
  x.fillRect(0, 0, 210, 297);
  x.fillStyle = '#b9b7b0';
  for (let i = 0; i < 18; i++) x.fillRect(24, 40 + i * 12, 100 + ((i * 37) % 60), 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function screenTexture() {
  const c = document.createElement('canvas');
  c.width = 720; c.height = 560;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  drawScreen(t, '', true);
  return t;
}

/** A plain terminal: light grey, a serif title, a typed line, a cursor. */
function drawScreen(tex, typed, cursor) {
  const c = tex.image;
  const x = c.getContext('2d');
  const W = c.width, H = c.height;
  x.fillStyle = '#eef0f2';
  x.fillRect(0, 0, W, H);
  // faint scanlines
  x.fillStyle = 'rgba(0,0,0,0.04)';
  for (let y = 0; y < H; y += 4) x.fillRect(0, y, W, 1);
  x.fillStyle = '#141416';
  x.font = '700 78px Georgia, "Times New Roman", serif';
  x.textAlign = 'center';
  x.fillText('Prakhar Goyal', W / 2, 210);
  x.font = '500 30px "IBM Plex Mono", ui-monospace, monospace';
  x.fillStyle = '#3c3e42';
  x.fillText('PRODUCT · 3D · AI', W / 2, 268);
  x.fillStyle = '#2d5bd1';
  x.font = '500 38px "IBM Plex Mono", ui-monospace, monospace';
  x.textAlign = 'left';
  const line = '> ' + typed + (cursor ? '_' : '');
  x.fillText(line, 70, 400);
  tex.needsUpdate = true;
}
