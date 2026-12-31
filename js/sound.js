// The sounds of the game: the bell of the monument, its fireworks and the owls. They are worked out here, there are no sound files. A browser only lets a page make noise once the player has clicked or pressed something.
import { settings } from './settings.js';
let ctx = null, broken = false, master = null;      // master: what every sound goes through, for the volume
/** The volume of the settings as strength. Squared, because that is how even steps sound even. */
const strength = () => settings.volume ** 2;
/** The volume was changed. sample: lets the player hear how loud it is now, with an owl. */
export function tune(sample) { if (master) master.gain.setTargetAtTime(strength(), ctx.currentTime, 0.02); if (sample) hoot(0, 0); }
function ready() {
  if (broken || !settings.volume) return null; try { ctx ??= new (window.AudioContext ?? window.webkitAudioContext)(); if (!master) { master = ctx.createGain(); master.gain.value = strength(); master.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; } catch { broken = true; return null; }
}
// Some browsers only allow sound that begins with a click, a tap or a key, so it is made ready there.
for (const what of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(what, () => { if (ctx?.state !== 'running') ready(); }, { capture: true, passive: true });
/** How loud something is that far away, in metres: 0 from `reach` on. */
const loud = (far, reach) => Math.max(0, 1 - far / reach) ** 2;
/** One stroke of a big bell: a few tones that don't quite fit together, the higher ones fade first. */
export function toll(far) {
  const v = loud(far, 500), c = v > 0.002 && ready(); if (!c) return; const t = c.currentTime + 0.02;
  for (const [ratio, strength, long] of [[0.5, 0.5, 5.5], [1, 1, 4], [1.19, 0.55, 3], [1.5, 0.35, 2.4], [2, 0.5, 2], [2.67, 0.22, 1.2], [4.1, 0.12, 0.5]]) {
    const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 174 * ratio; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * v * strength + 0.0001, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(master); o.start(t); o.stop(t + long + 0.05);
  }
}
/** The bang of a firework, which comes later from further away. */
export function bang(far) {
  const v = loud(far, 450), c = v > 0.002 && ready(); if (!c) return; const n = Math.floor(c.sampleRate * 0.9), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 6);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 1.8 * v; s.connect(f).connect(g).connect(master); s.start(c.currentTime + 0.02 + far / 340);
}
/** The call of an owl: [when, how long, how high against the first, how strong]. TONE: of the first, in hertz. Three short ones that go up, because long ones that sink sound eerie. */
const TONE = 760, CALL = [[0, 0.13, 1, 0.8], [0.23, 0.13, 1.06, 0.9], [0.46, 0.2, 1.12, 1]];
/** How loud it is in each stage of 50 m, so that the player can tell by ear how far away one is. HEARD: how far that goes. */
const STAGE = 50, LOUD = [1, 0.55, 0.28, 0.12]; export const HEARD = STAGE * LOUD.length;
/** side: from -1 on the left to 1 on the right. */
export function hoot(far, side) {
  const v = LOUD[Math.floor(far / STAGE)] ?? 0, c = v && ready(); if (!c) return; const t = c.currentTime + 0.02, out = c.createGain(), pan = c.createStereoPanner?.(), high = 0.97 + Math.random() * 0.06; out.gain.value = 0.6 * v; if (pan) { pan.pan.value = Math.max(-0.85, Math.min(0.85, side)); out.connect(pan).connect(master); } else out.connect(master);
  for (const [at, long, up, strength] of CALL) for (const [ratio, part] of [[1, 1], [2, 0.14], [3, 0.04]]) {
    const o = c.createOscillator(), g = c.createGain(), s = t + at, f = TONE * high * up * ratio; o.frequency.setValueAtTime(f * 0.94, s); o.frequency.linearRampToValueAtTime(f, s + long * 0.35); o.frequency.linearRampToValueAtTime(f * 1.03, s + long);
    g.gain.value = 0; g.gain.setValueCurveAtTime(Float32Array.from({ length: 24 }, (_, k) => Math.max(0, Math.sin(k / 23 * Math.PI)) ** 0.8 * strength * part), s, long); o.connect(g).connect(out); o.start(s); o.stop(s + long);
  }
}
/** The growl of a bear: a deep, rough tone with breath in it. much: 1 for a warning, more when it attacks. */
export function growl(far, side, much = 1) {
  const v = loud(far, 70) * Math.min(1.4, much), c = v > 0.002 && ready(); if (!c) return; const t = c.currentTime + 0.02, long = 0.9 + much * 0.35, out = c.createGain(), pan = c.createStereoPanner?.(), low = c.createBiquadFilter(), rough = c.createGain(), shake = c.createOscillator(), deep = c.createGain();
  if (pan) { pan.pan.value = Math.max(-0.8, Math.min(0.8, side)); out.connect(pan).connect(master); } else out.connect(master); low.type = 'lowpass'; low.frequency.setValueAtTime(260, t); low.frequency.linearRampToValueAtTime(620 * Math.min(1.3, much), t + long * 0.35); low.frequency.linearRampToValueAtTime(220, t + long); low.connect(rough).connect(out);
  rough.gain.value = 0.6; shake.frequency.value = 24; deep.gain.value = 0.4; shake.connect(deep).connect(rough.gain); shake.start(t); shake.stop(t + long + 0.05); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.75 * v, t + long * 0.25); out.gain.exponentialRampToValueAtTime(0.0001, t + long);
  for (const [f, part] of [[62, 0.7], [93, 0.35]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.25, t + long * 0.3); o.frequency.linearRampToValueAtTime(f * 0.8, t + long); g.gain.value = part; o.connect(g).connect(low); o.start(t); o.stop(t + long + 0.05); }
  const n = Math.floor(c.sampleRate * long), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 0.5; s.connect(g).connect(low); s.start(t);
}
/** The howl of a wolf far off: it rises, stays, and sinks a little, and another one joins in. */
export function howl(far, side) {
  const v = loud(far, 260), c = v > 0.002 && ready(); if (!c) return; const pan = c.createStereoPanner?.(), low = c.createBiquadFilter(), t0 = c.currentTime + 0.02; low.type = 'lowpass'; low.frequency.value = 1100; if (pan) { pan.pan.value = Math.max(-0.8, Math.min(0.8, side)); low.connect(pan).connect(master); } else low.connect(master);
  for (const [late, pitch, part, long] of [[0, 1, 0.34, 3.1], [1.1, 1.19, 0.2, 2.7]]) {
    const t = t0 + late, g = c.createGain(), shake = c.createOscillator(), deep = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(part * v, t + 0.45); g.gain.setValueAtTime(part * v, t + long * 0.65); g.gain.exponentialRampToValueAtTime(0.0001, t + long); g.connect(low); shake.frequency.value = 5; deep.gain.value = 5; shake.connect(deep); shake.start(t); shake.stop(t + long);
    for (const [type, k, loudness] of [['sine', 1, 1], ['triangle', 2, 0.16]]) { const o = c.createOscillator(), m = c.createGain(); o.type = type; o.frequency.setValueAtTime(290 * pitch * k, t); o.frequency.exponentialRampToValueAtTime(455 * pitch * k, t + 0.75); o.frequency.linearRampToValueAtTime(470 * pitch * k, t + long * 0.6); o.frequency.exponentialRampToValueAtTime(350 * pitch * k, t + long); deep.connect(o.frequency); m.gain.value = loudness; o.connect(m).connect(g); o.start(t); o.stop(t + long + 0.05); }
  }
}
/** The noise of rain, as loud as `much` says, from 0 to 1. Called over and over: it dies away by itself when the calls stop. */
let drizzle = null;
export function patter(much) {
  if (!drizzle && much <= 0) return; const c = ready(); if (!c) return;
  if (!drizzle) {
    const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), blend = c.sampleRate / 10; for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (0.55 + 0.45 * (Math.random() < 0.02 ? 1.8 : 0.6)); for (let i = 0; i < blend; i++) d[i] = d[i] * i / blend + d[n - Math.floor(blend) + i] * (1 - i / blend);
    const s = c.createBufferSource(), low = c.createBiquadFilter(), high = c.createBiquadFilter(), out = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = 3 - 0.1; low.type = 'lowpass'; low.frequency.value = 3600; high.type = 'highpass'; high.frequency.value = 420; out.gain.value = 0; s.connect(low).connect(high).connect(out).connect(master); s.start(); drizzle = { out, low };
  }
  const t = c.currentTime, { gain } = drizzle.out; gain.cancelScheduledValues(t); gain.setTargetAtTime(0.35 * much, t, 0.4); gain.setTargetAtTime(0, t + 0.8, 0.25); drizzle.low.frequency.setTargetAtTime(1200 + 3200 * much, t, 0.4);
}
/** Thunder: a crack when it is close, and a long low rumble that rolls. It comes when it is called, see weather.js for the time it takes. */
export function thunder(far) {
  const v = Math.max(0.12, 1 - far / 2000), c = ready(); if (!c) return; const t = c.currentTime + 0.02, long = 2.6 + Math.random() * 1.6 + far / 900, n = Math.floor(c.sampleRate * long), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * 0.02; d[i] = low * 9; }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(220 + 900 * v ** 2, t); f.frequency.exponentialRampToValueAtTime(90, t + long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6 * v, t + 0.05 + (1 - v) * 0.5); for (let k = 1; k < 6; k++) g.gain.linearRampToValueAtTime(0.6 * v * (1 - k / 6) * (0.45 + Math.random() * 0.75), t + long * k / 6); g.gain.linearRampToValueAtTime(0, t + long); s.connect(f).connect(g).connect(master); s.start(t);
}
