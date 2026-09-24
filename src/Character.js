// A low-poly humanoid built from primitives. No external assets, so it loads
// instantly and can be re-coloured or re-proportioned from code.
//
// Poses are joint angles. `apply({sit, walk, wave, phase})` blends them:
//   sit   0..1  seated at a desk (1) ↔ standing (0)
//   walk  0..1  amplitude of the walk cycle; `phase` advances it
//   wave  0..1  right arm raised in a wave
//   dissolve 0..1 body fades into a burst of particles

import * as THREE from 'three';
import { COLORS, matte } from './util.js';
import { lerp } from './scroll.js';

const D = Math.PI / 180;

const POSE_STAND = { hipsY: 0.93, torso: 0, head: 0, lArm: 0, lFore: 0, rArm: 0, rFore: 0, lThigh: 0, lShin: 0, rThigh: 0, rShin: 0, armZ: 8 };
const POSE_SIT = { hipsY: 0.5, torso: 6 * D, head: 8 * D, lArm: -62 * D, lFore: -28 * D, rArm: -62 * D, rFore: -28 * D, lThigh: -88 * D, lShin: 88 * D, rThigh: -88 * D, rShin: 88 * D, armZ: 4 };

export class Character {
  constructor({ color = COLORS.body, accent = COLORS.accent } = {}) {
    this.group = new THREE.Group();
    this.accentColor = accent;
    const bodyMat = matte(color);
    const accentMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.2, roughness: 0.3 });
    this.mats = [bodyMat, accentMat];

    // --- hips & torso
    this.hips = new THREE.Group();
    this.group.add(this.hips);
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.18), bodyMat);
    pelvis.position.y = 0.02;
    this.hips.add(pelvis);

    this.torso = new THREE.Group();
    this.torso.position.y = 0.1;
    this.hips.add(this.torso);
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.2), bodyMat);
    chest.position.y = 0.28;
    this.torso.add(chest);
    // accent strip across the chest, like a badge/lanyard
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), accentMat);
    strip.position.set(-0.06, 0.32, 0.105);
    this.torso.add(strip);

    // --- head
    this.head = new THREE.Group();
    this.head.position.y = 0.6;
    this.torso.add(this.head);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 6), bodyMat);
    neck.position.y = -0.02;
    this.head.add(neck);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), bodyMat);
    skull.position.y = 0.16;
    this.head.add(skull);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.02), accentMat);
    visor.position.set(0, 0.18, 0.125);
    this.head.add(visor);

    // --- arms
    const mkArm = (side) => {
      const s = new THREE.Group();
      s.position.set(0.22 * side, 0.5, 0);
      this.torso.add(s);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.09), bodyMat);
      upper.position.y = -0.15;
      s.add(upper);
      const e = new THREE.Group();
      e.position.y = -0.3;
      s.add(e);
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.08), bodyMat);
      fore.position.y = -0.14;
      e.add(fore);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.06), accentMat);
      hand.position.y = -0.3;
      e.add(hand);
      return { s, e };
    };
    this.lArm = mkArm(-1);
    this.rArm = mkArm(1);

    // --- legs
    const mkLeg = (side) => {
      const h = new THREE.Group();
      h.position.set(0.09 * side, -0.02, 0);
      this.hips.add(h);
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.12), bodyMat);
      thigh.position.y = -0.22;
      h.add(thigh);
      const k = new THREE.Group();
      k.position.y = -0.44;
      h.add(k);
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), bodyMat);
      shin.position.y = -0.21;
      k.add(shin);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.2), bodyMat);
      foot.position.set(0, -0.45, 0.05);
      k.add(foot);
      return { h, k };
    };
    this.lLeg = mkLeg(-1);
    this.rLeg = mkLeg(1);

    this.group.traverse((n) => { if (n.isMesh) { n.castShadow = true; } });

    // --- dissolve particles (sampled inside the body volume)
    const N = 700;
    const pos = new Float32Array(N * 3);
    const dir = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const y = 0.05 + Math.random() * 1.7;
      const r = (y > 1.45 ? 0.13 : 0.16) * Math.sqrt(Math.random());
      const a = Math.random() * Math.PI * 2;
      pos.set([Math.cos(a) * r, y, Math.sin(a) * r * 0.6], i * 3);
      const v = new THREE.Vector3().randomDirection();
      dir.set([v.x, v.y * 0.6 + 0.4, v.z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uColor: { value: new THREE.Color(accent) }, uSize: { value: 4 * devicePixelRatio } },
      vertexShader: /* glsl */ `
        attribute vec3 aDir; uniform float uT; uniform float uSize; varying float vA;
        void main() {
          vec3 p = position + aDir * uT * 2.2 + vec3(0.0, uT * uT * 0.8, 0.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uSize * (1.0 - uT * 0.6) * (3.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
          vA = smoothstep(0.0, 0.08, uT) * (1.0 - smoothstep(0.55, 1.0, uT));
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(uColor, vA * (1.0 - d * 2.0));
        }`,
    }));
    this.dust.visible = false;
    this.group.add(this.dust);
    this._dissolve = 0;
  }

  /** Blend and apply a pose. See file header for the parameters. */
  apply({ sit = 0, walk = 0, phase = 0, wave = 0, breathe = 0, type = 0 } = {}) {
    const P = {};
    for (const k in POSE_STAND) P[k] = lerp(POSE_STAND[k], POSE_SIT[k], sit);

    // walk cycle
    const sw = Math.sin(phase), cw = Math.cos(phase);
    const w = walk;
    const thighL = sw * 32 * D * w, thighR = -sw * 32 * D * w;
    const shinL = Math.max(0, -cw) * 45 * D * w, shinR = Math.max(0, cw) * 45 * D * w;
    const armL = -sw * 26 * D * w, armR = sw * 26 * D * w;

    this.hips.position.y = P.hipsY + Math.abs(sw) * 0.04 * w + Math.sin(breathe) * 0.006;
    this.hips.rotation.y = sw * 4 * D * w;
    this.torso.rotation.x = P.torso + 4 * D * w;
    this.torso.rotation.z = -sw * 2 * D * w;
    this.head.rotation.x = P.head - 3 * D * w;
    this.head.rotation.y = Math.sin(breathe * 0.37) * 0.08;

    // typing: hands bob alternately while seated
    const tp = type * sit;
    const tL = Math.sin(breathe * 9) * 6 * D * tp, tR = Math.sin(breathe * 9 + 1.7) * 6 * D * tp;

    this.lArm.s.rotation.x = P.lArm + armL;
    this.lArm.s.rotation.z = P.armZ * D;
    this.lArm.e.rotation.x = P.lFore + Math.max(0, -armL) * 0.6 + tL;
    // right arm: wave overrides
    this.rArm.s.rotation.x = lerp(P.rArm + armR, -160 * D, wave);
    this.rArm.s.rotation.z = lerp(-P.armZ * D, -25 * D + Math.sin(breathe * 6) * 12 * D, wave);
    this.rArm.e.rotation.x = lerp(P.rFore + Math.max(0, -armR) * 0.6 + tR, -20 * D, wave);
    this.rArm.e.rotation.z = lerp(0, Math.sin(breathe * 6 + 0.5) * 18 * D, wave);

    this.lLeg.h.rotation.x = P.lThigh + thighL;
    this.lLeg.k.rotation.x = P.lShin + shinL;
    this.rLeg.h.rotation.x = P.rThigh + thighR;
    this.rLeg.k.rotation.x = P.rShin + shinR;
  }

  /** 0 = solid body, 1 = fully dissolved into particles. */
  dissolve(d) {
    if (d === this._dissolve) return;
    this._dissolve = d;
    const bodyO = 1 - Math.min(1, d * 1.6);
    for (const m of this.mats) { m.transparent = d > 0; m.opacity = bodyO; m.depthWrite = d === 0; }
    this.dust.visible = d > 0.001 && d < 0.999;
    this.dust.material.uniforms.uT.value = d;
    const s = 1 - Math.pow(d, 3);
    this.hips.scale.setScalar(Math.max(0.001, s));
  }

  get visible() { return this.group.visible; }
  set visible(v) { this.group.visible = v; }
}
