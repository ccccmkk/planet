// 길 찾기: 행성을 고른 점 4만 개로 덮고 A*로 잇는다. 물과 절벽은 비싸게 쳐서 되도록 돌아간다
import { Vector3 as V } from 'three';
import { R, heightAt, normalAt, boxes, ground, D } from './world.js';
const P = [], cost = []; let NB = null, H;
export function reset() { NB = null; P.length = cost.length = 0; stopRoute(); } // 별이 바뀌면 다시 깐다
export function prepare() { // 처음 쓸 때 한 번. 큰 별은 점 4만 개, 작은 별은 만 개
  if (NB) return;
  const g = (1 + Math.sqrt(5)) / 2; for (const v of [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]]) P.push(new V(...v).normalize());
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < (R < 100 ? 5 : 6); k++) { const m = new Map(), mid = (a, b) => { const q = a < b ? a * 65536 + b : b * 65536 + a; if (!m.has(q)) { m.set(q, P.length); P.push(P[a].clone().add(P[b]).normalize()); } return m.get(q); }; F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
  NB = Array.from(P, () => []); for (const [a, b, c] of F) { NB[a].push(b); NB[b].push(c); NB[c].push(a); } // 삼각형 방향이 같아서 이웃이 겹치지 않는다
  H = P.map(p => heightAt(p)); const n = new V(), bl = boxes.filter(b => b.kind === 'block' && b.c.length() - b.rad < R + 60), q = new V(); const bh = new Map(); for (const b of bl) { const k = [b.c.x, b.c.y, b.c.z].map(v => Math.round(v / 24)); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const q = [k[0] + x, k[1] + y, k[2] + z].join(); bh.has(q) ? bh.get(q).push(b) : bh.set(q, [b]); } }
  P.forEach((p, i) => { normalAt(p, n); q.copy(p).multiplyScalar(R + H[i] + 1); cost[i] = (H[i] < -.5 ? 2.1 : 1) + (n.dot(p) < .8 ? 2.2 : 0) + ((bh.get([q.x, q.y, q.z].map(v => Math.round(v / 24)).join()) || []).some(b => b.c.distanceTo(q) < b.rad * .8 + 1) ? 5 : 0); });
}
const nearest = d => { let b = 0, s = -2; for (let i = 0; i < P.length; i++) { const x = P[i].dot(d); if (x > s) { s = x; b = i; } } return b; };
export function find(from, to, bike = false) { prepare(); // 방향 벡터 두 개 → 땅 위의 점들
  const A = D(from.x, from.y, from.z), B = D(to.x, to.y, to.z), s = nearest(A), e = nearest(B), g = new Float32Array(P.length).fill(1e9), pr = new Int32Array(P.length).fill(-1), heap = [[0, s]], done = new Uint8Array(P.length); g[s] = 0;
  const up = i => { while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, down = () => { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } };
  while (heap.length) { const [, i] = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; down(); } if (done[i]) continue; done[i] = 1; if (i === e) break;
    for (const j of NB[i]) { const dist = P[i].distanceTo(P[j]) * R, rise = H[j] - H[i], c = dist * (cost[i] + cost[j]) / 2 * (bike && H[j] < -.5 ? .6 : 1) + (rise > 1.7 ? rise * (bike ? 30 : 5) : rise < -3 ? 2 : 0), n = g[i] + c; if (n < g[j]) { g[j] = n; pr[j] = i; heap.push([n + Math.acos(Math.min(1, P[j].dot(P[e]))) * R, j]); up(heap.length - 1); } } }
  const l = []; for (let i = e; i >= 0; i = pr[i]) l.push(P[i].clone()); l.reverse(); if (l.length > 1) { l[0] = A.clone(); l[l.length - 1] = B.clone(); } else { l.length = 0; l.push(A.clone(), B.clone()); } return smoothen(l);
}
function smoothen(l) { for (let k = 0; k < 2; k++) l = l.map((p, i) => i && i < l.length - 1 ? p.clone().multiplyScalar(2).add(l[i - 1]).add(l[i + 1]).normalize() : p); return fill(l); }
export function fill(l) { // 1.6 간격으로 고르게
  const o = [l[0].clone()]; for (let i = 1; i < l.length; i++) { const d = l[i].distanceTo(l[i - 1]) * R, n = Math.max(1, Math.round(d / 1.6)); for (let k = 1; k <= n; k++) o.push(l[i - 1].clone().lerp(l[i], k / n).normalize()); } return o;
}
export const route = { l: null, i: 0, auto: false, name: '', mode: '' }; let off = 0, stuck = 0, lp = new V();
export function go(from, to, name = '', bike = false) { route.l = find(from, to, bike); route.i = 0; route.name = name; route.mode = 'find'; off = stuck = 0; }
export function draw(from, pts, bike = false) { const l = fill(pts.map(p => p.clone().normalize())), a = D(from.x, from.y, from.z); route.l = a.distanceTo(l[0]) * R > 4 ? [...find(a, l[0], bike), ...l.slice(1)] : l; route.i = 0; route.name = ''; route.mode = 'draw'; off = stuck = 0; }
export const stopRoute = () => { route.l = null; route.auto = false; };
export function follow(dt, p, bike, out) { // 다음에 갈 방향. 'done'이면 도착, 'jump'면 막혔으니 뛰어 본다
  const { l } = route; if (!l) return ''; const u = D(p.x, p.y, p.z), far = i => u.distanceTo(l[i]) * R; let b = route.i, bd = far(b); for (let i = route.i; i < Math.min(l.length, route.i + 14); i++) { const d = far(i); if (d < bd) { bd = d; b = i; } } route.i = b; if (far(l.length - 1) < (bike ? 3.4 : 1.6) && b > l.length - 8) return 'done';
  if (bd > 9) { if ((off += dt) > 1.2) { const to = l[l.length - 1]; if (route.mode === 'find') go(p, to, route.name, bike); else draw(p, l.slice(b), bike); } } else off = 0;
  const t = l[Math.min(l.length - 1, b + (bike ? 4 : 2))]; out.copy(t).sub(u); out.addScaledVector(u, -out.dot(u)); if (out.lengthSq() < 1e-9) return ''; out.normalize(); if (lp.distanceTo(p) > .5) { lp.copy(p); stuck = 0; } else stuck += dt; if (stuck > 1.1) { stuck = .5; return 'jump'; } return '';
}
