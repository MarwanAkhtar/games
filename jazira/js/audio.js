// Recorded sounds with distance and direction, plus a sea made from shaped noise.
import {G,clamp,damp,v3} from './core.js';
import {shoreDist,canopy,POI} from './terrain.js';
import {sky} from './sky.js';
let ac,master,buf={},loops={},sea,stream,wet;const base=new URL('../assets/snd/',import.meta.url).href;export const snd={vol:.8,on:false};
const ONE='chop1 chop2 chop3 drink1 drink2 drink3 eat1 eat2 eat3 roar1 roar2 roar3 gull1 gull2 gull3 leaves1 leaves2 leaves3 splash1 splash2 splash3 swing1 swing2 swing3 bird1 bird2 bird3 snap1 grass1 grass2 grass3 sand1 sand2 sand3 wood1 wood2 wood3 build1 build2 build3 rock1 rock2 rock3 hit1 hit2 hit3 slam swim dig thunder page pour heart breath gasp sizzle match flare owl unlock horn hiss cut bubbles paper pop'.split(' '),LO='l_forest l_night l_rain l_wind l_fire'.split(' ');
export async function initAudio(){if(ac)return ac.resume?.();try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch{return}
 master=ac.createGain();master.gain.value=snd.vol;const cp=ac.createDynamicsCompressor();cp.threshold.value=-14;wet=ac.createBiquadFilter();wet.type='lowpass';wet.frequency.value=20000;master.connect(wet);wet.connect(cp);cp.connect(ac.destination);snd.on=true;
 const n=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.045*w)/1.045;d[i]=b*3.2*.75+w*.14}for(let i=0;i<8000;i++){const k=i/8000;d[i]=d[i]*k+d[d.length-8000+i]*(1-k)}
 const nz=(f,q,t='bandpass')=>{const s=ac.createBufferSource();s.buffer=n;s.loop=true;s.loopEnd=5-8000/ac.sampleRate;const fl=ac.createBiquadFilter();fl.type=t;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(master);s.start(0,Math.random()*4);return {g,fl}};
 sea=[nz(420,.5,'lowpass'),nz(1500,.6),nz(3600,.7)];stream=[nz(900,.8),nz(2600,.9)];
 const get=async f=>{try{buf[f]=await ac.decodeAudioData(await (await fetch(base+f+'.mp3')).arrayBuffer())}catch{}};
 await Promise.all([...ONE,...LO].map(get));for(const k of LO)if(buf[k]){const s=ac.createBufferSource();s.buffer=buf[k];s.loop=true;s.loopStart=.05;s.loopEnd=buf[k].duration-.08;const g=ac.createGain();g.gain.value=0;s.connect(g);g.connect(master);s.start();loops[k]=g}}
export function play(k,{v=1,p=null,r=1,vary=.08,max=40,n=0}={}){if(!ac||ac.state!=='running')return;const b=buf[n?k+(1+(Math.random()*n|0)):k];if(!b)return;let g=v,pan=0;if(p){const c=G.cam.position,dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz,(p.y??c.y)-c.y);if(d>max)return;g*=Math.pow(1-d/max,1.6);const a=Math.atan2(dx,dz)-G.cam.rotation.y;pan=clamp(-Math.sin(a+Math.PI)*-.8*Math.min(1,d/3),-1,1)}
 const s=ac.createBufferSource();s.buffer=b;s.playbackRate.value=r*(1+(Math.random()-.5)*2*vary);const q=ac.createGain();q.gain.value=g;s.connect(q);if(ac.createStereoPanner){const w=ac.createStereoPanner();w.pan.value=pan;q.connect(w);w.connect(master)}else q.connect(master);s.start();return s}
export function setVol(v){snd.vol=v;if(master)master.gain.value=v}
export function duck(on){if(ac)on?ac.suspend():ac.resume()}
let sg={};const setg=(k,g,v,dt)=>{sg[k]=damp(sg[k]??0,v,2,dt);g.gain.value=sg[k]};
let bt=5;
export function updateAudio(dt,o={}){if(!ac||ac.state!=='running'||!sea)return;const c=G.cam.position,t=G.t,D=Math.max(0,shoreDist(c.x,c.z)),near=Math.exp(-D/38),w=G.u.uSwell.value,W=G.weather,cn=canopy(c.x,c.z),nt=sky.night;const u=G.u.uUnder.value;
 const a=.5+.5*Math.sin(t*.55),b=.5+.5*Math.sin(t*.55-1.1),e=.5+.5*Math.sin(t*.37+2);setg('s0',sea[0].g,(.10+.20*near)*(.6+.5*a)*Math.sqrt(w),dt);setg('s1',sea[1].g,near*(.05+.30*Math.pow(b,2))*Math.sqrt(w),dt);setg('s2',sea[2].g,near*near*(.02+.16*Math.pow(e*b,1.5)),dt);
 const pd=Math.hypot(c.x-POI.fall[0]-4,c.z-POI.fall[2]),st=Math.exp(-pd/13);setg('r0',stream[0].g,st*.9,dt);setg('r1',stream[1].g,st*.6,dt);
 if(loops.l_forest)setg('f',loops.l_forest,(1-nt)*(.06+.40*cn)*(1-W.rain*.8),dt);if(loops.l_night)setg('n',loops.l_night,nt*(.14+.30*Math.min(1,D/25))*(1-W.rain*.8),dt);if(loops.l_rain)setg('ra',loops.l_rain,W.rain*(o.roof?.4:.75),dt);if(loops.l_wind)setg('w',loops.l_wind,clamp(W.wind-.35)*.8+clamp((c.y-22)/40)*.3,dt);if(loops.l_fire)setg('fi',loops.l_fire,clamp(o.fire||0)*.8,dt);
 wet.frequency.value=damp(wet.frequency.value,u?520:20000,8,dt);
 bt-=dt;if(bt<0){bt=6+Math.random()*12;if(W.rain<.3){if(nt>.6){if(cn>.1)play('owl',{v:.25})}else if(near>.4)play('gull',{n:3,v:.22});else play('bird',{n:3,v:.3})}}}
