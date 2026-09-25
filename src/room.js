// Fold 1 vignette in the soft "clay" register: rounded forms, matte
// materials, a warm palette, one detailed corner of a room. Primitives only.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = {
  cream: 0xf6efe2,
  navy: 0x1c2340,
  wood: 0xd9a86c,
  woodDark: 0xc48f55,
  white: 0xfafafa,
  grey: 0xb9bcc4,
  dark: 0x2a2d36,
  screen: 0x1f2330,
  orange: 0xf29a4a,
  orangeDeep: 0xe0842f,
  rug: 0xf0b45b,
  rugDark: 0xe39a3b,
  cork: 0xd6b07f,
  corkFrame: 0xc99a63,
  note: 0xa7c8ec,
  note2: 0xfff6dc,
  pin: 0xd64b5a,
  frame: 0x9db4dc,
  frameInner: 0xdbe6f6,
  leaf: 0x8fc94b,
  leafDark: 0x6faf3a,
  pot: 0xd8d2c8,
  potBand: 0xb9b2a6,
  skin: 0xf3cba6,
  hair: 0x6b4630,
  hoodie: 0x2b2f3a,
  pants: 0x1f222b,
  shoe: 0x111318,
  sole: 0xfafafa,
};

export function clay(color, roughness = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}
export function rb(w, h, d, material, r = 0.03, seg = 4) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, Math.min(w, h, d) / 2.05)), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function sphere(r, material, s = 32) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, s, s), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function capsule(r, len, material) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 20), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function cyl(rt, rbot, h, material, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rbot, h, seg), material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export class Room {
  constructor() {
    this.group = new THREE.Group();
    const g = this.group;

    // ---- floor and wall: invisible, they only catch shadows
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 20), new THREE.ShadowMaterial({ opacity: 0.1 }));
    wall.position.set(0, 5, -1.25);
    wall.receiveShadow = true;
    g.add(wall);

    // ---- rug: two flat rounded slabs with an inner border
    const rug = rb(3.6, 0.03, 2.6, clay(C.rug), 0.02);
    rug.position.set(0.1, 0.015, 0.45);
    g.add(rug);
    const rugRing = rb(3.0, 0.032, 2.0, clay(C.rugDark), 0.02);
    rugRing.position.set(0.1, 0.016, 0.45);
    g.add(rugRing);
    const rugInner = rb(2.6, 0.034, 1.6, clay(C.rug), 0.02);
    rugInner.position.set(0.1, 0.017, 0.45);
    g.add(rugInner);

    // ---- desk
    const H = 0.74;
    const top = rb(2.3, 0.07, 0.95, clay(C.white, 0.7), 0.035);
    top.position.set(0.2, H - 0.035, -0.3);
    g.add(top);
    for (const [x, z] of [[-0.8, -0.65], [1.2, -0.65], [-0.8, 0.05], [1.2, 0.05]]) {
      const leg = rb(0.1, H - 0.07, 0.1, clay(C.wood), 0.03);
      leg.position.set(x, (H - 0.07) / 2, z);
      leg.rotation.set(z > 0 ? 0.06 : -0.06, 0, x < 0 ? 0.06 : -0.06);
      g.add(leg);
    }

    // ---- two monitors with code on them
    this.screens = [];
    for (const [x, rot, w] of [[-0.42, 0.38, 0.86], [0.62, -0.22, 0.9]]) {
      const m = new THREE.Group();
      m.position.set(x, H, -0.52);
      m.rotation.y = rot;
      g.add(m);
      const stand = rb(0.1, 0.14, 0.1, clay(C.dark), 0.03);
      stand.position.y = 0.07;
      m.add(stand);
      const foot = rb(0.34, 0.03, 0.18, clay(C.dark), 0.012);
      foot.position.y = 0.015;
      m.add(foot);
      const body = rb(w, 0.56, 0.05, clay(C.dark, 0.6), 0.03);
      body.position.y = 0.42;
      m.add(body);
      const tex = codeTexture(w / 0.5, x < 0 ? 0 : 1);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, 0.5), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.4 }));
      screen.position.set(0, 0.42, 0.027);
      m.add(screen);
      this.screens.push({ tex, offset: 0, speed: x < 0 ? 0.03 : 0.045 });
    }

    // ---- keyboard, mouse, pen cup, a small block toy
    const kb = rb(0.5, 0.03, 0.17, clay(C.white, 0.6), 0.012);
    kb.position.set(0.1, H + 0.015, 0.02);
    g.add(kb);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
      const k = rb(0.03, 0.012, 0.03, clay(C.grey, 0.7), 0.004);
      k.position.set(0.1 - 0.2 + c * 0.036, H + 0.036, 0.02 - 0.05 + r * 0.045);
      g.add(k);
    }
    const mouse = rb(0.07, 0.035, 0.11, clay(C.white, 0.6), 0.02);
    mouse.position.set(0.55, H + 0.018, 0.05);
    g.add(mouse);
    const cup = cyl(0.06, 0.055, 0.14, clay(C.white, 0.6));
    cup.position.set(-0.95, H + 0.07, -0.45);
    g.add(cup);
    for (let i = 0; i < 5; i++) {
      const p = cyl(0.008, 0.008, 0.2, clay([C.orange, C.navy, C.leaf, C.pin, C.note][i], 0.7), 8);
      p.position.set(-0.95 + Math.cos(i * 1.3) * 0.03, H + 0.19, -0.45 + Math.sin(i * 1.3) * 0.03);
      p.rotation.set(Math.cos(i) * 0.15, 0, Math.sin(i) * 0.15);
      g.add(p);
    }
    const blocks = new THREE.Group();
    blocks.position.set(1.1, H, 0.05);
    g.add(blocks);
    [[0, 0, 0, C.orange], [0.075, 0, 0, C.note], [0.0375, 0.075, 0, C.leaf], [0.0375, 0.15, 0, C.pin]].forEach(([x, y, z, c]) => {
      const b = rb(0.07, 0.07, 0.07, clay(c, 0.75), 0.012);
      b.position.set(x, y + 0.035, z);
      blocks.add(b);
    });
    const speaker = rb(0.14, 0.24, 0.14, clay(C.orange, 0.8), 0.03);
    speaker.position.set(1.28, H + 0.12, -0.35);
    g.add(speaker);
    const speakerCone = cyl(0.045, 0.045, 0.01, clay(C.orangeDeep, 0.9), 24);
    speakerCone.rotation.x = Math.PI / 2;
    speakerCone.position.set(1.28, H + 0.15, -0.278);
    g.add(speakerCone);

    // ---- on the wall: shelf with a book and a plant, a corkboard, a picture frame
    const shelf = rb(0.8, 0.05, 0.28, clay(C.wood), 0.015);
    shelf.position.set(-1.0, 1.72, -1.1);
    g.add(shelf);
    const book = rb(0.14, 0.26, 0.2, clay(C.orange, 0.8), 0.01);
    book.position.set(-1.28, 1.88, -1.1);
    book.rotation.z = 0.02;
    g.add(book);
    const book2 = rb(0.06, 0.24, 0.2, clay(C.wood), 0.01);
    book2.position.set(-1.17, 1.87, -1.1);
    g.add(book2);
    const miniPot = cyl(0.07, 0.06, 0.12, clay(C.white, 0.6));
    miniPot.position.set(-0.86, 1.8, -1.1);
    g.add(miniPot);
    for (let i = 0; i < 4; i++) {
      const l = sphere(0.055, clay(i % 2 ? C.leaf : C.leafDark, 0.85), 20);
      l.scale.set(1, 0.8, 1);
      l.position.set(-0.86 + Math.cos(i * 1.6) * 0.05, 1.9 + (i % 2) * 0.04, -1.1 + Math.sin(i * 1.6) * 0.05);
      g.add(l);
    }
    const cork = rb(1.0, 0.8, 0.04, clay(C.cork, 0.95), 0.02);
    cork.position.set(0.55, 1.95, -1.2);
    g.add(cork);
    const corkFrame = rb(1.08, 0.88, 0.03, clay(C.corkFrame, 0.9), 0.02);
    corkFrame.position.set(0.55, 1.95, -1.215);
    g.add(corkFrame);
    for (const [nx, ny, nc, nr] of [[0.35, 2.08, C.note, -0.08], [0.78, 1.82, C.note2, 0.1]]) {
      const n = rb(0.22, 0.26, 0.01, clay(nc, 0.95), 0.005);
      n.position.set(nx, ny, -1.17);
      n.rotation.z = nr;
      g.add(n);
      const pin = sphere(0.03, clay(C.pin, 0.5), 16);
      pin.position.set(nx, ny + 0.11, -1.15);
      g.add(pin);
    }
    const frame = rb(0.62, 0.5, 0.05, clay(C.frame, 0.8), 0.03);
    frame.position.set(1.4, 1.45, -1.2);
    frame.rotation.z = -0.1;
    g.add(frame);
    const frameIn = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), new THREE.MeshStandardMaterial({ map: pictureTexture(), roughness: 0.9 }));
    frameIn.position.set(1.4, 1.45, -1.172);
    frameIn.rotation.z = -0.1;
    g.add(frameIn);

    // ---- floor plant, big soft leaves
    const plant = new THREE.Group();
    plant.position.set(2.0, 0, 0.3);
    g.add(plant);
    const pot = cyl(0.19, 0.15, 0.36, clay(C.pot, 0.8));
    pot.position.y = 0.18;
    plant.add(pot);
    const band = cyl(0.195, 0.195, 0.06, clay(C.potBand, 0.8));
    band.position.y = 0.33;
    plant.add(band);
    this.leaves = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.25 + 0.4;
      const leaf = new THREE.Group();
      leaf.position.y = 0.34;
      leaf.rotation.y = a;
      plant.add(leaf);
      const blade = new THREE.Mesh(leafGeo(), clay(i % 2 ? C.leaf : C.leafDark, 0.85));
      blade.rotation.z = -0.35 - (i % 3) * 0.12;
      blade.castShadow = true;
      leaf.add(blade);
      this.leaves.push({ leaf, a });
    }

    // ---- chair: white shell on a cantilever base
    this.chair = new THREE.Group();
    this.chair.position.set(0.15, 0, 0.42);
    this.chair.rotation.y = 0.15;
    g.add(this.chair);
    const seat = rb(0.5, 0.07, 0.48, clay(C.white, 0.7), 0.035);
    seat.position.y = 0.45;
    this.chair.add(seat);
    const back = rb(0.48, 0.5, 0.07, clay(C.white, 0.7), 0.035);
    back.position.set(0, 0.74, -0.22);
    back.rotation.x = -0.1;
    this.chair.add(back);
    const basePath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.42, 0.05), new THREE.Vector3(0, 0.3, 0.25), new THREE.Vector3(0, 0.03, 0.3), new THREE.Vector3(0, 0.03, -0.32),
    ]);
    const base = new THREE.Mesh(new THREE.TubeGeometry(basePath, 24, 0.028, 12), clay(C.grey, 0.5));
    base.castShadow = true;
    this.chair.add(base);
    const baseBar = rb(0.44, 0.05, 0.05, clay(C.grey, 0.5), 0.02);
    baseBar.position.set(0, 0.03, -0.32);
    this.chair.add(baseBar);
    const baseBar2 = rb(0.44, 0.05, 0.05, clay(C.grey, 0.5), 0.02);
    baseBar2.position.set(0, 0.03, 0.3);
    this.chair.add(baseBar2);
  }

  update(time, pointer) {
    for (const s of this.screens) {
      s.offset = (s.offset + s.speed * 0.016) % 1;
      s.tex.offset.y = -s.offset;
    }
    for (const { leaf, a } of this.leaves) leaf.rotation.y = a + Math.sin(time * 0.7 + a) * 0.025;
  }
}

function leafGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.16, 0.05, 0.2, 0.35, 0.05, 0.62);
  s.bezierCurveTo(-0.06, 0.4, -0.14, 0.2, 0, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 16 });
  geo.rotateY(Math.PI / 2);
  return geo;
}

/** Scrolling lines of colour-coded "code". Repeats vertically. */
function codeTexture(aspect, variant) {
  const H = 512, W = Math.round(H * aspect);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#1f2330';
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#2a2f3d';
  x.fillRect(0, 0, W, 26);
  const cols = ['#f29a4a', '#8fc94b', '#a7c8ec', '#e8e8ea', '#d64b5a', '#c9a6ff'];
  let seed = variant * 7 + 3;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let row = 0; row < 26; row++) {
    const y = 48 + row * 18;
    let px = 24 + Math.floor(rnd() * 3) * 22;
    const n = 2 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const w = 20 + rnd() * 70;
      x.fillStyle = cols[Math.floor(rnd() * cols.length)];
      x.fillRect(px, y, w, 8);
      px += w + 10;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

function pictureTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 196;
  const x = c.getContext('2d');
  x.fillStyle = '#dbe6f6';
  x.fillRect(0, 0, 256, 196);
  x.fillStyle = '#fafafa';
  x.beginPath(); x.moveTo(30, 160); x.lineTo(100, 80); x.lineTo(140, 125); x.lineTo(170, 100); x.lineTo(226, 160); x.closePath(); x.fill();
  x.beginPath(); x.arc(186, 56, 20, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
