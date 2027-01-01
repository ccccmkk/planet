// 스킬: 여섯 가지 중 세 개를 칸에 넣고 버튼이나 1, 2, 3으로 쓴다
import * as T from 'three';
import { R, cfg, heightAt, boxesAt, addBox, removeBox, mkBox, frame, waterAt } from './world.js';
import { bodies, blast } from './physics.js'; import { pl, mode, grab, contacts } from './player.js'; import * as L from './look.js'; import * as S from './sound.js'; import { scan } from './quest.js';
const V = T.Vector3, a = new V(), b = new V();
export const SKILLS = {
  gust: { name: '돌풍', cd: 6, say: '바람을 타고 높이 솟는다', col: '#d9fff6', art: '..1...|.111..|11.11.|...1..|..111.|.1...1' },
  wave: { name: '충격파', cd: 5, say: '둘레의 물건을 날려 버린다', col: '#ffb060', art: '.1111.|1....1|1.11.1|1.11.1|1....1|.1111.' },
  scan: { name: '탐지', cd: 9, say: '둘레의 별과 퍼즐을 찾는다', col: '#6ac0ff', art: '.1111.|1....1|1..1.1|1....1|.1111.|.....1' },
  hook: { name: '갈고리', cd: 2.5, say: '보는 곳으로 줄을 타고 날아간다', col: '#ffd84a', art: '...11.|....11|1...1.|11.1..|.11...|..1...' },
  step: { name: '발판', cd: 3, say: '발밑에 잠깐 디딜 판을 만든다', col: '#c8a8ff', art: '......|..11..|......|111111|111111|.1..1.' },
  pull: { name: '끌어오기', cd: 2, say: '멀리 있는 물건을 손으로 당긴다', col: '#f08fb0', art: '1....1|1....1|11..11|.1111.|..11..|......' },
};
export const cool = {}; export function tick(dt) { for (const k in cool) if ((cool[k] -= dt) <= 0) delete cool[k]; for (const p of pads) if (p.box && (p.t -= dt) <= 0) { removeBox(p.box); p.box = null; p.m.visible = false; } else if (p.box) p.m.scale.setScalar(Math.min(1, p.t * 3)); }
export const reset = () => { for (const p of pads) { p.box = null; p.m.visible = false; } };
const pads = Array.from({ length: 3 }, () => { const m = new T.Mesh(L.geo([[L.box(1.3, .12, 1.3), '#c8a8ff'], [L.box(1.05, .14, 1.05), '#efe6ff']]), L.toon); m.visible = false; L.scene.add(m); return { m, box: null, t: 0 }; }); let pi = 0;
export function aim(dir, far = 42) { // 카메라가 보는 쪽에서 처음 닿는 곳
  const o = L.cam.position, p = new V(); for (let d = 2; d < far + 9; d += .35) { p.copy(o).addScaledVector(dir, d); if (p.distanceTo(pl.p) < 2) continue; if (p.length() < R + heightAt(p)) return p; for (const B of boxesAt(p)) { a.subVectors(p, B.c).applyQuaternion(B.iq); if (Math.abs(a.x) < B.h.x && Math.abs(a.y) < B.h.y && Math.abs(a.z) < B.h.z) return p; } } return null; }
let zip = null; mode.zip = (dt, inp) => { // 줄을 타고 날아가는 동안
  if (!zip) { pl.st = 'air'; return; } zip.t += dt; a.subVectors(zip.p, pl.p); const d = a.length(); if (d < 1.5 || zip.t > 2 || inp.jump || zip.stuck > .15) { pl.st = 'air'; pl.air = 0; pl.v.copy(a.normalize()).multiplyScalar(5).addScaledVector(pl.up, 7.5); pl.airDash = false; zip = null; pl.ev.push(['hop']); return; }
  pl.v.copy(a.normalize()).multiplyScalar(Math.min(36, 14 + zip.t * 60)); const p0 = b.copy(pl.p).clone(); for (let i = 0, n = Math.ceil(pl.v.length() * dt / .3); i < n; i++) { pl.p.addScaledVector(pl.v, dt / n); let h = 0; for (const o of contacts(pl.p, .5)) if (o.d < .5) { pl.p.addScaledVector(o.n, o.d < 0 ? .5 - o.d : .5 - o.d); h = 1; } if (h && i) break; } const g = R + heightAt(pl.p) + .5; if (pl.p.length() < g) pl.p.setLength(g); if (p0.distanceTo(pl.p) < pl.v.length() * dt * .3) zip.stuck = (zip.stuck || 0) + dt; pl.face.copy(pl.v).addScaledVector(pl.up, -pl.v.dot(pl.up)); if (pl.face.lengthSq() < .01) pl.face.set(pl.up.y, pl.up.z, -pl.up.x); pl.face.normalize();
  for (let i = 1; i < 12; i++) L.puff(a.copy(pl.p).lerp(zip.p, i / 12), b.set(0, 0, 0), i % 2 ? '#ffd84a' : '#fff6cf', .1, .05, 0, true); };
export function use(k, dir, hook) { // 쓰면 true
  const K = SKILLS[k]; if (!K || cool[k] || ['ship', 'seat', 'bike', 'zip'].includes(pl.st)) return false; const u = pl.up, p = pl.p, ok = () => { cool[k] = K.cd; S.feel('boost', 1); return true; };
  if (k === 'gust') { pl.st = 'air'; pl.air = 0; pl.pound = 0; pl.airDash = false; pl.cut = false; pl.on = null; pl.dashT = 0; pl.v.addScaledVector(u, 21 * Math.sqrt(cfg.g) - pl.v.dot(u)); for (let i = 0; i < 26; i++) { const t = i * .7; a.set(Math.cos(t), 0, Math.sin(t)).multiplyScalar(1.5).applyQuaternion(frame(u)); L.puff(b.copy(p).add(a).addScaledVector(u, i * .09 - .4), a.clone().multiplyScalar(.6).addScaledVector(u, 11 + Math.random() * 6), '#f2f5e4', .17, .6); } L.ring(p.clone(), u, 4, '#d9fff6', .4); return ok(); }
  if (k === 'wave') { blast(p, 10, 10, pl.held); for (const r of [4, 8, 12]) L.ring(p.clone().addScaledVector(u, -.3), u, r, r === 8 ? '#fff6df' : '#ffb060', .24 + r * .03); L.burst(p.clone(), 34, ['#ffb060', '#fff6df'], 8, .18, .5, 5, .3, true); L.fx.warp = p.clone(); S.play.slam(16); hook.shake(.35); return ok(); }
  if (k === 'scan') { const n = scan(85); for (const r of [8, 22, 44]) L.ring(p.clone(), u, r, '#6ac0ff', .4 + r * .02); hook.toast(n ? `${n}개를 찾았어. 지도를 봐` : '새로 찾은 건 없어'); S.play.arrive(); return ok(); }
  if (k === 'hook') { const t = aim(dir); if (!t || t.distanceTo(p) > 44) { hook.toast('줄이 닿을 곳을 바라봐'); S.play.bonk(); cool[k] = .3; return false; } zip = { p: t, t: 0 }; pl.st = 'zip'; pl.pound = pl.dashT = 0; pl.on = null; L.burst(t, 12, ['#ffd84a', '#fff6cf'], 3, .12, .4, 4, .4, true); return ok(); }
  if (k === 'step') { const s = pads[pi = (pi + 1) % 3]; if (s.box) removeBox(s.box); const q = frame(u), c = p.clone().addScaledVector(u, -.68); if (pl.st === 'dive' || pl.st === 'swim') { c.setLength(Math.max(c.length(), waterAt(p) + .05)); p.copy(c).addScaledVector(u, .75); } s.box = addBox(mkBox(c, q, new V(1.3, .12, 1.3), { kind: 'quest' })); s.t = 10; s.m.position.copy(c); s.m.quaternion.copy(q); s.m.scale.setScalar(1); s.m.visible = true; if (pl.st !== 'ground') { pl.st = 'air'; pl.airDash = false; const v = pl.v.dot(u); if (v < 0) pl.v.addScaledVector(u, -v); } L.ring(c, u, 2.6, '#c8a8ff', .35); return ok(); }
  if (k === 'pull') { if (pl.held) return false; let best = null, bs = 1e9; for (const o of bodies) { if (o.held || o.rider || o === pl.on) continue; a.subVectors(o.p, p); const d = a.length(); if (d > 26) continue; const s = d * (1.6 - a.normalize().dot(pl.face)); if (s < bs) { bs = s; best = o; } } if (!best) { hook.toast('당길 물건이 없어'); cool[k] = .3; return false; } pl.st = pl.st === 'glide' ? 'air' : pl.st; grab({ o: best, s: best.parts[0] }); for (let i = 1; i < 14; i++) L.puff(a.copy(p).lerp(best.p, i / 14), b.set(0, 0, 0), '#f08fb0', .14, .4, 0, true); return ok(); }
  return false;
}
