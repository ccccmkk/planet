// 화면: 재질, 지형, 물, 풀, 나무, 구름, 물건 모양, 도트 후처리
import * as T from 'three';
import { R, N, POS, HGT, triOf, colorOf, boxes, TREES, TUFTS, VENTS, STARS, rng, noise, heightAt } from './world.js';
import { TYPES } from './physics.js';
const V = T.Vector3, col = new T.Color();
export const U = { t: { value: 0 }, hero: { value: new V() }, sun: { value: new V(.4, .8, .45).normalize() }, amb: { value: 1 } };
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, .15, 420);
const ramp = new T.DataTexture(new Uint8Array([70, 70, 158, 255, 255]), 5, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
export const toon = new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp }), glow = new T.MeshBasicMaterial({ vertexColors: true });
const sunL = new T.DirectionalLight('#ffe7b8', 3.1), hemi = new T.HemisphereLight('#a9c4f2', '#8d6a9c', 1.5); scene.add(sunL, sunL.target, hemi);
sunL.castShadow = true; sunL.shadow.mapSize.set(1024, 1024); Object.assign(sunL.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 150 }); sunL.shadow.bias = -.002; sunL.shadow.normalBias = .06;

// ── 모양 만들기 ──
export function geo(list, smoothN = false) { // [기본 도형, 색, 위치, 회전, 크기]들을 하나로
  const p = [], n = [], c = [];
  for (const [g0, color, pos = [0, 0, 0], rot = [0, 0, 0], sc = [1, 1, 1]] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(new T.Matrix4().compose(new V(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new V(...sc))); if (g0.flat) g.computeVertexNormals();
    p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) { const f = typeof color === 'function' ? color(g.attributes.position, i) : color; col.set(f); c.push(col.r, col.g, col.b); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
}
export const box = (x, y, z) => new T.BoxGeometry(x * 2, y * 2, z * 2), ball = (r, a = 12, b = 8) => new T.SphereGeometry(r, a, b), cyl = (a, b, h, s = 8) => new T.CylinderGeometry(a, b, h, s);
const HP = Math.PI / 2;
function lump(seed) { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .86 + noise(p.getX(i) * 1.7 + seed, p.getY(i) * 1.7, p.getZ(i) * 1.7) * .22; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.flat = 1; return g; }
const star5 = (() => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + HP, r = i % 2 ? .27 : .6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: false }).translate(0, 0, -.08); })();
export const GEO = {
  crate: geo([[box(.55, .55, .55), '#d79a55'], ...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [[box(.6, .1, .1), '#9a5b3c', [0, a * .5, b * .5]], [box(.1, .6, .1), '#a8653f', [a * .5, 0, b * .5]], [box(.1, .1, .6), '#8d5238', [a * .5, b * .5, 0]]])), [box(.57, .07, .57), '#b97a46']]),
  log: geo([[cyl(.38, .38, 3.36, 9), '#8a5344', [0, 0, 0], [HP, 0, 0]], [cyl(.3, .3, 3.4, 9), '#efc888', [0, 0, 0], [HP, 0, 0]], [cyl(.14, .14, 3.42, 6), '#d99c5c', [0, 0, 0], [HP, 0, 0]], [cyl(.1, .12, .3, 5), '#7a4a40', [.3, .2, .6], [0, 0, -1]]]),
  plank: geo([[box(.3, .11, 1.5), '#e0ae68', [-.64, 0, 0]], [box(.3, .12, 1.47), '#cf9852', [0, 0, 0]], [box(.3, .11, 1.5), '#dba55e', [.64, 0, 0]], [box(.93, .13, .12), '#9a5b3c', [0, 0, 1.05]], [box(.93, .13, .12), '#9a5b3c', [0, 0, -1.05]]]),
  rock: geo([[lump(2), (p, i) => p.getY(i - i % 3) + p.getY(i - i % 3 + 1) > .45 ? '#b9b4ae' : '#8f8892', [0, 0, 0], [0, .4, 0], [.76, .62, .76]]]),
  balloon: geo([[ball(.6, 12, 10), (p, i) => { const j = i - i % 3, a = Math.atan2(p.getZ(j) + p.getZ(j + 1) + p.getZ(j + 2), p.getX(j) + p.getX(j + 1) + p.getX(j + 2)); return (Math.floor((a + Math.PI) / (Math.PI / 3) + .01) % 2) ? '#f6ead0' : '#e5484d'; }, [0, .08, 0], [0, 0, 0], [.95, 1.02, .95]], [cyl(.1, .16, .14, 6), '#b93341', [0, -.58, 0]]]),
  rocket: geo([[cyl(.27, .27, .95, 9), '#f3ead6', [0, 0, 0], [HP, 0, 0]], [cyl(.28, .28, .16, 9), '#ef7d3b', [0, 0, .28], [HP, 0, 0]], [new T.ConeGeometry(.27, .42, 9), '#e5484d', [0, 0, .67], [HP, 0, 0]], [cyl(.24, .17, .2, 8), '#3a4668', [0, 0, -.6], [HP, 0, 0]], ...[0, 1, 2, 3].map(i => [box(.04, .13, .2), '#ef7d3b', [Math.sin(i * HP) * .3, Math.cos(i * HP) * .3, -.42], [0, 0, -i * HP]])]),
  seat: geo([[box(.42, .1, .4), '#3a4668', [0, -.38, 0]], [box(.4, .1, .36), '#ef7d3b', [0, -.2, 0]], [box(.4, .36, .08), '#ef7d3b', [0, .16, -.36]], [box(.05, .3, .05), '#8d93ad', [0, .02, .36], [.25, 0, 0]], [ball(.12, 6, 5), '#e5484d', [0, .36, .44]]]),
  star: geo([[star5, '#ffd84a']]),
};

// ── 지형과 고정 상자 ──
// 무늬는 삼각형이 아니라 화면의 점마다 정한다: 절벽 지층, 풀밭 얼룩, 물가 모래
const land = toon.clone(); land.onBeforeCompile = s => {
  s.vertexShader = 'varying vec3 wp0,rk;varying float sl0;attribute vec3 rock;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwp0=position;rk=rock;sl0=dot(normal,normalize(position));');
  s.fragmentShader = `varying vec3 wp0,rk;varying float sl0;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{vec3 u0=normalize(wp0);float hh=length(wp0)-60.,a=ns(wp0*.55),b=ns(wp0*1.9),c=ns(wp0*4.7),sl=sl0+(b-.5)*.16+(c-.5)*.08;
if(sl<.79){diffuseColor.rgb=rk;float y=hh+a*1.1+b*.22,k=mod(y,2.6);float m=k<.28?.62:k<1.25?1.04:k<1.5?.86:1.16;m*=c>.68?.86:c<.24?1.08:1.;m*=step(.12,abs(fract(dot(wp0,vec3(.21,.13,.27))+a*.6)-.5))*.18+.82;diffuseColor.rgb*=m;}
else if(hh>.2&&hh<.62+a*.9)diffuseColor.rgb=mix(vec3(.80,.60,.27),vec3(.87,.68,.35),step(.5,b));
else if(hh>.6)diffuseColor.rgb*=(a*.65+b*.35>.56?1.17:a*.65+b*.35<.40?.80:1.)*(c>.8?1.12:1.);
else diffuseColor.rgb*=b>.55?1.08:.94;}`); };
const chunks = [], CH = N / 4;
{
  const a = new V(), b = new V(), c = new V(), n = new V(), m = new V(), e = new V();
  // 음영은 둘레 높이로 부드럽게, 면의 각은 조금만 남긴다
  const s1 = new V(), s2 = new V(), w1 = new V(), w2 = new V(), g1 = new V(), g2 = new V(), so = new V(), at = o => o.setLength(R + heightAt(o));
  const soft = (v, fn) => { s1.set(v.y, v.z, -v.x).cross(v).normalize(); s2.crossVectors(v, s1).normalize(); at(w1.copy(v).addScaledVector(s1, 1.1)); at(w2.copy(v).addScaledVector(s1, -1.1)); g1.subVectors(w1, w2); at(w1.copy(v).addScaledVector(s2, 1.1)); at(w2.copy(v).addScaledVector(s2, -1.1)); g2.subVectors(w1, w2); so.crossVectors(g1, g2).normalize(); if (so.dot(v) < 0) so.negate(); return so.multiplyScalar(.75).addScaledVector(fn, .25).normalize(); };
  for (let f = 0; f < 6; f++) for (let cj = 0; cj < 4; cj++) for (let ci = 0; ci < 4; ci++) {
    const P = new Float32Array(CH * CH * 18), Nn = new Float32Array(P.length), C = new Float32Array(P.length), K = new Float32Array(P.length), c2 = new T.Color(); let o = 0;
    for (let j = cj * CH; j < (cj + 1) * CH; j++) for (let i = ci * CH; i < (ci + 1) * CH; i++) for (let s = 0; s < 2; s++) {
      triOf(f, i, j, s, a, b, c); n.crossVectors(e.subVectors(b, a), m.subVectors(c, a)).normalize(); const flip = n.dot(a) < 0; if (flip) n.negate(); m.copy(a).add(b).add(c).divideScalar(3); col.set(colorOf(m, false)); c2.set(colorOf(m, true));
      for (const v of flip ? [a, c, b] : [a, b, c]) { v.toArray(P, o); soft(v, n).toArray(Nn, o); col.toArray(C, o); c2.toArray(K, o); o += 3; }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Nn, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('rock', new T.BufferAttribute(K, 3)); g.computeBoundingSphere();
    const M = new T.Mesh(g, land); M.receiveShadow = M.castShadow = true; M.matrixAutoUpdate = false; M.dir = g.boundingSphere.center.clone().normalize(); scene.add(M); chunks.push(M);
  }
  const by = new Map(); for (const B of boxes) if (B.kind === 'block') { const k = B.c.clone().normalize().multiplyScalar(2.2).round().toArray().join(); if (!by.has(k)) by.set(k, []); by.get(k).push(B); }
  for (const l of by.values()) {
    const list = []; for (const B of l) { const E = new T.Euler().setFromQuaternion(B.q), g = box(B.h.x, B.h.y, B.h.z); list.push([g, (p, i) => { const f = Math.floor(i / 6); col.set(B.col); const hs = {}; col.getHSL(hs); return col.setHSL(hs.h, hs.s, hs.l * (f === 2 ? 1.06 : 1)).getStyle(); }, B.c.toArray(), [E.x, E.y, E.z]]);
      if (B.h.y > 1.4 && B.h.x > 1.4 && B.col !== '#efe6cf') for (let s = 0; s < 4; s++) { const w = new V(0, .3, B.h.z + .02).applyAxisAngle(new V(0, 1, 0), s * HP).applyQuaternion(B.q).add(B.c), q = B.q.clone().multiply(new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), s * HP)), r = new T.Euler().setFromQuaternion(q); list.push([box(.42, .72, .05), '#3a4668', w.toArray(), [r.x, r.y, r.z]]); } }
    const g = geo(list); g.computeBoundingSphere(); const M = new T.Mesh(g, toon); M.castShadow = M.receiveShadow = true; M.matrixAutoUpdate = false; M.dir = g.boundingSphere.center.clone().normalize(); scene.add(M);
  }
}

// ── 물: 깊이에 따라 색을 끊고, 물가에 거품 띠를 민다 ──
{
  const p = [], h = [], k = N + 1, v = new V(), S = new V(); for (let f = 0; f < 6; f++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * k + i, H = HGT[f], q = [o, o + 1, o + k, o + 1, o + k + 1, o + k]; if (Math.min(H[o], H[o + 1], H[o + k], H[o + k + 1]) > .1) continue; for (let t = 0; t < 6; t += 3) { const I = [q[t], q[t + 1], q[t + 2]], W = I.map(x => new V().fromArray(POS[f], x * 3).setLength(R)); if (S.crossVectors(v.subVectors(W[1], W[0]), new V().subVectors(W[2], W[0])).dot(W[0]) < 0) { I.reverse(); W.reverse(); } W.forEach((w, x) => { p.push(w.x, w.y, w.z); h.push(H[I[x]]); }); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('h', new T.Float32BufferAttribute(h, 1));
  const M = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, uniforms: { t: U.t, sun: U.sun, hero: U.hero },
    vertexShader: 'attribute float h;varying float d;varying vec3 w;void main(){d=-h;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float d;varying vec3 w;uniform float t;uniform vec3 sun,hero;
    float h3(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5);}
    float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){vec3 n=normalize(w),v=normalize(cameraPosition-w);float a=ns(w*.55+t*.25),b=ns(w*1.3-t*.4),q=d+(a-.5)*1.1;
    vec3 c=q<.7?vec3(.32,.72,.62):q<1.9?vec3(.12,.50,.52):q<3.8?vec3(.045,.31,.42):vec3(.03,.2,.35);
    float foam=step(d,.22+b*.25)+step(.86,sin(d*4.2-t*1.5+a*3.))*step(d,1.7)*step(.45,b)*step(.25,d);float glint=step(.985,ns(w*vec3(3.,3.,3.)+t*.7)*step(.72,a)+.25*a);
    float r=distance(w,hero);foam+=step(.8,sin(r*5.-t*7.))*step(r,2.2)*step(.7,r)*step(distance(hero,normalize(hero)*60.),.9);
    c=mix(c,vec3(.93,.95,.84),clamp(foam+glint,0.,1.));float f=pow(1.-max(dot(n,v),0.),4.);c=mix(c,vec3(.55,.78,.82),floor(f*5.)/5.*.55);
    float l=smoothstep(-.22,.3,dot(n,sun));c*=mix(vec3(.16,.2,.42),vec3(1.12,1.05,.95),floor(l*4.+.5)/4.);gl_FragColor=vec4(c,clamp(.66+d*.22,0.,1.));}` }));
  M.matrixAutoUpdate = false; M.renderOrder = 2; scene.add(M);
}

// ── 풀, 나무, 구름: 플레이어 둘레만 그린다 ──
const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace; return t; };
const wind = `uniform float t;uniform vec3 hero;\n`;
const leafT = tex(16, 16, g => { const r = rng(5); for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 5.6, x = 7.5 + Math.cos(a) * d | 0, y = 7.5 + Math.sin(a) * d | 0; g.fillStyle = ['#fff', '#fff', '#dcdcdc', '#c4c4c4'][r() * 4 | 0]; g.fillRect(x, y, 3, 2); g.fillRect(x + 1, y - 1, 1, 4); } });
function cards(blobs, n, size, seed) { // 잎 카드 뭉치. 법선은 공에서 빌려 와서 덩어리처럼 음영이 진다
  const r = rng(seed), p = [], nn = [], uv = [], ce = [], co = [], C = new V(), c = new V(), a = new V(), b = new V(), q = new T.Quaternion(); for (const [x, y, z] of blobs) C.add(a.set(x, y, z)); C.divideScalar(blobs.length); C.y -= .5;
  for (const [x, y, z, rad] of blobs) for (let i = 0; i < n; i++) { const k = (i + .5) / n, ph = Math.acos(1 - 2 * k), th = i * 2.39996; c.set(Math.cos(th) * Math.sin(ph), Math.cos(ph), Math.sin(th) * Math.sin(ph)); const no = c.clone(); c.multiplyScalar(rad * (.8 + r() * .2)).add(a.set(x, y, z)); no.multiplyScalar(.55).add(b.copy(c).sub(C).normalize().multiplyScalar(.6)).normalize(); const s = size * (.8 + r() * .45); q.set(r() - .5, r() - .5, r() - .5, r() - .5).normalize();
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { a.set(u * s, v * s, 0).applyQuaternion(q).add(c); p.push(a.x, a.y, a.z); nn.push(no.x, no.y, no.z); uv.push(u / 2 + .5, v / 2 + .5); ce.push(c.x, c.y, c.z); co.push(u * s, v * s); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('ce', new T.Float32BufferAttribute(ce, 3)); g.setAttribute('co', new T.Float32BufferAttribute(co, 2)); return g;
}
const leafM = new T.MeshToonMaterial({ map: leafT, alphaTest: .5, gradientMap: ramp, side: T.DoubleSide });
leafM.onBeforeCompile = s => { s.uniforms.t = U.t; s.uniforms.hero = U.hero; s.vertexShader = 'attribute vec3 ce;attribute vec2 co;varying float cut;\n' + wind + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=ce;').replace('#include <project_vertex>', `vec4 mvPosition=instanceMatrix*vec4(transformed,1.);float gs=length(instanceMatrix[0].xyz);vec3 ow=mvPosition.xyz;mvPosition=viewMatrix*modelMatrix*mvPosition;float sw=sin(t*1.7+dot(ow,vec3(.7,.5,.9)))*.07;mvPosition.xy+=(co+vec2(sw,sw*.5))*gs;vec3 hv=(viewMatrix*vec4(hero,1.)).xyz;float hk=clamp(dot(mvPosition.xyz,hv)/dot(hv,hv),0.,1.);cut=hk<.97?smoothstep(2.6,1.5,distance(mvPosition.xyz,hv*hk)):0.;gl_Position=projectionMatrix*mvPosition;`); s.fragmentShader = 'varying float cut;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(cut>.05&&(cut>.6||mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5))discard;'); };
const im = (g, m, n, sh) => { const M = new T.InstancedMesh(g, m, n); M.frustumCulled = false; M.count = 0; M.instanceMatrix.setUsage(T.DynamicDrawUsage); M.castShadow = sh; M.receiveShadow = true; scene.add(M); M.setColorAt(0, col.set('#fff')); return M; };
const crown = im(cards([[0, 3.9, 0, 1.15], [.75, 3.2, .3, .85], [-.6, 3.1, -.5, .9], [-.1, 3.1, .8, .75]], 26, .52, 3), leafM, TREES.length, true);
const pine = im(cards([[0, 2.2, 0, 1.15], [0, 3.2, 0, .85], [0, 4.1, 0, .55], [0, 4.8, 0, .25]], 24, .42, 4), leafM, TREES.length, true);
const trunk = im(geo([[cyl(.2, .34, 3.4, 7), '#8a5344', [0, 1.6, 0]], [cyl(.06, .1, 1.1, 5), '#7a4a40', [.35, 2.2, .1], [0, 0, -.8]]]), toon, TREES.length, true);
const CR = [['#d9573f', '#e0703f', '#c94a48'], ['#e9a23c', '#efb74a', '#dd8a36'], ['#5d9a4e', '#6fae52', '#4d8a50'], ['#5f86a8', '#7299b4', '#54789e'], ['#ec94a4', '#f2aab2', '#e27f98']];
const cloud = im(cards([[0, 0, 0, 2.1], [2.3, -.3, .3, 1.5], [-2.2, -.35, -.2, 1.6], [.6, -.3, 1.5, 1.4]], 24, 1.05, 8), leafM.clone(), 26, false); cloud.material.onBeforeCompile = leafM.onBeforeCompile; cloud.receiveShadow = false;
{ const r = rng(77), m = new T.Matrix4(), q = new T.Quaternion(), d = new V(); for (let i = 0; i < 26; i++) { d.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); q.setFromUnitVectors(new V(0, 1, 0), d); const s = .8 + r() * .9; cloud.setMatrixAt(i, m.compose(d.multiplyScalar(R + 31 + r() * 8), q, new V(s, s * .8, s))); cloud.setColorAt(i, col.set('#fdf6e6')); } cloud.count = 26; }
const tuftT = [0, 1, 2, 3].map(k => tex(12, 12, g => { const px = (c, ...l) => { g.fillStyle = c; for (const [x, y, w = 1, h = 1] of l) g.fillRect(x, y, w, h); }; if (!k) px('#e6e6e6', [1, 6, 1, 6], [3, 3, 1, 9], [5, 5, 1, 7], [7, 2, 1, 10], [9, 5, 1, 7], [10, 7, 1, 5], [4, 8, 6, 4], [2, 9, 2, 3]), px('#fff', [3, 3, 1, 3], [7, 2, 1, 3], [1, 6, 1, 2], [9, 5, 1, 2]); else { px('#5f9a4a', [5, 5, 1, 7], [3, 8, 2, 1], [6, 9, 2, 1]); const c = ['#f6f1df', '#f07a52', '#f3c944'][k - 1]; px(c, [4, 1, 3, 5], [3, 2, 5, 3]); px(k === 3 ? '#b3603a' : '#f3c944', [5, 3]); } }));
const tg = (() => { const p = [], n = [], uv = []; for (const a of [0, HP]) for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { p.push(Math.cos(a) * u * .42, v * .84 - .04, Math.sin(a) * u * .42); n.push(0, 1, 0); uv.push(u / 2 + .5, v); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g; })();
const tufts = tuftT.map((m, k) => { const M = new T.MeshToonMaterial({ map: m, alphaTest: .5, gradientMap: ramp, side: T.DoubleSide }); M.onBeforeCompile = s => { s.uniforms.t = U.t; s.uniforms.hero = U.hero; s.vertexShader = wind + s.vertexShader.replace('#include <project_vertex>', `vec4 wp=instanceMatrix*vec4(transformed,1.);vec3 o3=instanceMatrix[3].xyz,dd=o3-hero;float k=max(position.y,0.),l=length(dd);wp.xyz+=normalize(dd)*smoothstep(1.7,.3,l)*.75*k;wp.xyz+=vec3(sin(t*2.+dot(o3,vec3(.6,.3,.5))),0.,cos(t*1.6+o3.x*.6))*.13*k;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <dithering_fragment>', 'gl_FragColor.a=0.;'); }; return im(tg, M, k ? 260 : 1700, false); });
{ const m = new T.Matrix4(), n = new V(), q = new T.Quaternion(), y = new V(0, 1, 0), r = rng(4); for (const t of TREES) { t.m = new T.Matrix4().compose(t.dir.clone().multiplyScalar(R + t.h - .1), t.q, new V(t.s, t.s, t.s)); t.col = new T.Color(CR[t.c][r() * 3 | 0]); }
  for (const t of TUFTS) { q.setFromUnitVectors(y, t.dir).multiply(new T.Quaternion().setFromAxisAngle(y, t.yaw)); t.m = m.clone().compose(n.copy(t.dir).multiplyScalar(R + t.h), q, new V(t.s, t.s, t.s)); col.set(colorOf(n.clone(), false)).multiplyScalar(1.12); t.col = t.k ? new T.Color('#fff') : col.clone(); } }
const seen = new V(); let seenAlt = 0; export function refresh() { seen.set(0, 0, 0); }
function around(p, alt) {
  if (seen.distanceTo(p) < 2.5 && Math.abs(alt - seenAlt) < 3) return; seen.copy(p); seenAlt = alt; const d = p.clone().normalize(), c1 = Math.cos((26 + Math.min(20, alt)) / R), c2 = Math.cos(Math.min(1.5, (62 + alt) / R)); let a = 0, b = 0, c = 0; const n = [0, 0, 0, 0];
  for (const t of TUFTS) if (t.dir.dot(d) > c1) { const M = tufts[t.k], i = n[t.k]; if (i >= M.instanceMatrix.count) continue; n[t.k]++; M.setMatrixAt(i, t.m); M.setColorAt(i, t.col); }
  for (const t of TREES) if (!t.gone && t.dir.dot(d) > c2) { trunk.setMatrixAt(a, t.m); trunk.setColorAt(a++, col.set('#fff')); if (t.c === 3) { pine.setMatrixAt(b, t.m); pine.setColorAt(b++, t.col); } else { crown.setMatrixAt(c, t.m); crown.setColorAt(c++, t.col); } }
  tufts.forEach((M, k) => { M.count = n[k]; }); trunk.count = a; pine.count = b; crown.count = c; for (const M of [...tufts, trunk, pine, crown]) { M.instanceMatrix.needsUpdate = true; M.instanceColor.needsUpdate = true; }
}

// ── 물건, 별, 바람 구멍 ──
const items = {}; for (const k in TYPES) { items[k] = im(GEO[k], toon, 128, true); }
const mat = new T.Matrix4(), one = new V(1, 1, 1), sv = new V();
export function drawBodies(list, alpha, hot, held) {
  const n = {}; for (const k in items) n[k] = 0;
  for (const o of list) for (const s of o.parts) { const M = items[s.t], i = n[s.t]; if (i >= 128) continue; n[s.t]++; const pop = Math.min(1, (performance.now() - o.age) / 180), z = o.pop ? 1 + Math.sin(Math.min(1, pop) * Math.PI) * .22 : 1; sv.setScalar(z * (s.t === 'balloon' ? 1 + Math.sin(U.t.value * 3 + o.id) * .025 : 1)); M.setMatrixAt(i, mat.compose(s.dp || s.wp, s.dq || s.wq, sv)); M.setColorAt(i, col.set(hot && hot.s === s ? '#fff' : '#fff').multiplyScalar(hot && hot.s === s ? 1.35 + Math.sin(U.t.value * 8) * .2 : held === o ? 1.25 : 1)); }
  for (const k in items) { items[k].count = n[k]; items[k].instanceMatrix.needsUpdate = true; items[k].instanceColor.needsUpdate = true; }
}
const beamM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: U.t }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t;void main(){float b=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.);if(b<.5||u.y>.2+.8*fract(sin(floor(u.x*8.)*9.7)*7.))discard;gl_FragColor=vec4(1.,.8,.3,(1.-u.y)*.75);}' });
export const starM = STARS.map(p => { const g = new T.Group(), u = p.clone().normalize(); g.position.copy(p); g.quaternion.setFromUnitVectors(new V(0, 1, 0), u); const m = new T.Mesh(GEO.star, glow), b = new T.Mesh(new T.CylinderGeometry(.16, .16, 14, 8, 1, true).translate(0, 7.6, 0), beamM); g.add(m, b); g.star = m; scene.add(g); return g; });
for (const v of VENTS) { const g = new T.Mesh(geo(Array.from({ length: 9 }, (_, i) => [lump(i), i % 2 ? '#e9d9b4' : '#b9b4ae', [Math.cos(i * .698) * 2.3, .1, Math.sin(i * .698) * 2.3], [0, i, 0], [.45, .35, .45]])), toon); g.position.copy(v.dir).multiplyScalar(R + heightAt(v.dir)); g.quaternion.setFromUnitVectors(new V(0, 1, 0), v.dir); g.castShadow = g.receiveShadow = true; scene.add(g); }
// 붙을 자리 미리 보기, 발밑 표시
export const ghost = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2, 2, 2)), new T.LineBasicMaterial({ color: '#fff2a8' })); ghost.visible = false; scene.add(ghost);
export const mark = new T.Mesh(new T.RingGeometry(.3, .46, 14).rotateX(-HP), new T.MeshBasicMaterial({ color: '#2b2a4a', transparent: true, opacity: .55, depthWrite: false })); mark.visible = false; scene.add(mark);

// ── 알갱이 ──
const PN = 320, dots = im(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), PN, false), ps = Array.from({ length: PN }, () => ({ l: 0, p: new V(), v: new V(), g: 0, s: 0, m: 1, c: new T.Color() })); let pi = 0; dots.count = PN;
export function puff(p, v, c, s = .14, life = .5, g = 0) { const o = ps[pi = (pi + 1) % PN]; o.p.copy(p); o.v.copy(v); o.c.set(c); o.s = s; o.l = o.m = life; o.g = g; }
const J = () => Math.random() - .5, jv = new V(), ju = new V();
export function burst(p, n, c, sp = 3, s = .14, life = .5, g = 6, up = .6) { ju.copy(p).normalize(); for (let i = 0; i < n; i++) { jv.set(J(), J(), J()).multiplyScalar(sp * 2).addScaledVector(ju, sp * up); puff(p, jv, Array.isArray(c) ? c[Math.random() * c.length | 0] : c, s * (.6 + Math.random() * .8), life * (.6 + Math.random() * .7), g); } }
const q0 = new T.Quaternion(); function particles(dt) { ps.forEach((o, i) => { if (o.l > 0) { o.l -= dt; o.v.addScaledVector(ju.copy(o.p).normalize(), -o.g * dt).multiplyScalar(1 - dt * 1.6); o.p.addScaledVector(o.v, dt); } const s = o.l > 0 ? o.s * Math.min(1, o.l / o.m * 1.8) : 0; dots.setMatrixAt(i, mat.compose(o.p, q0, sv.setScalar(s))); dots.setColorAt(i, o.c); }); dots.instanceMatrix.needsUpdate = dots.instanceColor.needsUpdate = true; }

// ── 도트 후처리: 하늘, 외곽선, 디더링, 색 줄이기 ──
export let gl; let rt; const post = new T.Scene(), pc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const PU = { c: { value: null }, z: { value: null }, res: { value: new T.Vector2() }, nf: { value: new T.Vector2(cam.near, cam.far) }, tf: { value: new T.Vector2() }, cw: { value: new T.Matrix4() }, up: { value: new V() }, cp: { value: new V() }, sun: U.sun, t: U.t, flash: { value: 0 } };
post.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: PU, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D c,z;uniform vec2 res,nf,tf;uniform mat4 cw;uniform vec3 up,sun,cp;uniform float t,flash;
float D(vec2 o){float d=texture2D(z,u+o/res).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
float h2(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5);}
float by(vec2 p){ivec2 i=ivec2(mod(p,4.));int k=i.x+i.y*4;float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);return (m[k]+.5)/16.-.5;}
vec3 sky(vec3 r,float day,float dk){float e=dot(r,up)+dk*.0;vec3 a=mix(vec3(.05,.07,.19),vec3(.20,.52,.72),day),b=mix(vec3(.16,.17,.40),vec3(.95,.86,.66),day);float w=exp(-pow(dot(up,sun)*3.2,2.));b=mix(b,vec3(.98,.52,.33),w*.85);a=mix(a,vec3(.36,.30,.55),w*.6);
 float k=smoothstep(-.35,.75,e);k=floor(k*9.+by(gl_FragCoord.xy)*.9+.5)/9.;vec3 s=mix(b,a,k);vec3 g=floor(r*70.);float q=h2(g);s+=step(.9965,q)*(1.-day)*(.6+.4*sin(t*2.+q*900.))*vec3(1.,.95,.8);
 float sd=dot(r,sun);s=mix(s,vec3(1.,.95,.75),step(.9975,sd));s+=step(.9935,sd)*.09;
 vec3 m=normalize(vec3(-.55,.35,-.75));float md=acos(clamp(dot(r,m),-1.,1.));if(md<.115){vec3 x=normalize(cross(m,vec3(0,1,0))),y=cross(x,m);vec2 p=vec2(dot(r,x),dot(r,y))/.115;vec3 n=normalize(p.x*x+p.y*y+sqrt(max(0.,1.-dot(p,p)))*-m);float l=dot(n,sun);vec3 pc=mix(vec3(.86,.45,.36),vec3(.95,.70,.45),step(.0,sin(p.y*9.+sin(p.x*3.)*.8)));s=mix(s,pc*(l>.25?1.:l>-.1?.72:.5),.55+.45*(1.-day));}
 vec2 rp=vec2(acos(clamp(dot(r,m),-1.,1.)),0.);vec3 x2=normalize(cross(m,vec3(.3,1.,.1))),y2=cross(x2,m);float rx=dot(r,x2),ry=dot(r,y2);float rr=length(vec2(rx,ry*4.2));if(dot(r,m)>0.&&rr>.155&&rr<.21&&(ry<0.||md>.115))s=mix(s,vec3(.98,.86,.62),.7);return s;}
void main(){vec4 k4=texture2D(c,u);vec3 k=k4.rgb;float d=D(vec2(0));vec3 r=normalize((cw*vec4((u*2.-1.)*tf,-1.,0.)).xyz);float day=smoothstep(-.25,.3,dot(up,sun));
 float n=max(max(D(vec2(1,0)),D(vec2(-1,0))),max(D(vec2(0,1)),D(vec2(0,-1))))-d;vec3 s=sky(r,day,0.);
 if(d>nf.y*.95)k=s;else{k=pow(max(k,0.),vec3(1./2.2));float f=smoothstep(26.,120.,d);k=mix(k,s,floor(f*8.+by(gl_FragCoord.xy)*.8+.5)/8.*.72);float e=step(.05*d+.32,n)*(1.-smoothstep(18.,60.,d))*step(.5,k4.a);k=mix(k,k*vec3(.36,.30,.50),e);}
 k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,1.12);k=(k-.5)*1.05+.5;vec2 q=u-.5;k*=1.-dot(q,q)*.16;k+=flash;
 k=floor(clamp(k,0.,1.)*15.+by(gl_FragCoord.xy)*.62+.5)/15.;gl_FragColor=vec4(k,1.);}` })));
export let scale = 1;
export function init(canvas) { gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false }); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.type = T.BasicShadowMap; gl.info.autoReset = false; resize(); return gl; }
let detail = 1; export function lower() { if (detail > .62) { detail *= .82; resize(); return true; } if (sunL.castShadow) { sunL.castShadow = false; return true; } }
export function resize() {
  const w = innerWidth, h = innerHeight, d = Math.min(3, devicePixelRatio || 1), want = (h > w ? 540 : 360) * detail; scale = Math.max(1, Math.round(h * d / want)); const W = Math.ceil(w * d / scale), H = Math.ceil(h * d / scale);
  gl.setPixelRatio(1); gl.setSize(W, H, false); const s = gl.domElement.style; s.width = W * scale / d + 'px'; s.height = H * scale / d + 'px'; rt?.dispose(); rt = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType) }); PU.c.value = rt.texture; PU.z.value = rt.depthTexture; PU.res.value.set(W, H); cam.aspect = w / h; cam.updateProjectionMatrix();
}
export function thumb(k, S = 40) { // 물건 그림: 실제 모델을 작게 찍어 외곽선을 두른다
  const s = new T.Scene(), m = new T.Mesh(GEO[k], toon), L = new T.DirectionalLight('#ffe7b8', 3), c = new T.OrthographicCamera(-1, 1, 1, -1, .1, 20), r = new T.WebGLRenderTarget(S, S), z = TYPES[k].rad * .92; L.position.set(2, 4, 3); s.add(m, L, new T.HemisphereLight('#c6d4f5', '#8d6a9c', 1.7)); c.left = c.bottom = -z; c.right = c.top = z; c.position.set(4, 3.2, 5); c.lookAt(0, 0, 0); c.updateProjectionMatrix(); gl.setRenderTarget(r); gl.setClearColor(0, 0); gl.clear(); gl.render(s, c); const b = new Uint8Array(S * S * 4); gl.readRenderTargetPixels(r, 0, 0, S, S, b); gl.setRenderTarget(null); r.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), I = g.createImageData(S, S), at = (x, y) => x >= 0 && y >= 0 && x < S && y < S && b[(y * S + x) * 4 + 3] > 90; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, o = ((S - 1 - y) * S + x) * 4; if (at(x, y)) { for (let j = 0; j < 3; j++) I.data[o + j] = Math.min(255, Math.pow(b[i + j] / 255, 1 / 2.2) * 255); I.data[o + 3] = 255; } else if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) { I.data.set([35, 28, 56, 255], o); } } g.putImageData(I, 0, 0); return cv.toDataURL();
}
const lamp = new T.PointLight('#ffd9a0', 0, 11, 1.4); scene.add(lamp); const sunP = new V();
export function render(dt, focus) {
  U.t.value += dt; const a = U.t.value * (Math.PI * 2 / 600) + .55; U.sun.value.set(Math.cos(a) * .85, Math.sin(a), Math.cos(a) * .35 + .3).normalize(); const up = PU.up.value.copy(focus).normalize(), day = T.MathUtils.smoothstep(up.dot(U.sun.value), -.25, .3);
  U.hero.value.copy(focus); const alt = Math.max(0, cam.position.length() - R), g = 60 / 1024; sunP.copy(focus).divideScalar(g).round().multiplyScalar(g); sunL.target.position.copy(sunP); sunL.position.copy(sunP).addScaledVector(U.sun.value, 70); lamp.position.copy(focus).addScaledVector(up, 1.9); lamp.intensity = (1 - day) * 9; hemi.position.copy(up); hemi.groundColor.set('#5a5aa0').lerp(col.set('#8d6a9c'), day); hemi.intensity = 2.5 - day * .6; hemi.color.set('#8aa0f0').lerp(col.set('#b4cdf4'), day); sunL.color.set('#ff9a5c').lerp(col.set('#ffe7b8'), T.MathUtils.smoothstep(up.dot(U.sun.value), 0, .35)); sunL.intensity = 3.1 * T.MathUtils.smoothstep(up.dot(U.sun.value), -.3, .05) + .001;
  const cd = cam.position.length(), lim = Math.cos(Math.min(1.7, Math.acos(Math.min(1, (R - 8) / cd)) + .62)), cn = sunP.copy(cam.position).normalize(); for (const m of chunks) m.visible = m.dir.dot(cn) > lim; around(focus, Math.max(0, focus.length() - R - 4)); cloud.rotation.y += dt * .006; particles(dt); starM.forEach((s, i) => { if (s.visible) { s.star.rotation.y = U.t.value * 2.2 + i; s.star.position.y = Math.sin(U.t.value * 2 + i) * .14; } });
  PU.tf.value.set(Math.tan(cam.fov * Math.PI / 360) * cam.aspect, Math.tan(cam.fov * Math.PI / 360)); cam.updateMatrixWorld(); PU.cw.value.copy(cam.matrixWorld); PU.cp.value.copy(cam.position); PU.flash.value = Math.max(0, PU.flash.value - dt * 1.6);
  gl.info.reset(); gl.setRenderTarget(rt); gl.setClearColor(0, 1); gl.render(scene, cam); gl.setRenderTarget(null); gl.render(post, pc); return day;
}
export const flash = x => { PU.flash.value = x; };
