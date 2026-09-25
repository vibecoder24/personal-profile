// The console the minifig works at: a chunky toy desk, a stool, a keyboard
// with fat keys, a couple of dials, a tray for letter tiles on the right,
// and the big screen.

import * as THREE from 'three';
import { palette } from './content.js';
import { plastic, matte, box } from './util.js';

export const SCREEN = { w: 2.7, h: 1.62, pos: new THREE.Vector3(0.1, 1.72, -0.95), tilt: -0.12 };

export class Desk {
  constructor() {
    this.group = new THREE.Group();
    const g = this.group;
    const body = plastic(palette.console, { roughness: 0.5 });
    const dark = plastic(palette.consoleDark, { roughness: 0.6 });
    const ink = plastic(palette.ink, { roughness: 0.4 });

    // floor: a wide rounded stage with a rug in front of the desk
    const stage = box(30, 0.14, 12, matte(palette.floor), 0.07);
    stage.position.set(-3, -0.07, 1.8);
    stage.receiveShadow = true;
    g.add(stage);
    const rug = box(3.4, 0.03, 2.2, matte(0xf1c9b4), 0.02);
    rug.position.set(0.1, 0.015, 0.55);
    rug.receiveShadow = true;
    g.add(rug);
    const rugStripe = box(3.0, 0.032, 0.18, matte(palette.red), 0.01);
    rugStripe.position.set(0.1, 0.016, 1.35);
    g.add(rugStripe);

    // back wall with a soft window and a shelf of spare parts
    const wall = box(30, 7, 0.3, plastic(0xdfe8f5, { roughness: 0.9 }), 0.06);
    wall.position.set(-3, 3.4, -2.3);
    wall.receiveShadow = true;
    g.add(wall);
    const skirting = box(30, 0.22, 0.34, ink, 0.03);
    skirting.position.set(-3, 0.11, -2.3);
    g.add(skirting);
    const window = box(1.6, 1.2, 0.08, plastic(0xfff2c2, { roughness: 0.4 }), 0.03);
    window.position.set(-2.6, 2.6, -2.12);
    g.add(window);
    const frame = box(1.75, 1.35, 0.06, ink, 0.03);
    frame.position.set(-2.6, 2.6, -2.15);
    g.add(frame);
    const mullion = box(0.06, 1.2, 0.09, ink, 0.01);
    mullion.position.set(-2.6, 2.6, -2.11);
    g.add(mullion);
    const shelf = box(2.6, 0.1, 0.5, body, 0.03);
    shelf.position.set(1.9, 2.55, -2.0);
    g.add(shelf);
    const shelf2 = box(2.6, 0.1, 0.5, body, 0.03);
    shelf2.position.set(1.9, 3.35, -2.0);
    g.add(shelf2);
    this.shelfSlots = [];
    const spare = [palette.red, palette.green, palette.blue, palette.yellow, 0xa66cff, 0xff8a3d, palette.green, palette.red, palette.blue, 0x2fbfd6];
    spare.forEach((c, i) => {
      const y = i < 5 ? 2.72 : 3.52;
      const x = 0.9 + (i % 5) * 0.5;
      const kind = i % 3;
      let part;
      if (kind === 0) part = box(0.26, 0.26, 0.26, plastic(c), 0.05);
      else if (kind === 1) { part = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 20), plastic(c)); part.castShadow = true; }
      else part = box(0.34, 0.14, 0.26, plastic(c), 0.04);
      part.position.set(x, y - (kind === 2 ? 0.06 : 0), -2.0);
      part.rotation.y = (i * 0.7) % 1;
      g.add(part);
    });
    // a poster: a framed board with a tiny floor plan on it
    const poster = box(1.1, 0.8, 0.05, plastic(0xffffff, { roughness: 0.7 }), 0.02);
    poster.position.set(-0.55, 3.15, -2.12);
    g.add(poster);
    const posterFrame = box(1.2, 0.9, 0.04, ink, 0.02);
    posterFrame.position.set(-0.55, 3.15, -2.14);
    g.add(posterFrame);
    for (const [px, py, pw, ph, pc] of [[-0.8, 3.3, 0.36, 0.3, palette.blue], [-0.45, 3.32, 0.28, 0.26, palette.green], [-0.6, 3.0, 0.6, 0.2, palette.yellow], [-0.25, 3.02, 0.22, 0.24, palette.red]]) {
      const r = box(pw, ph, 0.02, plastic(pc), 0.01);
      r.position.set(px, py, -2.08);
      g.add(r);
    }
    // a couple of loose tiles on the floor, as if just unpacked
    for (const [lx, lz, lc, lr] of [[-2.6, -1.2, palette.green, 0.4], [1.9, 1.6, 0xa66cff, -0.6], [2.3, 0.9, palette.yellow, 0.2]]) {
      const l = box(0.3, 0.09, 0.3, plastic(lc), 0.03);
      l.position.set(lx, 0.045, lz);
      l.rotation.y = lr;
      g.add(l);
    }

    // desk top and a solid base (toy furniture doesn't have thin legs)
    const top = box(3.0, 0.18, 1.2, body, 0.07);
    top.position.set(0, 0.86, -0.55);
    g.add(top);
    const base = box(2.4, 0.78, 0.9, dark, 0.07);
    base.position.set(0, 0.39, -0.62);
    g.add(base);
    const kick = box(2.6, 0.12, 0.2, ink, 0.04);
    kick.position.set(0, 0.06, -0.15);
    g.add(kick);

    // keyboard: a slab with a grid of fat keys
    const kb = box(0.9, 0.06, 0.32, ink, 0.02);
    kb.position.set(-0.15, 0.98, -0.28);
    g.add(kb);
    const keyMat = plastic(0xf7f7f5, { roughness: 0.45 });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) {
      const k = box(0.065, 0.035, 0.065, keyMat, 0.012);
      k.position.set(-0.15 - 0.4 + c * 0.088 + (r % 2) * 0.02, 1.025, -0.37 + r * 0.09);
      g.add(k);
    }
    // space bar and two coloured keys
    const space = box(0.42, 0.035, 0.06, keyMat, 0.012);
    space.position.set(-0.15, 1.025, -0.17);
    g.add(space);
    const ret = box(0.12, 0.035, 0.065, plastic(palette.red), 0.012);
    ret.position.set(0.28, 1.025, -0.28);
    g.add(ret);
    const esc = box(0.065, 0.035, 0.065, plastic(palette.green), 0.012);
    esc.position.set(-0.62, 1.025, -0.37);
    g.add(esc);

    // dials and a fat button on the left
    this.dials = [];
    for (let i = 0; i < 2; i++) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.07, 24), plastic(i ? palette.blue : palette.yellow));
      d.position.set(-1.15 + i * 0.26, 0.985, -0.42);
      d.castShadow = true;
      g.add(d);
      const tick = box(0.02, 0.02, 0.07, ink, 0.005);
      tick.position.set(0, 0.04, 0.03);
      d.add(tick);
      this.dials.push(d);
    }
    const bigBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.06, 28), plastic(palette.red));
    bigBtn.position.set(-1.05, 0.98, -0.78);
    bigBtn.castShadow = true;
    g.add(bigBtn);

    // tray on the right: where the letter tiles wait (the "library")
    this.tray = new THREE.Group();
    this.tray.position.set(0.95, 0.95, -0.42);
    g.add(this.tray);
    const trayBase = box(0.9, 0.05, 0.44, dark, 0.02);
    this.tray.add(trayBase);
    const lip = box(0.9, 0.06, 0.03, ink, 0.01);
    lip.position.set(0, 0.03, 0.2);
    this.tray.add(lip);

    // stool
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.1, 32), plastic(palette.red));
    seat.position.set(0, 0.6, 0.25);
    seat.castShadow = true;
    g.add(seat);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 16), ink);
    post.position.set(0, 0.3, 0.25);
    g.add(post);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 32), ink);
    foot.position.set(0, 0.03, 0.25);
    foot.castShadow = true;
    g.add(foot);

    // the big screen: bezel, face, chunky arm
    const { w, h, pos, tilt } = SCREEN;
    this.screen = new THREE.Group();
    this.screen.position.copy(pos);
    this.screen.rotation.x = tilt;
    g.add(this.screen);
    const bezel = box(w + 0.16, h + 0.16, 0.12, ink, 0.05);
    bezel.position.z = -0.07;
    this.screen.add(bezel);
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: palette.screenOn, emissive: palette.screenOn, emissiveIntensity: 0.35, roughness: 0.6, map: screenTexture(w / h) }));
    this.face.position.z = 0;
    this.screen.add(this.face);
    const arm = box(0.16, 0.7, 0.16, ink, 0.05);
    arm.position.set(pos.x, pos.y - h / 2 - 0.3, pos.z - 0.12);
    g.add(arm);
    const armFoot = box(0.6, 0.06, 0.3, ink, 0.02);
    armFoot.position.set(pos.x, 0.98, pos.z - 0.1);
    g.add(armFoot);
    // screen glow onto the desk and the figure
    this.glow = new THREE.PointLight(0xdfe9ff, 1.4, 4, 2);
    this.glow.position.set(pos.x, pos.y - 0.3, pos.z + 0.6);
    g.add(this.glow);

    // a mug and a small plant, because a desk without them is a render
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.16, 20), plastic(palette.blue));
    mug.position.set(-1.28, 1.03, -0.2);
    mug.castShadow = true;
    g.add(mug);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 16, Math.PI), plastic(palette.blue));
    handle.position.set(-1.19, 1.03, -0.2);
    handle.rotation.set(0, 0, -Math.PI / 2);
    g.add(handle);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.14, 20), plastic(0xe0b07a));
    pot.position.set(1.32, 1.02, -0.85);
    pot.castShadow = true;
    g.add(pot);
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), plastic(palette.green, { roughness: 0.5 }));
      leaf.position.set(1.32 + Math.cos(i * 1.26) * 0.08, 1.14 + (i % 2) * 0.06, -0.85 + Math.sin(i * 1.26) * 0.08);
      leaf.castShadow = true;
      g.add(leaf);
    }
  }

  update(time) {
    this.dials[0].rotation.y = Math.sin(time * 0.6) * 0.5;
    this.dials[1].rotation.y = Math.cos(time * 0.4) * 0.5;
    this.glow.intensity = 1.3 + Math.sin(time * 2.2) * 0.08;
  }
}

/** Faint grid and a title strip, so the screen reads as a workspace. */
function screenTexture(aspect) {
  const H = 512, W = Math.round(H * aspect);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#eaf2ff';
  x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(47,124,246,0.16)';
  x.lineWidth = 2;
  for (let i = 0; i <= W; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j <= H; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  // top strip with three dots
  x.fillStyle = '#1f2430';
  x.fillRect(0, 0, W, 34);
  for (let i = 0; i < 3; i++) { x.fillStyle = ['#e84a3c', '#f6c94a', '#3cc47c'][i]; x.beginPath(); x.arc(22 + i * 22, 17, 6, 0, Math.PI * 2); x.fill(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
