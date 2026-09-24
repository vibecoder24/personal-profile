// Scroll model: one normalised axis t ∈ [0,1] driven by window scroll,
// smoothed each frame. Sections are ranges on that axis (see content.js).

import { sections } from './content.js';

export const scroll = {
  raw: 0,      // instantaneous scroll progress
  t: 0,        // smoothed progress used for everything visual
  velocity: 0,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
};

let max = 1;
function measure() {
  max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
}
function read() {
  scroll.raw = Math.min(1, Math.max(0, scrollY / max));
}
addEventListener('scroll', read, { passive: true });
addEventListener('resize', () => { measure(); read(); });
measure();
read();

export function updateScroll(dt) {
  // critically damped-ish lerp; snappier when far away
  const k = scroll.reduced ? 1 : 1 - Math.pow(0.001, dt);
  const prev = scroll.t;
  scroll.t += (scroll.raw - scroll.t) * k;
  scroll.velocity = (scroll.t - prev) / Math.max(dt, 1e-4);
}

export function scrollToSection(id) {
  const s = sections.find((x) => x.id === id);
  if (!s) return;
  scrollTo({ top: (s.from + 0.004) * max, behavior: scroll.reduced ? 'auto' : 'smooth' });
}

/** Progress (0..1) within a section, clamped. */
export function within(id, t = scroll.t) {
  const s = sections.find((x) => x.id === id);
  return clamp01((t - s.from) / (s.to - s.from));
}

export function currentSection(t = scroll.t) {
  for (let i = sections.length - 1; i >= 0; i--) if (t >= sections[i].from) return sections[i];
  return sections[0];
}

// ---------- small math helpers shared by the scenes ----------
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, t) => a + (b - a) * t;
/** map t from [a,b] to [0,1], clamped */
export const range = (t, a, b) => clamp01((t - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutBack = (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
