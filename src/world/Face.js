// A photo turned into a relief of particles: brightness drives depth and
// colour. If /me.jpg is missing, a generated placeholder head is used so the
// section still works before a photo is added.

import * as THREE from 'three';
import { COLORS } from '../util.js';

const GRID = 150;      // samples per side
const WIDTH = 3.2;     // world width of the relief

export class Face {
  constructor(url) {
    this.group = new THREE.Group();
    this.ready = false;
    this._assemble = 0;
    this.build(placeholderCanvas());   // instant fallback
    loadImage(url).then((img) => { if (img) this.build(img); }).catch(() => {});
  }

  build(source) {
    if (this.points) { this.group.remove(this.points); this.points.geometry.dispose(); }
    const c = document.createElement('canvas');
    c.width = c.height = GRID;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    // cover-fit the source into the square
    const s = Math.min(source.width, source.height);
    ctx.drawImage(source, (source.width - s) / 2, (source.height - s) / 2, s, s, 0, 0, GRID, GRID);
    const { data } = ctx.getImageData(0, 0, GRID, GRID);

    const pos = [], col = [], scatter = [], seed = [];
    const a = new THREE.Color(COLORS.accent), b = new THREE.Color(COLORS.accent3), w = new THREE.Color(COLORS.fg);
    const tmp = new THREE.Color();
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const i = (y * GRID + x) * 4;
        const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
        // vignette keeps the head, drops the corners
        const dx = x / GRID - 0.5, dy = y / GRID - 0.5;
        const vig = 1 - Math.min(1, (dx * dx + dy * dy) * 3.2);
        const v = lum * vig;
        if (v < 0.08) continue;
        pos.push((x / GRID - 0.5) * WIDTH, -(y / GRID - 0.5) * WIDTH, (v - 0.5) * 0.9);
        tmp.copy(b).lerp(a, Math.min(1, v * 1.4)).lerp(w, Math.max(0, v - 0.7) * 2);
        col.push(tmp.r, tmp.g, tmp.b);
        const r = 6 + Math.random() * 10, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
        scatter.push(r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * 0.5, r * Math.cos(ph));
        seed.push(Math.random());
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aScatter', new THREE.Float32BufferAttribute(scatter, 3));
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));

    this.material = this.material || new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uAssemble: { value: 0 },
        uTime: { value: 0 },
        uSize: { value: 2.6 * Math.min(devicePixelRatio, 2) },
        uOpacity: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aColor; attribute vec3 aScatter; attribute float aSeed;
        uniform float uAssemble; uniform float uTime; uniform float uSize;
        varying vec3 vColor; varying float vA;
        void main() {
          float k = smoothstep(0.0, 1.0, clamp(uAssemble * 1.25 - aSeed * 0.25, 0.0, 1.0));
          vec3 p = mix(aScatter, position, k);
          p.z += sin(uTime * 1.3 + aSeed * 6.28) * 0.02 * k;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uSize * (2.4 + k) * (3.6 / -mv.z);
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vA = 0.35 + 0.65 * k;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uOpacity; varying vec3 vColor; varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(vColor, vA * uOpacity * (1.0 - d * 1.6));
        }`,
    });
    this.points = new THREE.Points(g, this.material);
    this.group.add(this.points);
    this.ready = true;
  }

  /** 0 = scattered cloud, 1 = the face. */
  set assemble(v) { this._assemble = v; if (this.material) this.material.uniforms.uAssemble.value = v; }
  get assemble() { return this._assemble; }
  set opacity(v) { if (this.material) this.material.uniforms.uOpacity.value = v; }

  update(time, mouse) {
    if (!this.material) return;
    this.material.uniforms.uTime.value = time;
    // gentle parallax toward the pointer
    this.group.rotation.y += ((mouse.x * 0.35) - this.group.rotation.y) * 0.05;
    this.group.rotation.x += ((-mouse.y * 0.2) - this.group.rotation.x) * 0.05;
  }
}

function loadImage(url) {
  return new Promise((res) => {
    if (!url) return res(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = url;
  });
}

/** A lit, stylised head so the section reads before a real photo exists. */
function placeholderCanvas() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, S, S);
  // neck + shoulders
  let g = x.createLinearGradient(0, S * 0.7, 0, S);
  g.addColorStop(0, '#5a5a5a'); g.addColorStop(1, '#111');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(S * 0.1, S); x.quadraticCurveTo(S * 0.5, S * 0.62, S * 0.9, S); x.closePath(); x.fill();
  x.fillStyle = '#4a4a4a';
  x.fillRect(S * 0.42, S * 0.6, S * 0.16, S * 0.2);
  // head: sphere-like shading lit from top-left
  g = x.createRadialGradient(S * 0.42, S * 0.36, S * 0.05, S * 0.5, S * 0.42, S * 0.24);
  g.addColorStop(0, '#f0f0f0'); g.addColorStop(0.55, '#8c8c8c'); g.addColorStop(1, '#1a1a1a');
  x.fillStyle = g;
  x.beginPath(); x.ellipse(S * 0.5, S * 0.42, S * 0.19, S * 0.24, 0, 0, Math.PI * 2); x.fill();
  // brow shadow, eyes, nose, mouth: small darks that read as a face
  x.fillStyle = 'rgba(0,0,0,0.55)';
  x.beginPath(); x.ellipse(S * 0.43, S * 0.4, S * 0.035, S * 0.02, 0, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.ellipse(S * 0.57, S * 0.4, S * 0.035, S * 0.02, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(0,0,0,0.35)';
  x.beginPath(); x.moveTo(S * 0.5, S * 0.42); x.lineTo(S * 0.47, S * 0.52); x.lineTo(S * 0.53, S * 0.52); x.closePath(); x.fill();
  x.fillRect(S * 0.45, S * 0.575, S * 0.1, S * 0.012);
  // hair
  x.fillStyle = '#2a2a2a';
  x.beginPath(); x.ellipse(S * 0.5, S * 0.25, S * 0.2, S * 0.1, 0, Math.PI, Math.PI * 2); x.fill();
  return c;
}
