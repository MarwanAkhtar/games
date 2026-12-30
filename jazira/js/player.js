// First-person body: walking, swimming, collisions, camera, and the hands with their tools.
import {clone as skClone} from '../lib/SkeletonUtils.js';
import {THREE,G,TAU,clamp,lerp,damp,ss,v3,emit} from './core.js';
import {std} from './shaders.js';
import {A} from './assets.js';
import {height,solid,surface,normalAt,POI} from './terrain.js';
import {seaLevel,pondLevel,riverNear} from './water.js';
import {PLANTS,Geo,tube} from './flora.js';
import {MODEL,PM} from './props.js';
import {play} from './audio.js';
import {fires,burst} from './fx.js';
import {ITEMS} from './data.js';
import {voxGround,voxPush,voxAt,itemProto} from './build.js';
const UP=v3(0,1,0);
export const IN={x:0,y:0,lx:0,ly:0,sprint:false,jump:false,crouch:false,down:false};
export const P={pos:v3(4,1,58),vel:v3(),yaw:0,pitch:-.05,vy:0,ground:true,swim:false,wade:false,depth:0,head:1.62,eye:1.62,torch:null,sheltered:false,roof:false,back:false,dead:false,air:1,stam:1,tool:null,bob:0,shake:0,sw:-1,swK:'axe',hitAt:.42,frozen:false,moving:0,fallV:0};
G.player=P;
// ---------- collision grid for trunks
const GC=6,grid=new Map();const R0={tree:.42,palm:.20,banana:.16,bamboo:.62};
export function buildGrid(){grid.clear();for(const k in R0){const S=PLANTS[k];for(let i=0;i<S.count;i++){const x=S.pos[i*4],z=S.pos[i*4+2],s=S.pos[i*4+3],key=Math.floor(x/GC)+','+Math.floor(z/GC);(grid.get(key)||grid.set(key,[]).get(key)).push({S,i,x,z,r:R0[k]*s,k})}}}
export function trunks(x,z,r){const o=[],a=Math.floor((x-r)/GC),b=Math.floor((x+r)/GC),c=Math.floor((z-r)/GC),d=Math.floor((z+r)/GC);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++)for(const t of grid.get(i+','+j)||[])if(t.S.alive[t.i]&&Math.hypot(t.x-x,t.z-z)<t.r+r)o.push(t);return o}
G.trunks=trunks;
export const boxes=[];   // {x,z,ry,hx,hz,y0,y1,on} oriented walls
export const discs=[];   // {x,z,r,y0,y1}
export const decks=[];   // {x,z,ry,hx,hz,y}
export function groundAt(x,z,y){let g=solid(x,z);for(const d of decks){const c=Math.cos(d.ry),s=Math.sin(d.ry),dx=x-d.x,dz=z-d.z,u=dx*c-dz*s,w=dx*s+dz*c;if(Math.abs(u)<d.hx&&Math.abs(w)<d.hz&&d.y>g&&d.y<y+.6)g=d.y}const v=voxGround(x,z,y,g);return v>g?v:g}
export function push(p,r){for(const t of trunks(p.x,p.z,r)){const dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz)||.01,q=t.r+r-d;if(q>0){p.x+=dx/d*q;p.z+=dz/d*q}}
 for(const t of discs){if(t.on===false||Math.abs(p.x-t.x)>4||p.y>t.y1||p.y+1.7<t.y0)continue;const dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz)||.01,q=t.r+r-d;if(q>0){p.x+=dx/d*q;p.z+=dz/d*q}}
 for(const b of boxes){if(b.on===false||p.y+.35>b.y1||p.y+1.7<b.y0)continue;const c=Math.cos(b.ry),s=Math.sin(b.ry),dx=p.x-b.x,dz=p.z-b.z,u=dx*c-dz*s,w=dx*s+dz*c,ox=b.hx+r-Math.abs(u),oz=b.hz+r-Math.abs(w);if(ox>0&&oz>0){let nu=u,nw=w;if(ox<oz)nu=Math.sign(u)*(b.hx+r);else nw=Math.sign(w)*(b.hz+r);p.x=b.x+nu*c+nw*s;p.z=b.z-nu*s+nw*c}}voxPush(p,r)}
export function waterAt(x,z){const p=pondLevel(x,z);if(p>-50)return p;const g=height(x,z);if(g<2.2){return seaLevel(x,z)}const r=riverNear(x,z);return r>-50&&r>g?r:-99}
let stepD=0,wasSwim=false;
export function updatePlayer(dt){const p=P.pos,c=G.cam;if(!P.frozen){P.yaw-=IN.lx;P.pitch=clamp(P.pitch-IN.ly,-1.5,1.5);P.dyaw=(P.dyaw||0)+IN.lx;P.dpit=(P.dpit||0)+IN.ly}IN.lx=IN.ly=0;
 const wl=waterAt(p.x,p.z),g=groundAt(p.x,p.z,p.y);P.depth=Math.max(0,wl-g);P.wl=wl;const inW=wl-p.y;P.wade=inW>.12;const sw=P.depth>1.28&&inW>1.0;if(sw&&!P.swim){play('splash',{n:3,v:.7});burst({x:p.x,y:wl,z:p.z},22,[.9,.95,1],{v:1.8,up:2.4,size:.03})}P.swim=sw;
 let mx=P.frozen?0:IN.x,mz=P.frozen?0:IN.y;const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml}const mv=Math.min(1,ml);const crouch=IN.crouch&&!P.swim;const tired=P.tired||1;const run=IN.sprint&&mv>.3&&P.stam>.02&&!crouch&&!P.exh;
 let sp=P.swim?(run?2.5:1.7):crouch?1.7:run?5.7:3.3;sp*=tired;if(!P.swim&&P.wade)sp*=lerp(1,.5,clamp(inW/1.2));if(P.slow)sp*=P.slow;
 if(run){P.stam=Math.max(0,P.stam-dt*(P.swim?.13:.105)*(P.stamK||1));if(P.stam<=.02)P.exh=true}else{P.stam=Math.min(1,P.stam+dt*(mv>.1?.085:.16)*tired);if(P.stam>.3)P.exh=false}
 const s=Math.sin(P.yaw),k=Math.cos(P.yaw);if(P.ground&&!P.swim&&mv>.1){const ux=mx*k-mz*s,uz=-mx*s-mz*k,l=Math.hypot(ux,uz)||1,g0=solid(p.x,p.z);if(p.y-g0<.12){const sl=(solid(p.x+ux/l*.7,p.z+uz/l*.7)-g0)/.7;P.slope=damp(P.slope||0,Math.max(0,sl),8,dt)}else P.slope=0;const f=1/(1+P.slope*P.slope*1.15);sp*=f;if(P.slope>.7)P.stam=Math.max(0,P.stam-dt*.03)}
 let wx=(mx*k-mz*s)*sp,wz=(-mx*s-mz*k)*sp;const acc=P.ground||P.swim?(P.swim?3:11):2.2;
 P.vel.x=damp(P.vel.x,wx,acc,dt);P.vel.z=damp(P.vel.z,wz,acc,dt);
 if(P.swim){const surf=wl-1.44;let t=surf;if(IN.down||(P.pitch<-.55&&mz>.4&&(P.dive||P.pitch<-.75))){t=-99;P.dive=true}if(IN.jump||P.pitch>.1)P.dive=false;if(P.dive){P.vy=damp(P.vy,IN.jump?1.6:(P.pitch<-.2&&mz>.2?Math.sin(P.pitch)*2.2:IN.down?-1.5:0),3,dt);if(P.vy>.2&&p.y>surf-.1)P.dive=false}else P.vy=damp(P.vy,clamp((surf-p.y)*3.2,-2.2,2.2),6,dt);p.y+=P.vy*dt;if(p.y<g){p.y=g;P.vy=Math.max(0,P.vy)}P.ground=false;P.fallV=0}
 else{P.dive=false;if(P.ground&&IN.jump&&!P.frozen){P.vy=5.45;P.ground=false;IN.jump=false;P.stam=Math.max(0,P.stam-.05)}P.vy-=12.5*dt;P.fallV=Math.min(P.fallV,P.vy);p.y+=P.vy*dt;if(P.vy>0&&voxAt(p.x,p.y+1.74,p.z)){P.vy=0;p.y=Math.floor(p.y+1.74)-1.75}}
 // slopes: climb small steps, slide off cliffs
 const ox=p.x,oz=p.z;const tryM=(nx,nz)=>{const h=groundAt(nx,nz,p.y);return h-p.y<=(P.swim?.9:P.ground?.62:.35)};const dx=P.vel.x*dt,dz=P.vel.z*dt;const L=Math.hypot(dx,dz)||1,ux=dx/L*.28,uz=dz/L*.28;
 if(tryM(p.x+dx+ux,p.z+dz+uz)){p.x+=dx;p.z+=dz}else if(tryM(p.x+dx+Math.sign(dx)*.28,p.z)){p.x+=dx;P.vel.z*=.5}else if(tryM(p.x,p.z+dz+Math.sign(dz)*.28)){p.z+=dz;P.vel.x*=.5}else{P.vel.x*=.3;P.vel.z*=.3}
 push(p,.30);if(!tryM(p.x,p.z)&&groundAt(p.x,p.z,p.y)-p.y>1.2){p.x=ox;p.z=oz}const lim=276;p.x=clamp(p.x,-lim,lim);p.z=clamp(p.z,-lim,lim);
 const g2=groundAt(p.x,p.z,p.y);if(!P.swim){if(p.y<=g2+.02||(P.ground&&P.vy<=0&&p.y-g2<.42)){if(!P.ground&&P.fallV<-3){play(surfSnd(),{n:3,v:.6});P.dip=clamp(-P.fallV*.02,.02,.16);if(P.fallV<-9.5&&!P.wade)P.hurt((-P.fallV-9.5)*9,'fall')}p.y=P.ground?(p.y<g2?damp(p.y,g2,22,dt):damp(p.y,g2,18,dt)):g2;if(g2-p.y>.5)p.y=g2-.5;P.vy=0;P.ground=true;P.fallV=0}else P.ground=false}
 const hs=Math.hypot(P.vel.x,P.vel.z);P.moving=hs;if((P.ground||P.swim)&&hs>.4){P.bob+=dt*hs*(P.swim?.9:run?1.28:1.55);stepD+=hs*dt;const st=P.swim?1.9:run?1.55:1.15;if(stepD>st){stepD=0;if(P.swim)play('swim',{v:.3});else if(P.wade){play('splash',{n:3,v:.28,r:1.25});burst({x:p.x,y:wl+.02,z:p.z},5,[.85,.93,1],{v:.8,up:1.3,size:.02,spread:.3})}else play(surfSnd(),{n:3,v:crouch?.12:run?.42:.26})}}
 P.head=damp(P.head,crouch?1.02:1.62,9,dt);P.dip=damp(P.dip||0,0,7,dt);P.shake=damp(P.shake,0,4.5,dt);
 const b=P.swim?Math.sin(G.t*1.6)*.035:Math.abs(Math.sin(P.bob))*-.035*clamp(hs/3),sh=P.shake;c.position.set(p.x+Math.cos(P.yaw)*Math.sin(P.bob)*.018*clamp(hs/3),p.y+P.head+b-P.dip,p.z-Math.sin(P.yaw)*Math.sin(P.bob)*.018*clamp(hs/3));
 c.rotation.set(P.pitch+(Math.random()-.5)*.05*sh+(P.wob||0)*Math.sin(G.t*1.1)*.03,P.yaw+(Math.random()-.5)*.05*sh+(P.wob||0)*Math.sin(G.t*.83)*.04,(P.swim?Math.sin(G.t*.8)*.012:Math.sin(P.bob)*.0035)+(P.wob||0)*Math.sin(G.t*.7)*.05+(P.dead?damp(c.rotation.z,1.2,1.5,dt):0));
 const eyeW=waterAt(c.position.x,c.position.z);const un=eyeW>-50&&c.position.y<eyeW-.03;if(un&&c.position.y>eyeW-.12)c.position.y=eyeW-.12;else if(!un&&eyeW>-50&&c.position.y<eyeW+.09)c.position.y=eyeW+.09;G.u.uUnder.value=un&&eyeW<3?1:0;P.under=un;
 const fv=run?77:72;if(Math.abs(c.fov-fv)>.05){c.fov=damp(c.fov,fv,6,dt);c.updateProjectionMatrix()}
 hands(dt)}
const surfSnd=()=>{const p=P.pos;const vb=voxAt(p.x,p.y-.1,p.z);if(vb)return vb.t==='stone'||vb.t==='brick'?'rock':vb.t==='thatch'?'grass':'wood';for(const d of decks)if(Math.abs(d.y-p.y)<.12&&Math.hypot(d.x-p.x,d.z-p.z)<1.8)return 'wood';const s=surface(p.x,p.z);return s===2||s===4?'grass':'sand'};
// ---------- hands
const vm=new THREE.Group();let RH,LH,tools={},cur=null,lift=0;
const X=v3(),Y=v3(),Z=v3(),M4=new THREE.Matrix4();
const TH=.42;const orient=(o,a,f,th=TH)=>{a=a.clone().normalize();f=f.clone().addScaledVector(a,-f.dot(a)).normalize();const c=Math.cos(th),s=Math.sin(th);X.copy(a).multiplyScalar(-c).addScaledVector(f,s);Z.copy(f).multiplyScalar(-c).addScaledVector(a,-s);Y.crossVectors(Z,X);M4.makeBasis(X,Y,Z);o.quaternion.setFromRotationMatrix(M4)};
function mkHand(){const g=new THREE.Group(),h=A.glb.hand.scene;
 const skin=std({color:0xa5745a,roughness:.58,metalness:0},{id:'skin3',defs:{SKINSS:''},vPars:'varying vec3 vRe;\n',vMain:'vRe=position;',fPars:'varying vec3 vRe;\n',
  fMap:`{float n=texture2D(uNoise,vRe.xz*7.+vRe.y*3.).r,n2=texture2D(uNoise,vRe.zy*31.).g;diffuseColor.rgb*=.90+.14*n+.10*(n2-.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.10,.86,.80),texture2D(uNoise,vRe.zx*5.+.3).r*.45);}`,
  fRough:`roughnessFactor=mix(.48,.66,texture2D(uNoise,vRe.zy*18.).r);`,
  fNormal:`{float hh=texture2D(uNoise,vRe.xz*52.+vRe.y*20.).r*.6+texture2D(uNoise,vRe.yz*95.).g*.4;vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);vec3 N=normal;vec2 dh=vec2(dFdx(hh),dFdy(hh))*.00022;vec3 R1=cross(b,N),R2=cross(N,a);float det=dot(a,R1);normal=normalize(abs(det)*N-sign(det)*(dh.x*R1+dh.y*R2));}`});
 h.traverse(o=>{if(o.isMesh){o.material=skin;o.frustumCulled=false;o.castShadow=false;o.receiveShadow=true}});
 // the file keeps every joint flat under one node: chain them so a bent knuckle carries the rest of the finger
 h.updateMatrixWorld(true);const B=n=>h.getObjectByName(n),wrist=B('wrist');for(const f of ['thumb','index-finger','middle-finger','ring-finger','pinky-finger']){let p=wrist;for(const s of ['metacarpal','phalanx-proximal','phalanx-intermediate','phalanx-distal','tip']){const b=B(f+'-'+s);if(!b)continue;p.attach(b);p=b}}
 const q=new THREE.Quaternion(),e=new THREE.Euler();const curl=(n,x,y=0,z=0)=>{const b=B(n);if(b)b.quaternion.multiply(q.setFromEuler(e.set(x,y,z)))};
 for(const [f,k,sp] of [['index-finger',.98,.05],['middle-finger',1,0],['ring-finger',1.0,-.05],['pinky-finger',1.02,-.10]]){curl(f+'-phalanx-proximal',-1.12*k,sp);curl(f+'-phalanx-intermediate',-1.42*k);curl(f+'-phalanx-distal',-.72*k)}
 curl('thumb-metacarpal',-.42,-.30,-.25);curl('thumb-phalanx-proximal',-.46);curl('thumb-phalanx-distal',-.62);
 // wrist to the origin, fingers forward, back of the hand up
 const w=v3().setFromMatrixPosition(wrist.matrixWorld),t=new THREE.Group();t.add(h);h.position.copy(w).negate();t.quaternion.setFromRotationMatrix(M4.makeBasis(v3(0,1,0),v3(0,0,1),v3(1,0,0)));g.add(t);
 const arm=new Geo();arm.tint=[1,1,1,0];tube(arm,[v3(0,.004,-.014),v3(0,.002,.05),v3(.004,-.002,.16),v3(.01,-.01,.30)],(t,an)=>lerp(.0275,.045,ss(0,1,t))*(1+.16*Math.abs(Math.cos(an))*(1-t)),16,{us:1,vs:1});const am=new THREE.Mesh(arm.build(),skin);g.add(am);
 const sl=new Geo();sl.tint=[.95,1.05,1.2,.6];tube(sl,[v3(.004,-.002,.120),v3(.004,-.002,.126),v3(.006,-.004,.19),v3(.012,-.012,.34),v3(.02,-.02,.60)],(t,an)=>(.047+.024*t+.0045*Math.sin(t*38+an*2)*(t>.02?1:0)),18,{us:2,vs:5});const sm=new THREE.Mesh(sl.build(),PM.cloth);g.add(sm);for(const m of [am,sm]){m.receiveShadow=true;m.frustumCulled=false}return g}
export function initHands(){G.scene.add(G.cam);G.cam.add(vm);RH=mkHand();vm.add(RH);
 LH=new THREE.Group();const cl=new THREE.Group();LH.add(cl);cl.scale.x=-1;LH.inner=cl;vm.add(LH);A.glb.hand.scene.parent;
 const lt=MODEL.torch().group();lt.traverse(o=>{if(o.isMesh)o.castShadow=false});tools.torchL=lt;LH.add(lt);LH.visible=false;RH.visible=false}
const GRIP={axe:.02,pick:.0,spear:-.12,shov:-.10};const kindOf=id=>{const t=ITEMS[id]?.tool;return !id?null:t==='pick'?'axe':t==='torch'?null:t||'item'};
function toolOf(id){if(tools[id])return tools[id];const I=ITEMS[id],h=new THREE.Group(),q=new THREE.Group();h.add(q);const g=(I.tool&&I.tool!=='torch'?MODEL[id]().group():itemProto(id).clone());g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.frustumCulled=false}});
 if(I.tool==='flare'){h.position.set(0,-.03,-.07);q.rotation.y=Math.PI;q.add(g);g.position.set(0,.03,.02)}else if(I.tool&&I.tool!=='torch'){h.position.set(0,-.030,-.086);h.rotation.y=-TH;q.rotation.set(0,-Math.PI/2,Math.PI/2,'ZYX');q.add(g);g.position.y=-(GRIP[I.tool]||0)}
 else{const u=itemProto(id).userData,s=(I.blk?.115:.17)/u.max;h.position.set(.0,.012,-.092);g.scale.setScalar(s);g.position.set(-u.c.x*s,-(u.c.y-u.s.y/2)*s,-u.c.z*s);q.add(g);q.rotation.set(-.15,.6,0)}
 h.visible=false;RH.add(h);return tools[id]=h}
const KF={ // a: tool axis, f: finger direction, p: position
 axe:[[0,[-.12,.93,-.36],[-.62,.25,-.75],[.245,-.250,-.44]],[.27,[.30,.90,.30],[-.45,.5,-.8],[.33,-.12,-.40]],[.43,[-.84,.16,-.56],[-.30,.30,-.9],[.12,-.17,-.54]],[.56,[-.93,-.22,-.40],[-.30,.10,-.9],[.03,-.24,-.50]],[1,[-.12,.93,-.36],[-.62,.25,-.75],[.245,-.250,-.44]]],
 shov:[[0,[-.30,.72,-.62],[-.62,.25,-.6],[.235,-.265,-.42]],[.28,[-.20,.30,-.92],[-.7,.35,-.4],[.27,-.17,-.36]],[.44,[-.22,-.42,-.88],[-.7,.45,-.4],[.15,-.21,-.55]],[.62,[-.25,.10,-.95],[-.7,.4,-.4],[.18,-.14,-.50]],[1,[-.30,.72,-.62],[-.62,.25,-.6],[.235,-.265,-.42]]],
 spear:[[0,[-.10,.14,-1],[-1,.42,-.1],[.265,-.235,-.30]],[.30,[-.06,.08,-1],[-1,.42,-.05],[.31,-.19,-.10]],[.43,[-.12,.05,-1],[-1,.35,-.2],[.17,-.16,-.74]],[.56,[-.12,.04,-1],[-1,.35,-.2],[.17,-.17,-.72]],[1,[-.10,.14,-1],[-1,.42,-.1],[.265,-.235,-.30]]],
 bare:[[0,[-.75,.55,-.2],[-.3,.35,-1],[.32,-.58,-.30]],[.28,[-.8,.5,-.1],[-.35,.35,-1],[.29,-.27,-.34]],[.43,[-.9,.35,-.2],[-.35,.25,-1],[.07,-.15,-.60]],[.55,[-.9,.35,-.2],[-.35,.22,-1],[.07,-.17,-.58]],[1,[-.75,.55,-.2],[-.3,.35,-1],[.32,-.58,-.30]]],
 item:[[0,[-.97,.12,-.22],[-.25,.30,-1],[.265,-.255,-.42]],[.28,[-.97,.2,-.1],[-.25,.4,-1],[.27,-.18,-.38]],[.43,[-.97,.1,-.3],[-.3,.15,-1],[.13,-.18,-.58]],[1,[-.97,.12,-.22],[-.25,.30,-1],[.265,-.255,-.42]]],
 flare:[[0,[-.05,1,.08],[-.12,.04,-1],[.20,-.19,-.46]],[.2,[-.05,1,.5],[-.12,.5,-1],[.20,-.12,-.42]],[1,[-.05,1,.08],[-.12,.04,-1],[.20,-.19,-.46]]]};
const va=v3(),vf=v3(),vp=v3(),wb=v3();
function samp(k,t){const K=KF[k];let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const [t0,a0,f0,p0]=K[i],[t1,a1,f1,p1]=K[i+1];let u=clamp((t-t0)/(t1-t0));u=u*u*(3-2*u);va.set(...a0).lerp(wb.set(...a1),u);vf.set(...f0).lerp(wb.set(...f1),u);vp.set(...p0).lerp(wb.set(...p1),u)}
export function resetHands(){if(cur&&tools[cur])tools[cur].visible=false;cur=null;lift=0;P.tlift=0;P.sw=-1;P.torch=null;RH.visible=LH.visible=false}
export function swing(k,dur){P.sw=0;P.swK=k;P.swD=dur}
export function hands(dt){const want=P.dead||P.frozen||P.resting?null:P.tool&&kindOf(P.tool)?P.tool:null;if(want!==cur){lift=damp(lift,0,16,dt);if(lift<.06||!cur){if(cur&&tools[cur])tools[cur].visible=false;cur=want;if(cur)toolOf(cur).visible=true}}else lift=damp(lift,cur?1:0,10,dt);
 if(P.sw>=0){P.sw+=dt/P.swD;if(P.sw>=1)P.sw=-1}const kd=kindOf(cur),k=kd||'bare';RH.visible=(!!cur&&lift>.02||P.sw>=0)&&!P.hideHands;const t=P.sw>=0?P.sw:0;samp(k,t);const bx=Math.sin(P.bob)*.010*clamp(P.moving/3),by=-Math.abs(Math.cos(P.bob))*.012*clamp(P.moving/3)+Math.sin(G.t*1.3)*.003;const l=k==='bare'?1:lift;
 P.lagX=damp(P.lagX||0,clamp((P.dyaw||0)*.35,-.05,.05),9,dt);P.lagY=damp(P.lagY||0,clamp((P.dpit||0)*.3,-.04,.04),9,dt);P.dyaw=P.dpit=0;
 const nr=clamp(.55+G.cam.aspect*.27,.62,1);RH.position.set(vp.x*nr+bx+P.lagX,vp.y+by-(1-l)*.5-(P.swim?.10:0)-P.lagY,vp.z);orient(RH,va,vf,k==='flare'?0:TH);
 const tl=!!P.torch&&!P.dead&&!P.under&&!P.frozen;P.tlift=damp(P.tlift||0,tl?1:0,8,dt);LH.visible=P.tlift>.02&&!P.hideHands;if(LH.visible){va.set(.12,1,-.18);LH.position.set(-.27*nr-bx+P.lagX,-.20+by-(1-P.tlift)*.5-P.lagY,-.50);tools.torchL.quaternion.setFromUnitVectors(UP,va.normalize())}
 }
export const torchTip=()=>LH.localToWorld(v3(0,.46,0).applyQuaternion(tools.torchL.quaternion));
export function addLeftHand(){ // a mirrored copy of the right hand, sharing its pose
 const c=skClone(RH);for(const ch of [...c.children])if(ch.visible===false)c.remove(ch);LH.inner.add(c);va.set(-.12,1,-.18);vf.set(-.45,.15,-.9);orient(c,va,vf);const off=v3(0,-.030,-.086).applyQuaternion(c.quaternion);c.position.copy(off).negate();c.visible=true}
export async function dev(P_){const m=await import('./props.js');await m.initPropTex();m.initPropMats();const mm=await import('./mine.js');await mm.initMineTex();mm.initMineMats();mm.linkMats();const cc=await import('./creatures.js');if(!cc.C.fish){await cc.loadCreatures();cc.initCreatures()}buildGrid();initHands();addLeftHand();await new Promise(r=>setTimeout(r,300));const f=G.onDevFrame;G.onDevFrame=o=>{f?.(o);P.tool=o.tool||null;P.torch=o.torch||null;lift=1;cur=null;P.sw=-1;for(let i=0;i<30;i++)hands(.05);if(o.sw!==undefined){P.sw=o.sw;P.swK='x';P.swD=1e9;hands(1e-6)}vm.updateMatrixWorld(true);if(o.torch){const t=torchTip();fires.length=0;fires.push({x:t.x,y:t.y,z:t.z,s:.28,pow:.8});}}}
