// 같이 하기: Supabase 실시간 채널 하나가 행성 하나다. 표는 안 쓴다.
// 1초에 네 번만 보내고 사이는 가던 방향으로 짐작한다(외삽). 물건은 마지막에 만진 사람이 주인이다.
const URL0 = 'wss://jolaonlxlmnrqdusxjla.supabase.co/realtime/v1/websocket', KEY = 'sb_publishable_PpfXfhApmleTWvJ20Fwd0A_5c2Uz2Ky'; // 공개용 키
import { Vector3 as V, Quaternion as Q } from 'three';
import { pid, PLANETS, at } from './world.js';
import { ship } from './ship.js';
import { bodies, TYPES, makeBody, place, wake, events, setPrefix } from './physics.js';
export const MAX = 6, cid = Math.random().toString(36).slice(2, 10);
export const net = { on: false, ready: false, room: '', peers: new Map(), hook: {} };
let ws, ref = 0, beat, topic = '', me = null, tries = 0, acc = 0, idle = 0, sent = '', goneQ = [], quiet = false, asked = 0, synced = false, roomN = 1, fixed = null, joinT = 0;
const ST = new Set(['ground', 'air', 'climb', 'glide', 'swim', 'seat', 'bike', 'dive', 'ship']), num = (a, n, lim = 1e3) => Array.isArray(a) && a.length === n && a.every(x => Number.isFinite(x) && Math.abs(x) <= lim), r2 = v => [Math.round(v.x * 100) / 100, Math.round(v.y * 100) / 100, Math.round(v.z * 100) / 100], r4 = q => [q.x, q.y, q.z, q.w].map(x => Math.round(x * 1e4) / 1e4), str = (s, n) => typeof s === 'string' && s.length <= n;
const push = (event, payload, tp = topic) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ topic: tp, event, payload, ref: String(++ref), join_ref: '1' })); };
const say = (event, p) => push('broadcast', { type: 'broadcast', event, payload: { ...p, i: cid, z: pid } }); // z: 어느 별에 있나. 물건과 나무는 같은 별 사람끼리만 맞춘다
export function moved(off) { for (const p of net.peers.values()) { p.p.add(off); p.tp.add(off); } synced = false; asked = 0; sent = ''; goneQ.length = 0; }
export const arrived = () => { if (net.on && net.ready) ask(); };
export function join(meta, room) { me = { ...meta, t: Date.now() }; joinT = performance.now(); fixed = room || null; roomN = 1; tries = 0; net.on = true; setPrefix(cid + '-'); open(); }
export function leave() { net.on = false; clearInterval(beat); ws?.close(); ws = null; for (const id of [...net.peers.keys()]) drop(id); net.ready = false; }
function open() {
  topic = 'realtime:planet3-' + (fixed ? 'r-' + fixed : roomN); net.room = fixed || String(roomN); net.ready = false; synced = false; asked = 0; let s; try { s = ws = new WebSocket(URL0 + '?apikey=' + KEY + '&vsn=1.0.0'); } catch { return fail(); }
  s.onopen = () => { push('phx_join', { config: { broadcast: { ack: false, self: false }, presence: { key: cid, enabled: true }, private: false } }); clearInterval(beat); beat = setInterval(() => push('heartbeat', {}, 'phoenix'), 25000); };
  s.onmessage = e => { if (s !== ws) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.topic !== topic) return;
    if (m.event === 'phx_reply' && !net.ready && m.payload?.status === 'ok') { net.ready = true; tries = 0; push('presence', { type: 'presence', event: 'track', payload: me }); net.hook.ready?.(); }
    else if (m.event === 'presence_state') { for (const k in m.payload) put(k, m.payload[k].metas); full(); ask(); }
    else if (m.event === 'presence_diff') { for (const k in m.payload.leaves) if (!(k in m.payload.joins)) drop(k); for (const k in m.payload.joins) put(k, m.payload.joins[k].metas); full(); ask(); }
    else if (m.event === 'broadcast') { const p = m.payload?.payload; if (p && typeof p === 'object' && str(p.i, 12) && p.i !== cid) try { recv(m.payload.event, p); } catch (x) { console.warn('net', x); } } };
  s.onclose = () => { if (s !== ws) return; fail(); };
}
function fail() { clearInterval(beat); for (const id of [...net.peers.keys()]) drop(id); net.ready = false; ws = null; if (!net.on) return; if (++tries > 6) { net.on = false; net.hook.lost?.(); return; } if (tries === 1) net.hook.retry?.(); setTimeout(() => { if (net.on && !ws) open(); }, Math.min(12000, 900 * 2 ** tries)); }
function full() { // 먼저 온 사람부터 여섯 명까지. 넘치면 다음 행성으로 간다
  const l = [...net.peers.values()].map(p => [p.t, p.id]); if (l.filter(([t, id]) => t < me.t || (t === me.t && id < cid)).length < MAX) return; if (fixed) { net.on = false; const s = ws; ws = null; s.close(); for (const id of [...net.peers.keys()]) drop(id); return net.hook.fullRoom?.(); } roomN++; const s = ws; ws = null; clearInterval(beat); s.close(); for (const id of [...net.peers.keys()]) drop(id); open();
}
function put(k, metas) { const x = metas?.[metas.length - 1]; if (!x || k === cid || net.peers.has(k) || !str(k, 12)) return; const p = { id: k, nick: str(x.nick, 40) ? x.nick.slice(0, 12) : '우주인', c: Math.abs(x.c | 0) % 6, t: +x.t || 0, p: new V(), up: new V(0, 1, 0), v: new V(), face: new V(0, 0, 1), n: new V(0, 1, 0), tp: new V(), tv: new V(), rt: 0, st: 'ground', moving: 0, held: null, seat: null, on: null, dashT: 0, pound: 0, boost: 0, slip: 0, vf: 0, steer: 0, throwT: 0, charge: 0, climbDir: 0, surf: 'grass', seen: false, z: 'home', sq: null }; net.peers.set(k, p); net.hook.join?.(p); sent = ''; }
function drop(k) { const p = net.peers.get(k); if (!p) return; net.peers.delete(k); net.hook.leave?.(p); }
const oldest = () => [...net.peers.values()].filter(p => p.z === pid && (p.t < me.t || pid !== 'home')).sort((a, b) => a.t - b.t)[0];
function ask() { if (synced || asked) return; const o = oldest(); if (!o) return; asked = performance.now(); say('hi', { to: o.id }); setTimeout(() => { if (!synced) { asked = 0; if (performance.now() - joinT < 15000) ask(); } }, 3500); }

// ── 물건 ──
const enc = (o, parts) => [o.gid, o.sig, parts ? o.parts.map(s => [s.t, r3(s.lp), r4(s.lq)]) : 0, r2(o.p), r4(o.q), r2(o.v), r2(o.w), o.on > 0 ? Math.round(o.on * 10) / 10 : 0, o.sleep ? 1 : 0], r3 = v => [v.x, v.y, v.z].map(x => Math.round(x * 1e3) / 1e3);
const okParts = l => Array.isArray(l) && l.length > 0 && l.length <= 60 && l.every(x => Array.isArray(x) && Object.hasOwn(TYPES, x[0]) && num(x[1], 3, 40) && num(x[2], 4, 1.01));
function apply(d, now, final) {
  if (!Array.isArray(d)) return; const [gid, sig, parts, p, q, v, w, on, sl] = d; if (!str(gid, 32) || !str(sig, 32) || !num(p, 3, 900) || !num(q, 4, 1.01) || !num(v, 3, 60) || !num(w, 3, 40)) return;
  let o = bodies.find(x => x.gid === gid); if (o && net.hook.mine?.(o)) return;
  if (!o || o.sig !== sig) { if (!okParts(parts) || (!o && bodies.length > 460)) return; quiet = true; if (o) { net.hook.remake?.(o); bodies.splice(bodies.indexOf(o), 1); } o = makeBody(parts.map(([t, lp, lq]) => ({ t, p: new V(...lp), q: new Q(...lq).normalize() })), gid); o.sig = sig; quiet = false; o.p.set(...p); o.q.set(...q).normalize(); place(o); }
  o.own = 0; o.on = Math.max(0, Math.min(20, +on || 0)); o.np = new V(...p); o.nq = new Q(...q).normalize(); o.nv = new V(...v); o.nw = new V(...w); o.nt = now;
  if (final || sl) { o.p.copy(o.np); o.q.copy(o.nq); o.v.set(0, 0, 0); o.w.set(0, 0, 0); place(o); o.held = false; o.sleep = true; } else { if (o.p.distanceTo(o.np) > 9) { o.p.copy(o.np); o.q.copy(o.nq); place(o); } o.held = 'net'; o.sleep = false; }
}
export function carry(dt) { const now = performance.now(), dq = new Q(); for (const o of bodies) if (o.held === 'net') { // 남이 움직이는 물건을 그 자리로 끌고 간다
  const age = (now - o.nt) / 1000; if (age > 1.6) { o.held = false; wake(o); continue; } const e = Math.min(.45, age); o.v.copy(o.np).addScaledVector(o.nv, e).sub(o.p).multiplyScalar(8).addScaledVector(o.nv, .6).clampLength(0, 45); dq.copy(o.nq).multiply(o.q.clone().invert()); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w); const a = 2 * Math.acos(Math.min(1, dq.w)), s = Math.sqrt(Math.max(0, 1 - dq.w * dq.w)); if (s > 1e-3) o.w.set(dq.x, dq.y, dq.z).multiplyScalar(a / s * 8).clampLength(0, 14); else o.w.set(0, 0, 0); } }
events.gone = o => { if (net.on && !quiet) goneQ.push(o.gid); };
export const treeGone = id => { if (net.on) say('x', { g: [], t: [id] }); };
export const town = (t, x, z, f) => { if (net.on) say('c', { t: t.id, d: t.id === 'v' || t.city ? 0 : [...t.dir.toArray().map(n => +n.toFixed(5)), +t.yaw.toFixed(3)], x, y: z, f }); };
export const emote = () => { if (net.on) say('e', {}); };

// ── 받기 ──
function recv(ev, m) {
  const p = net.peers.get(m.i), now = performance.now(), z = Object.hasOwn(PLANETS, m.z) ? m.z : 'home', same = z === pid;
  if (ev === 'u' && p) { if (!num(m.p, 3, 4000) || !num(m.f, 3, 1.1) || !num(m.v, 3, 220)) return; p.z = z; p.tp.set(...m.p); if (!same) p.tp.add(at(z)).sub(at(pid)); p.sq = num(m.w, 4, 1.01) ? new Q(...m.w).normalize() : null; p.tv.set(...m.v); p.rt = now; if (!p.seen || p.p.distanceTo(p.tp) > (p.st === 'ship' ? 90 : 10)) { p.p.copy(p.tp); p.seen = true; } p.tf = new V(...m.f); if (num(m.n, 3, 1.1)) p.tn = new V(...m.n); p.st = ST.has(m.s) ? m.s : 'ground'; p.moving = +m.m || 0; p.surf = str(m.u, 8) ? m.u : 'grass'; p.slip = Math.max(-20, Math.min(20, +m.d || 0)); p.steer = Math.max(-1, Math.min(1, +m.k || 0)); if (m.x) { p.dashT = m.x & 1 ? .2 : 0; p.pound = m.x & 2 ? 1 : 0; p.boost = m.x & 4 ? .4 : 0; } else p.dashT = p.pound = p.boost = 0;
    if (same && Array.isArray(m.b)) for (const d of m.b.slice(0, 12)) apply(d, now); p.held = m.h && same ? bodies.find(o => o.gid === m.h) || null : null; p.seat = null; if (same && Array.isArray(m.q)) { const o = bodies.find(o => o.gid === m.q[0]), s = o?.parts[m.q[1] | 0]; if (s?.t === 'seat') p.seat = s; else if (p.st === 'seat') p.st = 'air'; } else if (p.st === 'seat') p.st = 'air'; }
  else if (ev === 'x' && same) { quiet = true; for (const g of (Array.isArray(m.g) ? m.g : []).slice(0, 40)) { const o = bodies.find(x => x.gid === g); if (o && !net.hook.mine?.(o)) { net.hook.remake?.(o); bodies.splice(bodies.indexOf(o), 1); } } quiet = false; for (const t of (Array.isArray(m.t) ? m.t : []).slice(0, 300)) if (Number.isInteger(t)) net.hook.tree?.(t); }
  else if (ev === 'c' && same && str(m.t, 12) && [m.x, m.y, m.f].every(Number.isInteger) && Math.abs(m.x) < 30 && Math.abs(m.y) < 30 && m.f >= -1 && m.f < 1100) net.hook.town?.(m);
  else if (ev === 'e' && p) net.hook.emote?.(p);
  else if (ev === 'hi' && m.to === cid && same) { const l = bodies.filter(o => !net.hook.pristine?.(o)).slice(0, 300).map(o => enc(o, true)); for (let i = 0; i < l.length || i === 0; i += 40) say('w', { to: m.i, k: i, n: l.length, b: l.slice(i, i + 40), t: i ? [] : net.hook.trees?.() || [], g: i ? [] : net.hook.missing?.() || [], tw: i ? 0 : net.hook.towns?.() || 0 }); }
  else if (ev === 'w' && same && m.to === cid && !synced && Array.isArray(m.b)) { if (m.tw) net.hook.setTowns?.(m.tw); net.wb ||= []; if (m.k === 0) net.wb = []; net.wb.push(...m.b.slice(0, 40)); if (m.k === 0) net.wg = (Array.isArray(m.g) ? m.g : []).slice(0, 400); for (const t of (m.t || []).slice(0, 300)) if (Number.isInteger(t)) net.hook.tree?.(t); if (net.wb.length >= Math.min(300, +m.n || 0)) { synced = true; quiet = true; const no = new Set(net.wg); for (const o of [...bodies]) if (no.has(o.gid) && !net.hook.mine?.(o)) bodies.splice(bodies.indexOf(o), 1); quiet = false; for (const d of net.wb) apply(d, now, true); net.wb = null; for (const o of bodies) wake(o); net.hook.synced?.(); } }
}
// ── 보내기: 혼자면 아무것도 안 보내고, 가만히 있으면 거의 안 보낸다 ──
export function tick(dt, pl) {
  const now = performance.now(); for (const p of net.peers.values()) { if (!p.seen) continue; const age = Math.min(.5, (now - p.rt) / 1000), t = new V().copy(p.tp).addScaledVector(p.tv, age); p.p.lerp(t, 1 - Math.exp(-dt * 11)); p.v.lerp(p.tv, 1 - Math.exp(-dt * 10)); p.up.copy(p.p).normalize(); if (p.tf) p.face.lerp(p.tf, 1 - Math.exp(-dt * 12)); p.face.addScaledVector(p.up, -p.face.dot(p.up)).normalize(); if (p.tn) p.n.lerp(p.tn, 1 - Math.exp(-dt * 12)).normalize(); p.vf = p.v.dot(p.face); p.climbDir = p.st === 'climb' && p.tv.lengthSq() > .3 ? 1 : 0; if (p.seat) p.p.copy(p.seat.wp).addScaledVector(new V(0, 1, 0).applyQuaternion(p.seat.wq), .85); }
  if (!net.ready) { goneQ.length = 0; return; } acc += dt; idle += dt; const each = net.peers.size > 3 ? .33 : .25; if (acc < each) return; acc = 0;
  for (const o of bodies) if (o.own) { const act = pl.held === o || o.rider || o.on > 0; if (act || o.own === 1) { o.own = 2; o.ownT = now; } }
  if (!net.peers.size) { goneQ.length = 0; for (const o of bodies) o.own = 0; return; } if (goneQ.length) say('x', { g: goneQ.splice(0, 40), t: [] });
  const b = []; for (const o of bodies) if (o.own && o.held !== 'net' && b.length < 10) { const done = !o.held && !o.rider && (o.sleep || now - o.ownT > 7000), fresh = o.sentSig !== o.sig || now - (o.sentT || 0) > 3000; b.push(enc(o, fresh || done)); if (fresh || done) { o.sentSig = o.sig; o.sentT = now; } if (done) o.own = 0; }
  const seat = pl.seat && bodies.find(o => o.parts.includes(pl.seat)), v = pl.st === 'climb' && pl.last ? pl.p.clone().sub(pl.last).divideScalar(each) : pl.v; pl.last = pl.p.clone(); const m = { p: r2(pl.p), f: r2(pl.face), v: r2(v), s: pl.st, m: Math.round(pl.moving * 10) / 10 }; if (pl.st === 'ship') m.w = r4(ship.q); if (pl.st === 'climb' || pl.st === 'bike') m.n = r2(pl.n); if (pl.st === 'bike') { m.d = Math.round(pl.slip * 10) / 10; m.k = Math.round(pl.steer * 100) / 100; m.u = pl.surf; } if (pl.held) m.h = pl.held.gid; if (seat) m.q = [seat.gid, seat.parts.indexOf(pl.seat)]; const x = (pl.dashT > 0 ? 1 : 0) | (pl.pound ? 2 : 0) | (pl.boost > 0 ? 4 : 0); if (x) m.x = x;
  const key = JSON.stringify(m); if (!b.length && key === sent && idle < 8) return; sent = key; idle = 0; if (b.length) m.b = b; say('u', m);
}
