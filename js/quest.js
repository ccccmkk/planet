// 메인퀘스트, 전망대, 퍼즐. 자리는 trials.js, 돌판은 world.js가 깔고 여기서는 규칙과 모습만 맡는다
import * as T from 'three';
import { R, pid, PLACE, PLANETS, NAMES, SITES, VIEWS, STARS, heightAt, near, ground, frame, addBox, mkBox, ang, at } from './world.js';
import { TRIALS, GAP, trace } from './trials.js';
import { bodies } from './physics.js'; import { pl } from './player.js'; import * as L from './look.js'; import * as S from './sound.js'; import { ship, park } from './ship.js'; import { known } from './map.js';
const V = T.Vector3, a = new V(), b = new V(), Y = new V(0, 1, 0), { geo, box, ball, cyl, glow, toon, scene } = L;
export const hook = { toast() {}, uni() {}, banner() {}, sync() {}, show() {} };
export const PARTS = ['r1', 'r2', 'r3'], CORES = ['c1', 'c2', 'c3', 'c4'], by = id => TRIALS.find(t => t.id === id);
export const Q = { step: 0, done: new Set(), views: new Set(), skills: new Set(['gust', 'wave', 'scan']), slot: ['gust', 'wave', 'scan'], seen: new Set() };
try { const s = JSON.parse(localStorage.getItem('planet_quest')); if (s) { Q.step = Math.max(0, Math.min(6, s.step | 0)); for (const k of ['done', 'views', 'skills', 'seen']) if (Array.isArray(s[k])) s[k].forEach(x => Q[k].add(String(x))); if (Array.isArray(s.slot)) Q.slot = [0, 1, 2].map(i => Q.skills.has(s.slot[i]) ? s.slot[i] : null); } } catch {}
export const TR = k => { const t = TRIALS.find(t => t.gift === k); return t ? `${PLANETS[t.pl].name}의 ${t.name} 퍼즐을 풀면 열려` : ''; };
export const save = () => { try { localStorage.setItem('planet_quest', JSON.stringify({ step: Q.step, done: [...Q.done], views: [...Q.views], skills: [...Q.skills], slot: Q.slot, seen: [...Q.seen] })); } catch {} };
const count = l => l.filter(x => Q.done.has(x)).length;
export const crash = () => near(PLACE.spawn, -5.5, -5), hasShip = () => Q.step >= 3;
// 지금 할 일: 제목, 설명, 가야 할 자리(지금 별 기준)나 가야 할 별
export function goal() {
  const me = pl.p, close = l => l.sort((x, y) => x.p.distanceTo(me) - y.p.distanceTo(me))[0], site = id => { const s = SITES.find(s => s.id === id); return s && { p: s.o, name: s.name }; }, home = { to: 'home', name: PLANETS.home.name };
  if (Q.step < 3 || Q.step === 5) if (pid !== 'home') return { t: Q.step === 5 ? '고향별로 돌아가기' : '고향별에서 할 일이 있어', ...home };
  if (Q.step === 0) { const l = VIEWS.filter(v => !Q.views.has('home:' + v.id)), v = l.find(v => v.id === 'village' && v.p.distanceTo(me) < 150) || close(l); return { t: '전망대에 올라 동기화하기', p: v?.p, name: v ? NAMES[v.id] : '' }; }
  if (Q.step === 1) { const n = count(PARTS), v = close(PARTS.filter(x => !Q.done.has(x)).map(site)); return { t: `우주선 부품 찾기 ${n}/3`, ...v }; }
  if (Q.step === 2) return { t: '추락한 우주선에 부품 끼우기', p: ground(crash(), 1), name: '우주선' };
  if (Q.step === 3) return pl.st === 'ship' ? { t: '하늘로 계속 올라가 대기권 넘기', name: '' } : { t: '우주선에 타서 이륙하기', p: ship.on === pid ? ship.at : null, name: '우주선' };
  if (Q.step === 4) { const n = count(CORES), t = `동력핵 모으기 ${n}/4`, here = CORES.map(by).find(x => x.pl === pid && !Q.done.has(x.id)); if (here) return { t, ...site(here.id) }; const nx = CORES.map(by).filter(x => !Q.done.has(x.id)).sort((x, y) => a.copy(at(x.pl)).sub(at(pid)).length() - b.copy(at(y.pl)).sub(at(pid)).length())[0]; return { t, to: nx.pl, name: PLANETS[nx.pl].name }; }
  if (Q.step === 5) { const v = VIEWS.find(v => v.id === 'tower'); return { t: '등대탑 꼭대기에 불 켜기', p: v?.p, name: NAMES.tower }; }
  return null;
}
function next(n, say) { Q.step = n; save(); hook.banner(say, true); S.feel('all'); hook.show(); }
export function space() { if (Q.step === 3) { next(4, '우주로'); hook.uni('q3', '첫 우주여행', 20); } }

// ── 모습 ──
const M = (g, m = toon) => { const x = new T.Mesh(g, m); x.castShadow = m === toon; return x; }, lit = (c, k = 1) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) }), HP = Math.PI / 2;
const G = { mirror: geo([[box(.95, .85, .06), '#dff6ff', [0, 1.35, 0]], [box(1.06, .1, .12), '#c9943f', [0, 2.26, 0]], [box(1.06, .1, .12), '#c9943f', [0, .44, 0]], [box(.1, .98, .12), '#c9943f', [1.02, 1.35, 0]], [box(.1, .98, .12), '#c9943f', [-1.02, 1.35, 0]], [cyl(.5, .66, .36, 10), '#6f7a9a', [0, .18, 0]]]), lamp: geo([[cyl(.6, .8, .7, 8), '#6f7a9a', [0, .35, 0]], [ball(.52, 12, 9), '#c9943f', [0, 1.3, 0]]]), eye: geo([[cyl(.6, .85, .8, 8), '#6f7a9a', [0, .4, 0]], [new T.TorusGeometry(.62, .12, 7, 16), '#c9943f', [0, 1.5, 0], [0, HP, 0]]]), gem: new T.OctahedronGeometry(.42), beam: box(.07, .07, .5), pad: geo([[box(1, .07, 1), '#6f7a9a', [0, .05, 0]], [box(.86, .06, .86), '#8f9abc', [0, .1, 0]]]), post: geo([[box(.16, .95, .1), '#3a4668', [0, .95, 0]]]), fill: box(.1, .5, .06).translate(0, .5, .08), bell: geo([[cyl(.7, .9, .5, 10), '#6f7a9a', [0, .25, 0]], [cyl(.16, .62, .8, 12), '#e8b84a', [0, 1.3, 0]], [ball(.2, 8, 6), '#e8b84a', [0, 1.76, 0]], [ball(.13, 6, 5), '#8a5a2a', [0, .86, 0]]]), pil: geo([[cyl(.52, .68, 1.7, 8), '#8f9abc', [0, .85, 0]], [cyl(.7, .7, .18, 8), '#6f7a9a', [0, 1.72, 0]]]), orb: ball(.44, 12, 9), ring: new T.TorusGeometry(1.7, .15, 8, 26), gate: geo([[cyl(.5, .7, 1, 8), '#6f7a9a', [0, .5, 0]]]), sync: new T.OctahedronGeometry(.6) };
const PC = ['#ff6a6a', '#ffd84a', '#5fd88a', '#6aa8ff'], NOTE = [392, 494, 587, 784], PIL = [[-3.4, -3.4], [3.4, -3.4], [3.4, 3.4], [-3.4, 3.4]];
let live = [], marks = [], run = null, fire = null; const on = (s, x, y, z, o = new V()) => o.set(x, y, z).applyQuaternion(s.q).add(s.o), block = (s, x, z, h) => addBox(mkBox(on(s, x, h.y, z), s.q.clone(), h, { kind: 'quest' }));
export function clear() { for (const s of live) s.g.removeFromParent(); for (const m of marks) m.g.removeFromParent(); live = []; marks = []; run = null; if (fire) fire.visible = false; }
export function build() { // 별에 도착할 때마다 다시 세운다
  clear(); for (const t of SITES) { const s = { ...t, g: new T.Group(), ok: Q.done.has(t.id) }; s.g.position.copy(t.o); s.g.quaternion.copy(t.q); scene.add(s.g); live.push(s); const put = (m, x, y, z) => { m.position.set(x, y, z); s.g.add(m); return m; };
    if (t.kind === 'beam') { s.rot = t.mir.map(m => m[2]); if (s.ok) for (let i = 0; i < 8 ** t.mir.length; i++) { const r = t.mir.map((_, k) => i >> 3 * k & 7); if (trace(t, r).ok) { s.rot = r; break; } }
      s.ms = t.mir.map(([x, z], i) => { const m = put(M(G.mirror), x * GAP, 0, z * GAP); m.rotation.y = HP - s.rot[i] * Math.PI / 8; block(s, x * GAP, z * GAP, new V(.6, 1.2, .6)); return m; }); put(M(G.lamp), t.from[0] * GAP, 0, t.from[1] * GAP); put(M(G.gem, lit('#fff2a8')), t.from[0] * GAP, 1.3, t.from[1] * GAP); block(s, t.from[0] * GAP, t.from[1] * GAP, new V(.6, 1, .6)); put(M(G.eye), t.to[0] * GAP, 0, t.to[1] * GAP); s.gem = put(M(G.gem, lit('#46506e')), t.to[0] * GAP, 1.5, t.to[1] * GAP); block(s, t.to[0] * GAP, t.to[1] * GAP, new V(.6, 1.1, .6)); s.bm = Array.from({ length: 9 }, () => { const m = put(M(G.beam, lit('#fff2a8')), 0, -9, 0); m.visible = false; return m; }); shine(s); }
    else if (t.kind === 'plate') s.pads = t.need.map(([x, z, n]) => { put(M(G.pad), x, 0, z); const o = put(new T.Group(), x, 0, z - 1.35); o.add(M(G.post)); const f = M(G.fill, lit('#7fe0d0')); f.position.y = .1; f.scale.y = .01; o.add(f); for (let i = 1; i < n / 4; i++) { const k = M(box(.19, .015, .13), lit('#251d3a')); k.position.y = .1 + 1.7 * i * 4 / n; o.add(k); } return { x, z, n, f, w: 0, v: s.ok ? 1 : 0 }; });
    else if (t.kind === 'order') { put(M(G.bell), 0, 0, 0); block(s, 0, 0, new V(.7, 1, .7)); s.orbs = PIL.map(([x, z], i) => { put(M(G.pil), x, 0, z); block(s, x, z, new V(.6, .9, .6)); return put(M(G.orb, lit(PC[i], .35)), x, 2.2, z); }); s.st = 'idle'; }
    else { put(M(G.gate), 0, 0, 0); s.gem = put(M(G.gem, lit(s.ok ? '#7fe0d0' : '#c8a8ff')), 0, 1.7, 0); block(s, 0, 0, new V(.5, .6, .5)); } }
  for (const v of VIEWS) { const g = new T.Group(), m = M(G.sync, lit('#6ac0ff')), k = new T.Mesh(new T.CylinderGeometry(.12, .12, 30, 6, 1, true).translate(0, 17, 0), beamM); g.position.copy(v.p); g.quaternion.setFromUnitVectors(Y, v.dir); m.position.y = 2.3; g.add(m, k); g.k = k; scene.add(g); marks.push({ v, g, m }); } look(); if (Q.step === 6 && pid === 'home') light();
}
const beamM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: new T.Color('#6ac0ff') } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;void main(){if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;gl_FragColor=vec4(c,(1.-u.y)*.8);}' });
function look() { for (const m of marks) { const d = Q.views.has(pid + ':' + m.v.id); m.m.material.color.set(d ? '#7fe0d0' : '#6ac0ff'); m.g.k.visible = !d; } }
function shine(s) { const r = trace(s, s.rot); s.hit = r.ok; s.bm.forEach((m, i) => { const p = r.pts[i], q = r.pts[i + 1]; m.visible = !!q; if (!q) return; const x = (q[0] - p[0]) * GAP, z = (q[1] - p[1]) * GAP, l = Math.hypot(x, z); m.position.set((p[0] + q[0]) / 2 * GAP, 1.35, (p[1] + q[1]) / 2 * GAP); m.scale.z = l; m.rotation.y = Math.atan2(x, z); }); s.gem.material.color.set(r.ok ? '#fff2a8' : '#46506e'); }
function light() { // 등대의 불기둥
  const v = VIEWS.find(v => v.id === 'tower'); if (!v) return; if (!fire) { fire = new T.Mesh(new T.CylinderGeometry(2.4, .5, 150, 10, 1, true).translate(0, 75, 0), beamM.clone()); fire.material.uniforms.c.value.set('#ffd84a'); fire.frustumCulled = false; scene.add(fire); } fire.visible = true; fire.position.copy(v.p).addScaledVector(v.dir, 3); fire.quaternion.setFromUnitVectors(Y, v.dir); }

// ── 풀었을 때 ──
const SK = { hook: '갈고리', step: '발판', pull: '끌어오기' };
function solve(s) {
  if (s.ok) return; s.ok = true; Q.done.add(s.id); const p = on(s, 0, 2, 0); L.burst(p, 46, ['#ffd84a', '#fff6cf', '#7fe0d0'], 6, .2, 1.1, 2, 1, true); for (const r of [4, 7, 10]) L.ring(on(s, 0, .15, 0), pl.up, r, '#ffd84a', .3 + r * .05); L.flash(.14); S.feel('star'); hook.uni('t_' + s.id, s.name + ' 풀기', 10);
  if (s.gift === 'part') { const n = count(PARTS); hook.toast(`${s.what} 획득! 부품 ${n}/3`); if (n === 3 && Q.step < 2) setTimeout(() => next(2, '부품을 다 모았다'), 900); else if (Q.step === 0) Q.step = 1; }
  else if (s.gift === 'core') { const n = count(CORES); hook.toast(`${PLANETS[s.pl].name}의 동력핵 획득! ${n}/4`); if (n === 4 && Q.step < 5) setTimeout(() => next(5, '동력핵 네 개'), 900); }
  else { Q.skills.add(s.gift); const i = Q.slot.indexOf(null); if (i >= 0) Q.slot[i] = s.gift; hook.toast(`새 스킬: ${SK[s.gift]}! 꾸러미의 스킬에서 넣어 봐`); } save(); hook.show(); }
// ── 가까이 있을 때 누를 수 있는 것: { label, run } ──
const dist = p => a.subVectors(p, pl.p).length();
export function touch() {
  if (pl.held || !['ground', 'air', 'swim'].includes(pl.st)) return null;
  for (const { v } of marks) if (dist(v.p) < 3) { if (Q.step === 5 && v.id === 'tower' && pid === 'home') return { label: '불 켜기', run: finish }; if (!Q.views.has(pid + ':' + v.id)) return { label: '동기화', run: () => sync(v) }; }
  if (Q.step === 2 && pid === 'home' && dist(ground(crash(), 1.4)) < 5.4) return { label: '고치기', run: fix };
  for (const s of live) { if (s.ok || dist(s.o) > 13) continue; let best = null, bd = 2.5; const near1 = (x, z, r) => { const d = dist(on(s, x, .5, z, b)); if (d < bd) { bd = d; best = r; } };
    if (s.kind === 'beam') s.mir.forEach(([x, z], i) => near1(x * GAP, z * GAP, { label: '돌리기', run: () => { s.rot[i] = (s.rot[i] + 1) % 8; S.feel('spin'); shine(s); if (s.hit) solve(s); } }));
    else if (s.kind === 'order') { if (s.st !== 'show') near1(0, 0, { label: s.st === 'idle' ? '듣기' : '다시 듣기', run: () => { if (s.st === 'idle') s.seq = Array.from({ length: s.len }, (_, i) => Math.random() * 4 | 0); s.st = 'show'; s.t = -.3; s.i = 0; hook.toast('빛나는 순서를 기억해'); } }); if (s.st === 'input') PIL.forEach(([x, z], i) => near1(x, z, { label: '치기', run: () => { flash(s, i); if (s.seq[s.i] !== i) { s.st = 'idle'; S.play.bonk(); hook.toast('순서가 달라. 종을 다시 들어 봐'); return; } if (++s.i === s.len) { s.st = 'idle'; solve(s); } } })); }
    else if (s.kind === 'ring') near1(0, 0, { label: run ? '다시' : '시작', run: () => start(s) }); if (best) return best; }
  return null;
}
function flash(s, i) { s.orbs[i].l = .42; S.tone(NOTE[i]); S.buzz(12); L.ring(on(s, PIL[i][0], 2.2, PIL[i][1]), pl.up, 1.8, PC[i], .3); }
function sync(v) {
  Q.views.add(pid + ':' + v.id); const r = pid === 'home' ? 105 : R * .95; for (const k in PLACE) if (ang(PLACE[k], v.dir) < r) known.add(k); STARS.forEach((s, i) => { if (ang(a.copy(s).normalize(), v.dir) < r) Q.seen.add(pid + i); }); for (const s of live) if (ang(a.copy(s.o).normalize(), v.dir) < r) Q.seen.add(s.id);
  look(); save(); hook.sync(v); S.feel('all'); L.flash(.2); for (const k of [5, 12, 24]) L.ring(v.p.clone(), v.dir, k, '#6ac0ff', .5 + k * .04); L.burst(v.p.clone().addScaledVector(v.dir, 2), 40, ['#6ac0ff', '#e8fffa'], 5, .16, 1.2, 1, 1, true); hook.toast('동기화 완료. 둘레의 별과 퍼즐이 지도에 나타났어'); hook.uni('v_' + pid + v.id, `${NAMES[v.id]} 동기화`, 5); if (Q.step === 0 && pid === 'home') setTimeout(() => next(count(PARTS) === 3 ? 2 : 1, '부품이 보인다'), 3600);
}
function fix() { const d = near(PLACE.spawn, -4, 9), p = ground(d); park(p, a.copy(pl.face)); L.burst(p, 60, ['#fff2a8', '#7fe0d0', '#ef7d3b'], 6, .22, 1, 2, .8, true); L.ring(p.clone(), pl.up, 6, '#fff2a8', .5); next(3, '우주선 수리 완료'); hook.uni('q2', '우주선 수리', 30); }
function finish() { light(); next(6, '등대가 켜졌다'); hook.uni('q6', '작은 행성의 등대지기', 100); const v = VIEWS.find(v => v.id === 'tower'); for (let i = 0; i < 14; i++) setTimeout(() => { const p = v.p.clone().addScaledVector(v.dir, 10 + Math.random() * 12).add(a.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(26)); L.burst(p, 40, [['#ff6a6a', '#ffd84a'], ['#6ac0ff', '#e8fffa'], ['#c8a8ff', '#f08fb0']][i % 3], 8, .26, 1.3, 4, .2, true); S.play.hit(6); }, 500 + i * 380); }
// ── 시간 고리 ──
const pool = []; function start(s) {
  if (run) stop(); const n = s.n, l = []; for (let i = 0; i < n; i++) { const t = i / n * 6.283 + .4, d = near(s.d, Math.cos(t) * s.r, Math.sin(t) * s.r); l.push(ground(d, 1.6 + (heightAt(d) < 0 ? -heightAt(d) : 0) + (i % 3) * s.hop)); }
  while (pool.length < n) { const m = M(G.ring, lit('#c8a8ff')); scene.add(m); pool.push(m); } l.forEach((p, i) => { const m = pool[i], q = l[(i + 1) % n]; m.position.copy(p); a.copy(p).normalize(); b.subVectors(q, p).addScaledVector(a, -b.dot(a)).normalize(); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new V().crossVectors(a, b), a, b)); m.visible = true; }); run = { s, l, i: 0, t: s.time }; S.feel('make'); hook.toast('고리를 차례로 지나가! 바이크도 돼');
}
function stop() { for (const m of pool) m.visible = false; run = null; }
export const timer = () => run ? `고리 ${run.i}/${run.l.length}  ${Math.max(0, run.t).toFixed(1)}초` : '';
export function tick(dt) {
  const t = performance.now() / 1000; for (const m of marks) { m.m.rotation.y = t * 1.4; m.m.position.y = 2.3 + Math.sin(t * 2) * .12; }
  if (run) { run.t -= dt; run.l.forEach((p, i) => { const m = pool[i]; m.visible = i >= run.i && i < run.i + 3; m.material.color.set(i === run.i ? '#ffd84a' : '#8a78c8'); m.scale.setScalar(i === run.i ? 1.08 + Math.sin(t * 7) * .06 : .9); }); const p = run.l[run.i]; if (p.distanceTo(b.copy(pl.p).addScaledVector(pl.up, .3)) < 2.1) { run.i++; run.t += .4; S.tone(440 * 2 ** (run.i / 7)); S.buzz(14); L.burst(p, 16, ['#ffd84a', '#fff6cf'], 4, .14, .5, 1, .5, true); L.ring(p.clone(), a.copy(pl.v).normalize().clone(), 3.4, '#ffd84a', .35); if (run.i === run.l.length) { const s = run.s; stop(); solve(s); } } else if (run.t <= 0) { stop(); S.play.bonk(); hook.toast('시간 끝! 다시 해 볼까'); } }
  for (const s of live) { if (dist(s.o) > 40) continue;
    if (s.kind === 'plate') { let all = true; for (const p of s.pads) { let w = 0; if (!s.ok) { for (const o of bodies) { if (o.held || o.p.distanceTo(s.o) > 12 || o.v.lengthSq() > 4) continue; b.subVectors(o.p, s.o).applyQuaternion(s.iq); if (Math.abs(b.x - p.x) < 1.05 && Math.abs(b.z - p.z) < 1.05 && b.y < 5) w += o.m; } b.subVectors(pl.p, s.o).applyQuaternion(s.iq); if (pl.st === 'ground' && Math.abs(b.x - p.x) < 1 && Math.abs(b.z - p.z) < 1 && b.y < 5) w += 3; } const k = s.ok ? 1 : Math.min(1, w / p.n); if (k >= 1 && p.w < 1 && !s.ok) { S.tone(660); L.ring(on(s, p.x, .15, p.z), pl.up, 1.9, '#7fe0d0', .3); } p.w = k; p.v += (k - p.v) * Math.min(1, dt * 9); p.f.scale.y = Math.max(.01, p.v * 1.7); p.f.material.color.set(k >= 1 ? '#7fe0d0' : '#ffb060'); if (k < 1) all = false; } s.full = all ? (s.full || 0) + dt : 0; if (all && s.full > .7) solve(s); }
    if (s.kind === 'order') { if (s.st === 'show' && (s.t += dt) > .62) { s.t = 0; if (s.i < s.seq.length) flash(s, s.seq[s.i++]); else { s.st = 'input'; s.i = 0; hook.toast('이제 같은 순서로 쳐 봐'); } } s.orbs.forEach((m, i) => { m.l = Math.max(0, (m.l || 0) - dt); const k = s.ok ? .95 : .35 + m.l / .42 * .95; m.material.color.set(PC[i]).multiplyScalar(k); m.scale.setScalar(1 + m.l * .8); }); }
    if (s.kind === 'ring') { s.gem.rotation.y = t * 2; s.gem.material.color.set(s.ok ? '#7fe0d0' : '#c8a8ff'); } }
}
// 지도에 보일 것
export const seenStar = (i, p) => Q.seen.has(pid + i) || p.distanceTo(pl.p) < 45;
export const spots = () => { const l = []; for (const { v } of marks) if (!Q.views.has(pid + ':' + v.id)) l.push([v.p, '#6ac0ff']); for (const s of live) if (!s.ok && (Q.seen.has(s.id) || dist(s.o) < 50 || Q.step === 1 && s.gift === 'part' || Q.step === 4 && s.gift === 'core')) l.push([s.o, '#c8a8ff']); return l; };
export function scan(r) { // 탐지 스킬: 둘레의 별과 퍼즐을 드러낸다
  let n = 0; STARS.forEach((s, i) => { if (s.distanceTo(pl.p) < r && !Q.seen.has(pid + i)) { Q.seen.add(pid + i); n++; } }); for (const s of live) if (s.o.distanceTo(pl.p) < r * 1.3 && !Q.seen.has(s.id)) { Q.seen.add(s.id); n++; } save(); return n; }
export const sites = () => live;
