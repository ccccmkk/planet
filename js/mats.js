// 재질: 돌, 벽돌, 회벽, 기와, 나무, 흙의 결을 그림 파일 없이 GPU로 한 번 굽는다. 색은 점 색이 정하고 여기서는 결과 요철만 맡는다
import * as T from 'three';
export const LAY = { none: 0, rock: 1, brick: 2, plaster: 3, tile: 4, wood: 5, grass: 6, sand: 7, snow: 8, pave: 9 }, SPAN = [3, 7, 3.2, 5, 2.2, 1.7, 4, 3.4, 5, 3.2]; // 한 장이 덮는 길이
const S = 512, N = SPAN.length;
export const A = new T.WebGLArrayRenderTarget(S, S, N), B = new T.WebGLArrayRenderTarget(S, S, N);
for (const r of [A, B]) { r.texture.wrapS = r.texture.wrapT = T.RepeatWrapping; r.texture.generateMipmaps = true; r.texture.minFilter = T.LinearMipmapLinearFilter; r.texture.magFilter = T.LinearFilter; r.texture.anisotropy = 4; r.depthBuffer = false; }
export const MU = { ta: { value: A.texture }, tb: { value: B.texture }, night: { value: 0 }, wet: { value: 0 }, grain: { value: 1 }, time: { value: 0 } };
const BAKE = `varying vec2 u;uniform int L;uniform float nm;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*13.7);}
float vn(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(mod(i,P)),h1(mod(i+vec2(1,0),P)),f.x),mix(h1(mod(i+vec2(0,1),P)),h1(mod(i+vec2(1,1),P)),f.x),f.y);}
float fb(vec2 p,float P){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p+float(i)*7.,P);p*=2.;P*=2.;a*=.5;}return s;}
float rg(vec2 p,float P){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*(1.-abs(vn(p+float(i)*3.,P)*2.-1.));p*=2.;P*=2.;a*=.5;}return s;}
vec4 cellB(vec2 p,vec2 n,float j){float r=floor(p.y*n.y);float o=mod(r,2.)*.5+h1(vec2(r,3.))*j;vec2 q=vec2(p.x*n.x+o,p.y*n.y);vec2 i=vec2(mod(floor(q.x),n.x),r),f=fract(q);return vec4(f,i);}
// xyz 색 배수, w 높이
vec4 sf(vec2 p){float a=fb(p*4.,4.),b=fb(p*16.,16.),c=fb(p*48.,48.);vec3 k=vec3(1.);float h=.5;
 if(L==1){vec2 w=vec2(fb(p*3.+1.,3.),fb(p*3.+5.,3.))-.5;float s=rg(p*vec2(3.,6.)+w*1.6,3.),t=rg(p*8.+w*2.,8.),l=fb(vec2(p.x*2.+w.x*2.,p.y*14.+w.y*4.),2.);h=s*.55+t*.25+c*.16;k=mix(vec3(.62,.56,.52),vec3(1.22,1.14,1.04),smoothstep(.25,.85,h+(l-.5)*.5));k=mix(k,k*vec3(1.16,.92,.74),smoothstep(.5,.72,l)*.75);k*=.86+c*.3;}
 else if(L==2){vec4 q=cellB(p,vec2(4.,8.),.3);vec2 e=min(q.xy,1.-q.xy)*vec2(2.,1.);float m=smoothstep(.03,.12,min(e.x,e.y)+(b-.5)*.05),v=h1(q.zw);h=m*(.62+v*.2)+c*.16+(b-.5)*.12;k=vec3(.82+v*.34)*mix(vec3(1.04,1.,.95),vec3(.96,.99,1.03),h1(q.zw+9.));k*=.8+c*.36;k*=mix(.52,1.,m);k=mix(k,k*vec3(.86,.8,.7),smoothstep(.52,.7,a)*.6);}
 else if(L==3){float d=fb(vec2(p.x*8.,p.y*2.+3.),2.),cr=smoothstep(.05,.0,abs(fb(p*5.+3.,5.)-.5))*smoothstep(.55,.7,a);h=.5+(b-.5)*.22+c*.14-cr*.3;k=vec3(1.05)-vec3(.16,.19,.24)*smoothstep(.45,.75,a)-vec3(.12,.13,.14)*smoothstep(.5,.72,d)-cr*.2;k*=.93+c*.15;}
 else if(L==4){float n=8.,r=5.;vec2 q=vec2(p.x*n,p.y*r);float iy=floor(q.y),v=h1(vec2(mod(floor(q.x),n),iy)),fx=fract(q.x)-.5,fy=fract(q.y);float bar=sqrt(max(0.,.25-fx*fx))*2.;h=bar*.62+(1.-fy)*.3+c*.06;k=mix(vec3(.70,.62,.6),vec3(1.26,1.2,1.12),v);k*=.62+.5*bar;k*=mix(1.,.62,smoothstep(.86,1.,fy));k=mix(k,k*vec3(.78,.8,.74),smoothstep(.52,.72,a)*.7);k*=.84+c*.32;}
 else if(L==5){float n=4.,i=floor(p.x*n),f=fract(p.x*n),g=fb(vec2(p.x*24.+i*5.,p.y*2.),1.),v=h1(vec2(i,7.));float s=smoothstep(0.,.05,min(f,1.-f));h=s*.6+g*.3;k=vec3(.84+v*.26)*(.72+g*.56)*mix(.42,1.,s);}
 else if(L==6){float g=fb(p*30.,30.),e=fb(p*9.,9.);h=g*.6+e*.35;k=mix(vec3(.66,.72,.6),vec3(1.24,1.2,1.06),smoothstep(.25,.78,g*.7+e*.35));k=mix(k,vec3(1.12,.9,.66)*(.7+g*.5),smoothstep(.60,.74,a)*.6);}
 else if(L==7){float r=sin((p.y*10.+a*2.2)*6.2832)*.5+.5;h=r*.18+c*.2+.3;k=vec3(.92+r*.08+c*.14);k*=mix(1.,.9,smoothstep(.5,.7,a));}
 else if(L==8){h=a*.5+b*.2;k=mix(vec3(.88,.93,1.04),vec3(1.08),smoothstep(.3,.7,a))*(.94+c*.12);}
 else if(L==9){vec2 q=p*6.;vec2 id=vec2(0.);float d=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=floor(q)+vec2(x,y),m=mod(g,6.),o=g+.5+(vec2(h1(m),h1(m+31.))-.5)*.62;float t=length((q-o)*vec2(1.,1.1));if(t<d){d2=d;d=t;id=m;}else d2=min(d2,t);}float m=smoothstep(.02,.16,d2-d),v=h1(id+5.);h=m*(.55+v*.15)+c*.14;k=vec3(.82+v*.3)*mix(.5,1.,m)*(.84+c*.32);}
 else{h=.5+(b-.5)*.1;k=vec3(.95+c*.1);}
 return vec4(k,h);}
void main(){vec4 q=sf(u);if(nm<.5){gl_FragColor=vec4(clamp(q.xyz*.5,0.,1.),q.w);return;}
 float e=1./512.;float x=sf(fract(u+vec2(e,0))).w-sf(fract(u-vec2(e,0)+1.)).w,y=sf(fract(u+vec2(0,e))).w-sf(fract(u-vec2(0,e)+1.)).w;gl_FragColor=vec4(clamp(vec2(x,y)*3.2+.5,0.,1.),q.w,1.);}`;
export function bake(gl) {
  const s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { L: { value: 0 }, nm: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: BAKE }), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q);
  for (const [r, nm] of [[A, 0], [B, 1]]) for (let i = 0; i < N; i++) { r.texture.generateMipmaps = i === N - 1; m.uniforms.L.value = i; m.uniforms.nm.value = nm; gl.setRenderTarget(r, i); gl.render(s, c); } gl.setRenderTarget(null); q.geometry.dispose(); m.dispose();
}
// 모양에 붙는 결: tuv(길이 단위 좌표), mt(어떤 결), lt(가로등이 비추는 정도)
export const HEAD = `uniform highp sampler2DArray ta,tb;uniform float night,wet,grain;varying vec2 vt;varying float vm,vl,vh;varying vec3 vq;
float SPN(int i){return i==1?7.:i==2?3.2:i==3?5.:i==4?2.2:i==5?1.7:i==6?4.:i==7?3.4:i==8?5.:i==9?3.2:3.;}
vec3 bump(vec3 n,vec3 p,vec2 q,vec2 g,float k){vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(q),t=dFdy(q);vec3 u=cross(b,n),v=cross(n,a);vec3 x=u*s.x+v*t.x,y=u*s.y+v*t.y;float m=max(dot(x,x),dot(y,y));if(m<1e-12)return n;float i=inversesqrt(m);return normalize(n-(x*i*g.x+y*i*g.y)*k);}
`;
const V0 = 'attribute vec2 tuv;attribute float mt,lt;varying vec2 vt;varying float vm,vl,vh;varying vec3 vq;\n';
export function real(m, o = {}) { // 어떤 Lambert 재질에든 결을 입힌다
  const prev = m.onBeforeCompile; m.onBeforeCompile = (s, g) => { prev?.call(m, s, g); Object.assign(s.uniforms, MU); s.vertexShader = V0 + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvt=tuv;vm=mt;vl=lt;\nvec3 hp=floor(position*.7);\n#ifdef USE_INSTANCING\nhp=instanceMatrix[3].xyz;\n#endif\nvh=fract(sin(dot(hp,vec3(12.98,78.23,37.72)))*4375.85);').replace('#include <project_vertex>', '#include <project_vertex>\nvq=mvPosition.xyz;');
    s.fragmentShader = HEAD + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nint li=int(vm+.5);vec2 q0=vt/SPN(li);vec4 tA=texture(ta,vec3(q0,float(li)));diffuseColor.rgb*=mix(vec3(1.),tA.rgb*2.,grain);float pn=vl<-.5?1.:0.,on=0.;vec3 em=vec3(0.);if(vl<-3.5){vec2 g=vt/vec2(.84,1.4),i=floor(g),f=fract(g);float w=step(.1,f.x)*step(f.x,.9)*step(.16,f.y)*step(f.y,.9),h=fract(sin(dot(i,vec2(12.98,78.23))+floor(vColor.b*200.+.5)*1.7)*4375.85);vec3 gl=diffuseColor.rgb*(.8+h*.9);diffuseColor.rgb=mix(diffuseColor.rgb*.55+.10,gl,w);on=w*step(.6,h);em=mix(vec3(1.,.72,.38),vec3(.55,.82,1.),step(.78,h))*(.55+fract(h*17.)*.8);}else if(vl<-2.5){on=1.;em=diffuseColor.rgb*2.3;}else if(pn>.5){on=vl<-1.5?1.:step(.30,vh);float yy=abs(vt.y)<.6?abs(abs(vt.y)-.17):abs(mod(vt.y,.62)-.31);float br=vl<-1.5?0.:max(smoothstep(.045,.03,abs(vt.x)),smoothstep(.04,.028,yy));diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.5*vh),vec3(.85,.80,.72),br);on*=1.-br*.85;}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec4 tN=texture(tb,vec3(q0,float(li)));normal=bump(normal,vq,vt,(tN.xy-.5)*2.,li==0?.3:li==3?.7:1.15);diffuseColor.rgb*=mix(1.,.62+.76*tN.z,.55*grain);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.22)*max(vl,0.)*night*1.5;if(vl<-2.5)totalEmissiveRadiance+=em*on*(night+(vl>-3.5?.16:.0));else if(pn>.5){float fl=vl<-1.5?2.6:1.15+.9*fract(vh*7.)-.5*min(abs(vt.y),.8);totalEmissiveRadiance+=mix(vec3(1.,.55,.20),vec3(1.,.70,.36),fract(vh*13.))*on*night*fl;}${o.glow || ''}`).replace('#include <dithering_fragment>', 'if(on*night>.4)gl_FragColor.a=.62;'); if (o.sway) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float w=sin(time*2.1+dot(position,vec3(1.3,.9,1.1)))*.5+sin(time*3.7+dot(position,vec3(.5,1.7,.8)))*.3;transformed+=normal*w*.07;}').replace('attribute vec2 tuv;', 'uniform float time;attribute vec2 tuv;'); }; m.customProgramCacheKey = () => 'real' + (o.key || ''); return m;
}
// 상자와 덩어리의 결 좌표: 면이 보는 쪽에 맞춰 길이 그대로 편다
export function unwrap(g, sc = [1, 1, 1], swap = 0) { const p = g.attributes.position, n = g.attributes.normal, t = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const j = g.index ? i : i - i % 3, x = Math.abs(n.getX(j)), y = Math.abs(n.getY(j)), z = Math.abs(n.getZ(j)), X = p.getX(i) * sc[0], Y = p.getY(i) * sc[1], Z = p.getZ(i) * sc[2]; let u, v; if (y > x && y > z) { u = X; v = Z; } else if (x > z) { u = Z; v = Y; } else { u = X; v = Y; } t[i * 2] = swap ? v : u; t[i * 2 + 1] = swap ? u : v; } return t; }
// 색만 보고 어울리는 결을 고른다. 예전에 지은 탑과 유적에 쓴다
const c0 = new T.Color(), hs = {}; export function guess(css, h) { c0.set(css).getHSL(hs, T.SRGBColorSpace); const flat = h && h.y < .36 && Math.max(h.x, h.z) > h.y * 3; if (flat && h.y < .2 && hs.s > .22 && (hs.h < .07 || hs.h > .2 || hs.l > .5 && hs.s > .6)) return LAY.tile; if (hs.h < .07 || hs.h > .94) return flat && hs.s > .35 ? LAY.tile : hs.l < .42 ? LAY.wood : hs.s > .35 ? LAY.plaster : LAY.brick; if (hs.h < .13 && hs.s > .3 && hs.l < .62) return LAY.wood; if (hs.h < .17) return hs.s > .3 && hs.l < .8 ? LAY.brick : LAY.plaster; if (hs.h < .4 && hs.s > .25) return LAY.grass; return LAY.brick; }
