import test from 'node:test'; import assert from 'node:assert/strict';
import { Vector3 as V } from 'three';
import * as W from '../js/world.js'; import * as P from '../js/physics.js'; import * as H from '../js/player.js'; import * as TW from '../js/town.js'; 
const { pl } = H, v = () => TW.TOWNS.find(t => t.id === 'v'), rt = new V();
test('등불 마을: 부두에서 등대까지 골목으로 걸어 올라간다', () => {
  const l = TW.trail(); assert(l.length > 12, '길 ' + l.length); assert(l.at(-1).b - l[0].b > 12, '높이 ' + (l.at(-1).b - l[0].b));
  P.bodies.length = 0; H.teleport(TW.gate()); let i = 1, t = 0, stuck = 0; const fwd = new V(), to = new V(), at = [0];
  while (i < l.length && t < 240) { t += 1 / 60; const u = pl.p.clone().normalize(); to.copy(l[i].d).multiplyScalar(W.R + l[i].b).sub(pl.p); to.addScaledVector(u, -to.dot(u)); if (to.length() < .8) { at.push(t); i++; stuck = 0; continue; } fwd.copy(to).normalize(); stuck += 1 / 60; H.update(1 / 60, { x: 0, y: 1, jump: false, held: false, fwd, right: rt.crossVectors(fwd, u) }); pl.ev.length = 0; assert(stuck < 6, `${i}번째 칸에서 막힘 ${pl.st}`); }
  assert.equal(i, l.length); const s = TW.bowls(l); for (let k = 1; k < s.length; k++) { const need = at[Math.min(s[k].k, at.length - 1)] - at[s[k - 1].k]; assert(s[k].k > s[k - 1].k); assert(TW.limit(s, k) > need + 2, `${k}번 화로 시간 ${TW.limit(s, k)} 필요 ${need}`); }
});
test('집 짓기: 되돌리면 처음과 같고, 저장했다 불러오면 같다', () => {
  const d = W.near(W.PLACE.spawn, 14, 10), t = TW.makeTown('utest1', d, .3), n = W.boxesAt(W.ground(d, .3)).length, un = []; for (const [x, z, f] of [[0, 0, 1], [0, 0, 2], [1, 0, 3], [1, 0, 0], [0, 1, 8]]) un.push(TW.set(t, x, z, f)); TW.flush(); assert(W.boxesAt(W.ground(d, .3)).length > n); assert.equal(TW.get(t, 0, 0).f, 2);
  const p = JSON.parse(JSON.stringify(TW.pack())); for (const r of un.reverse()) TW.set(r.t, r.x, r.z, r.f); TW.flush(); assert.equal(t.cells.size, 0); assert.equal(W.boxesAt(W.ground(d, .3)).length, n, '충돌 상자가 남음');
  TW.TOWNS.splice(TW.TOWNS.indexOf(t), 1); TW.unpack(p); TW.flush(); const q = TW.TOWNS.find(t => t.id === 'utest1'); assert.equal(q.cells.size, 3); assert.equal(TW.get(q, 0, 1).f, 8); assert.equal(TW.get(q, 1, 0).k, 'road'); });
test('망가진 마을 저장은 무시한다', () => { const n = TW.TOWNS.length; for (const x of [null, 5, {}, [null], [5], ['v'], [['x', 0, {}]], [['x', [1, 2], { '0,0': 1 }]], [['x', [0, 0, 0, 0], { '0,0': 1 }]], [['v', 0, { a: 1, '999,0': 1, '0,0': 99, '29,29': -1 }]]]) { TW.unpack(x); TW.flush(); } assert.equal(TW.TOWNS.length, n); });
