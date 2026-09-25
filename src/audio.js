// Snap sounds synthesised with WebAudio, so there are no audio files.
// Muted by default; the toggle in the header turns it on. Browsers only let
// audio start after a user gesture, so the context is created lazily.

let ctx = null;
let enabled = false;

function ensure() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** A short plastic "click": a noise burst through a bandpass plus a low thump. */
export function snap({ pitch = 1, volume = 0.5 } = {}) {
  if (!enabled) return;
  const ac = ensure();
  const t = ac.currentTime;

  const noise = ac.createBufferSource();
  const buf = ac.createBuffer(1, ac.sampleRate * 0.05, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  noise.buffer = buf;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 2400 * pitch;
  bp.Q.value = 1.2;
  const ng = ac.createGain();
  ng.gain.setValueAtTime(volume, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  noise.connect(bp).connect(ng).connect(ac.destination);
  noise.start(t);

  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(180 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(70 * pitch, t + 0.08);
  const og = ac.createGain();
  og.gain.setValueAtTime(volume * 0.5, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  osc.connect(og).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.1);
}

/** Wire the header button. */
export function initSoundToggle(button) {
  const apply = () => {
    button.setAttribute('aria-pressed', String(enabled));
    button.querySelector('.lbl').textContent = enabled ? 'sound on' : 'sound off';
  };
  button.addEventListener('click', () => {
    enabled = !enabled;
    apply();
    if (enabled) { ensure(); snap({ pitch: 1.2, volume: 0.4 }); }
  });
  apply();
}
