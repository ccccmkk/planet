import test from 'node:test'; import assert from 'node:assert/strict';
import { Vector3 as V } from 'three';
import * as W from '../js/world.js'; import * as P from '../js/physics.js'; import * as L from '../js/player.js';
const { pl } = L, fwd = new V(0, 0, 1);
function go(s, inp, dirTo) { for (let i = 0; i < s * 60; i++) { const u = pl.p.clone().normalize(); if (dirTo) fwd.copy(dirTo).sub(pl.p); fwd.addScaledVector(u, -fwd.dot(u)).normalize(); const right = new V().crossVectors(fwd, u); const x = typeof inp === 'function' ? inp(i) : inp; L.update(1 / 60, { x: 0, y: 0, jump: false, held: false, fwd, right, ...x }); pl.ev.length = 0; P.step(1 / 60, W.VENTS); if (x?.stop?.()) return i; } }
const put = (d, up = .5) => { P.bodies.length = 0; pl.held = null; L.teleport(W.ground(d, up)); fwd.set(.3, .2, 1); }, alt = () => pl.p.length() - W.R - W.heightAt(pl.p);
test('서 있으면 안 미끄러진다', () => { put(W.near(W.PLACE.spawn, 1, 0)); go(1, {}); const p = pl.p.clone(); go(3, {}); assert.equal(pl.st, 'ground'); assert(pl.p.distanceTo(p) < .1, pl.p.distanceTo(p)); });
test('행성을 여러 방향으로 돌아도 땅을 안 뚫고 멈추지 않는다', () => { const r = W.rng(4); for (let k = 0; k < 6; k++) { put(W.PLACE.spawn, .6); fwd.set(r() - .5, 0, r() - .5); let far = 0, bad = 0; const o = pl.p.clone(); go(45, i => { far = Math.max(far, pl.p.distanceTo(o)); if (alt() < -.2) bad++; return { y: 1 }; }); assert(far > 45, k + ' far ' + far + ' ' + pl.st); assert(bad < 5, 'under ' + bad); } });
test('점프 높이: 길게 누르면 더 높다', () => { const H = held => { put(W.PLACE.spawn); go(.5, {}); let m = 0; const b = pl.p.length(); go(1.2, i => { m = Math.max(m, pl.p.length() - b); return { jump: i === 0, held: held && i < 40 }; }); return m; }; const lo = H(false), hi = H(true); assert(hi > 1.7 && hi < 3.2, hi); assert(lo < hi * .75, lo); });
test('등대탑을 맨손으로 꼭대기까지 오른다', () => { const c = W.STARS[0]; put(W.near(W.PLACE.tower, 7, 0)); let top = 0; go(60, i => { top = Math.max(top, pl.p.length()); return { y: 1, stop: () => pl.p.length() > c.length() - 1 }; }, c); assert(pl.p.length() > c.length() - 1.6, `top ${top} star ${c.length()} st ${pl.st}`); });
test('절벽도 오른다', () => { put(W.near(W.D(.72, .1, .72), 9, 0)); const t = W.ground(W.D(.72, .1, .72)); go(30, () => ({ y: 1, stop: () => pl.p.distanceTo(t) < 3 }), t); assert(pl.p.distanceTo(t) < 3.5, pl.st + pl.p.distanceTo(t)); });
test('활강하면 천천히 내려오며 멀리 간다', () => { put(W.PLACE.spawn, 25); go(.5, {}); const p = pl.p.clone(); let n = 0; go(12, i => ({ y: 1, jump: i === 0, stop: () => pl.st === 'ground' && ++n > 1 })); assert(pl.p.distanceTo(p) > 40, pl.p.distanceTo(p) + pl.st); });
test('바람을 타면 솟는다', () => { const v = W.VENTS[0]; put(v.dir, 3); let m = 0; go(5, i => { m = Math.max(m, pl.p.length() - W.R); return { jump: i === 12 || (i > 20 && pl.st === 'air' && i % 20 === 0) }; }); assert(m > 12, m); });
test('물에 뜬다', () => { let d; const r = W.rng(5); do d = W.D(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (W.heightAt(d) > -4); put(d, 8); go(6, {}); assert.equal(pl.st, 'swim'); assert(Math.abs(pl.p.length() - W.R) < .7, pl.p.length()); });
test('들고, 던지고, 붙인다', () => {
  put(W.PLACE.spawn); go(.5, {}); const d = pl.face.clone(), mk = (t, k) => P.makeBody([{ t, p: pl.p.clone().addScaledVector(d, k), q: W.frame(W.PLACE.spawn) }]); const o = mk('crate', 1.6); go(1, {}); const t = L.target(); assert.equal(t?.o, o); L.grab(t); go(1, {}); assert(o.p.distanceTo(pl.p) < 4 && o.p.length() > pl.p.length() - .3, 'held');
  pl.aim.copy(pl.face); L.toss(); const p = o.p.clone(); go(2.5, {}); assert(o.p.distanceTo(p) > 7, 'throw ' + o.p.distanceTo(p));
  P.bodies.length = 0; const x = mk('crate', 1.6), y = mk('plank', 3.4); go(1, {}); L.grab({ o: x, s: x.parts[0] }); go(1, {}); assert(L.stick(), 'stick'); assert.equal(P.bodies.length, 1); assert.equal(P.bodies[0].parts.length, 2);
});
test('나무를 뽑으면 통나무가 된다', () => { const T = W.TREES[3], n = W.boxes.length; put(T.dir); L.grab({ tree: T }); assert.equal(W.boxes.length, n - 1); assert.equal(P.bodies.length, 1); L.drop(); });
test('풍선+로켓+조종석 탈것이 난다', () => {
  put(W.PLACE.spawn, 1); const b = W.ground(W.PLACE.spawn, 2), q = W.frame(W.PLACE.spawn), at = (t, x, y, z) => ({ t, p: new V(x, y, z).applyQuaternion(q).add(b), q });
  const o = P.makeBody([at('plank', 0, 0, 0), at('seat', 0, .62, .3), at('rocket', 0, -.44, 0), at('balloon', 0, .77, -1)]); L.take(o.parts[1]); o.on = 8; const p = o.p.clone(); go(7, i => ({ y: -.15, x: i < 120 ? 0 : .4 })); assert(o.p.distanceTo(p) > 15, 'dist ' + o.p.distanceTo(p)); assert(o.p.length() < 125); const u = o.p.clone().normalize(); assert(new V(0, 1, 0).applyQuaternion(o.seat.wq).dot(u) > .5, 'flipped'); go(.1, { jump: true }); assert.notEqual(pl.st, 'seat');
});
