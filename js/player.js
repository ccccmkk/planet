// 주인공 움직임: 걷기, 대시, 내려찍기, 벽 타기, 활강, 헤엄, 잠수, 바이크, 들기, 조종
import { Vector3 as V, Quaternion as Q, Matrix4 } from 'three';
import { R, heightAt, touchTerrain, touchBox, boxesAt, ground, PLACE, removeBox, VENTS, waterAt, surface, cfg, grav } from './world.js';
import { bodies, upright, place, TYPES, impulse, pointVel, makeBody, snap, glue, splitOff, removeBody, wakeNear, wake } from './physics.js';
export const RAD = .5, STEEP = .62;
const a = new V(), b = new V(), c = new V(), T = new V(), wish = new V(), q = new Q(), m4 = new Matrix4();
export const pl = {
  p: ground(PLACE.spawn, RAD), v: new V(), up: PLACE.spawn.clone(), face: new V(0, 0, 1), st: 'air', // ground air climb glide swim seat
  n: new V(), coy: 0, buf: 0, wallT: 0, noClimb: 0, cut: false, on: null, held: null, hq: new Q(), seat: null, moving: 0, land: 0, climbDir: 0, air: 0, aim: new V(0, 0, 1), ev: [],
  dashT: 0, dashCd: 0, dashV: 0, airDash: false, pound: 0, poundFrom: 0, superT: 0, surf: 'grass', charge: 0, drift: 0, dl: 0, boost: 0, slip: 0, vf: 0, steer: 0, bg: 0, throwT: 0, hop: 0,
};
const say = (e, x) => pl.ev.push([e, x]);
export const solids = []; // 세워 둔 우주선처럼 자리가 바뀌는 것
export function contacts(p, r) {
  const o = []; if (pl.room) { for (const B of pl.room.boxes) touchBox(p, r, B, o); return o; } for (const B of solids) touchBox(p, r, B, o); if (p.length() - R < 62) touchTerrain(p, r, o); for (const B of boxesAt(p)) touchBox(p, r, B, o);
  for (const k of bodies) if (k !== pl.held && k.p.distanceTo(p) < k.rad + r) for (const s of k.parts) touchBox(p, r, s.box, o, k); return o;
}
const flat = (v, n) => v.addScaledVector(n, -v.dot(n));
export function teleport(p) { pl.p.copy(p); pl.v.set(0, 0, 0); pl.st = 'air'; pl.on = null; }

export const mode = {}; // 우주선처럼 따로 만든 움직임
export function update(dt, inp) {
  const u = pl.up.copy(pl.p).normalize(); pl.coy -= dt; pl.buf -= dt; pl.noClimb -= dt; pl.air += dt; pl.dashCd -= dt; pl.superT -= dt; if (inp.jump) pl.buf = .13;
  flat(pl.face, u); if (pl.face.lengthSq() < 1e-4) pl.face.copy(inp.fwd); flat(pl.face, u).normalize();
  wish.set(0, 0, 0).addScaledVector(inp.fwd, inp.y).addScaledVector(inp.right, inp.x); flat(wish, u); if (inp.auto) wish.copy(inp.auto); const mag = inp.auto ? 1 : Math.min(1, Math.hypot(inp.x, inp.y)); if (mag > .05) wish.setLength(mag); else wish.set(0, 0, 0); pl.moving = mag > .05 ? mag : 0;
  if (pl.st === 'seat') return seated(dt, inp); if (mode[pl.st]) return mode[pl.st](dt, inp);
  if (pl.st === 'climb') climb(dt, inp); else if (pl.st === 'bike') ride(dt, inp); else if (pl.st === 'dive') dive(dt, inp); else walk(dt, inp);
  pl.up.copy(pl.p).normalize(); const g = pl.room ? 0 : R + heightAt(pl.p); if (pl.p.length() < g - .1) { pl.p.setLength(g + RAD); if (pl.v.dot(pl.up) < 0) flat(pl.v, pl.up); }
  hold(dt, inp);
}
function turn(d, k) { if (d.lengthSq() < 1e-4) return; a.copy(d).normalize(); if (pl.face.dot(a) < -.98) pl.face.addScaledVector(b.crossVectors(pl.up, a), .3); pl.face.lerp(a, k).normalize(); }
// 움직이고 부딪히기: 걷기와 바이크가 같이 쓴다
function slide(dt, steep = STEEP) {
  const u = pl.up, k = Math.max(1, Math.ceil(pl.v.length() * dt / .3)), r = { gr: null, wall: null, hit: 0 };
  const note = o => { const e = o.n.dot(u); if (e > steep) { if (!r.gr || e > r.gr.n.dot(u)) r.gr = o; } else if (e > -.35 && (!r.wall || wish.dot(o.n) < wish.dot(r.wall.n))) r.wall = o; };
  for (let i = 0; i < k; i++) {
    pl.p.addScaledVector(pl.v, dt / k);
    for (let it = 0; it < 3; it++) { const cs = contacts(pl.p, RAD).sort((x, y) => x.d - y.d); if (!cs.length) break;
      for (const o of cs) { const pen = RAD - a.subVectors(pl.p, o.p).dot(o.n); if (o.d >= 0 && pen < .001) { note(o); continue; } pl.p.addScaledVector(o.n, o.d < 0 ? -o.d + RAD : pen); note(o); const bv = o.body ? pointVel(o.body, o.p, b) : b.set(0, 0, 0), vn = pl.v.dot(o.n) - bv.dot(o.n);
        if (vn < 0) { pl.v.addScaledVector(o.n, -vn); const e = o.n.dot(u); if (e < .5) r.hit = Math.max(r.hit, -vn); if (o.body && !o.body.held && it === 0) { impulse(o.body, b.copy(o.n).multiplyScalar(Math.max(vn, -22) * (e > .5 ? .5 : pl.st === 'bike' ? 1.6 : .9)), o.p); if (e < .5) o.body.own = 1; } } } }
    const hd = b.copy(pl.p).addScaledVector(u, .75).clone(); for (const o of contacts(hd, .36)) if (o.d < .36) { const push = o.d < 0 ? -o.d : .36 - o.d; if (o.n.dot(u) < .5) { pl.p.addScaledVector(o.n, push); const vn = pl.v.dot(o.n); if (vn < 0) pl.v.addScaledVector(o.n, -vn); } }
  }
  return r;
}
export function dash() { // 짧게 내달린다. 공중에서는 땅에 닿기 전까지 한 번
  if (pl.dashCd > 0 || pl.st === 'seat' || pl.st === 'bike') return false;
  if (pl.st === 'climb') { pl.hop = .26; pl.dashCd = .5; say('hop'); return true; }
  if (pl.st !== 'ground' && pl.st !== 'swim' && pl.st !== 'dive') { if (pl.airDash) return false; pl.airDash = true; }
  if (wish.lengthSq() > .01) pl.face.copy(wish).normalize(); pl.dashT = .17; pl.dashCd = .42; pl.dashV = pl.st === 'dive' ? 15 : pl.st === 'swim' ? 11 : pl.st === 'glide' ? 21 : 18.5; pl.pound = 0; say('dash'); return true;
}
export function pound() { // 내려찍기: 잠깐 멈췄다가(예비 동작) 내리꽂는다
  if (pl.pound || pl.held || !(pl.st === 'air' || pl.st === 'glide') || pl.p.length() - R - heightAt(pl.p) < 1.4) return false;
  pl.st = 'air'; pl.pound = .16; pl.poundFrom = pl.p.length(); pl.dashT = 0; say('windup'); return true;
}
function walk(dt, inp) {
  const u = pl.up, G = pl.st === 'ground', gl = pl.st === 'glide'; let vy = pl.v.dot(u); const h = c.copy(pl.v).addScaledVector(u, -vy), base = T.set(0, 0, 0); if (G && pl.on) pointVel(pl.on, pl.p, base); const lift = base.dot(u), bh = flat(base.clone(), u);
  const depth = pl.room ? -9 : (pl.p.length() < R + 3 ? waterAt(pl.p) : R) - (pl.p.length() - .1), wet = depth > 0 && heightAt(pl.p) < -.55, hotL = wet && cfg.sea === 'lava', swim = wet && !hotL; if (hotL) { vy = pl.pound ? 21 : 15; pl.st = 'air'; pl.pound = 0; pl.airDash = false; pl.air = 0; pl.cut = false; pl.p.setLength(R + .3); say('burn'); } if (swim && pl.st !== 'swim') { if (vy < -3) say('splash', -vy); pl.st = 'swim'; pl.pound = 0; pl.airDash = false; if (vy < -17 && heightAt(pl.p) < -2.4) { pl.st = 'dive'; pl.dashT = 0; pl.v.copy(h).multiplyScalar(.5).addScaledVector(u, vy * .55); return; } }
  if (pl.st === 'swim' && !swim && depth < -.25) pl.st = 'air';
  const sf = G ? pl.surf = pl.on || pl.room ? 'wood' : surface(pl.p) : pl.surf;
  // 땅에서는 바로 서고 바로 꺾는다. 눈은 미끄럽고, 대시로 붙은 속도는 천천히 준다
  const top = pl.st === 'swim' ? 5.4 : gl ? 13 : pl.held ? 6.2 : sf === 'sand' && G ? 8 : 9; h.sub(bh); const acc = G ? (sf === 'snow' ? 15 : h.length() > top + .4 ? 24 : 70) : gl ? 13 : pl.st === 'swim' ? 16 : 28;
  if (pl.dashT > 0) { pl.dashT -= dt; h.copy(pl.face).multiplyScalar(pl.dashV); if (!G) vy = gl ? -3 : 1.2; if (pl.dashT <= 0) h.multiplyScalar(gl ? .85 : G ? .72 : .62); h.add(bh); }
  else {
    if (gl) { if (pl.moving) turn(wish, 1 - Math.exp(-dt * 3.4)); a.copy(pl.face).multiplyScalar(pl.moving ? top : 7.5); } else a.copy(wish).multiplyScalar(pl.pound ? 1.5 : top);
    const need = a.sub(h), nl = need.length(), s = acc * dt * (pl.moving || G || gl ? 1 : .35); h.addScaledVector(need, nl > s ? s / nl : 1).add(bh);
    if (pl.charge) turn(inp.fwd, 1 - Math.exp(-dt * 14)); else if (!gl && pl.moving) turn(wish, 1 - Math.exp(-dt * (sf === 'snow' ? 9 : 18)));
  }
  // 위아래
  if (pl.st === 'swim') { vy += (Math.max(-3.4, Math.min(3.4, (depth - .12) * 9)) - vy) * Math.min(1, dt * 7); if (pl.buf > 0) { vy = 8; pl.buf = 0; pl.st = 'air'; pl.air = 0; say('splash', 3); } }
  else if (pl.pound) { if (pl.pound < 1) { pl.pound -= dt; vy = 2.2; h.multiplyScalar(.8); if (pl.pound <= 0) { pl.pound = 1; vy = -30; say('dive'); } } else vy = -34; }
  else if (pl.dashT <= 0 || G) {
    vy -= (gl ? 9 : Math.abs(vy) < 1.6 && inp.held ? 11 : vy < 0 ? 27 : 24) * dt * Math.max(.12, grav(pl.p)); vy = Math.max(vy, gl ? -2.3 : -34); if (pl.cut && vy > 0 && !inp.held) { vy *= .5; pl.cut = false; }
    if (!pl.room) for (const w of VENTS) { const al = pl.p.length() - R; if (al < w.h + 5 && pl.p.dot(w.dir) > 0 && a.copy(w.dir).multiplyScalar(pl.p.dot(w.dir)).distanceTo(pl.p) < w.r + (gl ? .8 : 0)) { vy = Math.min(vy + (gl ? 42 : 26) * dt * Math.max(0, 1 - Math.max(0, al - w.h) / 5), gl ? 12 : 8); pl.airDash = false; } }
  }
  if (pl.buf > 0 && pl.st !== 'swim' && !pl.pound) {
    if (pl.coy > 0) { const sup = pl.superT > 0; vy = (sup ? 15.5 : 9.6) + Math.max(0, lift) * .6; pl.buf = 0; pl.coy = 0; pl.superT = 0; pl.cut = !sup; pl.st = 'air'; pl.air = 0; pl.on = null; pl.dashT = 0; say(sup ? 'super' : 'jump'); }
    else if (gl) { pl.st = 'air'; pl.buf = 0; say('fold'); } else if (inp.jump && pl.air > .16) { pl.st = 'glide'; pl.buf = 0; pl.cut = false; vy = Math.max(vy, -2); say('glide'); }
  }
  pl.v.copy(h).addScaledVector(u, vy); if (G && pl.st === 'ground') pl.v.addScaledVector(pl.n, -1.2);
  const r = slide(dt), { gr, wall } = r; if (pl.dashT > 0 && r.hit > 9) { pl.dashT = 0; say('bonk', r.hit); }
  if (gr?.box?.bounce && vy < 1 && pl.st !== 'swim') { const k = pl.pound ? 23 : inp.held ? 18.5 : 14.5; flat(pl.v, u).addScaledVector(u, k * Math.sqrt(cfg.g)); pl.st = 'air'; pl.pound = 0; pl.airDash = false; pl.coy = -1; pl.air = 0; pl.cut = false; pl.on = null; say('boing', k); return; }
  if (pl.st === 'swim') { pl.on = null; pl.coy = -1; }
  else if (gr && pl.v.dot(u) - (gr.body ? pointVel(gr.body, pl.p, b).dot(u) : 0) < 3) {
    if (!G) { if (pl.st === 'glide') say('fold'); if (pl.pound === 1) { pl.superT = .32; say('slam', Math.min(26, pl.poundFrom - pl.p.length())); } else { pl.land = Math.min(1, -vy / 16); say('land', -vy); } }
    pl.pound = 0; pl.airDash = false; pl.st = 'ground'; pl.n.copy(gr.n); pl.coy = .12; pl.on = gr.body; if (pl.on) wake(pl.on); pl.air = 0;
  } else if (G) { // 내리막에서 튀지 않게 붙잡기
    const s = pl.v.dot(u) < 2 && contacts(b.copy(pl.p).addScaledVector(u, -.35).clone(), RAD).find(o => o.n.dot(u) > STEEP); if (s && s.d > 0 && !pl.on) { pl.p.addScaledVector(u, -Math.min(.35, Math.max(0, .33 - (RAD - s.d)))); pl.n.copy(s.n); pl.coy = .12; } else { pl.st = 'air'; pl.on = null; }
  }
  // 모서리 보정: 발끝이 아슬아슬하게 못 미친 턱은 올려 준다
  if (wall?.box && pl.st === 'air' && vy < 5 && !pl.pound && wish.dot(wall.n) < -.3) { const over = c.copy(wall.box.c).sub(pl.p).dot(u) + tall(wall.box, u) + RAD; if (over > 0 && over < .5) { pl.p.addScaledVector(u, over + .02).addScaledVector(wall.n, -.12); if (vy < 0) flat(pl.v, u); say('mantle'); } }
  if (pl.st !== 'glide' && pl.st !== 'swim' || wall) { // 벽으로 계속 밀면 기어오른다
    const push = wall && pl.moving ? -wish.dot(flat(a.copy(wall.n), u).normalize()) : 0;
    if (push > .5 && !pl.held && !pl.pound && pl.noClimb <= 0 && !(wall.body && wall.body.m < 3)) { pl.wallT += dt; const under = !wall.box || c.copy(pl.p).addScaledVector(u, -.1).sub(wall.box.c).dot(u) < tall(wall.box, u); if (under && pl.wallT > (wall.body ? .3 : pl.st === 'ground' ? .14 : .03)) { pl.st = 'climb'; pl.wallT = 0; pl.dashT = 0; pl.airDash = false; pl.n.copy(wall.n); pl.on = wall.body; pl.v.set(0, 0, 0); say('grip'); } } else pl.wallT = 0;
  }
}
// ── 잠수: 보는 쪽으로 헤엄친다. 점프를 누르고 있으면 떠오른다 ──
export function dunk() { if (pl.st !== 'swim' || heightAt(pl.p) > -1.7) return false; pl.st = 'dive'; pl.v.addScaledVector(pl.up, -6); say('dunk'); return true; }
export const deep = () => waterAt(pl.p) - pl.p.length(); // 수면에서 얼마나 아래인가
function dive(dt, inp) {
  const u = pl.up, d = deep(), k = inp.look ?? .3, f = c.copy(inp.fwd).multiplyScalar(Math.cos(k)).addScaledVector(u, -Math.sin(k)); wish.set(0, 0, 0); if (inp.auto) wish.copy(inp.auto).addScaledVector(u, inp.rise || 0); else wish.addScaledVector(f, inp.y).addScaledVector(inp.right, inp.x); if (inp.held) wish.addScaledVector(u, 1); if (wish.lengthSq() > 1) wish.normalize();
  if (pl.dashT > 0) { pl.dashT -= dt; pl.v.copy(wish.lengthSq() > .02 ? T.copy(wish).normalize() : pl.face).multiplyScalar(15); } else pl.v.lerp(T.copy(wish).multiplyScalar(pl.held ? 5 : 7).addScaledVector(u, wish.lengthSq() < .01 ? .35 : 0), 1 - Math.exp(-dt * 4.5));
  if (pl.moving) turn(flat(b.copy(wish), u).clone(), 1 - Math.exp(-dt * 8)); slide(dt); pl.on = null; pl.pound = 0; pl.surf = 'water'; pl.air = 0; pl.buf = 0;
  if (d < .25 && pl.v.dot(u) > -.5 || heightAt(pl.p) > -.6) { pl.st = 'swim'; if (pl.v.dot(u) > 3) say('splash', 3); }
}
// ── 바이크: 막대 쪽으로 꺾고, 드리프트로 미끄러지며 힘을 모아 놓을 때 튀어 나간다. 물 위도 달린다 ──
export const bike = { at: null, face: new V(0, 0, 1), up: new V(0, 1, 0) };
export const nearBike = () => !!bike.at && pl.st !== 'bike' && pl.st !== 'seat' && !pl.held && bike.at.distanceTo(pl.p) < 2.7;
export function mount() { drop(); pl.p.copy(bike.at); pl.face.copy(bike.face); pl.st = 'bike'; pl.on = null; pl.pound = pl.dashT = pl.drift = pl.dl = pl.boost = pl.slip = 0; bike.at = null; say('mount'); }
export function dismount() { bike.at = pl.p.clone(); bike.face.copy(pl.face); bike.up.copy(pl.n.lengthSq() ? pl.n : pl.up); pl.st = 'air'; pl.air = 0; pl.v.multiplyScalar(.5).addScaledVector(pl.up, 6.5).addScaledVector(b.crossVectors(pl.face, pl.up), 2.6); say('jump'); }
function ride(dt, inp) {
  const u = pl.up, f = pl.face, onW = heightAt(pl.p) < -.3 && pl.p.length() - waterAt(pl.p) < RAD + .12, gnd = pl.bg; let vy = pl.v.dot(u); const vf0 = pl.v.dot(f), sf = pl.surf = onW ? 'water' : gnd ? surface(pl.p) : 'air', drift = inp.dash && Math.abs(vf0) > 6 && gnd;
  const err = pl.moving ? Math.atan2(c.crossVectors(f, wish).dot(u), f.dot(wish)) : 0, back = pl.moving && Math.abs(err) > 2.4 && vf0 < 5, rate = (drift ? 3.3 : 2.5) * Math.min(1, .35 + Math.abs(vf0) / 7) * (gnd ? 1 : .55), dy = Math.max(-rate * dt, Math.min(rate * dt, back ? 0 : err)); pl.steer += (Math.max(-1, Math.min(1, err * 1.6)) - pl.steer) * Math.min(1, dt * 9); f.applyAxisAngle(u, dy).normalize();
  let vf = pl.v.dot(f), vl = pl.v.dot(c.crossVectors(f, u)); const top = (sf === 'sand' ? 17 : sf === 'water' ? 21 : 26) + (pl.boost > 0 ? 9 : 0);
  if (gnd) { const want = back ? -5 : pl.moving * top * (drift ? .86 : 1), k = pl.moving ? (want > vf ? (pl.boost > 0 ? 44 : 19) : 9) : 7; vf += Math.max(-k * dt, Math.min(k * dt, want - vf)); vl *= Math.exp(-dt * (drift ? 1.5 : sf === 'snow' ? 2.4 : sf === 'water' ? 3.2 : 9)); }
  if (drift && Math.abs(vl) > 1.6) { pl.drift += dt * (Math.abs(vl) > 4 ? 1.35 : 1); const lv = pl.drift > 1.5 ? 2 : pl.drift > .65 ? 1 : 0; if (lv > pl.dl) say('driftup', lv); pl.dl = lv; } else if (!inp.dash) { if (pl.dl) { pl.boost = pl.dl === 2 ? 1.1 : .6; say('boost', pl.dl); } pl.drift = 0; pl.dl = 0; }
  if (pl.boost > 0) pl.boost -= dt; pl.slip = drift || sf === 'snow' ? vl : 0; pl.vf = vf; vy -= 25 * dt * Math.max(.12, cfg.g); if (pl.buf > 0 && pl.coy > 0) { vy = Math.max(vy, 0) + 9.5; pl.buf = pl.coy = 0; pl.bg = 0; pl.air = 0; say('jump'); }
  c.crossVectors(f, u); pl.v.copy(f).multiplyScalar(vf).addScaledVector(c, vl).addScaledVector(u, vy); const fall = -vy; if (gnd && vy < 1) pl.v.addScaledVector(pl.n, -1.5); const r = slide(dt, .5); pl.bg = 0;
  if (r.hit > 7) { say('crash', r.hit); pl.drift = pl.dl = pl.boost = 0; if (r.wall) pl.v.addScaledVector(r.wall.n, Math.min(5, r.hit * .3)); }
  const w2 = waterAt(pl.p) + RAD - .08; if (heightAt(pl.p) < -.3 && pl.p.length() < w2) { pl.p.setLength(w2); const y = pl.v.dot(u); if (y < 0) pl.v.addScaledVector(u, -y); pl.bg = 1; pl.n.lerp(u, .3).normalize(); }
  else if (r.gr) { pl.bg = 1; pl.n.lerp(r.gr.n, gnd ? .25 : .7).normalize(); }
  else if (gnd && pl.v.dot(u) < 1.5) { const s = contacts(b.copy(pl.p).addScaledVector(u, -.3).clone(), RAD).find(o => o.n.dot(u) > .5); if (s && s.d > 0) { pl.p.addScaledVector(u, -Math.max(0, .28 - (RAD - s.d))); pl.bg = 1; pl.n.lerp(s.n, .25).normalize(); } }
  if (pl.bg) { pl.coy = .14; if (!gnd && pl.air > .15) say('land', fall); pl.air = 0; } else pl.n.lerp(u, dt * 2).normalize();
}
const tall = (B, u) => Math.abs(b.set(1, 0, 0).applyQuaternion(B.q).dot(u)) * B.h.x + Math.abs(b.set(0, 1, 0).applyQuaternion(B.q).dot(u)) * B.h.y + Math.abs(b.set(0, 0, 1).applyQuaternion(B.q).dot(u)) * B.h.z;
function climb(dt, inp) {
  if (inp.jump) pl.vault = null;
  const u = pl.up, n = pl.n; if (inp.auto) inp = { ...inp, x: 0, y: 1 }; const wu = flat(a.copy(u), n).normalize().clone(), side = new V().crossVectors(wu, n).normalize(); // 벽을 마주 본 사람의 오른쪽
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
  const s = pl.seat, o = bodies.find(k => k.parts.includes(s)); if (!o || inp.jump) { if (o && o.held !== 'net') { o.rider = false; pl.v.copy(o.v); } pl.st = 'air'; pl.air = 0; pl.v.addScaledVector(pl.up, 8); pl.seat = null; pl.buf = 0; say('jump'); return; }
  const mine = o.held !== 'net'; if (mine) { wake(o); o.rider = true; o.own = 1; } if (mine && o.on > 0) o.on = Math.max(o.on, 2); // 타고 있는 동안은 안 꺼진다
  const u = pl.up; a.set(0, 1, 0).applyQuaternion(s.wq); pl.p.copy(s.wp).addScaledVector(a, .85); pl.v.copy(o.v); pl.face.set(0, 0, 1).applyQuaternion(s.wq); flat(pl.face, u).normalize();
  if (!mine) return; o.w.addScaledVector(u, -inp.x * dt * 6); b.crossVectors(u, pl.face); o.w.addScaledVector(b, inp.y * dt * 5.2);
}

// ── 들기, 던지기, 붙이기 ──
const eye = new V(), dir = new V();
export function target() { // 앞에 있는 들 수 있는 것
  if (pl.held || pl.st !== 'ground' && pl.st !== 'swim' && pl.st !== 'dive' && pl.st !== 'air' || pl.pound) return null; let best = null, bs = 1e9; dir.copy(pl.face);
  const test = (pos, r, x) => { a.subVectors(pos, pl.p); const d = Math.max(0, a.length() - r); if (d > 2.6) return; const s = d - a.normalize().dot(dir) * 1.5; if (a.dot(dir) < -.2 && d > .3) return; if (s < bs) { bs = s; best = x; } };
  for (const o of bodies) if (!o.held && o.p.distanceTo(pl.p) < o.rad + 4 && o !== pl.on) for (const s of o.parts) test(s.wp, s.box.rad * .7, { o, s });
  if (!best) for (const B of boxesAt(pl.p)) if (B.tree) { c.copy(pl.p).sub(B.c); test(T.copy(B.c).addScaledVector(pl.up, c.dot(pl.up)), .4, { tree: B.tree }); }
  return best;
}
export function grab(t, whole = true) {
  if (!t) return null; let o = t.o, s = t.s;
  if (t.tree) { const B = t.tree.box; removeBox(B); t.tree.gone = true; o = makeBody([{ t: 'log', p: a.copy(B.c), q: B.q.clone().multiply(q.setFromAxisAngle(b.set(1, 0, 0), Math.PI / 2)) }]); s = o.parts[0]; say('uproot', t.tree); }
  else if (!whole && o.parts.length > 1) { o = splitOff(o, s); s = o.parts[0]; say('split'); }
  if (pl.on === o) pl.on = null; wakeNear(o.p, o.rad + 1); pl.held = o; o.held = true; o.own = 1; o.rider = false; pl.part = s; q.copy(yawQ()).invert(); pl.hq.copy(q).multiply(o.q); say('grab'); return o;
}
export function yawQ() { const x = new V().crossVectors(pl.up, pl.face).normalize(); return new Q().setFromRotationMatrix(m4.makeBasis(x, pl.up, pl.face)); }
export function spin(axis = 0) { if (!pl.held) return; q.setFromAxisAngle(b.set(axis ? 1 : 0, axis ? 0 : 1, 0), Math.PI / 4 * (axis ? 2 : 1)); pl.hq.premultiply(q); say('spin'); }
export function drop() { const o = pl.held; if (!o) return; pl.held = null; o.held = false; o.noHit = null; o.v.clampLength(0, 5); { const u = pl.up, inWall = o.parts.some(s => boxesAt(s.wp).some(B => { a.subVectors(s.wp, B.c).applyQuaternion(B.iq); return Math.abs(a.x) < B.h.x && Math.abs(a.y) < B.h.y && Math.abs(a.z) < B.h.z; })); if (inWall) { o.p.copy(pl.p).addScaledVector(u, 1.4 + o.rad).addScaledVector(pl.face, .2); place(o); } } wake(o); say('drop'); return o; }
export const tossSpeed = (o, k) => Math.min(19, 60 / o.m + 9) * (.62 + k * .95);
export function toss(k = .4) { const o = drop(); pl.charge = 0; if (!o) return; const p = tossSpeed(o, k); o.v.copy(pl.aim).multiplyScalar(p).addScaledVector(pl.up, 3.5 + k * 3).add(flat(a.copy(pl.v), pl.up)); o.w.crossVectors(pl.up, pl.aim).multiplyScalar(3); o.thrown = 1; pl.throwT = .35; say('toss', o); }
export function stick() { const o = pl.held; if (!o) return false; const s = snap(o); if (!s) return false; pl.held = null; o.held = false; const p = s.p.clone(), r = glue(o, s); r.held = false; say('glue', p); return r; }
function hold(dt, inp) { // 무엇에 걸려도 안 놓친다. 든 물건은 다른 물건과 벽을 지나간다
  const o = pl.held; if (!o) return; if (!bodies.includes(o)) { pl.held = null; return; }
  dir.copy(pl.face); const pitch = Math.max(-.2, Math.min(1, inp.pitch ?? .2)), d = 1.5 + o.rad * .95; eye.copy(pl.p).addScaledVector(pl.up, .55 + pitch * d * 1.1 + Math.max(0, o.rad - .9) * .35).addScaledVector(dir, d * (1 - pitch * .35)); if (pl.aside) eye.addScaledVector(b.crossVectors(dir, pl.up), 1.1 + o.rad * .5).addScaledVector(pl.up, .5); // 붙일 자리가 보이게 옆으로 비켜 든다
  a.subVectors(eye, o.p); const lag = a.length(); if (lag > 30) { o.p.copy(eye); o.v.set(0, 0, 0); place(o); a.set(0, 0, 0); } a.multiplyScalar(13).clampLength(0, lag > 2.5 ? 40 : 18).add(flat(b.copy(pl.v), pl.up)); o.v.lerp(a, 1 - Math.exp(-dt * 16));
  q.copy(yawQ()).multiply(pl.hq).multiply(new Q().copy(o.q).invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const ang = 2 * Math.acos(Math.min(1, q.w)), s = Math.sqrt(1 - Math.min(1, q.w * q.w)); a.set(q.x, q.y, q.z); if (s > 1e-3) a.divideScalar(s).multiplyScalar(Math.min(9, ang * 11)); else a.set(0, 0, 0); o.w.lerp(a, 1 - Math.exp(-dt * 18));
}
export function sit() { let best = null, bd = 3.8; for (const o of bodies) for (const s of o.parts) if (s.t === 'seat' && s.wp.distanceTo(pl.p) < bd) { bd = s.wp.distanceTo(pl.p); best = s; } return best; }
export function take(s) { drop(); const o = bodies.find(k => k.parts.includes(s)); if (o && o.held !== 'net' && upright(o, s)) say('hop'); pl.seat = s; pl.st = 'seat'; pl.on = null; say('sit'); }
