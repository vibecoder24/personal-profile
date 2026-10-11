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

    // ---- rug: a woven runner under the desk and chair, with a fringe at both ends
    {
      const rugMat = clay(0xffffff, 0.95); rugMat.map = rugTexture();
      const rug = rb(2.9, 0.025, 2.0, rugMat, 0.012);
      rug.position.set(0.25, 0.0125, 0.5);
      rug.castShadow = false;
      g.add(rug);
      const fringe = clay(0xf3e2c4, 0.95);
      // tassels stick out from the two short ends, lying on the floor
      for (const s of [-1, 1]) for (let i = 0; i < 17; i++) {
        const t = cyl(0.009, 0.009, 0.1, fringe, 6);
        t.rotation.z = Math.PI / 2;
        t.position.set(0.25 + s * 1.5, 0.009, 0.5 - 0.96 + i * 0.12 + (i % 2) * 0.01);
        t.castShadow = false;
        g.add(t);
      }
    }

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

    // ---- desk clutter: a mat under the keyboard, a mug, a notebook with a pen, headphones on a hook, a cable
    const mat = rb(0.9, 0.008, 0.36, clay(C.navy, 0.95), 0.008);
    mat.position.set(0.32, H + 0.004, 0.03);
    mat.castShadow = false;
    g.add(mat);
    {
      const mug = cyl(0.045, 0.04, 0.1, clay(C.white, 0.6), 24);
      mug.position.set(0.86, H + 0.05, -0.28);
      g.add(mug);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.009, 8, 20, Math.PI), clay(C.white, 0.6));
      handle.position.set(0.9, H + 0.055, -0.28); handle.rotation.set(0, 0, -Math.PI / 2); handle.castShadow = true;
      g.add(handle);
      const coffee = cyl(0.038, 0.038, 0.004, clay(0x6b4a2b, 0.9), 20);
      coffee.position.set(0.86, H + 0.095, -0.28);
      g.add(coffee);
    }
    const notebook = rb(0.26, 0.025, 0.34, clay(C.pin, 0.9), 0.01);
    notebook.position.set(-0.3, H + 0.0125, 0.22); notebook.rotation.y = -0.25;
    g.add(notebook);
    const nbBand = rb(0.03, 0.028, 0.34, clay(C.navy, 0.9), 0.005);
    nbBand.position.set(-0.3 + 0.08, H + 0.0125, 0.22); nbBand.rotation.y = -0.25;
    g.add(nbBand);
    const pen = cyl(0.007, 0.007, 0.16, clay(C.navy, 0.6), 10);
    pen.rotation.set(Math.PI / 2, 0, 0.4); pen.position.set(-0.33, H + 0.03, 0.24);
    g.add(pen);
    {
      // headphones hung on a hook on the bookshelf's side panel
      const hp = new THREE.Group(); hp.position.set(-1.74, 1.42, -0.95); hp.rotation.y = Math.PI / 2; g.add(hp);
      const bandArc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 10, 24, Math.PI), clay(C.dark, 0.6));
      bandArc.castShadow = true; hp.add(bandArc);
      for (const s of [-1, 1]) { const cup2 = cyl(0.045, 0.045, 0.035, clay(C.dark, 0.6), 20); cup2.rotation.z = Math.PI / 2; cup2.position.set(s * 0.1, -0.02, 0); hp.add(cup2); const pad = cyl(0.04, 0.04, 0.012, clay(C.orange, 0.8), 20); pad.rotation.z = Math.PI / 2; pad.position.set(s * 0.1 - s * 0.022, -0.02, 0); hp.add(pad); }
      const hook = rb(0.03, 0.06, 0.03, clay(C.dark, 0.6), 0.01); hook.position.set(0, 0.1, -0.02); hp.add(hook);
    }
    {
      // a phone face up by the mouse, a coaster under the mug, a sticky note on the monitor bezel
      const phone = rb(0.07, 0.008, 0.14, clay(C.dark, 0.5), 0.008); phone.position.set(0.95, H + 0.004, 0.12); phone.rotation.y = 0.35; g.add(phone);
      const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.125), new THREE.MeshStandardMaterial({ color: 0x1c2340, emissive: 0x3b5b8f, emissiveIntensity: 0.6, roughness: 0.4 }));
      phoneScreen.rotation.x = -Math.PI / 2; phoneScreen.rotation.z = -0.35; phoneScreen.position.set(0.95, H + 0.0085, 0.12); g.add(phoneScreen);
      const coaster = cyl(0.06, 0.06, 0.006, clay(C.cork, 0.95), 24); coaster.position.set(0.86, H + 0.003, -0.28); g.add(coaster);
      const sticky = rb(0.07, 0.07, 0.004, clay(0xf7e28a, 0.95), 0.002); sticky.position.set(0.5 + 0.5, H + 0.16 + 0.1, -0.56 + 0.03); sticky.rotation.set(0, -0.1, 0.08); g.add(sticky);
    }
    {
      // the monitor's cable drops behind the desk to a power strip on the floor
      const pts = [new THREE.Vector3(0.5, H + 0.12, -0.6), new THREE.Vector3(0.45, H - 0.1, -0.7), new THREE.Vector3(0.3, 0.3, -0.72), new THREE.Vector3(0.05, 0.03, -0.62)];
      const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 8, false), clay(C.dark, 0.6));
      cable.castShadow = true; g.add(cable);
      const strip = rb(0.3, 0.035, 0.07, clay(C.white, 0.6), 0.01); strip.position.set(-0.08, 0.018, -0.62); g.add(strip);
    }
    // a waste bin under the desk, left
    const bin = cyl(0.13, 0.11, 0.28, clay(C.grey, 0.7), 24);
    bin.position.set(-0.6, 0.14, -0.35);
    g.add(bin);
    const binRim = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.01, 8, 28), clay(C.grey, 0.7));
    binRim.rotation.x = Math.PI / 2; binRim.position.set(-0.6, 0.28, -0.35);
    g.add(binRim);
    {
      // a crumpled paper ball in it and one on the floor beside it
      const ball = sphere(0.045, clay(C.white, 0.95), 10); ball.position.set(-0.6, 0.27, -0.35); ball.scale.set(1, 0.8, 1); g.add(ball);
      const ball2 = sphere(0.04, clay(C.white, 0.95), 10); ball2.position.set(-0.86, 0.035, -0.12); ball2.scale.set(1.1, 0.8, 1); g.add(ball2);
    }

    // ---- a tall bookshelf fills the left end of the back wall
    {
      const bs = new THREE.Group(); bs.position.set(-2.25, 0, -1.0); g.add(bs);
      const side = clay(C.wood, 0.85), shelfMat = clay(C.woodDark, 0.85);
      for (const s of [-1, 1]) { const p = rb(0.05, 2.1, 0.34, side, 0.015); p.position.set(s * 0.46, 1.05, 0); bs.add(p); }
      const top2 = rb(0.98, 0.05, 0.34, side, 0.015); top2.position.set(0, 2.1, 0); bs.add(top2);
      const back2 = rb(0.92, 2.05, 0.02, clay(0xead9bf, 0.95), 0.005); back2.position.set(0, 1.05, -0.16); back2.castShadow = false; bs.add(back2);
      const cols = [C.orange, C.navy, C.note, C.leaf, C.pin, C.white, C.wood, C.frame, C.orangeDeep, C.leafDark];
      let seed = 5; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      for (let row = 0; row < 4; row++) {
        const y = 0.12 + row * 0.5;
        const sh = rb(0.92, 0.04, 0.32, shelfMat, 0.01); sh.position.set(0, y, 0); bs.add(sh);
        if (row === 2) {
          // a row left half empty: a box and a small cactus
          const box = rb(0.3, 0.22, 0.26, clay(C.cork, 0.9), 0.015); box.position.set(-0.26, y + 0.13, 0); bs.add(box);
          const cpot = cyl(0.05, 0.045, 0.08, clay(C.pot, 0.8), 16); cpot.position.set(0.2, y + 0.06, 0.02); bs.add(cpot);
          const cac = capsule(0.035, 0.08, clay(C.leafDark, 0.85)); cac.position.set(0.2, y + 0.17, 0.02); bs.add(cac);
          continue;
        }
        let x0 = -0.42;
        while (x0 < 0.36) {
          const w = 0.035 + rnd() * 0.05, h = 0.22 + rnd() * 0.16;
          const b = rb(w, h, 0.2 + rnd() * 0.06, clay(cols[Math.floor(rnd() * cols.length)], 0.85), 0.006);
          b.position.set(x0 + w / 2, y + 0.02 + h / 2, 0.02 - rnd() * 0.04);
          if (rnd() < 0.15) b.rotation.z = 0.12;
          bs.add(b);
          x0 += w + 0.004;
        }
      }
    }

    // ---- a pendant over the desk, hung from the ceiling slab
    {
      const cord = cyl(0.006, 0.006, 1.0, clay(C.dark, 0.6), 8); cord.position.set(-0.3, 2.9, -0.3); g.add(cord);
      const rose = cyl(0.07, 0.07, 0.03, clay(C.white, 0.7), 20); rose.position.set(-0.3, 3.385, -0.3); rose.castShadow = false; g.add(rose);
      const shade = cyl(0.1, 0.24, 0.22, clay(C.orange, 0.8), 32); shade.position.set(-0.3, 2.3, -0.3); g.add(shade);
      const bulb = sphere(0.045, new THREE.MeshStandardMaterial({ color: 0xfff1cc, emissive: 0xffe2a0, emissiveIntensity: 1.2, roughness: 0.5 }), 16); bulb.position.set(-0.3, 2.21, -0.3); bulb.castShadow = false; g.add(bulb);
      const glow = new THREE.PointLight(0xffd9a0, 1.6, 4, 2); glow.position.set(-0.3, 2.15, -0.3); g.add(glow);
    }

    // ---- a wall clock, right of the corkboard
    {
      const cx = 2.05, cy = 2.15;
      const face = cyl(0.17, 0.17, 0.03, clay(C.white, 0.7), 40); face.rotation.x = Math.PI / 2; face.position.set(cx, cy, -1.235); face.castShadow = false; g.add(face);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 10, 48), clay(C.dark, 0.6)); rim.position.set(cx, cy, -1.22); rim.castShadow = false; g.add(rim);
      const hh = rb(0.012, 0.09, 0.008, clay(C.dark, 0.6), 0.003); hh.position.set(cx - 0.02, cy + 0.035, -1.214); hh.rotation.z = 0.5; g.add(hh);
      const mh = rb(0.01, 0.13, 0.008, clay(C.dark, 0.6), 0.003); mh.position.set(cx + 0.04, cy + 0.045, -1.214); mh.rotation.z = -0.7; g.add(mh);
      const dot = sphere(0.014, clay(C.orange, 0.6), 10); dot.position.set(cx, cy, -1.21); g.add(dot);
    }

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
    frame.position.set(1.6, 1.4, -1.225);
    frame.castShadow = false;
    g.add(frame);
    const frameIn = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), new THREE.MeshStandardMaterial({ map: pictureTexture(), roughness: 0.9 }));
    frameIn.position.set(1.6, 1.4, -1.197);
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

    // ---- contact shadows: soft dark pools where things meet the floor, so nothing floats
    const pool = (x, z, rx, rz, y = 0.004, a = 0.35) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), new THREE.MeshBasicMaterial({ map: poolTexture(), transparent: true, opacity: a, depthWrite: false, color: 0x3a2a1a }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1;
      g.add(m);
      return m;
    };
    this.chairPool = pool(0, 0, 0.42, 0.42, 0.03, 0.4);          // follows the chair
    for (const [x, z] of [[-0.95, -0.65], [1.35, -0.65], [-0.95, 0.05], [1.35, 0.05]]) pool(x, z, 0.13, 0.13, 0.03, 0.3);
    pool(0.2, -0.3, 1.1, 0.5, 0.028, 0.18);                      // the desk's own ambient shade
    pool(1.95, -0.8, 0.26, 0.26, 0.004, 0.35);                   // plant
    pool(-2.25, -1.0, 0.55, 0.3, 0.004, 0.3);                    // bookshelf
    pool(-0.6, -0.35, 0.17, 0.17, 0.004, 0.3);                   // bin
  }

  update(time, pointer) {
    for (const s of this.screens) {
      s.offset = (s.offset + s.speed * 0.016) % 1;
      s.tex.offset.y = -s.offset;
    }
    for (const { leaf, a } of this.leaves) leaf.rotation.y = a + Math.sin(time * 0.7 + a) * 0.025;
    this.chairPool.position.x = this.chair.position.x; this.chairPool.position.z = this.chair.position.z;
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
    // the wide shot: a little lower and closer than the default, desk and bookshelf both in
    camera: { pos: [2.4, 2.55, 5.5], look: [-0.25, 0.95, -0.3] },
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

/** A woven rug: a cream field with a terracotta border and a simple diamond repeat. */
function rugTexture() {
  const W = 1024, H = 704;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  // a kilim: sand field, a terracotta border, three broad stripes across the middle with a few diamonds
  x.fillStyle = '#efd7a8'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#d98a46'; x.fillRect(36, 36, W - 72, H - 72);
  x.fillStyle = '#efd7a8'; x.fillRect(64, 64, W - 128, H - 128);
  x.strokeStyle = '#d98a46'; x.lineWidth = 6; x.strokeRect(92, 92, W - 184, H - 184);
  const stripes = [[200, 70, '#e4a65c'], [317, 70, '#c97a3f'], [434, 70, '#e4a65c']];
  for (const [y, h, col] of stripes) { x.fillStyle = col; x.fillRect(120, y, W - 240, h); }
  x.fillStyle = '#efd7a8';
  for (let i = 0; i < 6; i++) {
    const cx = 200 + i * 125, cy = 352, r = 18;
    x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.closePath(); x.fill();
  }
  // weave: fine lines across, a touch of darkening at the ends
  x.strokeStyle = 'rgba(120,70,20,0.08)'; x.lineWidth = 1;
  for (let y = 0; y < H; y += 4) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A soft contact shadow: a dark radial pool laid on the floor under something, so it does not float. */
export function contactPool(rx, rz, opacity = 0.35, y = 0.004) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), new THREE.MeshBasicMaterial({ map: poolTexture(), transparent: true, opacity, depthWrite: false, color: 0x3a2a1a }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 1;
  return m;
}

/** A radial dark pool, used for contact shadows. */
let _pool = null;
export function poolTexture() {
  if (_pool) return _pool;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, S, S);
  _pool = new THREE.CanvasTexture(c);
  return _pool;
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
