// Shared state, quality settings and small helpers.
import * as THREE from 'three';
export {THREE};
export const SIZE=560, N=1025, CELL=SIZE/(N-1);
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const TAU=Math.PI*2;
export function rng(seed){let s=seed>>>0||1;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const L=new Map();
export const on=(e,f)=>{(L.get(e)||L.set(e,[]).get(e)).push(f)};
export const emit=(e,...a)=>{for(const f of L.get(e)||[])f(...a)};

const touch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
export const TIERS={
 low:  {name:'low',  scale:.8, maxPR:1,   msaa:0,shadow:1024,far:1024,pano:512, tex:512, grass:.35,lod:[13,34],view:.6,ao:0,rays:0,ssr:0,bloom:1,fp:2,particles:.5,planar:0,mblur:0,vol:0,rmap:0,pcss:0},
 med:  {name:'med',  scale:1,  maxPR:1.35,msaa:2,shadow:1536,far:1024,pano:768, tex:512, grass:.65,lod:[18,46],view:.8,ao:0,rays:1,ssr:0,bloom:1,fp:3,particles:.75,planar:0,mblur:0,vol:0,rmap:1,pcss:0},
 high: {name:'high', scale:1,  maxPR:1.6, msaa:4,shadow:2048,far:2048,pano:1024,tex:1024,grass:1,  lod:[26,64],view:1, ao:1,rays:1,ssr:1,bloom:1,fp:4,particles:1,planar:.42,mblur:1,vol:16,rmap:1,pcss:1},
 ultra:{name:'ultra',scale:1,  maxPR:2,   msaa:4,shadow:4096,far:2048,pano:1024,tex:1024,grass:1.6,lod:[38,90],view:1.3,ao:1,rays:1,ssr:1,bloom:1,fp:4,particles:1.3,planar:.6,mblur:1,vol:26,rmap:1,pcss:1}};
export const G={
 touch, q:TIERS[touch?'med':'high'], scale:1,
 t:0, dt:.016,           // seconds since load, frame time
 day:1, hour:8.2,        // game clock
 paused:true, mode:'menu',
 u:{}, scene:new THREE.Scene(), water:new THREE.Scene(),
 cam:new THREE.PerspectiveCamera(72,1,.05,7000),
 weather:{cloud:.32,rain:0,wind:.45,fog:0,storm:0,flash:0},
 farCasters:[], hideFar:[],
};
const u=G.u, U=(k,v)=>u[k]={value:v};
U('uTime',0);U('uSunDir',v3(.3,.8,.5));U('uSunCol',new THREE.Color(1,1,1));U('uSH',[v3(),v3(),v3(),v3()]);U('uGround',new THREE.Color(.2,.18,.12));
U('uPanoA',null);U('uPanoB',null);U('uPanoMix',0);U('uWind',new THREE.Vector4(.8,.6,.45,0));
U('uFog',new THREE.Vector4(1/3200,0,1,0));U('uCam',v3());U('uHeightT',null);U('uSplatA',null);U('uSplatB',null);
U('uNoise',null);U('uCaustic',null);U('uWet',0);U('uRain',0);U('uSwell',1);U('uUnder',0);U('uFlash',0);
U('uShFar',null);U('uCrk',new THREE.Vector4(0,-99,0,0));U('uAmbK',1);U('uFire',[new THREE.Vector4(),new THREE.Vector4(),new THREE.Vector4()]);
export const GLSL_COMMON=/*glsl*/`
uniform float uTime,uPanoMix,uWet,uRain,uSwell,uUnder,uFlash,uAmbK;uniform vec3 uSunDir,uSunCol,uGround,uCam;uniform vec3 uSH[4];
uniform sampler2D uPanoA,uPanoB,uHeightT,uSplatA,uSplatB,uNoise,uCaustic;uniform vec4 uFog,uWind,uCrk;
#define WSIZE ${SIZE.toFixed(1)}
vec2 octUV(vec3 d){d/=(abs(d.x)+abs(d.y)+abs(d.z));return vec2(d.x+d.z,d.x-d.z)*.5+.5;}
vec3 octDir(vec2 u){u=u*2.-1.;vec2 p=vec2(u.x+u.y,u.x-u.y)*.5;float y=1.-abs(p.x)-abs(p.y);return normalize(vec3(p.x,max(y,0.),p.y));}
vec3 pano(vec3 d,float lod){d.y=max(d.y,.0);vec2 u=octUV(d);u=u*.992+.004;return mix(textureLod(uPanoA,u,lod).rgb,textureLod(uPanoB,u,lod).rgb,uPanoMix);}
vec3 shIrr(vec3 n){return max(uSH[0]+uSH[1]*n.x+uSH[2]*n.y+uSH[3]*n.z,vec3(0.));}
vec2 muv(vec2 p){return p/WSIZE+.5;}
// distance haze: the colour comes from the sky behind the object
vec3 haze(vec3 col,vec3 wp){vec3 d=wp-uCam;float L=length(d);d/=max(L,1e-3);float f=1.-exp(-L*uFog.x-uFog.y*max(0.,1.-exp(-L*.01)));
 vec3 c=pano(normalize(vec3(d.x,max(d.y,.0)*.6+.035,d.z)),3.5);return mix(col,c*uFog.z,clamp(f,0.,1.));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
