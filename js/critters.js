// 몽실이: 떼 지어 다니는 동글동글한 녀석들. 뛰어오면 도망가고, 가만히 있으면 구경하러 온다. 들 수도 있다.
import { Vector3 as V } from 'three';
import { heightAt, R, cfg } from './world.js';
import { bodies, wake } from './physics.js';
const a = new V(), b = new V(), u = new V(), d = new V(), UP = new V(0, 1, 0);
export const isMong = o => o.parts.length === 1 && o.parts[0].t === 'mong';
let still = 0;
export function think(dt, pl, night, say) {
  still = pl.moving || pl.st !== 'ground' ? 0 : still + dt; const all = bodies.filter(o => isMong(o) && !o.held && o.p.distanceTo(pl.p) < 42);
  for (const o of all) {
    o.cd = (o.cd ?? Math.random()) - dt; u.copy(o.p).normalize(); o.look ||= new V(1, 0, 0).cross(u).normalize(); b.copy(UP).applyQuaternion(o.q); const low = o.p.length() - R - heightAt(o.p) < .75;
    // 오뚝이처럼 바로 서고, 가려는 쪽을 본다
    if (!o.sleep) { o.w.addScaledVector(a.crossVectors(b, u), dt * 26).multiplyScalar(1 - dt * 4); d.set(0, 0, 1).applyQuaternion(o.q); o.w.addScaledVector(u, a.crossVectors(d, o.look).dot(u) * dt * 22); }
    const near = o.p.distanceTo(pl.p), loud = near < 6 && (pl.v.length() > 9 || pl.st === 'bike'); if (loud && !(o.fear > 0)) { o.cd = 0; if (Math.random() < .5) say('squeak', o.p); } o.fear = loud ? 1.6 : Math.max(0, (o.fear || 0) - dt);
    o.nap = night && !(o.fear > 0) && near > 3; if (o.cd > 0 || !low || o.nap) continue;
    // 무리 짓기: 떨어지기, 뭉치기, 같이 가기
    d.set(0, 0, 0); let n = 0; const mid = a.set(0, 0, 0), go = new V(); for (const x of all) { if (x === o) continue; const l = x.p.distanceTo(o.p); if (l > 11) continue; n++; mid.add(x.p); if (x.look) go.add(x.look); if (l < 1.7) d.addScaledVector(b.subVectors(o.p, x.p), 1.6 / Math.max(.3, l)); } if (n) { mid.divideScalar(n); if (mid.distanceTo(o.p) > 3.4) d.addScaledVector(mid.sub(o.p).normalize(), .9); d.addScaledVector(go, .25 / n); }
    let pow = 1; if (o.fear > 0) { d.addScaledVector(b.subVectors(o.p, pl.p).normalize(), 5); pow = 1.55; } else if (still > 1.4 && near < 12) { b.subVectors(pl.p, o.p).normalize(); if (near > 2.4) d.addScaledVector(b, 2.2); else { o.look.copy(b).addScaledVector(u, -b.dot(u)).normalize(); o.cd = .5 + Math.random(); wake(o); o.v.addScaledVector(u, 2.6); o.sq = 1; if (Math.random() < .25) say('chirp', o.p); continue; } }
    d.addScaledVector(b.set(Math.random() - .5, Math.random() - .5, Math.random() - .5), 1.5); d.addScaledVector(u, -d.dot(u)); if (d.lengthSq() < .01) d.copy(o.look); d.normalize(); if (!(o.fear > 0) && heightAt(b.copy(o.p).addScaledVector(d, 2)) < .3 && cfg.sea !== 'none') d.negate(); // 물가에서는 돌아선다
    o.look.copy(d); wake(o); o.v.addScaledVector(d, 2.7 * pow - o.v.dot(d)).addScaledVector(u, 3.3 * pow); o.sq = 1; o.cd = o.fear > 0 ? .34 : .55 + Math.random() * (n ? 1.6 : .8);
  }
}
