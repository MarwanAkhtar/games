// Start-up, the frame loop, controls for mouse, keyboard and touch, and the home page.
import {THREE,G,TIERS,clamp,damp,lerp,v3,on} from './core.js';
import * as AS from './assets.js';
import {initSky,updateSky,renderPano,sky,skyAfterRender} from './sky.js';
import * as T from './terrain.js';
import {initWater,updateWater} from './water.js';
import {initPost,resize,renderFrame,PU} from './post.js';
import {initFloraTex,buildFlora,updateFlora,FL} from './flora.js';
import {initRockTex,buildRocks} from './rocks.js';
import {initPropTex,initPropMats,PM} from './props.js';
import {initMineTex,initMineMats,linkMats,buildOres,BLOCK} from './mine.js';
import {initFX,updateFX,fires} from './fx.js';
import {loadCreatures,initCreatures,C} from './creatures.js';
import {P,IN,updatePlayer,buildGrid,initHands,addLeftHand} from './player.js';
import * as B from './build.js';
import * as GM from './game.js';
import {initAudio,updateAudio,play,duck,setVol} from './audio.js';
import {makeIcons,icon} from './icons.js';
import {UI,cfg,saveCfg,applyCfg,on_,openBag,close,menu,map,select,hudTick,uiTick} from './ui.js';
import {ITEMS,LEVELS,CRAFT} from './data.js';import {PLANTS} from './flora.js';import {ORES} from './mine.js';
const $=q=>document.querySelector(q),qp=new URLSearchParams(location.search),B_=document.body;
G.touch=G.touch||(navigator.maxTouchPoints>1&&innerWidth<1100);if(G.touch)B_.classList.add('touch');
let auto=null;try{auto=localStorage.getItem('jazira.auto')}catch{}
delete cfg.q0;const qn=qp.get('q')||(cfg.q!=='auto'?cfg.q:auto||(G.touch?'med':'high'));G.q=TIERS[qn]||TIERS.med;applyCfg();setVol(cfg.vol);
// ---------- loading
const bar=$('#bar'),goT=$('#goT'),note=$('#note');let lvl='hard';const step=(p,t)=>{bar.style.width=p*100+'%';if(t)note.textContent=t};const tick=()=>new Promise(r=>setTimeout(r,0));
function fail(e){console.error(e);goT.textContent='ما اشتغلت';note.textContent='المتصفح ما قدر يشغّل الرسم ثلاثي الأبعاد. جرّب تحدّثه أو افتح اللعبة من جهاز ثاني.';throw e}
$('#levels').innerHTML=Object.entries(LEVELS).map(([k,l])=>`<button role="radio" data-l="${k}" aria-checked="${k===lvl}"><b>${l.n}</b><span>${l.d}</span></button>`).join('');$('#levels').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;lvl=b.dataset.l;for(const q of $('#levels').children)q.setAttribute('aria-checked',q===b)});
let r;try{r=new THREE.WebGLRenderer({canvas:$('#c'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:qp.has('shot')})}catch(e){fail(e)}
let shErr=0;r.debug.onShaderError=(gl,p,v,f)=>{shErr++;console.error('shader',gl.getShaderInfoLog(v)||'',gl.getShaderInfoLog(f)||'',gl.getProgramInfoLog(p)||'')};r.info.autoReset=false;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;G.r=r;T.setDigRenderer(r);
const lost=e=>{e.preventDefault();GM.save();note.textContent='الجهاز وقّف الرسم. أعد فتح الصفحة وتكمل من نفس المكان.'};$('#c').addEventListener('webglcontextlost',lost);
AS.onProgress(()=>step(Math.min(.72,AS.prog.done/14.2e6*.72),'يحمّل الجزيرة'));
const ready=(async()=>{const tx=[['noise'],['caustics'],['water1'],['water2'],['foam'],['splat_a',1],['splat_b',1]];
 const first=Promise.all([AS.loadPack('world.glb'),AS.loadPack('clouds.glb'),...tx.map(([k,n])=>AS.loadTex(k,k+'.webp',n?{repeat:false}:{}))]);const rest=Promise.all([initFloraTex(),initRockTex(),initPropTex(),initMineTex(),loadCreatures()]);const [w,cl]=await first;
 G.u.uNoise.value=AS.A.tex.noise;G.u.uCaustic.value=AS.A.tex.caustics;G.u.uSplatA.value=AS.A.tex.splat_a;G.u.uSplatB.value=AS.A.tex.splat_b;T.initHeights(w);const L=['sand','seabed','grass','forest','cliff','moss'];const tc=await AS.loadArray(r,L.map(x=>x+'_c.webp'),G.q.tex,true),tn=await AS.loadArray(r,L.map(x=>x+'_n.webp'),G.q.tex,false),tr=G.q.rmap?await AS.loadArray(r,L.map(x=>x+'_r.webp'),512,false):null;await rest;step(.75,'يزرع الغابة');await tick();
 G.hour=17.1;G.weather.cloud=.30;initSky(r,cl);G.sky=sky;T.buildTerrain(T.groundMaterial(tc,tn,tr));initWater();initPost(r);await tick();buildFlora(r);step(.80);await tick();buildRocks();initPropMats();initMineMats();linkMats();step(.84,'يحط الصخور والخامات');await tick();initFX();buildGrid();buildOres();B.buildPicks();initHands();addLeftHand();initCreatures();GM.dress();step(.88,'يصوّر الأدوات');await tick();
 G.cam.rotation.order='YXZ';resize();homeCam(0);frame(0,true);makeIcons(r);for(const e of document.querySelectorAll('[data-ic]'))e.innerHTML=e.dataset.ic.split(',').map(icon).join('');tiers();step(.94,'آخر اللمسات');await tick();warm();step(1);await tick();
 // a device whose graphics driver refuses one of the heavier shaders gets the lightest level instead of a black screen
 if(shErr&&G.q.name!=='low'&&!qp.has('q')){try{if(localStorage.getItem('jazira.auto')!=='low'){localStorage.setItem('jazira.auto','low');cfg.q='auto';saveCfg();location.reload();await new Promise(()=>{})}}catch{}}})().catch(fail);
function tiers(){const t=[['خشب',1,'من ألواح الأشجار. يكسر الصخور والفحم.'],['حجر',2,'من الصخور. يكسر خام الحديد.'],['حديد',3,'خام مصهور في الفرن. يكسر الذهب والبلور.'],['بلور',4,'من القمة وخلف الشلال. أسرع أدوات وأطولها عمرًا.']];$('#tiers').innerHTML=t.map(([n,i,d])=>`<div class="tier"><b>${n}</b><div class="tset">${icon('axe'+i)+icon('pick'+i)+icon('spear'+i)}</div><p>${d}</p></div>`).join('')}
// everything that can be built is drawn once while loading, so the first wall does not cause a stutter
function warm(){const c=G.cam.position.clone(),y=-40;let i=0;for(const t in BLOCK)B.putVox(4+(i++),y,40,t);for(const k in B.KIND)B.place({k,x:4+(i++)*3,y,z:40,ry:0,stage:k==='signal'||k==='raft'?1:undefined,d:{}});B.drop('log',1,{x:4,y,z:40});C.panther.o.visible=true;G.scene.traverse(o=>{if(o.isMesh&&o.frustumCulled&&o.parent!==G.scene)void 0});for(const id of ['axe1','spear3','pick4']){P.tool=id;for(let q=0;q<20;q++)GM_h(.06)}P.torch=1;for(let q=0;q<8;q++)GM_h(.06);fires.push({x:4,y:1,z:40,s:.5,pow:1});updateFX(.016);renderFrame();skyAfterRender();P.tool=null;P.torch=null;fires.length=0;C.panther.o.visible=false;B.clearWorld();G.cam.position.copy(c)}
import {hands as GM_h} from './player.js';
// ---------- frame
let mode='home',paused=false,last=0,tS=0,avg=16,slow=0,scT=0,adT=0;
const HOME=[{p:[-3.5,2.1,74],a:[-13,1.7,63],h:17.55,d:[.05,.0,-.01]},{p:[21,14.1,-17],a:[6,17.5,-28],h:9.5,d:[-.03,.01,-.02]},{p:[62,3.2,92],a:[10,8,60],h:17.75,d:[-.06,0,0]}];let hs=0,ht=0;
function homeCam(dt){ht+=dt;if(ht>17){ht=0;hs=(hs+1)%HOME.length;G.hour=HOME[hs].h;updateSky(0,true);renderPano(r,1,true);FL.dirty=true}const s=HOME[hs],c=G.cam;if(!ht)G.hour=s.h;c.position.set(s.p[0]+s.d[0]*ht*3,s.p[1]+s.d[1]*ht*3,s.p[2]+s.d[2]*ht*3);const g=T.solid(c.position.x,c.position.z);if(c.position.y<g+1.2)c.position.y=g+1.2;c.up.set(0,1,0);const d=v3(...s.a).sub(c.position);c.rotation.set(Math.atan2(d.y,Math.hypot(d.x,d.z)),Math.atan2(-d.x,-d.z),0);const f=c.aspect<.8?78:62;if(c.fov!==f){c.fov=f;c.updateProjectionMatrix()}G.u.uUnder.value=0;P.hideHands=true}
let shade=1,first=true;
function frame(dt,force){G.dt=dt;G.t+=dt;sky.ct+=dt;G.u.uTime.value=G.t;const c=G.cam,play_=mode==='play'&&!paused;
 if(play_){P.hideHands=false;updatePlayer(dt);GM.step(dt);if(GM.S.end)GM.endCam(dt)}else if(mode==='home'&&dt){homeCam(dt);for(const k of ['fish','crabs'])C[k]?.update(dt,{pos:c.position,vel:v3()});C.gulls?.update(dt)}
 if(window.__nodraw){updateSky(dt);updateFX(dt);return}
 G.u.uLodCam.value.set(c.position.x,3,c.position.z,0);const sh=(1-T.canopy(c.position.x,c.position.z)*.85)*(P.roof&&mode==='play'?.45:1);shade=force?sh:damp(shade,sh,1.6,dt);sky.shade=shade;updateSky(dt,force);if(force&&first){renderPano(r,1,true);first=false}else renderPano(r,G.q.name==='low'?1:P.resting?6:2);T.updateTerrain();updateWater();updateFlora(force);updateFX(dt);r.info.reset();renderFrame();skyAfterRender()}
function loop(t){requestAnimationFrame(loop);if(document.hidden||window.__hold)return;const raw=t-last;last=t;if(paused&&UI.open&&mode==='play'){acc+=raw;if(acc<90)return;acc=0;frame(0);return}const dt=clamp(raw/1000,.001,.05);if(mode==='play'){hudTick();uiTick(dt)}frame(dt);updateAudio(dt,{roof:P.roof&&mode==='play',fire:GM.step.fire||0});adapt(raw)}let acc=0;
// keep it smooth: lower the drawing size first, then switch off the heavy extras, then remember a lighter level for next time
function adapt(raw){if(raw>400||qp.has('fix'))return;avg=avg*.95+raw*.05;adT+=raw;if(adT<1400)return;adT=0;const tgt=G.touch?30:21;if(avg>tgt*1.12){if(G.scale>.62){G.scale=Math.max(.6,G.scale-(avg>tgt*1.8?.16:.08));resize()}else{slow++;if(slow===1&&G.q.planar){G.noMirror=true}else if(slow===2){G.noVol=true;G.mblur=false}else if(slow===4){const o=['low','med','high','ultra'],i=o.indexOf(G.q.name);if(i>0&&cfg.q==='auto')try{localStorage.setItem('jazira.auto',o[i-1])}catch{}}}}else if(avg<tgt*.72&&G.scale<1){G.scale=Math.min(1,G.scale+.05);resize()}}
addEventListener('resize',()=>{if(r)resize()});
// ---------- moving between home and game
function enter(data){GM.endClear();B_.classList.remove('ending');document.activeElement?.blur?.();initAudio();mode='play';B_.classList.remove('home');B_.classList.add('play');$('#hud').hidden=false;scrollTo(0,0);G.cam.fov=72;G.cam.updateProjectionMatrix();GM.start(data?data.lvl:lvl,data);paused=false;P.dead=false;updateSky(0,true);renderPano(r,1,true);if(G.touch){document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.catch?.(()=>{});screen.orientation?.lock?.('landscape')?.catch?.(()=>{})}else lock()}
function home(){GM.endClear();B_.classList.remove('ending');mode='home';paused=false;B_.classList.add('home');B_.classList.remove('play');$('#hud').hidden=true;document.exitPointerLock?.();if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});ht=99;G.weather.rain=0;G.u.uRain.value=0;G.u.uWet.value=0;G.weather.cloud=.3;G.weather.storm=0;G.u.uFlash.value=0;G.u.uSwell.value=1;fires.length=0;for(const k of ['uHurt','uCold','uDrops','uSleep'])PU[k].value=0;PU.sat=1;G.cam.rotation.z=0;B.showGhost(null,null);C.panther.o.visible=false;cont()}
function cont(){const s=GM.peek(),b=$('#cont');b.hidden=!s;if(s)b.textContent='كمّل رحلتك، يوم '+s.day;goT.textContent=s?'رحلة جديدة':'ابدأ الرحلة'}
on_.quit=home;on_.reload=()=>{try{location.reload()}catch{}};on_.open=()=>{paused=UI.open==='menu'||UI.open==='page'||UI.open==='end';clearIn();document.exitPointerLock?.()};on_.close=()=>{paused=false;if(!G.touch&&mode==='play')lock()};
$('#go').addEventListener('click',()=>enter(null));$('#cont').addEventListener('click',()=>{const s=GM.peek();if(s)enter(s)});
const hot=window.claude?.hot;if(hot?.ready)await new Promise(ok=>{setTimeout(ok,1500);try{hot.ready(d=>{if(d?.save&&!GM.peek())try{localStorage.setItem('jazira.save.v1',d.save)}catch{}ok()})}catch{ok()}});try{hot?.snapshot(()=>({save:mode==='play'?GM.dump():null}))}catch{}
await ready;$('#go').disabled=false;note.textContent='كل شيء جاهز.';$('#load').hidden=true;cont();mode='home';requestAnimationFrame(t=>{last=t;loop(t)});document.title='جزيرة النجاة';window.__hold=qp.has('hold');window.__ready=true;if(qp.has('shot'))Object.assign(window,{G,P,IN,GM,B,T,UI,sky,C,frame,enter,home,ITEMS,setMode:m=>{mode=m},setPaused:v=>{paused=v},hudTick,uiTick,select,openBag,close,menu,map,isPaused:()=>paused,updateS:()=>{updateSky(0,true);renderPano(r,1,true)},act0:()=>{document.querySelector('#modal [data-a=again]')?.click()},__upd:dt=>{updateSky(dt);updatePlayer(dt);GM.step(dt);if(GM.S.end)GM.endCam(dt);updateFX(dt)},FX:fires,PLANTS,ORES,CR:CRAFT});
// ---------- controls
function clearIn(){IN.x=IN.y=0;IN.atk=IN.jump=IN.sprint=IN.crouch=IN.down=false;keys.clear();jid=lid=null;$('#joy i').style.transform=''}
let locked=false,noLock=false;function lock(){if(G.touch||noLock)return;try{const p=$('#c').requestPointerLock?.({unadjustedMovement:false});p?.catch?.(()=>{noLock=true})}catch{noLock=true}setTimeout(()=>{if(!document.pointerLockElement&&!UI.open)noLock=noLock||!document.pointerLockElement&&lockTry++>1},600)}let lockTry=0;
document.addEventListener('pointerlockchange',()=>{const l=!!document.pointerLockElement;if(locked&&!l&&mode==='play'&&!UI.open&&!P.dead&&!GM.S.end)menu();locked=l;if(l)noLock=false});document.addEventListener('pointerlockerror',()=>{noLock=true});
const keys=new Set();const KEY={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};const mv=()=>{IN.x=(keys.has('r')?1:0)-(keys.has('l')?1:0);IN.y=(keys.has('f')?1:0)-(keys.has('b')?1:0)};
addEventListener('keydown',e=>{if(mode!=='play')return;const k=e.code;if(UI.open){if(['Escape','KeyE','Tab'].includes(k)&&!['dead','end'].includes(UI.open)){e.preventDefault();close()}return}if(KEY[k]){keys.add(KEY[k]);mv();e.preventDefault();return}if(e.repeat)return;if(P.resting){GM.wake();return}
 if(k==='Space'){IN.jump=true;e.preventDefault()}else if(k.startsWith('Shift'))IN.sprint=true;else if(k==='KeyC'){IN.crouch=true;IN.down=true}else if(k==='KeyE'||k==='Tab'){e.preventDefault();openBag()}else if(k==='KeyF')GM.use(GM.target);else if(k==='KeyR')B.rotatePlace();else if(k==='KeyT')GM.toggleTorch();else if(k==='KeyQ')GM.throwSlot(GM.S.sel,e.shiftKey);else if(k==='KeyM')map();else if(k==='Escape'||k==='KeyP')menu();else if(/^Digit[1-9]$/.test(k))select(+k[5]-1)});
addEventListener('keyup',e=>{const k=e.code;if(KEY[k]){keys.delete(KEY[k]);mv()}else if(k==='Space')IN.jump=false;else if(k.startsWith('Shift'))IN.sprint=false;else if(k==='KeyC'){IN.crouch=false;IN.down=false}});
addEventListener('blur',()=>clearIn());addEventListener('wheel',e=>{if(mode==='play'&&!UI.open)select(GM.S.sel+(e.deltaY>0?1:-1))},{passive:true});addEventListener('contextmenu',e=>{if(mode==='play')e.preventDefault()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='play'){GM.save();if(!UI.open&&!P.dead)menu()}duck(true)}else{duck(false);last=performance.now()}});addEventListener('pagehide',()=>{if(mode==='play')GM.save()});
const hud=$('#hud');document.addEventListener('mousemove',e=>{if(locked&&mode==='play'&&!UI.open){const k=.0022*cfg.sens;IN.lx+=clamp(e.movementX,-180,180)*k;IN.ly+=clamp(e.movementY,-180,180)*k}});
document.addEventListener('mousedown',e=>{if(mode!=='play'||UI.open||G.touch)return;if(P.resting){GM.wake();return}if(!locked&&!noLock){if(e.target.closest('button,.slot'))return;lock();return}if(locked){if(e.button===0)IN.atk=true;else if(e.button===2)GM.use(GM.target)}});document.addEventListener('mouseup',e=>{if(e.button===0&&locked)IN.atk=false});
// touch, and drag-to-look where the pointer cannot be captured
let jid=null,lid=null,jx=0,jy=0,lx=0,ly=0,lt=0,moved=0,holdT=0;const joy=$('#joy'),cv=$('#c');
cv.addEventListener('pointerdown',e=>{if(mode!=='play'||UI.open)return;if(e.pointerType==='mouse'&&!noLock)return;if(P.resting){GM.wake();return}try{cv.setPointerCapture(e.pointerId)}catch{}if(e.pointerType==='mouse'&&e.button===2){GM.use(GM.target);return}
 if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.42&&jid===null){jid=e.pointerId;jx=e.clientX;jy=e.clientY;const b=joy.parentElement.getBoundingClientRect();joy.style.left=jx-b.left-56+'px';joy.style.top=jy-b.top-56+'px';joy.style.bottom='auto';joy.style.opacity=1}else if(lid===null){lid=e.pointerId;lx=e.clientX;ly=e.clientY;lt=performance.now();moved=0;clearTimeout(holdT);holdT=setTimeout(()=>{if(lid!==null&&moved<12)IN.atk=true},260)}});
cv.addEventListener('pointermove',e=>{if(e.pointerId===jid){let x=(e.clientX-jx)/46,y=(e.clientY-jy)/46;const l=Math.hypot(x,y);IN.sprint=l>1.25;if(l>1){x/=l;y/=l}IN.x=x;IN.y=-y;joy.firstElementChild.style.transform=`translate(${x*34}px,${y*34}px)`}else if(e.pointerId===lid){const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);const k=.0052*cfg.sens;IN.lx+=dx*k;IN.ly+=dy*k}});
const up=e=>{if(e.pointerId===jid){jid=null;IN.x=IN.y=0;IN.sprint=false;joy.firstElementChild.style.transform='';joy.style.cssText=''}else if(e.pointerId===lid){lid=null;clearTimeout(holdT);const q=IN.atk;IN.atk=false;if(!q&&moved<12&&performance.now()-lt<260&&e.type==='pointerup')GM.use(GM.target)}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
const btn=(id,d,u)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch{}d()});if(u)for(const t of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,u)};
btn('#bAtk',()=>{IN.atk=true},()=>{IN.atk=false});btn('#bUse',()=>GM.use(GM.target));btn('#bJump',()=>{IN.jump=true},()=>{IN.jump=false});btn('#bDown',()=>{IN.down=true},()=>{IN.down=false});btn('#bTorch',()=>GM.toggleTorch());btn('#bRot',()=>B.rotatePlace());btn('#bBag',()=>openBag());btn('#bPause',()=>menu());
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('dblclick',e=>{if(mode==='play')e.preventDefault()},{passive:false});
