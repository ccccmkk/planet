// 조립 보조: 붙을 자리를 먼저 보여 주고, 자리 바꾸기와 90도 돌리기, 화면 눌러 고르기, 완성품 꺼내기
import { Vector3 as V, Quaternion as Q } from 'three';
import { bodies, siteAt, fits, square, glue, makeBody, splitOff, removeBody, TYPES } from './physics.js';
import { pl } from './player.js';
const a = new V(), q = new Q(), AX = [new V(1, 0, 0), new V(0, 1, 0), new V(0, 0, 1)];
export let cur = null; // { t, u, ax, sg, off, rq, man, site }
export let mirror = true; export const setMirror = v => { mirror = v; };
// 대칭: 중심 부품(의자가 있으면 의자, 없으면 처음 부품)의 왼쪽과 오른쪽을 뒤집은 자리
const core = t => t.parts.find(p => p.t === 'seat') || t.parts[0], m1 = new V(), mq = new Q();
export function twin(o, x) { // 반대편 자리. 가운데 붙는 물건이거나 자리가 없으면 null
  if (!mirror || !x || o.parts.length > 1 || o.parts[0].t === 'mong') return null; const c = core(x.t), i = mq.copy(c.wq).invert(), l = m1.subVectors(x.p, c.wp).applyQuaternion(i); if (Math.abs(l.x) < .2) return null; const q0 = i.clone().multiply(x.q), p = new V(-l.x, l.y, l.z).applyQuaternion(c.wq).add(c.wp), w = new Q(q0.x, -q0.y, -q0.z, q0.w).premultiply(c.wq);
  const r = { t: x.t, s: x.s, u: x.u, p, q: w, free: true }; return fits(o, x.s, x.t, r) && p.distanceTo(x.p) > .4 && !clash(o.parts[0].t, x, r) ? r : null;
}
const clash = (t, x, y) => { const h = TYPES[t].h, d = m1.subVectors(y.p, x.p).applyQuaternion(mq.copy(x.q).invert()); return Math.abs(d.x) < h[0] * 2 - .07 && Math.abs(d.y) < h[1] * 2 - .07 && Math.abs(d.z) < h[2] * 2 - .07; };
const grip = o => o.parts.includes(pl.part) ? pl.part : o.parts[0];
const has = (t, u) => bodies.includes(t) && t.parts.includes(u) && t !== pl.held;
const relRot = (u, wq) => square(q.copy(u.wq).invert().multiply(wq));
export function update() {
  const o = pl.held; if (!o) { cur = null; return null; } const s = grip(o); if (cur && !has(cur.t, cur.u)) cur = null;
  if (cur?.man) { cur.site = siteAt(o, s, cur.t, cur.u, cur.ax, cur.sg, cur.rq, cur.off); if (cur.u.wp.distanceTo(pl.p) > 11) cur = null; }
  else { // 자동: 든 물건에서 가장 가까운 빈 자리. 조금 더 가까운 곳이 생겼다고 바로 옮기지 않는다
    let best = null, bs = 3.4; for (const t of bodies) { if (t === o || t.held || t.p.distanceTo(o.p) > t.rad + o.rad + 3.5 || t.parts[0].t === 'mong') continue; for (const u of t.parts) { if (u.wp.distanceTo(s.wp) > 5.5) continue; const rq = relRot(u, cur?.t === t ? cur.site.q : s.wq); for (let f = 0; f < 6; f++) { const x = siteAt(o, s, t, u, f >> 1, f & 1 ? -1 : 1, rq); if (!x.free) continue; const same = cur && cur.u === u && cur.ax === f >> 1 && cur.sg === (f & 1 ? -1 : 1), d = x.p.distanceTo(s.wp) - (same ? .55 : 0) + (x.p.length() < u.wp.length() - .3 ? .9 : 0); if (d < bs) { bs = d; best = { t, u, ax: f >> 1, sg: f & 1 ? -1 : 1, rq, site: x }; } } } } cur = best; }
  if (cur) cur.twin = cur.site.free ? twin(o, cur.site) : null; return cur && cur.site.free ? cur.site : null;
}
export const clear = () => { cur = undo = null; };
export function cycle() { // 다음 빈 자리
  const o = pl.held; if (!o || !cur) return false; const s = grip(o), l = []; for (const u of [cur.u, ...cur.t.parts.filter(x => x !== cur.u).sort((x, y) => x.wp.distanceTo(cur.u.wp) - y.wp.distanceTo(cur.u.wp))]) { const rq = relRot(u, cur.site.q), up = AX.map(x => a.copy(x).applyQuaternion(u.wq).dot(pl.up)), order = [0, 1, 2, 3, 4, 5].sort((i, j) => up[j >> 1] * (j & 1 ? -1 : 1) - up[i >> 1] * (i & 1 ? -1 : 1)); for (const f of order) { const x = siteAt(o, s, cur.t, u, f >> 1, f & 1 ? -1 : 1, rq); if (x.free) l.push({ t: cur.t, u, ax: f >> 1, sg: f & 1 ? -1 : 1, rq, site: x, man: true }); } }
  if (!l.length) return false; const i = l.findIndex(x => x.u === cur.u && x.ax === cur.ax && x.sg === cur.sg); cur = l[(i + 1) % l.length]; return true;
}
export function turn(flip, fwd) { // 붙을 자리에서 90도씩
  if (!cur) return false; const n = flip ? a.crossVectors(pl.up, fwd).normalize() : a.copy(pl.up); n.applyQuaternion(q.copy(cur.u.wq).invert()); const v = [n.x, n.y, n.z], k = [0, 1, 2].sort((i, j) => Math.abs(v[j]) - Math.abs(v[i]))[0]; cur.rq = new Q().setFromAxisAngle(AX[k], Math.PI / 2 * Math.sign(v[k])).multiply(cur.rq); cur.man = true; cur.site = siteAt(pl.held, grip(pl.held), cur.t, cur.u, cur.ax, cur.sg, cur.rq, cur.off); return true;
}
export function pick(t, u, p, n) { // 화면에서 누른 면에
  const o = pl.held; if (!o || t === o || t.held) return false; const i = q.copy(u.wq).invert(), l = n.clone().applyQuaternion(i), v = [l.x, l.y, l.z], ax = [0, 1, 2].sort((x, y) => Math.abs(v[y]) - Math.abs(v[x]))[0], h = p.clone().sub(u.wp).applyQuaternion(i), s = grip(o), rq = relRot(u, cur?.t === t ? cur.site.q : s.wq); cur = { t, u, ax, sg: Math.sign(v[ax]) || 1, off: [h.x, h.y, h.z], rq, man: true }; cur.site = siteAt(o, s, t, u, ax, cur.sg, rq, cur.off); return true;
}
export let undo = null;
export function attach() {
  const o = pl.held, x = cur?.site; if (!o || !x || !x.free) return null; const s = x.s, W = twin(o, x), from = o.parts.map(k => [k, k.wp.clone(), k.wq.clone()]); pl.held = null; o.held = false; o.noHit = null; const t = glue(o, x); t.held = false; const made = [s]; if (W) { const w = W, n = makeBody([{ t: s.t, p: w.p, q: w.q }]); const k = n.parts[0]; glue(n, { ...w, t, s: k }); k.fp = from[0][1].clone(); k.fq = from[0][2].clone(); k.ft = 1; made.push(k); } for (const [k, p, r] of from) { k.fp = p; k.fq = r; k.ft = 1; } undo = { t, s, made, at: performance.now() }; cur = null; return { body: t, p: x.p };
}
export function back() { // 방금 붙인 것을 떼어 돌려준다. 대칭으로 같이 붙은 짝은 치운다
  const at = undo.made.map(s => [s.t, s.wp.clone()]), cut = ([t, p]) => { let o = null, s = null, d = 1; for (const b of bodies) for (const x of b.parts) if (x.t === t && x.wp.distanceTo(p) < d) { d = x.wp.distanceTo(p); o = b; s = x; } return splitOff(o, s); };
  for (const x of at.slice(1)) removeBody(cut(x)); return cut(at[0]);
}
export const canUndo = () => undo && !pl.held && performance.now() - undo.at < 7000 && bodies.includes(undo.t) && undo.t.parts.length > 1 && undo.t.parts.includes(undo.s);
// 완성품: [종류, x, y, z] (y가 위, z가 앞)
export const KITS = {
  raft: { name: '뗏목', icon: 'log', l: [['log', -1.14, 0, 0], ['log', -.38, 0, 0], ['log', .38, 0, 0], ['log', 1.14, 0, 0], ['plank', -.95, .5, 0], ['plank', .95, .5, 0], ['seat', 0, 1.12, .55], ['rocket', -.6, .94, -.8], ['rocket', .6, .94, -.8]] },
  plane: { name: '비행기', icon: 'balloon', l: [['plank', 0, 0, 0], ['plank', -1.89, 0, 0], ['plank', 1.89, 0, 0], ['seat', 0, .62, .3], ['rocket', 0, -.44, -.2], ['balloon', -1.89, .77, 0], ['balloon', 1.89, .77, 0]] },
  sled: { name: '로켓 썰매', icon: 'rocket', l: [['plank', 0, 0, 0], ['seat', 0, .62, .35], ['rocket', 0, .44, -.75]] },
};
export function kit(k, base, rot) { return makeBody(KITS[k].l.map(([t, x, y, z]) => ({ t, p: new V(x, y, z).applyQuaternion(rot).add(base), q: rot }))); }
// 화면에서 쏜 선에 맞는 부품
export function hit(from, dir, far = 60, skip = null) {
  let best = null; const o = new V(), d = new V(); for (const b of bodies) { if (b === skip) continue; for (const s of b.parts) { const h = TYPES[s.t].hv, i = s.box.iq; o.subVectors(from, s.wp).applyQuaternion(i); d.copy(dir).applyQuaternion(i); let t0 = 0, t1 = best ? best.d : far, ax = -1, sg = 1; for (const [k, c] of [['x', 0], ['y', 1], ['z', 2]]) { const e = h[k] + .12; if (Math.abs(d[k]) < 1e-6) { if (Math.abs(o[k]) > e) { t0 = 1e9; break; } continue; } let n = (-e - o[k]) / d[k], f = (e - o[k]) / d[k], g = -1; if (n > f) { [n, f] = [f, n]; g = 1; } if (n > t0) { t0 = n; ax = c; sg = g; } t1 = Math.min(t1, f); } if (t0 > t1 || ax < 0) continue; best = { d: t0, o: b, s, p: from.clone().addScaledVector(dir, t0), n: AX[ax].clone().multiplyScalar(sg).applyQuaternion(s.wq) }; } } return best;
}
