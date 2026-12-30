// Height field: queries for gameplay, chunked mesh for drawing, splat-mapped ground material.
import {THREE,G,SIZE,N,CELL,clamp,v3} from './core.js';
import {std} from './shaders.js';
import {A} from './assets.js';
export let H,HC,SHORE,GRASS,SURF,CANOPY,POI,W;
const half=SIZE/2;
function bil(a,x,z,n){const s=(n-1)/SIZE;let u=(x+half)*s,v=(z+half)*s;u=clamp(u,0,n-1.001);v=clamp(v,0,n-1.001);const i=u|0,j=v|0,f=u-i,g=v-j,k=j*n+i;return (a[k]*(1-f)+a[k+1]*f)*(1-g)+(a[k+n]*(1-f)+a[k+n+1]*f)*g}
export const height=(x,z)=>Math.abs(x)>half||Math.abs(z)>half?-18:bil(H,x,z,N);           // bare ground
export const solid=(x,z)=>Math.abs(x)>half||Math.abs(z)>half?-18:bil(HC,x,z,N);          // ground plus big rocks
export const shoreDist=(x,z)=>bil(SHORE,x,z,513)/2;
export const canopy=(x,z)=>Math.abs(x)>half||Math.abs(z)>half?0:CANOPY[Math.min(256,Math.round((z+half)/SIZE*256))*257+Math.min(256,Math.round((x+half)/SIZE*256))]/255;
export const surface=(x,z)=>Math.abs(x)>half||Math.abs(z)>half?1:SURF[Math.min(256,Math.round((z+half)/SIZE*256))*257+Math.min(256,Math.round((x+half)/SIZE*256))];
export const grassAt=(x,z)=>bil(GRASS,x,z,257)/255;
export function normalAt(x,z,out,f=height,e=.6){const a=f(x-e,z)-f(x+e,z),b=f(x,z-e)-f(x,z+e);return out.set(a,2*e,b).normalize()}
export function initHeights(w){W=w;POI=w.meta.poi;const h=w.height,i=h.info,k=(i.hi-i.lo)/65535;H=new Float32Array(h.length);HC=new Float32Array(h.length);const c=w.coll,kc=14/2047;for(let q=0;q<h.length;q++){H[q]=h[q]*k+i.lo;if(H[q]<-.3){const X=(q%N)*CELL-SIZE/2,Z=((q/N)|0)*CELL-SIZE/2,m=Math.exp(-(((Z-141+(X-128)*.10)/21)**4))*clamp((X-20)/50)*clamp((-.3-H[q])/.7);H[q]-=m*(5.6+.7*Math.sin(X*.13)+.5*Math.sin(Z*.21+X*.07))}HC[q]=H[q]+c[q]*kc}SHORE=w.shore;GRASS=w.grassd;SURF=w.surf;CANOPY=w.canopy;
 const n=513,d=new Uint16Array(n*n*2),f=THREE.DataUtils.toHalfFloat;for(let z=0;z<n;z++)for(let x=0;x<n;x++){const p=(z*n+x);d[p*2]=f(H[z*2*N+x*2]);d[p*2+1]=f(SHORE[p]/2)}
 const t=new THREE.DataTexture(d,n,n,THREE.RGFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;G.u.uHeightT.value=t;
 const nd=new Uint8Array(N*N*4);for(let z=0;z<N;z++)for(let x=0;x<N;x++){const l=H[z*N+Math.max(0,x-1)],r=H[z*N+Math.min(N-1,x+1)],a=H[Math.max(0,z-1)*N+x],b=H[Math.min(N-1,z+1)*N+x];let nx=(l-r)/(2*CELL),nz=(a-b)/(2*CELL);const q=1/Math.sqrt(nx*nx+nz*nz+1);const p=(z*N+x)*4;nd[p]=(nx*q*.5+.5)*255;nd[p+1]=(nz*q*.5+.5)*255;nd[p+2]=q*255;nd[p+3]=255}
 const nt=new THREE.DataTexture(nd,N,N,THREE.RGBAFormat);nt.minFilter=THREE.LinearMipmapLinearFilter;nt.magFilter=THREE.LinearFilter;nt.generateMipmaps=true;nt.anisotropy=4;nt.needsUpdate=true;G.u.uNrmT={value:nt};
}
const GF=/*glsl*/`
uniform mediump sampler2DArray uTC,uTN;
#ifdef RMAP
uniform mediump sampler2DArray uTR;
#endif
uniform sampler2D uNrmT;
struct Lay{vec3 c;vec3 n;float r;};
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
void lay(float i,vec2 uv,vec2 dx,vec2 dy,out vec3 c,out vec3 n){c=textureGrad(uTC,vec3(uv,i),dx,dy).rgb;n=textureGrad(uTN,vec3(uv,i),dx,dy).rgb;}
// two offset samples picked by low noise: hides repetition
void layT(float i,vec2 p,float s,float nn,out vec3 c,out vec3 n){vec2 uv=p*s;vec2 dx=dFdx(uv),dy=dFdy(uv);float k=nn*6.;float a=floor(k),f=smoothstep(.25,.75,fract(k));vec2 oa=sin(vec2(3.,7.)*a)*.7,ob=sin(vec2(3.,7.)*(a+1.))*.7;vec3 c1,n1,c2,n2;lay(i,uv+oa,dx,dy,c1,n1);lay(i,uv+ob,dx,dy,c2,n2);float w=clamp((f-.5)*1.6+.5+(n2.z-n1.z)*.6,0.,1.);w=smoothstep(.2,.8,w);c=mix(c1,c2,w);n=mix(n1,n2,w);}
`;
const GMAP=/*glsl*/`
vec3 gN;float gR;
{ vec2 mu=muv(vWPos.xz);vec3 sa=texture2D(uSplatA,mu).rgb,sb0=texture2D(uSplatB,mu).rgb;vec3 bn=texture2D(uNrmT,mu).rgb;vec3 N0=normalize(vec3(bn.r*2.-1.,bn.b,bn.g*2.-1.));
 vec2 p=vWPos.xz;float d=length(vWPos-uCam);float n1=texture2D(uNoise,p*.013).g,n2=texture2D(uNoise,p*.071).r,n3=texture2D(uNoise,p*.0043+.3).g;
 float under=smoothstep(.15,-.7,vWPos.y);float slope=1.-N0.y;
 float wS=sa.r,wR=max(sa.g*.9,smoothstep(.20,.36,slope+(n2-.5)*.12)),wF=sa.b*(1.-wS),wP=sb0.b;
 vec3 c,n,cA,nA;float h=0.;
 // base: sand or grass
 layT(0.,p,.55,n1,cA,nA);cA=mix(vec3(.60,.475,.315),cA,.42)*1.16;{float nd=1.-smoothstep(5.,16.,d);if(nd>0.){vec3 cd,ndn;vec2 u2=mat2(.8,.6,-.6,.8)*p*3.3+n1*.0;lay(0.,u2,dFdx(u2),dFdy(u2),cd,ndn);cA*=mix(1.,.86+.30*lum(cd)/.48,nd*.8);nA.xy+=(ndn.xy-.5)*.35*nd;}}c=cA;n=nA;h=nA.z*.5+.2;c*=mix(vec3(1.),vec3(1.04,1.0,.94),n3);gR=.93;
 if(under>0.){vec3 c2,n2_;layT(1.,p,.16,n1,c2,n2_);c=mix(c,c2*vec3(.98,1.,.97),under);n=mix(n,n2_,under);}
 float hg=0.;
 if(wS<.995){ layT(2.,p,.33,n1,cA,nA);float gl=lum(cA);vec3 cg=mix(vec3(gl)*vec3(.62,.90,.30),cA,.40)*mix(vec3(.60,.72,.55),vec3(1.0,.96,.74),n3*.6+n2*.4);vec3 ng=nA;
  if(wF>.01||wP>.01){vec3 cf,nf;layT(3.,p,.36,n2*.7+n1*.3,cf,nf);float k=clamp((max(wF,wP)*1.25-.12)+(nf.z-nA.z)*.5+(n2-.5)*.7,0.,1.);k=smoothstep(.25,.75,k);cf*=mix(vec3(1.55,1.42,1.22),vec3(2.0,1.72,1.32),wP*(1.-.5*wF));cg=mix(cg,cf,k);ng=mix(ng,nf,k);}
  float k=clamp((wS-.5)*2.2+.5+(h-.45)*.5-(ng.z-.5)*.7+(n2-.5)*.55,0.,1.);k=smoothstep(.15,.85,k);c=mix(cg,c,k);n=mix(ng,n,k);gR=mix(.88,gR,k);}
 vec2 t=n.xy*2.-1.;float far=1.-smoothstep(30.,160.,d)*.6;t*=far;vec3 Nw=normalize(N0+vec3(t.x,0.,t.y)*mix(1.15,.55,wS));
 if(wR>.02){ vec3 an=pow(abs(N0),vec3(5.));an/=an.x+an.y+an.z;float L1=n3>.52?5.:4.;float s=.15;vec3 r1,r2,r3,m1,m2,m3;
  vec2 ux=vec2(vWPos.z,-vWPos.y)*s,uz=vec2(vWPos.x,-vWPos.y)*s,uy=vWPos.xz*s;lay(4.,ux,dFdx(ux),dFdy(ux),r1,m1);lay(4.,uz,dFdx(uz),dFdy(uz),r2,m2);lay(5.,uy,dFdx(uy),dFdy(uy),r3,m3);
  vec3 rc=r1*an.x+r2*an.z+r3*an.y;vec3 mm=m1*an.x+m2*an.z+m3*an.y;rc*=mix(vec3(.78,.74,.68),vec3(1.08,1.02,.94),n1);rc=mix(rc,rc*vec3(.62,.74,.40)*1.15,smoothstep(.42,.75,n2*.6+N0.y*.45)*.6);
  vec3 rn=normalize(N0+vec3((m1.x*2.-1.)*0.,0.,0.)+an.x*vec3(0.,-(m1.y*2.-1.),(m1.x*2.-1.))*1.2+an.z*vec3((m2.x*2.-1.),-(m2.y*2.-1.),0.)*1.2+an.y*vec3(m3.x*2.-1.,0.,m3.y*2.-1.)*1.2);
  float k=clamp(wR*1.7-.35+(mm.z-n.z)*.6,0.,1.);k=smoothstep(.2,.8,k);c=mix(c,rc,k);Nw=normalize(mix(Nw,rn,k));gR=mix(gR,.82,k);}
 #ifdef RMAP
 { float r=mix(texture(uTR,vec3(p*.33,2.)).r,texture(uTR,vec3(p*.36,3.)).r,clamp(max(wF,wP)*1.2,0.,1.));r=mix(r,mix(texture(uTR,vec3(p*.55,0.)).r,texture(uTR,vec3(p*.16,1.)).r,under),smoothstep(.3,.7,wS));if(wR>.02)r=mix(r,texture(uTR,vec3(mix(vWPos.xz,vec2(vWPos.x+vWPos.z,-vWPos.y),step(.35,slope))*.15,4.)).r,smoothstep(.3,.8,wR));gR=mix(gR,r,.9); }
 #endif
 c*=mix(.86,1.12,n3)*mix(.94,1.06,n2);
 // waterline: sand darkens and shines where the last wave reached
 float dsh=texture2D(uHeightT,mu).g;float wl=.30+.16*sin(uTime*.42+n1*9.)+.1*n2;float wet=smoothstep(wl+.34,wl-.10,vWPos.y)*step(-4.,-dsh+999.);wet*=1.-smoothstep(4.,9.,vWPos.y);
 float film=smoothstep(wl+.02,wl-.22,vWPos.y)*(1.-under);
 vec2 sp=p-vec2(16.5,-25.5);wet=max(wet,smoothstep(11.5,8.2,length(sp))*.7);
 c*=mix(vec3(1.),vec3(.50,.47,.44),wet*(1.-under*.55));gR=mix(gR,.42,wet);gR=mix(gR,.10,film*.85);Nw=normalize(mix(Nw,N0,film*.8));
 // caustics on the sea bed and pond floor
 float wy=vWPos.y;float cd=max(-wy,0.);
 if(cd>.02){vec2 q=p*.115+uSunDir.xz*cd*.03;float k1=texture2D(uCaustic,q+uTime*vec2(.013,.009)).r,k2=texture2D(uCaustic,q*1.13+.37-uTime*vec2(.011,-.012)).g,k3=texture2D(uCaustic,q*.53+uTime*.006).b;float k=min(k1,k2)*3.4+min(k2,k3)*1.6;gSunK=mix(1.,.62+k*1.7,smoothstep(.02,.5,cd)*exp(-cd*.10)*(1.-.75*uRain));
  gSunK*=exp(-cd*.06);}
 diffuseColor.rgb=c;gN=Nw; }
`;
export function groundMaterial(tc,tn,tr){return std({color:0xffffff,roughness:1,metalness:0},{id:'ground',uniforms:{uTC:{value:tc},uTN:{value:tn},uTR:{value:tr||null},uNrmT:G.u.uNrmT},fPars:GF,fMap:GMAP,fRough:'roughnessFactor=gR;',fNormal:'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);',wetK:'.8'})}
export function buildTerrain(mat){
 const grp=new THREE.Group();const C=16,Q=64;const idx=[];
 const mkIdx=(q)=>{const a=[],w=q+1;for(let j=0;j<q;j++)for(let i=0;i<q;i++){const k=j*w+i;if((i+j)&1)a.push(k,k+w,k+1,k+1,k+w,k+w+1);else a.push(k,k+w,k+w+1,k,k+w+1,k+1)}
  const b=w*w;let s=b;const edge=(f)=>{for(let i=0;i<q;i++){const k0=f(i),k1=f(i+1);a.push(k0,k1,s+i,k1,s+i+1,s+i,k0,s+i,k1,k1,s+i,s+i+1)}s+=w};edge(i=>i);edge(i=>q*w+q-i);edge(i=>(q-i)*w);edge(i=>i*w+q);return new THREE.BufferAttribute(new Uint16Array(a),1)};
 const LV=[1,2,4,8].map(s=>({s,q:Q/s,idx:mkIdx(Q/s)}));
 for(let cz=0;cz<C;cz++)for(let cx=0;cx<C;cx++){const lod=new THREE.Group();lod.userData={cx:(cx+.5)*Q*CELL-half,cz:(cz+.5)*Q*CELL-half,lv:-1,m:[]};let mx=-99,mn=99;
  for(const l of LV){const w=l.q+1,p=new Float32Array((w*w+4*w)*3);let k=0;const put=(i,j,dy)=>{const X=cx*Q+i*l.s,Z=cz*Q+j*l.s,y=H[Z*N+X];p[k++]=X*CELL-half;p[k++]=y+dy;p[k++]=Z*CELL-half;if(!dy){if(y>mx)mx=y;if(y<mn)mn=y}};
   for(let j=0;j<w;j++)for(let i=0;i<w;i++)put(i,j,0);const sk=-.5-l.s*.35,q=l.q;for(let i=0;i<w;i++)put(i,0,sk);for(let i=0;i<w;i++)put(q-i,q,sk);for(let i=0;i<w;i++)put(0,q-i,sk);for(let i=0;i<w;i++)put(q,i,sk);
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(l.idx);g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(p.length).map((_,i)=>i%3===1?127:0),3,true));
   const c=v3(lod.userData.cx,(mx+mn)/2,lod.userData.cz);g.boundingSphere=new THREE.Sphere(c,Math.hypot(Q*CELL*.71,(mx-mn)/2+1.5));const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=mx>1.2;m.visible=false;m.matrixAutoUpdate=false;lod.add(m);lod.userData.m.push(m)}
  lod.userData.max=mx;if(mx>-14.5)grp.add(lod)}
 grp.matrixAutoUpdate=false;G.scene.add(grp);G.terrain=grp;return grp}
export function updateTerrain(){const c=G.cam.position,k=G.q.view;for(const l of G.terrain.children){const u=l.userData,d=Math.hypot(u.cx-c.x,u.cz-c.z)-24;const lv=d<34*k?0:d<80*k?1:d<170*k?2:3;if(lv!==u.lv){u.lv=lv;u.m.forEach((m,i)=>m.visible=i===lv)}}}
// ---------- digging: lowers the ground in the height field, the mesh, the shared height map and the normal map
let H0=null,digR=null;export const setDigRenderer=r=>{digR=r};
function refreshChunk(l){const u=l.userData,cx=Math.round((u.cx+half)/CELL/64-.5),cz=Math.round((u.cz+half)/CELL/64-.5),Q=64;u.m.forEach((m,li)=>{const s=[1,2,4,8][li],q=Q/s,w=q+1,a=m.geometry.attributes.position,p=a.array;let k=1;const put=(i,j,dy)=>{p[k]=H[(cz*Q+j*s)*N+cx*Q+i*s]+dy;k+=3};for(let j=0;j<w;j++)for(let i=0;i<w;i++)put(i,j,0);const sk=-.5-s*.35;for(let i=0;i<w;i++)put(i,0,sk);for(let i=0;i<w;i++)put(q-i,q,sk);for(let i=0;i<w;i++)put(0,q-i,sk);for(let i=0;i<w;i++)put(q,i,sk);a.needsUpdate=true})}
export function dig(x,z,d,r){if(!H0)H0=H.slice();const ci=(x+half)/CELL,cj=(z+half)/CELL,R=Math.ceil(r/CELL)+1,i0=Math.max(1,Math.floor(ci)-R),i1=Math.min(N-2,Math.ceil(ci)+R),j0=Math.max(1,Math.floor(cj)-R),j1=Math.min(N-2,Math.ceil(cj)+R);let got=0;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=Math.hypot(i-ci,j-cj)*CELL/r;if(q>=1)continue;const k=j*N+i;const w=Math.pow(1-q*q,1.5);const lo=H0[k]-2.4;const nh=Math.max(lo,H[k]-d*w);const e=H[k]-nh;H[k]=nh;HC[k]-=e;got=Math.max(got,e)}
 if(got<.001)return 0;
 syncGround(x,z,r,i0,i1,j0,j1);return got}
function syncGround(x,z,r,i0,i1,j0,j1){
 for(const l of G.terrain.children){const u=l.userData;if(Math.abs(u.cx-x)<32*CELL+r+1&&Math.abs(u.cz-z)<32*CELL+r+1)refreshChunk(l)}
 // normal map patch
 {const a=i0-1,b=j0-1,w=i1-i0+3,h=j1-j0+3,nd=new Uint8Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const X=a+i,Z=b+j,l=H[Z*N+Math.max(0,X-1)],rr=H[Z*N+Math.min(N-1,X+1)],t=H[Math.max(0,Z-1)*N+X],bb=H[Math.min(N-1,Z+1)*N+X];const nx=(l-rr)/(2*CELL),nz=(t-bb)/(2*CELL),q=1/Math.sqrt(nx*nx+nz*nz+1),p=(j*w+i)*4;nd[p]=(nx*q*.5+.5)*255;nd[p+1]=(nz*q*.5+.5)*255;nd[p+2]=q*255;nd[p+3]=255}
  patchTex(G.u.uNrmT.value,nd,a,b,w,h,THREE.RGBAFormat,THREE.UnsignedByteType,N,4)}
 {const f=THREE.DataUtils.toHalfFloat,a=Math.floor(i0/2),b=Math.floor(j0/2),w=Math.ceil(i1/2)-a+1,h=Math.ceil(j1/2)-b+1,nd=new Uint16Array(w*h*2);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const p=(j*w+i)*2,X=Math.min(512,a+i),Z=Math.min(512,b+j);nd[p]=f(H[Z*2*N+X*2]);nd[p+1]=f(SHORE[Z*513+X]/2)}patchTex(G.u.uHeightT.value,nd,a,b,w,h,THREE.RGFormat,THREE.HalfFloatType,513,2)}
 G.farDirty=true}
function patchTex(dst,data,x,y,w,h,fmt,type,S,ch){const im=dst.image.data;for(let j=0;j<h;j++)for(let i=0;i<w*ch;i++)im[((y+j)*S+x)*ch+i]=data[j*w*ch+i];if(!digR||!digR.properties.has(dst)||!digR.properties.get(dst).__webglTexture)return;const g=digR.getContext();digR.state.activeTexture(g.TEXTURE0);digR.state.bindTexture(g.TEXTURE_2D,digR.properties.get(dst).__webglTexture);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texSubImage2D(g.TEXTURE_2D,0,x,y,w,h,ch===4?g.RGBA:g.RG,type===THREE.HalfFloatType?g.HALF_FLOAT:g.UNSIGNED_BYTE,data);if(dst.generateMipmaps)g.generateMipmap(g.TEXTURE_2D);digR.state.unbindTexture()}
export function undig(list,r=1.3){if(!H0)return;for(let i=0;i<H.length;i++){const e=H0[i]-H[i];if(e){H[i]+=e;HC[i]+=e}}for(const [x,z] of list){const ci=(x+half)/CELL,cj=(z+half)/CELL,R=Math.ceil(r/CELL)+1;syncGround(x,z,r,Math.max(1,Math.floor(ci)-R),Math.min(N-2,Math.ceil(ci)+R),Math.max(1,Math.floor(cj)-R),Math.min(N-2,Math.ceil(cj)+R))}H0=null}
