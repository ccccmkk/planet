// 소리: 파일 없이 그때그때 합성. 같은 소리도 높낮이를 조금씩 바꿔 질리지 않게
let C, out, nz, windG, windF; export let on = true;
try { on = localStorage.planet_mute !== '1'; } catch {}
export function start() {
  if (C) { if (C.state === 'suspended') C.resume(); return; } try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  out = C.createGain(); out.gain.value = on ? .55 : 0; const cp = C.createDynamicsCompressor(); out.connect(cp).connect(C.destination); nz = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = C.createBufferSource(); s.buffer = nz; s.loop = true; windF = C.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = .8; windG = C.createGain(); windG.gain.value = .02; s.connect(windF).connect(windG).connect(out); s.start();
}
export function mute() { on = !on; if (out) out.gain.value = on ? .55 : 0; try { localStorage.planet_mute = on ? '0' : '1'; } catch {} return on; }
export function wind(v) { if (C) { windG.gain.setTargetAtTime(.012 + v * .16, C.currentTime, .15); windF.frequency.setTargetAtTime(260 + v * 900, C.currentTime, .2); } }
const vary = () => .94 + Math.random() * .12;
function tone(f, f2, t, type = 'square', v = .12, at = 0) { if (!C) return; const o = C.createOscillator(), g = C.createGain(), n = C.currentTime + at, k = vary(); o.type = type; o.frequency.setValueAtTime(f * k, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2 * k), n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0008, n + t); o.connect(g).connect(out); o.start(n); o.stop(n + t); }
function hiss(f, t, v = .2, type = 'lowpass', f2 = f) { if (!C) return; const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(), n = C.currentTime; s.buffer = nz; b.type = type; b.frequency.setValueAtTime(f * vary(), n); b.frequency.exponentialRampToValueAtTime(f2, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0008, n + t); s.connect(b).connect(g).connect(out); s.start(n, Math.random() * .5); s.stop(n + t); }
export const play = {
  foot: s => hiss(s === 'sand' ? 900 : s === 'rock' ? 1900 : 1300, .07, .1), jump: () => tone(230, 480, .14, 'triangle', .2), hop: () => tone(300, 470, .09, 'triangle', .14), land: v => { hiss(500, .12, Math.min(.4, v * .025)); tone(120, 55, .12, 'sine', Math.min(.4, v * .025)); },
  grip: () => hiss(1500, .06, .13), mantle: () => tone(260, 380, .09, 'triangle', .12), glide: () => hiss(500, .28, .3, 'bandpass', 1900), fold: () => hiss(1700, .14, .2, 'bandpass', 500), splash: v => hiss(2600, .4, Math.min(.45, .12 + v * .03), 'lowpass', 380),
  grab: () => { tone(330, 560, .12, 'triangle', .17); }, drop: () => tone(420, 240, .1, 'triangle', .13), toss: () => hiss(700, .2, .3, 'bandpass', 2400), glue: () => { tone(420, 420, .06, 'square', .08); tone(840, 840, .13, 'square', .08, .07); }, split: () => { hiss(2400, .1, .22); tone(500, 210, .13, 'square', .08); }, spin: () => tone(620, 700, .05, 'square', .05),
  uproot: () => { hiss(380, .34, .5); tone(90, 170, .26, 'sawtooth', .13); }, sit: () => tone(300, 610, .13, 'square', .07), make: () => { tone(500, 1000, .09, 'square', .07); tone(1000, 1500, .1, 'square', .06, .08); }, fire: () => hiss(300, .6, .5, 'lowpass', 1200), hit: v => { hiss(700, .1, Math.min(.4, v * .03)); tone(150, 70, .1, 'triangle', Math.min(.4, v * .03)); },
  star: () => [659, 784, 988, 1319, 1568].forEach((f, i) => tone(f, f, .34, 'triangle', .15, i * .07)), all: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, f, .5, 'triangle', .17, i * .12)), tap: () => tone(700, 700, .03, 'square', .05),
};
let jet; export function engine(v) { if (!C) return; if (!jet) { const s = C.createBufferSource(), f = C.createBiquadFilter(); jet = C.createGain(); jet.gain.value = 0; s.buffer = nz; s.loop = true; f.type = 'lowpass'; f.frequency.value = 480; s.connect(f).connect(jet).connect(out); s.start(); } jet.gain.setTargetAtTime(v * .3, C.currentTime, .08); }
