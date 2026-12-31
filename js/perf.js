// 렉 막기: 물건 수 한도, 오래 안 쓴 것 치우기, 기기에 맞춰 화면과 물리를 줄였다 늘리기
import { bodies, tune, removeBody } from './physics.js';
import { quality } from './look.js';
export const LIMIT = 140, count = () => bodies.reduce((a, o) => a + (/^p\d/.test(o.gid) ? 0 : o.parts.length), 0); // 원래 있던 것은 안 센다
const loose = o => o.parts.length === 1 && !o.held && !o.rider && !(o.on > 0);
export function room(need, pl) { // need만큼 자리를 만든다. 붙여 만든 것과 가까이 있는 것은 안 건드린다
  let n = count() + need; if (n <= LIMIT) return true; const old = bodies.filter(o => loose(o) && !/^p\d/.test(o.gid) && o !== pl.on && o.p.distanceTo(pl.p) > 9).sort((a, b) => b.p.distanceTo(pl.p) - a.p.distanceTo(pl.p));
  for (const o of old) { if (n <= LIMIT) break; removeBody(o); n--; } return n <= LIMIT;
}
// 화면 단계: 0이 가장 곱다. 느리면 2초 만에 내리고, 넉넉하면 천천히 올린다. 올렸다가 다시 느려진 단계로는 1분 동안 안 간다
let lv = 0, sum = 0, n = 0, good = 0, ban = 9, banT = 0, work = 0; export const level = () => lv;
export function frame(dt, simMs) {
  work += (simMs - work) * .08; tune.it = work > 7 ? 5 : work > 4 ? 7 : 10; tune.crowd = work > 4; if (dt >= .1) return; sum += dt; if (++n < 90) return; const ms = sum / n * 1000; sum = n = 0; const now = performance.now(); if (now > banT) ban = 9;
  if (ms > 23 && lv < 5) { ban = lv; banT = now + 60000; lv++; good = 0; quality(lv); } else if (ms < 17.6 && lv > 0) { if (++good > 7 && lv - 1 !== ban) { good = 0; lv--; quality(lv); } } else good = 0;
}
