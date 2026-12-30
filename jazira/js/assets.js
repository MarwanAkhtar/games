// Loading: textures, packed binary data and GLB models, with real byte progress.
import {THREE,G} from './core.js';
import {GLTFLoader} from '../lib/GLTFLoader.js';
export const A={tex:{},glb:{},bin:{}};
const base=new URL('../assets/',import.meta.url).href;
export const prog={done:0,total:1,items:0};let report=()=>{};
export const onProgress=f=>report=f;
async function bytes(f){const r=await fetch(base+f);if(!r.ok)throw new Error(f+' '+r.status);if(!r.body){const b=await r.arrayBuffer();prog.done+=b.byteLength;report();return b}
 const rd=r.body.getReader();const ch=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;prog.done+=value.length;report()}
 const o=new Uint8Array(n);let k=0;for(const c of ch){o.set(c,k);k+=c.length}return o.buffer}
async function inflate(u8){const s=new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate'));return new Response(s).arrayBuffer()}
const TY={'<u2':Uint16Array,'<f4':Float32Array,'i1':Int8Array,'u1':Uint8Array};
export async function loadPack(f){const b=await bytes(f);const dv=new DataView(b);const n=dv.getUint32(12,true);const j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n)));const o0=20+n+8;const out={meta:j};
 await Promise.all(j.views.map(async v=>{const a=new TY[v.type](await inflate(new Uint8Array(b,o0+v.off,v.len)));if(v.delta){const w=v.shape[1],h=v.shape[0];for(let i=1;i<h;i++)a[i*w]+=a[(i-1)*w];for(let i=0;i<h;i++)for(let k=1,p=i*w;k<w;k++)a[p+k]+=a[p+k-1]}out[v.name]=Object.assign(a,{info:v})}));return out}
export async function loadBitmap(f,size){const b=await bytes(f);const bl=new Blob([b],{type:f.endsWith('.png')?'image/png':f.endsWith('.jpg')?'image/jpeg':'image/webp'});const o={premultiplyAlpha:'none',colorSpaceConversion:'none',imageOrientation:'none'};
 try{let im=await createImageBitmap(bl,o);if(size&&im.width>size)im=await createImageBitmap(im,{...o,resizeWidth:size,resizeHeight:Math.round(im.height*size/im.width),resizeQuality:'high'});return im}catch{return createImageBitmap(bl)}}
export async function loadTex(name,f,{srgb=false,repeat=true,size=0,aniso=4,flip=false}={}){const im=await loadBitmap(f,size);const t=new THREE.Texture(im);t.flipY=flip;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;A.tex[name]=t;return t}
const L=new GLTFLoader();
export async function loadGLB(name,f){const b=await bytes(f);const g=await L.parseAsync(b,base);A.glb[name]=g;return g}
export const mesh=(g,n)=>{let r;A.glb[g].scene.traverse(o=>{if(!r&&o.isMesh&&o.name===n)r=o});if(!r)console.error('mesh missing',g,n);return r};
// Layered ground textures go straight into a texture array on the GPU.
export async function loadArray(r,files,size,srgb){
 const t=new THREE.DataArrayTexture(null,size,size,files.length);t.format=THREE.RGBAFormat;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.source.dataReady=false;t.needsUpdate=true;
 const ims=await Promise.all(files.map(f=>loadBitmap(f,size)));r.initTexture(t);const g=r.getContext(),p=r.properties.get(t);r.state.activeTexture(g.TEXTURE0);r.state.bindTexture(g.TEXTURE_2D_ARRAY,p.__webglTexture);
 g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);
 ims.forEach((im,i)=>{g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,i,size,size,1,g.RGBA,g.UNSIGNED_BYTE,im);im.close?.()});g.generateMipmap(g.TEXTURE_2D_ARRAY);r.state.unbindTexture();const e=g.getError();if(e)console.warn('array upload',e);return t}
