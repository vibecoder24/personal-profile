// The world inside the screen. Everything after the dive lives here, laid out
// along -Z so one camera can travel through it:
//
//   z   0 .. -36   project corridor (panels alternate left/right)
//   z  -48         particle face (About)
//   z  -62         skills constellation
//   z  -78         timeline
//   z  -92         contact core

import * as THREE from 'three';
import { projects, skills, timeline } from '../content.js';
import { COLORS, makeLabel, edges, matte, glow, makeGrid, hex } from '../util.js';
import { Face } from './Face.js';

export const L = {
  corridorStart: -3,
  corridorStep: 6,
  corridorEnd: -3 - (projects.length - 1) * 6,
  faceZ: -48,
  skillsZ: -62,
  timelineZ: -78,
  contactZ: -92,
};

export class Inner {
  constructor(photoUrl) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COLORS.bg);
    this.scene.fog = new THREE.FogExp2(COLORS.bg, 0.035);
    const s = this.scene;

    this.grid = makeGrid({ size: 500, spacing: 1, color: COLORS.accent, fade: 42 });
    s.add(this.grid);

    s.add(new THREE.AmbientLight(0x2a3142, 1.4));
    const key = new THREE.DirectionalLight(0xbfd1ff, 1.2);
    key.position.set(2, 6, 3);
    s.add(key);
    this.follow = new THREE.PointLight(0xbfd1ff, 2.6, 12, 2);
    s.add(this.follow);

    this.buildGallery();
    this.face = new Face(photoUrl);
    this.face.group.position.set(1.5, 1.9, L.faceZ);
    s.add(this.face.group);
    this.buildSkills();
    this.buildTimeline();
    this.buildContact();
  }

  // ---------------------------------------------------------------- gallery
  buildGallery() {
    this.panels = [];
    projects.forEach((p, i) => {
      // all panels on the right: the HTML card owns the left half of the screen
      const side = 1;
      const z = L.corridorStart - i * L.corridorStep;
      const g = new THREE.Group();
      g.position.set(2.4, 0, z);
      g.rotation.y = -0.6;

      // frame
      const fw = 2.4, fh = 1.5;
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshStandardMaterial({ color: 0x0d1118, roughness: 0.9, transparent: true, opacity: 0.85 }));
      plate.position.y = 1.5;
      g.add(plate);
      const border = edges(plate.geometry, p.accent, 0.9);
      border.position.copy(plate.position);
      g.add(border);
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(fw, 0.02), glow(p.accent, 2));
      bar.position.set(0, 1.5 - fh / 2 + 0.01, 0.002);
      g.add(bar);
      // number + title labels
      const num = makeLabel(String(i + 1).padStart(2, '0'), { color: hex(p.accent), size: 0.16 });
      num.position.set(-fw / 2 + num.scale.x / 2 + 0.06, 1.5 + fh / 2 - 0.14, 0.01);
      g.add(num);
      const title = makeLabel(p.title, { color: '#e8ecf1', size: 0.2, font: '800 44px Syne, sans-serif', upper: false });
      title.position.set(-fw / 2 + title.scale.x / 2 + 0.06, 1.5 - fh / 2 + 0.18, 0.01);
      g.add(title);
      // floating object representing the project
      const obj = shapeFor(p.shape, p.accent);
      obj.position.set(0, 1.62, 0.35);
      g.add(obj);
      const light = new THREE.PointLight(p.accent, 0.9, 7, 2);
      light.position.set(0, 1.8, 1.2);
      g.add(light);
      // floor marker under the panel
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.52, 48), new THREE.MeshBasicMaterial({ color: p.accent, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(-side * 1.4, 0.01, 0);
      g.add(ring);

      this.scene.add(g);
      this.panels.push({ group: g, obj, light, z, side, ring });
    });
    // corridor edge lines
    for (const x of [-0.6, 1.4]) {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 0.005, 4), new THREE.Vector3(x, 0.005, L.corridorEnd - 6)]);
      this.scene.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: COLORS.accent, transparent: true, opacity: 0.35 })));
    }
  }

  // ---------------------------------------------------------------- skills
  buildSkills() {
    const root = new THREE.Group();
    root.position.set(1.2, 3.2, L.skillsZ);
    this.skillsRoot = root;
    this.scene.add(root);

    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), glow(COLORS.accent, 1.2));
    root.add(core);
    root.add(edges(new THREE.IcosahedronGeometry(0.42, 1), COLORS.accent, 0.5));
    this.skillCore = core;

    const palette = [COLORS.accent, COLORS.accent2, COLORS.accent3, 0x8fb8ff];
    this.orbits = [];
    const linePts = [];
    skills.forEach((grp, gi) => {
      const orbit = new THREE.Group();
      const radius = 0.9 + gi * 0.62;
      orbit.rotation.set((gi * 0.5) % 1.2, gi * 0.7, gi * 0.3);
      root.add(orbit);
      const ringG = new THREE.RingGeometry(radius - 0.004, radius + 0.004, 96);
      const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: palette[gi % 4], transparent: true, opacity: 0.25, side: THREE.DoubleSide }));
      orbit.add(ring);
      const nodes = [];
      grp.items.forEach((name, i) => {
        const a = (i / grp.items.length) * Math.PI * 2;
        const node = new THREE.Group();
        node.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), glow(palette[gi % 4], 1.4));
        node.add(dot);
        const label = makeLabel(name, { color: hex(palette[gi % 4]), size: 0.2, upper: false, font: '500 36px "IBM Plex Mono", monospace' });
        label.position.set(0, 0.2, 0);
        node.add(label);
        orbit.add(node);
        nodes.push(node);
        linePts.push(new THREE.Vector3(), node.position.clone());
      });
      // group label at the ring's top
      const gl = makeLabel(grp.group, { color: hex(palette[gi % 4]), size: 0.16 });
      gl.position.set(0, radius + 0.22, 0);
      orbit.add(gl);
      this.orbits.push({ orbit, nodes, speed: (0.12 + gi * 0.05) * (gi % 2 ? -1 : 1) });
    });
  }

  // ---------------------------------------------------------------- timeline
  buildTimeline() {
    const root = new THREE.Group();
    root.position.set(0, 0, L.timelineZ);
    this.timelineRoot = root;
    this.scene.add(root);
    const n = timeline.length;
    const span = Math.max(6, (n - 1) * 2.2);
    const curve = new THREE.CatmullRomCurve3(
      Array.from({ length: n }, (_, i) => new THREE.Vector3(-span / 2 + (i / (n - 1)) * span, 2.3 + Math.sin(i * 1.3) * 0.35, Math.cos(i * 0.9) * 0.4)),
    );
    this.timelineCurve = curve;
    const pts = curve.getPoints(120);
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: COLORS.fg, transparent: true, opacity: 0.35 })));
    const kindColor = { '3d': COLORS.accent, ai: COLORS.accent2, product: COLORS.accent3, eng: 0x8fb8ff };
    this.milestones = timeline.map((m, i) => {
      const p = curve.getPoint(i / (n - 1));
      const c = kindColor[m.kind] ?? COLORS.accent;
      const g = new THREE.Group();
      g.position.copy(p);
      const dot = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), glow(c, 1.3));
      g.add(dot);
      const stem = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -p.y, 0)]), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.3 }));
      g.add(stem);
      const y = makeLabel(m.year, { color: hex(c), size: 0.15 });
      y.position.set(0, 0.32, 0);
      g.add(y);
      const t = makeLabel(m.org, { color: '#e8ecf1', size: 0.15, upper: false, font: '700 38px Syne, sans-serif' });
      t.position.set(0, -0.3, 0);
      g.add(t);
      root.add(g);
      return { group: g, dot };
    });
  }

  // ---------------------------------------------------------------- contact
  buildContact() {
    const root = new THREE.Group();
    root.position.set(0, 0, L.contactZ);
    this.contactRoot = root;
    this.scene.add(root);
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 2), new THREE.MeshStandardMaterial({ color: 0x0d1118, roughness: 0.3, metalness: 0.6, wireframe: true, transparent: true, opacity: 0.6 }));
    orb.position.set(1.6, 1.6, 0);
    root.add(orb);
    const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 3), glow(COLORS.accent, 0.9));
    inner.position.copy(orb.position);
    root.add(inner);
    this.contactOrb = orb;
    this.contactInner = inner;
    const l = new THREE.PointLight(COLORS.accent, 1.5, 10, 2);
    l.position.copy(orb.position);
    root.add(l);
    // a small platform to sit/stand on
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.04, 48), matte(0x12161e));
    plat.position.set(-0.4, 0.02, 0);
    root.add(plat);
    root.add(edges(new THREE.CylinderGeometry(1.2, 1.2, 0.04, 48), COLORS.accent, 0.5).translateX(-0.4).translateY(0.02));
  }

  update(time, mouse, focusZ) {
    this.grid.material.uniforms.uCenter.value.set(0, 0, focusZ);
    for (const p of this.panels) {
      p.obj.rotation.y = time * 0.4 + p.z;
      p.obj.position.y = 1.62 + Math.sin(time * 1.2 + p.z) * 0.05;
      // panels near the camera brighten
      const d = Math.abs(p.z - focusZ);
      const k = Math.max(0, 1 - d / 8);
      p.light.intensity = 0.4 + k * 1.4;
      p.ring.material.opacity = 0.2 + k * 0.6;
    }
    this.face.update(time, mouse);
    this.skillCore.rotation.set(time * 0.3, time * 0.4, 0);
    for (const o of this.orbits) o.orbit.rotation.z = time * o.speed;
    for (const m of this.milestones) m.dot.rotation.y = time * 0.8;
    this.contactOrb.rotation.y = time * 0.25;
    this.contactOrb.rotation.x = Math.sin(time * 0.2) * 0.3;
    this.contactInner.scale.setScalar(1 + Math.sin(time * 1.6) * 0.06);
  }
}

/** A small object that stands for a project. Keyed by `shape` in content.js. */
function shapeFor(kind, color) {
  const g = new THREE.Group();
  const m = glow(color, 0.5);
  const e = (geo) => edges(geo, color, 0.9);
  switch (kind) {
    case 'room': {
      g.add(e(new THREE.BoxGeometry(0.7, 0.45, 0.7)));
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.12), m); sofa.position.set(0, -0.17, 0.15); g.add(sofa);
      const table = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.16), m); table.position.set(0.1, -0.19, -0.15); g.add(table);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.35, 4), m); lamp.position.set(-0.25, -0.05, -0.2); g.add(lamp);
      break;
    }
    case 'stack': {
      for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5 - i * 0.08, 0.06, 0.36 - i * 0.05), i === 3 ? m : matte(0x1a1f2a)); b.position.y = -0.2 + i * 0.11; b.rotation.y = i * 0.25; g.add(b); g.add(e(b.geometry).translateY(b.position.y).rotateY(i * 0.25)); }
      break;
    }
    case 'film': {
      for (let i = -2; i <= 2; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.12), i === 0 ? m : matte(0x1a1f2a)); f.position.set(i * 0.21, 0, 0); g.add(f); g.add(e(f.geometry).translateX(i * 0.21)); }
      g.add(e(new THREE.PlaneGeometry(1.1, 0.2)));
      break;
    }
    case 'map': {
      g.add(e(new THREE.PlaneGeometry(0.8, 0.5).rotateX(-Math.PI / 2)));
      const pts = [new THREE.Vector3(-0.3, 0, 0.15), new THREE.Vector3(-0.05, 0, -0.1), new THREE.Vector3(0.15, 0, 0.12), new THREE.Vector3(0.32, 0, -0.15)];
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(pts).getPoints(40)), new THREE.LineBasicMaterial({ color })));
      for (const p of pts) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), m); d.position.copy(p); g.add(d); }
      break;
    }
    case 'graph': {
      const nodes = Array.from({ length: 7 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.9) * 0.3, Math.sin(i * 1.3) * 0.22, Math.sin(i * 0.9) * 0.3));
      for (let i = 0; i < nodes.length; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), m); d.position.copy(nodes[i]); g.add(d); for (let j = i + 1; j < nodes.length; j += 2) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([nodes[i], nodes[j]]), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.5 }))); }
      break;
    }
    case 'pin':
    default: {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 12), m); cone.rotation.x = Math.PI; cone.position.y = -0.1; g.add(cone);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), m); ball.position.y = 0.12; g.add(ball);
      g.add(e(new THREE.TorusGeometry(0.32, 0.005, 4, 40).rotateX(Math.PI / 2)).translateY(-0.25));
    }
  }
  return g;
}
