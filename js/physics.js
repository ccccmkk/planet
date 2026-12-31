// 물건 물리. 물건 하나는 상자 여러 개(parts)를 붙인 덩어리(body)다.
import { Vector3 as V, Quaternion as Q, Matrix3, Matrix4 } from 'three';
import { R, cfg, heightAt, normalAt, boxesAt, waterAt, grav, spaceAt } from './world.js';
export const GRAV = 20;
export const TYPES = { // 반쪽 크기, 무게, 물에 뜨는 힘(무게의 배수)
  crate: { h: [.6, .6, .6], m: 4, f: 2.2, name: '상자' }, log: { h: [.38, .38, 1.7], m: 6, f: 2.4, name: '통나무' }, plank: { h: [.95, .13, 1.5], m: 3, f: 3.4, name: '판자' },
  rock: { h: [.62, .52, .62], m: 11, f: .35, name: '바위' }, balloon: { h: [.55, .65, .55], m: .5, f: 20, lift: 168, name: '풍선' }, rocket: { h: [.32, .32, .75], m: 2, f: 1.2, thrust: 130, name: '로켓' }, mong: { h: [.4, .36, .4], m: 1.6, f: 3, name: '몽실이' }, seat: { h: [.45, .5, .45], m: 1.5, f: 1.6, name: '조종석' },
};
for (const k in TYPES) { // 접점: 겉면을 따라 0.8 간격
  const t = TYPES[k], [x, y, z] = t.h, L = h => { const n = Math.max(1, Math.round(h * 2 / .95)); return Array.from({ length: n + 1 }, (_, i) => -h + 2 * h * i / n); }; t.hv = new V(x, y, z); t.rad = t.hv.length(); t.pts = [];
  for (const a of L(x)) for (const b of L(y)) for (const c of L(z)) { const e = (Math.abs(Math.abs(a) - x) < .01) + (Math.abs(Math.abs(b) - y) < .01) + (Math.abs(Math.abs(c) - z) < .01); if (e >= 2) t.pts.push(new V(a, b, c)); }
}
export const bodies = []; let uid = 1;
export const events = { hit: null, gone: null }; let pre = 'b'; export const setPrefix = p => { pre = p; };
const a = new V(), b = new V(), c = new V(), up = new V(), q1 = new Q(), m3 = new Matrix3(), r3 = new Matrix3(), m4 = new Matrix4();

export function makeBody(list, gid) { // list: [{t, p(세계), q(세계)}]
  const o = { id: uid++, gid: gid || pre + uid, own: 0, parts: list.map(l => ({ t: l.t, wp: l.p.clone(), wq: l.q.clone() })), p: new V(), q: new Q(), v: new V(), w: new V(), still: 0, sleep: false, held: false, on: 0, wet: 0, age: performance.now() };
  rebuild(o); bodies.push(o); return o;
}
let sigN = 0; function rebuild(o) { // 세계 좌표의 부품들로 무게중심과 관성을 다시 계산
  o.sig = pre + ++sigN; o.m = 0; o.p.set(0, 0, 0); for (const s of o.parts) { const m = TYPES[s.t].m; o.m += m; o.p.addScaledVector(s.wp, m); } o.p.divideScalar(o.m); o.q.identity();
  const I = new Float64Array(9); o.rad = 0; o.lift = 0; o.jets = 0; o.seat = null;
  for (const s of o.parts) {
    const T = TYPES[s.t], [x, y, z] = T.h, m = T.m; s.lp = s.wp.clone().sub(o.p); s.lq = s.wq.clone(); o.rad = Math.max(o.rad, s.lp.length() + T.rad); o.lift += T.lift || 0; if (T.thrust) o.jets++; if (s.t === 'seat') o.seat ||= s;
    s.box = { c: new V(), q: s.wq, iq: new Q(), h: T.hv, rad: T.rad };
    r3.setFromMatrix4(m4.makeRotationFromQuaternion(s.lq)); const e = r3.elements, d = [m / 3 * (y * y + z * z), m / 3 * (x * x + z * z), m / 3 * (x * x + y * y)], l = [s.lp.x, s.lp.y, s.lp.z], l2 = s.lp.lengthSq();
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let t = 0; for (let k = 0; k < 3; k++) t += e[k * 3 + i] * d[k] * e[k * 3 + j]; I[i * 3 + j] += t * 1.3 + m * ((i === j ? l2 : 0) - l[i] * l[j]); }
  }
  o.ii = new Matrix3().set(...I).invert(); o.wi = new Matrix3(); place(o); wake(o);
}
export function place(o) {
  for (const s of o.parts) { s.wp.copy(s.lp).applyQuaternion(o.q).add(o.p); s.wq.copy(o.q).multiply(s.lq); s.box.c.copy(s.wp); s.box.iq.copy(s.wq).invert(); }
  r3.setFromMatrix4(m4.makeRotationFromQuaternion(o.q)); m3.copy(r3).transpose(); o.wi.copy(r3).multiply(o.ii).multiply(m3);
}
export const wake = o => { o.sleep = false; o.still = 0; };
export function wakeNear(p, r) { for (const o of bodies) if (o.sleep && o.p.distanceTo(p) < o.rad + r) wake(o); }
export function removeBody(o) { const i = bodies.indexOf(o); if (i >= 0) { bodies.splice(i, 1); events.gone?.(o); } wakeNear(o.p, o.rad + 1); }
export function upright(o, s) { // 넘어진 탈것을 의자가 위로 오게 세운다
  up.copy(o.p).normalize(); b.set(0, 1, 0).applyQuaternion(s.wq); if (b.dot(up) > .75) return false; o.q.premultiply(q1.setFromUnitVectors(b, up)).normalize(); place(o); let low = 1e9; for (const x of o.parts) for (const l of TYPES[x.t].pts) { c.copy(l).applyQuaternion(x.wq).add(x.wp); low = Math.min(low, c.length() - R - heightAt(c)); } if (low < .05) { o.p.addScaledVector(up, .08 - low); place(o); } o.v.set(0, 0, 0); o.w.set(0, 0, 0); wake(o); return true;
}
export function impulse(o, j, at) { o.v.addScaledVector(j, 1 / o.m); o.w.add(a.subVectors(at, o.p).cross(j).applyMatrix3(o.wi)); wake(o); }
export function pointVel(o, at, out) { return out.subVectors(at, o.p).cross(o.w).negate().add(o.v); }

// ── 붙이기: 든 부품을 90도 단위로 돌려 상대 면에 딱 맞춘다 ──
const AX = [new V(1, 0, 0), new V(0, 1, 0), new V(0, 0, 1)];
function squareUp(q) { // 가장 가까운 90도 회전
  r3.setFromMatrix4(m4.makeRotationFromQuaternion(q)); const e = r3.elements, used = [0, 0, 0], M = new Float64Array(9), col = [0, 1, 2].sort((i, j) => Math.max(...[0, 1, 2].map(k => Math.abs(e[j * 3 + k]))) - Math.max(...[0, 1, 2].map(k => Math.abs(e[i * 3 + k])))).slice(0, 2), v = [];
  for (const i of col) { let k = -1; for (let n = 0; n < 3; n++) if (!used[n] && (k < 0 || Math.abs(e[i * 3 + n]) > Math.abs(e[i * 3 + k]))) k = n; used[k] = 1; v[i] = AX[k].clone().multiplyScalar(Math.sign(e[i * 3 + k]) || 1); }
  const last = 3 - col[0] - col[1]; v[last] = new V().crossVectors(v[(last + 1) % 3], v[(last + 2) % 3]); return new Q().setFromRotationMatrix(m4.makeBasis(v[0], v[1], v[2]));
}
export const square = squareUp;
export function siteAt(o, s, t, u, ax, sg, rq, off) { // o의 부품 s를 t의 부품 u, ax축 sg쪽 면에 붙였을 때의 자리. 겹치면 free가 false
  const h = TYPES[s.t].h, H = TYPES[u.t].h, e = [0, 0, 0], d = [0, 0, 0]; for (let i = 0; i < 3; i++) { a.copy(AX[i]).applyQuaternion(rq); e[0] += Math.abs(a.x) * h[i]; e[1] += Math.abs(a.y) * h[i]; e[2] += Math.abs(a.z) * h[i]; }
  for (let i = 0; i < 3; i++) if (i === ax) d[i] = sg * (H[i] + e[i] - .01); else if (off) { const m = Math.max(0, H[i] - Math.min(e[i], H[i])); const l = m < .2 ? [0] : m < 1.3 ? [-m, 0, m] : [-m, -m / 2, 0, m / 2, m]; d[i] = l.reduce((x, y) => Math.abs(y - off[i]) < Math.abs(x - off[i]) ? y : x, 0); }
  const r = { t, s, u, p: new V(...d).applyQuaternion(u.wq).add(u.wp), q: u.wq.clone().multiply(rq), free: true }; r.free = fits(o, s, t, r); return r;
}
export function fits(o, s, t, r) { // o를 r 자리에 놓으면 t의 부품과 겹치지 않는가
  const rel = r.q.clone().multiply(q1.copy(s.wq).invert());
  for (const x of o.parts) { const p = c.subVectors(x.wp, s.wp).applyQuaternion(rel).add(r.p), q = rel.clone().multiply(x.wq); for (const y of t.parts) { a.subVectors(p, y.wp).applyQuaternion(y.box.iq); q1.copy(y.box.iq).multiply(q); const f = TYPES[x.t].h, G = TYPES[y.t].h; let ex = 0, ey = 0, ez = 0; for (let i = 0; i < 3; i++) { b.copy(AX[i]).applyQuaternion(q1); ex += Math.abs(b.x) * f[i]; ey += Math.abs(b.y) * f[i]; ez += Math.abs(b.z) * f[i]; } if (Math.abs(a.x) < G[0] + ex - .07 && Math.abs(a.y) < G[1] + ey - .07 && Math.abs(a.z) < G[2] + ez - .07) return false; } } return true;
}
export function snap(o) { // 가장 가까운 빈 자리 (시험과 키보드용)
  let best = null, bd = 3; for (const t of bodies) if (t !== o && !t.held && t.p.distanceTo(o.p) < t.rad + o.rad + 2) for (const s of o.parts) for (const u of t.parts) { const rq = squareUp(q1.copy(u.wq).invert().multiply(s.wq)); for (let f = 0; f < 6; f++) { const x = siteAt(o, s, t, u, f >> 1, f & 1 ? -1 : 1, rq), d = x.p.distanceTo(s.wp); if (x.free && d < bd) { bd = d; best = x; } } } return best;
}
export function glue(o, sn) { // o를 sn 자리로 옮겨 하나로 합친다
  const { t, s } = sn, rel = sn.q.clone().multiply(s.wq.clone().invert()), from = s.wp.clone();
  for (const x of o.parts) { x.wp.sub(from).applyQuaternion(rel).add(sn.p); x.wq.premultiply(rel); }
  const M = o.m + t.m; t.v.multiplyScalar(t.m / M); t.w.multiplyScalar(.5); t.on = Math.max(t.on, o.on); s.link = sn.u; bodies.splice(bodies.indexOf(o), 1); events.gone?.(o); t.own = 1; t.parts.push(...o.parts); rebuild(t); return t;
}
export function splitOff(o, s) { // 부품 하나를 떼고, 이어지지 않는 나머지는 덩어리로 나눈다
  if (o.parts.length < 2) return o; const rest = o.parts.filter(x => x !== s), groups = [], v = o.v.clone(), seen = new Set(), hit = [];
  for (const x of rest) { if (seen.has(x)) continue; const g = [], st = [x]; seen.add(x); while (st.length) { const y = st.pop(); g.push(y); for (const z of rest) if (!seen.has(z) && touching(y, z)) { seen.add(z); st.push(z); } } groups.push(g); }
  removeBody(o); for (const g of groups) { const n = makeBody(g.map(x => ({ t: x.t, p: x.wp, q: x.wq }))); n.v.copy(v); n.own = 1; hit.push(n); }
  return makeBody([{ t: s.t, p: s.wp, q: s.wq }]);
}
const touching = (x, y) => { // 붙인 부품은 서로 90도로 맞물려 있어 축 비교로 충분하다
  a.subVectors(y.wp, x.wp).applyQuaternion(q1.copy(x.wq).invert()); q1.multiply(y.wq); const h = TYPES[y.t].h, H = TYPES[x.t].h, e = [0, 0, 0];
  for (let i = 0; i < 3; i++) { b.copy(AX[i]).applyQuaternion(q1); e[0] += Math.abs(b.x) * h[i]; e[1] += Math.abs(b.y) * h[i]; e[2] += Math.abs(b.z) * h[i]; }
  return Math.abs(a.x) < H[0] + e[0] + .08 && Math.abs(a.y) < H[1] + e[1] + .08 && Math.abs(a.z) < H[2] + e[2] + .08;
};

// ── 한 걸음 ──
const F = new V(), pt = new V(), n = new V(), vel = new V(), T = new V(), cons = [], ra = new V(), rb = new V();
function contact(A, B, p, n, pen, mu) {
  const k = { A, B, n: n.clone(), ra: p.clone().sub(A.p), rb: B ? p.clone().sub(B.p) : null, jn: 0, mu: A.on > 0 ? mu * .3 : mu, bias: 0, t1: new V(), t2: new V(), j1: 0, j2: 0, m: 0, m1: 0, m2: 0 };
  k.t1.set(n.y, n.z, -n.x).cross(n).normalize(); k.t2.crossVectors(n, k.t1); masses(k);
  const v0 = rel(k, vel).dot(n); k.v0 = v0; k.bias = Math.min(4, Math.max(0, pen - .015) * 12) + (v0 < -3 ? -v0 * .22 : 0); cons.push(k);
}
const eff = (k, d) => { let m = 1 / k.A.m + T.crossVectors(k.ra, d).applyMatrix3(k.A.wi).cross(k.ra).dot(d); if (k.B) m += 1 / k.B.m + T.crossVectors(k.rb, d).applyMatrix3(k.B.wi).cross(k.rb).dot(d); return m; };
function masses(k) { k.m = eff(k, k.n); k.m1 = eff(k, k.t1); k.m2 = eff(k, k.t2); }
function rel(k, out) { out.crossVectors(k.A.w, k.ra).add(k.A.v); if (k.B) { T.crossVectors(k.B.w, k.rb).add(k.B.v); out.sub(T); } return out; }
function push(k, dir, j) { const { A, B } = k; A.v.addScaledVector(dir, j / A.m); A.w.addScaledVector(T.crossVectors(k.ra, dir).applyMatrix3(A.wi), j); if (B) { B.v.addScaledVector(dir, -j / B.m); B.w.addScaledVector(T.crossVectors(k.rb, dir).applyMatrix3(B.wi), -j); } }
const L = new V();
// 상자끼리: 가장 얕게 겹친 축을 접촉면으로 삼고, 상대 안에 들어간 점마다 접점을 만든다
const ax = [new V(), new V(), new V(), new V(), new V(), new V()], dc = new V();
const ext = (B, n) => Math.abs(b.set(1, 0, 0).applyQuaternion(B.q).dot(n)) * B.h.x + Math.abs(b.set(0, 1, 0).applyQuaternion(B.q).dot(n)) * B.h.y + Math.abs(b.set(0, 0, 1).applyQuaternion(B.q).dot(n)) * B.h.z;
const inside = (p, B) => { L.subVectors(p, B.c); if (L.lengthSq() > B.rad * B.rad + .2) return false; L.applyQuaternion(B.iq); return Math.abs(L.x) < B.h.x + .03 && Math.abs(L.y) < B.h.y + .03 && Math.abs(L.z) < B.h.z + .03; };
const C8 = Array.from({ length: 8 }, (_, k) => [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]);
function boxBox(o, X, xp, u, Y, yp, mu) {
  dc.subVectors(X.c, Y.c); let m = 1e9; for (let i = 0; i < 6; i++) { ax[i].copy(AX[i % 3]).applyQuaternion(i < 3 ? X.q : Y.q); const e = ext(X, ax[i]) + ext(Y, ax[i]) - Math.abs(dc.dot(ax[i])); if (e <= 0) return; if (e < m - .01) { m = e; n.copy(ax[i]); } }
  if (dc.dot(n) < 0) n.negate(); const top = Y.c.dot(n) + ext(Y, n), bot = X.c.dot(n) - ext(X, n); let c0 = 0;
  for (const l of xp) { pt.copy(l).applyQuaternion(X.q).add(X.c); const pen = top - pt.dot(n); if (pen > 0 && pen < m + .1 && inside(pt, Y)) { contact(o, u, pt, n, pen, mu); c0++; } }
  if (yp) for (const l of yp) { pt.copy(l).applyQuaternion(Y.q).add(Y.c); const pen = pt.dot(n) - bot; if (pen > 0 && pen < m + .1 && inside(pt, X)) { contact(o, u, pt, n, pen, mu); c0++; } }
  if (!c0 && m > .02) { L.copy(X.c).sub(Y.c).applyQuaternion(Y.iq); L.set(Math.max(-Y.h.x, Math.min(Y.h.x, L.x)), Math.max(-Y.h.y, Math.min(Y.h.y, L.y)), Math.max(-Y.h.z, Math.min(Y.h.z, L.z))).applyQuaternion(Y.q).add(Y.c); pt.copy(L); contact(o, u, pt, n, m, mu); }
}
const corners = B => B.pts || (B.pts = C8.map(([x, y, z]) => new V(x * B.h.x, y * B.h.y, z * B.h.z)));
const nearBoxes = new Set();
export function blast(p, r, pow, skip) { // 충격파: 둘레의 물건을 밀어 올린다
  for (const o of bodies) { if (o === skip || o.held) continue; c.subVectors(o.p, p); const d = c.length() - o.rad * .5; if (d > r) continue; const k = 1 - Math.max(0, d) / r; up.copy(o.p).normalize(); c.normalize().multiplyScalar(.6).addScaledVector(up, .9).multiplyScalar(pow * k * Math.min(1, 9 / o.m)); o.v.add(c); o.w.crossVectors(up, c).multiplyScalar(.5); wake(o); o.own = 1; }
}
export const tune = { it: 10, crowd: false, eyes: [], far: 72 }; // perf.js가 조절한다. eyes: 사람들 자리
export function step(dt, vents = []) {
  cons.length = 0;
  for (const o of bodies) {
    if (tune.eyes.length && !(o.on > 0) && !o.held && !o.rider) { // 아무도 안 보는 먼 물건은 멈춰 두었다가 가까이 가면 이어서 움직인다
      let d = 1e9; for (const e of tune.eyes) d = Math.min(d, e.distanceTo(o.p)); if (d > tune.far) { if (!o.sleep) { o.sleep = true; o.froze = true; } continue; } if (o.froze) { o.froze = false; wake(o); } }
    if (o.on > 0) { o.on = Math.max(0, o.on - dt); wake(o); } if (o.held) wake(o); if (o.sleep) continue;
    up.copy(o.p).normalize(); const alt = o.p.length() - R, gk = GRAV * grav(o.p), sp = spaceAt(o.p), thin = cfg.air ? Math.max(0, 1 - Math.max(0, alt - R * .39) / (R * .11)) : 0; // 풍선은 공기가 있어야 뜨고, 로켓은 우주에서도 민다
    F.set(0, 0, 0); a.set(0, 0, 0); let wet = 0;
    if (o.held === 'net') { o.touch = 0; continue; } // 다른 사람이 움직이는 중: net.js가 자리를 맞춘다
    if (!o.held) F.addScaledVector(up, -gk * o.m);
    for (const s of o.parts) {
      const t = TYPES[s.t]; ra.subVectors(s.wp, o.p);
      if (alt < 4) { const z = t.h[2] > 1 ? t.h[2] * .72 : 0; for (const k of z ? [-1, 1] : [0]) { // 긴 물건은 앞뒤를 따로 띄워야 물 위에서 바로 선다
        pt.set(0, 0, k * z).applyQuaternion(s.wq).add(s.wp); const f = Math.max(0, Math.min(1, (waterAt(pt) - pt.length()) / (z ? .7 : t.rad * .9) + .5)) * (z ? .5 : 1); if (!f) continue; wet += t.m * f; b.copy(up).multiplyScalar(Math.min(t.f, 12) * f * t.m * gk); F.add(b); rb.subVectors(pt, o.p); a.add(c.crossVectors(rb, b)); } }
      if (t.lift) { b.copy(up).multiplyScalar(o.on > 0 ? t.lift * thin : Math.min(t.lift * .3, .9 * gk * o.m * t.lift / o.lift) * (o.held ? 0 : 1)); F.add(b); a.add(c.crossVectors(ra, b)); }
      if (t.thrust && o.on > 0) { b.set(0, 0, 1).applyQuaternion(s.wq).multiplyScalar(t.thrust); F.add(b); a.add(c.crossVectors(ra, b)); }
    }
    for (const e of vents) if (alt < e.h + 6) { b.copy(e.dir).multiplyScalar(o.p.dot(e.dir)); if (o.p.dot(e.dir) > 0 && b.distanceTo(o.p) < e.r + .5) F.addScaledVector(up, o.m * GRAV * (o.m < 8 ? 1.7 : .7)); }
    o.wet = wet / o.m; o.v.addScaledVector(F, dt / o.m); o.w.addScaledVector(a.applyMatrix3(o.wi), dt);
    const fly = o.lift || o.on > 0, dl = Math.exp(-dt * (.08 + o.wet * 1.1 + (o.lift ? .35 : 0) + (o.on > 0 ? .3 : 0))), dw = Math.exp(-dt * (.5 + o.wet * 2.5 + (fly ? 1.8 : 0) + (o.rider ? 2 : 0))); o.v.multiplyScalar(dl); o.w.multiplyScalar(dw);
    if (fly || o.rider) { b.copy(o.seat ? AX[1] : AX[1]); if (o.seat) { b.applyQuaternion(o.seat.wq); o.w.addScaledVector(c.crossVectors(b, up), dt * (cfg.air ? 1 - sp : alt < 20 ? 1 : .1) * (o.rider ? b.dot(up) < .35 ? 17 : 5 : 2)); } }
    const vm = 40 + (alt > R * .5 ? 45 : 0); if (o.v.lengthSq() > vm * vm) o.v.setLength(vm); if (o.w.lengthSq() > 144) o.w.setLength(12);
  }
  const act = [], rest = []; for (const o of bodies) (o.sleep ? rest : act).push(o); const all = act.concat(rest); // 깨어 있는 것만 상대를 찾는다
  for (let i = 0; i < act.length; i++) { // 충돌 찾기
    const o = act[i];
    if (!o.sleep) for (const s of o.parts) { const t = TYPES[s.t], low = s.wp.length() - R - t.rad; nearBoxes.clear();
      for (const l of t.pts) { pt.copy(l).applyQuaternion(s.wq).add(s.wp); for (const B of boxesAt(pt)) nearBoxes.add(B); if (low > 62) continue; const d = R + heightAt(pt) - pt.length(); if (d > 0) { normalAt(pt, n); contact(o, null, pt, n, d * Math.max(.2, n.dot(b.copy(pt).normalize())), .75); } }
      if (o.held !== true) for (const B of nearBoxes) boxBox(o, s.box, t.pts, null, B, corners(B), .6); }
    for (let j = i + 1; j < all.length; j++) { const u = all[j]; if ((o.sleep && u.sleep) || o.held === true || u.held === true || o.noHit === u || u.noHit === o || o.p.distanceTo(u.p) > o.rad + u.rad) continue; const k0 = cons.length;
      for (const s of o.parts) for (const w of u.parts) if (s.wp.distanceTo(w.wp) < s.box.rad + w.box.rad) boxBox(o, s.box, TYPES[s.t].pts, u, w.box, TYPES[w.t].pts, .6);
      if (cons.length > k0) { if (o.sleep && (u.v.lengthSq() > .3 || u.held)) wake(o); if (u.sleep && (o.v.lengthSq() > .3 || o.held)) wake(u); } }
  }
  // 자는 물건은 움직이지 않는 벽처럼 다룬다
  for (const k of cons) { if (k.A.sleep && k.B) { const t = k.A; k.A = k.B; k.B = null; const r = k.ra; k.ra = k.rb; k.rb = r; k.n.negate(); } else if (k.B?.sleep) k.B = null; else continue; masses(k); }
  for (let it = 0; it < tune.it; it++) for (const k of cons) {
    if (k.A.sleep) continue; let vn = rel(k, vel).dot(k.n), j = (k.bias - vn) / k.m, o = k.jn; k.jn = Math.max(0, o + j); if (k.jn !== o) push(k, k.n, k.jn - o);
    const lim = k.mu * k.jn; o = k.j1; k.j1 = Math.max(-lim, Math.min(lim, o - rel(k, vel).dot(k.t1) / k.m1)); push(k, k.t1, k.j1 - o); o = k.j2; k.j2 = Math.max(-lim, Math.min(lim, o - rel(k, vel).dot(k.t2) / k.m2)); push(k, k.t2, k.j2 - o);
  }
  let hard = null; for (const k of cons) { k.A.touch = 1; if (k.B) k.B.touch = 1; if (k.v0 < -4 && (!hard || k.v0 * k.A.m < hard.v0 * hard.A.m)) hard = k; }
  if (hard) events.hit?.(ra.copy(hard.ra).add(hard.A.p), -hard.v0, hard.A);
  for (const o of bodies) { if (o.sleep) continue;
    o.p.addScaledVector(o.v, dt); const w = o.w.length(); if (w > 1e-5) o.q.premultiply(q1.setFromAxisAngle(a.copy(o.w).divideScalar(w), w * dt)).normalize();
    const g = R + heightAt(o.p); if (o.p.length() < g - 1) { o.p.setLength(g + o.rad); o.v.set(0, 0, 0); } place(o);
    if (o.v.lengthSq() < (tune.crowd ? .3 : .06) && o.w.lengthSq() < (tune.crowd ? .5 : .1) && (o.touch || o.wet) && !o.held && !o.rider) { if ((o.still += dt) > (tune.crowd ? .3 : .7)) { o.sleep = true; o.v.set(0, 0, 0); o.w.set(0, 0, 0); } } else o.still = 0; o.touch = 0;
  }
}
