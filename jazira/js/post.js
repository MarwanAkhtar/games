// Frame graph: solid scene -> ambient occlusion -> water and particles -> bloom, light shafts -> filmic output.
import {THREE,G,GLSL_COMMON,clamp,v3} from './core.js';
import {pass,fsMat} from './shaders.js';
import {WU} from './water.js';
import {sky} from './sky.js';
import {POI,shoreDist} from './terrain.js';
let rtM,rtMB,rtV,rtV2,mMB,mVol,mVB,R,rtS,rtW,rtAO,rtAO2,rtB=[],rtR,mBlit,mAO,mBlur,mDown,mUp,mRay,mFin;export const PU={uExp:{value:1},uHurt:{value:0},uCold:{value:0},uDrops:{value:0},uSleep:{value:0},uUnderD:{value:0},uHeat:{value:0},uSat:{value:1},uGrS:{value:v3(1,1,1)},uGrH:{value:v3(1,1,1)}};
const LIN=`float linD(float z){float n=uNF.x,f=uNF.y;return 2.*n*f/(f+n-(z*2.-1.)*(f-n));}`;
export function initPost(r){R=r;const q=G.q;
 const dt=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);dt.minFilter=dt.magFilter=THREE.NearestFilter;
 rtS=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:q.msaa,depthTexture:dt,minFilter:THREE.LinearFilter});
 rtW=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});
 const h=()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}),b=()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false});
 rtAO=b();rtAO2=b();rtR=h();rtB=[0,1,2,3,4].map(h);
 if(q.planar){rtM=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:true});WU.uMir.value=rtM.texture}
 if(q.mblur)rtMB=h();if(q.vol){rtV=h();rtV2=h()}
 WU.uSceneC.value=rtS.texture;WU.uSceneD.value=dt;
 const c={uC:{value:null},uD:{value:dt},uNF:WU.uNF,uTx:{value:new THREE.Vector2()}};
 mAO=fsMat(`varying vec2 vUv;uniform sampler2D uD;uniform vec2 uNF,uTx;uniform vec2 uPj;${LIN}
 vec3 P(vec2 u){float z=linD(texture2D(uD,u).r);return vec3((u*2.-1.)*uPj*z,-z);}
 void main(){vec3 p=P(vUv);if(-p.z>90.){gl_FragColor=vec4(1.);return;}vec3 a=P(vUv+vec2(uTx.x,0.))-p,b=p-P(vUv-vec2(uTx.x,0.)),c=P(vUv+vec2(0.,uTx.y))-p,d=p-P(vUv-vec2(0.,uTx.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float r=clamp(.9/-p.z,.004,.16);float s=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;float o=0.;for(int i=0;i<10;i++){float t=(float(i)+.5)/10.;float g=s+float(i)*2.4;vec2 u=vUv+vec2(cos(g),sin(g)*uPj.x/uPj.y)*r*t;vec3 v=P(u)-p;float l=length(v);o+=max(dot(v/l,n)-.12,0.)*smoothstep(1.4,.1,l);}
 float k=1.-o/10.*2.3;gl_FragColor=vec4(vec3(clamp(mix(k,1.,smoothstep(50.,90.,-p.z)),0.,1.)),1.);}`,{...c,uPj:{value:new THREE.Vector2()}});
 mBlur=fsMat(`varying vec2 vUv;uniform sampler2D uC,uD;uniform vec2 uNF,uTx,uDir;${LIN}void main(){float z=linD(texture2D(uD,vUv).r);float s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=vUv+uDir*uTx*float(i)*1.5;float k=exp(-abs(linD(texture2D(uD,u).r)-z)*4./(1.+z*.12))*exp(-float(i*i)*.12);s+=texture2D(uC,u).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`,{...c,uC:{value:null},uDir:{value:new THREE.Vector2(1,0)}});
 mBlit=fsMat(GLSL_COMMON+`varying vec2 vUv;uniform sampler2D uC,uD,uAO;uniform vec2 uNF;uniform float uHasAO;uniform mat4 uInv;${LIN}
 void main(){vec3 c=texture2D(uC,vUv).rgb;if(uHasAO>.5)c*=mix(1.,texture2D(uAO,vUv).r,.85);
 if(uUnder>.5){float z=texture2D(uD,vUv).r;vec4 h=uInv*vec4(vUv*2.-1.,min(z,.99999)*2.-1.,1.);vec3 w=h.xyz/h.w;float L=min(length(w-uCam),200.);vec3 dn=uSunCol*max(uSunDir.y,0.)*.25+shIrr(vec3(0.,1.,0.))*.32;float dy=max(-uCam.y,0.);vec3 k=vec3(.30,.075,.055);c=c*exp(-k*L)*exp(-k*dy*.5)+vec3(.012,.20,.235)*dn*exp(-vec3(.12,.035,.028)*dy)*(1.-exp(-vec3(.10,.085,.08)*L));}
 gl_FragColor=vec4(c,1.);}`,{...G.u,...c,uC:{value:rtS.texture},uAO:{value:rtAO.texture},uHasAO:{value:q.ao},uInv:{value:new THREE.Matrix4()}});
 mDown=fsMat(`varying vec2 vUv;uniform sampler2D uC;uniform vec2 uTx;uniform float uFirst,uExp;void main(){vec3 s=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=texture2D(uC,vUv+vec2(x,y)*uTx*1.2).rgb;if(any(isnan(c))||any(isinf(c)))c=vec3(0.);float k=(2.-abs(float(x)))*(2.-abs(float(y)));if(uFirst>.5){c=min(c*uExp,vec3(60.));k/=1.+max(c.r,max(c.g,c.b))*.25;}s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,{uC:{value:null},uTx:{value:new THREE.Vector2()},uFirst:{value:0},uExp:PU.uExp});
 mUp=fsMat(`varying vec2 vUv;uniform sampler2D uC;uniform vec2 uTx;void main(){vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture2D(uC,vUv+vec2(x,y)*uTx).rgb*(2.-abs(float(x)))*(2.-abs(float(y)))/16.;gl_FragColor=vec4(s,1.);}`,{uC:{value:null},uTx:{value:new THREE.Vector2()}},{blending:THREE.AdditiveBlending,transparent:true});
 mRay=fsMat(`varying vec2 vUv;uniform sampler2D uD;uniform vec3 uS;uniform vec3 uCol;uniform float uAsp;void main(){vec2 d=(uS.xy-vUv);float L=length(d*vec2(uAsp,1.));vec2 st=d/float(TAPS)*min(1.,.65/max(L,.001));vec2 u=vUv+st*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float s=0.,w=1.,t=0.;for(int i=0;i<TAPS;i++){float z=step(.99999,texture2D(uD,u).r)*step(0.,u.y)*step(u.y,1.)*step(0.,u.x)*step(u.x,1.);vec2 q=(u-uS.xy)*vec2(uAsp,1.);s+=z*w*exp(-dot(q,q)*5.5);t+=w;w*=.965;u+=st;}gl_FragColor=vec4(uCol*s/t*exp(-L*1.35),1.);}`,{uD:c.uD,uS:{value:v3()},uCol:{value:new THREE.Color()},uAsp:{value:1}},{defines:{TAPS:q.name==='med'?16:26}});
 // camera motion blur: every pixel is smeared along the way it moved since the last frame; the hands stay sharp
 mMB=fsMat(`varying vec2 vUv;uniform sampler2D uC,uD;uniform vec2 uNF;uniform mat4 uInv,uPrev;uniform float uK;${LIN}
 void main(){vec4 c0=texture2D(uC,vUv);float d=texture2D(uD,vUv).r;float z=linD(d);if(z<1.15||uK<=0.){gl_FragColor=c0;return;}vec4 w=uInv*vec4(vUv*2.-1.,min(d,.99999)*2.-1.,1.);vec4 p=uPrev*vec4(w.xyz/w.w,1.);vec2 v=(vUv-(p.xy/p.w*.5+.5))*uK;float L=length(v);v*=min(1.,.045/max(L,1e-5));if(L<.0008){gl_FragColor=c0;return;}
 float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;vec3 s=c0.rgb;float t=1.;for(int i=0;i<9;i++){vec2 u=vUv+v*((float(i)+.5+j)/9.-.5);float zz=linD(texture2D(uD,u).r);float k=step(1.15,zz);s+=min(texture2D(uC,u).rgb,vec3(400.))*k;t+=k;}gl_FragColor=vec4(s/t,1.);}`,{...c,uC:{value:rtW.texture},uInv:{value:new THREE.Matrix4()},uPrev:{value:new THREE.Matrix4()},uK:{value:0}});
 // volumetric light: walk through the air and ask the shadow maps where the sun gets in
 if(q.vol){mVol=fsMat(GLSL_COMMON+`varying vec2 vUv;uniform sampler2D uD;uniform highp sampler2DShadow uS0,uS1;uniform mat4 uM0,uM1,uInv;uniform vec2 uNF;uniform vec3 uMist;${LIN}
 float vis(vec3 p){vec3 a=(uM0*vec4(p,1.)).xyz;vec2 e=abs(a.xy-.5);if(max(e.x,e.y)<.49)return texture(uS0,vec3(a.xy,a.z-.0006));a=(uM1*vec4(p,1.)).xyz;e=abs(a.xy-.5);return max(e.x,e.y)<.49?texture(uS1,vec3(a.xy,a.z-.0015)):1.;}
 void main(){float d=texture2D(uD,vUv).r;vec4 h=uInv*vec4(vUv*2.-1.,min(d,.99999)*2.-1.,1.);vec3 w=h.xyz/h.w-uCam;float L=length(w);w/=L;float M=uUnder>.5?26.:85.;L=min(L,M);float j=ign(gl_FragCoord.xy);float mu=dot(w,uSunDir);float g=uUnder>.5?.55:.72;float ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.0796;ph=mix(ph,.0796,.22);
 vec3 s=vec3(0.);float t0=0.;for(int i=0;i<STEPS;i++){float f=(float(i)+1.)/float(STEPS);float t1=L*f*f;float t=mix(t0,t1,j);vec3 p=uCam+w*t;float v=vis(p);float de;vec3 at=vec3(1.);
  if(uUnder>.5){float dy=max(-p.y,0.);vec2 q=(p.xz+uSunDir.xz/max(uSunDir.y,.25)*dy)*.115;float k=min(texture2D(uCaustic,q+uTime*vec2(.013,.009)).r,texture2D(uCaustic,q*1.13+.37-uTime*vec2(.011,-.012)).g);v*=.12+k*4.2;de=.055;at=exp(-vec3(.30,.075,.055)*(dy+t)*.8);}
  else{vec2 m=muv(p.xz);float gr=texture2D(uHeightT,clamp(m,0.,1.)).r;float ab=max(p.y-max(gr,0.),0.);float cf=texture2D(uSplatB,clamp(m,0.,1.)).g;de=uMist.x*(1.+cf*uMist.y)*exp(-ab/uMist.z);}
  s+=at*v*de*(t1-t0);t0=t1;}
 gl_FragColor=vec4(uSunCol*ph*s*(uUnder>.5?vec3(.55,1.,1.):vec3(1.)),1.);}`,{...G.u,...c,uS0:{value:null},uS1:{value:null},uM0:{value:null},uM1:{value:null},uInv:{value:new THREE.Matrix4()},uMist:{value:v3(.004,5,14)}},{defines:{STEPS:q.vol}});
 mVB=fsMat(`varying vec2 vUv;uniform sampler2D uC,uD;uniform vec2 uNF,uTx,uDir;${LIN}void main(){float z=linD(texture2D(uD,vUv).r);vec3 s=vec3(0.);float w=0.;for(int i=-4;i<=4;i++){vec2 u=vUv+uDir*uTx*float(i)*1.3;float k=exp(-abs(linD(texture2D(uD,u).r)-z)*1.2/(1.+z*.2))*exp(-float(i*i)*.09);s+=texture2D(uC,u).rgb*k;w+=k;}gl_FragColor=vec4(s/max(w,1e-4),1.);}`,{...c,uDir:{value:new THREE.Vector2(1,0)}});}
 mFin=fsMat(`varying vec2 vUv;uniform sampler2D uC,uB,uRy,uNoise;uniform vec2 uTx;uniform float uExp,uTime,uHurt,uCold,uDrops,uSleep,uHasR,uUnder,uSat,uAsp,uNight;uniform vec3 uGrS,uGrH;
 vec3 agxC(vec3 x){vec3 x2=x*x,x4=x2*x2;return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;}
 vec3 tm(vec3 v){const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);v=A*v;v=clamp(log2(max(v,vec3(1e-10))),-12.47393,4.026069);v=(v+12.47393)/16.5;v=agxC(v);float l=dot(v,vec3(.2126,.7152,.0722));v=pow(v,vec3(1.38))*1.06;l=dot(v,vec3(.2126,.7152,.0722));v=l+(v-l)*1.30*uSat;v=B*v;return clamp(v,0.,1.);}
 void main(){vec2 u=vUv;
 if(uUnder>.5)u+=vec2(sin(u.y*18.+uTime*1.7),cos(u.x*16.+uTime*1.3))*.0022;
 if(uDrops>.01){vec2 g=u*vec2(uAsp,1.)*9.;for(int k=0;k<2;k++){vec2 id=floor(g);vec2 f=fract(g)-.5;vec3 r=fract(sin(vec3(dot(id,vec2(12.9,78.2)),dot(id,vec2(39.3,11.1)),dot(id,vec2(73.1,52.2))))*43758.5);float a=step(1.-uDrops*.75,r.z);vec2 o=(r.xy-.5)*.6;o.y-=fract(uTime*.05*r.x+r.y)*.25;vec2 d=f-o;float l=length(d*vec2(1.,.8));float s=.05+.13*r.x;u+=-d*smoothstep(s,s*.3,l)*a*.09;g=g*2.3+7.;}}
 vec3 c=texture2D(uC,u).rgb;
 vec3 bl=(texture2D(uC,u+vec2(uTx.x,0.)).rgb+texture2D(uC,u-vec2(uTx.x,0.)).rgb+texture2D(uC,u+vec2(0.,uTx.y)).rgb+texture2D(uC,u-vec2(0.,uTx.y)).rgb)*.25;vec3 sh=c-bl;c+=clamp(sh*.22,-c*.2,c*.2+.02);
 c=max(c,vec3(0.))*uExp;c=mix(c,texture2D(uB,u).rgb,.045+.03*uUnder);if(uHasR>.5)c+=texture2D(uRy,u).rgb*uExp;
 vec2 q=vUv-.5;float vg=1.-dot(q,q)*.62;c*=vg;float L=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(L)*vec3(.72,.86,1.22),uNight*.5*smoothstep(.55,.0,L));
 c=tm(c);{float l=dot(c,vec3(.2126,.7152,.0722));c*=mix(uGrS,uGrH,smoothstep(.08,.72,l));}float e=smoothstep(.12,.62,dot(q,q)*1.7);
 c=mix(c,vec3(.36,.01,.0)*(.3+c),uHurt*e);float ice=texture2D(uNoise,vUv*vec2(uAsp,1.)*1.6).r*texture2D(uNoise,vUv*5.).g;c=mix(c,vec3(.72,.85,.98),uCold*smoothstep(.10,.55,dot(q,q)*1.5+ice*.55-.22)*.6);
 c*=1.-uSleep;c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.009;gl_FragColor=vec4(pow(c,vec3(1.)),1.);}`,
 {uC:{value:rtW.texture},uB:{value:null},uRy:{value:rtR.texture},uNoise:G.u.uNoise,uTx:{value:new THREE.Vector2()},uTime:G.u.uTime,uUnder:G.u.uUnder,uHasR:{value:0},uAsp:{value:1},uNight:{value:0},...PU});
}
export function resize(){const w=innerWidth,h=innerHeight,q=G.q;const pr=Math.min(devicePixelRatio||1,q.maxPR)*q.scale*G.scale;const W=Math.max(2,Math.round(w*pr)),H=Math.max(2,Math.round(h*pr));
 R.setPixelRatio(1);R.setSize(W,H,false);G.cam.aspect=w/h;G.cam.updateProjectionMatrix();rtS.setSize(W,H);rtW.setSize(W,H);WU.uRes.value.set(W,H);const a=W>>1,b=H>>1;rtAO.setSize(a,b);rtAO2.setSize(a,b);rtR.setSize(W>>2,H>>2);if(rtM)rtM.setSize(Math.round(W*q.planar),Math.round(H*q.planar));if(rtMB)rtMB.setSize(W,H);if(rtV){const k=q.vol>20?1:2;rtV.setSize(W>>k,H>>k);rtV2.setSize(W>>k,H>>k)}let x=a,y=b;for(const t of rtB){t.setSize(Math.max(2,x),Math.max(2,y));x>>=1;y>>=1}G.resW=W;G.resH=H}
const pv=new THREE.Matrix4(),sp=v3(),prev=new THREE.Matrix4(),pp=v3();let first=true,mf=0;
// ---------- planar reflection: the scene seen from under the water plane, clipped at the surface
G.mir={on:false,h:0,cam:new THREE.PerspectiveCamera()};const cpl=new THREE.Plane(),cp4=new THREE.Vector4(),cq=new THREE.Vector4();
G.setMirror=()=>{const c=G.cam,m=G.mir,p=c.position;const pd=Math.hypot(p.x-POI.pond[0],p.z-POI.pond[2]);const pond=pd<34&&p.y>POI.pond[1]&&p.y<POI.pond[1]+16;m.h=pond?POI.pond[1]:0;m.on=!!G.q.planar&&!G.noMirror&&!G.u.uUnder.value&&p.y>m.h+.05&&(pond||p.y<46&&(Math.abs(p.x)>250||Math.abs(p.z)>250||shoreDist(p.x,p.z)<70+p.y*2.5));if(!m.on)return false;
 const v=m.cam;v.rotation.order='YXZ';v.position.set(p.x,2*m.h-p.y,p.z);v.rotation.set(-c.rotation.x,c.rotation.y,-c.rotation.z);v.fov=c.fov;v.aspect=c.aspect;v.near=c.near;v.far=c.far;v.updateProjectionMatrix();v.updateMatrixWorld();v.matrixWorldInverse.copy(v.matrixWorld).invert();return true};
function mirror(){const m=G.mir;if(!G.setMirror()){WU.uMirK.value.x=0;return}const v=m.cam;const P=v.projectionMatrix;WU.uMirVP.value.multiplyMatrices(P,v.matrixWorldInverse);
 cpl.set(sp.set(0,1,0),-(m.h-.12)).applyMatrix4(v.matrixWorldInverse);cp4.set(cpl.normal.x,cpl.normal.y,cpl.normal.z,cpl.constant);const e=P.elements;cq.set((Math.sign(cp4.x)+e[8])/e[0],(Math.sign(cp4.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp4.multiplyScalar(2/cp4.dot(cq));e[2]=cp4.x;e[6]=cp4.y;e[10]=cp4.z+1;e[14]=cp4.w;v.projectionMatrixInverse.copy(P).invert();
 const hid=[];for(const o of G.mirHide){if(o.visible){o.visible=false;hid.push(o)}}const au=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;const k=G.u.uFog.value.z;R.setRenderTarget(rtM);const ca=R.getClearAlpha();R.setClearColor(0,0);R.autoClear=true;R.render(G.scene,v);R.setClearColor(0,ca);R.shadowMap.autoUpdate=au;for(const o of hid)o.visible=true;WU.uMirK.value.set(1,m.h)}
G.mirHide=[];
function grade(){const e=sky.sunE,g=clamp(1-Math.abs(e-.08)/.24)*(1-clamp((G.weather.cloud-.5)*2)),n=sky.night,s=G.weather.storm||0;const S=PU.uGrS.value,H=PU.uGrH.value;S.set(1-.03*g-.06*n-.02*s,1-.01*g-.01*n,1+.05*g+.10*n+.03*s);H.set(1+.05*g-.02*n-.02*s,1+.012*g,1-.06*g+.04*n+.01*s);PU.uSat.value=(PU.sat??1)*(1-.16*s)*(1+.05*g)}
export function renderFrame(){
 const c=G.cam;c.updateMatrixWorld();G.u.uCam.value.copy(c.position);WU.uNF.value.set(c.near,c.far);pv.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);WU.uVP.value.copy(pv);
 grade();if(rtM&&(G.q.planar>.5||mf++%2===0||first))mirror();else if(rtM&&!G.setMirror())WU.uMirK.value.x=0;
 R.setRenderTarget(rtS);R.autoClear=true;R.render(G.scene,c);G.afterScene?.();G.stats={calls:R.info.render.calls,tris:R.info.render.triangles};
 if(G.q.ao){const t=Math.tan(c.fov*Math.PI/360);mAO.uniforms.uPj.value.set(t*c.aspect,t);mAO.uniforms.uTx.value.set(1/G.resW,1/G.resH);pass(R,mAO,rtAO);const b=mBlur.uniforms;b.uTx.value.set(2/G.resW,2/G.resH);b.uC.value=rtAO.texture;b.uDir.value.set(1,0);pass(R,mBlur,rtAO2);b.uC.value=rtAO2.texture;b.uDir.value.set(0,1);pass(R,mBlur,rtAO)}
 mBlit.uniforms.uInv.value.copy(pv).invert();pass(R,mBlit,rtW);
 R.setRenderTarget(rtW);R.autoClear=false;R.render(G.water,c);
 let outT=rtW;if(rtMB&&G.mblur!==false&&!first){const u=mMB.uniforms;u.uInv.value.copy(mBlit.uniforms.uInv.value);u.uPrev.value.copy(prev);u.uK.value=pp.distanceTo(c.position)>4?0:clamp(.55*(1/60)/Math.max(G.dt,.004),.12,.9);pass(R,mMB,rtMB);outT=rtMB}prev.copy(pv);pp.copy(c.position);first=false;mFin.uniforms.uC.value=outT.texture;
 PU.uExp.value=sky.exposure;let src=outT.texture;for(let i=0;i<rtB.length;i++){const s=i?rtB[i-1]:rtW;mDown.uniforms.uC.value=src;mDown.uniforms.uTx.value.set(1/s.width,1/s.height);mDown.uniforms.uFirst.value=i?0:1;pass(R,mDown,rtB[i]);src=rtB[i].texture}
 for(let i=rtB.length-1;i>0;i--){mUp.uniforms.uC.value=rtB[i].texture;mUp.uniforms.uTx.value.set(1/rtB[i].width,1/rtB[i].height);pass(R,mUp,rtB[i-1])}
 mFin.uniforms.uB.value=rtB[0].texture;
 let ray=0;const n0=sky.near?.shadow.map?.depthTexture,n1=sky.far?.shadow.map?.depthTexture;if(rtV&&n0&&n1&&!G.noVol&&sky.lightDir.y>0){ray=1;const u=mVol.uniforms,W=G.weather;u.uS0.value=n0;u.uS1.value=n1;u.uM0.value=sky.near.shadow.matrix;u.uM1.value=sky.far.shadow.matrix;u.uInv.value.copy(mBlit.uniforms.uInv.value);const mo=Math.exp(-(((G.hour-7)/2.2)**2));u.uMist.value.set((.0014+.0042*mo+.012*W.fog+.004*W.rain)*(1-.5*sky.night),4.5,12+W.fog*20);
  pass(R,mVol,rtV);const b=mVB.uniforms;b.uTx.value.set(1/rtV.width,1/rtV.height);b.uC.value=rtV.texture;b.uDir.value.set(1,0);pass(R,mVB,rtV2);b.uC.value=rtV2.texture;b.uDir.value.set(0,1);pass(R,mVB,rtV);mFin.uniforms.uRy.value=rtV.texture}
 else if(G.q.rays&&!G.u.uUnder.value){mFin.uniforms.uRy.value=rtR.texture;sp.copy(sky.sunDir).multiplyScalar(1000).add(c.position).project(c);const f=v3();c.getWorldDirection(f);const d=f.dot(sky.sunDir);if(d>.1&&sky.sunE>-.03){ray=1;const k=clamp((d-.1)*1.6)*(1-clamp((G.weather.cloud-.5)*2))*.34*(.5+.5*(1-clamp(sky.sunE*2)));const s=G.u.uSunCol.value;mRay.uniforms.uCol.value.setRGB(s.r*k,s.g*k,s.b*k);mRay.uniforms.uS.value.set(sp.x*.5+.5,sp.y*.5+.5,0);mRay.uniforms.uAsp.value=c.aspect;pass(R,mRay,rtR)}}
 mFin.uniforms.uHasR.value=ray;mFin.uniforms.uTx.value.set(1/G.resW,1/G.resH);mFin.uniforms.uAsp.value=c.aspect;mFin.uniforms.uNight.value=sky.night;R.setRenderTarget(null);pass(R,mFin,null);
}
