import test from 'node:test'; import assert from 'node:assert/strict';
import { Vector3 as V, Quaternion as Q } from 'three';
import * as W from '../js/world.js'; import * as P from '../js/physics.js';
const S = W.PLACE.spawn, run = (s, f) => { for (let i = 0; i < s * 60; i++) { f?.(i); P.step(1 / 60, W.VENTS); } };
const drop = (t, x, z, up = 1, q = W.frame(S)) => { const d = W.near(S, x, z); return P.makeBody([{ t, p: W.ground(d, up), q }]); };
const clear = () => { while (P.bodies.length) P.bodies.pop(); }, alt = o => o.p.length() - W.R - W.heightAt(o.p);
const join = (list) => { const base = W.ground(S, 3), q = W.frame(S); return P.makeBody(list.map(([t, x, y, z, r]) => ({ t, p: new V(x, y, z).applyQuaternion(q).add(base), q: r ? q.clone().multiply(r) : q }))); };
test('높이 격자: 이음새에서도 이어지고 접점이 땅과 맞는다', () => {
  const r = W.rng(3), n = new V(); for (let i = 0; i < 3000; i++) { const d = W.D(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1), h = W.heightAt(d); assert(Number.isFinite(h)); W.normalAt(d, n); if (n.dot(d) < .9) continue; const o = []; W.touchTerrain(d.clone().multiplyScalar(W.R + h + .4), .55, o); assert(o.length, 'no contact'); assert(Math.min(...o.map(k => k.d)) < .42); }
});
test('모든 종류가 땅에 떨어져 멈추고 잠든다', () => { for (const t of ['crate', 'log', 'plank', 'rock', 'rocket', 'seat']) { clear(); const o = drop(t, 2, 2, 3); run(6); assert(o.sleep, t + ' awake v=' + o.v.length()); assert(alt(o) > .05 && alt(o) < 1.2, t + alt(o)); } });
test('상자 탑이 안 무너진다', () => { clear(); const a = drop('crate', 0, 0, .7), b = drop('crate', 0, 0, 1.95), c = drop('crate', 0, 0, 3.2); run(6); assert(alt(c) > 2.6, alt(c)); assert(alt(b) > 1.4); });
test('통나무는 뜨고 바위는 가라앉는다', () => { clear(); let d; const r = W.rng(5); do d = W.D(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (W.heightAt(d) > -4); const l = P.makeBody([{ t: 'log', p: d.clone().multiplyScalar(W.R + 2), q: W.frame(d) }]), k = P.makeBody([{ t: 'rock', p: W.near(d, 4, 0).multiplyScalar(W.R + 2), q: W.frame(d) }]); run(8); assert(Math.abs(l.p.length() - W.R) < .6, l.p.length()); assert(k.p.length() < W.R - 1.5); });
test('풍선은 켜야 상자를 띄우고, 하늘 높이에서 멈춘다', () => { clear(); const o = join([['crate', 0, 0, 0], ['balloon', 0, 1.24, 0]]); run(4); assert(alt(o) < 2, alt(o)); o.on = 99; P.wake(o); run(40); const h = o.p.length() - W.R; assert(h > 50 && h < 110, h); });
test('로켓은 켜야 민다', () => { clear(); const o = join([['plank', 0, 0, 0], ['rocket', 0, .45, 0]]); run(3); const p = o.p.clone(); run(1); assert(o.p.distanceTo(p) < .3); o.on = 4; P.wake(o); run(2); assert(o.p.distanceTo(p) > 4, o.p.distanceTo(p)); });
test('붙이면 면끼리 맞고, 떼면 나뉜다', () => {
  clear(); const a = drop('crate', 0, 0, .65), b = drop('plank', 0.2, .1, 1.7, W.frame(S, .3)); const s = P.snap(b); assert(s); const m = a.m + b.m, o = P.glue(b, s); assert.equal(P.bodies.length, 1); assert.equal(o.parts.length, 2); assert(Math.abs(o.m - m) < 1e-6); const g = o.parts[0].wp.distanceTo(o.parts[1].wp); assert(g > .7 && g < 1.3, g); run(3); assert(o.sleep);
  P.splitOff(o, o.parts[1]); assert.equal(P.bodies.length, 2);
  clear(); const c3 = join([['crate', -1.2, 0, 0], ['crate', 0, 0, 0], ['crate', 1.2, 0, 0]]); P.splitOff(c3, c3.parts[1]); assert.equal(P.bodies.length, 3);
});
test('마구 던져도 값이 깨지거나 땅속으로 사라지지 않는다', () => { clear(); const r = W.rng(9), T = Object.keys(P.TYPES); for (let i = 0; i < 40; i++) drop(T[i % 7], (r() - .5) * 8, (r() - .5) * 8, 2 + i * .7); run(10, i => { if (i % 90 === 0) for (const o of P.bodies) P.impulse(o, new V(r() - .5, r() - .5, r() - .5).multiplyScalar(o.m * 30), o.p); }); for (const o of P.bodies) { assert(Number.isFinite(o.p.x)); assert(alt(o) > -.6, alt(o)); assert(o.p.length() < W.R + 110); } });
