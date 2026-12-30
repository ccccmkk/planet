// 게임 진행: 입력, 카메라, 버튼, 저장
import * as T from 'three';
import { R, PLACE, STARS, VENTS, PROPS, TREES, heightAt, boxesAt, ground, frame, removeBox } from './world.js';
import * as P from './physics.js'; import * as H from './player.js'; import * as L from './look.js'; import * as A from './hero.js'; import * as S from './sound.js';
const { pl } = H, V = T.Vector3, $ = i => document.getElementById(i), cam = L.cam;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), KEY = 'planet_save1', got = new Set(), pulled = new Set();
const uni = (id, n, c) => { try { if (UNI.earn('planet', id, n, c)) toast(`도전과제: ${n}  유니코인 +${c}`); } catch {} };

// ── 불러오기 ──
let sv = null; try { sv = JSON.parse(localStorage.getItem(KEY)); } catch {}
const vec = a => new V().fromArray(a), rq = a => new T.Quaternion().fromArray(a).normalize(), r3 = v => v.toArray().map(x => +x.toFixed(3));
function fresh() { for (const o of PROPS) P.makeBody([{ t: o.t, p: o.p, q: o.q }]); }
if (sv?.b) try { for (const i of sv.t) { const t = TREES[i]; if (t && !t.gone) { t.gone = true; removeBox(t.box); pulled.add(i); } } for (const b of sv.b) P.makeBody(b.map(([t, p, q]) => { if (!P.TYPES[t]) throw 0; return { t, p: vec(p), q: rq(q) }; })); sv.s.forEach(i => got.add(i)); H.teleport(vec(sv.p).setLength(Math.max(vec(sv.p).length(), R + Math.max(-.2, heightAt(vec(sv.p))) + .6))); pl.face.fromArray(sv.f); } catch { P.bodies.length = 0; fresh(); H.teleport(ground(PLACE.spawn, .6)); } else fresh();
let wiped = false; function save() { if (wiped) return; try { localStorage.setItem(KEY, JSON.stringify({ p: r3(pl.p), f: r3(pl.face), s: [...got], t: [...pulled], b: P.bodies.map(o => o.parts.map(s => [s.t, r3(s.wp), s.wq.toArray().map(x => +x.toFixed(4))])) })); } catch {} }
setInterval(save, 5000); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

L.init($('view')); addEventListener('resize', L.resize); L.starM.forEach((m, i) => { m.visible = !got.has(i); });
// ── 입력: 왼쪽을 끌면 걷고, 오른쪽을 끌면 둘러본다 ──
const key = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0 }; let jumpHit = false, jumpHold = false, lastLook = -9, pitch = .3, yawIn = 0, dist = 7.5, zoom = 1, playing = false;
const F = new V(0, 0, 1).addScaledVector(pl.up, 0), view = $('view');
view.addEventListener('pointerdown', e => { S.start(); if (!playing) return; try { view.setPointerCapture(e.pointerId); } catch {} if (e.pointerType !== 'mouse' && stick.id === null && e.clientX < innerWidth * .55) { Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.hidden = false; $('nub').style.transform = ''; } else if (look.id === null) Object.assign(look, { id: e.pointerId, x: e.clientX, y: e.clientY }); });
view.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) { let x = e.clientX - stick.ox, y = e.clientY - stick.oy; const l = Math.hypot(x, y), M = 46; if (l > M) { stick.ox += x * (1 - M / l) * .5; stick.oy += y * (1 - M / l) * .5; x *= M / l; y *= M / l; } stick.x = x / M; stick.y = -y / M; $('nub').style.transform = `translate(${x}px,${y}px)`; }
  else if (e.pointerId === look.id) { const k = e.pointerType === 'mouse' ? .005 : .0075; yawIn -= (e.clientX - look.x) * k; pitch = Math.max(-.55, Math.min(1.25, pitch + (e.clientY - look.y) * k * .8)); look.x = e.clientX; look.y = e.clientY; lastLook = performance.now(); }
});
const up = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').hidden = true; } if (e.pointerId === look.id) look.id = null; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(n, up);
view.addEventListener('wheel', e => { zoom = Math.max(.6, Math.min(1.8, zoom * Math.exp(e.deltaY * .001))); }, { passive: true }); view.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
const KB = { KeyE: 'grab', KeyF: 'toss', KeyQ: 'glue', KeyR: 'spin', KeyX: 'split', KeyG: 'fire', KeyC: 'sit' };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; if (!playing) { if (e.code === 'Enter' || e.code === 'Space') begin(); return; } if (e.code === 'Tab' || e.code === 'KeyI') { e.preventDefault(); return tray(); } if (/^Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; S.start(); key[e.code] = 1; if (e.code === 'Space') { jumpHit = jumpHold = true; } if (KB[e.code]) act(KB[e.code]); });
addEventListener('keyup', e => { key[e.code] = 0; if (e.code === 'Space') jumpHold = false; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; jumpHold = false; stick.x = stick.y = 0; });
const jb = $('jump'); jb.addEventListener('pointerdown', e => { e.preventDefault(); S.start(); jumpHit = jumpHold = true; try { jb.setPointerCapture(e.pointerId); } catch {} }); for (const n of ['pointerup', 'pointercancel']) jb.addEventListener(n, () => { jumpHold = false; });
for (const b of document.querySelectorAll('[data-act]')) b.addEventListener('pointerdown', e => { e.preventDefault(); S.start(); act(b.dataset.act); });

// ── 할 수 있는 일 ──
let hot = null, sn = null, shake = 0, stop = 0, flew = 0; const go = o => o && (o.jets || o.lift), near = () => { let b = null, bd = 5; for (const o of P.bodies) if (o.jets || o.lift) { const d = Math.max(0, o.p.distanceTo(pl.p) - o.rad); if (d < bd) { bd = d; b = o; } } return pl.seat ? P.bodies.find(o => o.parts.includes(pl.seat) && (o.jets || o.lift)) : go(pl.held) ? pl.held : go(pl.on) ? pl.on : b; };
function act(a) {
  if (!playing) return;
  if (a === 'grab') { if (pl.held) H.drop(); else if (hot) H.grab(hot); } else if (a === 'toss') { if (pl.held) { pl.aim.copy(pl.face); H.toss(); } } else if (a === 'glue') { if (pl.held) { const r = H.stick(); if (!r) toast('붙일 물건에 더 가까이 대 봐'); else { r.age = performance.now(); r.pop = 1; uni('glue', '첫 조립', 5); } } }
  else if (a === 'spin') H.spin(0); else if (a === 'flip') H.spin(1); else if (a === 'split') { if (hot?.o?.parts.length > 1) H.grab(hot, false); } else if (a === 'sit') { const s = H.sit(); if (s && pl.st !== 'seat') H.take(s); }
  else if (a === 'fire') { const o = near(); if (o) { o.on = o.on > 0 ? 0 : 14; P.wake(o); if (o.on) S.play[o.jets ? 'fire' : 'glide'](); } }
}
const TR = $('tray'); function tray(v) { TR.hidden = v === undefined ? !TR.hidden : !v; S.play.tap(); }
$('bag').addEventListener('click', () => tray());
for (const t of ['crate', 'log', 'plank', 'balloon', 'rocket', 'seat']) { const b = document.createElement('button'); b.innerHTML = `<img alt="" src="${L.thumb(t)}"><span>${P.TYPES[t].name}</span>`; b.addEventListener('click', () => make(t)); TR.append(b); }
function make(t) {
  if (pl.st === 'seat') return toast('조종석에서 내려야 꺼낼 수 있어'); if (pl.held) H.drop(); let n = P.bodies.reduce((a, o) => a + o.parts.length, 0); if (n >= 110) { const far = P.bodies.filter(o => o.parts.length === 1 && o !== pl.on).sort((a, b) => b.p.distanceTo(pl.p) - a.p.distanceTo(pl.p))[0]; if (!far) return toast('물건이 너무 많아. 조금 떼어 봐'); P.removeBody(far); }
  const o = P.makeBody([{ t, p: pl.p.clone().addScaledVector(pl.face, 2.1).addScaledVector(pl.up, 1.2), q: H.yawQ() }]); o.pop = 1; S.play.make(); L.burst(o.p, 10, ['#fff2a8', '#7fe0d0'], 2.4, .12, .4, 0); if (pl.st !== 'climb' && pl.st !== 'glide') H.grab({ o, s: o.parts[0] }); tray(false);
}
let tt; function toast(s) { const e = $('toast'); e.textContent = s; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => { e.hidden = true; }, 2600); }
// 처음 한 번만 뜨는 도움말. 직접 해 보면 다음으로 넘어간다
const touch = matchMedia('(pointer: coarse)').matches, TIPS = [[touch ? '화면 왼쪽을 끌면 걸어' : 'WASD로 걷고, 마우스를 끌어 둘러봐', () => pl.moving], [touch ? '점프한 뒤 한 번 더 누르면 활강해' : '스페이스로 점프, 공중에서 한 번 더 누르면 활강', () => pl.st === 'glide'], ['바위나 나무 앞에서 잡기를 눌러 봐', () => pl.held], ['든 물건을 다른 물건에 대고 붙이기', () => P.bodies.some(o => o.parts.length > 1)], ['벽 쪽으로 계속 걸어가면 기어올라', () => pl.st === 'climb'], ['꾸러미에서 풍선, 로켓, 조종석을 꺼내 탈것을 만들어 봐', () => pl.st === 'seat']]; let tip = 0; try { tip = +localStorage.planet_tip || 0; } catch {}
function tips() { const e = $('tip'); if (tip < TIPS.length && TIPS[tip][1]()) { tip++; try { localStorage.planet_tip = tip; } catch {} } e.hidden = tip >= TIPS.length || !playing || !TR.hidden; if (!e.hidden && e.textContent !== TIPS[tip][0]) e.textContent = TIPS[tip][0]; }
function hud() {
  hot = pl.held ? null : H.target(); sn = pl.held ? P.snap(pl.held) : null; const h = !!pl.held, st = pl.st, j = near(), show = (id, v) => { const e = $(id); if (e.hidden === v) e.hidden = !v; };
  const t = st === 'seat' ? '내리기' : st === 'glide' ? '접기' : st === 'air' && pl.coy <= 0 ? '활강' : '점프'; if (jb.textContent !== t) jb.textContent = t; const g = h ? '놓기' : hot?.tree ? '뽑기' : '잡기'; if ($('grab').textContent !== g) $('grab').textContent = g;
  show('grab', h || !!hot); show('toss', h); show('glue', h && !!sn); show('spin', h); show('flip', h); show('split', !h && hot?.o?.parts.length > 1); show('sit', !h && st !== 'seat' && !!H.sit()); show('fire', !!j); if (j) $('fire').textContent = j.on > 0 ? '끄기' : j.jets ? '점화' : '띄우기';
  L.ghost.visible = !!sn; if (sn) { L.ghost.position.copy(sn.p); L.ghost.quaternion.copy(sn.q); L.ghost.scale.copy(P.TYPES[sn.s.t].hv).multiplyScalar(1.04 + Math.sin(L.U.t.value * 9) * .02); } $('n').textContent = `${got.size}/${STARS.length}`; tips();
}
const SAY = { jump: () => A.kick(3.4), land: v => { A.kick(-Math.min(6, v * .3)); if (v > 7) L.burst(pl.p.clone().addScaledVector(pl.up, -.4), Math.min(16, v | 0), ['#e9d9b4', '#cdb98d'], 2.2, .15, .45, 0, .2); if (v > 18) shake = .25; }, glide: () => A.kick(-2), splash: v => L.burst(pl.p.clone().setLength(R + .1), 10 + v, ['#eef4dc', '#8fd8cc'], 1.6 + v * .16, .14, .6, 12, 1.4), grip: () => A.kick(-1.4), hop: () => A.kick(2.6), mantle: () => A.kick(2), uproot: t => { pulled.add(t.id); L.refresh(); shake = .3; L.burst(t.box.c.clone().addScaledVector(t.dir, 2), 26, ['#' + t.col.getHexString(), '#8a5344', '#e9d9b4'], 3.4, .22, .9, 5, .7); uni('tree', '나무 뽑기', 5); }, glue: p => { stop = .05; L.burst(p, 14, ['#fff2a8', '#7fe0d0'], 3, .12, .45, 0); shake = .12; }, toss: () => { A.kick(-2.5); stop = .03; }, grab: () => A.kick(1.5), split: () => { shake = .1; } };
P.events.hit = (p, v, o) => { const d = p.distanceTo(pl.p); if (d > 34) return; if (!hitT) { S.play.hit(v * Math.max(.1, 1 - d / 34)); hitT = 6; } if (v > 7) { L.burst(p, Math.min(14, v), ['#e9d9b4', '#b9a27a'], v * .22, .17, .5, 3); if (o.m > 8 && d < 14) shake = Math.max(shake, Math.min(.4, v * .02)); } }; let hitT = 0;

// ── 카메라 ──
const cu = pl.up.clone(), cp = new V(), tg = new V().copy(pl.p), a = new V(), b = new V(), Rt = new V(), pos = new V(), pre = pl.p.clone(), dirv = new V(); F.copy(pl.face); let fov = 55, dcur = 7.5; cam.position.copy(pl.p).addScaledVector(pl.up, 5);
function camera(dt) {
  cu.lerp(pl.up, 1 - Math.exp(-dt * 12)).normalize(); F.addScaledVector(cu, -F.dot(cu)).normalize(); const now = performance.now(), mx = inp.x, idle = now - lastLook > 900; let turn = yawIn; yawIn = 0; if (key.ArrowLeft) turn += dt * 2.2; if (key.ArrowRight) turn -= dt * 2.2;
  Rt.crossVectors(F, cu); if (idle && pl.moving && pl.st !== 'climb') turn -= mx * dt * (pl.st === 'glide' ? 1.9 : 1.25); if (idle && (pl.st === 'climb' || pl.st === 'seat')) { a.copy(pl.face); const s = b.crossVectors(F, a).dot(cu); turn += s * dt * 2.6; }
  F.applyAxisAngle(cu, turn).normalize(); Rt.crossVectors(F, cu).normalize(); const port = innerHeight > innerWidth, sp = pl.v.length(); if (idle && pl.st === 'glide') pitch += (.42 - pitch) * dt * .8; if (idle && pl.st === 'climb') pitch += (.1 - pitch) * dt;
  const want = (port ? 8.2 : 7) * zoom + (pl.st === 'glide' ? 2.2 : 0) + (pl.st === 'seat' ? 4 : 0) + (pl.held ? pl.held.rad * .7 : 0); dist += (want - dist) * (1 - Math.exp(-dt * 3));
  // 앞을 조금 미리 보고, 벽 뒤로 들어가지 않는다
  a.copy(pos).addScaledVector(cu, port ? 1.25 : .95).addScaledVector(b.copy(pl.v).addScaledVector(cu, -pl.v.dot(cu)), .07); tg.lerp(a, 1 - Math.exp(-dt * 14)); if (tg.distanceTo(a) > 3) tg.copy(a); dirv.copy(F).multiplyScalar(-Math.cos(pitch)).addScaledVector(cu, Math.sin(pitch)); let d = dist;
  for (let s = .8; s < dist; s += .45) { cp.copy(tg).addScaledVector(dirv, s); const floor = R + Math.max(heightAt(cp), -.1) + .35; let hit = cp.length() < floor; if (!hit) for (const B of boxesAt(cp)) if (B.kind === 'block') { a.subVectors(cp, B.c).applyQuaternion(B.iq); if (Math.abs(a.x) < B.h.x + .3 && Math.abs(a.y) < B.h.y + .3 && Math.abs(a.z) < B.h.z + .3) hit = true; } if (hit) { d = Math.max(1.6, s - .45); break; } }
  dcur = d < dcur ? d + (dcur - d) * Math.exp(-dt * 22) : dcur + (d - dcur) * (1 - Math.exp(-dt * 4)); cam.position.copy(tg).addScaledVector(dirv, dcur); const fl = R + Math.max(heightAt(cam.position), 0) + .4; if (cam.position.length() < fl) cam.position.setLength(fl);
  if (!playing) { // 첫 화면: 앞모습을 보며 천천히 돈다
    a.copy(pl.face).applyAxisAngle(cu, .55 + Math.sin(L.U.t.value * .25) * .35); cam.position.copy(pos).addScaledVector(a, port ? 5.4 : 5).addScaledVector(cu, .7); tg.copy(pos).addScaledVector(cu, port ? 1.15 : .9); const f0 = R + heightAt(cam.position) + .4; if (cam.position.length() < f0) cam.position.setLength(f0); }
  if (shake > 0 && !calm.matches) { shake = Math.max(0, shake - dt * 1.3); cam.position.addScaledVector(Rt, (Math.random() - .5) * shake).addScaledVector(cu, (Math.random() - .5) * shake); }
  cam.up.copy(cu); cam.lookAt(tg); const f = (port ? 58 : 50) + Math.min(13, Math.max(0, sp - 7) * 1.1); fov += (f - fov) * (1 - Math.exp(-dt * 4)); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
}

// ── 반복 ──
const inp = { x: 0, y: 0, jump: false, held: false, fwd: F, right: Rt, pitch: 0 }; let last = performance.now(), acc = 0, slow = 0, frames = 0, jt = 0; const DT = 1 / 60;
function tick() {
  pre.copy(pl.p); for (const o of P.bodies) if (!o.sleep) { for (const s of o.parts) { (s.pp ||= new V()).copy(s.wp); (s.pq ||= new T.Quaternion()).copy(s.wq); } }
  H.update(DT, inp); inp.jump = false; P.step(DT, VENTS); if (hitT) hitT--;
  for (const [e, x] of pl.ev) { S.play[e]?.(x); SAY[e]?.(x); } pl.ev.length = 0;
  STARS.forEach((s, i) => { if (got.has(i)) return; let t = s.distanceTo(pl.p) < 1.5; if (!t) for (const o of P.bodies) if (!o.sleep && s.distanceTo(o.p) < o.rad + .7) { t = true; break; } if (!t) return; got.add(i); L.starM[i].visible = false; L.burst(s, 34, ['#ffd84a', '#fff6cf', '#ef7d3b'], 4.4, .18, .9, 1); L.flash(calm.matches ? 0 : .16); stop = .09; shake = .15; save(); const all = got.size === STARS.length; S.play[all ? 'all' : 'star'](); toast(all ? '별조각을 전부 찾았어!' : `별조각 ${got.size}개째`); uni('star' + i, `별조각 ${i + 1}번`, 3); if (all) uni('all', '행성의 별을 전부', 50); });
  flew = pl.st === 'seat' && pl.p.length() - R > 18 ? flew + DT : 0; if (flew > 5) { flew = -1e9; uni('fly', '직접 만든 탈것으로 날기', 15); }
}
function loop(t) {
  requestAnimationFrame(loop); let dt = Math.min(.1, (t - last) / 1000); last = t; if (dt <= 0) return; frames++; if (dt > .029) slow++; if (frames === 100) { if (slow > 55) L.lower(); frames = slow = 0; }
  const kx = (key.KeyD || 0) - (key.KeyA || 0), ky = (key.KeyW || key.ArrowUp || 0) - (key.KeyS || key.ArrowDown || 0), l = Math.hypot(kx, ky) || 1; inp.x = playing ? stick.x + kx / l : 0; inp.y = playing ? stick.y + ky / l : 0; inp.held = jumpHold; inp.pitch = .35 - pitch * .6; if (jumpHit) { inp.jump = true; jumpHit = false; }
  if (stop > 0) stop -= dt; else { acc += dt; let n = 0; while (acc >= DT && n++ < 5) { tick(); acc -= DT; } if (acc > DT) acc = 0; } const al = acc / DT; pos.lerpVectors(pre, pl.p, al); if (pre.distanceTo(pl.p) > 3) pos.copy(pl.p);
  for (const o of P.bodies) for (const s of o.parts) { if (o.sleep || !s.pp || s.pp.distanceTo(s.wp) > 3) { s.dp = s.wp; s.dq = s.wq; } else { s.dp = (s.dv ||= new V()).lerpVectors(s.pp, s.wp, al); s.dq = (s.dw ||= new T.Quaternion()).slerpQuaternions(s.pq, s.wq, al); } }
  if (pl.seat) pos.copy(pl.seat.dp).addScaledVector(a.set(0, 1, 0).applyQuaternion(pl.seat.dq), .85);
  if (playing) hud(); A.animate(dt, pos); camera(dt); fx(dt); L.drawBodies(P.bodies, al, hot, pl.held); const day = L.render(dt, pos); document.documentElement.dataset.night = day < .4 ? 1 : 0;
}
function fx(dt) {
  const u = pl.up, low = pl.st === 'air' || pl.st === 'glide'; L.mark.visible = low; if (low) { const h = R + Math.max(0, heightAt(pos)); L.mark.position.copy(pos).setLength(h + .12); L.mark.quaternion.setFromUnitVectors(a.set(0, 1, 0), u); const s = 1 + (pos.length() - h) * .05; L.mark.scale.setScalar(s); }
  if (A.foot) { const h = heightAt(pl.p); S.play.foot(pl.on ? 'rock' : h < .9 ? 'sand' : 'grass'); L.burst(a.copy(pos).addScaledVector(u, -.42), 2, h < .9 ? '#f0d694' : '#cdd08a', .9, .11, .32, 0, .4); }
  S.wind(pl.st === 'glide' ? .55 + Math.min(.4, pl.v.length() * .02) : pl.st === 'air' ? Math.min(.6, pl.v.length() * .02) : 0); let jets = 0; jt += dt; const go = jt > .03; if (go) jt = 0;
  for (const o of P.bodies) if (o.on > 0) for (const s of o.parts) if (s.t === 'rocket') { jets = Math.max(jets, 1 - s.wp.distanceTo(pl.p) / 40); if (go) { a.set(0, 0, -1).applyQuaternion(s.wq); b.copy(s.dp).addScaledVector(a, .8); for (let i = 0; i < 2; i++) L.puff(b, a.clone().multiplyScalar(7 + Math.random() * 4).add(o.v).add(new V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(2)), ['#fff6cf', '#ffc23d', '#ef6a35', '#8a7a86'][Math.random() * 4 | 0], .16 + Math.random() * .2, .4); } } S.engine(Math.max(0, jets));
  if (go) { if (pl.held) for (let i = 1; i < 5; i++) { const k = (i + L.U.t.value * 5 % 1) / 5; L.puff(a.copy(pos).addScaledVector(u, .1).addScaledVector(pl.face, .35).lerp(pl.held.p, k), b.set(0, 0, 0), i % 2 ? '#7fe0d0' : '#fff2a8', .09, .05); }
    if (pl.st === 'glide' && pl.v.length() > 8) for (const s of [-1, 1]) L.puff(a.copy(pos).addScaledVector(u, 1).addScaledVector(b.crossVectors(u, pl.face), s * 1.35), b.set(0, 0, 0), '#fdf6e6', .07, .45);
    for (const v of VENTS) if (v.dir.dot(u) > .5 && Math.random() < .55) { const q = frame(v.dir), an = Math.random() * 6.28, rr = Math.random() * v.r; L.puff(a.set(Math.cos(an) * rr, 0, Math.sin(an) * rr).applyQuaternion(q).add(v.dir.clone().multiplyScalar(R + Math.max(0, heightAt(v.dir)) + Math.random() * v.h * .7)), b.copy(v.dir).multiplyScalar(13), '#f2f5e4', .12, .8); } }
}
function begin() { if (playing) return; playing = true; S.start(); S.play.make(); $('title').hidden = true; $('hud').hidden = false; }
$('go').addEventListener('click', begin); $('snd').addEventListener('click', () => { S.start(); $('snd').textContent = S.mute() ? '소리 켬' : '소리 끔'; }); $('snd').textContent = S.on ? '소리 켬' : '소리 끔';
$('home').addEventListener('click', () => { if (pl.held) H.drop(); if (pl.seat) { const o = P.bodies.find(k => k.parts.includes(pl.seat)); if (o) o.rider = false; pl.seat = null; } H.teleport(ground(PLACE.spawn, .6)); pre.copy(pl.p); tg.copy(pl.p); tray(false); });
let sure = 0; $('reset').addEventListener('click', () => { if (performance.now() - sure > 3000) { sure = performance.now(); return toast('한 번 더 누르면 별과 만든 것이 전부 처음으로 돌아가'); } wiped = true; try { localStorage.removeItem(KEY); localStorage.removeItem('planet_tip'); } catch {} location.reload(); });
if (location.hash === '#test') Object.assign(window, { G: { P, H, L, pl, act, make, begin, F, V, T, STARS, PLACE, ground, set pitch(v) { pitch = v; lastLook = performance.now() + 1e6; }, snap() { tg.copy(pl.p); pre.copy(pl.p); cu.copy(pl.p).normalize(); }, W: { TREES, VENTS, heightAt } } });
$('load').hidden = true; $('go').hidden = false; requestAnimationFrame(loop);
