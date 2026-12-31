// 행성의 크기와 지역 이름. 지형을 굽는 tools/bake.mjs와 게임이 같이 쓴다
import { Vector3 as V } from 'three';
export const R = 200, N = 224, M = N + 1; // 반지름, 정육면체 한 면의 칸 수
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let f = x - X, g = y - Y, h = z - Z;
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); h = h * h * (3 - 2 * h);
  const l = (a, b, t) => a + (b - a) * t, c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), f), l(c(0, 1, 0), c(1, 1, 0), f), g), l(l(c(0, 0, 1), c(1, 0, 1), f), l(c(0, 1, 1), c(1, 1, 1), f), g), h) * 2 - 1;
}
export const nz = (d, s, o = 0) => noise(d.x * R / s + o, d.y * R / s + o * 1.3, d.z * R / s - o); // s: 무늬 크기(걸음)
export const D = (x, y, z) => new V(x, y, z).normalize();
export const ang = (a, b) => Math.acos(clamp(a.dot(b), -1, 1)) * R; // 지표면 거리
export const PLACE = {
  spawn: D(0, 1, .12), tower: D(.5, .8, -.42), volcano: D(-.75, -.35, -.6), forest: D(-.72, .62, .3), canyon: D(.55, .15, .85), snow: D(.45, -.85, -.2), ruins: D(.95, -.1, -.3), beach: D(-.3, .25, .95),
  town: D(.27, .93, .22), desert: D(.15, -.5, .85), blossom: D(-.28, .72, -.65), swamp: D(-.97, .12, .22), crystal: D(.12, -.32, -.95), giant: D(-.62, -.55, .56), wreck: D(.8, .55, .28), sky: D(.12, .8, .58),
};
export const NAMES = { spawn: '시작점', tower: '등대탑', volcano: '화산', forest: '가을 숲', canyon: '협곡', snow: '설산', ruins: '유적', beach: '해변', town: '마을', desert: '사막', blossom: '벚꽃 언덕', swamp: '늪', crystal: '수정 고원', giant: '큰 나무', wreck: '난파선', sky: '하늘 계단' };
// 지역: 이름 → [반지름, 바이옴]. 바이옴 0 초원 1 숲 2 협곡 3 눈 4 화산 5 사막 6 벚꽃 7 늪 8 수정
export const REGION = { forest: [66, 1], canyon: [58, 2], snow: [70, 3], volcano: [62, 4], desert: [68, 5], blossom: [52, 6], swamp: [50, 7], crystal: [46, 8], ruins: [24, 0], tower: [26, 0], town: [27, 0], giant: [26, 0], sky: [20, 0], beach: [30, 0], wreck: [22, 0] };
const old = [D(.72, .1, .72), D(-.35, .9, -.42), D(-.9, .1, .45), D(-.2, -.7, .7)];
export const MESA = [ // 방향, 반지름, 높이
  [PLACE.tower, 19, 8], [PLACE.canyon, 46, 8], [PLACE.canyon, 30, 9], [D(.62, .24, .8), 11, 9], [old[0], 9, 14], [PLACE.ruins, 18, 6], [PLACE.snow, 60, 8], [PLACE.snow, 42, 10], [PLACE.snow, 26, 11], [PLACE.snow, 12, 12], [old[1], 9, 12], [old[2], 12, 11], [old[3], 15, 12], [PLACE.crystal, 38, 7], [PLACE.crystal, 22, 8], [D(.17, -.29, -.95), 7, 10],
];
{ const r = rng(77); for (let t = 0; t < 900 && MESA.length < 42; t++) { const d = D(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1), w = 6 + r() * 13; if (ang(d, PLACE.spawn) < 34 || Object.keys(REGION).some(k => ang(d, PLACE[k]) < REGION[k][0] + w * .6) || MESA.some(m => ang(m[0], d) < m[1] + w + 12)) continue; MESA.push([d, w, 6 + r() * 9]); if (r() < .45) MESA.push([d, w * .55, 5 + r() * 6]); } }
// 정육면체 면 → 방향
export const AX = [[[0, 0, -1], [0, 1, 0], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]];
const TN = Array.from({ length: M }, (_, i) => Math.tan((i / N * 2 - 1) * Math.PI / 4));
export const dirOf = (f, i, j, o) => { const [a, b, c] = AX[f], u = TN[i], v = TN[j]; return o.set(c[0] + a[0] * u + b[0] * v, c[1] + a[1] * u + b[1] * v, c[2] + a[2] * u + b[2] * v).normalize(); };
