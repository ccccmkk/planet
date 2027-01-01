// 행성마다 크기, 지역 이름, 성질. 지형을 굽는 tools/bake.mjs와 게임이 같이 쓴다
import { Vector3 as V } from 'three';
export let R = 200, N = 224, M = 225, pid = 'home', cfg = null; // 지금 있는 행성의 반지름, 정육면체 한 면의 칸 수, 이름, 성질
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
// 지역: 이름 → [반지름, 바이옴]. 바이옴 0 초원 1 숲 2 협곡 3 눈 4 화산 5 사막 6 벚꽃 7 늪 8 수정
// 9 달 먼지 10 달 어두운 바다 11 산호섬 12 재 13 붉은 유리 14 버섯 숲 15 버섯 들
export const PLACE = {}, NAMES = {}, REGION = {}, MESA = [];
export const PLANETS = {
  home: { name: '고향별', R: 200, N: 224, g: 1, sea: 'water', wave: 1, air: 1, rain: 1, birds: 1, clouds: 120, at: [0, 0, 0], sky: ['#1c2a66', '#4f86b8', '#c3d8e6'], rim: '#9fd8ff', trees: 1750, deco: 620, props: 215, herds: 15, vents: 34, stars: 42,
    place: { village: D(.47198, .88135, -.02151), castle: D(-.0522, .9754, -.2140), frost: D(.6723, -.7400, .0200), oasis: D(.3828, -.2558, .8877), garden: D(-.5123, .6957, -.5035), neon: D(.8633, -.2132, .4575),
  spawn: D(0, 1, .12), tower: D(.5, .8, -.42), volcano: D(-.75, -.35, -.6), forest: D(-.72, .62, .3), canyon: D(.55, .15, .85), snow: D(.45, -.85, -.2), ruins: D(.95, -.1, -.3), beach: D(-.3, .25, .95),
  town: D(.27, .93, .22), desert: D(.15, -.5, .85), blossom: D(-.28, .72, -.65), swamp: D(-.97, .12, .22), crystal: D(.12, -.32, -.95), giant: D(-.62, -.55, .56), wreck: D(.8, .55, .28), sky: D(.12, .8, .58),
},
    names: { village: '등불 마을', castle: '왕의 성', frost: '서리 대성당', oasis: '황금 궁전', garden: '꽃비 궁궐', neon: '네온 항', spawn: '시작점', tower: '등대탑', volcano: '화산', forest: '가을 숲', canyon: '협곡', snow: '설산', ruins: '유적', beach: '해변', town: '마을', desert: '사막', blossom: '벚꽃 언덕', swamp: '늪', crystal: '수정 고원', giant: '큰 나무', wreck: '난파선', sky: '하늘 계단' },
    region: { forest: [66, 1], canyon: [58, 2], snow: [70, 3], volcano: [62, 4], desert: [68, 5], blossom: [52, 6], swamp: [50, 7], crystal: [46, 8], ruins: [24, 0], tower: [26, 0], town: [27, 0], giant: [26, 0], sky: [20, 0], beach: [30, 0], wreck: [22, 0] }, mesa: homeMesa },
  moon: { name: '달', R: 80, N: 96, g: .34, sea: 'none', wave: 0, air: 0, at: [150, 385, 215], sky: ['#0a0a1c', '#0a0a1c', '#15152e'], rim: '#dfe4ff', trees: 0, deco: 130, props: 46, herds: 3, vents: 0, stars: 10,
    place: { spawn: D(0, 1, .12), base: D(.55, .8, .1), crater: D(-.75, .3, .6), flag: D(.2, -.2, .97), icepit: D(-.3, -.9, -.3), rille: D(.8, -.1, -.6) },
    names: { spawn: '착륙지', base: '월면 기지', crater: '큰 구덩이', flag: '깃발 언덕', icepit: '얼음 구덩이', rille: '갈라진 골' }, region: { spawn: [12, 9], base: [14, 9], crater: [24, 10], flag: [12, 9], icepit: [18, 3], rille: [16, 10] } },
  ocean: { name: '파도별', R: 130, N: 144, g: .85, sea: 'water', wave: 2.3, air: 1, rain: 1, birds: 1, clouds: 60, at: [-820, 500, 330], sky: ['#1d3f7a', '#2f9fc4', '#d8f2e4'], rim: '#8ff0f0', trees: 260, deco: 150, props: 60, herds: 4, vents: 9, stars: 12,
    place: { spawn: D(0, 1, .12), atoll: D(.7, .6, .35), light: D(-.55, .6, -.58), whale: D(-.8, -.1, .6), stilts: D(.35, -.1, .93), cliff: D(.3, -.85, -.4) },
    names: { spawn: '첫 섬', atoll: '산호 고리', light: '파란 등대', whale: '고래뼈 섬', stilts: '물 위 마을', cliff: '절벽섬' }, region: { spawn: [20, 11], atoll: [26, 11], light: [15, 11], whale: [19, 11], stilts: [16, 11], cliff: [22, 11] } },
  ember: { name: '불꽃별', R: 110, N: 128, g: 1.1, sea: 'lava', wave: .5, air: .7, at: [860, -130, -740], sky: ['#3a1730', '#8a3440', '#ff9a50'], rim: '#ff9060', trees: 0, deco: 240, props: 60, herds: 3, vents: 10, stars: 12,
    place: { spawn: D(0, 1, .12), forge: D(.65, .7, -.3), crown: D(-.7, .5, .5), spires: D(-.3, -.3, -.9), black: D(.75, -.4, .5), delta: D(.05, -.95, .3) },
    names: { spawn: '식은 땅', forge: '거인의 대장간', crown: '불의 왕관', spires: '가시 들판', black: '검은 탑', delta: '용암 갈래' }, region: { spawn: [18, 12], forge: [18, 12], crown: [26, 13], spires: [24, 13], black: [16, 12], delta: [20, 12] } },
  shroom: { name: '버섯별', R: 120, N: 136, g: .7, sea: 'goo', wave: .5, air: .9, clouds: 40, at: [-330, -860, 600], sky: ['#241a4f', '#6a4fa0', '#f0b8d8'], rim: '#d8a0ff', trees: 420, deco: 300, props: 60, herds: 8, vents: 6, stars: 12,
    place: { spawn: D(0, 1, .12), king: D(.6, .55, .58), ring: D(-.7, .6, -.2), pond: D(-.4, -.4, .8), steps: D(.6, -.4, -.7), moss: D(-.5, -.75, -.45) },
    names: { spawn: '포자 언덕', king: '버섯 왕', ring: '요정 고리', pond: '보라 연못', steps: '버섯 계단', moss: '이끼 골짜기' }, region: { spawn: [16, 15], king: [20, 14], ring: [16, 15], pond: [18, 14], steps: [18, 15], moss: [20, 14] } },
};
export const at = id => PLANETS[id].v ||= new V(...PLANETS[id].at); // 태양계 안의 자리
function homeMesa() { const old = [D(.72, .1, .72), D(-.35, .9, -.42), D(-.9, .1, .45), D(-.2, -.7, .7)];
MESA.push( // 방향, 반지름, 높이
  [PLACE.tower, 19, 8], [PLACE.canyon, 46, 8], [PLACE.canyon, 30, 9], [D(.62, .24, .8), 11, 9], [old[0], 9, 14], [PLACE.ruins, 18, 6], [PLACE.snow, 60, 8], [PLACE.snow, 42, 10], [PLACE.snow, 26, 11], [PLACE.snow, 12, 12], [old[1], 9, 12], [old[2], 12, 11], [old[3], 15, 12], [PLACE.crystal, 38, 7], [PLACE.crystal, 22, 8], [D(.17, -.29, -.95), 7, 10],
  );
  { const r = rng(77); for (let t = 0; t < 900 && MESA.length < 42; t++) { const d = D(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1), w = 6 + r() * 13; if (ang(d, PLACE.spawn) < 34 || Object.keys(REGION).some(k => ang(d, PLACE[k]) < REGION[k][0] + w * .6) || MESA.some(m => ang(m[0], d) < m[1] + w + 12)) continue; MESA.push([d, w, 6 + r() * 9]); if (r() < .45) MESA.push([d, w * .55, 5 + r() * 6]); } } }
export function setPlanet(id) { // 담는 그릇은 그대로 두고 내용만 바꾼다. 다른 파일들은 같은 이름으로 계속 읽는다
  cfg = PLANETS[id]; pid = id; R = cfg.R; N = cfg.N; M = N + 1; TN = tans(); for (const [o, x] of [[PLACE, cfg.place], [NAMES, cfg.names], [REGION, cfg.region]]) { for (const k in o) delete o[k]; Object.assign(o, x); } MESA.length = 0; cfg.mesa?.();
}
// 정육면체 면 → 방향
export const AX = [[[0, 0, -1], [0, 1, 0], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]];
const tans = () => Array.from({ length: M }, (_, i) => Math.tan((i / N * 2 - 1) * Math.PI / 4)); let TN = tans();
export const dirOf = (f, i, j, o) => { const [a, b, c] = AX[f], u = TN[i], v = TN[j]; return o.set(c[0] + a[0] * u + b[0] * v, c[1] + a[1] * u + b[1] * v, c[2] + a[2] * u + b[2] * v).normalize(); };
setPlanet('home');
