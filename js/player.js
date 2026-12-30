// 주인공 움직임: 걷기, 벽 타기, 활강, 헤엄, 들기, 조종
import { Vector3 as V, Quaternion as Q, Matrix4 } from 'three';
import { R, heightAt, touchTerrain, touchBox, boxesAt, frame, ground, PLACE, removeBox, addBox, VENTS } from './world.js';
import { bodies, TYPES, impulse, pointVel, makeBody, snap, glue, splitOff, removeBody, wakeNear, wake } from './physics.js';
export const RAD = .5, STEEP = .62;
const a = new V(), b = new V(), c = new V(), T = new V(), wish = new V(), q = new Q(), m4 = new Matrix4();
export const pl = {
  p: ground(PLACE.spawn, RAD), v: new V(), up: PLACE.spawn.clone(), face: new V(0, 0, 1), st: 'air', // ground air climb glide swim seat
  n: new V(), coy: 0, buf: 0, wallT: 0, noClimb: 0, cut: false, on: null, held: null, hq: new Q(), seat: null, moving: 0, land: 0, climbDir: 0, air: 0, aim: new V(0, 0, 1), ev: [],
};
const say = (e, x) => pl.ev.push([e, x]);
function contacts(p, r) {
  const o = []; if (p.length() - R < 27) touchTerrain(p, r, o); for (const B of boxesAt(p)) touchBox(p, r, B, o);
  for (const k of bodies) if (k !== pl.held && k.p.distanceTo(p) < k.rad + r) for (const s of k.parts) touchBox(p, r, s.box, o, k); return o;
}
const flat = (v, n) => v.addScaledVector(n, -v.dot(n));
export function teleport(p) { pl.p.copy(p); pl.v.set(0, 0, 0); pl.st = 'air'; pl.on = null; }

export function update(dt, inp) {
  const u = pl.up.copy(pl.p).normalize(); pl.coy -= dt; pl.buf -= dt; pl.noClimb -= dt; pl.air += dt; if (inp.jump) pl.buf = .13;
  flat(pl.face, u); if (pl.face.lengthSq() < 1e-4) pl.face.copy(inp.fwd); flat(pl.face, u).normalize();
  wish.set(0, 0, 0).addScaledVector(inp.fwd, inp.y).addScaledVector(inp.right, inp.x); flat(wish, u); const mag = Math.min(1, Math.hypot(inp.x, inp.y)); if (mag > .05) wish.setLength(mag); else wish.set(0, 0, 0); pl.moving = mag > .05 ? mag : 0;
  if (pl.st === 'seat') return seated(dt, inp);
  if (pl.st === 'climb') climb(dt, inp); else walk(dt, inp);
  pl.up.copy(pl.p).normalize(); const g = R + heightAt(pl.p); if (pl.p.length() < g - .1) { pl.p.setLength(g + RAD); if (pl.v.dot(pl.up) < 0) flat(pl.v, pl.up); }
  hold(dt, inp);
}
function turn(d, k) { if (d.lengthSq() < 1e-4) return; a.copy(d).normalize(); if (pl.face.dot(a) < -.98) pl.face.addScaledVector(b.crossVectors(pl.up, a), .3); pl.face.lerp(a, k).normalize(); }
function walk(dt, inp) {
  const u = pl.up, G = pl.st === 'ground', gl = pl.st === 'glide'; let vy = pl.v.dot(u); const h = c.copy(pl.v).addScaledVector(u, -vy), base = T.set(0, 0, 0); if (G && pl.on) pointVel(pl.on, pl.p, base);
  const depth = R - (pl.p.length() - .1), swim = depth > 0 && heightAt(pl.p) < -.55; if (swim && pl.st !== 'swim') { if (vy < -3) say('splash', -vy); pl.st = 'swim'; }
  if (pl.st === 'swim' && !swim && depth < -.25) pl.st = 'air';
  // 옆으로: 땅에서는 바로, 공중에서는 조금 둔하게 (먼저 움직이고 연출은 나중에)
  const top = pl.st === 'swim' ? 4.2 : gl ? 11 : pl.held ? 6 : 7.6, acc = G ? 62 : gl ? 13 : pl.st === 'swim' ? 16 : 26; const bh = flat(b.copy(base), u); h.sub(bh);
  if (gl) { a.copy(pl.face).multiplyScalar(pl.moving ? top : 7.5); if (pl.moving) { turn(wish, 1 - Math.exp(-dt * 3.2)); a.copy(pl.face).multiplyScalar(top); } } else a.copy(wish).multiplyScalar(top);
  const need = a.sub(h), nl = need.length(), s = acc * dt * (pl.moving || G || gl ? 1 : .35); h.addScaledVector(need, nl > s ? s / nl : 1).add(bh);
  if (!gl && pl.moving && !(pl.held && inp.aiming)) turn(wish, 1 - Math.exp(-dt * 16));
  // 위아래
  if (pl.st === 'swim') { vy += (Math.max(-3, Math.min(3, (depth - .12) * 9)) - vy) * Math.min(1, dt * 7); if (pl.buf > 0) { vy = 7.5; pl.buf = 0; pl.st = 'air'; say('splash', 3); } }
  else {
    const g = gl ? 9 : Math.abs(vy) < 1.6 && inp.held ? 11 : 24; vy -= g * dt; if (gl) vy = Math.max(vy, -2.3); else vy = Math.max(vy, -34);
    if (pl.cut && vy > 0 && !inp.held) { vy *= .5; pl.cut = false; }
    for (const w of VENTS) { const al = pl.p.length() - R; if (al < w.h + 5 && pl.p.dot(w.dir) > 0 && a.copy(w.dir).multiplyScalar(pl.p.dot(w.dir)).distanceTo(pl.p) < w.r + (gl ? .8 : 0)) { vy += (gl ? 42 : 26) * dt * Math.max(0, 1 - Math.max(0, al - w.h) / 5); vy = Math.min(vy, gl ? 12 : 8); pl.lift = 1; } }
    if (pl.buf > 0) {
      if (pl.coy > 0) { vy = 9.4 + Math.max(0, base.dot(u)) * .6; pl.buf = 0; pl.coy = 0; pl.cut = true; pl.st = 'air'; pl.air = 0; pl.on = null; say('jump'); }
      else if (gl) { pl.st = 'air'; pl.buf = 0; say('fold'); } else if (inp.jump && pl.air > .16) { pl.st = 'glide'; pl.buf = 0; pl.cut = false; vy = Math.max(vy, -2); say('glide'); }
    }
  }
  pl.v.copy(h).addScaledVector(u, vy); if (G && pl.st === 'ground') pl.v.addScaledVector(pl.n, -1.2);
  const sp = pl.v.length() * dt, k = Math.max(1, Math.ceil(sp / .3)); let gr = null, wall = null; const fall = -vy;
  for (let i = 0; i < k; i++) {
    pl.p.addScaledVector(pl.v, dt / k);
    for (let it = 0; it < 3; it++) { const cs = contacts(pl.p, RAD).sort((x, y) => x.d - y.d); if (!cs.length) break;
      for (const o of cs) { const now = a.subVectors(pl.p, o.p).dot(o.n), pen = RAD - now; if (o.d >= 0 && pen < .001) { note(o); continue; } pl.p.addScaledVector(o.n, o.d < 0 ? -o.d + RAD : pen); note(o); const bv = o.body ? pointVel(o.body, o.p, b) : b.set(0, 0, 0), vn = pl.v.dot(o.n) - bv.dot(o.n); if (vn < 0) { pl.v.addScaledVector(o.n, -vn); if (o.body && !o.body.held && it === 0) { const up = o.n.dot(u); impulse(o.body, b.copy(o.n).multiplyScalar(Math.max(vn, -8) * (up > .5 ? .5 : .9)), o.p); } } } }
    const hd = b.copy(pl.p).addScaledVector(u, .75).clone(); for (const o of contacts(hd, .36)) if (o.d < .36) { const push = o.d < 0 ? -o.d : .36 - o.d; if (o.n.dot(u) < .5) { pl.p.addScaledVector(o.n, push); const vn = pl.v.dot(o.n); if (vn < 0) pl.v.addScaledVector(o.n, -vn); } }
  }
  function note(o) { const e = o.n.dot(u); if (e > STEEP) { if (!gr || e > gr.n.dot(u)) gr = o; } else if (e > -.35 && (!wall || wish.dot(o.n) < wish.dot(wall.n))) wall = o; }
  if (pl.st === 'swim') { pl.on = null; pl.coy = -1; }
  else if (gr && pl.v.dot(u) - (gr.body ? pointVel(gr.body, pl.p, b).dot(u) : 0) < 3) {
    if (!G) { if (pl.st === 'glide') say('fold'); pl.land = Math.min(1, fall / 16); say('land', fall); } pl.st = 'ground'; pl.n.copy(gr.n); pl.coy = .12; pl.on = gr.body; if (pl.on) wake(pl.on); pl.air = 0;
  } else if (G) { // 내리막에서 튀지 않게 붙잡기
    const s = pl.v.dot(u) < 2 && contacts(b.copy(pl.p).addScaledVector(u, -.35).clone(), RAD).find(o => o.n.dot(u) > STEEP); if (s && s.d > 0 && !pl.on) { pl.p.addScaledVector(u, -Math.min(.35, Math.max(0, .33 - (RAD - s.d)))); pl.n.copy(s.n); pl.coy = .12; } else { pl.st = 'air'; pl.on = null; pl.air = Math.max(pl.air, 0); }
  }
  if (pl.st !== 'glide' && pl.st !== 'swim' || wall) { // 벽으로 계속 밀면 기어오른다
    const push = wall && pl.moving ? -wish.dot(flat(a.copy(wall.n), u).normalize()) : 0;
    if (push > .5 && !pl.held && pl.noClimb <= 0 && !(wall.body && wall.body.m < 3)) { pl.wallT += dt; const top = !wall.box || c.copy(pl.p).addScaledVector(u, -.1).sub(wall.box.c).dot(u) < tall(wall.box, u); if (top && pl.wallT > (wall.body ? .3 : pl.st === 'ground' ? .14 : .03)) { pl.st = 'climb'; pl.wallT = 0; pl.n.copy(wall.n); pl.on = wall.body; pl.v.set(0, 0, 0); say('grip'); } } else pl.wallT = 0;
  }
}
const tall = (B, u) => Math.abs(b.set(1, 0, 0).applyQuaternion(B.q).dot(u)) * B.h.x + Math.abs(b.set(0, 1, 0).applyQuaternion(B.q).dot(u)) * B.h.y + Math.abs(b.set(0, 0, 1).applyQuaternion(B.q).dot(u)) * B.h.z;
function climb(dt, inp) {
  if (inp.jump) pl.vault = null;
  const u = pl.up, n = pl.n, wu = flat(a.copy(u), n).normalize().clone(), side = new V().crossVectors(wu, n).normalize(); // 벽을 마주 본 사람의 오른쪽
  const sx = inp.right.dot(side) < -.3 ? -1 : 1, my = inp.y, mx = inp.x * sx; pl.climbDir = Math.hypot(mx, my) > .1 ? 1 : 0;
  if (pl.on) { pointVel(pl.on, pl.p, T); pl.p.addScaledVector(T, dt); wake(pl.on); }
  if (pl.buf > 0) { pl.buf = 0; pl.on = null; pl.air = 0;
    if (my > .3) { pl.hop = .26; say('hop'); } else { pl.st = 'air'; pl.noClimb = .3; pl.v.copy(n).multiplyScalar(5.5).addScaledVector(u, 7.5).addScaledVector(side, mx * 3); flat(c.copy(n), u); pl.face.copy(c).normalize(); say('jump'); return; } }
  if (pl.vault) { // 튀어나온 턱: 밖으로 나갔다가 위로
    const w = pl.vault; w.t += dt / .3; if (w.t < .45) pl.p.lerpVectors(w.a, w.b, w.t / .45); else pl.p.lerpVectors(w.b, w.c, Math.min(1, (w.t - .45) / .55)); if (w.t >= 1) pl.vault = null; return; }
  if (my > .3 && !pl.on) { const roof = contacts(pl.p, RAD + .12).some(o => o.n.dot(u) < -.6); if (roof) { flat(c.copy(n), u).normalize(); for (let k = .4; k < 1.5; k += .15) { const out = pl.p.clone().addScaledVector(c, k), up = out.clone().addScaledVector(u, .85); if (!contacts(out, RAD * .9).length && !contacts(up, RAD * .9).length) { up.addScaledVector(c, -.12); pl.vault = { a: pl.p.clone(), b: out, c: up, t: 0 }; say('hop'); return; } } } }
  let sp = 3.6; if (pl.hop > 0) { pl.hop -= dt; sp = 11; }
  pl.p.addScaledVector(wu, (pl.hop > 0 ? 1 : my) * sp * dt).addScaledVector(side, mx * 3.4 * dt);
  const cs = contacts(pl.p, RAD + .42).filter(o => o.n.dot(u) > -.6); let best = null, gr = null;
  for (const o of cs) { const e = o.n.dot(u); if (e > STEEP) { if (o.d < RAD + .1 && (!gr || o.d < gr.d)) gr = o; } else if (!best || o.d - o.n.dot(n) * .3 < best.d - best.n.dot(n) * .3) best = o; }
  if (gr && (!best || my < -.2 || (my > 0 && best.n.dot(n) < .3))) { pl.st = 'ground'; pl.n.copy(gr.n); pl.coy = .1; pl.on = gr.body; pl.hop = 0; pl.noClimb = .12; pl.v.copy(u).multiplyScalar(my > 0 && best ? 2.5 : 0).addScaledVector(n, my > 0 ? -2.5 : 0); if (my > 0) say('mantle'); return; }
  if (!best) { pl.st = 'air'; pl.on = null; pl.hop = 0; pl.air = 0; pl.noClimb = .2; if (my > 0) { flat(c.copy(n), u).normalize(); pl.v.copy(u).multiplyScalar(5).addScaledVector(c, -3.2); say('mantle'); } return; }
  pl.p.addScaledVector(best.n, RAD - .02 - best.d); n.lerp(best.n, Math.min(1, dt * 18)).normalize(); if (n.dot(best.n) < .5) n.copy(best.n); pl.on = best.body;
  for (const o of contacts(pl.p, RAD)) if (o.n.dot(best.n) < .7 && o.d > 0) pl.p.addScaledVector(o.n, (RAD - o.d) * .6); // 천장과 옆벽
  pl.v.set(0, 0, 0); flat(c.copy(n).negate(), u); if (c.lengthSq() > .02) turn(c, 1 - Math.exp(-dt * 14)); pl.air = 0;
}

// ── 조종석: 막대로 좌우를 돌리고 앞뒤로 기운다 ──
function seated(dt, inp) {
  const s = pl.seat, o = bodies.find(k => k.parts.includes(s)); if (!o || inp.jump) { if (o) { o.rider = false; pl.v.copy(o.v); } pl.st = 'air'; pl.air = 0; pl.v.addScaledVector(pl.up, 8); pl.seat = null; pl.buf = 0; say('jump'); return; }
  wake(o); o.rider = true; if (o.on > 0) o.on = Math.max(o.on, 2); // 타고 있는 동안은 안 꺼진다
  const u = pl.up; a.set(0, 1, 0).applyQuaternion(s.wq); pl.p.copy(s.wp).addScaledVector(a, .85); pl.v.copy(o.v); pl.face.set(0, 0, 1).applyQuaternion(s.wq); flat(pl.face, u).normalize();
  o.w.addScaledVector(u, -inp.x * dt * 6); b.crossVectors(u, pl.face); o.w.addScaledVector(b, inp.y * dt * 5.2);
}

// ── 들기, 던지기, 붙이기 ──
const eye = new V(), dir = new V();
export function target() { // 앞에 있는 들 수 있는 것
  if (pl.held || pl.st === 'climb' || pl.st === 'glide' || pl.st === 'seat') return null; let best = null, bs = 1e9; dir.copy(pl.face);
  const test = (pos, r, x) => { a.subVectors(pos, pl.p); const d = Math.max(0, a.length() - r); if (d > 2.6) return; const s = d - a.normalize().dot(dir) * 1.5; if (a.dot(dir) < -.2 && d > .3) return; if (s < bs) { bs = s; best = x; } };
  for (const o of bodies) if (o.p.distanceTo(pl.p) < o.rad + 4 && o !== pl.on) for (const s of o.parts) test(s.wp, s.box.rad * .7, { o, s });
  if (!best) for (const B of boxesAt(pl.p)) if (B.tree) { c.copy(pl.p).sub(B.c); test(T.copy(B.c).addScaledVector(pl.up, c.dot(pl.up)), .4, { tree: B.tree }); }
  return best;
}
export function grab(t, whole = true) {
  if (!t) return null; let o = t.o, s = t.s;
  if (t.tree) { const B = t.tree.box; removeBox(B); t.tree.gone = true; o = makeBody([{ t: 'log', p: a.copy(B.c), q: B.q.clone().multiply(q.setFromAxisAngle(b.set(1, 0, 0), Math.PI / 2)) }]); s = o.parts[0]; say('uproot', t.tree); }
  else if (!whole && o.parts.length > 1) { o = splitOff(o, s); s = o.parts[0]; say('split'); }
  if (pl.on === o) pl.on = null; wakeNear(o.p, o.rad + 1); pl.held = o; o.held = true; o.rider = false; pl.part = s; q.copy(yawQ()).invert(); pl.hq.copy(q).multiply(o.q); say('grab'); return o;
}
export function yawQ() { const x = new V().crossVectors(pl.up, pl.face).normalize(); return new Q().setFromRotationMatrix(m4.makeBasis(x, pl.up, pl.face)); }
export function spin(axis = 0) { if (!pl.held) return; q.setFromAxisAngle(b.set(axis ? 1 : 0, axis ? 0 : 1, 0), Math.PI / 4 * (axis ? 2 : 1)); pl.hq.premultiply(q); say('spin'); }
export function drop() { const o = pl.held; if (!o) return; pl.held = null; o.held = false; o.v.clampLength(0, 5); wake(o); say('drop'); return o; }
export function toss() { const o = drop(); if (!o) return; const p = Math.min(19, 60 / o.m + 9); o.v.copy(pl.aim).multiplyScalar(p).addScaledVector(pl.up, 3.5).add(flat(a.copy(pl.v), pl.up)); o.w.crossVectors(pl.up, pl.aim).multiplyScalar(3); o.thrown = 1; pl.throwT = .35; say('toss', o); }
export function stick() { const o = pl.held; if (!o) return false; const s = snap(o); if (!s) return false; pl.held = null; o.held = false; const p = s.p.clone(), r = glue(o, s); r.held = false; say('glue', p); return r; }
function hold(dt, inp) {
  const o = pl.held; if (!o) return; if (!bodies.includes(o)) { pl.held = null; return; }
  dir.copy(pl.face); const pitch = Math.max(-.2, Math.min(1, inp.pitch ?? .2)), d = 1.5 + o.rad * .95; eye.copy(pl.p).addScaledVector(pl.up, .55 + pitch * d * 1.1 + Math.max(0, o.rad - .9) * .35).addScaledVector(dir, d * (1 - pitch * .35));
  a.subVectors(eye, o.p); if (a.length() > 6.5) { drop(); return; } a.multiplyScalar(11).clampLength(0, 16).add(flat(b.copy(pl.v), pl.up)); o.v.lerp(a, 1 - Math.exp(-dt * 16));
  q.copy(yawQ()).multiply(pl.hq).multiply(new Q().copy(o.q).invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const ang = 2 * Math.acos(Math.min(1, q.w)), s = Math.sqrt(1 - Math.min(1, q.w * q.w)); a.set(q.x, q.y, q.z); if (s > 1e-3) a.divideScalar(s).multiplyScalar(Math.min(9, ang * 11)); else a.set(0, 0, 0); o.w.lerp(a, 1 - Math.exp(-dt * 18));
}
export function sit() { let best = null, bd = 3.8; for (const o of bodies) for (const s of o.parts) if (s.t === 'seat' && s.wp.distanceTo(pl.p) < bd) { bd = s.wp.distanceTo(pl.p); best = s; } return best; }
export function take(s) { drop(); pl.seat = s; pl.st = 'seat'; pl.on = null; say('sit'); }
