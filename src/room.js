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
  skin: 0xa8734c,
  hair: 0x17120f,
  chair: 0x2f3442,
  chairDark: 0x232733,
  hoodie: 0x3b5b8f,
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

    // The floor and the walls belong to the house shell (house.js).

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

    // ---- desk: long enough for a laptop, a big screen and a pen stand
    const H = 0.74;
    const top = rb(2.6, 0.07, 0.95, clay(C.white, 0.7), 0.035);
    top.position.set(0.2, H - 0.035, -0.3);
    g.add(top);
    for (const [x, z] of [[-0.95, -0.65], [1.35, -0.65], [-0.95, 0.05], [1.35, 0.05]]) {
      const leg = rb(0.1, H - 0.07, 0.1, clay(C.wood), 0.03);
      leg.position.set(x, (H - 0.07) / 2, z);
      leg.rotation.set(z > 0 ? 0.06 : -0.06, 0, x < 0 ? 0.06 : -0.06);
      g.add(leg);
    }

    // ---- the big screen, centred behind the keyboard, showing a room-design app
    this.screens = [];
    {
      const m = new THREE.Group();
      m.position.set(0.5, H, -0.56);
      m.rotation.y = -0.1;
      g.add(m);
      const stand = rb(0.12, 0.16, 0.1, clay(C.dark), 0.03);
      stand.position.y = 0.08;
      m.add(stand);
      const foot = rb(0.46, 0.03, 0.2, clay(C.dark), 0.012);
      foot.position.y = 0.015;
      m.add(foot);
      const w = 1.24, h = 0.72;
      const body = rb(w, h, 0.05, clay(C.dark, 0.6), 0.03);
      body.position.y = 0.16 + h / 2;
      m.add(body);
      const tex = designAppTexture();
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.4 }));
      screen.position.set(0, 0.16 + h / 2, 0.027);
      m.add(screen);
    }

    // ---- laptop on the left, open, angled toward the chair
    {
      const lap = new THREE.Group();
      lap.position.set(-0.62, H, -0.12);
      lap.rotation.y = 0.5;
      g.add(lap);
      const base = rb(0.56, 0.025, 0.38, clay(C.grey, 0.45), 0.012);
      base.position.y = 0.0125;
      lap.add(base);
      const pad = rb(0.16, 0.004, 0.1, clay(0xa9adb5, 0.5), 0.004);
      pad.position.set(0, 0.027, 0.1);
      lap.add(pad);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) {
        const k = rb(0.03, 0.006, 0.03, clay(C.dark, 0.7), 0.003);
        k.position.set(-0.22 + c * 0.036, 0.028, -0.14 + r * 0.038);
        lap.add(k);
      }
      const hinge = new THREE.Group();
      hinge.position.set(0, 0.02, -0.19);
      hinge.rotation.x = -0.32;         // lid stands up from the back edge, leaning back ~18°
      lap.add(hinge);
      const lid = rb(0.56, 0.36, 0.02, clay(C.grey, 0.45), 0.012);
      lid.position.y = 0.18;
      hinge.add(lid);
      const tex = laptopTexture();
      const lscreen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.31), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.4 }));
      lscreen.position.set(0, 0.18, 0.011);
      hinge.add(lscreen);
      this.screens.push({ tex, offset: 0, speed: 0.02 });
    }

    // ---- keyboard, mouse, pen stand, a small block toy
    const kb = rb(0.5, 0.03, 0.17, clay(C.white, 0.6), 0.012);
    kb.position.set(0.15, H + 0.015, 0.02);
    g.add(kb);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
      const k = rb(0.03, 0.012, 0.03, clay(C.grey, 0.7), 0.004);
      k.position.set(0.15 - 0.2 + c * 0.036, H + 0.036, 0.02 - 0.05 + r * 0.045);
      g.add(k);
    }
    const mouse = rb(0.07, 0.035, 0.11, clay(C.white, 0.6), 0.02);
    mouse.position.set(0.62, H + 0.018, 0.05);
    g.add(mouse);
    const cup = cyl(0.06, 0.055, 0.14, clay(C.orange, 0.7));
    cup.position.set(-0.95, H + 0.07, -0.52);
    g.add(cup);
    for (let i = 0; i < 5; i++) {
      const p = cyl(0.008, 0.008, 0.2, clay([C.navy, C.white, C.leaf, C.pin, C.note][i], 0.7), 8);
      p.position.set(-0.95 + Math.cos(i * 1.3) * 0.03, H + 0.19, -0.52 + Math.sin(i * 1.3) * 0.03);
      p.rotation.set(Math.cos(i) * 0.15, 0, Math.sin(i) * 0.15);
      g.add(p);
    }
    const blocks = new THREE.Group();
    blocks.position.set(1.15, H, 0.05);
    g.add(blocks);
    [[0, 0, 0, C.orange], [0.075, 0, 0, C.note], [0.0375, 0.075, 0, C.leaf], [0.0375, 0.15, 0, C.pin]].forEach(([x, y, z, c]) => {
      const b = rb(0.07, 0.07, 0.07, clay(c, 0.75), 0.012);
      b.position.set(x, y + 0.035, z);
      blocks.add(b);
    });
    const speaker = rb(0.14, 0.24, 0.14, clay(C.orange, 0.8), 0.03);
    speaker.position.set(1.3, H + 0.12, -0.45);
    g.add(speaker);
    const speakerCone = cyl(0.045, 0.045, 0.01, clay(C.orangeDeep, 0.9), 24);
    speakerCone.rotation.x = Math.PI / 2;
    speakerCone.position.set(1.3, H + 0.15, -0.378);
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

    // ---- floor plant, big soft leaves, in the back corner past the desk
    // (the doorway to the next room is in the right wall at mid-depth)
    const plant = new THREE.Group();
    plant.position.set(1.95, 0, -0.8);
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

    // ---- office chair: padded seat, tall backrest, armrests, gas lift, five-star base
    // The chair's local -z is its back. The sitter faces the desk (world -z), so
    // the chair turns around: back to the viewer, seat toward the table.
    this.chair = new THREE.Group();
    this.chair.position.set(0.2, 0, 0.42);
    this.chair.rotation.y = Math.PI + 0.15;
    g.add(this.chair);
    const shell = clay(C.chair, 0.75), trim = clay(C.dark, 0.5);
    const seat = rb(0.52, 0.1, 0.5, shell, 0.045);
    seat.position.y = 0.47;
    this.chair.add(seat);
    const backPost = rb(0.08, 0.3, 0.05, trim, 0.02);
    backPost.position.set(0, 0.6, -0.26);
    backPost.rotation.x = -0.12;
    this.chair.add(backPost);
    const back = rb(0.5, 0.62, 0.09, shell, 0.045);
    back.position.set(0, 0.92, -0.28);
    back.rotation.x = -0.12;
    this.chair.add(back);
    const lumbar = rb(0.42, 0.14, 0.03, clay(C.chairDark, 0.75), 0.015);
    lumbar.position.set(0, 0.72, -0.235);
    lumbar.rotation.x = -0.12;
    this.chair.add(lumbar);
    for (const s of [-1, 1]) {
      const post = rb(0.04, 0.18, 0.06, trim, 0.015);
      post.position.set(s * 0.27, 0.6, 0.02);
      this.chair.add(post);
      const arm = rb(0.06, 0.035, 0.3, trim, 0.015);
      arm.position.set(s * 0.27, 0.7, 0.0);
      this.chair.add(arm);
    }
    const lift = cyl(0.03, 0.035, 0.36, trim, 16);
    lift.position.y = 0.25;
    this.chair.add(lift);
    const hub = cyl(0.06, 0.07, 0.06, trim, 16);
    hub.position.y = 0.07;
    this.chair.add(hub);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 0.3;
      const spoke = rb(0.3, 0.035, 0.05, trim, 0.012);
      spoke.position.set(Math.cos(a) * 0.15, 0.045, Math.sin(a) * 0.15);
      spoke.rotation.y = -a;
      this.chair.add(spoke);
      const wheel = cyl(0.03, 0.03, 0.025, trim, 12);
      wheel.rotation.x = Math.PI / 2;
      wheel.rotation.z = a;
      wheel.position.set(Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29);
      this.chair.add(wheel);
    }
  }

  update(time, pointer) {
    for (const s of this.screens) {
      s.offset = (s.offset + s.speed * 0.016) % 1;
      s.tex.offset.y = -s.offset;
    }
    for (const { leaf, a } of this.leaves) leaf.rotation.y = a + Math.sin(time * 0.7 + a) * 0.025;
  }

  /** k = 0 chair faces the desk; k = 1 it has swivelled to face the doorway (+x). */
  leave(k) {
    this.chair.rotation.y = SEAT.ry + k * (Math.PI / 2 - SEAT.ry);
  }
}

// Where the figure sits: on the chair, facing the desk (world -z).
const SEAT = { x: 0.2, z: 0.42, ry: Math.PI + 0.15, mode: 'sit' };

/** House entry point for the study. */
export function build() {
  const room = new Room();
  return {
    group: room.group,
    spot: { ...SEAT },
    update: (t, pointer) => room.update(t, pointer),
    leave: (k) => room.leave(k),
  };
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

/** The big screen: an interior-design app, a furnished room in the viewport,
 *  a catalogue down the right side. A nod to the origin story. */
function designAppTexture() {
  const W = 1180, H = 660;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const rr = (px, py, pw, ph, r, fill) => { x.fillStyle = fill; x.beginPath(); x.roundRect(px, py, pw, ph, r); x.fill(); };
  x.fillStyle = '#f3f1ec';
  x.fillRect(0, 0, W, H);
  // top bar
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, 44);
  x.fillStyle = '#e6e3dc'; x.fillRect(0, 44, W, 2);
  rr(16, 12, 22, 20, 5, '#f29a4a');
  for (let i = 0; i < 5; i++) rr(60 + i * 76, 17, 52, 10, 5, i === 1 ? '#1c2340' : '#d9d5cc');
  rr(W - 130, 11, 114, 22, 11, '#1c2340');
  // left tool strip
  x.fillStyle = '#ffffff'; x.fillRect(0, 46, 56, H - 46);
  for (let i = 0; i < 8; i++) rr(15, 70 + i * 52, 26, 26, 7, i === 2 ? '#f29a4a' : '#e2dfd7');
  // viewport: a room in one-point perspective
  const vx = 72, vy = 62, vw = 800, vh = H - 80;
  rr(vx, vy, vw, vh, 10, '#e8e3da');
  x.save(); x.beginPath(); x.roundRect(vx, vy, vw, vh, 10); x.clip();
  // back wall + floor
  x.fillStyle = '#f7f2ea'; x.fillRect(vx, vy, vw, vh * 0.62);
  x.fillStyle = '#d7b98e';
  x.beginPath(); x.moveTo(vx, vy + vh); x.lineTo(vx + vw, vy + vh); x.lineTo(vx + vw * 0.86, vy + vh * 0.62); x.lineTo(vx + vw * 0.14, vy + vh * 0.62); x.closePath(); x.fill();
  x.fillStyle = '#efe6d6';
  x.beginPath(); x.moveTo(vx, vy + vh); x.lineTo(vx + vw * 0.14, vy + vh * 0.62); x.lineTo(vx + vw * 0.14, vy); x.lineTo(vx, vy); x.closePath(); x.fill();
  x.fillStyle = '#ede3d2';
  x.beginPath(); x.moveTo(vx + vw, vy + vh); x.lineTo(vx + vw * 0.86, vy + vh * 0.62); x.lineTo(vx + vw * 0.86, vy); x.lineTo(vx + vw, vy); x.closePath(); x.fill();
  // window with sky
  rr(vx + vw * 0.56, vy + vh * 0.12, vw * 0.22, vh * 0.32, 6, '#c8ddf2');
  x.fillStyle = '#f7f2ea'; x.fillRect(vx + vw * 0.665, vy + vh * 0.12, 6, vh * 0.32); x.fillRect(vx + vw * 0.56, vy + vh * 0.28, vw * 0.22, 6);
  // rug, sofa, cushions, coffee table, lamp, plant, picture
  rr(vx + vw * 0.2, vy + vh * 0.66, vw * 0.5, vh * 0.26, 8, '#e0b072');
  rr(vx + vw * 0.24, vy + vh * 0.5, vw * 0.36, vh * 0.2, 14, '#5c6b8a');
  rr(vx + vw * 0.22, vy + vh * 0.56, vw * 0.04, vh * 0.16, 8, '#4f5d7a');
  rr(vx + vw * 0.58, vy + vh * 0.56, vw * 0.04, vh * 0.16, 8, '#4f5d7a');
  rr(vx + vw * 0.28, vy + vh * 0.52, vw * 0.07, vh * 0.08, 6, '#f29a4a');
  rr(vx + vw * 0.49, vy + vh * 0.52, vw * 0.07, vh * 0.08, 6, '#f3d38a');
  rr(vx + vw * 0.33, vy + vh * 0.74, vw * 0.18, vh * 0.05, 6, '#8b5e3c');
  x.fillStyle = '#8b5e3c'; x.fillRect(vx + vw * 0.35, vy + vh * 0.79, 6, vh * 0.06); x.fillRect(vx + vw * 0.49, vy + vh * 0.79, 6, vh * 0.06);
  x.fillStyle = '#3f4652'; x.fillRect(vx + vw * 0.15, vy + vh * 0.42, 4, vh * 0.3);
  rr(vx + vw * 0.115, vy + vh * 0.34, vw * 0.07, vh * 0.1, 8, '#f3d38a');
  rr(vx + vw * 0.7, vy + vh * 0.56, vw * 0.06, vh * 0.16, 8, '#d9d2c5');
  for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#7fae5a' : '#5f9445'; x.beginPath(); x.ellipse(vx + vw * 0.73 + Math.cos(i * 1.3) * 22, vy + vh * 0.52 + Math.sin(i * 1.3) * 12 - 18, 20, 13, i * 0.6, 0, Math.PI * 2); x.fill(); }
  rr(vx + vw * 0.3, vy + vh * 0.16, vw * 0.16, vh * 0.2, 6, '#1c2340');
  rr(vx + vw * 0.31, vy + vh * 0.175, vw * 0.14, vh * 0.17, 4, '#f6efe2');
  x.restore();
  // right panel: catalogue
  const px = vx + vw + 16, pw = W - px - 16;
  rr(px, vy, pw, vh, 10, '#ffffff');
  rr(px + 14, vy + 14, pw - 28, 26, 13, '#f1efe9');
  const cols = ['#5c6b8a', '#e0b072', '#8b5e3c', '#7fae5a', '#f29a4a', '#d9d2c5', '#c8ddf2', '#3f4652'];
  for (let i = 0; i < 8; i++) {
    const cx = px + 14 + (i % 2) * ((pw - 28) / 2 + 6), cy = vy + 56 + Math.floor(i / 2) * 112;
    rr(cx, cy, (pw - 34) / 2, 100, 10, '#f5f3ee');
    rr(cx + 14, cy + 14, (pw - 34) / 2 - 28, 46, 8, cols[i]);
    rr(cx + 14, cy + 72, (pw - 34) / 2 - 52, 8, 4, '#d9d5cc');
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The laptop: a document with a heading and paragraphs, scrolling slowly. */
function laptopTexture() {
  const W = 640, H = 400;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#fbfaf7';
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, 30);
  x.fillStyle = '#e6e3dc'; x.fillRect(0, 30, W, 2);
  // the only place the name appears: the document open on the laptop
  x.fillStyle = '#1c2340'; x.font = '800 34px "Plus Jakarta Sans", Inter, sans-serif'; x.fillText('Prakhar Goyal', 60, 78);
  x.fillStyle = '#f29a4a'; x.font = '700 15px "Plus Jakarta Sans", Inter, sans-serif'; x.fillText('PRODUCT · 3D · AI', 60, 100);
  let seed = 11;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let row = 0; row < 15; row++) {
    const y = 128 + row * 18;
    const w = row % 5 === 4 ? 120 + rnd() * 100 : 380 + rnd() * 160;
    x.fillStyle = row % 5 === 4 ? '#f29a4a' : '#d9d5cc';
    x.beginPath(); x.roundRect(60, y, w, 7, 3); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Scrolling lines of colour-coded "code". Kept for other folds. */
export function codeTexture(aspect, variant) {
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
