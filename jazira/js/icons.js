// Item pictures for the bag: each one is a photograph of the real 3D model, taken once while loading.
import {THREE,G,v3} from './core.js';
import {ITEMS} from './data.js';
import {itemProto} from './build.js';
import {fsMat,pass} from './shaders.js';
import {updateSky,sky} from './sky.js';
export const ICON={cols:10,rows:1,map:{},url:''};
export function makeIcons(r,S=104){const ids=Object.keys(ITEMS),C=ICON.cols,Rw=Math.ceil(ids.length/C);ICON.rows=Rw;const rt=new THREE.WebGLRenderTarget(S*2,S*2,{type:THREE.HalfFloatType,samples:G.q.msaa?4:0}),at=new THREE.WebGLRenderTarget(S*C,S*Rw,{depthBuffer:false});
 const h0=G.hour,w0={...G.weather};G.hour=9.6;G.weather.cloud=.25;updateSky(0,true);const vis=[];for(const o of G.scene.children){if(o.isLight)continue;vis.push([o,o.visible]);o.visible=false}const root=new THREE.Group();root.position.set(0,400,0);G.scene.add(root);
 const tm=fsMat('varying vec2 vUv;uniform sampler2D uC;uniform float uE;void main(){vec4 c=vec4(0.);for(int i=0;i<4;i++)c+=texture2D(uC,vUv+vec2(float(i%2)-.5,float(i/2)-.5)*.0048)*.25;vec3 x=c.rgb*uE;x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);x=pow(clamp(x,0.,1.),vec3(1./2.2));gl_FragColor=vec4(x*min(1.,1.),c.a);}',{uC:{value:rt.texture},uE:{value:sky.exposure*.62}});
 const cam=new THREE.PerspectiveCamera(18,1,.05,60);const auto=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;const sd=sky.lightDir;const az=Math.atan2(sd.x,sd.z);const uc=G.u.uCam.value.clone();r.setClearColor(0,0);
 ids.forEach((id,i)=>{const p=itemProto(id).clone(),u=itemProto(id).userData,I=ITEMS[id];const h=new THREE.Group();p.position.set(-u.c.x,-u.c.y,-u.c.z);h.add(p);if(I.tool&&I.tool!=='torch'&&I.tool!=='flare')h.rotation.set(0,az-.35,I.tool==='spear'?-.72:-.62,'YZX');else h.rotation.y=az+(I.blk?.62:.5);if(id==='torch')h.rotation.set(0,az,-.6,'YZX');const s=1/(I.tool==='spear'?u.max*.62:I.tool==='shov'?u.max*.8:u.max*(I.blk?1.42:1.05));h.scale.setScalar(s);if(I.tool==='spear'){const q=v3(0,-.36,0).applyEuler(h.rotation);h.position.copy(q)}root.add(h);
  const e=I.blk?.52:.62;cam.position.set(Math.sin(az+.12)*3.3*Math.cos(e),400+Math.sin(e)*3.3,Math.cos(az+.12)*3.3*Math.cos(e));cam.lookAt(0,400,0);cam.updateMatrixWorld();G.u.uCam.value.copy(cam.position);r.setRenderTarget(rt);r.autoClear=true;r.render(G.scene,cam);root.remove(h);
  const x=i%C,y=i/C|0;ICON.map[id]=[x,y];at.scissorTest=true;at.scissor.set(x*S,(Rw-1-y)*S,S,S);at.viewport.set(x*S,(Rw-1-y)*S,S,S);pass(r,tm,at)});
 const px=new Uint8Array(S*C*S*Rw*4);r.readRenderTargetPixels(at,0,0,S*C,S*Rw,px);const cv=document.createElement('canvas');cv.width=S*C;cv.height=S*Rw;const g=cv.getContext('2d'),im=g.createImageData(cv.width,cv.height);for(let y=0;y<cv.height;y++)im.data.set(px.subarray((cv.height-1-y)*cv.width*4,(cv.height-y)*cv.width*4),y*cv.width*4);for(let i=0;i<im.data.length;i+=4){const a=im.data[i+3]/255;if(a>0&&a<1)for(let k=0;k<3;k++)im.data[i+k]=Math.min(255,im.data[i+k]/Math.max(a,.35))}g.putImageData(im,0,0);
 G.scene.remove(root);for(const [o,v] of vis)o.visible=v;r.shadowMap.autoUpdate=auto;G.u.uCam.value.copy(uc);r.setClearColor(0,1);r.setRenderTarget(null);rt.dispose();at.dispose();G.hour=h0;Object.assign(G.weather,w0);
 ICON.canvas=cv;ICON.url=cv.toDataURL('image/webp',.9);document.documentElement.style.setProperty('--icons',`url(${ICON.url})`);document.documentElement.style.setProperty('--isz',`${C*100}% ${Rw*100}%`);return cv}
export const icon=id=>{const p=ICON.map[id];if(!p)return '';return `<i class="ic" style="background-position:${p[0]/(ICON.cols-1)*100}% ${ICON.rows>1?p[1]/(ICON.rows-1)*100:0}%"></i>`};
