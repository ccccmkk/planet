// 퍼즐과 전망대의 자리. world.js가 이 자리에 돌판을 깔고, quest.js가 규칙을 돌린다
// at: [장소, 옆으로, 앞으로], gift: 풀면 받는 것
export const TRIALS = [
  { id: 'r1', pl: 'home', kind: 'beam', at: ['ruins', 27, 6], name: '거울 제단', gift: 'part', what: '항법 장치', from: [-3, -2], dir: 0, to: [3, 2], mir: [[0, -2, 3], [0, 2, 4]], wall: [[2, -2]] },
  { id: 'r2', pl: 'home', kind: 'plate', at: ['desert', -34, -14], name: '무게 제단', gift: 'part', what: '연료 통', need: [[-2.6, 0, 4], [0, -1.6, 8], [2.6, 0, 11]] },
  { id: 'r3', pl: 'home', kind: 'order', at: ['town', -34, -8], name: '종 제단', gift: 'part', what: '엔진 코일', len: 4 },
  { id: 's1', pl: 'home', kind: 'ring', at: ['spawn', -26, 16], name: '바람 고리', gift: 'hook', n: 8, r: 19, time: 34, hop: 1.1 },
  { id: 's2', pl: 'home', kind: 'beam', at: ['crystal', -34, 24], name: '수정 거울', gift: 'step', from: [-3, 0], dir: 0, to: [3, -2], mir: [[-1, 0, 2], [1, 2, 5], [1, -2, 1]], wall: [[3, 0], [-1, -2]] },
  { id: 's3', pl: 'home', kind: 'order', at: ['blossom', -22, 26], name: '벚꽃 종', gift: 'pull', len: 5 },
  { id: 'c1', pl: 'moon', kind: 'ring', at: ['crater', 0, 0], name: '달 고리', gift: 'core', n: 9, r: 15, time: 42, hop: 3 },
  { id: 'c2', pl: 'ocean', kind: 'plate', at: ['atoll', 17, 0], name: '조개 저울', gift: 'core', need: [[-2.6, 1.2, 8], [2.6, 1.2, 8], [-1.4, -2, 11], [1.6, -2, 4]] },
  { id: 'c3', pl: 'ember', kind: 'beam', at: ['forge', 22, 4], name: '불빛 거울', gift: 'core', from: [-3, 3], dir: 0, to: [3, 0], mir: [[0, 3, 6], [-2, 1, 5], [-2, -2, 3], [1, -2, 2]], wall: [[2, 1], [1, 0], [3, -2], [0, 0]] },
  { id: 'c4', pl: 'shroom', kind: 'order', at: ['ring', 0, 0], name: '요정의 종', gift: 'core', len: 6 },
];
export const GAP = 2.1, DAIS = 7.4; // 거울 사이 간격, 돌판 반쪽
// 거울: 각도 한 칸은 22.5도. 빛은 45도 단위로만 간다
export function trace(t, rot) { // 빛이 지나는 점들과, 과녁에 닿았는지
  const pts = [t.from], dv = k => [Math.round(Math.cos(k * Math.PI / 4)), Math.round(Math.sin(k * Math.PI / 4))]; let [x, z] = t.from, k = t.dir;
  for (let n = 0; n < 60; n++) { const [a, b] = dv(k); x += a; z += b; if (Math.abs(x) > 3 || Math.abs(z) > 3) { pts.push([x - a * .5, z - b * .5]); return { pts, ok: false }; }
    if (x === t.to[0] && z === t.to[1]) { pts.push([x, z]); return { pts, ok: true }; } if (t.wall?.some(w => w[0] === x && w[1] === z)) { pts.push([x - a * .3, z - b * .3]); return { pts, ok: false }; }
    const m = t.mir.findIndex(m => m[0] === x && m[1] === z); if (m >= 0) { pts.push([x, z]); const o = ((rot[m] + 4 - k) % 8 + 8) % 8; if (o === ((k + 4) % 8)) { return { pts, ok: false }; } k = o; if (pts.length > 14) return { pts, ok: false }; } }
  return { pts, ok: false };
}
