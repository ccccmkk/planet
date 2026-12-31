// 지형과 배치. 높이와 바이옴은 미리 구운 js/terrain.js에서 읽는다. 그림과 충돌이 같은 격자를 써서 발이 안 뜬다.
import { Vector3 as V, Quaternion as Q, Matrix4 } from 'three';
import { R, N, M, AX, clamp, smooth, rng, hash, noise, nz, D, ang, PLACE, NAMES, REGION, MESA, dirOf } from './places.js';
import DATA from './terrain.js';
export { R, N, M, clamp, smooth, rng, noise, D, ang, PLACE, NAMES, REGION, MESA };

// ── 격자 ──
export const POS = [], HGT = [], BIO = [];
{
  const z = Uint8Array.from(atob(DATA), c => c.charCodeAt(0)), raw = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(), n = 6 * M * M, dh = new Int16Array(raw, 0, n), bb = new Uint8Array(raw, n * 2, n), d = new V(); let o = 0, q = 0;
  for (let f = 0; f < 6; f++) { const P = new Float32Array(M * M * 3), H = new Float32Array(M * M); for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++, k++) { q += dh[o++]; const h = H[k] = q / 100; dirOf(f, i, j, d); P[k * 3] = d.x * (R + h); P[k * 3 + 1] = d.y * (R + h); P[k * 3 + 2] = d.z * (R + h); } POS.push(P); HGT.push(H); BIO.push(bb.subarray(f * M * M, (f + 1) * M * M)); }
}
const cell = { f: 0, i: 0, j: 0, x: 0, y: 0 };
function locate(d) {
  const x = Math.abs(d.x), y = Math.abs(d.y), z = Math.abs(d.z);
  const f = x >= y && x >= z ? (d.x > 0 ? 0 : 1) : y >= z ? (d.y > 0 ? 2 : 3) : (d.z > 0 ? 4 : 5), [a, b] = AX[f], m = Math.max(x, y, z);
  const u = (Math.atan((d.x * a[0] + d.y * a[1] + d.z * a[2]) / m) * 4 / Math.PI + 1) * N / 2, v = (Math.atan((d.x * b[0] + d.y * b[1] + d.z * b[2]) / m) * 4 / Math.PI + 1) * N / 2;
  cell.f = f; cell.i = clamp(u | 0, 0, N - 1); cell.j = clamp(v | 0, 0, N - 1); cell.x = u - cell.i; cell.y = v - cell.j; return cell;
}
export function heightAt(d) { // 단위 벡터가 아니어도 된다
  const { f, i, j, x, y } = locate(d), H = HGT[f], k = j * M + i;
  return x + y < 1 ? H[k] + (H[k + 1] - H[k]) * x + (H[k + M] - H[k]) * y : H[k + M + 1] + (H[k + M] - H[k + M + 1]) * (1 - x) + (H[k + 1] - H[k + M + 1]) * (1 - y);
}
const A = new V(), B = new V(), C = new V(), e1 = new V(), e2 = new V();
const vert = (o, f, k) => o.fromArray(POS[f], k * 3);
export function triOf(f, i, j, s, a, b, c) { const k = j * M + i; if (s) { vert(a, f, k + 1); vert(b, f, k + M + 1); vert(c, f, k + M); } else { vert(a, f, k); vert(b, f, k + 1); vert(c, f, k + M); } }
export function normalAt(d, out) {
  const { f, i, j, x, y } = locate(d); triOf(f, i, j, x + y < 1 ? 0 : 1, A, B, C);
  out.crossVectors(e1.subVectors(B, A), e2.subVectors(C, A)).normalize(); return out.dot(A) < 0 ? out.negate() : out;
}
export function biomeAt(d) { const { f, i, j, x, y } = locate(d); return BIO[f][(j + (y > .5 ? 1 : 0)) * M + i + (x > .5 ? 1 : 0)]; }
export const cellOf = d => { const c = locate(d); return (c.f * N + c.j) * N + c.i; };
// 삼각형 위에서 가장 가까운 점 (Ericson)
const ab = new V(), ac = new V(), ap = new V(), bp = new V(), cp = new V();
function closestTri(p, a, b, c, o) {
  ab.subVectors(b, a); ac.subVectors(c, a); ap.subVectors(p, a); const d1 = ab.dot(ap), d2 = ac.dot(ap); if (d1 <= 0 && d2 <= 0) return o.copy(a);
  bp.subVectors(p, b); const d3 = ab.dot(bp), d4 = ac.dot(bp); if (d3 >= 0 && d4 <= d3) return o.copy(b);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return o.copy(a).addScaledVector(ab, d1 / (d1 - d3));
  cp.subVectors(p, c); const d5 = ab.dot(cp), d6 = ac.dot(cp); if (d6 >= 0 && d5 <= d6) return o.copy(c);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return o.copy(a).addScaledVector(ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return o.copy(b).lerp(c, (d4 - d3) / (d4 - d3 + d5 - d6));
  const n = 1 / (va + vb + vc); return o.copy(a).addScaledVector(ab, vb * n).addScaledVector(ac, vc * n);
}
const t1 = new V(), t2 = new V(), q = new V(), cl = new V();
// 공 모양(p, 반지름 r)에 닿는 지형 접점들
export function touchTerrain(p, r, out) {
  t1.set(p.y, p.z, -p.x).cross(p).normalize(); t2.crossVectors(p, t1).normalize(); const seen = new Set();
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
    const { f, i, j } = locate(q.copy(p).addScaledVector(t1, a * 1.05).addScaledVector(t2, b * 1.05)), key = (f * N + j) * N + i; if (seen.has(key)) continue; seen.add(key);
    for (let s = 0; s < 2; s++) {
      triOf(f, i, j, s, A, B, C); closestTri(p, A, B, C, cl); const dist = cl.distanceTo(p); if (dist >= r || dist < 1e-5) continue;
      const n = new V().subVectors(p, cl).divideScalar(dist), fn = q.crossVectors(e1.subVectors(B, A), e2.subVectors(C, A)).normalize(); if (fn.dot(A) < 0) fn.negate();
      if (n.dot(fn) < -.05) continue; out.push({ n, d: dist, p: cl.clone(), body: null });
    }
  }
}

// ── 시간과 물결 ── 모두가 같은 시계를 써서 파도, 낮밤, 비가 서로 같다
export const clock = { t: 0 };
export const WAVES = [[.31, .12, .22, .9, .17], [-.18, .27, .29, 1.25, .13], [.44, -.38, .16, 1.7, .08], [-.5, -.21, .61, 2.3, .045]]; // 방향 x y z, 빠르기, 높이
export function waterAt(p) { // 그 자리 수면의 높이(중심에서부터). 얕은 곳은 잔잔하다
  const l = p.length(), s = smooth(.3, 3.2, -heightAt(p)); if (!s) return R; let h = 0; for (const [x, y, z, w, a] of WAVES) h += a * Math.sin((p.x * x + p.y * y + p.z * z) * R / l * 1.35 + w * clock.t); return R + h * s;
}
export const sunAt = (t, o) => { const a = t * (Math.PI * 2 / 600) + .55; return o.set(Math.cos(a) * .85, .3 + .7 * Math.sin(a), Math.cos(a) * .35 + .3).normalize(); };
export const rainAt = t => smooth(.62, .8, Math.sin(t * Math.PI * 2 / 420 + 3.4)); // 7분에 한 번쯤 비가 온다
const SURF = ['grass', 'grass', 'sand', 'snow', 'rock', 'sand', 'grass', 'grass', 'rock'];
export const surface = p => heightAt(p) < .7 ? 'sand' : SURF[biomeAt(p)];

// ── 고정된 상자 (탑, 유적, 나무 기둥, 뜬 섬) ──
export const boxes = []; const grid = new Map(), G = 6;
const key = (x, y, z) => ((x + 64) << 14) | ((y + 64) << 7) | (z + 64);
export function mkBox(c, q, h, extra) { return { c, q, h, iq: q.clone().invert(), rad: h.length(), ...extra }; }
export function addBox(b) {
  boxes.push(b); b.keys = []; const r = b.rad, lo = v => Math.floor((v - r) / G), hi = v => Math.floor((v + r) / G);
  for (let x = lo(b.c.x); x <= hi(b.c.x); x++) for (let y = lo(b.c.y); y <= hi(b.c.y); y++) for (let z = lo(b.c.z); z <= hi(b.c.z); z++) { const k = key(x, y, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(b); b.keys.push(k); }
  return b;
}
export function removeBox(b) { for (const k of b.keys) { const l = grid.get(k); l.splice(l.indexOf(b), 1); } boxes.splice(boxes.indexOf(b), 1); }
const NONE = [];
export const boxesAt = p => grid.get(key(Math.floor(p.x / G), Math.floor(p.y / G), Math.floor(p.z / G))) || NONE;
const lp = new V(), lc = new V();
export function touchBox(p, r, b, out, body = null) {
  if (p.distanceToSquared(b.c) > (b.rad + r) ** 2) return;
  lp.subVectors(p, b.c).applyQuaternion(b.iq); const h = b.h; lc.set(clamp(lp.x, -h.x, h.x), clamp(lp.y, -h.y, h.y), clamp(lp.z, -h.z, h.z));
  let d = lc.distanceTo(lp); const n = new V();
  if (d > 1e-5) { if (d >= r) return; n.subVectors(lp, lc).divideScalar(d); }
  else { const x = h.x - Math.abs(lp.x), y = h.y - Math.abs(lp.y), z = h.z - Math.abs(lp.z), m = Math.min(x, y, z); d = -m; if (m === y) n.y = Math.sign(lp.y) || 1; else if (m === x) n.x = Math.sign(lp.x) || 1; else n.z = Math.sign(lp.z) || 1; lc.addScaledVector(n, m); }
  out.push({ n: n.applyQuaternion(b.q), d, p: lc.clone().applyQuaternion(b.q).add(b.c), body, box: b });
}

// ── 배치 ──
const m4 = new Matrix4();
export function frame(dir, yaw = 0) { // 땅에 서 있는 좌표계: y가 하늘 쪽
  const up = dir.clone().normalize(), x = new V(0, 0, 1).cross(up); if (x.lengthSq() < .01) x.set(1, 0, 0).cross(up); x.normalize(); const z = new V().crossVectors(x, up);
  return new Q().setFromRotationMatrix(m4.makeBasis(x, up, z)).multiply(new Q().setFromAxisAngle(new V(0, 1, 0), yaw));
}
export function near(dir, x, z) { const q = frame(dir); return dir.clone().multiplyScalar(R).add(new V(x, 0, z).applyQuaternion(q)).normalize(); }
export const ground = (dir, up = 0) => dir.clone().normalize().multiplyScalar(R + heightAt(dir) + up);
const build = (dir, yaw, base, list) => { const q = frame(dir, yaw), o = dir.clone().multiplyScalar(R + base); for (const [x, y, z, hx, hy, hz, col, ry = 0, rx = 0, nowin = 0] of list) addBox(mkBox(new V(x, y, z).applyQuaternion(q).add(o), q.clone().multiply(new Q().setFromAxisAngle(new V(0, 1, 0), ry)).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), rx)), new V(hx, hy, hz), { col, kind: 'block', nowin })); };
export const TREES = [], STARS = [], VENTS = [], PROPS = [], ISLES = [], DECO = [], MILLS = [];
{
  const r = rng(20261230), rd = () => D(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1), n = new V(), pick = l => l[r() * l.length | 0], star = (d, up = 1.2) => STARS.push(ground(d, up));
  // 등대탑: 층마다 턱이 있어 쉬어 가며 오른다. 어디서든 보이게 높다
  const S = ['#e9d9b4', '#d8bf92', '#c9654a'], tw = [[0, -1.5, 0, 5.4, 2.6, 5.4, S[1]]]; let y = 1.1;
  for (let i = 0; i < 9; i++) { const w = 4.1 - i * .27; tw.push([0, y + 2.1, 0, w, 2.1, w, i % 2 ? S[2] : S[0], i * .12], [0, y + 4.4, 0, w + .55, .22, w + .55, S[1], i * .12]); y += 4.6; }
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tw.push([a * 1.45, y + 1.1, b * 1.45, .2, 1.1, .2, S[0]]);
  tw.push([0, y + 2.4, 0, 2.1, .22, 2.1, S[2]], [0, y + 3.2, 0, 1, .6, 1, S[2]]); build(PLACE.tower, .4, heightAt(PLACE.tower), tw); STARS.push(PLACE.tower.clone().multiplyScalar(R + heightAt(PLACE.tower) + y + 1.1));
  // 유적
  const P = '#8fa39a', P2 = '#6f8a86', ru = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, h = [3.2, 2.1, 3.2, 1, 3.2, 3.2, 1.6, 3.2, .7][i]; ru.push([Math.cos(a) * 6.5, h - .6, Math.sin(a) * 6.5, .55, h, .55, i % 2 ? P : P2, -a]); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, h = 1 + r() * 4; if (i % 5 === 2) continue; ru.push([Math.cos(a) * 12.5, h - .8, Math.sin(a) * 12.5, 1.1, h, .6, i % 2 ? P : P2, -a + 1.57]); }
  ru.push([0, 0, 0, 2.6, .5, 2.6, P2], [0, .7, 0, 1.7, .4, 1.7, P], [6, 5.9, -2.2, .6, .35, 3, P, -.35]); build(PLACE.ruins, 0, heightAt(PLACE.ruins), ru); star(PLACE.ruins, 2.4);
  // 추락한 우주선 (시작점)
  const w = '#efe6cf', o = '#ef7d3b', k = '#3a4668'; build(near(PLACE.spawn, -5.5, -5), .7, 2.5, [[0, 1.2, 0, 1.5, 1.5, 3, w, 0, -.22, 1], [0, 1.9, 3.1, 1.1, 1.1, .8, o, 0, -.22], [0, 2.8, 1, .9, .6, 1, k, 0, -.22], [2.2, .5, -2, .9, .16, 1.3, o, 0, -.3], [-2.2, .5, -2, .9, .16, 1.3, o, 0, -.3], [0, 3, -2.3, .16, 1.2, .9, o, 0, -.4]]);
  // 뜬 섬
  const isle = (d, al, s, st = 1) => { const u = d.clone().normalize(); build(u, al, al, [[0, 0, 0, s, .5, s, '#8fb13f', 0, 0, 1], [0, -1.1, 0, s * .82, .7, s * .82, '#a9745a', 0, 0, 1], [.2, -2.4, 0, s * .52, .8, s * .5, '#8a5a50', 0, 0, 1], [0, -3.8, .2, s * .24, .8, s * .24, '#74494a', 0, 0, 1]]); if (st) STARS.push(u.clone().multiplyScalar(R + al + 1.6)); ISLES.push(u); };
  for (const [d, h, s] of [[D(.18, .95, -.62), 38, 5], [D(-.4, .75, .75), 30, 4.4], [D(.9, .35, .2), 34, 5], [D(-.6, -.75, .3), 34, 4.2], [D(.1, -.2, -1), 44, 5.2]]) isle(d, h, s);
  for (const d of [PLACE.snow, D(.72, .1, .72), D(-.35, .9, -.42), D(-.9, .1, .45), D(-.2, -.7, .7), PLACE.volcano]) star(d); // 여기까지 13개는 예전 저장과 순서가 같다
  // 하늘 계단: 섬에서 섬으로 뛰고 활강하며 오른다. 꼭대기는 구름 위 정원
  for (let i = 0; i < 9; i++) { const a = i * .95, rr = i === 8 ? 0 : 15; isle(near(PLACE.sky, Math.cos(a) * rr, Math.sin(a) * rr), 12 + i * 6, i === 8 ? 8 : 2.4 + (i % 2) * .7, i === 8 || i === 4); }
  // 마을: 광장, 우물, 집 열두 채, 풍차
  const WL = ['#f3e3c0', '#f0cfa0', '#e8d9c8', '#f6ead0'], RF = ['#c9553f', '#4f7f94', '#d98a3a', '#7a9a4a', '#b0506a'], TN = PLACE.town, th = heightAt(TN);
  build(TN, 0, th, [[0, -.6, 0, 1.6, 1.2, 1.6, '#b9b4ae', 0, 0, 1], [0, 1.4, 0, .2, 1, .2, '#8a5344', 0, 0, 1], [0, 2.6, 0, 1.5, .16, 1.5, RF[0], .78]]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .2, rr = i % 2 ? 17 : 11.5, d = near(TN, Math.cos(a) * rr, Math.sin(a) * rr), hx = 1.9 + r() * .8, hz = 1.8 + r() * .7, hy = i % 3 ? 1.7 : 3, rf = RF[i % 5], sl = hz * .62 + .35; build(d, -a - 1.57, heightAt(d), [[0, hy - .5, 0, hx, hy + .4, hz, pick(WL)], [0, hy * 2 + .3, -sl * .92, hx + .35, .16, sl * 1.2, rf, 0, -.62], [0, hy * 2 + .3, sl * .92, hx + .35, .16, sl * 1.2, rf, 0, .62], [0, .75, hz + .06, .5, .95, .1, '#7a4a40', 0, 0, 1], [hx * .5, hy * 2 + 1.3, 0, .3, .9, .3, '#8a5a50', 0, 0, 1]]); }
  for (const [x, z] of [[27, 6], [-24, 16]]) { const d = near(TN, x, z); build(d, .5, heightAt(d), [[0, 3.4, 0, 2.3, 4.2, 2.3, '#f3e3c0', 0], [0, 7.9, 0, 2.7, .3, 2.7, '#8a5344', 0], [0, 8.9, 0, 1.8, .9, 1.8, RF[0], .3, 0, 1]]); MILLS.push({ d, h: heightAt(d) + 6.6, yaw: .5, z: 2.9 }); } star(TN, 3.6);
  // 사막 피라미드 셋과 기둥 길
  const SD = ['#e8c07a', '#d8a860']; for (const [x, z, t] of [[0, 0, 11], [31, 12, 6], [-24, 22, 5]]) { const d = near(PLACE.desert, x, z), l = []; for (let i = 0; i < t; i++) l.push([0, i * 1.7 - .6, 0, (t - i) * 1.55 + .5, .95, (t - i) * 1.55 + .5, SD[i % 2], 0, 0, 1]); l.push([0, t * 1.7 + .3, 0, .7, .7, .7, '#ffd84a', .78, 0, 1]); build(d, .35, heightAt(d), l); STARS.push(d.clone().multiplyScalar(R + heightAt(d) + t * 1.7 + 2)); }
  for (let i = 0; i < 12; i++) { const d = near(PLACE.desert, (i % 2 ? 5 : -5) + 4, -22 - (i >> 1) * 6), h = 2.4 + r() * 1.6; build(d, 0, heightAt(d), [[0, h - .8, 0, .7, h, .7, SD[i % 2]], [0, h * 2 - .6, 0, 1, .3, 1, SD[1]]]); }
  // 큰 나무: 줄기를 감고 오르는 발판과 꼭대기 전망대
  { const G = PLACE.giant, l = [[0, 9, 0, 3, 11, 3, '#8a5344', .3, 0, 1], [0, 23, 0, 2.3, 6, 2.3, '#7a4a40', .8, 0, 1], [0, 29.4, 0, 6.5, .35, 6.5, '#d79a55', .3, 0, 1]]; for (let i = 0; i < 13; i++) { const a = i * .85; l.push([Math.cos(a) * 4.6, 1.6 + i * 2.1, Math.sin(a) * 4.6, 1.5, .2, 1.1, '#cf9852', -a, 0, 1]); } for (let i = 0; i < 5; i++) l.push([Math.cos(i * 1.257) * 4.4, -.2, Math.sin(i * 1.257) * 4.4, 2.6, .9, .9, '#7a4a40', -i * 1.257, 0, 1]); build(G, 0, heightAt(G), l); STARS.push(G.clone().multiplyScalar(R + heightAt(G) + 31)); }
  // 난파선
  { const d = PLACE.wreck, b = '#8a5344', c = '#a8653f'; build(d, .8, Math.max(heightAt(d), -1.2), [[0, .6, 0, 3, 1.9, 7.5, b, 0, .13, 1], [0, 2.6, -5.6, 3.1, 1.5, 2.3, c, 0, .13], [0, 1.2, 8.3, 1.6, 1.5, 1.7, c, .78, .13, 1], [0, 7.5, .5, .32, 6, .32, '#6b4636', 0, .2, 1], [0, 9.4, .9, 3.8, .2, .2, '#6b4636', 0, .2, 1], [.5, 7.6, .7, 2.8, 1.7, .1, '#efe6cf', .1, .2, 1]]); STARS.push(d.clone().multiplyScalar(R + Math.max(heightAt(d), -1.2) + 15.2)); }
  // 출렁다리: 협곡의 높은 두 언덕을 잇는다
  const bridge = (A, B) => { const ha = heightAt(A), hb = heightAt(B), c = Math.round(ang(A, B) / 2.3), u = new V(), f = new V(); for (let i = 0; i <= c; i++) { const t = i / c; u.copy(A).lerp(B, t).normalize(); f.subVectors(B, A).addScaledVector(u, -f.dot(u)).normalize(); const x = new V().crossVectors(u, f).normalize(), q = new Q().setFromRotationMatrix(m4.makeBasis(x, u, f)), h = ha + (hb - ha) * t + .25 - Math.sin(t * Math.PI) * 1.3; addBox(mkBox(u.clone().multiplyScalar(R + h), q, new V(1.25, .16, 1.05), { col: i % 2 ? '#cf9852' : '#b97a46', kind: 'block', nowin: 1 })); if (i % 3 === 0) for (const s of [-1.2, 1.2]) addBox(mkBox(u.clone().multiplyScalar(R + h + .8).addScaledVector(x, s), q, new V(.08, .75, .08), { col: '#7a4a40', kind: 'block', nowin: 1 })); } };
  const rim = (c, a, d) => near(c, Math.cos(a) * d, Math.sin(a) * d); { let best = null; for (let a = 0; a < 6.3; a += .15) for (const s of [14, 18, 22]) { const A = rim(PLACE.canyon, a, s), B = rim(PLACE.canyon, a + Math.PI, s), m = Math.min(heightAt(A), heightAt(B)); if (m > 9 && heightAt(PLACE.canyon) < 2 && (!best || m > best[0])) best = [m, A, B]; } if (best) { bridge(best[1], best[2]); star(best[1]); } }
  // 언덕 꼭대기와 지역마다 별
  for (const [d] of MESA.slice(16)) if (STARS.length < 36 && heightAt(d) > 7) star(d); for (const k of ['blossom', 'swamp', 'crystal', 'beach', 'forest', 'canyon']) star(near(PLACE[k], (r() - .5) * 26, (r() - .5) * 26), 1.3);
  // 바람 구멍
  for (const [d, x, z] of [[PLACE.spawn, 11, 5], [PLACE.volcano, 0, 0], [PLACE.canyon, -20, 6], [PLACE.beach, 6, 2], [PLACE.snow, 25, 4], [D(.1, -.2, -1), 7, 3], [D(-.6, -.75, .3), 8, 2], [PLACE.sky, 0, 0], [PLACE.town, -4, 24], [PLACE.desert, 18, -10], [PLACE.blossom, 14, -8], [PLACE.giant, 11, 6], [PLACE.wreck, 12, 8], [PLACE.tower, 12, 10], [D(.18, .95, -.62), 7, 2], [D(-.4, .75, .75), 7, 2], [D(.9, .35, .2), 7, 2], [PLACE.swamp, 10, 10], [PLACE.crystal, 30, 4]]) VENTS.push({ dir: near(d, x, z), h: 46, r: 2.8 });
  for (let t = 0; t < 400 && VENTS.length < 34; t++) { const d = rd(); if (heightAt(d) > 1 && VENTS.every(v => ang(v.dir, d) > 70)) VENTS.push({ dir: d, h: 42, r: 2.8 }); }
  const blocked = (d, pad) => { const p = ground(d, 1); for (const b of boxesAt(p)) if (b.kind === 'block' && b.c.distanceTo(p) < b.rad + pad) return true; return false; }, free = (d, pad = 1.4) => !blocked(d, pad) && ang(d, PLACE.spawn) > 7 && !VENTS.some(v => v.dir.dot(d) > .9995);
  // 나무와 장식. 지역마다 다른 숲. 간격은 칸으로 나눠 확인한다
  const cells = new Map(), ck = p => (Math.floor(p.x / 3) + 99) * 40000 + (Math.floor(p.y / 3) + 99) * 200 + Math.floor(p.z / 3) + 99, crowd = (p, gap) => { for (let x = -3; x < 4; x += 3) for (let y = -3; y < 4; y += 3) for (let z = -3; z < 4; z += 3) for (const o of cells.get(ck(lp.set(p.x + x, p.y + y, p.z + z))) || NONE) if (o.distanceTo(p) < gap) return true; return false; };
  const DEN = [.2, -.35, 2, .1, 2, 2, -.1, -.1, 2], T1 = [[2, 2, 2, 1, 4, 2], [0, 0, 0, 1, 0, 1], [], [3], [], [], [4, 4, 4, 4, 2], [5, 5, 5, 2], []];
  for (let t = 0; t < 30000 && TREES.length < 1750; t++) {
    const d = rd(), b = biomeAt(d), h = heightAt(d); if (h < (b === 7 ? .3 : 1) || h > 34 || DEN[b] > 1) continue; if (nz(d, 15, 3) * .7 + nz(d, 6, 8) * .3 < DEN[b]) continue; normalAt(d, n); if (n.dot(d) < .87 || !free(d, .8)) continue; const p = d.clone().multiplyScalar(R); if (crowd(p, 2.7)) continue; const kk = ck(p); cells.has(kk) ? cells.get(kk).push(p) : cells.set(kk, [p]);
    const s = .85 + r() * .55 + (r() < .06 ? .7 : 0), q = frame(d, r() * 6.28), T = { id: TREES.length, dir: d, q, s, c: pick(T1[b]), h, v: r() }; T.box = addBox(mkBox(d.clone().multiplyScalar(R + h + 1.5 * s), q, new V(.3 * s, 1.8 * s, .3 * s), { kind: 'tree', tree: T })); TREES.push(T);
  }
  for (let t = 0; t < 26000 && DECO.length < 620; t++) { // 선인장, 수정, 바위기둥, 버섯, 얼음, 부들
    const d = rd(), b = biomeAt(d), h = heightAt(d), kind = b === 5 ? 'cactus' : b === 8 ? 'crystal' : b === 2 ? 'pillar' : b === 3 && r() < .4 ? 'ice' : b === 4 ? 'spike' : (b === 1 || b === 7) && r() < .16 ? 'mush' : null; if (!kind || h < .5) continue; normalAt(d, n); if (n.dot(d) < .85 || !free(d, .8)) continue; const p = d.clone().multiplyScalar(R); if (crowd(p, kind === 'pillar' ? 6 : 4)) continue; const kk = ck(p); cells.has(kk) ? cells.get(kk).push(p) : cells.set(kk, [p]);
    const s = (.7 + r() * .8) * (r() < .1 ? 1.8 : 1), q = frame(d, r() * 6.28), bx = { cactus: [.35, 1.5, .35], crystal: [.55, 1.5, .55], pillar: [1, 3.2, 1], ice: [.5, 1.4, .5], spike: [.7, 1.5, .7], mush: [.3, .8, .3] }[kind]; addBox(mkBox(d.clone().multiplyScalar(R + h + bx[1] * s * .85), q, new V(...bx).multiplyScalar(s), { kind: 'deco' })); DECO.push({ k: kind, dir: d, h, q, s, v: r() });
  }
  // 들 수 있는 물건
  const put = (t, d, up = .7) => PROPS.push({ t, p: ground(d, up), q: frame(d, r() * 6.28) });
  put('crate', near(PLACE.spawn, 3, -3)); put('crate', near(PLACE.spawn, 4.6, -3.4)); put('crate', near(PLACE.spawn, 3.8, -3.2), 2); put('log', near(PLACE.spawn, -2, 5)); put('log', near(PLACE.spawn, -.4, 6.5)); put('plank', near(PLACE.spawn, 5, 3), .3); put('balloon', near(PLACE.spawn, 6.5, 1), .8); put('rocket', near(PLACE.spawn, 2, 6), .5); put('seat', near(PLACE.spawn, 7, 4), .6);
  const herds = [near(PLACE.spawn, 9, -9), near(PLACE.town, 5, 25), near(PLACE.forest, 14, 12), near(PLACE.blossom, 4, 9), near(PLACE.blossom, -16, -9), near(PLACE.snow, 34, -12), near(PLACE.giant, 9, -9), near(PLACE.tower, 9, -9), D(-.3, .8, .55), D(.75, .5, .3)]; for (let t = 0; t < 200 && herds.length < 15; t++) { const d = rd(); if (heightAt(d) > 1.5 && [0, 1, 6].includes(biomeAt(d)) && herds.every(x => ang(x, d) > 60)) herds.push(d); }
  for (const c of herds) for (let i = 0; i < 4; i++) { const d = near(c, (r() - .5) * 6, (r() - .5) * 6); if (heightAt(d) > .4) put('mong', d, .5); }
  for (let t = 0; t < 4000 && PROPS.length < 215; t++) { const d = rd(), h = heightAt(d); normalAt(d, n); if (h < .6 || n.dot(d) < .93 || !free(d) || crowd(d.clone().multiplyScalar(R), 2)) continue; put(pick(['rock', 'rock', 'rock', 'log', 'crate', 'plank', 'rock']), d); }
}
// 풀과 꽃: 온 행성에 심지 않고, 그 칸에 가까이 갔을 때 정해진 규칙으로 피운다
const TB = [1, .8, 0, 0, 0, 0, 1, 1, 0], tn = new V();
export function tuftsIn(id, out) { const f = Math.floor(id / N / N), j = Math.floor(id / N) % N, i = id % N, u = hash(id, 3, 1), v = hash(id, 5, 2), k = j * M + i, P = POS[f], b = BIO[f][k]; if (!TB[b]) return; for (let t = 0; t < 2; t++) { const x = t ? 1 - u : u, y = t ? 1 - v : v, w = hash(id, 7 + t, 9); if (w > .62 * TB[b]) continue; const d = new V(); for (const [q, a] of [[k, (1 - x) * (1 - y)], [k + 1, x * (1 - y)], [k + M, (1 - x) * y], [k + M + 1, x * y]]) d.addScaledVector(tn.fromArray(P, q * 3), a); const h = heightAt(d); if (h < .8 || h > 30) continue; d.normalize(); if (nz(d, 9, 11) < -.25) continue; normalAt(d, tn); if (tn.dot(d) < .9) continue; tn.copy(d).multiplyScalar(R + h + .3); if (boxesAt(tn).some(q => q.kind === 'block' && q.c.distanceTo(tn) < q.rad * .8)) continue; out.push({ dir: d, h, yaw: w * 40, s: .7 + hash(id, t, 4) * .7, k: hash(id, t, 6) < (b === 6 ? .2 : .06) ? 1 + (hash(id, t, 8) * 3 | 0) : 0, rnd: hash(id, t, 12), b }); } }
// 색: [땅, 바위]. 경계와 무늬는 look.js가 점마다 고른다
export const COL = [['#97b548', '#b0704f'], ['#b3a046', '#b0704f'], ['#dba05c', '#c8794e'], ['#dde3ea', '#93a5c8'], ['#7d5a62', '#6a4a5a'], ['#e6c078', '#cf9a5a'], ['#a9c25a', '#b98a78'], ['#6f8f5a', '#6a7a62'], ['#8f86b8', '#7a6aa8']];
export function colorOf(b, h, rock) { if (rock) return COL[b][1]; if (h < -3.5) return '#3f8f92'; if (h < -.2) return b === 7 ? '#6f7a52' : '#b9b77c'; if (h < .4) return b === 7 ? '#7a7a4e' : '#eccd86'; return b === 4 && h > 16 && h < 26 ? '#8a4a44' : COL[b][0]; }
