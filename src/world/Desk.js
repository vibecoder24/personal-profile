// The opening scene: a desk, a chair, a monitor. The monitor's screen is a
// live render target showing the inner world, so the 3D on the screen is
// real 3D and the camera can fly straight into it.

import * as THREE from 'three';
import { COLORS, matte, glow, edges } from '../util.js';

export const MONITOR = {
  w: 1.44, h: 0.9,               // screen size in world units (16:10)
  pos: new THREE.Vector3(0, 1.22, -0.55),
};

export class Desk {
  constructor(renderer) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COLORS.bg);
    this.scene.fog = new THREE.Fog(COLORS.bg, 6, 16);

    const s = this.scene;
    const dark = matte(0x12161e);
    const wood = matte(0x1c2129);

    // floor
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    s.add(floor);
    // faint floor grid lines for depth
    const gridHelper = new THREE.GridHelper(40, 40, 0x1a2029, 0x141920);
    gridHelper.position.y = 0.001;
    s.add(gridHelper);

    // desk
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 1.0), wood);
    top.position.set(0, 0.74, -0.45);
    top.castShadow = top.receiveShadow = true;
    s.add(top);
    const topEdges = edges(top.geometry, 0x2b3340, 0.5);
    topEdges.position.copy(top.position);
    s.add(topEdges);
    for (const [x, z] of [[-1.1, -0.05], [1.1, -0.05], [-1.1, -0.85], [1.1, -0.85]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.05), dark);
      leg.position.set(x, 0.36, z);
      s.add(leg);
    }

    // monitor: frame + stand + screen (screen material assigned by main once the RT exists)
    const { w, h, pos } = MONITOR;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.04), dark);
    frame.position.copy(pos).add(new THREE.Vector3(0, 0, -0.025));
    frame.castShadow = true;
    s.add(frame);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.06), dark);
    stand.position.set(pos.x, pos.y - h / 2 - 0.14, pos.z - 0.03);
    s.add(stand);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.02, 24), dark);
    base.position.set(pos.x, 0.775, pos.z - 0.03);
    s.add(base);
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    this.screen.position.copy(pos);
    s.add(this.screen);
    // screen glow onto the desk
    this.screenLight = panelGlow(pos, w, h);
    s.add(this.screenLight);

    // keyboard + mouse + mug + a stack of notes: enough clutter to feel lived-in
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.17), dark);
    kb.position.set(-0.05, 0.775, -0.12);
    s.add(kb);
    for (let i = 0; i < 24; i++) {
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.03), matte(0x20262f));
      key.position.set(-0.26 + (i % 12) * 0.04, 0.79, -0.15 + Math.floor(i / 12) * 0.05);
      s.add(key);
    }
    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.1), dark);
    mouse.position.set(0.38, 0.78, -0.12);
    s.add(mouse);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 10), matte(0x2a3140));
    mug.position.set(-0.85, 0.815, -0.35);
    s.add(mug);
    const notes = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.3), matte(0x232a35));
    notes.position.set(0.85, 0.78, -0.5);
    notes.rotation.y = -0.3;
    s.add(notes);
    const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.5, 0.02), dark);
    lampArm.position.set(-1.0, 1.0, -0.75);
    s.add(lampArm);
    const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 12, 1, true), glow(COLORS.accent2, 0.8));
    lampHead.position.set(-0.95, 1.22, -0.7);
    lampHead.rotation.z = -0.5;
    s.add(lampHead);
    const lamp = new THREE.PointLight(COLORS.accent2, 2.2, 3.5, 2);
    lamp.position.set(-0.9, 1.18, -0.65);
    s.add(lamp);

    // chair (the character sits on it; chair stays behind when they stand)
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), dark);
    seat.position.set(0, 0.46, 0.25);
    seat.castShadow = true;
    s.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.5, 0.05), dark);
    back.position.set(0, 0.74, 0.48);
    s.add(back);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), dark);
    post.position.set(0, 0.24, 0.25);
    s.add(post);
    const wheels = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 6, 24), dark);
    wheels.rotation.x = Math.PI / 2;
    wheels.position.set(0, 0.04, 0.25);
    s.add(wheels);

    // walls, suggested rather than drawn: a back plane far away and a window slit
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), new THREE.MeshStandardMaterial({ color: 0x0a0d13, roughness: 1 }));
    wall.position.set(0, 5, -4);
    s.add(wall);
    // lights: cool ambient, a key from the front-right so the character reads
    s.add(new THREE.HemisphereLight(0x4a5670, 0x141821, 1.2));
    s.add(new THREE.AmbientLight(0x3a4358, 1.2));
    const fill = new THREE.PointLight(0x8fb8ff, 1.6, 8, 2);
    fill.position.set(2.2, 2.4, 2.4);
    s.add(fill);
    const key = new THREE.DirectionalLight(0xbfcfee, 1.1);
    key.position.set(3, 5, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = key.shadow.camera.bottom = -4;
    key.shadow.camera.right = key.shadow.camera.top = 4;
    key.shadow.bias = -0.001;
    s.add(key);

    // dust motes in the lamp light
    const N = 260;
    const p = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) p.set([(Math.random() - 0.5) * 5, Math.random() * 2.6, (Math.random() - 0.5) * 4 - 0.5], i * 3);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.motes = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x5a6478, size: 0.012, transparent: true, opacity: 0.6, depthWrite: false }));
    s.add(this.motes);
  }

  /** Assign the live render target to the screen. */
  setScreenTexture(tex) {
    this.screen.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  }

  update(time) {
    this.motes.rotation.y = time * 0.02;
    this.motes.position.y = Math.sin(time * 0.3) * 0.05;
  }
}

// RectAreaLight needs an extra uniforms lib; a point light just in front of a
// glowing panel gives the same "monitor glow on the desk" read without the cost.
function panelGlow(pos, w, h, color = COLORS.accent, intensity = 1.4) {
  const light = new THREE.PointLight(color, intensity, Math.max(w, h) * 2.4, 2);
  light.position.copy(pos).add(new THREE.Vector3(0, -h * 0.25, 0.25));
  return light;
}
