// Ocean with shoaling waves, refraction, foam and swash; plus river, pond and waterfall.
import {THREE,G,GLSL_COMMON,SIZE,clamp,v3,rng} from './core.js';
import {A} from './assets.js';
import {POI,W as WD,height,shoreDist} from './terrain.js';
export const WU={uSceneC:{value:null},uSceneD:{value:null},uRes:{value:new THREE.Vector2()},uNF:{value:new THREE.Vector2()},uW1:{value:null},uW2:{value:null},uFoam:{value:null},uIP:{value:new THREE.Matrix4()},uVP:{value:new THREE.Matrix4()},uMir:{value:null},uMirVP:{value:new THREE.Matrix4()},uMirK:{value:new THREE.Vector2(0,0)}};
// Shared by vertex and fragment stages, mirrored in JS below for buoyancy and swimming.
const WAVES=/*glsl*/`
const vec4 WV[5]=vec4[5](vec4(.35,.94,.052,.62),vec4(-.25,.97,.083,.80),vec4(.75,.66,.137,1.05),vec4(-.72,.69,.23,1.42),vec4(.15,.99,.41,2.0));
const float WA[5]=float[5](.20,.13,.075,.038,.018);
vec3 swell(vec2 p,float att,out vec2 g){vec3 o=vec3(0.);g=vec2(0.);for(int i=0;i<5;i++){vec4 w=WV[i];float a=WA[i]*uSwell*att;float f=dot(w.xy,p)*w.z*-1.+uTime*w.w;float s=sin(f),c=cos(f);o.y+=a*s;o.xz-=w.xy*a*c*1.1*-1.;g+=-w.xy*w.z*a*c;}return o;}
// D: metres offshore. Returns height; c = crest sharpness for foam
float shoreW(vec2 p,float D,out float c,out float ph){float n=texture2D(uNoise,p*.0047).g,n2=texture2D(uNoise,p*.017+uTime*.0011).g;float k=pow(max(D,0.)+.5,.86);ph=k*.62+uTime*.55+n*11.;float f=fract(ph/6.2832);float w=pow(max(1.-abs(f*2.-1.),0.),2.6);
 float env=smoothstep(34.,12.,D)*smoothstep(-1.,4.,D)*(.45+1.0*n2);c=w*env;float skew=smoothstep(.0,.42,f)*smoothstep(1.,.5,f);c=mix(c,skew*env,.55);return c*.52*uSwell;}
float swash(vec2 p){float n=texture2D(uNoise,p*.0047).g;return .10*sin(uTime*.55+n*11.-1.2)+.05*sin(uTime*.31+n*23.);}
`;
const VERT=GLSL_COMMON+WAVES+/*glsl*/`
varying vec3 vW;varying float vVZ,vD,vDep;uniform vec3 uCtr;
void main(){vec2 d=position.xz;float r=position.y;vec2 p=uCtr.xz+d*r;vec2 m=muv(p);float inb=step(abs(m.x-.5),.5)*step(abs(m.y-.5),.5);vec2 ht=texture2D(uHeightT,clamp(m,0.,1.)).rg;float D=mix(60.,-ht.g,inb),dep=mix(18.,-ht.r,inb);
 float att=smoothstep(.2,5.,dep)*mix(1.,.55,smoothstep(40.,10.,D));vec2 g;vec3 o=swell(p,att,g);o*=1.-smoothstep(500.,1600.,r)*.6;float c,ph;o.y+=shoreW(p,D,c,ph)*inb+swash(p)*smoothstep(12.,0.,D)*inb;
 vec3 w=vec3(p.x+o.x,o.y,p.y+o.z);w.y-=r*r*3.2e-7;vW=w;vD=D;vDep=dep;vec4 mv=viewMatrix*vec4(w,1.);vVZ=-mv.z;gl_Position=projectionMatrix*mv;}
`;
const SURF=/*glsl*/`
uniform sampler2D uSceneC,uSceneD,uW1,uW2,uFoam;uniform vec2 uRes,uNF;uniform mat4 uIP,uVP,uMirVP;uniform sampler2D uMir;uniform vec2 uMirK;
float linD(float z){float n=uNF.x,f=uNF.y;return 2.*n*f/(f+n-(z*2.-1.)*(f-n));}
float sD(vec2 uv){return linD(texture2D(uSceneD,uv).r);}
vec3 surf(vec3 W,vec3 N,float rough,float vz,vec3 sig,vec3 scat,float foam,vec3 foamC,float flowGlint){
 vec2 uv=gl_FragCoord.xy/uRes;float sd=sD(uv);if(sd<vz-.015)discard;
 vec3 V=normalize(uCam-W);float dist=length(uCam-W);vec3 vN=(viewMatrix*vec4(N,0.)).xyz-(viewMatrix*vec4(0.,1.,0.,0.)).xyz;float th=sd-vz;
 vec2 off=vN.xy*clamp(th*.35,0.,1.)*(.22/(1.+vz*.05));vec2 ru=clamp(uv+off,vec2(.001),vec2(.999));float sd2=sD(ru);if(sd2<vz){ru=uv;sd2=sd;}
 float k=dist/max(vz,.01);float L=max(sd2-vz,0.)*k;vec3 refr=texture2D(uSceneC,ru).rgb;float edge=smoothstep(0.,.12,max(sd-vz,0.)*k);
 float NV=max(dot(N,V),.001);vec3 lit=uSunCol*max(uSunDir.y,0.)*.24+shIrr(vec3(0.,1.,0.))*.32*uAmbK;
 vec3 tr=exp(-sig*L);float dn=1.-exp(-L*.09);vec3 col=refr*tr+scat*lit*(1.-exp(-sig*L*1.35));
 // light through thin crests
 float sss=pow(max(dot(V,-uSunDir)*.5+.5,0.),4.)*max(W.y+.12,0.)*1.6;col+=vec3(.02,.20,.17)*uSunCol*sss*.10*dn;
 vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=pano(R,clamp(rough*9.+log2(1.+dist*.02),0.,5.5));
 #ifdef PLANAR
 bool mir=uMirK.x>.5&&abs(W.y-uMirK.y)<1.1;
 if(mir){ vec4 c=uMirVP*vec4(W.x,uMirK.y,W.z,1.);vec2 q=c.xy/c.w*.5+.5;vec2 vv=normalize(uCam.xz-W.xz+1e-4);q+=vec2(dot(N.xz,vec2(vv.y,-vv.x)),dot(N.xz,vv)*1.6)*vec2(.55,.8)/(1.+dist*.035)*.55;q=clamp(q,vec2(.002),vec2(.998));
  float b=clamp(rough*2.5+.0*dist,0.,1.)*.006;vec4 m=texture2D(uMir,q)*.4+(texture2D(uMir,q+vec2(b,b))+texture2D(uMir,q-vec2(b,b*1.7))+texture2D(uMir,q+vec2(-b,b*1.3)))*.2;sky=mix(sky,m.rgb/max(m.a,.02),clamp(m.a,0.,1.)*(1.-smoothstep(.12,.4,rough)*.6)); }
 #endif
 #ifdef SSR
 #ifdef PLANAR
 if(!mir)
 #endif
 { vec3 o=W,r=R;float st=.35+vz*.03;vec4 hit=vec4(0.);for(int i=0;i<SSR;i++){o+=r*st;st*=1.32;vec4 c=uVP*vec4(o,1.);vec2 q=c.xy/c.w*.5+.5;if(q.x<0.||q.x>1.||q.y>1.||q.y<0.||c.w<0.)break;float z=sD(q);float dz=c.w-z;if(dz>0.&&dz<st*1.6+.3){vec2 e=smoothstep(vec2(0.),vec2(.12),q)*smoothstep(vec2(0.),vec2(.12),1.-q);hit=vec4(texture2D(uSceneC,q).rgb,e.x*e.y);break;}}sky=mix(sky,hit.rgb,hit.a*(1.-smoothstep(.05,.3,rough)));}
 #endif
 float NF=NV+.115*smoothstep(45.,420.,dist);float F=.02+.98*pow(max(1.-NF,0.),5.)*(1.-rough*.9);col=mix(col,sky,F*edge);
 vec3 H=normalize(V+uSunDir);float a=max(rough*rough,.0009)*(1.+dist*.004);float nh=max(dot(N,H),0.);float dq=nh*nh*(a*a-1.)+1.;float Ds=a*a/(3.1416*dq*dq);float Fs=.02+.98*pow(1.-max(dot(V,H),0.),5.);
 col+=uSunCol*min(Ds*Fs*.25/max(NV*.5+.1,.1),90.)*edge*step(0.,uSunDir.y);
 col=mix(col,foamC*(uSunCol*(max(dot(N,uSunDir),0.)*.7+.3*max(uSunDir.y,0.))/3.1416+shIrr(N)*uAmbK/3.1416)*.86,foam);
 return haze(col,W);}
`;
const FRAG=GLSL_COMMON+WAVES+SURF+/*glsl*/`
varying vec3 vW;varying float vVZ,vD,vDep;
void main(){vec2 p=vW.xz;float dist=length(uCam-vW);vec2 m=muv(p);float inb=step(abs(m.x-.5),.5)*step(abs(m.y-.5),.5);vec2 ht=texture2D(uHeightT,clamp(m,0.,1.)).rg;float D=mix(60.,-ht.g,inb),dep=mix(18.,-ht.r,inb);
 float att=smoothstep(.2,5.,dep)*mix(1.,.55,smoothstep(40.,10.,D));vec2 g;swell(p,att,g);
 float c0,c1,c2,ph,q;float h0=shoreW(p,D,c0,ph);if(D<36.&&inb>.5){float e=.5;float hx=shoreW(p+vec2(e,0.),-texture2D(uHeightT,muv(p+vec2(e,0.))).g,c1,q),hz=shoreW(p+vec2(0.,e),-texture2D(uHeightT,muv(p+vec2(0.,e))).g,c2,q);g+=vec2(hx-h0,hz-h0)/e;}
 float calm=mix(.34,1.,smoothstep(0.,4.,dep))*(.75+.25*uSwell);float fk=smoothstep(45.,420.,dist),far=1.-fk*.86;g*=1.-fk*.88;
 vec2 wd=vec2(.3,.95)*uTime;vec3 a=texture2D(uW1,p*.052-wd*.016).rgb,b=texture2D(uW2,p*.121-wd.yx*vec2(.021,.034)).rgb,c=texture2D(uW1,p.yx*.37+wd*.052).rgb,e=texture2D(uW2,p*.0135-wd*.006).rgb;
 float nearD=1.-smoothstep(12.,70.,dist);vec2 t=(a.xy*2.-1.)*.55+(b.xy*2.-1.)*.42+(c.xy*2.-1.)*.30*nearD+(e.xy*2.-1.)*.42;t*=.30*calm*far;
 float rs=0.;
 #ifdef RAIN
 if(uRain>.02){vec2 rp=p*2.6;vec2 id=floor(rp);vec2 f=fract(rp)-.5;float r=fract(sin(dot(id,vec2(12.98,78.2)))*43758.5);float tt=fract(uTime*1.3+r);vec2 o=(vec2(fract(r*17.),fract(r*37.))-.5)*.5;float l=length(f-o);float w=sin((l-tt*.5)*48.)*exp(-abs(l-tt*.5)*26.)*(1.-tt);t+=normalize(f-o+1e-4)*w*.55*uRain*nearD;rs=.05*uRain;}
 #endif
 vec3 N=normalize(vec3(-g.x-t.x,1.,-g.y-t.y));if(dot(N,normalize(uCam-vW))<.02)N=normalize(N+normalize(uCam-vW)*.12);
 // foam: breaking fronts, trailing lace, swash edge, whitecaps
 float foam=0.;
 { vec2 fu=p*.115;vec3 f1=texture2D(uFoam,fu+vec2(uTime*.012,uTime*.008)).rgb,f2=texture2D(uFoam,fu*2.7-vec2(uTime*.017,-uTime*.011)).rgb;float lace=f1.r*.75+f2.r*.5;float fr=fract(ph/6.2832);
   float front=.80*smoothstep(.38,.92,c0)*smoothstep(22.,9.,D)*smoothstep(.4,2.5,D);float trail=smoothstep(.5,1.,fr)*smoothstep(20.,4.,D)*smoothstep(-2.,2.,D)*.8;trail+=smoothstep(7.,.5,D)*.34*smoothstep(-3.,0.,D);
   foam=smoothstep(1.-front*1.05,1.35-front*.9,lace+front*.35)*step(.01,front)+smoothstep(1.02-trail*.72,1.3-trail*.3,lace+.12)*.85;
   float wc=smoothstep(.62,.95,e.z*.6+a.z*.5+uSwell*.10-.12)*smoothstep(1.1,2.6,uSwell);foam+=wc*smoothstep(.35,.9,lace)*.9*smoothstep(3.,9.,dep);
   float reef=smoothstep(2.1,.9,dep)*smoothstep(34.,44.,D)*inb*(.35+.65*texture2D(uNoise,p*.02+uTime*.004).g);foam+=smoothstep(.75,1.15,lace+reef*.7)*reef*.9;
   foam*=1.-smoothstep(300.,900.,dist)*.6;foam*=mix(.62,1.,smoothstep(.25,.95,f1.r*.6+f2.r*.6));foam=clamp(foam,0.,.94)*inb+wc*(1.-inb)*smoothstep(.4,.9,lace)*.8; }
 float rough=.055+rs+smoothstep(20.,700.,dist)*.17;
 vec3 sig=mix(vec3(.36,.062,.040),vec3(.42,.095,.052),smoothstep(3.,12.,dep));vec3 scat=mix(vec3(.05,.46,.46),vec3(.008,.115,.20),smoothstep(1.5,13.,dep));
 if(!gl_FrontFacing){ // looking up from below
  vec3 V=normalize(vW-uCam);vec3 n=-N;float cs=max(dot(V,-n),0.);float k=1.-1.77*(1.-cs*cs);vec3 col=vec3(.01,.12,.15)*(uSunCol*.10+shIrr(vec3(0.,1.,0.))*.3);if(k>0.){vec3 r=normalize(1.33*V+(1.33*cs-sqrt(k))*n);r.y=abs(r.y);float w=smoothstep(0.,.22,k);col=mix(col,pano(r,1.)+uSunCol*pow(max(dot(r,uSunDir),0.),240.)*3.,w);}
  vec2 uv=gl_FragCoord.xy/uRes;if(sD(uv)<vVZ-.02)discard;gl_FragColor=vec4(mix(col,vec3(.75)*(uSunCol*.12+shIrr(vec3(0.,1.,0.))*.2),foam*.5),1.);return;}
 gl_FragColor=vec4(surf(vW,N,rough,vVZ,sig,scat,foam,vec3(.95,.98,1.),0.),1.);}
`;
const RIV_F=GLSL_COMMON+SURF+/*glsl*/`
varying vec3 vW;varying float vVZ;varying vec2 vU;varying float vSp;
void main(){float sp=vSp;vec2 q=vU;float t=uTime*(.25+sp*1.1);vec3 a=texture2D(uW1,vec2(q.x*.35,q.y*.16-t*.16)).rgb,b=texture2D(uW2,vec2(q.x*.8+.3,q.y*.34-t*.30)).rgb,c=texture2D(uW1,vW.xz*.6+uTime*.03).rgb;vec2 n=((a.xy+b.xy-1.)*.42+(c.xy*2.-1.)*.18)*(.25+sp*.8);
 #ifdef POND
 n=((texture2D(uW1,vW.xz*.16+uTime*.012).xy+texture2D(uW2,vW.xz*.31-uTime*.017).xy-1.)*.10);{vec2 r=vW.xz-vec2(9.2,-26.4);float l=length(r);n+=normalize(r)*sin(l*5.-uTime*7.)*.22*exp(-l*.42);}
 if(uRain>.02){vec2 rp=vW.xz*2.6;vec2 id=floor(rp);vec2 f=fract(rp)-.5;float r=fract(sin(dot(id,vec2(12.98,78.2)))*43758.5);float tt=fract(uTime*1.3+r);float l=length(f);n+=normalize(f+1e-4)*sin((l-tt*.5)*48.)*exp(-abs(l-tt*.5)*26.)*(1.-tt)*.5*uRain;}
 #endif
 vec3 N=normalize(vec3(-n.x,1.,-n.y));float lace=texture2D(uFoam,vec2(q.x*.3,q.y*.12-t*.22)).r*.7+texture2D(uFoam,vec2(q.x*.7,q.y*.3-t*.4)).r*.6;float fo=smoothstep(1.05-sp*.55,1.4-sp*.4,lace+sp*.25);
 #ifdef POND
 {float l=length((vW.xz-vec2(8.6,-26.6))*vec2(1.,.72));float k=smoothstep(4.6,.6,l);vec2 u=vW.xz*.35;fo=smoothstep(1.-k*.9,1.35-k*.6,texture2D(uFoam,u+uTime*.05).r*.8+texture2D(uFoam,u*2.1-uTime*.06).r*.6+k*.35)*k;}
 #endif
 gl_FragColor=vec4(surf(vW,N,.05,vVZ,vec3(.62,.30,.28),vec3(.05,.11,.075),clamp(fo,0.,.9),vec3(.9,.95,.96),0.),1.);}
`;
const RIV_V=/*glsl*/`attribute float aS;varying vec3 vW;varying float vVZ;varying vec2 vU;varying float vSp;void main(){vW=position;vU=uv;vSp=aS;vec4 m=viewMatrix*vec4(position,1.);vVZ=-m.z;gl_Position=projectionMatrix*m;}`;
const FALL_F=GLSL_COMMON+/*glsl*/`
uniform sampler2D uSceneD,uFoam;uniform vec2 uRes,uNF;varying vec3 vW;varying float vVZ;varying vec2 vU;uniform float uLay;
float linD(float z){float n=uNF.x,f=uNF.y;return 2.*n*f/(f+n-(z*2.-1.)*(f-n));}
void main(){float sd=linD(texture2D(uSceneD,gl_FragCoord.xy/uRes).r);float s=clamp((sd-vVZ)*4.,0.,1.);if(s<=0.)discard;float v=vU.y;float t=uTime*(1.05+uLay*.22);float sq=sqrt(v+.03);
 vec2 q=vec2(vU.x*(1.4+uLay*.5)+uLay*.37+.06*sin(v*9.+uTime*2.+uLay*3.),sq*1.15-t*.62);float a=texture2D(uFoam,q*vec2(.55,.35)).b,b=texture2D(uFoam,q*vec2(1.5,.6)+.4).b,c=texture2D(uFoam,q*vec2(.9,1.3)+.7).r;
 float d=a*.62+b*.55+c*.35;float e=smoothstep(0.,.22,vU.x)*smoothstep(1.,.78,vU.x);float al=smoothstep(.62-.12*(1.-v),1.02,d*mix(.75,1.,e)+.10*(1.-v)+.05)*e;al=max(al,.30*e*(1.-v*.6));al*=smoothstep(0.,.03,v)*mix(1.,.75,v);
 vec3 L=uSunCol*(.30+.5*max(dot(normalize(vec3(1.,.4,0.)),uSunDir),0.))/3.14+shIrr(vec3(.7,.6,0.))/3.14*.9;vec3 col=mix(vec3(.55,.72,.74),vec3(.96,.99,1.),smoothstep(.55,1.1,d))*L;gl_FragColor=vec4(haze(col,vW),al*s*.92);}
`;
export function initWater(){
 for(const [k,t] of [['uW1','water1'],['uW2','water2'],['uFoam','foam']])WU[k].value=A.tex[t];
 const R=G.q.name==='low'?90:G.q.name==='med'?130:190,S=G.q.name==='low'?120:G.q.name==='med'?168:240;const pos=new Float32Array((R+1)*(S+1)*3),idx=[];let k=0;
 for(let i=0;i<=R;i++){const r=i===0?0:.35*Math.pow(6500/.35,Math.pow(i/R,.86));for(let j=0;j<=S;j++){const a=j/S*Math.PI*2;pos[k++]=Math.cos(a);pos[k++]=r;pos[k++]=Math.sin(a)}}
 for(let i=0;i<R;i++)for(let j=0;j<S;j++){const a=i*(S+1)+j,b=a+S+1;idx.push(a,a+1,b,a+1,b+1,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);
 const defs={RAIN:''};if(G.q.ssr)defs.SSR=12;if(G.q.planar)defs.PLANAR='';
 const oc=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,uniforms:{...G.u,...WU,uCtr:{value:v3()}},defines:defs,side:THREE.DoubleSide,depthTest:false,depthWrite:false});
 const ocean=new THREE.Mesh(g,oc);ocean.frustumCulled=false;ocean.renderOrder=0;G.water.add(ocean);G.ocean=ocean;
 // river ribbons
 const rm=new THREE.ShaderMaterial({vertexShader:RIV_V,fragmentShader:RIV_F,uniforms:{...G.u,...WU},defines:{...(G.q.ssr?{SSR:9}:{}),...(G.q.planar?{PLANAR:''}:{})},side:THREE.DoubleSide,depthTest:false,depthWrite:false});
 const pm=rm.clone();pm.uniforms=rm.uniforms;pm.defines={...rm.defines,POND:''};
 const ribbon=(P,n)=>{const m=P.length/4,p=[],uv=[],sp=[],ix=[];let len=0;for(let i=0;i<m;i++){const a=Math.max(0,i-1),b=Math.min(m-1,i+1);let dx=P[b*4]-P[a*4],dz=P[b*4+2]-P[a*4+2];const l=Math.hypot(dx,dz);dx/=l;dz/=l;if(i)len+=Math.hypot(P[i*4]-P[i*4-4],P[i*4+2]-P[i*4-2]);const slope=clamp((P[a*4+1]-P[b*4+1])/l*3.2+.12,.1,1);const w=P[i*4+3]*1.25;for(const s of [-1,-.33,.33,1]){p.push(P[i*4]-dz*w*s,P[i*4+1],P[i*4+2]+dx*w*s);uv.push(s*w*.8,len);sp.push(slope)}if(i)for(let q=0;q<3;q++){const o=(i-1)*4+q;ix.push(o,o+1,o+4,o+1,o+5,o+4)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('aS',new THREE.Float32BufferAttribute(sp,1));g.setIndex(ix);g.computeBoundingSphere();const o=new THREE.Mesh(g,rm);o.renderOrder=n;G.water.add(o);return o};
 ribbon(WD.river_up,1);ribbon(WD.river_dn,1);
 { const p=[],uv=[],sp=[],ix=[];const cx=POI.pond[0],cz=POI.pond[2],y=POI.pond[1];p.push(cx,y,cz);uv.push(0,0);sp.push(.1);for(let i=0;i<=48;i++){const a=i/48*6.2832;p.push(cx+Math.cos(a)*11,y,cz+Math.sin(a)*9.4);uv.push(Math.cos(a)*8,Math.sin(a)*8);sp.push(.1);if(i)ix.push(0,i+1,i)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('aS',new THREE.Float32BufferAttribute(sp,1));g.setIndex(ix);const o=new THREE.Mesh(g,pm);o.renderOrder=1;G.water.add(o); }
 for(let l=0;l<3;l++){ const p=[],uv=[],ix=[];const n=22;const y0=POI.fall[1]+.12,y1=POI.pond[1]-.15;for(let i=0;i<=n;i++){const v=i/n;const x=4.0+l*.16+Math.sqrt(v)*(4.1+l*.35),y=y0+(y1-y0)*v+Math.max(0,.10-v)*1.2;const w=1.35+v*.9-l*.18;for(let j=0;j<=6;j++){const u=j/6;p.push(x+Math.sin(u*3.1416)*.45,y,-27+(u-.5)*2*w+l*.12+v*.35);uv.push(u,v);if(i&&j){const a=(i-1)*7+j-1;ix.push(a,a+7,a+1,a+1,a+7,a+8)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.setAttribute('aS',new THREE.Float32BufferAttribute(new Float32Array(p.length/3),1));const m=new THREE.ShaderMaterial({vertexShader:RIV_V,fragmentShader:FALL_F,uniforms:{...G.u,...WU,uLay:{value:l}},side:THREE.DoubleSide,transparent:true,depthTest:false,depthWrite:false});const o=new THREE.Mesh(g,m);o.renderOrder=3+l;G.water.add(o)}
}
const WV=[[.35,.94,.052,.62,.20],[-.25,.97,.083,.80,.13],[.75,.66,.137,1.05,.075],[-.72,.69,.23,1.42,.038]];
export function seaLevel(x,z){const D=Math.abs(x)>279||Math.abs(z)>279?60:-shoreDist(x,z),dep=-height(x,z);let a=clamp((dep-.2)/4.8);a=a*a*(3-2*a);if(D<40)a*=.55+.45*clamp((D-10)/30);let y=0;for(const w of WV)y+=w[4]*G.u.uSwell.value*a*Math.sin(-(w[0]*x+w[1]*z)*w[2]+G.t*w[3]);return y}
export function pondLevel(x,z){const a=(x-POI.pond[0])/10.2,b=(z-POI.pond[2])/8.7;return a*a+b*b<1?POI.pond[1]:-99}
export function riverNear(x,z,r=2.4){for(const P of [WD.river_dn,WD.river_up])for(let i=0;i<P.length;i+=4){const dx=P[i]-x,dz=P[i+2]-z;if(dx*dx+dz*dz<r*r)return P[i+1]}return -99}
export function updateWater(){G.ocean.material.uniforms.uCtr.value.set(G.cam.position.x,0,G.cam.position.z)}
