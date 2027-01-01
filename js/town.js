// 마을: 네모 칸에 집, 길, 계단, 뜰을 놓는다. 처음 마을도 직접 지은 집도 같은 규칙으로 모양이 정해진다
import { Vector3 as V, Quaternion as Q } from 'three';
import { R, PLACE, heightAt, frame, near, addBox, removeBox, mkBox, rng, clamp, smooth, VIEWS } from './world.js';
export const C = 4.2, L = 2.8, ST = 1.4, H2 = C / 2; // 칸, 층 높이, 계단 하나가 오르는 높이
export const TOWNS = [], DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], key = (x, z) => x + ',' + z;
export const hash = (x, z, s = 0) => { const n = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const v = new V(), Y = new V(0, 1, 0);
export function makeTown(id, dir, yaw = 0) { const t = { id, dir: dir.clone().normalize(), yaw, q: frame(dir, yaw), cells: new Map(), edits: {}, dirty: new Set(), lamps: [] }; t.iq = t.q.clone().invert(); TOWNS.push(t); return t; }
export const spot = (t, x, z, o = new V()) => o.set(x * C, 0, z * C).applyQuaternion(t.q).addScaledVector(t.dir, R).normalize(); // 칸 가운데의 방향
export function cellAt(t, p) { v.copy(p).multiplyScalar(R / p.dot(t.dir)).applyQuaternion(t.iq); return [Math.round(v.x / C), Math.round(v.z / C)]; }
function span(t, x, z) { let hi = -99, lo = 99; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const h = heightAt(spot(t, x + i * .5, z + j * .5, v)); hi = Math.max(hi, h); lo = Math.min(lo, h); } return [lo, hi]; }
export function cell(t, x, z, k, b, f = 0) { // b: 바닥 높이, f: 층수
  const d = spot(t, x, z), c = { x, z, k, b, f, d, q: new Q().setFromUnitVectors(t.dir, d).multiply(t.q), lo: span(t, x, z)[0], st: -1, bx: [] }; const o = t.cells.get(key(x, z)); if (o) wipe(o); t.cells.set(key(x, z), c); return c; }
const wipe = c => { for (const b of c.bx) removeBox(b); c.bx.length = 0; };
export const get = (t, x, z) => t.cells.get(key(x, z)), top = c => c ? c.b + (c.k === 'house' ? c.f * L : 0) : -99;
export const mark = (t, x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (get(t, x + i, z + j)) t.dirty.add(key(x + i, z + j)); };
// ── 이웃을 보고 모양을 정한다 ──
export function shape(t, c) { // 지붕 종류와 방향, 문 자리
  const n = DIR.map(([x, z]) => get(t, c.x + x, c.z + z)), h = hash(c.x, c.z, t.seed || 1); c.n = n; if (c.k !== 'house') return c; const tp = top(c), same = i => n[i]?.k === 'house' && Math.abs(top(n[i]) - tp) < .1, over = i => top(n[i]) > tp + .5;
  const X = same(0) || same(2), Z = same(1) || same(3); c.same = [0, 1, 2, 3].map(same); c.over = [0, 1, 2, 3].map(over); c.roof = h < .13 && !X && !Z || X && Z && h < .45 ? 'flat' : X && Z ? 'gable' : X || Z ? 'gable' : h < .42 ? 'hip' : 'gable'; c.ax = X && !Z ? 0 : Z && !X ? 1 : h * 7 % 1 < .5 ? 0 : 1;
  c.door = -1; let best = -1; for (let i = 0; i < 4; i++) { const m = n[i], s = m && m.k !== 'house' ? Math.abs(m.b - c.b) < .3 ? 3 : 0 : !m ? 1 : 0; const w = s + hash(c.x, c.z, i + 9) * .5; if (s && w > best) { best = w; c.door = i; } } return c;
}
// ── 부딪히는 상자 ──
function solid(t, c) {
  wipe(c); const lo = Math.min(c.lo, c.b - .5) - .6, o = c.d.clone().multiplyScalar(R), at = (x, y, z) => new V(x, y, z).applyQuaternion(c.q).add(o), put = (x, y, z, hx, hy, hz, q, e) => { const b = addBox(mkBox(at(x, y, z), q ? c.q.clone().multiply(q) : c.q.clone(), new V(hx, hy, hz), { kind: 'block', town: t, cell: c, ...e })); c.bx.push(b); return b; };
  put(0, (c.b + lo) / 2, 0, H2 + .03, (c.b - lo) / 2, H2 + .03, null, { base: 1 });
  if (c.k === 'house') { const h = c.f * L; put(0, c.b + h / 2, 0, H2, h / 2, H2); const y = c.b + h; if (c.roof === 'flat') for (let i = 0; i < 4; i++) { if (!c.same[i] && !c.over[i]) put(DIR[i][0] * (H2 - .1), y + .28, DIR[i][1] * (H2 - .1), i % 2 ? H2 : .1, .28, i % 2 ? .1 : H2); } else { const an = c.roof === 'hip' ? .52 : .5, len = H2 / Math.cos(an) + .16; for (const s of [-1, 1]) { const q = c.ax ? new Q().setFromAxisAngle(new V(0, 0, 1), -s * an) : new Q().setFromAxisAngle(new V(1, 0, 0), s * an), m = s * H2 / 2, yy = y + H2 / 2 * Math.tan(an) + .02; c.ax ? put(m, yy, 0, len / 2, .09, H2 + .02, q, { roof: 1 }) : put(0, yy, m, H2 + .02, .09, len / 2, q, { roof: 1 }); } put(0, y + .3, 0, c.ax ? .7 : H2 - .06, .5, c.ax ? H2 - .06 : .7); } }
  if (c.st >= 0) { const [x, z] = DIR[c.st], an = Math.atan2(ST, H2), q = x ? new Q().setFromAxisAngle(new V(0, 0, 1), x * an) : new Q().setFromAxisAngle(new V(1, 0, 0), -z * an), l = Math.hypot(ST, H2) / 2, e = .12; put(x * H2 / 2 + x * Math.sin(an) * e, c.b + ST / 2 - Math.cos(an) * e, z * H2 / 2 + z * Math.sin(an) * e, x ? l : 1.5, e, x ? 1.5 : l, q); }
  if (c.k === 'road' && !c.open) for (let i = 0; i < 4; i++) { const m = c.n[i]; if (i === c.st || m && top(m) > c.b - 1.5) continue; put(DIR[i][0] * (H2 - .12), c.b + .32, DIR[i][1] * (H2 - .12), i % 2 ? H2 : .13, .34, i % 2 ? .13 : H2, null, { rail: 1 }); }
  if (c.k === 'light') { for (const r of [0, Math.PI / 4]) put(0, c.b + 6.6, 0, 1.32, 6.6, 1.32, new Q().setFromAxisAngle(Y, r)); put(0, c.b + 12.2, 0, 1.95, .16, 1.95); put(0, c.b + 14, 0, .75, 1.7, .75); }
}
export function settle(t) { // 바뀐 칸과 이웃만 다시 맞춘다
  const l = [...t.dirty].map(k => t.cells.get(k)).filter(Boolean); t.dirty.clear(); for (const c of l) shape(t, c); for (const c of l) solid(t, c); return l; }
// ── 바닷가 언덕 마을 ──
export const hill = r => 1.4 + 21 * (1 - smooth(3, 29.5, r)) * .55 + 21 * .45 * clamp(1 - (r - 4) / 25, 0, 1); // 가운데에서 r만큼 떨어진 곳의 바라는 높이
export function village(again) {
  const D = PLACE.village, r = rng(4107); let yaw = 0, bs = 99; for (let a = 0; a < 6.28; a += .1) for (let s = 34; s < bs; s++) if (heightAt(near(D, Math.cos(a) * s, Math.sin(a) * s)) > .7) { bs = s; yaw = -a; }
  const t = makeTown('v', D, yaw); t.seed = 3; const LV = z => Math.round(z / ST), ideal = (x, z) => LV(hill(Math.hypot(x, z) * C)), inn = (x, z) => Math.hypot(x, z) * C < 29.4, road = new Map(), noise = new Map(), nz = (x, z) => { const k = key(x, z); if (!noise.has(k)) noise.set(k, r()); return noise.get(k); };
  const route = (from, goal, tol) => { // 칸과 높이를 함께 찾는 길. 한 칸에 계단 하나까지만 오른다
    const open = [{ x: from[0], z: from[1], n: from[2], g: 0, p: null }], done = new Set(); while (open.length) { let i = 0; for (let j = 1; j < open.length; j++) if (open[j].g < open[i].g) i = j; const c = open.splice(i, 1)[0], k = c.x + ',' + c.z + ',' + c.n; if (done.has(k)) continue; done.add(k); if (goal(c)) { const l = []; for (let o = c; o; o = o.p) l.push(o); return l.reverse(); }
      for (const [x, z] of DIR) for (const s of [0, 1, -1]) { const X = c.x + x, Z = c.z + z, n = c.n + s, e = road.get(key(X, Z)); if (!inn(X, Z) || n < 1 || e !== undefined && e !== n || Math.abs(n - ideal(X, Z)) > tol) continue; let o = c.p, bad = false; while (o) { if (o.x === X && o.z === Z) { bad = true; break; } o = o.p; } if (bad) continue; open.push({ x: X, z: Z, n, g: c.g + (e !== undefined ? .12 : .7 + nz(X, Z) * 1.5) + (s ? .25 : 0) + Math.abs(n - ideal(X, Z)) * .12, p: c }); } } return null; };
  const lay = l => l?.forEach(c => road.set(key(c.x, c.z), c.n)), T = LV(hill(0)), st = []; for (let x = -1; x < 2; x++) for (let z = -1; z < 2; z++) road.set(key(x, z), T);
  lay(route([6, 0, 1], c => road.get(key(c.x, c.z)) === T && Math.abs(c.x) < 2 && Math.abs(c.z) < 2, 2));
  for (const [x, z] of [[0, 6], [-6, 0], [0, -6], [-4, 4], [4, -4], [-3, 0], [3, 3]]) if (!road.has(key(x, z))) lay(route([x, z, z === 6 ? 1 : Math.max(1, ideal(x, z))], c => c.p && road.get(key(c.x, c.z)) === c.n, 2));
  for (const [k, n] of road) { const [x, z] = k.split(',').map(Number); cell(t, x, z, x || z ? 'road' : 'light', n * ST); }
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { if (road.has(key(x, z)) || !inn(x, z)) continue; const nb = DIR.map(([a, b]) => road.get(key(x + a, z + b))).filter(n => n !== undefined), id = Math.max(1, ideal(x, z)), near0 = nb.length ? nb.reduce((a, b) => Math.abs(b - id) < Math.abs(a - id) ? b : a) : id, h = r(); if (!nb.length && h < .16 || h < .05) cell(t, x, z, 'yard', id * ST); else cell(t, x, z, 'house', near0 * ST, h < .3 ? 1 : h < .78 ? 2 : 3); }
  for (const c of t.cells.values()) if (c.k === 'house') { let up = c.b; for (const [x, z] of DIR) { const m = get(t, c.x + x, c.z + z); if (m && m.b > up && m.b - c.b < 13) up = m.b; } c.f = clamp(Math.round((up - c.b) / L + (r() < .5 ? .35 : 1)), r() < .3 ? 1 : 2, 5); } // 뒤쪽 축대를 가릴 만큼 높게
  // 뭍으로 이어지는 돌길과 배 대는 나무 다리
  for (let x = 7; x < 12; x++) { cell(t, x, 0, 'road', ST).open = 1; if (heightAt(spot(t, x + .6, 0)) > ST - .3) break; } for (let z = 7; z < 10; z++) if (!get(t, 0, z)) { const c = cell(t, 0, z, 'pier', .95); c.open = 1; }
  for (const c of t.cells.values()) if (c.k === 'road') for (let i = 0; i < 4; i++) { const m = get(t, c.x + DIR[i][0], c.z + DIR[i][1]); if (m && (m.k === 'road') && Math.abs(m.b - c.b - ST) < .1 && c.st < 0) c.st = i; }
  for (const k of t.cells.keys()) t.dirty.add(k); settle(t); const l = get(t, 0, 0); if (!again) VIEWS.push({ id: 'village', dir: near(l.d, 1.5, 0), p: near(l.d, 1.5, 0).multiplyScalar(R + l.b + 12.4) }); return t;
}
// ── 짓기 ──
export function base(t, x, z) { // 새 칸의 바닥: 땅보다 조금 위. 옆 칸과 비슷하면 맞춘다
  const [, hi] = span(t, x, z), m = Math.max(.9, hi + .14); let b = Math.ceil(m / .7) * .7; for (const [a, c] of DIR) { const n = get(t, x + a, z + c); if (n && n.b >= m && n.b - m < 1.6) { b = n.b; break; } } return b; }
export function set(t, x, z, f) { // f: 층수. 0이면 길, -1이면 없애기. 되돌릴 값을 준다
  const c = get(t, x, z), old = c ? c.k === 'house' ? c.f : 0 : -1; if (c?.k === 'light' || c?.k === 'pier') return null; if (f < 0) { if (!c) return null; wipe(c); t.cells.delete(key(x, z)); for (const [k, o] of t.cells) if (Math.floor(o.x / 4) === Math.floor(x / 4) && Math.floor(o.z / 4) === Math.floor(z / 4)) { t.dirty.add(k); break; } if (!t.cells.size) t.empty = 1; } else if (f === 0) { if (c?.k !== 'road') cell(t, x, z, 'road', c ? c.b : base(t, x, z)); } else if (c?.k === 'house') c.f = Math.min(8, f); else { const s = c?.st ?? -1; cell(t, x, z, 'house', c ? c.b : base(t, x, z), Math.min(8, f)); if (s >= 0) mark(t, x, z); }
  t.edits[key(x, z)] = f; mark(t, x, z); return { t, x, z, f: old }; }
export const pack = () => TOWNS.filter(t => Object.keys(t.edits).length).map(t => [t.id, t.id === 'v' ? 0 : [...t.dir.toArray().map(n => +n.toFixed(5)), +t.yaw.toFixed(3)], t.edits]);
export function unpack(l) { if (!Array.isArray(l)) return; for (const q of l.slice(0, 40)) { if (!Array.isArray(q)) continue; const [id, d, e] = q; if (typeof id !== 'string' || id.length > 12 || !e || typeof e !== 'object') continue; let t = TOWNS.find(t => t.id === id); if (!t) { if (!Array.isArray(d) || d.length !== 4 || !d.every(Number.isFinite) || Math.abs(Math.hypot(d[0], d[1], d[2]) - 1) > .01 || TOWNS.length > 40) continue; t = makeTown(id, new V(d[0], d[1], d[2]), d[3]); } for (const k of Object.keys(e).slice(0, 600)) { const m = /^(-?\d{1,2}),(-?\d{1,2})$/.exec(k), f = e[k] | 0; if (m && Math.abs(m[1]) < 30 && Math.abs(m[2]) < 30 && f >= -1 && f <= 8) set(t, +m[1], +m[2], f); } } }
export const reset = () => { for (const t of TOWNS) for (const c of t.cells.values()) c.bx.length = 0; TOWNS.length = 0; };

export const flush = f => { for (const t of TOWNS) if (t.dirty.size) { const l = settle(t); f?.(t, l); } };
export const gate = () => { const t = TOWNS.find(t => t.id === 'v'), c = t && (get(t, 0, 6)?.k === 'road' ? get(t, 0, 6) : [...t.cells.values()].find(c => c.k === 'road')); return c && c.d.clone().multiplyScalar(R + c.b + .6); }; // 마을 입구
// 화면을 누른 곳이 어느 칸인지. 지붕과 바닥은 그 칸, 벽은 그 옆 칸
const lp = new V();
export function pick(from, dir, boxesAt, far = 90) {
  const p = new V(); for (let d = 1; d < far; d += .16) { p.copy(from).addScaledVector(dir, d);
    for (const B of boxesAt(p)) { if (B.kind !== 'block') continue; lp.subVectors(p, B.c).applyQuaternion(B.iq); if (Math.abs(lp.x) > B.h.x || Math.abs(lp.y) > B.h.y || Math.abs(lp.z) > B.h.z) continue; if (!B.town) return { bad: 1, p }; const c = B.cell, t = B.town; lp.copy(p).addScaledVector(c.d, -R).applyQuaternion(c.q.clone().invert()); const side = Math.max(Math.abs(lp.x), Math.abs(lp.z)), up = B.roof || lp.y > top(c) - .3 || side < H2 - .35; if (up) return { t, x: c.x, z: c.z, c, p }; const X = Math.abs(lp.x) > Math.abs(lp.z), s = X ? Math.sign(lp.x) : Math.sign(lp.z); return { t, x: c.x + (X ? s : 0), z: c.z + (X ? 0 : s), c, side: 1, p }; }
    if (p.length() < R + Math.max(heightAt(p), 0)) { let best = null, bd = 1e9; for (const t of TOWNS) { if (p.dot(t.dir) < R * .9) continue; const [x, z] = cellAt(t, p); if (Math.abs(x) > 14 || Math.abs(z) > 14) continue; for (const c of t.cells.values()) { const q = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)); if (q < bd && q <= 3) { bd = q; best = { t, x, z, c: get(t, x, z), p }; } } } return best || { p, fresh: 1, x: 0, z: 0 }; } }
  return null; }
// ── 등불 잇기에 쓰는 길 ──
export const LN = 6;
export function trail() { // 입구에서 꼭대기까지 걸어갈 수 있는 길
  const t = TOWNS.find(t => t.id === 'v'), g = t && gate(); if (!g) return []; const [x, z] = cellAt(t, g), s = get(t, x, z), from = new Map([[s, null]]), q = [s]; let top = s;
  for (let c; c = q.shift();) { if (c.b > top.b + .1) top = c; for (const [X, Z] of DIR) { const n = get(t, c.x + X, c.z + Z); if (n?.k === 'road' && !from.has(n) && Math.abs(n.b - c.b) < ST + .1) { from.set(n, c); q.push(n); } } }
  const l = []; for (let c = top; c; c = from.get(c)) l.push(c); return l.reverse(); }
export const bowls = l => { const o = []; for (let i = 0; i < LN; i++) { let k = Math.round(1 + i * (l.length - 2) / (LN - 1)); if (l[k].st >= 0 && l[k - 1] && l[k - 1].st < 0 && !o.some(p => p.k === k - 1)) k--; o.push({ k, c: l[k] }); } return o; };
export const limit = (l, i) => 7 + (l[i].k - l[i - 1].k) * C / 3.4;
