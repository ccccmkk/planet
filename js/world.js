// 지형: 정육면체를 부풀린 공 위의 높이 격자. 그림과 충돌이 같은 격자를 써서 발이 안 뜬다.
import { Vector3 as V, Quaternion as Q, Matrix4 } from 'three';
export const R = 60, N = 80;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let f = x - X, g = y - Y, h = z - Z;
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); h = h * h * (3 - 2 * h);
  const l = (a, b, t) => a + (b - a) * t, c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), f), l(c(0, 1, 0), c(1, 1, 0), f), g), l(l(c(0, 0, 1), c(1, 0, 1), f), l(c(0, 1, 1), c(1, 1, 1), f), g), h) * 2 - 1;
}
const fbm = (d, s, o) => noise(d.x * s + o, d.y * s + o, d.z * s + o) * .62 + noise(d.x * s * 2.1 + o, d.y * s * 2.1, d.z * s * 2.1) * .28 + noise(d.x * s * 4.3, d.y * s * 4.3 + o, d.z * s * 4.3) * .1;
export const D = (x, y, z) => new V(x, y, z).normalize();

// 이름이 있는 곳. 위니(멀리서 보이는 목표)를 어디서든 하나는 보이게 흩어 놓는다
export const PLACE = {
  spawn: D(0, 1, .12), tower: D(.5, .8, -.42), volcano: D(-.75, -.35, -.6), forest: D(-.72, .62, .3),
  canyon: D(.55, .15, .85), snow: D(.45, -.85, -.2), ruins: D(.95, -.1, -.3), beach: D(-.3, .25, .95),
};
const MESA = [ // 방향, 반지름, 높이
  [PLACE.tower, 13, 6], [PLACE.canyon, 17, 7], [PLACE.canyon.clone().add(D(.3, .5, -.2).multiplyScalar(.1)).normalize(), 11, 7], [D(.72, .1, .72), 5.5, 8],
  [PLACE.ruins, 12, 5], [PLACE.snow, 22, 6], [PLACE.snow, 14, 8], [PLACE.snow, 7, 9], [D(-.35, .9, -.42), 6, 9], [D(-.9, .1, .45), 8, 8], [D(-.2, -.7, .7), 10, 9],
];
const ang = (a, b) => Math.acos(clamp(a.dot(b), -1, 1)) * R; // 지표면 거리
export function heightFn(d) {
  let h = fbm(d, 1.7, 7.3) * 17 + 2.4; h = h > 0 ? 7 * Math.tanh(h / 7) : Math.max(-9, h * .9);
  for (const k of ['tower', 'canyon', 'snow', 'forest', 'ruins', 'volcano']) { const w = 1 - smooth(14, 27, ang(d, PLACE[k])); h = h * (1 - w) + Math.max(h * .35, 2.2) * w; }
  const w = 1 - smooth(9, 20, ang(d, PLACE.spawn)); h = h * (1 - w) + 2.4 * w;
  const wob = noise(d.x * 9, d.y * 9, d.z * 9) * 1.6 + noise(d.x * 21, d.y * 21, d.z * 21) * .7;
  for (const [c, r, up] of MESA) h += up * (1 - smooth(r - 1.1, r + 1.1, ang(d, c) + wob));
  const v = ang(d, PLACE.volcano) + wob * .5;
  h += 21 * Math.pow(1 - smooth(0, 23, v), 1.25) - 9 * (1 - smooth(2.5, 6, v));
  return h + noise(d.x * 26, d.y * 26, d.z * 26) * .14;
}

// ── 격자 ──
const AX = [[[0, 0, -1], [0, 1, 0], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]];
const M = N + 1;
export const POS = [], HGT = [];
{
  const d = new V();
  for (const [a, b, c] of AX) {
    const P = new Float32Array(M * M * 3), H = new Float32Array(M * M);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const u = Math.tan((i / N * 2 - 1) * Math.PI / 4), v = Math.tan((j / N * 2 - 1) * Math.PI / 4), k = j * M + i;
      d.set(c[0] + a[0] * u + b[0] * v, c[1] + a[1] * u + b[1] * v, c[2] + a[2] * u + b[2] * v).normalize();
      const h = H[k] = heightFn(d); P[k * 3] = d.x * (R + h); P[k * 3 + 1] = d.y * (R + h); P[k * 3 + 2] = d.z * (R + h);
    }
    POS.push(P); HGT.push(H);
  }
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
export function surface(p) { const h = heightAt(p), l = p.length(), d = f => Math.acos(clamp((p.x * f.x + p.y * f.y + p.z * f.z) / l, -1, 1)) * R; return h < .7 ? 'sand' : d(PLACE.snow) < 25 ? 'snow' : d(PLACE.volcano) < 24 ? 'rock' : d(PLACE.canyon) < 24 ? 'sand' : 'grass'; }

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
const build = (dir, yaw, base, list) => { const q = frame(dir, yaw), o = dir.clone().multiplyScalar(R + base); for (const [x, y, z, hx, hy, hz, col, ry = 0, rx = 0] of list) addBox(mkBox(new V(x, y, z).applyQuaternion(q).add(o), q.clone().multiply(new Q().setFromAxisAngle(new V(0, 1, 0), ry)).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), rx)), new V(hx, hy, hz), { col, kind: 'block' })); };
export const TREES = [], STARS = [], VENTS = [], PROPS = [], TUFTS = [], ISLES = [];
{
  const r = rng(20261230), rd = () => D(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1), n = new V();
  // 등대탑: 층마다 턱이 있어 쉬어 가며 오른다
  const S = ['#e9d9b4', '#d8bf92', '#c9654a'], tw = [[0, -1.5, 0, 4, 2.4, 4, S[1]]]; let y = .9;
  for (let i = 0; i < 5; i++) { const w = 2.9 - i * .32; tw.push([0, y + 2.1, 0, w, 2.1, w, i % 2 ? S[2] : S[0], i * .16], [0, y + 4.4, 0, w + .55, .22, w + .55, S[1], i * .16]); y += 4.6; }
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) tw.push([a * 1.25, y + 1.1, b * 1.25, .2, 1.1, .2, S[0]]);
  tw.push([0, y + 2.4, 0, 1.8, .22, 1.8, S[2]], [0, y + 3.2, 0, .9, .6, .9, S[2]]); build(PLACE.tower, .4, heightAt(PLACE.tower), tw);
  STARS.push(PLACE.tower.clone().multiplyScalar(R + heightAt(PLACE.tower) + y + 1.1));
  // 유적: 기둥과 들보, 무너진 문
  const P = '#8fa39a', P2 = '#6f8a86', ru = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, h = [3.2, 2.1, 3.2, 1, 3.2, 3.2, 1.6, 3.2, .7][i]; ru.push([Math.cos(a) * 6.5, h - .6, Math.sin(a) * 6.5, .55, h, .55, i % 2 ? P : P2, -a]); }
  ru.push([0, 0, 0, 2.6, .5, 2.6, P2], [0, .7, 0, 1.7, .4, 1.7, P], [6, 5.9, -2.2, .6, .35, 3, P, -.35]); build(PLACE.ruins, 0, heightAt(PLACE.ruins), ru); STARS.push(ground(PLACE.ruins, 2.4));
  // 추락한 우주선 (시작점)
  const w = '#efe6cf', o = '#ef7d3b', k = '#3a4668'; build(near(PLACE.spawn, -5.5, -5), .7, 2.3, [[0, 1.2, 0, 1.5, 1.5, 3, w, 0, -.22], [0, 1.9, 3.1, 1.1, 1.1, .8, o, 0, -.22], [0, 2.8, 1, .9, .6, 1, k, 0, -.22], [2.2, .5, -2, .9, .16, 1.3, o, 0, -.3], [-2.2, .5, -2, .9, .16, 1.3, o, 0, -.3], [0, 3, -2.3, .16, 1.2, .9, o, 0, -.4]]);
  // 뜬 섬: 활강이나 탈것으로만
  for (const [d, h, s] of [[D(.18, .95, -.62), 27, 4], [D(-.4, .75, .75), 19, 3.4], [D(.9, .35, .2), 24, 3.6], [D(-.6, -.75, .3), 22, 3.2], [D(.1, -.2, -1), 17, 4.2]]) {
    const u = d.clone().normalize(), al = h; build(u, h, al, [[0, 0, 0, s, .5, s, '#8fb13f'], [0, -1.1, 0, s * .82, .7, s * .82, '#a9745a'], [.2, -2.4, 0, s * .52, .8, s * .5, '#8a5a50'], [0, -3.8, .2, s * .24, .8, s * .24, '#74494a']]); STARS.push(u.clone().multiplyScalar(R + al + 1.6)); ISLES.push(u);
  }
  for (const d of [PLACE.snow, D(.72, .1, .72), D(-.35, .9, -.42), D(-.9, .1, .45), D(-.2, -.7, .7), PLACE.volcano]) STARS.push(ground(d, 1.2));
  // 바람 구멍
  for (const [d, x, z] of [[PLACE.spawn, 11, 5], [PLACE.volcano, 0, 0], [PLACE.canyon, -20, 6], [PLACE.beach, 6, 2], [PLACE.snow, 25, 4], [D(.1, -.2, -1), 7, 3], [D(-.6, -.75, .3), 8, 2]]) VENTS.push({ dir: near(d, x, z), h: 30, r: 2.6 });
  const free = d => { const p = ground(d, 1); return !VENTS.some(v => ang(v.dir, d) < 4) && ang(d, PLACE.spawn) > 7 && !boxes.some(b => b.kind === 'block' && b.c.distanceTo(p) < b.rad + 1.4); };
  // 나무
  for (let t = 0; t < 5200 && TREES.length < 230; t++) {
    const d = r() < .4 ? near(PLACE.forest, (r() - .5) * 44, (r() - .5) * 44) : rd(), h = heightAt(d); normalAt(d, n); const dens = fbm(d, 4, 3) + (ang(d, PLACE.forest) < 24 ? .5 : 0);
    if (h < 1 || h > 19 || n.dot(d) < .88 || dens < .16 || ang(d, PLACE.volcano) < 24 || !free(d) || TREES.some(o => ang(o.dir, d) < 2.6)) continue;
    const s = .85 + r() * .5, q = frame(d, r() * 6.28), c = ang(d, PLACE.snow) < 30 ? 3 : dens > .5 ? (r() < .75 ? 0 : 1) : r() < .6 ? 2 : r() < .5 ? 1 : 4;
    const T = { id: TREES.length, dir: d, q, s, c, h }; T.box = addBox(mkBox(d.clone().multiplyScalar(R + h + 1.5 * s), q, new V(.3 * s, 1.8 * s, .3 * s), { kind: 'tree', tree: T })); TREES.push(T);
  }
  // 풀과 꽃
  for (let t = 0; t < 60000 && TUFTS.length < 5200; t++) { const d = rd(), h = heightAt(d); if (h < .9 || h > 17 || ang(d, PLACE.volcano) < 22 || ang(d, PLACE.snow) < 24) continue; normalAt(d, n); if (n.dot(d) < .9 || fbm(d, 5, 11) < -.12) continue; TUFTS.push({ dir: d, h, yaw: r() * 6.28, s: .7 + r() * .7, k: r() < .07 ? 1 + (r() * 3 | 0) : 0 }); }
  // 들 수 있는 물건
  const put = (t, d, up = .7) => PROPS.push({ t, p: ground(d, up), q: frame(d, r() * 6.28) });
  put('crate', near(PLACE.spawn, 3, -3)); put('crate', near(PLACE.spawn, 4.6, -3.4)); put('crate', near(PLACE.spawn, 3.8, -3.2), 2); put('log', near(PLACE.spawn, -2, 5)); put('log', near(PLACE.spawn, -.4, 6.5)); put('plank', near(PLACE.spawn, 5, 3), .3); put('balloon', near(PLACE.spawn, 6.5, 1), .8); put('rocket', near(PLACE.spawn, 2, 6), .5); put('seat', near(PLACE.spawn, 7, 4), .6);
  for (let k = 0; k < 5; k++) { const c = [near(PLACE.spawn, 9, -9), near(PLACE.forest, 14, 12), D(-.3, .8, .55), D(.75, .5, .3), near(PLACE.snow, 26, -12)][k]; for (let i = 0; i < 4; i++) { const d = near(c, (r() - .5) * 6, (r() - .5) * 6); if (heightAt(d) > .4) put('mong', d, .5); } }
  for (let t = 0; t < 900 && PROPS.length < 64; t++) { const d = rd(), h = heightAt(d); normalAt(d, n); if (h < .6 || n.dot(d) < .93 || !free(d)) continue; put(['rock', 'rock', 'rock', 'log', 'crate', 'plank', 'rock'][r() * 7 | 0], d); }
}
export function colorOf(c, rock) { // 땅 색과 바위 색을 따로 준다. 경계는 look.js가 점마다 고른다
  const d = c.clone().normalize(), h = c.length() - R, nz = noise(d.x * 7, d.y * 7, d.z * 7), v = ang(d, PLACE.volcano), s = ang(d, PLACE.snow);
  if (v < 24 + nz * 3) return v < 5 && h < 17 ? '#f07a34' : rock ? '#6a4a5a' : '#7d5a62';
  if (rock) return s < 26 ? '#93a5c8' : ang(d, PLACE.canyon) < 25 ? '#c8794e' : '#b0704f';
  if (h < -3.5) return '#3f8f92'; if (h < -.2) return '#b9b77c'; if (h < .4) return '#eccd86';
  if (s < 25 + nz * 2) return '#dde3ea'; if (ang(d, PLACE.canyon) < 24 + nz * 3) return '#dba05c'; if (ang(d, PLACE.forest) < 25 + nz * 4) return '#b3a046';
  return '#97b548';
}
