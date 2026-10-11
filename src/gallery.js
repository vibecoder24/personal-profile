// The living room: a photographer's. Wildlife prints with white mats on the wall
// above a deep sofa, a picture light over each, a telephoto lens and a camera on
// the coffee table, a camera bag on the floor, a tripod by the window side, a big
// plant, an arc lamp. Play: pick a print and the camera moves in close.

import * as THREE from 'three';
import { clay, rb, sphere, cyl, capsule, contactPool } from './room.js';
import { lerp } from './util.js';

const WOOD_DARK = 0x8a5a3a, INK = 0x2a2d36, CREAM = 0xf6efe2, BRASS = 0xd9b25a, TEAL = 0x2f5f6b, OLIVE = 0x6d7a4f;

// The prints: a subject each, drawn as a silhouette on a warm gradient. Placeholders
// until the photographs arrive; the card says so.
const PRINTS = [
  { id: 'elephant', label: 'Elephant', x: -0.95, y: 2.2, w: 0.78, h: 0.56, sky: ['#f6d9b0', '#e8a86a'], ground: '#9c6a3c', draw: elephant },
  { id: 'tiger', label: 'Tiger', x: -0.1, y: 2.25, w: 0.62, h: 0.78, sky: ['#f2e2c4', '#c9c07a'], ground: '#5f7a3a', draw: tiger },
  { id: 'heron', label: 'Heron', x: 0.72, y: 2.2, w: 0.78, h: 0.56, sky: ['#dfe9ee', '#9fb8c9'], ground: '#4f6f80', draw: heron },
  { id: 'deer', label: 'Deer', x: -0.55, y: 1.52, w: 0.5, h: 0.38, sky: ['#f7e8d0', '#e7b784'], ground: '#7b5a3d', draw: deer },
  { id: 'kingfisher', label: 'Kingfisher', x: 0.3, y: 1.52, w: 0.5, h: 0.38, sky: ['#eef2e4', '#b9cf9a'], ground: '#3f6a5a', draw: kingfisher },
];

export function build({ index = 4, accent = 0xf2b45a } = {}) {
  const g = new THREE.Group();
  const woodDark = clay(WOOD_DARK, 0.85), ink = clay(INK, 0.7), brass = clay(BRASS, 0.45);

  // ---- the sofa against the back wall, deep and low, mustard cushions, a throw
  const SOFA = { x: -0.1, z: -0.55, w: 2.5 };
  const sofa = new THREE.Group(); sofa.position.set(SOFA.x, 0, SOFA.z); g.add(sofa);
  const teal = clay(TEAL, 0.95);
  const base = rb(SOFA.w, 0.18, 0.95, teal, 0.06); base.position.y = 0.2; sofa.add(base);
  for (const s of [-1, 1]) { const seat = rb(SOFA.w / 2 - 0.3, 0.18, 0.62, teal, 0.07); seat.position.set(s * (SOFA.w / 4 - 0.13), 0.37, 0.1); sofa.add(seat); }
  const back = rb(SOFA.w - 0.5, 0.58, 0.22, teal, 0.08); back.position.set(0, 0.57, -0.36); sofa.add(back);
  for (const s of [-1, 1]) { const arm = rb(0.26, 0.5, 0.95, teal, 0.1); arm.position.set(s * (SOFA.w / 2 - 0.13), 0.39, 0); sofa.add(arm); }
  for (const [s, c] of [[-1, accent], [1, 0xf7dcae]]) { const cu = rb(0.42, 0.34, 0.16, clay(c, 0.95), 0.06); cu.position.set(s * 0.6, 0.64, -0.2); cu.rotation.set(-0.18, 0, s * 0.08); sofa.add(cu); }
  const throwB = rb(0.7, 0.05, 0.9, clay(0xe9c6a8, 1), 0.02); throwB.position.set(0.85, 0.48, 0.05); throwB.rotation.y = 0.1; sofa.add(throwB);
  for (const [x, z] of [[-1, -0.35], [1, -0.35], [-1, 0.35], [1, 0.35]]) { const l = cyl(0.03, 0.035, 0.12, woodDark, 10); l.position.set(x * (SOFA.w / 2 - 0.15), 0.06, z); sofa.add(l); }
  const binos = new THREE.Group(); binos.position.set(-0.7, 0.5, 0.15); binos.rotation.y = 0.6; sofa.add(binos);
  for (const s of [-1, 1]) { const b = cyl(0.035, 0.045, 0.14, ink, 14); b.rotation.x = Math.PI / 2; b.position.x = s * 0.045; binos.add(b); }
  sofa.add(contactPool(SOFA.w / 2 + 0.1, 0.6, 0.32));

  // ---- the prints on the wall above, each with a white mat, a thin dark frame and a picture light
  const prints = PRINTS.map((p) => {
    const grp = new THREE.Group(); grp.position.set(p.x, p.y, -1.22); g.add(grp);
    const frame = rb(p.w + 0.06, p.h + 0.06, 0.035, ink, 0.006); frame.position.z = -0.01; grp.add(frame);
    const mat = rb(p.w, p.h, 0.03, clay(0xfbfaf6, 0.9), 0.003); grp.add(mat);
    const tex = printTexture(p);
    const img = new THREE.Mesh(new THREE.PlaneGeometry(p.w - 0.1, p.h - 0.1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    img.position.z = 0.016; img.receiveShadow = true; grp.add(img);
    const light = rb(p.w * 0.6, 0.035, 0.09, brass, 0.012); light.position.set(0, p.h / 2 + 0.07, 0.06); light.castShadow = false; grp.add(light);
    const stem = cyl(0.008, 0.008, 0.1, brass, 8); stem.rotation.x = Math.PI / 2; stem.position.set(0, p.h / 2 + 0.07, 0.015); grp.add(stem);
    const glow = new THREE.SpotLight(0xffe2b8, 0.0, 2.0, 0.6, 0.6, 1.5); glow.position.set(0, p.h / 2 + 0.05, 0.08); glow.target.position.set(0, 0, 0.02); grp.add(glow, glow.target);
    return { ...p, group: grp, glow, tex };
  });

  // ---- the coffee table: the telephoto lens, a camera body, a lens cap, an open photo book
  const TABLE = { x: 0.1, z: 0.75 };
  const top = rb(1.3, 0.05, 0.6, woodDark, 0.02); top.position.set(TABLE.x, 0.42, TABLE.z); g.add(top);
  const shelf = rb(1.1, 0.03, 0.45, woodDark, 0.01); shelf.position.set(TABLE.x, 0.15, TABLE.z); g.add(shelf);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = cyl(0.025, 0.03, 0.42, woodDark, 10); leg.position.set(TABLE.x + sx * 0.58, 0.21, TABLE.z + sz * 0.24); g.add(leg); }
  g.add(contactPool(0.75, 0.4, 0.3)).position.set(TABLE.x, 0.004, TABLE.z);
  const lens = new THREE.Group(); lens.position.set(TABLE.x - 0.25, 0.445 + 0.07, TABLE.z - 0.05); lens.rotation.y = 0.35; g.add(lens);
  const barrel = cyl(0.07, 0.06, 0.5, clay(0xf0ead8, 0.5), 24); barrel.rotation.z = Math.PI / 2; lens.add(barrel);
  const hood = cyl(0.09, 0.075, 0.12, clay(0xf0ead8, 0.5), 24); hood.rotation.z = Math.PI / 2; hood.position.x = 0.3; lens.add(hood);
  for (const x of [-0.12, 0.02, 0.16]) { const ring = cyl(0.072, 0.072, 0.04, ink, 24); ring.rotation.z = Math.PI / 2; ring.position.x = x; lens.add(ring); }
  const mount = cyl(0.05, 0.05, 0.06, ink, 20); mount.rotation.z = Math.PI / 2; mount.position.x = -0.28; lens.add(mount);
  const foot = rb(0.12, 0.05, 0.05, ink, 0.01); foot.position.set(0.0, -0.075, 0); lens.add(foot);
  const body = new THREE.Group(); body.position.set(TABLE.x + 0.35, 0.445, TABLE.z - 0.08); body.rotation.y = -0.5; g.add(body);
  const cam = rb(0.17, 0.11, 0.08, ink, 0.015); cam.position.y = 0.055; body.add(cam);
  const grip = rb(0.05, 0.11, 0.1, ink, 0.015); grip.position.set(-0.07, 0.055, 0.01); body.add(grip);
  const prism = rb(0.06, 0.04, 0.06, ink, 0.01); prism.position.set(0.01, 0.125, -0.01); body.add(prism);
  const camLens = cyl(0.035, 0.04, 0.05, ink, 20); camLens.rotation.x = Math.PI / 2; camLens.position.set(0.01, 0.055, 0.06); body.add(camLens);
  const glass = cyl(0.025, 0.025, 0.01, clay(0x4a7fb5, 0.2), 16); glass.rotation.x = Math.PI / 2; glass.position.set(0.01, 0.055, 0.086); body.add(glass);
  const strap = capsule(0.008, 0.28, clay(0xd64b5a, 0.9)); strap.rotation.z = 1.2; strap.position.set(0.1, 0.02, 0.1); body.add(strap);
  const cap = cyl(0.045, 0.045, 0.012, ink, 20); cap.position.set(TABLE.x + 0.05, 0.451, TABLE.z + 0.18); g.add(cap);
  const book = new THREE.Group(); book.position.set(TABLE.x + 0.3, 0.445, TABLE.z + 0.15); book.rotation.y = 0.25; g.add(book);
  for (const s of [-1, 1]) { const page = rb(0.22, 0.012, 0.3, clay(0xfbfaf6, 0.95), 0.003); page.position.set(s * 0.11, 0.006, 0); page.rotation.z = s * 0.06; book.add(page); const pic = rb(0.16, 0.013, 0.2, clay(s < 0 ? 0xe8a86a : 0x9fb8c9, 0.9), 0.002); pic.position.set(s * 0.11, 0.0075, 0); pic.rotation.z = s * 0.06; book.add(pic); }

  // ---- the camera bag on the floor, open, with a spare lens inside
  const bag = new THREE.Group(); bag.position.set(-1.1, 0, 1.2); bag.rotation.y = 0.5; g.add(bag);
  const bagBody = rb(0.5, 0.3, 0.3, clay(OLIVE, 0.95), 0.06); bagBody.position.y = 0.15; bag.add(bagBody);
  const flap = rb(0.5, 0.04, 0.3, clay(0x5b6742, 0.95), 0.02); flap.position.set(0, 0.31, -0.2); flap.rotation.x = -0.9; bag.add(flap);
  const spare = cyl(0.05, 0.05, 0.14, ink, 16); spare.rotation.z = Math.PI / 2; spare.position.set(0.05, 0.3, 0.0); bag.add(spare);
  const bagStrap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 8, 24, Math.PI), clay(INK, 0.8)); bagStrap.position.set(0, 0.3, 0.0); bag.add(bagStrap);
  bag.add(contactPool(0.32, 0.22, 0.3));

  // ---- the tripod by the right wall, camera on it, pointed at the room
  const tripod = new THREE.Group(); tripod.position.set(2.0, 0, 0.5); tripod.rotation.y = -1.3; g.add(tripod);   // the lens points into the room
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; const leg = cyl(0.012, 0.016, 1.0, ink, 10); leg.position.set(Math.cos(a) * 0.12, 0.49, Math.sin(a) * 0.12); leg.rotation.set(Math.sin(a) * 0.24, 0, -Math.cos(a) * 0.24); tripod.add(leg); }
  const column = cyl(0.016, 0.016, 0.3, ink, 10); column.position.y = 1.08; tripod.add(column);
  const head = rb(0.08, 0.07, 0.08, ink, 0.02); head.position.y = 1.26; tripod.add(head);
  const tCam = rb(0.17, 0.11, 0.08, ink, 0.015); tCam.position.set(0, 1.35, 0); tripod.add(tCam);
  const tLens = cyl(0.045, 0.055, 0.28, clay(0xf0ead8, 0.5), 20); tLens.rotation.x = Math.PI / 2; tLens.position.set(0, 1.35, 0.18); tripod.add(tLens);
  const tRing = cyl(0.056, 0.056, 0.03, ink, 20); tRing.rotation.x = Math.PI / 2; tRing.position.set(0, 1.35, 0.1); tripod.add(tRing);
  tripod.add(contactPool(0.24, 0.24, 0.28));

  // ---- the arc lamp on the left, the big plant back-right, the sideboard by the door with prints leaning
  const lamp = new THREE.Group(); lamp.position.set(-2.3, 0, -0.4); g.add(lamp);
  const lampBase = cyl(0.26, 0.28, 0.06, clay(0xd8d2c8, 0.8), 28); lampBase.position.y = 0.03; lamp.add(lampBase);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.018, 8, 48, Math.PI / 2), brass); arc.position.set(1.25, 0.9, 0); arc.rotation.z = Math.PI / 2; lamp.add(arc);
  const stemL = cyl(0.018, 0.018, 0.9, brass, 10); stemL.position.y = 0.45; lamp.add(stemL);
  const shade = cyl(0.13, 0.24, 0.3, clay(CREAM, 0.9), 28); shade.position.set(1.25, 2.0, 0); lamp.add(shade);   // narrow at the top, bell below
  const bulbGlow = new THREE.PointLight(0xffe0b8, 0.8, 4, 2); bulbGlow.position.set(1.25, 1.85, 0); lamp.add(bulbGlow);
  const plant = new THREE.Group(); plant.position.set(2.35, 0, -0.75); g.add(plant);
  const pot = cyl(0.26, 0.2, 0.46, clay(0xc9a07a, 0.9), 24); pot.position.y = 0.23; plant.add(pot);
  const soil = cyl(0.24, 0.24, 0.03, clay(0x5b4433, 1), 24); soil.position.y = 0.45; plant.add(soil);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, h = 0.8 + (i % 3) * 0.35;
    const stem = cyl(0.012, 0.016, h, clay(0x4f8a3f, 0.9), 8); stem.position.set(Math.cos(a) * 0.08, 0.45 + h / 2, Math.sin(a) * 0.08); stem.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); plant.add(stem);
    // a long leaf pointing out from the stem, drooping, with a pale vein
    const leaf = new THREE.Group(); leaf.position.set(Math.cos(a) * (0.08 + h * 0.3), 0.45 + h * 0.95, Math.sin(a) * (0.08 + h * 0.3)); leaf.rotation.set(0, -a + Math.PI / 2, 0); leaf.rotateX(0.55); plant.add(leaf);
    const blade = sphere(0.2, clay(i % 2 ? 0x4f8a3f : 0x5f9c4a, 0.9), 18); blade.scale.set(0.55, 0.06, 1.0); blade.position.z = 0.16; leaf.add(blade);
    const vein = rb(0.012, 0.014, 0.36, clay(0x9fd48a, 0.9), 0.004); vein.position.set(0, 0.012, 0.16); vein.castShadow = false; leaf.add(vein);
  }
  plant.add(contactPool(0.32, 0.32, 0.3));
  const side = rb(1.2, 0.6, 0.4, clay(0xe6d3b8, 0.9), 0.03); side.position.set(-2.4, 0.3, 1.95); side.rotation.y = Math.PI / 2; g.add(side);   // past the door
  for (const z of [1.7, 2.2]) { const dr = rb(0.4, 0.4, 0.01, clay(0xd9c3a0, 0.9), 0.005); dr.position.set(-2.19, 0.3, z); dr.rotation.y = Math.PI / 2; g.add(dr); const kn = sphere(0.015, brass, 8); kn.position.set(-2.18, 0.3, z); g.add(kn); }
  g.add(contactPool(0.3, 0.7, 0.3)).position.set(-2.4, 0.004, 1.95);
  const oldCam = rb(0.16, 0.1, 0.07, clay(0x7a6a58, 0.6), 0.012); oldCam.position.set(-2.4, 0.65, 1.75); oldCam.rotation.y = Math.PI / 2 + 0.3; g.add(oldCam);
  const oldLens = cyl(0.03, 0.03, 0.04, ink, 16); oldLens.rotation.z = Math.PI / 2; oldLens.position.set(-2.35, 0.65, 1.73); g.add(oldLens);
  const stack = rb(0.3, 0.06, 0.4, clay(0xfbfaf6, 0.9), 0.005); stack.position.set(-2.4, 0.63, 2.15); g.add(stack);
  const cactus = capsule(0.04, 0.12, clay(0x5f9c4a, 0.9)); cactus.position.set(-2.4, 0.76, 2.42); g.add(cactus);
  const cactusPot = cyl(0.06, 0.05, 0.08, clay(0xd9a07a, 0.9), 16); cactusPot.position.set(-2.4, 0.64, 2.42); g.add(cactusPot);
  for (let i = 0; i < 2; i++) {   // two prints leaning on the back wall in the corner, waiting to be hung
    const lean = rb(0.5 - i * 0.1, 0.4 - i * 0.06, 0.03, clay(0xfbfaf6, 0.9), 0.004); lean.position.set(-2.45 + i * 0.08, 0.2 - i * 0.03, -1.05 + i * 0.06); lean.rotation.x = -0.12; g.add(lean);
    const leanPic = rb(0.38 - i * 0.1, 0.28 - i * 0.06, 0.032, clay(i ? 0x9fb8c9 : 0xe8a86a, 0.9), 0.003); leanPic.position.copy(lean.position); leanPic.rotation.copy(lean.rotation); leanPic.position.z += 0.002; g.add(leanPic);
  }

  // ---- the rug
  const rug = cyl(1.25, 1.25, 0.03, clay(0xf1e1cc, 1), 56); rug.position.set(TABLE.x, 0.015, TABLE.z + 0.2); rug.castShadow = false; g.add(rug);
  const rugRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 56), clay(accent, 1)); rugRing.rotation.x = -Math.PI / 2; rugRing.scale.z = 0.3; rugRing.position.set(TABLE.x, 0.035, TABLE.z + 0.2); rugRing.castShadow = false; g.add(rugRing);

  // ---- play: pick a print, the camera goes in close and its light comes up
  let mode = 'wall', playing = false;
  const play = {
    get dragging() { return false; },
    anchor: [0, 2.9, -1.0],
    enter() { playing = true; mode = 'wall'; return { modes: [{ id: 'wall', label: 'The wall' }, ...PRINTS.map((p) => ({ id: p.id, label: p.label }))], mode }; },
    exit() { playing = false; mode = 'wall'; },
    setMode(id) { mode = id; },
    camera() {
      const p = prints.find((q) => q.id === mode);
      if (!p) return { pos: [0.6, 2.2, 5.2], look: [-0.1, 1.75, -1.2], orbit: true };
      return { pos: [p.x + 0.25, p.y + 0.15, 1.2], look: [p.x, p.y, -1.22] };
    },
    hover() { return false; },
    down() { return false; },
    move() {},
    up() {},
  };

  return {
    group: g,
    spot: { x: -1.6, z: 0.9, ry: 0.3, mode: 'stand' },
    play,
    update(t) {
      for (const p of prints) p.glow.intensity = lerp(p.glow.intensity, playing && (mode === p.id || mode === 'wall') ? (mode === p.id ? 2.2 : 0.9) : 0.6, 0.08);
      bulbGlow.intensity = 0.8 + Math.sin(t * 1.3) * 0.05;
    },
    dispose() { for (const p of prints) p.tex.dispose(); },
  };
}

// ------------------------------------------------------------ the prints
function printTexture(p) {
  const Wd = 512, Hd = Math.round(512 * p.h / p.w), c = document.createElement('canvas'); c.width = Wd; c.height = Hd;
  const x = c.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, Hd); sky.addColorStop(0, p.sky[0]); sky.addColorStop(1, p.sky[1]);
  x.fillStyle = sky; x.fillRect(0, 0, Wd, Hd);
  x.fillStyle = p.ground; x.fillRect(0, Hd * 0.72, Wd, Hd * 0.28);
  x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(Wd * 0.78, Hd * 0.26, Hd * 0.11, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#2a2420';
  p.draw(x, Wd, Hd);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const E = (x, cx, cy, rx, ry, rot = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); x.fill(); };
function elephant(x, W, H) {
  const gy = H * 0.74;
  E(x, W * 0.45, gy - H * 0.26, W * 0.2, H * 0.19);                     // body
  E(x, W * 0.24, gy - H * 0.3, W * 0.09, H * 0.1);                      // head
  E(x, W * 0.22, gy - H * 0.3, W * 0.07, H * 0.12, 0.3);                // ear
  for (const lx of [0.31, 0.39, 0.52, 0.6]) x.fillRect(W * lx - W * 0.025, gy - H * 0.2, W * 0.05, H * 0.21);
  x.lineWidth = W * 0.035; x.strokeStyle = '#2a2420'; x.lineCap = 'round';
  x.beginPath(); x.moveTo(W * 0.17, gy - H * 0.26); x.quadraticCurveTo(W * 0.1, gy - H * 0.05, W * 0.16, gy + H * 0.0); x.stroke();   // trunk
  x.beginPath(); x.moveTo(W * 0.64, gy - H * 0.33); x.lineTo(W * 0.7, gy - H * 0.14); x.stroke();                                   // tail
}
function tiger(x, W, H) {
  const gy = H * 0.74;
  x.fillStyle = '#d9772f';
  E(x, W * 0.5, gy - H * 0.18, W * 0.24, H * 0.11);                     // body
  E(x, W * 0.24, gy - H * 0.22, W * 0.1, H * 0.08);                     // head
  for (const lx of [0.33, 0.42, 0.6, 0.69]) x.fillRect(W * lx - W * 0.03, gy - H * 0.13, W * 0.06, H * 0.14);
  x.lineWidth = W * 0.03; x.strokeStyle = '#d9772f'; x.lineCap = 'round';
  x.beginPath(); x.moveTo(W * 0.73, gy - H * 0.22); x.quadraticCurveTo(W * 0.86, gy - H * 0.3, W * 0.82, gy - H * 0.08); x.stroke();
  x.fillStyle = '#2a2420';
  for (let i = 0; i < 6; i++) { E(x, W * (0.36 + i * 0.06), gy - H * 0.19, W * 0.012, H * 0.08, (i % 2 ? 0.2 : -0.2)); }
  E(x, W * 0.2, gy - H * 0.29, W * 0.025, H * 0.03); E(x, W * 0.29, gy - H * 0.29, W * 0.025, H * 0.03);   // ears
  x.fillStyle = '#2a2420'; for (let i = 0; i < 9; i++) x.fillRect(W * (0.06 + i * 0.105), gy + H * 0.02, W * 0.012, H * 0.1);   // grass
}
function heron(x, W, H) {
  const gy = H * 0.74;
  x.fillStyle = 'rgba(79,111,128,0.6)'; x.fillRect(0, gy - H * 0.02, W, H * 0.04);
  x.fillStyle = '#2a2420';
  E(x, W * 0.48, gy - H * 0.3, W * 0.12, H * 0.09, 0.15);              // body
  x.lineWidth = W * 0.022; x.strokeStyle = '#2a2420'; x.lineCap = 'round';
  x.beginPath(); x.moveTo(W * 0.41, gy - H * 0.36); x.quadraticCurveTo(W * 0.33, gy - H * 0.6, W * 0.4, gy - H * 0.66); x.stroke();   // neck
  E(x, W * 0.41, gy - H * 0.67, W * 0.035, H * 0.04);                   // head
  x.beginPath(); x.moveTo(W * 0.43, gy - H * 0.67); x.lineTo(W * 0.52, gy - H * 0.69); x.stroke();                                 // beak
  x.lineWidth = W * 0.012;
  for (const lx of [0.46, 0.51]) { x.beginPath(); x.moveTo(W * lx, gy - H * 0.24); x.lineTo(W * lx + W * 0.01, gy + H * 0.02); x.stroke(); }
  x.fillStyle = 'rgba(42,36,32,0.5)'; for (let i = 0; i < 5; i++) x.fillRect(W * (0.7 + i * 0.05), gy - H * 0.3 + (i % 2) * H * 0.05, W * 0.014, H * 0.32);   // reeds
}
function deer(x, W, H) {
  const gy = H * 0.74;
  E(x, W * 0.5, gy - H * 0.3, W * 0.17, H * 0.12);
  x.lineWidth = W * 0.045; x.strokeStyle = '#2a2420'; x.lineCap = 'round';
  x.beginPath(); x.moveTo(W * 0.36, gy - H * 0.36); x.lineTo(W * 0.3, gy - H * 0.6); x.stroke();                                    // neck
  E(x, W * 0.3, gy - H * 0.63, W * 0.055, H * 0.05);
  x.lineWidth = W * 0.014;
  for (const [ax, ay, bx, by] of [[0.28, -0.68, 0.22, -0.9], [0.22, -0.9, 0.16, -0.95], [0.22, -0.9, 0.26, -0.98], [0.32, -0.68, 0.38, -0.9], [0.38, -0.9, 0.34, -0.97], [0.38, -0.9, 0.45, -0.95]]) { x.beginPath(); x.moveTo(W * ax, gy + H * ay); x.lineTo(W * bx, gy + H * by); x.stroke(); }
  x.lineWidth = W * 0.03;
  for (const lx of [0.4, 0.46, 0.56, 0.62]) { x.beginPath(); x.moveTo(W * lx, gy - H * 0.22); x.lineTo(W * lx + (lx > 0.5 ? W * 0.02 : -W * 0.02), gy + H * 0.02); x.stroke(); }
}
function kingfisher(x, W, H) {
  const gy = H * 0.74;
  x.lineWidth = W * 0.03; x.strokeStyle = '#4a3a2a'; x.lineCap = 'round';
  x.beginPath(); x.moveTo(W * 0.1, gy - H * 0.05); x.quadraticCurveTo(W * 0.5, gy - H * 0.45, W * 0.95, gy - H * 0.3); x.stroke();   // branch
  x.fillStyle = '#2f7fb5'; E(x, W * 0.5, gy - H * 0.47, W * 0.07, H * 0.11, -0.3);                                                   // body
  x.fillStyle = '#e07a3a'; E(x, W * 0.52, gy - H * 0.42, W * 0.045, H * 0.07, -0.3);                                                  // breast
  x.fillStyle = '#2f7fb5'; E(x, W * 0.55, gy - H * 0.59, W * 0.04, H * 0.045);                                                        // head
  x.fillStyle = '#2a2420'; x.beginPath(); x.moveTo(W * 0.58, gy - H * 0.6); x.lineTo(W * 0.7, gy - H * 0.62); x.lineTo(W * 0.58, gy - H * 0.57); x.fill();   // beak
  x.fillStyle = '#2a2420'; E(x, W * 0.565, gy - H * 0.605, W * 0.008, H * 0.012);
}
