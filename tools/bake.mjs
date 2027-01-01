// 지형 굽기: node --import ./test/hook.mjs tools/bake.mjs → js/terrain*.js와 멀리서 보는 행성 js/globes.js
// 폰에서 30만 점을 계산하면 오래 걸려서, 높이(1cm 단위 차이값)와 바이옴을 미리 계산해 글자로 담아 둔다
import { Vector3 as V } from 'three'; import { writeFileSync } from 'node:fs'; import { deflateRawSync } from 'node:zlib';
import { R, N, M, PLACE, REGION, MESA, PLANETS, setPlanet, nz, smooth, ang, dirOf, rng, D } from '../js/places.js'; import { colorOf } from '../js/colors.js';
const hill = r => 1.4 + 21 * (1 - smooth(3, 29.5, r)) * .55 + 21 * .45 * Math.max(0, Math.min(1, 1 - (r - 4) / 25)); // js/town.js와 같은 식
const CD = PLACE.canyon, ca = new V(0, 1, 0).cross(CD).normalize();
function home(d) {
  const wob = nz(d, 6.7) * 1.7 + nz(d, 2.9, 5) * .7, big = nz(d, 88, 3) * .62 + nz(d, 41, 9) * .28 + nz(d, 17, 1) * .1; let h = big * 27 + 3.4, bi = 0, inR = 0;
  h = h > 0 ? 9 * Math.tanh(h / 9) : Math.max(-13, h * .8); if (h > 0) h += (nz(d, 24, 14) * .5 + .5) * 3.2 * smooth(1, 5, h);
  const land = smooth(1.5, 5, h); const mask = smooth(.08, .5, nz(d, 74, 31)); let ridge = Math.pow(1 - Math.abs(nz(d, 36, 9)), 4) * 21 * mask * land;
  for (const k in REGION) { const [r, b] = REGION[k], a = ang(d, PLACE[k]) + wob * 1.6, w = 1 - smooth(r * .8, r * 1.18, a); if (!w) continue; const to = k === 'swamp' ? .55 + nz(d, 13, 2) * 1.5 : k === 'beach' ? .7 + nz(d, 26, 2) * 2 : k === 'wreck' ? -.5 + nz(d, 15, 2) * 1.6 : Math.max(h * .4, 2.6); h = h * (1 - w) + to * w; ridge *= 1 - w; inR = Math.max(inR, w); if (a < r && b) bi = b; }
  { const w = 1 - smooth(18, 34, ang(d, PLACE.spawn)); h = h * (1 - w) + 2.6 * w; ridge *= 1 - w; } h += ridge;
  if (bi === 5) { const w = 1 - smooth(48, 68, ang(d, PLACE.desert)); h += w * (1.7 + 1.9 * Math.sin((d.x * .8 + d.y * .5) * R / 5.2 + nz(d, 22, 4) * 3) * smooth(15, 26, ang(d, PLACE.desert))); }
  if (bi === 6 || ang(d, PLACE.blossom) < 60) { const w = 1 - smooth(34, 56, ang(d, PLACE.blossom)), y = w * 15 * (.75 + nz(d, 19, 8) * .4), t = Math.floor(y / 2.3), f = y / 2.3 - t; h += (t + smooth(.72, 1, f)) * 2.3; } // 계단식 언덕
  for (const [c, r, up] of MESA) h += up * (1 - smooth(r - 1.2, r + 1.2, ang(d, c) + wob * (r > 20 ? 1.8 : 1)));
  { const x = d.dot(ca) * R + nz(d, 30, 6) * 11, y = ang(d, CD); if (y < 80) { const w = (1 - smooth(5, 8.5, Math.abs(x))) * (1 - smooth(60, 80, y)); h = h * (1 - w) + Math.min(h, -1.6) * w; } } // 협곡 강
  const v = ang(d, PLACE.volcano) + wob; h += 40 * Math.pow(1 - smooth(0, 58, v), 1.35) - 13 * (1 - smooth(4, 9, v));
  { const p = ang(d, PLACE.village), w = nz(d, 9, 21) * 2.6 + nz(d.clone().addScaledVector(D(.3, .8, .5), nz(d, 11, 5) * .05), 4.2, 8) * 2.2; if (p < 33) { const top = hill(p) - 3.6 - 2 * smooth(24, 29, p), rock = -1.2 + w * 1.5 + Math.pow(1 - Math.abs(nz(d, 6, 33)), 3) * 2.4, k = smooth(26, 29.5, p), H = p < 29.5 ? top * (1 - k) + rock * k : rock; h = Math.max(h, H * (1 - smooth(30, 33, p)) + h * smooth(30, 33, p)); } } // 등불 마을 언덕. 바위 기슭은 노이즈로 좌표를 한 번 휘어 만든다
  return [h + nz(d, 2.3) * .14, bi];
}
// ── 다른 행성들 ──
const put = (h, d, over = {}) => { let bi = 0; const wob = nz(d, 6.7) * 1.4 + nz(d, 2.9, 5) * .5; for (const k in REGION) { const [r, b] = REGION[k], a = ang(d, PLACE[k]) + wob, w = 1 - smooth(r * .7, r * 1.15, a); if (w) h = h * (1 - w) + (typeof over[k] === 'function' ? over[k](a, h) : over[k] ?? 3.4) * w; if (a < r) bi = b; } return [h, bi]; };
const scatter = (seed, n, f) => { const r = rng(seed), l = []; for (let t = 0; t < 4000 && l.length < n; t++) { const o = f(r, D(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1), l); if (o) l.push(o); } return l; };
const away = (d, k) => Object.keys(REGION).every(n => ang(d, PLACE[n]) > REGION[n][0] + k);
let list = null;
const SHAPE = { home,
  moon(d) { // 크고 작은 구덩이. 물이 없다
    list ||= scatter(5, 74, (r, c, l) => { const w = 2.6 + r() ** 2.4 * 13; return away(c, w * 1.2) && l.every(o => ang(o[0], c) > (o[1] + w) * .9) && [c, w]; });
    const dark = nz(d, 46, 20); let h = 6.4 + nz(d, 38) * 2.6 + nz(d, 13, 3) * .8 - smooth(.05, .3, dark) * 1.6; const bowl = (a, r) => a < 1 ? Math.max(-r * .15, r * .25 * (a * a - 1) + r * .1 * a ** 4) : r * .1 * (1 - smooth(1, 1.7, a)); for (const [c, r] of list) { const a = ang(d, c) / r; if (a < 1.7) h += bowl(a, r); }
    let [H, b] = put(h, d, { spawn: 5.5, base: 5.8, flag: a => 6 + 7 * (1 - smooth(3, 12, a)), crater: a => 9.4 + bowl(a / 19, 19) * 1.7, icepit: a => 7.4 + bowl(a / 15, 15) * 1.6, rille: () => 6.4 - 4.6 * (1 - smooth(1.6, 4, Math.abs(d.y * R + 8 + nz(d, 9, 2) * 4))) }); if (!b) b = dark > .16 ? 10 : 9; return [Math.max(1.1, H + nz(d, 2.3) * .12), b]; },
  ocean(d) { // 바다와 섬. 산호 고리는 가운데가 얕은 바다
    list ||= scatter(9, 34, (r, c, l) => { const w = 6 + r() * 11; return away(c, w + 9) && l.every(o => ang(o[0], c) > o[1] + w + 8) && [c, w, 2.4 + r() * r() * 12]; });
    const wob = nz(d, 9, 3) * 2.6 + nz(d, 3.4, 8) * .8; let h = -13 + nz(d, 30) * 5 + nz(d, 12, 7) * 2; for (const [c, r, up] of list) { const a = ang(d, c) + wob; h = Math.max(h, -13 + (13 + up) * (1 - smooth(r * .45, r * 1.5, a)) ** .8); }
    let [H, b] = put(h, d, { spawn: 2.6, atoll: a => 2.4 - 5.4 * (1 - smooth(8, 13, a)), light: a => 2.6 + 4.4 * (1 - smooth(6, 9, a)), whale: 2, stilts: a => -2.4 + 5 * (1 - smooth(3, 7, a)), cliff: a => 2.6 + 6 * (1 - smooth(11, 13, a)) + 6 * (1 - smooth(6, 7.6, a)) }); return [H + nz(d, 2.3) * .12, b || 11]; },
  ember(d) { // 계단 같은 검은 바위와 용암 바다
    let h = nz(d, 44, 4) * 11 + nz(d, 18, 1) * 3 + 2.6; if (h > 0) { const t = Math.floor(h / 2.6), f = h / 2.6 - t; h = (t + smooth(.62, 1, f)) * 2.6 + .5; h += Math.pow(1 - Math.abs(nz(d, 27, 9)), 5) * 13 * smooth(.1, .5, nz(d, 60, 3)); }
    const crack = 1 - smooth(.8, 1.9, Math.abs(nz(d, 31, 40)) * 31); let [H, b] = put(h - crack * Math.min(h + 1.6, 5) * (h < 5 ? 1 : 0), d, { spawn: 3, forge: 3.8, crown: a => a < 9 ? -2.4 + smooth(6, 9, a) * 16 : 13.6 * (1 - smooth(11, 26, a)) + 2.4, spires: 3.2, black: 4.6, delta: a => 2.6 - 4.6 * (1 - smooth(1.4, 3, Math.abs(nz(d, 11, 6)) * 11)) * smooth(6, 9, a) }); if (!b) b = nz(d, 33, 22) > .12 ? 13 : 12; return [H + nz(d, 2.3) * .14, b]; },
  shroom(d) { // 둥근 언덕과 보라 연못
    let h = nz(d, 40, 2) * 12 + nz(d, 17, 6) * 4 + 5.4; if (h > 4) { const t = Math.floor(h / 3.2), f = h / 3.2 - t; h = h * .4 + (t + smooth(.55, 1, f)) * 3.2 * .6; } let [H, b] = put(h, d, { spawn: 4, king: 4.4, ring: 5, pond: a => 2.4 - 5 * (1 - smooth(7, 12, a)), steps: 4, moss: a => 1.6 + 2 * smooth(6, 20, a) }); if (!b) b = nz(d, 36, 15) > 0 ? 14 : 15; return [H + nz(d, 2.3) * .13, b]; },
};
const globes = {}, d = new V();
for (const id in PLANETS) {
  setPlanet(id); list = null; const shape = SHAPE[id], H = new Int16Array(6 * M * M), B = new Uint8Array(6 * M * M); let o = 0, prev = 0, mx = -99, sea = 0;
  for (let f = 0; f < 6; f++) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const [h, b] = shape(dirOf(f, i, j, d)), q = Math.round(h * 100); mx = Math.max(mx, h); sea += h < 0; H[o] = q - prev; prev = q; B[o++] = b; }
  const z = deflateRawSync(Buffer.concat([Buffer.from(H.buffer), Buffer.from(B.buffer)]), { level: 9 }); writeFileSync(new URL(`../js/terrain${id === 'home' ? '' : '-' + id}.js`, import.meta.url), `// tools/bake.mjs가 만든 파일\nexport default '${z.toString('base64')}';\n`); console.log(id, (z.length * 4 / 3 / 1024 | 0) + 'KB', '최고', mx.toFixed(1), '바다', (sea / H.length * 100 | 0) + '%');
  // 멀리서 보는 모습: 한 면 32칸, 색 세 바이트와 높이 한 바이트. 바다는 높이 0
  const K = 32, S = Buffer.alloc(6 * (K + 1) ** 2 * 4), e = new V(), T = i => Math.round(i * N / K); let k = 0; for (let f = 0; f < 6; f++) for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) { dirOf(f, T(i), T(j), d); const [h, b] = shape(d), w = h < 0 && PLANETS[id].sea !== 'none', h2 = shape(e.copy(d).addScaledVector(D(.3, .7, .2), 3 / R).normalize())[0], c = w ? { water: h < -3 ? '#1f6a86' : '#2f8f9a', lava: '#ff7a2a', goo: '#8a4fb8' }[PLANETS[id].sea] : colorOf(b, h, Math.abs(h2 - h) > 2.6); S.write(c.slice(1), k, 'hex'); S[k + 3] = w ? 0 : Math.max(1, Math.min(255, Math.round(h * 4))); k += 4; } globes[id] = deflateRawSync(S, { level: 9 }).toString('base64');
}
writeFileSync(new URL('../js/globes.js', import.meta.url), `// tools/bake.mjs가 만든 파일. 멀리서 보는 행성들\nexport default ${JSON.stringify(globes)};\n`);
