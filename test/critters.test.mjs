import test from 'node:test'; import assert from 'node:assert/strict';
import { Vector3 as V } from 'three';
import * as W from '../js/world.js'; import * as P from '../js/physics.js'; import { think } from '../js/critters.js';
const S = W.PLACE.spawn, set = () => { P.bodies.length = 0; for (let i = 0; i < 4; i++) P.makeBody([{ t: 'mong', p: W.ground(W.near(S, i * 1.2, 0), .5), q: W.frame(S) }]); };
const mid = () => P.bodies.reduce((a, o) => a.add(o.p), new V()).divideScalar(P.bodies.length);
test('몽실이: 달려오면 도망가고, 가만히 있으면 다가온다', () => {
  set(); const pl = { p: W.ground(W.near(S, 2, 3), .5), v: new V(12, 0, 0), moving: 1, st: 'ground' }; const d0 = mid().distanceTo(pl.p); for (let i = 0; i < 180; i++) { think(1 / 60, pl, false, () => {}); P.step(1 / 60); } const d1 = mid().distanceTo(pl.p); assert(d1 > d0 + 2, d0 + ' ' + d1);
  set(); Object.assign(pl, { v: new V(), moving: 0, p: W.ground(W.near(S, 2, 8), .5) }); const e0 = mid().distanceTo(pl.p); for (let i = 0; i < 900; i++) { think(1 / 60, pl, false, () => {}); P.step(1 / 60); } assert(mid().distanceTo(pl.p) < e0 - 2, e0 + ' ' + mid().distanceTo(pl.p)); for (const o of P.bodies) assert(new V(0, 1, 0).applyQuaternion(o.q).dot(o.p.clone().normalize()) > .5, '넘어짐');
});
