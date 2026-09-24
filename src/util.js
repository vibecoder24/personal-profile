import * as THREE from 'three';

export const COLORS = {
  bg: 0x07090d,
  accent: 0x6cf5c2,
  accent2: 0xffb86b,
  accent3: 0xc4a3ff,
  body: 0x2b3446,
  fg: 0xe8ecf1,
  dim: 0x8a94a3,
};

/** Text on a canvas, as a Sprite. Height in world units. */
export function makeLabel(text, { color = '#e8ecf1', size = 0.22, font = '500 40px "IBM Plex Mono", monospace', pad = 18, bg = null, upper = true } = {}) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = font;
  ctx.letterSpacing = '2px';
  const t = upper ? text.toUpperCase() : text;
  const w = Math.ceil(ctx.measureText(t).width) + t.length * 2 + pad * 2;
  const h = 64 + pad;
  c.width = w; c.height = h;
  ctx.font = font;
  ctx.letterSpacing = '2px';
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(t, pad, h / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const s = new THREE.Sprite(mat);
  s.scale.set((w / h) * size, size, 1);
  s.userData.baseScale = s.scale.clone();
  return s;
}

export function hex(c) { return '#' + c.toString(16).padStart(6, '0'); }

/** Wireframe-ish edge lines for a geometry. */
export function edges(geo, color, opacity = 0.6) {
  const e = new THREE.EdgesGeometry(geo, 20);
  return new THREE.LineSegments(e, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}

export function matte(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, flatShading: true, ...extra });
}

export function glow(color, intensity = 1.6) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });
}

/** Sets opacity on all materials under an object (makes them transparent). */
export function setOpacity(obj, o) {
  obj.traverse((n) => {
    if (n.material) {
      const ms = Array.isArray(n.material) ? n.material : [n.material];
      for (const m of ms) { m.transparent = true; m.opacity = o * (m.userData.maxOpacity ?? 1); }
    }
  });
}

/** Grid floor with distance fade, one draw call. */
export function makeGrid({ size = 400, spacing = 1, color = 0x6cf5c2, fade = 60 } = {}) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uSpacing: { value: spacing },
      uFade: { value: fade },
      uOpacity: { value: 1 },
      uCenter: { value: new THREE.Vector3() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uSpacing; uniform float uFade; uniform float uOpacity; uniform vec3 uCenter;
      varying vec3 vWorld;
      float gridLine(vec2 p, float s) {
        vec2 g = abs(fract(p / s - 0.5) - 0.5) / fwidth(p / s);
        return 1.0 - min(min(g.x, g.y), 1.0);
      }
      void main() {
        float minor = gridLine(vWorld.xz, uSpacing) * 0.35;
        float major = gridLine(vWorld.xz, uSpacing * 5.0) * 0.9;
        float l = max(minor, major);
        float d = distance(vWorld.xz, uCenter.xz);
        float a = l * (1.0 - smoothstep(uFade * 0.35, uFade, d)) * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = -1;
  return m;
}
