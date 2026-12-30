// Sun, moon, atmosphere, volumetric clouds and the light they cast.
import {THREE,G,GLSL_COMMON,clamp,lerp,ss,v3} from './core.js';
import {fsMat,pass,FS_TRI} from './shaders.js';
const BR=[5.802e-3,13.558e-3,33.1e-3],BMs=3.996e-3,BMe=8.4e-3,BO=[.65e-3,1.881e-3,.085e-3],HR=8,HM=1.2,R0=6360,R1=6440;
const ATM=/*glsl*/`
const vec3 bR=vec3(5.802e-3,13.558e-3,33.1e-3),bO=vec3(.65e-3,1.881e-3,.085e-3);
float raySph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;return h<0.?-1.:-b+sqrt(h);}
vec3 dens(float h){return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.));}
vec3 ext(vec3 od){return exp(-(bR*od.x+vec3(8.4e-3)*uMie*od.y+bO*od.z));}
vec3 toSun(vec3 p,vec3 l){float rr=length(p);float mu=dot(p,l)/rr;float hz=-sqrt(max(0.,1.-pow(6360./rr,2.)));float vis=smoothstep(hz-.02,hz+.02,mu);float L=raySph(p,l,6440.);vec3 od=vec3(0.);float dt=L/6.;for(int i=0;i<6;i++){vec3 q=p+l*dt*(float(i)+.5);od+=dens(max(length(q)-6360.,0.))*dt;}return ext(od)*vis;}
vec3 atmos(vec3 v,vec3 l,float jit){vec3 o=vec3(0.,6360.06,0.);v.y=max(v.y,.0006);v=normalize(v);float L=raySph(o,v,6440.);L=min(L,420.);float mu=dot(v,l);float pR=.0597*(1.+mu*mu);float g=.8;float pM=.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 vec3 od=vec3(0.),sR=vec3(0.),sM=vec3(0.),sA=vec3(0.);float t0=0.;const int N=18;
 for(int i=0;i<N;i++){float a=(float(i)+1.)/float(N);float t1=L*a*a;float dt=t1-t0;vec3 p=o+v*(t0+dt*jit);t0=t1;vec3 d=dens(max(length(p)-6360.,0.))*dt;od+=d*.5;vec3 tr=ext(od);vec3 ts=toSun(p,l);od+=d*.5;sR+=d.x*tr*ts;sM+=d.y*tr*ts;sA+=(d.x*bR+d.y*4e-3*uMie)*tr*(.5+.5*smoothstep(-.12,.35,l.y))*smoothstep(-.18,.12,l.y);}
 return sR*bR*pR+sM*4e-3*uMie*pM+sA*vec3(.030,.036,.044);}
`;
const PANO_F=GLSL_COMMON+/*glsl*/`
varying vec2 vUv;uniform float uMie,uCover,uDense,uCT,uSeed,uNight;uniform vec3 uL,uLC,uAmbTop,uAmbBot;uniform highp sampler3D uBase,uDet;
${ATM}
float hf(float h,float c){float t=mix(.22,1.,c*c);return smoothstep(0.,.07,h)*(1.-smoothstep(t*.35,t,h));}
float map(vec3 p,float h,bool det){ vec3 q=p*vec3(.000105,.00023,.000105);q.xz+=uCT*vec2(.0042,.0026);
 vec2 w=p.xz*.0000165+uCT*.0011;float cov=texture2D(uNoise,w).g*.62+texture2D(uNoise,w*3.7+.31).r*.38;cov=clamp((cov+.42*smoothstep(.60,.97,uCover)-(1.-uCover))/max(uCover*.55,.12),0.,1.);
 float b=texture(uBase,q*1.35).r*.75+texture(uBase,q*3.1+.4).r*.32;float d=b*hf(h,cov)*(.60+.40*cov)-(1.-cov)*.50-.12-h*.16;if(d<=0.)return 0.;
 if(det){float e=texture(uDet,q*11.+vec3(0.,-uCT*.02,0.)).r;d-=(1.-e)*.17*(1.-d);e=texture(uDet,q*31.).r;d-=(1.-e)*.055;}
 return max(d,0.)*uDense;}
float hg(float m,float g){return .0796*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5);}
vec4 clouds(vec3 v,out float depth){ depth=0.;if(v.y<.012)return vec4(0.,0.,0.,1.);
 vec3 o=vec3(0.,6360000.,0.);const float A=1150.,B=3100.;float t0=raySph(o,v,6360000.+A),t1=raySph(o,v,6360000.+B);if(t0>52000.)return vec4(0.,0.,0.,1.);t1=min(t1,t0+16000.);
 float len=t1-t0;float big=max(len/float(STEPS),170.),fine=big*.30;float t=t0+big*ign(gl_FragCoord.xy+uSeed)*.6;float T=1.;vec3 S=vec3(0.);float mu=dot(v,uL);float ph=mix(hg(mu,.78),hg(mu,-.18),.42)+hg(mu,.96)*.06;float dw=0.;int miss=9;
 for(int i=0;i<STEPS*2;i++){if(t>t1)break;vec3 p=o+v*t;float h=(length(p)-6360000.-A)/(B-A);vec3 lp=vec3(p.x,p.y-6360000.,p.z);
  if(miss>5){ if(map(lp,h,false)>0.){miss=0;t=max(t0,t-big*.75);continue;} t+=big;continue; }
  float d=map(lp,h,true);float dt=fine;
  if(d>0.){ miss=0;float od=0.;float s=60.;vec3 q=lp;for(int j=0;j<5;j++){q+=uL*s;float hh=(q.y-A)/(B-A);if(hh>1.)break;od+=map(q,hh,j<2)*s;s*=1.75;}
   float se=d*.012;float bl=exp(-od*.011)*.80+exp(-od*.0020)*.34;float pw=1.-exp(-d*3.2-.12);vec3 li=uLC*bl*ph*(.40+.60*pw)*6.2832*1.25+mix(uAmbBot,uAmbTop,h)*(.46+.54*h);
   float ex=exp(-se*dt);S+=T*li*(1.-ex);depth+=T*(1.-ex)*t;dw+=T*(1.-ex);T*=ex;if(T<.012){T=0.;break;}}else miss++;
  t+=dt; }
 depth=dw>0.?depth/dw:40000.;return vec4(S,T);}
void main(){vec2 u=(vUv-.004)/.992;vec3 v=octDir(clamp(u,0.,1.));vec3 a=atmos(v,uL,.5)*uLC_SKY;a+=vec3(.00055,.0009,.0019)*uNight*(1.-.5*v.y);a*=mix(1.,.5,uDark);
 float dc;vec4 c=clouds(v,dc);
 // high thin cirrus
 vec2 cp=v.xz/(v.y+.16)*.16+uCT*.0006;float ci=texture2D(uNoise,cp*vec2(1.,.38)+texture2D(uNoise,cp*.35).gg*.05).r;ci=smoothstep(.52,1.05,ci*.6+texture2D(uNoise,cp*vec2(.35,.22)+.2).g*.5)*.10*smoothstep(.03,.3,v.y)*uCirrus;a=mix(a,uLC*(.10+.25*hg(dot(v,uL),.7)*6.)+uAmbTop*.8,ci);
 float hz=1.-exp(-dc*.000034);vec3 col=mix(c.rgb/max(1.-c.a,1e-3),a,clamp(hz,0.,1.));col=mix(a,col,1.-c.a);
 gl_FragColor=vec4(max(col,vec3(0.)),c.a);}
`.replace('uLC_SKY','uSkyK').replace('uniform float uMie,','uniform vec3 uSkyK;uniform float uDark,uCirrus,uMie,');
const DOME_F=GLSL_COMMON+/*glsl*/`
varying vec2 vUv;uniform mat4 uInv;uniform vec3 uSunD,uMoonD,uDisk,uMoonC;uniform float uStars,uPhase;uniform float uLodB;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){vec4 h=uInv*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(h.xyz/h.w-uCam);vec3 dc=vec3(d.x,max(d.y,.0),d.z);vec2 u=octUV(normalize(dc))*.992+.004;
 vec4 a=mix(texture2D(uPanoA,u),texture2D(uPanoB,u),uPanoMix);vec3 c=a.rgb;float T=a.a*smoothstep(-.01,.02,d.y);
 float s=dot(d,uSunD);float disk=smoothstep(.999955,.999975,s);c+=uDisk*(disk*1.+pow(max(s,0.),1800.)*.012+pow(max(s,0.),220.)*.0011)*T;
 if(uStars>.001){ float ca=uTime*.0;vec3 q=vec3(d.x,d.y*.78-d.z*.62,d.y*.62+d.z*.78)*210.;vec3 id=floor(q);vec3 f=fract(q)-.5;float r=h31(id);vec3 o=vec3(h31(id+7.),h31(id+13.),h31(id+29.))-.5;float st=smoothstep(.09+.10*fract(r*91.),.0,length(f-o*.7))*step(.985,r);float tw=.7+.3*sin(uTime*(2.+r*5.)+r*99.);
  float mw=pow(clamp(1.-abs(dot(d,normalize(vec3(.5,.42,-.75))))*2.6,0.,1.),2.);float mn=texture2D(uNoise,d.xz*.8+d.y*.3).r*texture2D(uNoise,d.xz*2.9).g;c+=(vec3(.8,.88,1.)*st*tw*(.35+2.2*pow(fract(r*517.),6.))*.085+vec3(.55,.62,.85)*mw*mn*.0065)*uStars*T; }
 float m=dot(d,uMoonD);if(m>.9994){vec3 r=normalize(cross(vec3(0.,1.,0.),uMoonD)),up=cross(uMoonD,r);vec2 p=vec2(dot(d,r),dot(d,up))/.0285;float rr=dot(p,p);if(rr<1.){float z=sqrt(1.-rr);vec3 n=vec3(p,z);vec3 l=vec3(sin(uPhase),0.,cos(uPhase));float cr=texture2D(uNoise,p*.21+.3).g*.55+texture2D(uNoise,p*.6).r*.35+.35;c=mix(c,uMoonC*max(dot(n,l),.0)*cr*vec3(1.,.97,.9)+c,T*smoothstep(1.,.93,rr));}}
 c+=uMoonC*.0010*pow(max(m,0.),900.)*T*uStars;
 c+=vec3(.75,.8,1.)*uFlash*(1.-a.a)*.9*(.4+.6*texture2D(uNoise,d.xz*.6).g);
 gl_FragColor=vec4(c,1.);}
`;
// ------- CPU twin of the atmosphere, used for light colours
const _d=(h)=>[Math.exp(-h/HR),Math.exp(-h/HM),Math.max(0,1-Math.abs(h-25)/15)];
let mieK=1;
export function trans(mu,h0=0){const y=R0+.06+h0;const hz=-Math.sqrt(Math.max(0,1-(R0/y)**2));const vis=ss(hz-.03,hz+.03,mu);const L=-y*mu+Math.sqrt(Math.max(0,y*y*mu*mu-y*y+R1*R1));let a=0,b=0,c=0;const n=14;let t0=0;for(let i=1;i<=n;i++){const t1=L*(i/n)**2,t=(t0+t1)/2,dt=t1-t0;t0=t1;const r=Math.sqrt(y*y+t*t+2*y*t*mu)-R0;const q=_d(Math.max(r,0));a+=q[0]*dt;b+=q[1]*dt;c+=q[2]*dt}return[0,1,2].map(k=>Math.exp(-(BR[k]*a+BMe*mieK*b+BO[k]*c))*vis)}
function atmosJS(v,l){let y=Math.max(v[1],.01);const L=Math.min(-(R0+.06)*y+Math.sqrt(((R0+.06)*y)**2-(R0+.06)**2+R1*R1),420);const mu=v[0]*l[0]+v[1]*l[1]+v[2]*l[2];const pR=.0597*(1+mu*mu),g=.76,pM=.1194*((1-g*g)*(1+mu*mu))/((2+g*g)*(1+g*g-2*g*mu)**1.5);const od=[0,0,0],o=[0,0,0];let t0=0;const n=9;
 const lo=.5+.5*ss(-.12,.35,l[1]),tw=ss(-.18,.12,l[1]);
 for(let i=1;i<=n;i++){const t1=L*(i/n)**2,dt=t1-t0,t=(t0+t1)/2;t0=t1;const px=v[0]*t,py=R0+.06+y*t,pz=v[2]*t,r=Math.hypot(px,py,pz),q=_d(r-R0).map(x=>x*dt);const ts=trans((px*l[0]+py*l[1]+pz*l[2])/r,Math.min(r-R0,79));for(let k=0;k<3;k++){const tr=Math.exp(-(BR[k]*(od[0]+q[0]/2)+BMe*mieK*(od[1]+q[1]/2)+BO[k]*(od[2]+q[2]/2)));o[k]+=tr*ts[k]*(q[0]*BR[k]*pR+q[1]*BMs*mieK*pM)+tr*(q[0]*BR[k]+q[1]*BMs*mieK)*lo*tw*[.030,.036,.044][k]}for(let k=0;k<3;k++)od[k]+=q[k]}
 return o}
const DIRS=[];for(let i=0;i<13;i++){const y=(i+.5)/13,r=Math.sqrt(1-y*y),a=i*2.39996;DIRS.push([Math.cos(a)*r,y,Math.sin(a)*r])}
export const sky={sunDir:v3(),moonDir:v3(),lightDir:v3(),sunE:0,night:0,exposure:1,ct:0};
export function sunAt(hour,out){const a=(hour-6)/12*Math.PI,t=.5;out.set(Math.cos(a),Math.sin(a)*Math.cos(t),Math.sin(a)*Math.sin(t)*1.0+.06).normalize();return out}
const TILES=8;
let rtA,rtB,rtC,rtRaw,blurM,panoM,domeM,tile=0,near,far,mixT=0,tickSH=0;
const I_SUN=16,I_MOON=.055;
export function initSky(r,vol){
 const n=G.q.pano,o={type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false,depthBuffer:false};
 [rtA,rtB,rtC,rtRaw]=[0,1,2,3].map(i=>new THREE.WebGLRenderTarget(n,n,i<3?o:{...o,minFilter:THREE.LinearFilter}));
 blurM=fsMat('varying vec2 vUv;uniform sampler2D uC;uniform float uP;void main(){vec4 s=texture2D(uC,vUv)*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708;s+=texture2D(uC,vUv+vec2(cos(a),sin(a))*uP)*2.;s+=texture2D(uC,vUv+vec2(cos(a+.785),sin(a+.785))*uP*1.414);}gl_FragColor=s/16.;}',{uC:{value:rtRaw.texture},uP:{value:1/n}});
 const mk=(d,s)=>{const t=new THREE.Data3DTexture(d,s,s,s);t.format=THREE.RedFormat;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t};
 panoM=fsMat(PANO_F,{...G.u,uBase:{value:mk(vol.base,96)},uDet:{value:mk(vol.detail,32)},uMie:{value:1},uCover:{value:.4},uDense:{value:1},uCT:{value:0},uSeed:{value:0},uNight:{value:0},uDark:{value:0},uCirrus:{value:1},uL:{value:v3()},uLC:{value:new THREE.Color()},uSkyK:{value:new THREE.Vector3()},uAmbTop:{value:new THREE.Color()},uAmbBot:{value:new THREE.Color()}},{defines:{STEPS:G.q.name==='low'?24:G.q.name==='med'?34:44}});
 domeM=fsMat(DOME_F,{...G.u,uInv:{value:new THREE.Matrix4()},uSunD:{value:sky.sunDir},uMoonD:{value:sky.moonDir},uDisk:{value:new THREE.Color()},uMoonC:{value:new THREE.Color()},uStars:{value:0},uPhase:{value:.6},uLodB:{value:0}},{z:'1.',depthTest:true,extra:{depthFunc:THREE.LessEqualDepth}});
 const dome=new THREE.Mesh(FS_TRI,domeM);dome.frustumCulled=false;dome.renderOrder=900;dome.onBeforeRender=(_,__,c)=>{domeM.uniforms.uInv.value.multiplyMatrices(c.matrixWorld,c.projectionMatrixInverse)};G.scene.add(dome);G.mirHide.push(dome);
 near=new THREE.DirectionalLight(0xffffff,1);far=new THREE.DirectionalLight(0xffffff,0);
 for(const [l,s,d,b] of [[near,G.q.shadow,44,.02],[far,G.q.far,205,.12]]){l.castShadow=true;l.shadow.mapSize.set(s,s);const c=l.shadow.camera;c.left=c.bottom=-d;c.right=c.top=d;c.near=1;c.far=900;l.shadow.normalBias=b;l.shadow.bias=0;l.shadow.intensity=1;l.userData.d=d;G.scene.add(l,l.target)}
 near.shadow.camera.far=700;far.shadow.autoUpdate=false;sky.near=near;sky.far=far;
 const hook=(l,which)=>{const f=l.shadow.updateMatrices.bind(l.shadow);l.shadow.updateMatrices=(...a)=>{const isFar=which==='far';for(const o of G.farCasters)o.visible=isFar;for(const o of G.hideFar)o.userData.v0===undefined&&(o.userData.v0=o.visible),o.visible=isFar?false:o.userData.v0;f(...a)}};hook(near,'near');hook(far,'far');
 updateSky(0,true);
}
export const skyAfterRender=()=>{for(const o of G.farCasters)o.visible=false;for(const o of G.hideFar)if(o.userData.v0!==undefined){o.visible=o.userData.v0;delete o.userData.v0}};
const tmp=v3(),lastFar=v3(9,9,9);let farT=0;
export function updateSky(dt,force){
 const W=G.weather;mieK=1.15+W.fog*6+W.cloud*.6;sunAt(G.hour,sky.sunDir);const phase=((G.day-1)*.55+.7)%(Math.PI*2);
 const mh=(G.hour+12.8)%24;sunAt(mh,sky.moonDir);sky.moonDir.z=-sky.moonDir.z*.6+.35;sky.moonDir.normalize();
 const sy=sky.sunDir.y,my=sky.moonDir.y;sky.sunE=sy;sky.night=1-ss(-.16,.06,sy);
 const useMoon=sy<-.105;const L=useMoon?sky.moonDir:sky.sunDir;const inten=useMoon?I_MOON*ss(-.02,.18,my):I_SUN*ss(-.105,-.0,sy+.0);
 const T=trans(L.y,.02),TC=trans(L.y,2.2);const cl=clamp((W.cloud-.45)/.5),dim=1-.86*ss(0,1,cl)-.1*W.rain;const C=T.map(x=>x*inten*dim);
 // light direction never grazes so shadows stay usable at sunset
 sky.lightDir.copy(L);if(sky.lightDir.y<.09){sky.lightDir.y=.09;sky.lightDir.normalize()}
 G.u.uSunDir.value.copy(sky.lightDir);G.u.uSunCol.value.setRGB(...C);
 near.color.setRGB(...C);near.intensity=1;
 const du=domeM.uniforms;du.uDisk.value.setRGB(...trans(sky.sunDir.y,.02).map(x=>x*900*(1-cl)));du.uMoonC.value.setScalar(1.15*ss(-.05,.1,my)*(.12+.88*sky.night));du.uStars.value=sky.night*(1-cl);du.uPhase.value=lerp(-1.1,1.1,(phase/6.283));
 // sky irradiance as first-order spherical harmonics
 tickSH-=dt;if(force||tickSH<=0){tickSH=.4;const l=[L.x,L.y,L.z],k=(useMoon?I_MOON*2.2:I_SUN*ss(-.2,-.02,sy));const s=[0,1,2,3].map(()=>[0,0,0]);const lum=[0,0,0];const amb=[.00055,.0009,.0019].map(x=>x*sky.night*(1+2.6*W.storm));
  for(const d of DIRS){const c=atmosJS(d,l).map((x,i)=>x*k*1.0+amb[i]);const g=(c[0]+c[1]+c[2])/3;const cc=W.cloud*.75;for(let i=0;i<3;i++){let x=lerp(c[i],g*(1.15-.55*cl)+C[i]*.075,cc);x*=1-.45*W.storm;lum[i]+=x/13;s[0][i]+=x;s[1][i]+=x*d[0];s[2][i]+=x*d[1];s[3][i]+=x*d[2]}}
  const w=2*Math.PI/13;const sunUp=Math.max(0,L.y);const GC=[.34,.30,.20];const SHu=G.u.uSH.value;const f=(a,b)=>a*b;const o=[[],[],[],[]];
  for(let i=0;i<3;i++){const irrU=(s[0][i]*.5+s[2][i]*.5)*w;const gb=(C[i]*sunUp+irrU)*GC[i]; // light bounced from ground
   o[0][i]=s[0][i]*w*.25*2+gb*.5;o[1][i]=s[1][i]*w*.5*1.33;o[2][i]=s[2][i]*w*.5*1.33-gb*.5;o[3][i]=s[3][i]*w*.5*1.33}
  for(let q=0;q<4;q++)SHu[q].set(...o[q]);sky.lum=lum;
  const irr=(o[0][1]+o[2][1]);const key=irr/Math.PI*.5+C[1]*Math.max(L.y,.12)/Math.PI*.55;sky.key=key;
  const pu=panoM.uniforms;pu.uL.value.copy(L);const cloudI=(useMoon?I_MOON*1.5*ss(-.02,.15,my):I_SUN*ss(-.13,-.01,sy));pu.uLC.value.setRGB(...TC.map(x=>x*cloudI*lerp(1,.32,cl)));pu.uSkyK.value.setScalar(k);pu.uAmbTop.value.setRGB(...lum.map(x=>x*1.15));pu.uAmbBot.value.setRGB(...lum.map((x,i)=>x*lerp(.62,.4,cl)+C[i]*.02));pu.uNight.value=sky.night*(1-.4*cl);pu.uMie.value=mieK;pu.uCover.value=W.cloud;pu.uDense.value=.8+W.cloud*.9;pu.uDark.value=W.storm*.8;pu.uCirrus.value=1-cl}
 G.u.uGround.value.setRGB(.34,.30,.20);
 // auto exposure from known light levels, eyes adapt slowly
 const target=clamp((1.02-.20*Math.max(0,1-Math.abs(sky.sunE-.07)/.22))/(sky.key*(.30+.70*(sky.shade??1))+.0035),.10,sky.night>.5?17:9);sky.exposure=force?target:lerp(sky.exposure,target,1-Math.exp(-dt*(target>sky.exposure?.8:1.8)));
 // shadow cameras: snap to texels so edges do not crawl
 const c=G.cam.position;for(const l of [near,far]){const d=l.userData.d,s=l.shadow.mapSize.x,tx=2*d/s;const isF=l===far;tmp.copy(isF?v3(0,10,-5):c);if(!isF){G.cam.getWorldDirection(v3());const fw=G.cam.getWorldDirection(v3());fw.y=0;fw.normalize();tmp.addScaledVector(fw,d*.55)}
  const z=sky.lightDir,x=v3(0,0,1).cross(z).normalize(),y=v3().crossVectors(z,x);let a=tmp.dot(x),b=tmp.dot(y);const e=tmp.dot(z);a=Math.round(a/tx)*tx;b=Math.round(b/tx)*tx;tmp.set(0,0,0).addScaledVector(x,a).addScaledVector(y,b).addScaledVector(z,e);
  if(isF){farT-=dt;if(!force&&farT>0&&lastFar.distanceTo(sky.lightDir)<.02)continue;if(!force&&lastFar.distanceTo(sky.lightDir)<.004&&!G.farDirty)continue;farT=2.5;lastFar.copy(sky.lightDir);l.shadow.needsUpdate=true;G.farDirty=false}
  l.target.position.copy(tmp);l.position.copy(tmp).addScaledVector(z,isF?450:300);l.up.set(0,0,1);l.shadow.camera.up.set(0,0,1);l.updateMatrixWorld();l.target.updateMatrixWorld()}
}
const setMip=(r,rt)=>{const g=r.getContext(),p=r.properties.get(rt.texture);r.state.bindTexture(g.TEXTURE_2D,p.__webglTexture);g.generateMipmap(g.TEXTURE_2D);r.state.unbindTexture()};
export function renderPano(r,n=1,full=false){ // draws a few tiles per frame, then cross-fades to the finished picture
 const S=G.q.pano,t=S/TILES;
 const draw=(rt)=>{rt.scissorTest=true;const x=tile%TILES,y=(tile/TILES)|0;rt.scissor.set(x*t,y*t,t,t);panoM.uniforms.uSeed.value=0;pass(r,panoM,rt)};
 if(full){panoM.uniforms.uCT.value=sky.ct;for(tile=0;tile<TILES*TILES;tile++)draw(rtRaw);tile=0;pass(r,blurM,rtA);setMip(r,rtA);G.u.uPanoA.value=rtA.texture;G.u.uPanoB.value=rtA.texture;G.u.uPanoMix.value=0;sky.fresh=true;return}
 if(tile===0)panoM.uniforms.uCT.value=sky.ct;
 for(let i=0;i<n&&tile<TILES*TILES;i++,tile++)draw(rtRaw);
 G.u.uPanoMix.value=sky.fresh?0:tile/(TILES*TILES);
 if(tile>=TILES*TILES){pass(r,blurM,rtC);setMip(r,rtC);tile=0;const a=rtA;if(sky.fresh){sky.fresh=false;const b=rtB;rtB=rtC;rtC=b}else{rtA=rtB;rtB=rtC;rtC=a}G.u.uPanoA.value=rtA.texture;G.u.uPanoB.value=rtB.texture;G.u.uPanoMix.value=0}
}
