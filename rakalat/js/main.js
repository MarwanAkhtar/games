// Start-up: loads the assets, picks a drawing quality, and runs the loop.
import './gfx.js?v=c748479e';
import * as THREE from 'three';
import { loadPeople, preload, setAniso } from './people.js?v=c748479e';
import { loadMoves } from './moves.js?v=c748479e';
import { View, QUALITY } from './view.js?v=c748479e';
import { Stadium, skyTexture } from './stadium.js?v=c748479e';
import { Stage } from './stage.js?v=c748479e';
import { Brain } from './brain.js?v=c748479e';
import { Game } from './game.js?v=c748479e';
import { UI } from './ui.js?v=c748479e';
import { Sound } from './audio.js?v=c748479e';
import { LEDS, CLUBS } from './clubs.js?v=c748479e';

const bar=document.getElementById('lbar'),txt=document.getElementById('ltext'),prog=(p,t)=>{bar.style.width=p*100+'%';if(t)txt.textContent=t};
const ls=(()=>{try{const s=window.localStorage;s.setItem('pk11.t','1');s.removeItem('pk11.t');return s}catch(e){return null}})();
const store={write(){try{const{write,...d}=this;ls?.setItem('pk11.save',JSON.stringify(d))}catch(e){}}}; try{Object.assign(store,JSON.parse(ls?.getItem('pk11.save')||'{}'))}catch(e){}
const opt={hard:'normal',replay:true,q:'auto',...(store.opt||{})};
const query=new URLSearchParams(location.search);
function pickQuality(){ const forced=query.get('q')||(opt.q!=='auto'&&opt.q)||store.autoQ; if(QUALITY[forced])return forced; const m=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer:coarse)').matches; let soft=false; try{const g=document.createElement('canvas').getContext('webgl2'),e=g?.getExtension('WEBGL_debug_renderer_info'),n=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'';soft=/swiftshader|llvmpipe|software/i.test(n)}catch(e){} if(soft)return'low'; return m?'mid':'high'; }
// the pieces that share a mood, what the reflection leaves out, and who moves fast enough to blur
function wire(view,st,stage){ const c=new THREE.Color(),fx=stage.fx; st.onMood=m=>{ view.haze=m.haze; view.shaft=m.shaft; view.bank=c.set(m.L.at(-1).c); view.cut=true; stage.mood(m); }; view.mirHide=[st.pitch,st.blades?.mesh,stage.blobs,fx.bits,fx.splash,fx.motes]; view.actors=()=>stage.humans; view.rigid=()=>[stage.ballM]; }
async function boot(){
  if(!document.createElement('canvas').getContext('webgl2'))throw new Error('webgl');
  prog(.06); const sound=new Sound(); if(opt.mute)sound.on=false; const kits=['gk1','gk2','refy',...CLUBS.map(c=>c.kit)]; let n=0; const step=()=>prog(.1+.5*Math.min(1,++n/14)); await Promise.all([loadPeople().then(step).then(()=>loadMoves()).then(step),sound.load(step),document.fonts.load('800 40px Alexandria','سالم').then(step),document.fonts.load('40px Anton','10').then(step),document.fonts.load('24px Ruqaa','سالم')].map(p=>Promise.resolve(p).catch(e=>console.warn(e)))); prog(.64,'اللاعبين يسخنون');
  setAniso(8); for(const m of['night','eve','dusk'])skyTexture(m); await preload(kits,[0,1,2,3,4,5,6,7,8,9,10,11,12]); prog(.82,'الجمهور يدخل'); await new Promise(r=>setTimeout(r,30));
  const view=new View(document.getElementById('gl'),pickQuality()); view.fx.vig=.42; const st=new Stadium(view.scene,view.q); st.ledDraw(LEDS.map(l=>l[0]),LEDS.map(l=>[l[1],l[2]])); st.screenDraw((x,w,h)=>{x.fillStyle='#07110c';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.textAlign='center';x.font='400 300px Anton';x.fillText('11',w/2,h*.66);x.fillStyle='#ff5a36';x.font='800 76px Alexandria';x.fillText('ركلات الجزاء',w/2,h*.9)});
  const stage=new Stage(view,st); wire(view,st,stage); const brain=new Brain(ls), ui=new UI(); prog(.92); await new Promise(r=>setTimeout(r,30)); const g=new Game({view,st,stage,brain,ui,sound,store,opt,late:true}); ui.bind(g); g.home(); window.__game=g; g.resized=()=>{ if(g.phase==='aim'||g.phase==='run')g.shootCam(); else if(g.phase==='kaim'||g.phase==='krun')g.keepCam(); };
  let last=performance.now(),slow=0,pace=16,gave=0,held=0,steady=!!query.get('q'); const loop=now=>{ requestAnimationFrame(loop); const raw=now-last; last=now; if(document.hidden)return; if(g.phase==='home'&&scrollY>innerHeight*.97)return; const busy=!g.paused&&!window.__hold; if(busy)g.frame(Math.min(Math.max(0,raw)/1000,.05)*(window.__speed||1));
    // slow frames: give up one costly effect at a time. If that changes nothing, the phone itself holds 30 pictures a second, so everything comes back
    if(raw<200&&busy&&!steady){ pace+=(raw-pace)*.05; if(raw>26)slow++; else slow=Math.max(0,slow-.6); if(slow>50){ slow=0; if(gave&&pace>31&&pace<36&&Math.abs(pace-gave)<1.6){ if(++held>1){view.restore();steady=true} } else held=0; if(!steady){ gave=pace; if(!view.lighten()&&opt.q==='auto'&&!store.autoQ&&pace>34){store.autoQ=view.qname==='high'?'mid':'low';store.write();steady=true} } } } };
  g.frame(.016); prog(1); document.body.classList.remove('loading'); requestAnimationFrame(t=>{last=t;loop(t)}); document.addEventListener('visibilitychange',()=>{ last=performance.now(); sound.ctx&&(document.hidden?sound.ctx.suspend():sound.ctx.resume()); });
}
boot().catch(e=>{ console.error(e); prog(1,e.message==='webgl'?'جهازك أو متصفحك ما يدعم الرسم الثلاثي الأبعاد. جرّب متصفح ثاني.':'صار خطأ وإحنا نحمّل اللعبة. حدّث الصفحة وجرّب مرة ثانية.'); });
