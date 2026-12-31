// Stadium sound: looping crowd bed and chant, one-shots, all routed through one master gain.
const FILES=['amb','chant','cheer','boo','ooh','whistle','kick','thud','bar','net','beep','tick','page'];
export class Sound{
  constructor(){ this.b={}; this.on=true; this.vol=.8; this.lv={amb:.35,chant:0,rain:0}; }
  async load(progress){ this.raw={}; await Promise.all(FILES.map(async f=>{ try{ this.raw[f]=await (await fetch(`assets/snd/${f}.mp3`)).arrayBuffer(); }catch(e){} progress?.(); })); }
  start(){ if(this.ctx&&this.ctx.state!=='running')this.ctx.resume?.(); return this.ready??=this.open(); }
  async open(){ // only from a user gesture
    const A=window.AudioContext||window.webkitAudioContext; if(!A)return; try{ this.ctx=new A(); }catch(e){ return; }
    const c=this.ctx; this.out=c.createGain(); this.out.gain.value=this.on?this.vol:0; const k=c.createDynamicsCompressor(); k.threshold.value=-14; k.ratio.value=4; this.out.connect(k); k.connect(c.destination); c.resume?.().catch?.(()=>{});
    await Promise.all(FILES.map(async f=>{ if(this.raw[f])try{ this.b[f]=await c.decodeAudioData(this.raw[f].slice(0)); }catch(e){} })); this.loop('amb',18); this.loop('chant',144/15.6); this.b.rain=this.drops(); this.loop('rain',3.8); this.raw={}; this.done=true; }
  loop(n,T){ if(!this.b[n])return; const c=this.ctx,s=c.createBufferSource(),g=c.createGain(); s.buffer=this.b[n]; s.loop=true; s.loopStart=.08; s.loopEnd=Math.min(this.b[n].duration-.01,.08+T); g.gain.value=0; s.connect(g); g.connect(this.out); s.start(0,.08); this['g_'+n]=g; g.gain.setTargetAtTime(this.lv[n],c.currentTime,.8); }
  // rain on grass and on a roof: soft noise with single drops in it, its end folded into its start so the loop has no seam
  drops(){ const c=this.ctx,r=c.sampleRate,T=4.2,F=.3,n=Math.floor(T*r),b=c.createBuffer(2,n,r); for(let k=0;k<2;k++){ const d=b.getChannelData(k); let lo=0,hi=0,pk=0,m=0; for(let i=0;i<n;i++){ const w=Math.random()*2-1; lo+=(w-lo)*.42; hi+=(lo-hi)*.055; if(Math.random()<90/r){pk=.25+Math.random()*.55;m=.55+Math.random()*.35} pk*=.9945; d[i]=(lo-hi)*.42+(Math.random()*2-1)*pk*pk*m*.5; } const f=Math.floor(F*r),s=Math.floor(.08*r),e=s+Math.floor(3.8*r); for(let i=0;i<f&&e-f+i<n;i++){const u=i/f,a=e-f+i,q=s-f+i; if(q>=0)d[a]=d[a]*(1-u)+d[q]*u} } return b; }
  rain(on){ this.level('rain',(+on||0)*.16,1.2); }
  level(n,v,tc=.7){ this.lv[n]=v; const g=this['g_'+n]; if(g)g.gain.setTargetAtTime(v,this.ctx.currentTime,tc); }
  play(n,v=1,rate=1,pan=0,delay=0){ if(this.ready&&!this.done){ this.ready.then(()=>this.done&&this.play(n,v,rate,pan,delay)); return; } if(!this.ctx||!this.b[n]||!this.on)return; const c=this.ctx,s=c.createBufferSource(),g=c.createGain(); s.buffer=this.b[n]; s.playbackRate.value=rate; g.gain.value=v; let t=g; if(c.createStereoPanner){t=c.createStereoPanner();t.pan.value=Math.max(-1,Math.min(1,pan));g.connect(t)} s.connect(g); t.connect(this.out); s.start(c.currentTime+delay); return s; }
  whistle(kind='short'){ if(kind==='short')this.play('whistle',.8); if(kind==='tap')this.play('whistle',.6,1.03); if(kind==='end')[0,.75,1.5].forEach((d,i)=>this.play('whistle',.8,i===2?.94:1,0,d)); }
  mute(m){ this.on=!m; if(this.out)this.out.gain.setTargetAtTime(m?0:this.vol,this.ctx.currentTime,.05); }
  duck(k){ if(this.out&&this.on)this.out.gain.setTargetAtTime(this.vol*k,this.ctx.currentTime,.25); }
}
