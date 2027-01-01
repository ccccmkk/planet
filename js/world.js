// 지형과 배치. 높이와 바이옴은 미리 구운 js/terrain.js에서 읽는다. 그림과 충돌이 같은 격자를 써서 발이 안 뜬다.
import { Vector3 as V, Quaternion as Q, Matrix4 } from 'three';
import { R, N, M, pid, cfg, PLANETS, setPlanet, at, AX, clamp, smooth, rng, hash, noise, nz, D, ang, PLACE, NAMES, REGION, MESA, dirOf } from './places.js';
import { TRIALS, GAP, DAIS } from './trials.js'; import * as TW from './town.js';
export { R, N, M, pid, cfg, PLANETS, at, clamp, smooth, rng, noise, D, ang, PLACE, NAMES, REGION, MESA };

// ── 격자 ──
export const POS = [], HGT = [], BIO = [];
async function decode(id, moved) { // 다 풀어 놓고 한 번에 바꾼다
  const { default: DATA } = await import(`./terrain${id === 'home' ? '' : '-' + id}.js`);
  const z = Uint8Array.from(atob(DATA), c => c.charCodeAt(0)), raw = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); setPlanet(id); POS.length = HGT.length = BIO.length = 0; const n = 6 * M * M, dh = new Int16Array(raw, 0, n), bb = new Uint8Array(raw, n * 2, n), d = new V(); let o = 0, q = 0;
  for (let f = 0; f < 6; f++) { const P = new Float32Array(M * M * 3), H = new Float32Array(M * M); for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++, k++) { q += dh[o++]; const h = H[k] = q / 100; dirOf(f, i, j, d); P[k * 3] = d.x * (R + h); P[k * 3 + 1] = d.y * (R + h); P[k * 3 + 2] = d.z * (R + h); } POS.push(P); HGT.push(H); BIO.push(bb.subarray(f * M * M, (f + 1) * M * M)); } moved?.();
}
const cell = { f: 0, i: 0, j: 0, x: 0, y: 0 };
function locate(d) {
  const x = Math.abs(d.x), y = Math.abs(d.y), z = Math.abs(d.z);
  const f = x >= y && x >= z ? (d.x > 0 ? 0 : 1) : y >= z ? (d.y > 0 ? 2 : 3) : (d.z > 0 ? 4 : 5), [a, b] = AX[f], m = Math.max(x, y, z);
  const u = (Math.atan((d.x * a[0] + d.y * a[1] + d.z * a[2]) / m) * 4 / Math.PI + 1) * N / 2, v = (Math.atan((d.x * b[0] + d.y * b[1] + d.z * b[2]) / m) * 4 / Math.PI + 1) * N / 2;
  cell.f = f; cell.i = clamp(u | 0, 0, N - 1); cell.j = clamp(v | 0, 0, N - 1); cell.x = u - cell.i; cell.y = v - cell.j; return cell;
}
const rawHeight = d => heightAt(d);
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
const t1 = new V(), t2 = new V(), q = new V(), cl = new V(), gapT = 1.05;
// 공 모양(p, 반지름 r)에 닿는 지형 접점들
export function touchTerrain(p, r, out) {
  t1.set(p.y, p.z, -p.x).cross(p).normalize(); t2.crossVectors(p, t1).normalize(); const seen = new Set();
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
    const { f, i, j } = locate(q.copy(p).addScaledVector(t1, a * gapT).addScaledVector(t2, b * gapT)), key = (f * N + j) * N + i; if (seen.has(key)) continue; seen.add(key);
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
  if (cfg.sea === 'none') return R - 60; const l = p.length(), s = smooth(.3, 3.2, -heightAt(p)) * cfg.wave; if (!s) return R; let h = 0; for (const [x, y, z, w, a] of WAVES) h += a * Math.sin((p.x * x + p.y * y + p.z * z) * R / l * 1.35 + w * clock.t); return R + h * s;
}
export const sunAt = (t, o) => { const a = t * (Math.PI * 2 / 600) + .55; return o.set(Math.cos(a) * .85, .3 + .7 * Math.sin(a), Math.cos(a) * .35 + .3).normalize(); };
export const rainAt = t => (cfg.rain || 0) * smooth(.62, .8, Math.sin(t * Math.PI * 2 / 420 + 3.4)); // 7분에 한 번쯤 비가 온다
const SURF = ['grass', 'grass', 'sand', 'snow', 'rock', 'sand', 'grass', 'grass', 'rock', 'sand', 'sand', 'grass', 'rock', 'rock', 'grass', 'grass'];
// 중력: 별마다 다르고 하늘 높이 오를수록 옅어진다. 우주에서도 조금은 남겨 다시 내려올 수 있다
export const spaceAt = p => { const al = (p.length ? p.length() : p) - R; return cfg.air ? smooth(R * .45, R * 1.25, al) : 1; };
export const grav = p => { const al = p.length() - R; return cfg.g * (1 - .93 * smooth(R * .4, R * 1.1, al)); };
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
export const TREES = [], STARS = [], VENTS = [], PROPS = [], ISLES = [], DECO = [], MILLS = [], VIEWS = [], SITES = [], DOORS = [];
function* populate() {
  const VL = PLACE.village, heightAt = d => VL && ang(d, VL) < 33.4 ? -9 : rawHeight(d); TW.reset(); // 마을 섬은 나중에 솟았다. 여기서는 바다로 쳐야 나무와 물건 번호가 예전 저장과 맞는다
  for (const l of [TREES, STARS, VENTS, PROPS, ISLES, DECO, MILLS, VIEWS, SITES, DOORS, boxes]) l.length = 0; grid.clear(); TREES.big = null;
  const r = rng(pid === 'home' ? 20261230 : hash(R, N, 3) * 1e9 | 0), rd = () => D(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1), n = new V(), pick = l => l[r() * l.length | 0], star = (d, up = 1.2) => STARS.push(ground(d, up)), view = (name, d, h) => VIEWS.push({ id: name, dir: d.clone(), p: d.clone().multiplyScalar(R + h) });
  if (pid === 'home') {
  // 등대탑: 층마다 턱이 있어 쉬어 가며 오른다. 어디서든 보이게 높다
  const S = ['#e9d9b4', '#d8bf92', '#c9654a'], tw = [[0, -1.5, 0, 5.4, 2.6, 5.4, S[1]]]; let y = 1.1;
  for (let i = 0; i < 9; i++) { const w = 4.1 - i * .27; tw.push([0, y + 2.1, 0, w, 2.1, w, i % 2 ? S[2] : S[0], i * .12], [0, y + 4.4, 0, w + .55, .22, w + .55, S[1], i * .12]); y += 4.6; }
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tw.push([a * 1.45, y + 1.1, b * 1.45, .2, 1.1, .2, S[0]]);
  tw.push([0, y + 2.4, 0, 2.1, .22, 2.1, S[2]], [0, y + 3.2, 0, 1, .6, 1, S[2]]); build(PLACE.tower, .4, heightAt(PLACE.tower), tw); STARS.push(PLACE.tower.clone().multiplyScalar(R + heightAt(PLACE.tower) + y + 1.1)); view('tower', PLACE.tower, heightAt(PLACE.tower) + y);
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
  for (let i = 0; i < 9; i++) { const a = i * .95, rr = i === 8 ? 0 : 15; isle(near(PLACE.sky, Math.cos(a) * rr, Math.sin(a) * rr), 12 + i * 6, i === 8 ? 8 : 2.4 + (i % 2) * .7, i === 8 || i === 4); } view('sky', near(PLACE.sky, 5, 3), 12 + 48 + .5); yield;
  // 마을: 광장, 우물, 집 열두 채, 풍차
  const door = (k, d, yaw, z, i) => { const q = frame(d, yaw); DOORS.push({ k, i, q, p: new V(0, .5, z).applyQuaternion(q).add(d.clone().multiplyScalar(R + heightAt(d))) }); };
  const WL = ['#f3e3c0', '#f0cfa0', '#e8d9c8', '#f6ead0'], RF = ['#c9553f', '#4f7f94', '#d98a3a', '#7a9a4a', '#b0506a'], TN = PLACE.town, th = heightAt(TN);
  build(TN, 0, th, [[0, -.6, 0, 1.6, 1.2, 1.6, '#b9b4ae', 0, 0, 1], [0, 1.4, 0, .2, 1, .2, '#8a5344', 0, 0, 1], [0, 2.6, 0, 1.5, .16, 1.5, RF[0], .78]]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .2, rr = i % 2 ? 17 : 11.5, d = near(TN, Math.cos(a) * rr, Math.sin(a) * rr), hx = 1.9 + r() * .8, hz = 1.8 + r() * .7, hy = i % 3 ? 1.7 : 3, rf = RF[i % 5], sl = hz * .62 + .35; build(d, -a - 1.57, heightAt(d), [[0, hy - .5, 0, hx, hy + .4, hz, pick(WL)], [0, hy * 2 + .3, -sl * .92, hx + .35, .16, sl * 1.2, rf, 0, -.62], [0, hy * 2 + .3, sl * .92, hx + .35, .16, sl * 1.2, rf, 0, .62], [0, .75, hz + .06, .5, .95, .1, '#7a4a40', 0, 0, 1], [hx * .5, hy * 2 + 1.3, 0, .3, .9, .3, '#8a5a50', 0, 0, 1]]); door('old', d, -a - 1.57, hz + .7, i); }
  for (const [x, z] of [[27, 6], [-24, 16]]) { const d = near(TN, x, z); build(d, .5, heightAt(d), [[0, 3.4, 0, 2.3, 4.2, 2.3, '#f3e3c0', 0], [0, 7.9, 0, 2.7, .3, 2.7, '#8a5344', 0], [0, 8.9, 0, 1.8, .9, 1.8, RF[0], .3, 0, 1]]); MILLS.push({ d, h: heightAt(d) + 6.6, yaw: .5, z: 2.9 }); door('mill', d, .5, 3, x); build(d, .5, heightAt(d), [[0, .75, 2.33, .6, 1.05, .1, '#7a4a40', 0, 0, 1]]); } star(TN, 3.6);
  // 사막 피라미드 셋과 기둥 길
  const SD = ['#e8c07a', '#d8a860']; for (const [x, z, t] of [[0, 0, 11], [31, 12, 6], [-24, 22, 5]]) { const d = near(PLACE.desert, x, z), l = []; for (let i = 0; i < t; i++) l.push([0, i * 1.7 - .6, 0, (t - i) * 1.55 + .5, .95, (t - i) * 1.55 + .5, SD[i % 2], 0, 0, 1]); l.push([0, t * 1.7 + .3, 0, .7, .7, .7, '#ffd84a', .78, 0, 1]); if (t === 11) view('desert', near(d, 1.5, 0), heightAt(d) + 11 * 1.7 - .6 - .75); build(d, .35, heightAt(d), l); STARS.push(d.clone().multiplyScalar(R + heightAt(d) + t * 1.7 + 2)); }
  for (let i = 0; i < 12; i++) { const d = near(PLACE.desert, (i % 2 ? 5 : -5) + 4, -22 - (i >> 1) * 6), h = 2.4 + r() * 1.6; build(d, 0, heightAt(d), [[0, h - .8, 0, .7, h, .7, SD[i % 2]], [0, h * 2 - .6, 0, 1, .3, 1, SD[1]]]); }
  // 큰 나무: 줄기를 감고 오르는 발판과 꼭대기 전망대
  { const G = PLACE.giant, l = [[0, 9, 0, 3, 11, 3, '#8a5344', .3, 0, 1], [0, 23, 0, 2.3, 6, 2.3, '#7a4a40', .8, 0, 1], [0, 29.4, 0, 6.5, .35, 6.5, '#d79a55', .3, 0, 1]]; for (let i = 0; i < 13; i++) { const a = i * .85; l.push([Math.cos(a) * 4.6, 1.6 + i * 2.1, Math.sin(a) * 4.6, 1.5, .2, 1.1, '#cf9852', -a, 0, 1]); } for (let i = 0; i < 5; i++) l.push([Math.cos(i * 1.257) * 4.4, -.2, Math.sin(i * 1.257) * 4.4, 2.6, .9, .9, '#7a4a40', -i * 1.257, 0, 1]); build(G, 0, heightAt(G), l); STARS.push(G.clone().multiplyScalar(R + heightAt(G) + 31)); view('giant', near(G, 3.4, 2), heightAt(G) + 29.75); }
  // 난파선
  { const d = PLACE.wreck, b = '#8a5344', c = '#a8653f'; build(d, .8, Math.max(heightAt(d), -1.2), [[0, .6, 0, 3, 1.9, 7.5, b, 0, .13, 1], [0, 2.6, -5.6, 3.1, 1.5, 2.3, c, 0, .13], [0, 1.2, 8.3, 1.6, 1.5, 1.7, c, .78, .13, 1], [0, 7.5, .5, .32, 6, .32, '#6b4636', 0, .2, 1], [0, 9.4, .9, 3.8, .2, .2, '#6b4636', 0, .2, 1], [.5, 7.6, .7, 2.8, 1.7, .1, '#efe6cf', .1, .2, 1]]); STARS.push(d.clone().multiplyScalar(R + Math.max(heightAt(d), -1.2) + 15.2)); }
  // 출렁다리: 협곡의 높은 두 언덕을 잇는다
  const bridge = (A, B) => { const ha = heightAt(A), hb = heightAt(B), c = Math.round(ang(A, B) / 2.3), u = new V(), f = new V(); for (let i = 0; i <= c; i++) { const t = i / c; u.copy(A).lerp(B, t).normalize(); f.subVectors(B, A).addScaledVector(u, -f.dot(u)).normalize(); const x = new V().crossVectors(u, f).normalize(), q = new Q().setFromRotationMatrix(m4.makeBasis(x, u, f)), h = ha + (hb - ha) * t + .25 - Math.sin(t * Math.PI) * 1.3; addBox(mkBox(u.clone().multiplyScalar(R + h), q, new V(1.25, .16, 1.05), { col: i % 2 ? '#cf9852' : '#b97a46', kind: 'block', nowin: 1 })); if (i % 3 === 0) for (const s of [-1.2, 1.2]) addBox(mkBox(u.clone().multiplyScalar(R + h + .8).addScaledVector(x, s), q, new V(.08, .75, .08), { col: '#7a4a40', kind: 'block', nowin: 1 })); } };
  const rim = (c, a, d) => near(c, Math.cos(a) * d, Math.sin(a) * d); { let best = null; for (let a = 0; a < 6.3; a += .15) for (const s of [14, 18, 22]) { const A = rim(PLACE.canyon, a, s), B = rim(PLACE.canyon, a + Math.PI, s), m = Math.min(heightAt(A), heightAt(B)); if (m > 9 && heightAt(PLACE.canyon) < 2 && (!best || m > best[0])) best = [m, A, B]; } if (best) { bridge(best[1], best[2]); star(best[1]); } }
  // 언덕 꼭대기와 지역마다 별
  for (const [d] of MESA.slice(16)) if (STARS.length < 36 && heightAt(d) > 7) star(d); for (const k of ['blossom', 'swamp', 'crystal', 'beach', 'forest', 'canyon']) star(near(PLACE[k], (r() - .5) * 26, (r() - .5) * 26), 1.3);
  view('snow', near(PLACE.snow, 2, 2), heightAt(near(PLACE.snow, 2, 2))); { let b = PLACE.volcano, h = 0; for (let a = 0; a < 6.3; a += .3) { const d = near(PLACE.volcano, Math.cos(a) * 11, Math.sin(a) * 11); if (heightAt(d) > h) { h = heightAt(d); b = d; } } view('volcano', b, h); } yield;
  // 바람 구멍
  for (const [d, x, z] of [[PLACE.spawn, 11, 5], [PLACE.volcano, 0, 0], [PLACE.canyon, -20, 6], [PLACE.beach, 6, 2], [PLACE.snow, 25, 4], [D(.1, -.2, -1), 7, 3], [D(-.6, -.75, .3), 8, 2], [PLACE.sky, 0, 0], [PLACE.town, -4, 24], [PLACE.desert, 18, -10], [PLACE.blossom, 14, -8], [PLACE.giant, 11, 6], [PLACE.wreck, 12, 8], [PLACE.tower, 12, 10], [D(.18, .95, -.62), 7, 2], [D(-.4, .75, .75), 7, 2], [D(.9, .35, .2), 7, 2], [PLACE.swamp, 10, 10], [PLACE.crystal, 30, 4]]) VENTS.push({ dir: near(d, x, z), h: 46, r: 2.8 });
  } else yield* alien({ r, rd, pick, star, view, n });
  for (let t = 0; t < 400 && VENTS.length < cfg.vents; t++) { const d = rd(); if (heightAt(d) > 1 && VENTS.every(v => ang(v.dir, d) > R * .35)) VENTS.push({ dir: d, h: 42, r: 2.8 }); }
  const blocked = (d, pad) => { const p = ground(d, 1); for (const b of boxesAt(p)) if (b.kind === 'block' && b.c.distanceTo(p) < b.rad + pad) return true; return false; }, free = (d, pad = 1.4) => !blocked(d, pad) && ang(d, PLACE.spawn) > 7 && !VENTS.some(v => v.dir.dot(d) > .9995);
  // 나무와 장식. 지역마다 다른 숲. 간격은 칸으로 나눠 확인한다
  const cells = new Map(), ck = p => (Math.floor(p.x / 3) + 99) * 40000 + (Math.floor(p.y / 3) + 99) * 200 + Math.floor(p.z / 3) + 99, crowd = (p, gap) => { for (let x = -3; x < 4; x += 3) for (let y = -3; y < 4; y += 3) for (let z = -3; z < 4; z += 3) for (const o of cells.get(ck(lp.set(p.x + x, p.y + y, p.z + z))) || NONE) if (o.distanceTo(p) < gap) return true; return false; };
  const DEN = [.2, -.35, 2, .1, 2, 2, -.1, -.1, 2, 2, 2, -.3, 2, 2, -.25, .12], T1 = [[2, 2, 2, 1, 4, 2], [0, 0, 0, 1, 0, 1], [], [3], [], [], [4, 4, 4, 4, 2], [5, 5, 5, 2], [], [], [], [6], [], [], [7, 7, 8], [8, 8, 7]]; yield;
  for (let t = 0; t < 30000 && TREES.length < cfg.trees; t++) { if (t % 4000 === 3999) yield;
    const d = rd(), b = biomeAt(d), h = heightAt(d); if (h < (b === 7 ? .3 : 1) || h > 34 || DEN[b] > 1) continue; if (nz(d, 15, 3) * .7 + nz(d, 6, 8) * .3 < DEN[b]) continue; normalAt(d, n); if (n.dot(d) < .87 || !free(d, .8)) continue; const p = d.clone().multiplyScalar(R); if (crowd(p, 2.7)) continue; const kk = ck(p); cells.has(kk) ? cells.get(kk).push(p) : cells.set(kk, [p]);
    const s = .85 + r() * .55 + (r() < .06 ? .7 : 0), q = frame(d, r() * 6.28), T = { id: TREES.length, dir: d, q, s, c: pick(T1[b]), h, v: r() }; T.box = addBox(mkBox(d.clone().multiplyScalar(R + h + 1.5 * s), q, new V(.3 * s, 1.8 * s, .3 * s), { kind: 'tree', tree: T })); TREES.push(T);
  }
  for (let t = 0; t < 26000 && DECO.length < cfg.deco; t++) { if (t % 6000 === 5999) yield; // 선인장, 수정, 바위기둥, 버섯, 얼음, 산호, 통통 버섯
    const d = rd(), b = biomeAt(d), h = heightAt(d), kind = b === 5 ? 'cactus' : b === 8 ? 'crystal' : b === 2 ? 'pillar' : b === 3 && r() < .4 ? 'ice' : b === 4 ? 'spike' : (b === 1 || b === 7) && r() < .16 ? 'mush' : b === 12 && r() < .5 ? 'spike' : b === 13 ? 'ruby' : b === 9 || b === 10 ? 'stone' : b === 14 || b === 15 ? r() < .4 ? 'cap' : 'glowm' : b === 11 && h < -1 ? r() < .55 ? 'coral' : 'weed' : null; if (!kind || (h < .5 && kind !== 'coral' && kind !== 'weed')) continue; normalAt(d, n); if (n.dot(d) < .85 || !free(d, .8)) continue; const p = d.clone().multiplyScalar(R); if (crowd(p, kind === 'pillar' ? 6 : kind === 'cap' ? 7 : 4)) continue; const kk = ck(p); cells.has(kk) ? cells.get(kk).push(p) : cells.set(kk, [p]);
    const s = (.7 + r() * .8) * (r() < .1 ? 1.8 : 1), q = frame(d, r() * 6.28), bx = { cactus: [.35, 1.5, .35], crystal: [.55, 1.5, .55], pillar: [1, 3.2, 1], ice: [.5, 1.4, .5], spike: [.7, 1.5, .7], mush: [.3, .8, .3], ruby: [.55, 1.5, .55], stone: [.8, .6, .8], glowm: [.2, .7, .2], cap: [.35, 1.1, .35], coral: 0, weed: 0 }[kind]; if (bx) addBox(mkBox(d.clone().multiplyScalar(R + h + bx[1] * s * .85), q, new V(...bx).multiplyScalar(s), { kind: 'deco' })); if (kind === 'cap') addBox(mkBox(d.clone().multiplyScalar(R + h + 2.5 * s), q, new V(1.5, .42, 1.5).multiplyScalar(s), { kind: 'deco', bounce: 1 })); DECO.push({ k: kind, dir: d, h, q, s, v: r() });
  }
  // 들 수 있는 물건
  const put = (t, d, up = .7) => PROPS.push({ t, p: ground(d, up), q: frame(d, r() * 6.28) });
  yield; put('crate', near(PLACE.spawn, 3, -3)); put('crate', near(PLACE.spawn, 4.6, -3.4)); put('crate', near(PLACE.spawn, 3.8, -3.2), 2); put('log', near(PLACE.spawn, -2, 5)); put('log', near(PLACE.spawn, -.4, 6.5)); put('plank', near(PLACE.spawn, 5, 3), .3); put('balloon', near(PLACE.spawn, 6.5, 1), .8); put('rocket', near(PLACE.spawn, 2, 6), .5); put('seat', near(PLACE.spawn, 7, 4), .6);
  const herds = pid !== 'home' ? [near(PLACE.spawn, 9, -9)] : [near(PLACE.spawn, 9, -9), near(PLACE.town, 5, 25), near(PLACE.forest, 14, 12), near(PLACE.blossom, 4, 9), near(PLACE.blossom, -16, -9), near(PLACE.snow, 34, -12), near(PLACE.giant, 9, -9), near(PLACE.tower, 9, -9), D(-.3, .8, .55), D(.75, .5, .3)]; for (let t = 0; t < 200 && herds.length < cfg.herds; t++) { const d = rd(); if (heightAt(d) > 1.5 && [0, 1, 6, 9, 11, 12, 14, 15].includes(biomeAt(d)) && herds.every(x => ang(x, d) > R * .3)) herds.push(d); }
  for (const c of herds) for (let i = 0; i < 4; i++) { const d = near(c, (r() - .5) * 6, (r() - .5) * 6); if (heightAt(d) > .4) put('mong', d, .5); }
  for (let t = 0; t < 4000 && PROPS.length < cfg.props; t++) { const d = rd(), h = heightAt(d); normalAt(d, n); if (h < .6 || n.dot(d) < .93 || !free(d) || crowd(d.clone().multiplyScalar(R), 2)) continue; put(pick(['rock', 'rock', 'rock', 'log', 'crate', 'plank', 'rock']), d); }
  if (VL) { TW.village(); for (const k of TW.CITIES) { TW.city(k); yield; } }
  // 퍼즐 돌판: 나무와 장식이 자란 뒤에 그 자리를 비우고 깐다. 나무 번호는 그대로라 예전 저장과 맞는다
  for (const t of TRIALS) if (t.pl === pid) {
    const d = near(PLACE[t.at[0]], t.at[1], t.at[2]), q = frame(d), c = new V(); let h = -9; for (let x = -7; x < 8; x += 1.4) for (let z = -7; z < 8; z += 1.4) h = Math.max(h, heightAt(near(d, x, z))); h = Math.max(h, .2) + .35; const g = t.kind === 'ring' ? 2.6 : DAIS, o = d.clone().multiplyScalar(R + h), W = pid === 'home' ? ['#d9ccb0', '#b9a98a'] : cfg.sea === 'none' ? ['#d5d8e6', '#8f94b0'] : cfg.sea === 'lava' ? ['#54424f', '#8a4a40'] : cfg.sea === 'goo' ? ['#cdb6ea', '#7a5fae'] : ['#f0e4c8', '#7fb8b4'];
    const clear = g + 2.5; for (const T of TREES) if (ang(T.dir, d) < clear && !T.gone) { T.gone = T.off = true; removeBox(T.box); } for (let i = DECO.length; i--;) if (ang(DECO[i].dir, d) < clear) DECO.splice(i, 1); for (const b of [...boxesNear(o, clear)]) if (b.kind === 'deco') removeBox(b); for (const p of PROPS) if (p.p.distanceTo(o) < clear + 1) { const x = c.copy(p.p).sub(o).applyQuaternion(q.clone().invert()), l = Math.hypot(x.x, x.z) || 1, w = near(d, x.x / l * (g + 3), x.z / l * (g + 3)); p.p.copy(ground(w, .7)); }
    build(d, 0, h, [[0, -2.2, 0, g, 2.2, g, W[0], 0, 0, 1], [0, -2.6, 0, g + .8, 2.3, g + .8, W[1], 0, 0, 1], ...(g > 4 ? [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [x * (g - .5), .7, z * (g - .5), .4, .8, .4, W[1], 0, 0, 1]) : [])]);
    if (t.kind === 'beam') for (const [x, z] of t.wall) build(d, 0, h, [[x * GAP, .8, z * GAP, .6, .9, .6, W[1], 0, 0, 1]]); SITES.push({ ...t, d, q, iq: q.clone().invert(), o });
  }
  // 보이는데 안 막히던 것: 산호
  for (const o of DECO) if (o.k === 'coral') addBox(mkBox(o.dir.clone().multiplyScalar(R + o.h + .75 * o.s), o.q, new V(.55, .8, .55).multiplyScalar(o.s), { kind: 'deco' }));
}
// 도시 자리: 나무와 물건을 다 놓은 뒤에 땅을 고르고 그 자리를 비운다. 번호는 그대로라 예전 저장과 맞는다
export function level(dir, rad, inn, f, bio) { // f(방향, 예전 높이): 새 높이. inn(방향): 건물이 선 자리인지
  const cs = Math.cos(rad / R), d = new V(), old = p => heightAt(d.copy(p).normalize()), st = STARS.filter(s => ang(d.copy(s).normalize(), dir) < rad && s.length() - R - old(s) < 3), tr = TREES.filter(T => T.dir.dot(dir) > cs), pr = PROPS.filter(p => d.copy(p.p).normalize().dot(dir) > cs);
  for (let k = 0; k < 6; k++) { const P = POS[k], H = HGT[k], B = BIO[k]; for (let i = 0, j = 0; i < H.length; i++, j += 3) { const l = R + H[i]; if ((P[j] * dir.x + P[j + 1] * dir.y + P[j + 2] * dir.z) / l < cs) continue; d.set(P[j] / l, P[j + 1] / l, P[j + 2] / l); const h = f(d, H[i]); H[i] = h; P[j] = d.x * (R + h); P[j + 1] = d.y * (R + h); P[j + 2] = d.z * (R + h); if (bio && ang(d, dir) < rad - 7) B[i] = bio; } }
  for (const s of st) s.copy(ground(s.clone(), 1.2)); for (const T of tr) if (!T.gone && (inn(T.dir) || Math.abs(heightAt(T.dir) - T.h) > .12)) { T.gone = T.off = true; removeBox(T.box); } for (let i = DECO.length; i--;) { const o = DECO[i]; if (o.dir.dot(dir) > cs && (inn(o.dir) || Math.abs(heightAt(o.dir) - o.h) > .12)) DECO.splice(i, 1); } for (const b of boxes.filter(b => b.kind === 'deco' && d.copy(b.c).normalize().dot(dir) > cs)) { d.copy(b.c).normalize(); if (!DECO.some(o => o.dir.dot(d) > .999999)) removeBox(b); }
  for (const p of pr) { d.copy(p.p).normalize(); let w = d.clone(); if (inn(d)) { const x = new V().subVectors(d, dir), l = x.length() || 1; for (let q = 34; q < 46 && inn(w); q++) w = dir.clone().addScaledVector(x, q / R / l).normalize(); } p.p.copy(ground(w, .8)); }
}
const boxesNear = (o, r) => boxes.filter(b => b.c.distanceTo(o) < r + b.rad);
// ── 다른 행성의 명소 ──
function* alien({ r, rd, pick, star, view, n }) {
  const on = (d, yaw, l, h = heightAt(d)) => build(d, yaw, h, l), P = PLACE, top = (d, h) => STARS.push(d.clone().multiplyScalar(R + heightAt(d) + h));
  if (pid === 'moon') {
    const w = '#e8eaf2', g = '#9aa0bc', o = '#ef7d3b', k = '#3a4668', dome = (d, s, c) => on(d, .4, [[0, s * .35, 0, s, s * .55, s, w, 0], [0, s * .95, 0, s * .72, s * .3, s * .72, w, .4, 0, 1], [0, s * 1.3, 0, s * .4, s * .16, s * .4, c, .2, 0, 1], [0, s * .3, s + .3, s * .3, s * .42, .5, k, 0, 0, 1]]);
    dome(P.base, 3.2, o); dome(near(P.base, 8, 3), 2.2, '#3aa6a0'); dome(near(P.base, -3, 8), 2, o); for (let i = 0; i < 5; i++) on(near(P.base, 4 + i * .9, 1.2 + i * .4), .4, [[0, .6, 0, .6, .6, .5, g, 0, 0, 1]]);
    { const d = near(P.base, -8, -5), l = [[0, .4, 0, 1.6, .7, 1.6, g, 0, 0, 1]]; for (let i = 0; i < 6; i++) l.push([0, 1.8 + i * 2.6, 0, 1 - i * .12, 1.3, 1 - i * .12, i % 2 ? o : w, i * .2, 0, 1], [0, 2.9 + i * 2.6, 0, 1.5 - i * .12, .14, 1.5 - i * .12, g, i * .2, 0, 1]); l.push([0, 17.2, 0, 1.9, .2, 1.9, k, 0, 0, 1]); on(d, 0, l); view('base', d, heightAt(d) + 17.4); }
    for (let i = 0; i < 6; i++) { const d = near(P.base, 6 + (i % 3) * 4, -9 - (i / 3 | 0) * 4); on(d, .2, [[0, 1, 0, .12, 1, .12, g, 0, 0, 1], [0, 2, 0, 1.6, .08, 1, '#3f5fb4', 0, -.5, 1]]); }
    on(P.flag, 0, [[0, 2.2, 0, .08, 2.6, .08, g, 0, 0, 1], [.95, 4.1, 0, .9, .6, .05, '#e5484d', 0, 0, 1]]); view('flag', near(P.flag, 1.5, 1.5), heightAt(near(P.flag, 1.5, 1.5))); top(P.flag, 6.2); star(P.icepit); star(near(P.rille, 0, 3)); star(near(P.crater, 9, 14)); top(P.base, 6.4); yield;
  } else if (pid === 'ocean') {
    const w = '#f6ead0', b = '#4f8fb0', o = '#8a5344';
    { const d = P.light, l = []; let y = 0; for (let i = 0; i < 6; i++) { const s = 2.7 - i * .24; l.push([0, y + 1.8, 0, s, 1.9, s, i % 2 ? w : b, i * .15, 0, 1], [0, y + 3.7, 0, s + .55, .18, s + .55, o, i * .15, 0, 1]); y += 3.8; } l.push([0, y + 2.2, 0, 1.2, .2, 1.2, '#c9553f', 0, 0, 1]); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) l.push([x, y + 1, z, .12, 1.1, .12, o, 0, 0, 1]); on(d, .3, l); view('light', d, heightAt(d) + y - .1); top(d, y + 3.4); }
    { const d = P.whale, l = []; for (let i = 0; i < 9; i++) { const z = (i - 4) * 1.9, s = 2.6 * Math.sqrt(1 - ((i - 4) / 5.4) ** 2); for (const e of [-1, 1]) l.push([e * s, s * .55, z, .22, s * .75, .26, '#efe9dc', 0, 0, 1], [e * s * .55, s * 1.32, z, s * .5, .2, .26, '#efe9dc', 0, 0, 1]); } l.push([0, 3.5, 0, .4, .34, 9, '#dcd4c2', 0, 0, 1], [0, 1, 10.4, 1.7, 1.1, 2, '#efe9dc', 0, 0, 1]); on(d, .7, l); star(d, 1.2); view('whale', near(d, 0, 0), heightAt(d) + 3.9); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? 5 + i * 1.5 : 0, d = near(P.stilts, Math.cos(a) * q, Math.sin(a) * q), h = 2.2 + (i % 3) * .5, l = [[0, h, 0, 2, .16, 2, '#cf9852', 0, 0, 1]]; for (const [x, z] of [[1.6, 1.6], [1.6, -1.6], [-1.6, 1.6], [-1.6, -1.6]]) l.push([x, h - 4.5, z, .14, 4.5, .14, o, 0, 0, 1]); if (i % 2 === 0) l.push([0, h + 1.1, 0, 1.2, .95, 1.1, w, 0], [0, h + 2.25, 0, 1.5, .18, 1.4, i % 4 ? b : '#c9553f', 0, 0, 1]); build(d, a, 0, l); if (i === 3) STARS.push(d.clone().multiplyScalar(R + h + 1.4)); }
    star(P.cliff, 1.3); star(near(P.atoll, 0, 0), 1.6); for (let t = 0; t < 4000 && STARS.length < 10; t++) { const d = rd(); if (heightAt(d) < -7 && STARS.every(s => s.angleTo(d) > .5)) star(d, 1.4); } yield; // 바닷속 별
  } else if (pid === 'ember') {
    const k = '#3a2e3e', g = '#5c4a58', o = '#ff8a3a';
    { const l = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, h = [5, 3.4, 5, 5, 2, 5, 4, 5][i]; l.push([Math.cos(a) * 8, h - .8, Math.sin(a) * 8, .8, h, .8, i % 2 ? k : g, -a, 0, 1]); } l.push([0, .5, 0, 2.4, 1, 1.4, g, .3, 0, 1], [0, 1.9, 0, 3.2, .5, 1.2, k, .3, 0, 1], [2.4, 6, 3.4, .5, .5, 6, g, .8, -.1, 1]); on(P.forge, 0, l); top(P.forge, 4); }
    { const d = P.black, l = []; let y = -1; for (let i = 0; i < 8; i++) { const s = 3 - i * .26; l.push([0, y + 1.7, 0, s, 1.7, s, i % 2 ? k : '#2e2434', i * .22, 0, 1], [0, y + 3.4, 0, s + .5, .16, s + .5, i % 3 ? g : o, i * .22, 0, 1]); y += 3.4; } on(d, 0, l); view('black', d, heightAt(d) + y + .2); top(near(d, 0, 0), y + 1.6); }
    for (let i = 0; i < 26; i++) { const d = near(P.spires, (r() - .5) * 44, (r() - .5) * 44), h = 2 + r() * 7; if (heightAt(d) > .4) on(d, r() * 6, [[0, h - 1, 0, .8 + h * .08, h, .8 + h * .08, i % 3 ? k : '#7e3c44', 0, (r() - .5) * .3, 1], [.2, h * 2 - .6, 0, .45, h * .3, .45, k, .5, .2, 1]]); }
    for (let i = 0; i < 12; i++) { const d = near(P.delta, 0, i * 1.9 - 11); build(d, 0, Math.max(1.6, heightAt(d) + .2), [[(i % 2 - .5) * .4, 0, 0, 1.3, .3, .8, i % 2 ? k : g, 0, 0, 1]]); }
    { let b = P.crown, h = 0; for (let a = 0; a < 6.3; a += .3) { const d = near(P.crown, Math.cos(a) * 10, Math.sin(a) * 10); if (heightAt(d) > h) { h = heightAt(d); b = d; } } view('crown', b, h); star(near(b, 1, 1)); } star(near(P.spires, 3, 4)); star(P.delta, 3); VENTS.push({ dir: near(P.forge, -12, -8), h: 34, r: 2.8 }, { dir: near(P.black, 9, 6), h: 34, r: 2.8 }, { dir: near(P.spawn, 12, 6), h: 34, r: 2.8 }); yield;
  } else {
    const stem = ['#efe2d2', '#d8c6da'], cap = (d, x, z, h, s, c) => { on(d, 0, [[x, h / 2 - .6, z, s * .16 + .16, h / 2 + .5, s * .16 + .16, stem[0], .3, 0, 1]]); const q = frame(d), o = d.clone().multiplyScalar(R + heightAt(d)); addBox(mkBox(new V(x, h, z).applyQuaternion(q).add(o), q.clone().multiply(new Q().setFromAxisAngle(new V(0, 1, 0), .3)), new V(s, .4, s), { col: c, kind: 'block', nowin: 1, bounce: 1 })); addBox(mkBox(new V(x, h + .6, z).applyQuaternion(q).add(o), q.clone().multiply(new Q().setFromAxisAngle(new V(0, 1, 0), 1.1)), new V(s * .66, .3, s * .66), { col: c, kind: 'block', nowin: 1, bounce: 1 })); };
    const C = ['#e0637f', '#7f6fe0', '#3fb0a4', '#f0a24a']; // 버섯 왕: 통통 튀며 오른다
    for (let i = 0; i < 8; i++) cap(P.king, Math.cos(i * 1.05) * 7.5, Math.sin(i * 1.05) * 7.5, 2 + i * 2.7, 1.7, C[i % 4]); on(P.king, 0, [[0, 11, 0, 2.2, 12.5, 2.2, stem[0], .3, 0, 1], [0, 24, 0, 8, .6, 8, '#c94a78', .3, 0, 1], [0, 25, 0, 5.6, .6, 5.6, '#d9608c', .9, 0, 1], [0, 26, 0, 3, .6, 3, '#f08fb0', .4, 0, 1]]); view('king', P.king, heightAt(P.king) + 26.6); top(P.king, 28.2);
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; cap(near(P.ring, Math.cos(a) * 12.5, Math.sin(a) * 12.5), 0, 0, 1.6 + (i % 2), 1, C[i % 4]); } for (let i = 0; i < 9; i++) cap(near(P.steps, (i % 2 ? 2.4 : -2.4), i * 3.2 - 12), 0, 0, 1.6 + i * 2.1, 1.6, C[i % 4]); { const d = near(P.steps, 0, 18); on(d, 0, [[0, 10, 0, 1.6, 11, 1.6, stem[1], 0, 0, 1], [0, 21, 0, 4, .5, 4, '#7f6fe0', 0, 0, 1]]); view('steps', d, heightAt(d) + 21.5); top(d, 23); }
    star(P.pond, 2.6); star(P.moss); star(near(P.ring, 0, 9), 1.2); yield;
  }
  for (let t = 0; t < 5000 && STARS.length < cfg.stars; t++) { const d = rd(); normalAt(d, n); if (heightAt(d) > 1.2 && n.dot(d) > .8 && STARS.every(s => s.angleTo(d) > .45)) star(d); }
}

// 풀과 꽃: 온 행성에 심지 않고, 그 칸에 가까이 갔을 때 정해진 규칙으로 피운다
const TB = [1, .8, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, .9], tn = new V();
export function tuftsIn(id, out) { const f = Math.floor(id / N / N), j = Math.floor(id / N) % N, i = id % N, u = hash(id, 3, 1), v = hash(id, 5, 2), k = j * M + i, P = POS[f], b = BIO[f][k]; if (!TB[b]) return; for (let t = 0; t < 2; t++) { const x = t ? 1 - u : u, y = t ? 1 - v : v, w = hash(id, 7 + t, 9); if (w > .62 * TB[b]) continue; const d = new V(); for (const [q, a] of [[k, (1 - x) * (1 - y)], [k + 1, x * (1 - y)], [k + M, (1 - x) * y], [k + M + 1, x * y]]) d.addScaledVector(tn.fromArray(P, q * 3), a); const h = heightAt(d); if (h < .8 || h > 30) continue; d.normalize(); if (nz(d, 9, 11) < -.25) continue; normalAt(d, tn); if (tn.dot(d) < .9) continue; tn.copy(d).multiplyScalar(R + h + .3); if (boxesAt(tn).some(q => q.kind === 'block' && q.c.distanceTo(tn) < q.rad * .8)) continue; out.push({ dir: d, h, yaw: w * 40, s: .7 + hash(id, t, 4) * .7, k: hash(id, t, 6) < (b === 6 ? .2 : .06) ? 1 + (hash(id, t, 8) * 3 | 0) : 0, rnd: hash(id, t, 12), b }); } }
export { COL, colorOf } from './colors.js';
// ── 행성 바꾸기: 여러 화면에 나눠 짓는다. 짓는 동안 busy ──
export const busy = { on: false };
export async function loadWorld(id, slice = 0, moved = null) { // slice: 한 번에 쓸 시간(ms), moved: 땅이 바뀌는 바로 그 순간에 부른다
  busy.on = true; try { await decode(id, moved); const g = populate(); let t = performance.now(); while (!g.next().done) if (slice && performance.now() - t > slice) { await new Promise(r => setTimeout(r)); t = performance.now(); } } finally { busy.on = false; }
}
let first = 'home'; try { const s = JSON.parse(localStorage.getItem('planet_at')); if (s && PLANETS[s.id] && !/^#r-/.test(location.hash)) first = s.id; } catch {}
await loadWorld(first);
// 풀밭: 칸 하나에 난 풀 포기들. [자리 xyz, 돌린 각, 크기, 지역, 물든 정도]를 이어 붙인다
export function bladesIn(id, K = 9) { const f = Math.floor(id / N / N), j = Math.floor(id / N) % N, i = id % N, k = j * M + i, P = POS[f], b = BIO[f][k], o = []; if (!TB[b] || i >= N || j >= N) return o; const d = new V(), c = tn.fromArray(P, k * 3).clone(), h0 = HGT[f][k]; if (h0 < .7 || h0 > 32) return o; const near0 = boxesAt(c).filter(q => q.kind === 'block' && q.c.distanceTo(c) < q.rad + 2.4); const dens = Math.min(1, TB[b] * 1.15);
  for (let t = 0; t < K; t++) { const x = (t % 3 + hash(id, t, 21)) / 3, y = ((t / 3 | 0) % 3 + hash(id, t, 22)) / 3, w = hash(id, t, 23); d.set(0, 0, 0); for (const [q, a] of [[k, (1 - x) * (1 - y)], [k + 1, x * (1 - y)], [k + M, (1 - x) * y], [k + M + 1, x * y]]) d.addScaledVector(tn.fromArray(P, q * 3), a); const z = nz(d, 9, 11), pt = nz(d, 2.6, 5); if (w > dens * (.72 + z * .9 + pt * .5)) continue; const h = heightAt(d); if (h < .85) continue; d.normalize(); normalAt(d, tn); const sl = tn.dot(d); if (sl < .86) continue; tn.copy(d).multiplyScalar(R + h + .12); let hit = false; for (const q of near0) { const v = tn.clone().sub(q.c).applyQuaternion(q.iq); if (Math.abs(v.x) < q.h.x + .1 && Math.abs(v.y) < q.h.y + .25 && Math.abs(v.z) < q.h.z + .1) { hit = true; break; } } if (hit) continue; o.push(d.x * (R + h), d.y * (R + h), d.z * (R + h), w * 91.7, (.62 + hash(id, t, 24) * .6) * (.85 + Math.max(-.3, z) * .7), b, hash(id, t, 25)); } return o; }
