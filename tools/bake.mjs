// 지형 굽기: node --import ./test/hook.mjs tools/bake.mjs → js/terrain.js
// 폰에서 30만 점을 계산하면 오래 걸려서, 높이(1cm 단위 차이값)와 바이옴을 미리 계산해 글자로 담아 둔다
import { Vector3 as V } from 'three'; import { writeFileSync } from 'node:fs'; import { deflateRawSync } from 'node:zlib';
import { R, N, M, PLACE, REGION, MESA, nz, smooth, ang, dirOf } from '../js/places.js';
const CD = PLACE.canyon, ca = new V(0, 1, 0).cross(CD).normalize();
function shape(d) {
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
  return [h + nz(d, 2.3) * .14, bi];
}
const H = new Int16Array(6 * M * M), B = new Uint8Array(6 * M * M), d = new V(); let o = 0, prev = 0, mx = -99, sea = 0;
for (let f = 0; f < 6; f++) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const [h, b] = shape(dirOf(f, i, j, d)), q = Math.round(h * 100); mx = Math.max(mx, h); sea += h < 0; H[o] = q - prev; prev = q; B[o++] = b; }
const raw = Buffer.concat([Buffer.from(H.buffer), Buffer.from(B.buffer)]), z = deflateRawSync(raw, { level: 9 });
writeFileSync(new URL('../js/terrain.js', import.meta.url), `// tools/bake.mjs가 만든 파일. 손으로 고치지 않는다\nexport default '${z.toString('base64')}';\n`);
console.log('높이 최고', mx.toFixed(1), '바다', (sea / o * 100).toFixed(0) + '%', '크기', (z.length * 4 / 3 / 1024 | 0) + 'KB');
