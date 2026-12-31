// 우주선: 대기권을 끊김 없이 넘는다. 막대로 기수를 돌리고, 가속을 누르는 동안 나아가고, 착륙을 누르면 알아서 내려앉는다
import { Vector3 as V, Quaternion as Q, Matrix4 } from 'three';
import { R, pid, cfg, PLANETS, at, heightAt, normalAt, waterAt, spaceAt, busy } from './world.js';
import { pl, mode, contacts, drop } from './player.js';
export const SIZE = 1.15;
export const ship = { at: null, on: null, q: new Q(), landed: true, lift: 0, thr: 0, auto: null, bank: 0, tilt: 0 }; // at: 자리, on: 어느 별에 있나, auto: 'land'나 갈 별
const a = new V(), b = new V(), c = new V(), f = new V(), x = new V(), y = new V(), q = new Q(), m = new Matrix4(), say = (e, v) => pl.ev.push([e, v]);
const axes = () => { f.set(0, 0, 1).applyQuaternion(ship.q); y.set(0, 1, 0).applyQuaternion(ship.q); x.set(1, 0, 0).applyQuaternion(ship.q); }, floor = p => R + Math.max(heightAt(p), waterAt(p) - R) + SIZE - .1;
export function look(out, face, up) { a.copy(face).addScaledVector(up, -face.dot(up)); if (a.lengthSq() < 1e-4) a.set(up.y, up.z, -up.x).addScaledVector(up, -up.dot(a)); a.normalize(); b.crossVectors(up, a).normalize(); return out.setFromRotationMatrix(m.makeBasis(b, up, a)); }
export function park(p, face) { ship.at = p.clone(); ship.on = pid; ship.landed = true; ship.auto = null; const u = p.clone().normalize(); ship.at.setLength(floor(ship.at)); normalAt(ship.at, c); look(ship.q, face, heightAt(p) > 0 && c.dot(u) > .6 ? c.lerp(u, .4).normalize() : u); }
export const nearShip = () => ship.at && ship.on === pid && pl.st !== 'ship' && pl.st !== 'bike' && pl.st !== 'seat' && !pl.held && ship.at.distanceTo(pl.p) < 3.6;
export function board() { drop(); pl.st = 'ship'; pl.p.copy(ship.at); pl.v.set(0, 0, 0); pl.on = null; pl.pound = pl.dashT = 0; ship.landed = true; ship.thr = 0; ship.auto = null; say('board'); }
export function leave() { if (!ship.landed) return false; ship.at = pl.p.clone(); ship.on = pid; axes(); pl.st = 'air'; pl.air = 0; pl.v.copy(x).multiplyScalar(3.4).addScaledVector(pl.up, 6.5); pl.p.addScaledVector(pl.up, .8); pl.face.copy(f); say('jump'); return true; }
export const alt = () => pl.p.length() - R;
export function closest(p) { // 어느 별에 가장 가까운가
  let id = pid, d = p.length() - R; for (const k in PLANETS) if (k !== pid) { const h = a.copy(at(pid)).add(p).sub(at(k)).length() - PLANETS[k].R; if (h < d) { d = h; id = k; } } return { id, d };
}
export const toward = (id, out) => out.copy(at(id)).sub(at(pid)); // 지금 별에서 본 다른 별의 자리
function steer(to, rate) { axes(); const an = Math.acos(Math.max(-1, Math.min(1, f.dot(to)))); if (an < 1e-3) return 0; c.crossVectors(f, to); if (c.lengthSq() < 1e-6) c.copy(y); ship.q.premultiply(q.setFromAxisAngle(c.normalize(), Math.min(an, rate))).normalize(); return an; }
mode.ship = (dt, inp) => {
  const u = pl.up, h0 = alt(), sp = spaceAt(pl.p), near = closest(pl.p).d, go = inp.held; pl.moving = 0; axes();
  if (ship.landed) { pl.v.set(0, 0, 0); ship.bank *= .9; ship.tilt *= .9; if (inp.jump || ship.auto && ship.auto !== 'land') { ship.landed = false; ship.lift = 1.25; ship.thr = 0; say('liftoff'); } pl.face.copy(f).addScaledVector(u, -f.dot(u)).normalize(); ship.at.copy(pl.p); return; }
  const man = Math.hypot(inp.x, inp.y) > .35; if (man && ship.auto) { say('manual'); ship.auto = null; }
  if (ship.auto === 'land') { // 아래로 곧게. 바닥이 가까우면 천천히
    const h = pl.p.length() - floor(pl.p); look(q, f, u); ship.q.slerp(q.clone(), 1 - Math.exp(-dt * 3)); pl.v.lerp(b.copy(u).multiplyScalar(-Math.max(1.6, Math.min(34, h * 1.1))), 1 - Math.exp(-dt * 3.5)); ship.bank *= 1 - dt * 3; ship.tilt *= 1 - dt * 3;
    if (h < .12) { if (cfg.sea === 'lava' && heightAt(pl.p) < .3) { ship.auto = null; ship.lift = 1; say('nolava'); } else { ship.landed = true; ship.auto = null; park(pl.p, f); pl.p.copy(ship.at); say('landed'); return; } }
  } else {
    let turnX = inp.x, turnY = inp.y, push = go; if (ship.auto) { const id = ship.auto, d = toward(id, new V()).sub(pl.p), gap = d.length() - PLANETS[id].R; push = true; turnX = turnY = 0;
      if (gap < Math.max(34, PLANETS[id].R * .45) && id === pid) { ship.auto = null; say('arrive', id); } else { d.normalize(); if (id !== pid && h0 < R * 1.5 && d.dot(u) < .55) { d.addScaledVector(u, -d.dot(u)).normalize().multiplyScalar(.25 + h0 / R * .8).add(u).normalize(); } const x0 = x.clone(), e = steer(d, dt * 1.5); ship.bank += (-Math.max(-.7, Math.min(.7, c.dot(y) * e * 1.4)) - ship.bank) * dt * 3; if (e > .7) push = false; } }
    else { ship.q.premultiply(q.setFromAxisAngle(y, -turnX * dt * 1.55)).premultiply(q.setFromAxisAngle(x, -turnY * dt * 1.25)).normalize(); ship.bank += (turnX * .75 - ship.bank) * Math.min(1, dt * 4); ship.tilt += (-turnY * .22 - ship.tilt) * Math.min(1, dt * 4); }
    axes(); const lv = 1 - sp; if (lv > .02 && !ship.auto) ship.q.premultiply(q.setFromAxisAngle(f, -x.dot(u) * (y.dot(u) < 0 ? -1 : 1) * lv * dt * 2.4)).normalize(); // 별 가까이에서는 저절로 수평을 찾는다
    const top = Math.max(17, Math.min(165, 17 + near * .56)), want = inp.dash ? top * 1.75 : push ? top : 0; if (near > 1500 && pl.v.dot(u) > 0) pl.v.addScaledVector(u, -pl.v.dot(u) * Math.min(1, dt * 6)); ship.thr += (want - ship.thr) * (1 - Math.exp(-dt * (want > ship.thr ? 1.5 : 2.6))); axes(); pl.v.lerp(b.copy(f).multiplyScalar(ship.thr), 1 - Math.exp(-dt * 4)); if (ship.lift > 0) { ship.lift -= dt; pl.v.addScaledVector(u, dt * 34); if (f.dot(u) < .3) ship.q.premultiply(q.setFromAxisAngle(x, -dt * .32)).normalize(); }
  }
  const n = Math.max(1, Math.ceil(pl.v.length() * dt / .8)); for (let i = 0; i < n; i++) {
    if (busy.on && near < 70 && closest(pl.p).id !== pid) { pl.v.multiplyScalar(.5); break; } pl.p.addScaledVector(pl.v, dt / n); const al = alt(); if (busy.on) { if (al < R * .5) pl.p.setLength(R * 1.5); continue; } if (al > 72) continue;
    let hit = 0; const bump = (nn, pen) => { pl.p.addScaledVector(nn, pen); const vn = pl.v.dot(nn); if (vn < 0) { hit = Math.max(hit, -vn); pl.v.addScaledVector(nn, -vn * 1.35); } }; for (const o of contacts(pl.p, SIZE)) bump(o.n, o.d < 0 ? -o.d + SIZE : SIZE - o.d); a.copy(pl.p).normalize(); const fl = floor(pl.p); if (pl.p.length() < fl) bump(a.clone(), fl - pl.p.length());
    if (hit > 9) { say('crash', hit); ship.thr *= .35; } if (hit > 0 && ship.auto !== 'land') { axes(); a.copy(pl.p).normalize(); if (f.dot(a) < .25) ship.q.premultiply(q.setFromAxisAngle(x, -dt * 2.2)).normalize(); }
  }
  pl.face.copy(f).addScaledVector(u, -f.dot(u)); if (pl.face.lengthSq() < 1e-4) pl.face.copy(y); pl.face.normalize(); ship.at.copy(pl.p); ship.on = pid;
};
