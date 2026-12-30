// Scanned rocks, driftwood, shells, coral and the small things lying on the ground.
import {THREE,G,TAU,clamp,lerp,ss,rng,v3} from './core.js';
import {std} from './shaders.js';
import {A,loadGLB,loadTex,mesh} from './assets.js';
import {W,height} from './terrain.js';
import {Species,Geo,tube,ball,FL,PLANTS} from './flora.js';
export async function initRockTex(){await Promise.all([loadGLB('rocks','rocks.glb'),loadTex('rockdetail','rockdetail.webp')])}
const TBN=`vec3 nmap(vec3 N,vec2 uv,vec2 t){vec3 a1=dFdx(-vViewPosition),a2=dFdy(-vViewPosition);vec2 d1=dFdx(uv),d2=dFdy(uv);vec3 a=cross(a2,N),b=cross(N,a1);vec3 T=a*d1.x+b*d2.x,B=a*d1.y+b*d2.y;float iv=inversesqrt(max(dot(T,T),dot(B,B))+1e-20);return normalize(N+(T*t.x+B*t.y)*iv);}\n`;
export {TBN};
// one material per scan: picture, relief, plus fine tiled detail, moss on top, dark wet band at the sea line
export function scanMat(src,{det=6,moss=0,sea=0,lod=null,side=THREE.FrontSide,rough=1,tint=[1,1,1],ore=null}={}){const m=std({map:src.map,normalMap:src.normalMap||null,roughness:1,metalness:0,side},{id:'scan'+moss+sea+(src.normalMap?1:0)+(ore?ore.length:''),lod,uniforms:{uDet:{value:A.tex.rockdetail},uDK:{value:new THREE.Vector4(det,moss,sea,rough)},uRO:{value:src.roughnessMap||src.map},uTi:{value:new THREE.Vector3(...tint)}},
  fPars:'uniform sampler2D uDet,uRO;uniform vec4 uDK;uniform vec3 uTi;\n'+TBN,
  fMap:`vec3 dt=texture2D(uDet,vMapUv*uDK.x).rgb;{diffuseColor.rgb*=(.62+.76*dt.b)*uTi;gAO*=mix(.45,1.,texture2D(uRO,vMapUv).r);}`,
  fRough:`
#ifdef RMAP
roughnessFactor=clamp(max(texture2D(uRO,vMapUv).g,.5)*(1.08-.22*dt.b),.3,1.);
#endif
`,
  fNormal:`{normal=nmap(normal,vMapUv*uDK.x,(dt.xy*2.-1.)*.9);vec3 wn=inverseTransformDirection(normal,viewMatrix);
   ${moss?`float mk=smoothstep(.35,.85,wn.y*.75+texture2D(uNoise,vWPos.xz*.33+vWPos.y*.2).r*.75-.25)*uDK.y;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.135,.03)*(.55+dt.b*.9),mk*.8);`:''}
   ${sea?`float sl=vWPos.y+texture2D(uNoise,vWPos.xz*.27).r*.8-.4;float wt=smoothstep(1.15,.25,sl);float al=smoothstep(.75,.35,sl)*smoothstep(-1.6,-.1,sl);diffuseColor.rgb*=mix(vec3(1.),vec3(.46,.44,.42),wt);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.06,.02)*(.5+dt.b),al*.62);roughnessFactor=mix(roughnessFactor,.34,wt*step(-.05,vWPos.y));float cd=max(-vWPos.y,0.);if(cd>.02){vec2 q=vWPos.xz*.115+vWPos.y*.1;float k=min(texture2D(uCaustic,q+uTime*vec2(.013,.009)).r,texture2D(uCaustic,q*1.13+.37-uTime*vec2(.011,-.012)).g);gSunK=mix(1.,.6+k*3.4*max(wn.y,0.),smoothstep(.02,.5,cd)*exp(-cd*.1))*exp(-cd*.06);}`:''}
   ${ore||''}}`});
 m.shadowSide=THREE.DoubleSide;return m}
const L=(a,b)=>({value:new THREE.Vector2(a,b)});
function scanSpecies(name,rows,kinds,opt,{near=40,far=1e5,rad=8,cy=2,...o}={}){const k=G.q.view;const vars=kinds.map(n=>{const a=mesh('rocks',n+'_0'),b=mesh('rocks',n+'_1');near*=1;const l0=L(-9,near*k),l1=L(near*k-3,far);return [{parts:[{g:a.geometry,m:scanMat(a.material,{...opt,lod:l0})}],from:-9,to:near*k},{parts:[{g:b.geometry,m:scanMat(b.material,{...opt,lod:l1})}],from:near*k-3,to:far,noShadow:far<200}]});return new Species(name,rows,vars,{rad,cy,...o})}
const rowsOf=(a,f)=>{const o=new Float32Array(a.length);for(let i=0;i<a.length;i+=6)o.set(f(a.slice(i,i+6)),i);return o};
export function buildRocks(){
 const K=W.p_big.info.kinds,big=W.p_big,by={};for(let i=0;i<big.length;i+=6){const k=K[big[i]];(by[k]||(by[k]=[])).push(big[i+1],big[i+2],big[i+3],big[i+4],big[i+5],0)}
 const R={cliffA:12,cliffB:5.5,cliffC:11,flat:8,r1:.5,r2:.5,r3:.5,r4:.5,r5:.5};const shp=[];
 for(const k in by){const cl=k.startsWith('cliff')||k==='flat';const S=scanSpecies('big_'+k,new Float32Array(by[k]),[k],{det:k==='flat'?7:cl?9:3.2,moss:cl?.55:.9,sea:1},{near:cl?46:30,rad:R[k],cy:cl?2:.1});shp.push(S);
  const g=mesh('rocks',k+'_1').geometry;const m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),S.count);m.instanceMatrix.array.set(S.mat);m.castShadow=true;m.visible=false;m.frustumCulled=false;G.farCasters.push(m);G.scene.add(m)}
 PLANTS.stone=scanSpecies('stone',rowsOf(W.p_stone,([x,y,z,a,s,v])=>[x,y,z,a,s*.5,v]),['r1','r2','r3','r4','r5'],{det:2,moss:.25},{near:9,far:46*G.q.view,rad:.35,cy:.1,tilt:.8,sink:.02,ground:.6});
 PLANTS.stick=scanSpecies('stick',rowsOf(W.p_stick,([x,y,z,a,s,v])=>[x,y,z,a,s*1.15,v]),['stick'],{det:2},{near:10,far:40*G.q.view,rad:.5,cy:.05,tilt:.9,ground:.6});
 PLANTS.moss=scanSpecies('moss',rowsOf(W.p_moss,([x,y,z,a,s,v])=>[x,y,z,a,s,v]),['moss'],{det:1.5,tint:[.55,.72,.35]},{near:7,far:36*G.q.view,rad:.4,cy:.05,tilt:1,sink:.012,ground:.6});
 PLANTS.sandrock=scanSpecies('sandrock',W.p_sandrock,['r1','r2','r3','r4','r5'],{det:3,sea:1},{near:14,far:70*G.q.view,rad:.4,cy:.1,sink:.03});
 buildSmall()}
// driftwood, shells, starfish, corals
function propMat(tex,lod,o={}){const n=A.tex[tex+'_n'],rt=A.tex[tex+'_r'];return std({map:tex?A.tex[tex+'_c']:A.tex.rockdetail,roughness:o.rough??.85,metalness:0,side:o.side??THREE.FrontSide},{av:1,lod,id:'prop'+(n?1:0)+(o.sea?1:0)+(tex||'n')+(rt?'r':'')+'3',vPars:'attribute vec4 aT;varying vec4 vT;\n',vMain:'vT=aT;',uniforms:{uBN:{value:n||null},uRM:{value:rt||null},uRK:{value:(o.rough??.85)/.8}},fPars:'varying vec4 vT;uniform sampler2D uBN,uRM;uniform float uRK;\n'+TBN,fRough:rt?'\n#ifdef RMAP\nroughnessFactor=clamp(texture2D(uRM,vMapUv).r*uRK,.12,1.);\n#endif\n':'',
 fMap:`{vec3 c=diffuseColor.rgb;float L=dot(c,vec3(.33));${tex?'':'c=vec3(.55+.9*diffuseColor.b);L=c.r;'}${tex==='fabric'?'c=c*1.5+.12;L=L*1.5+.12;':''}diffuseColor.rgb=mix(c,vec3(L),vT.a)*vT.rgb*2.;}`,
 fNormal:(n?`{vec3 q=texture2D(uBN,vMapUv).rgb;normal=nmap(normal,vMapUv,(q.xy*2.-1.)*1.2);}`:'')+(o.sea?`{float cd=max(-vWPos.y,0.);vec2 q=vWPos.xz*.115;float k=min(texture2D(uCaustic,q+uTime*vec2(.013,.009)).r,texture2D(uCaustic,q*1.13+.37-uTime*vec2(.011,-.012)).g);gSunK=mix(1.,.6+k*3.2,smoothstep(.02,.5,cd))*exp(-cd*.06);}`:'')})}
export {propMat};
function drift(seed){const r=rng(seed),g=new Geo();const P=[],n=9;for(let i=0;i<=n;i++){const t=i/n-.5;P.push(v3(t,.05+Math.sin(i*1.3+seed)*.018,Math.sin(i*.9+seed*2)*.05))}g.tint=[1.25,1.18,1.08,.55];tube(g,P,(t,a)=>(.055*(1-Math.abs(t-.35)*.9)+.012)*(1+.14*Math.sin(a*3+t*9)+.08*Math.sin(a*5-t*14)),9,{us:1,vs:2.2,ao:()=>.95,cap:true});for(let k=0;k<3;k++){const i=2+k*2+(r()*2|0),a=r()*2.6+.3,b=P[i],d=v3((r()-.3)*.7,Math.sin(a),Math.cos(a)).normalize(),l=.10+r()*.16;tube(g,[b,b.clone().addScaledVector(d,l*.5),b.clone().addScaledVector(d,l).add(v3(.03,.01,0))],[.024,.017,.006],6,{us:1,vs:2.2,cap:true})}return g.build()}
function shell(kind,seed){const r=rng(seed),g=new Geo();if(kind===0){ // scallop
  const m=22,q=7;g.tint=[[1.75,1.45,1.25],[1.8,1.6,1.4],[1.65,1.2,1.05]][seed%3].concat(.7);const k0=g.k;for(let i=0;i<=q;i++)for(let j=0;j<=m;j++){const t=i/q,a=lerp(-1.25,1.25,j/m),R=.045*t*(1+.045*Math.cos(j*Math.PI)*t),h=.017*Math.sin(t*2.6)*(1-.5*Math.abs(j/m-.5))+.0018*Math.cos(j*Math.PI)*t;g.tint[0]*=1;g.v(v3(Math.sin(a)*R,h,-Math.cos(a)*R+.02),v3(Math.sin(a)*t*.6,1,-Math.cos(a)*t*.6).normalize(),j/m,t,.75+.25*(j%2),0,1,0,[g.tint[0]*(1-.18*Math.sin(t*22)*.5),g.tint[1]*(1-.18*Math.sin(t*22)*.5),g.tint[2],.7]);if(i&&j){const c=g.k-1;g.quad(c-1,c,c-m-2,c-m-1)}}}
 else if(kind===1){ // conch spiral
  g.tint=[1.7,1.35,1.05,.6];const P=[],Rr=[];for(let i=0;i<=46;i++){const t=i/46,a=t*TAU*4.2,q=.004+.026*t*t;P.push(v3(Math.cos(a)*q,.045*(1-t)+.016,Math.sin(a)*q));Rr.push(.003+.016*Math.pow(t,1.35))}tube(g,P,Rr,8,{us:1,vs:9,ao:t=>.8+.2*Math.sin(t*90),cap:true})}
 else{ // starfish
  g.tint=[1.75,.85,.35,.55];const m=50;const c=g.v(v3(0,.022,0),v3(0,1,0),.5,.5,1);for(let i=1;i<=4;i++)for(let j=0;j<=m;j++){const a=j/m*TAU,k=Math.pow(Math.abs(Math.cos(a*2.5)),1.7),R=(.022+.062*k)*(i/4);g.v(v3(Math.cos(a)*R,.022*(1-Math.pow(i/4,2.2)),Math.sin(a)*R),v3(Math.cos(a)*i/4*.8,1,Math.sin(a)*i/4*.8).normalize(),Math.cos(a)*i*.3,Math.sin(a)*i*.3,.8+.2*((j+i)%2));if(j){const q=g.k-1;if(i===1)g.tri(c,q,q-1);else g.quad(q-m-2,q-m-1,q-1,q)}}}
 return g.build()}
function coral(kind,seed){const r=rng(seed),g=new Geo();const pal=[[1.7,.95,.55],[1.65,1.35,.75],[1.1,.75,1.45],[1.75,.65,.75],[1.0,1.35,1.05]];g.tint=pal[(seed+kind)%5].concat(.9);
 if(kind===0){ // staghorn
  const br=(o,d,l,R,lev)=>{const P=[o],n=3;const q=d.clone();for(let i=0;i<n;i++){q.add(v3((r()-.5)*.4,.16,(r()-.5)*.4)).normalize();P.push(P[i].clone().addScaledVector(q,l/n))}tube(g,P,P.map((_,i)=>R*(1-i/n*.45)),6,{us:2,vs:6,ao:t=>lerp(lev?.8:.4,1,t),cap:true});if(lev<2)for(let k=0;k<3-lev*0;k++){br(P[1+(k%3)].clone(),v3(q.x+(r()-.5)*1.5,.5+r()*.6,q.z+(r()-.5)*1.5).normalize(),l*.72,R*.72,lev+1)}};for(let i=0;i<6;i++){const a=i/6*TAU+r();br(v3(Math.cos(a)*.05,-.04,Math.sin(a)*.05),v3(Math.cos(a)*.8,.8,Math.sin(a)*.8).normalize(),.24,.022,0)}}
 else if(kind===1){ // brain
  const n=30,m=16;for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const b=i/m*1.75,a=j/n*TAU;const nn=v3(Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a));const w=Math.sin(nn.x*17+Math.sin(nn.z*11+seed)*2.2)*Math.sin(nn.z*15+Math.sin(nn.y*13)*2);const R=.33*(1+.035*w+.08*Math.sin(nn.x*4+seed));g.v(nn.clone().multiplyScalar(R).setY(nn.y*R*.72),nn,j/n*4,i/m*2,.62+.38*ss(-.5,.6,w));if(i&&j){const q=g.k-1;g.quad(q-1,q,q-n-2,q-n-1)}}}
 else if(kind===2){ // table
  tube(g,[v3(0,-.05,0),v3(.02,.12,0),v3(0,.22,0)],[.09,.05,.12],8,{us:2,vs:4,ao:()=>.5});const n=26,m=6;for(const s of [1,-1])for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const a=j/n*TAU,t=i/m,R=t*(.44+.07*Math.sin(a*3+seed)+.04*Math.sin(a*7)),h=.22+.05*t*t+.012*Math.sin(R*60+a*5)*(s>0?1:.2)-(s<0?.03*(1-t):0);g.v(v3(Math.cos(a)*R,h,Math.sin(a)*R),v3(0,s,0),Math.cos(a)*R*6,Math.sin(a)*R*6,s>0?.8+.2*Math.sin(R*60+a*5):.4);if(i&&j){const q=g.k-1;s>0?g.quad(q-1,q,q-n-2,q-n-1):g.quad(q-n-2,q-n-1,q-1,q)}}}
 else{ // tubes and fans
  for(let i=0;i<9;i++){const a=r()*TAU,q=r()*.18,h=.15+r()*.28;tube(g,[v3(Math.cos(a)*q,-.04,Math.sin(a)*q),v3(Math.cos(a)*q*1.2,h*.6,Math.sin(a)*q*1.2),v3(Math.cos(a)*q*1.35,h,Math.sin(a)*q*1.35)],[.028,.035,.045],8,{us:2,vs:5,ao:t=>lerp(.45,1,t)});const c=v3(Math.cos(a)*q*1.35,h-.02,Math.sin(a)*q*1.35);const k=g.v(c,v3(0,1,0),0,0,.15);for(let j=0;j<=8;j++){const b=j/8*TAU;g.v(v3(c.x+Math.cos(b)*.042,h,c.z+Math.sin(b)*.042),v3(0,1,0),0,0,.7);if(j)g.tri(k,g.k-1,g.k-2)}}}
 return g.build()}
function buildSmall(){const k=G.q.view;const one=(name,rows,gs,tex,to,o,mo)=>{const lod=L(-9,to*k);const m=propMat(tex,lod,mo);PLANTS[name]=new Species(name,rows,gs.map(g=>[{parts:[{g,m}],from:-9,to:to*k}]),o)};
 one('drift',rowsOf(W.p_drift,([x,y,z,a,s])=>[x,y,z,a,s*.8,Math.round(x)&1]),[drift(3),drift(8)],'barkw',120,{rad:.8,cy:.05,tilt:1});
 one('shell',rowsOf(W.p_shell,([x,y,z,a,s,v])=>[x,y+.004,z,a,s*1.25,v]),[shell(0,1),shell(1,2),shell(2,3),shell(0,5)],null,18,{rad:.1,cy:0,tilt:1,shadow:false},{rough:.45,side:THREE.DoubleSide});
 one('coral',W.p_coral,[0,1,2,3].map(i=>coral(i,i+2)),null,60,{rad:.6,cy:.2,shadow:false},{sea:1,rough:.7,side:THREE.DoubleSide});
 // coconuts on the ground
 const g=new Geo();g.tint=[.72,.52,.34,.25];ball(g,v3(0,.12,0),.105,.13,[0,1,0,1],14,10);const nut=g.build();one('coconut',rowsOf(W.p_coconut,([x,y,z,a,s])=>[x,y-.02,z,a,s,0]),[nut],'barkw',50,{rad:.2,cy:.1,tilt:.5});FL.nut=nut}
export async function dev(){await initRockTex();buildRocks()}
