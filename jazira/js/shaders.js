// One lighting model for every solid object: two-cascade sun shadow, sky irradiance, sky reflections, haze.
import {THREE,G,GLSL_COMMON} from './core.js';
const C=THREE.ShaderChunk;
const SHADOW=/*glsl*/`
float shTap(sampler2DShadow m,vec3 c){return texture(m,c);}
float shPCF(sampler2DShadow m,vec2 size,vec3 c,float r){ if(c.z>=1.||c.x<=0.||c.y<=0.||c.x>=1.||c.y>=1.)return 1.;
 float a=ign(gl_FragCoord.xy)*6.2832;float s=0.;
 #ifdef PCSS
 { float b=0.;for(int i=0;i<4;i++){float t=a+float(i)*1.5708+.6;b+=1.-shTap(m,vec3(c.xy+vec2(cos(t),sin(t))*(i<2?3.:6.5)/size,c.z-.0040));}r*=1.+b*.62; }
 #endif
 for(int i=0;i<SH_TAPS;i++){float k=(float(i)+.5)/float(SH_TAPS);float t=a+float(i)*2.39996;s+=shTap(m,vec3(c.xy+vec2(cos(t),sin(t))*sqrt(k)*r/size,c.z));}
 return s/float(SH_TAPS);}
`;
const DIR_OLD=C.lights_fragment_begin.slice(C.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),C.lights_fragment_begin.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )'));
C.lights_fragment_begin=C.lights_fragment_begin.replace(DIR_OLD,/*glsl*/`
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
 getDirectionalLightInfo( directionalLights[0], directLight );
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
 { vec3 c0=vDirectionalShadowCoord[0].xyz,c1=vDirectionalShadowCoord[1].xyz;c0.z-=.0004;c1.z-=.0012;
   vec2 e=abs(c0.xy-.5)*2.;float edge=smoothstep(.82,.98,max(e.x,e.y));
   float s0=edge<1.?shPCF(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,c0,1.7):1.;
   float s1=edge>0.?shPCF(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,c1,1.5):1.;
   gShadow=mix(s0,s1,edge); }
 #endif
 directLight.color*=gShadow*gSunK;
 RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
 #ifdef SKINSS
 { float nl=dot(geometryNormal,directLight.direction);vec3 wr=vec3(.42,.16,.09);vec3 sc=saturate((vec3(nl)+wr)/((1.+wr)*(1.+wr)))-vec3(saturate(nl));float cv=clamp(length(fwidth(geometryNormal))/length(fwidth(geometryPosition))*.012,0.,1.);
   reflectedLight.directDiffuse+=directLight.color*max(sc,vec3(0.))*material.diffuseColor*RECIPROCAL_PI*mix(.55,1.25,cv)*vec3(1.25,.85,.75); }
 #endif
 #ifdef TRANS
 { float tl=pow(saturate(dot(geometryViewDir,-normalize(directLight.direction+geometryNormal*.35))),3.)*1.1+.52*saturate(-dot(geometryNormal,directLight.direction)*.8+.35);
   reflectedLight.directDiffuse+=directLight.color*gTrans*tl*uTransK*RECIPROCAL_PI*2.2; }
 #endif
#endif
`);
C.lights_fragment_maps=/*glsl*/`
#if defined( RE_IndirectDiffuse )
 { vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix);
   iblIrradiance+=shIrr(wn)*gAO*uAmbK;
   #ifdef TRANS
   reflectedLight.indirectDiffuse+=shIrr(-wn)*gAO*gTrans*uAmbK*.42*RECIPROCAL_PI;
   #endif
 }
#endif
#if defined( RE_IndirectSpecular )
 { vec3 r=reflect(-geometryViewDir,geometryNormal);r=inverseTransformDirection(normalize(mix(r,geometryNormal,pow4(material.roughness))),viewMatrix);
   vec3 up=pano(r,1.+material.roughness*6.5);vec3 dn=uGround*shIrr(vec3(0.,1.,0.))*RECIPROCAL_PI;
   radiance+=mix(dn,up,smoothstep(-.25,.2,r.y))*gSpecAO*uAmbK; }
#endif
`;
const isF=/#ifdef USE_FOG[\s\S]*/;
export const Q={taps:8};
export const lib={vert:'',frag:''};
const HEAD_V=/*glsl*/`
uniform float uTime;uniform vec4 uWind;varying vec3 vWPos;
#ifdef AV
attribute vec4 aV;varying vec4 vAV;
#endif
#ifdef WIND
uniform vec4 uWindK; // trunk sway, leaf flutter, model height, spring
vec3 windOff(vec3 wp,vec3 org,vec4 av,float lh){float gust=.55+.45*sin(uTime*.6+org.x*.05+org.z*.037)+.25*sin(uTime*1.7+org.x*.11);float s=uWind.z*gust;
 float ph=org.x*.31+org.z*.27;float b=av.w*av.w;vec3 o=vec3(uWind.x,0.,uWind.y)*(s*.75+.35*s*sin(uTime*1.35+ph))*uWindK.x*b;o.y-=length(o.xz)*b*.18;
 float f=av.y*uWindK.y*(.25+s);float t=uTime*(3.1+av.z*1.3)+av.z*21.+ph*3.;o+=vec3(sin(t),sin(t*1.31+1.7)*.8,cos(t*.87+.6))*f;return o;}
#endif
`;
const PROJECT=/*glsl*/`
vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
 mvPosition=instanceMatrix*mvPosition;
#endif
mvPosition=modelMatrix*mvPosition;
#ifdef WIND
 #ifdef USE_INSTANCING
 vec3 wOrg=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
 #else
 vec3 wOrg=modelMatrix[3].xyz;
 #endif
 mvPosition.xyz+=windOff(mvPosition.xyz,wOrg,aV,0.);
#endif
#ifdef VWARP
 VWARP
#endif
vWPos=mvPosition.xyz;mvPosition=viewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;
`;
const CRACK=/*glsl*/`
if(uCrk.w>.001){vec3 q=vWPos-uCrk.xyz;float R=.10+.42*uCrk.w,l=length(q);if(l<R){vec3 p=vWPos*1.15;float a=abs(texture2D(uNoise,p.xy+p.z*.31).r-.5),b=abs(texture2D(uNoise,p.zy*1.3+p.x*.27+.4).r-.5),c=abs(texture2D(uNoise,p.xz*2.1+p.y*.4).g-.5);
 float w=.030*smoothstep(R,0.,l)*(.4+uCrk.w);float k=max(max(smoothstep(w,w*.35,a),smoothstep(w,w*.35,b)),smoothstep(w*.7,w*.2,c)*.8);diffuseColor.rgb*=1.-.86*k*smoothstep(R,R*.55,l);}}
`;
const FADE_F=/*glsl*/`
#ifdef LODFADE
 { float ld=length(vWPos.xz-uLodCam.xz);float a=smoothstep(uLodR.x-uLodCam.y,uLodR.x+.001,ld)*(1.-smoothstep(uLodR.y-uLodCam.y,uLodR.y+.001,ld));
   float th=ign(gl_FragCoord.xy);if(ld<uLodR.x?(1.-smoothstep(uLodR.x-uLodCam.y,uLodR.x,ld))>th:smoothstep(uLodR.y-uLodCam.y,uLodR.y,ld)>th)discard; }
#endif
`;
// uCrk: where a tool is breaking something: x,y,z and how far along it is
// opt: {av, wind:[sway,flutter,h], trans, lod:{value:Vector2}, defs:{}, uniforms:{}, vPars, vMain, fPars, fMap, fNormal, fRough, fEnd, ground:false}
export function patch(m,opt={}){
 const defs={...(opt.defs||{})};if(opt.av)defs.AV='';if(opt.wind)defs.WIND='';if(opt.trans)defs.TRANS='';if(opt.lod)defs.LODFADE='';
 m.defines={...(m.defines||{}),...defs,SH_TAPS:G.q.name==='low'?4:G.q.name==='med'?5:9};if(G.q.pcss)m.defines.PCSS='';if(G.q.rmap)m.defines.RMAP='';
 const uni={...G.u,...(opt.uniforms||{})};
 if(opt.wind)uni.uWindK={value:new THREE.Vector4(opt.wind[0],opt.wind[1],opt.wind[2]||1,0)};
 if(opt.trans)uni.uTransK={value:opt.trans};
 if(opt.lod){uni.uLodR=opt.lod;uni.uLodCam=G.u.uLodCam}
 m.userData.uni=uni;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uni);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD_V+(opt.vPars||''))
   .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(opt.av?'vAV=aV;\n':'')+(opt.vMain||''))
   .replace('#include <project_vertex>',PROJECT).replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(vWPos,1.);');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+GLSL_COMMON+`varying vec3 vWPos;float gShadow=1.,gAO=1.,gSpecAO=1.,gSunK=1.;vec3 gTrans=vec3(0.);
#ifdef TRANS
uniform float uTransK;
#endif
#ifdef AV
varying vec4 vAV;
#endif
#ifdef LODFADE
uniform vec2 uLodR;uniform vec4 uLodCam;
#endif
`+(opt.fPars||''))
   .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#ifdef USE_SHADOWMAP\n'+SHADOW+'\n#endif')
   .replace('#include <map_fragment>',FADE_F+'#include <map_fragment>\n'+(opt.fMap||'')+CRACK)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(opt.fRough||''))
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(opt.fNormal||''))
   .replace('#include <lights_physical_fragment>',/*glsl*/`
   { vec2 mu=muv(vWPos.xz);vec3 sb=(abs(mu.x-.5)<.5&&abs(mu.y-.5)<.5)?texture2D(uSplatB,mu).rgb:vec3(1.,0.,0.);float ab=vWPos.y-texture2D(uHeightT,mu).r;
     float cf=sb.g*(1.-smoothstep(2.5,9.,ab));gAO*=mix(1.,sb.r,1.-smoothstep(0.,10.,ab))*(1.-.34*cf);
     #ifdef AV
     gAO*=vAV.x;
     #endif
     #ifdef TRANS
     gTrans=diffuseColor.rgb*vec3(1.0,.95,.45);
     #endif
     gSpecAO=gAO*gAO;
     // rain and spray: darker and shinier
     float up=clamp(inverseTransformDirection(normal,viewMatrix).y,0.,1.);float w=uWet*(.35+.65*up)*WETK;diffuseColor.rgb*=1.-.38*w;roughnessFactor=mix(roughnessFactor,.22,w*.75);
   }
   ${opt.fLight||''}
   #include <lights_physical_fragment>`)
   .replace('#include <opaque_fragment>',(opt.fEnd||'')+/*glsl*/`
   outgoingLight=haze(outgoingLight,vWPos);
   #include <opaque_fragment>`);
  m.userData.sh=s;
 };
 m.defines.WETK=opt.wetK??'1.';
 const key=JSON.stringify([defs,opt.id||'',opt.vMain,opt.fMap,opt.fRough,opt.fNormal,opt.fEnd,opt.fLight].map(x=>typeof x==='string'?x.length+x.slice(0,40):x));
 m.customProgramCacheKey=()=>key+G.q.name;
 return m;
}
export function std(params,opt){return patch(new THREE.MeshStandardMaterial(params),opt)}
export function depthMat(src,opt={}){ // matching shadow material (alpha cut-outs and wind)
 const m=new THREE.MeshDepthMaterial({side:THREE.DoubleSide,map:src.map||null,alphaTest:src.alphaTest||0});
 const defs={};if(opt.av||opt.wind)defs.AV='';if(opt.wind)defs.WIND='';m.defines=defs;
 const uni={uTime:G.u.uTime,uWind:G.u.uWind,...(opt.uniforms||{})};if(opt.wind)uni.uWindK={value:new THREE.Vector4(opt.wind[0],opt.wind[1],opt.wind[2]||1,0)};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+HEAD_V+(opt.vPars||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(opt.wind||opt.av?'vAV=aV;\n':'')+(opt.vMain||'')).replace('#include <project_vertex>',PROJECT);};
 const key='d'+JSON.stringify([defs,opt.id||'',!!src.map]);m.customProgramCacheKey=()=>key;return m;
}
export const FS_TRI=new THREE.BufferGeometry();FS_TRI.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
const qs=new THREE.Scene(),qm=new THREE.Mesh(FS_TRI),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);qm.frustumCulled=false;qs.add(qm);
export function pass(r,mat,target,clear=false){qm.material=mat;r.setRenderTarget(target);const a=r.autoClear;r.autoClear=clear;r.render(qs,qc);r.autoClear=a}
export const fsMat=(frag,uniforms={},o={})=>new THREE.ShaderMaterial({uniforms,vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,o_z,1.);}'.replace('o_z',o.z??'0.'),fragmentShader:frag,depthTest:!!o.depthTest,depthWrite:false,blending:o.blending??THREE.NoBlending,transparent:!!o.transparent,defines:o.defines||{},...(o.extra||{})});
G.u.uLodCam={value:new THREE.Vector4(0,3,0,0)};
