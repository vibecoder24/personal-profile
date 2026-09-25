// The assembly engine, first cut. A set of parts sits in a tray; on cue each
// one lifts, arcs to its slot and snaps in with a little overshoot and a
// click. Fold 1 uses it for the name; later folds use it for furniture,
// documents and modules.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { snap } from './audio.js';
import { easeOutBack, easeInOutCubic, range, clamp } from './util.js';

const _a = new THREE.Vector3(), _b = new THREE.Vector3();

export class Assembly {
  /**
   * @param {THREE.Object3D} parent  where the parts live (world-ish space)
   * @param {{mesh: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, fromRot?: THREE.Euler, toRot?: THREE.Euler}[]} parts
   * @param {{delay?: number, step?: number, duration?: number, arc?: number}} opts
   */
  constructor(parent, parts, { delay = 0.8, step = 0.32, duration = 0.62, arc = 0.45 } = {}) {
    this.parts = parts;
    this.delay = delay; this.step = step; this.duration = duration; this.arc = arc;
    this.time = 0;
    this.done = false;
    this._snapped = new Set();
    for (const p of parts) {
      parent.add(p.mesh);
      p.mesh.position.copy(p.from);
      if (p.fromRot) p.mesh.rotation.copy(p.fromRot);
      p.mesh.scale.setScalar(1);
    }
  }

  get total() { return this.delay + this.step * (this.parts.length - 1) + this.duration; }

  /** Progress (0..1) of the whole sequence. */
  get progress() { return clamp(this.time / this.total, 0, 1); }

  /** Which part is currently in flight (for the hand to follow), or null. */
  get active() {
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const k = this.partT(i);
      if (k > 0 && k < 1) return this.parts[i];
    }
    return null;
  }

  partT(i) { return range(this.time, this.delay + i * this.step, this.delay + i * this.step + this.duration); }

  update(dt) {
    this.time += dt;
    this.parts.forEach((p, i) => {
      const k = this.partT(i);
      const m = p.mesh;
      if (k <= 0) return;
      // lift, travel on an arc, settle with overshoot
      const travel = easeInOutCubic(range(k, 0, 0.72));
      const settle = easeOutBack(range(k, 0.72, 1));
      _a.copy(p.from).lerp(p.to, travel);
      _a.y += Math.sin(travel * Math.PI) * this.arc;
      m.position.copy(_a);
      if (p.fromRot && p.toRot) {
        m.rotation.x = p.fromRot.x + (p.toRot.x - p.fromRot.x) * travel;
        m.rotation.y = p.fromRot.y + (p.toRot.y - p.fromRot.y) * travel + Math.sin(travel * Math.PI) * 0.6;
        m.rotation.z = p.fromRot.z + (p.toRot.z - p.fromRot.z) * travel;
      }
      const s = k < 0.72 ? 1 : 1 + (1 - settle) * 0.25;
      m.scale.setScalar(s);
      if (k >= 0.72 && !this._snapped.has(i)) {
        this._snapped.add(i);
        snap({ pitch: 0.9 + (i % 4) * 0.08 });
        p.onSnap?.();
      }
    });
    if (this.time >= this.total) this.done = true;
  }

  /** Jump straight to the finished state (reduced motion). */
  finish() {
    this.time = this.total;
    this.update(0);
  }
}

/** A letter tile: a rounded block with the glyph printed on the front. */
export function letterTile(ch, color, size = 0.3) {
  const geo = new RoundedBoxGeometry(size, size, size * 0.3, 3, size * 0.08);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#' + color.toString(16).padStart(6, '0');
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = luminance(color) > 0.5 ? '#1f2430' : '#ffffff';
  x.font = '700 190px Fredoka, Nunito, system-ui, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(ch, 128, 140);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const side = new THREE.MeshStandardMaterial({ color, roughness: 0.35 });
  const front = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.35 });
  // RoundedBoxGeometry has one material group; use the map on all sides and
  // paint the sides via UV tiling would leak the glyph, so use two meshes.
  const m = new THREE.Mesh(geo, side);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.86, size * 0.86), front);
  label.position.z = size * 0.15 + 0.002;
  m.add(label);
  m.castShadow = true;
  return m;
}

function luminance(c) {
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}
