/* ===== Música original sintetizada (Web Audio). Tres lenguajes:
   - coro a cappella con bajo y percusión vocal (ruleta),
   - armonía cerrada gospel-jazz, acordes de 9ª/11ª/13ª (cadencias y Noche de paz),
   - ambiente de adoración: pads, guitarra con delay de corchea con puntillo, piano (relato y oración).
   Melodías de dominio público: Veni, veni Emmanuel (s. XV) y Noche de paz (Gruber, 1818). ===== */
const SEMI={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11};
function hz(n,tr=0){const m=/^([A-G][#b]?)(-?\d)$/.exec(n);return 440*Math.pow(2,(SEMI[m[1]]+12*(+m[2]+1)+tr-69)/12);}

const AMB=[ /* I – V/3 – vi7 – IVmaj9 – IVmaj9 – I/3 – ii7(11) – Vsus : pad, sub, motivo de guitarra */
  [['D3','A3','E4','F#4'],'D2',['F#5','A5','D6','A5']],
  [['C#3','A3','E4','A4'],'A2',['E5','A5','C#6','A5']],
  [['B2','A3','D4','F#4'],'B2',['F#5','B5','D6','B5']],
  [['G3','B3','D4','A4'],'G2',['D5','A5','B5','A5']],
  [['G3','B3','D4','F#4'],'G2',['B5','A5','F#5','D5']],
  [['F#3','A3','D4','E4'],'D2',['A5','F#5','E5','D5']],
  [['E3','G3','D4','A4'],'E2',['G5','B5','E6','B5']],
  [['A2','E3','D4','E4'],'A2',['E5','A5','D6','C#6']]
];
const GROOVE=[ /* Imaj9 – vi9 – ii9 – V13 | Imaj9 – iii7 – IVmaj9 – V13 */
  ['D2',['F#3','A3','C#4','E4']],['B2',['A3','C#4','D4','F#4']],['E2',['G3','B3','D4','F#4']],['A2',['G3','B3','C#4','F#4']],
  ['D2',['F#3','A3','C#4','E4']],['F#2',['E3','A3','C#4','E4']],['G2',['F#3','A3','B3','D4']],['A2',['G3','B3','C#4','F#4']]
];
/* Noche de paz, escrita en Do y transportada +2 a Re. [nota, corcheas] */
const NP_MEL=[['G4',3],['A4',1],['G4',2],['E4',6],['G4',3],['A4',1],['G4',2],['E4',6],['D5',4],['D5',2],['B4',6],['C5',4],['C5',2],['G4',6],
  ['A4',4],['A4',2],['C5',3],['B4',1],['A4',2],['G4',3],['A4',1],['G4',2],['E4',6],['A4',4],['A4',2],['C5',3],['B4',1],['A4',2],['G4',3],['A4',1],['G4',2],['E4',6],
  ['D5',4],['D5',2],['F5',3],['D5',1],['B4',2],['C5',6],['E5',6],['C5',2],['G4',2],['E4',2],['G4',3],['F4',1],['D4',2],['C4',12]];
const NP_BARS=[['C3',['E3','G3','B3','D4']],['C3',['E3','G3','A3','D4']],['C3',['E3','G3','B3','D4']],['A2',['G3','B3','C4','E4']],
  ['G2',['F3','A3','C4','D4']],['G2',['F3','A3','B3','D4']],['C3',['E3','G3','B3','D4']],['C3',['E3','G3','Bb3','D4']],
  ['F2',['E3','G3','A3','C4']],['F2',['D3','G3','A3','C4']],['E2',['D3','G3','B3','D4']],['A2',['G3','B3','C4','E4']],
  ['F2',['E3','G3','A3','C4']],['D3',['F3','A3','C4','E4']],['G2',['E3','G3','B3','D4']],['C3',['E3','G3','A3','D4']],
  ['G2',['F3','A3','C4','D4']],['G2',['F3','A3','B3','D4']],['C3',['E3','G3','B3','D4']],['A2',['G3','B3','C4','E4']],
  ['G2',['E3','G3','B3','D4']],['G2',['F3','A3','C4','D4']],['C3',['E3','G3','A3','D4']],['C3',['G3','A3','D4','E4']]];
const NP_START=(()=>{let s=0;return NP_MEL.map(([n,d])=>{const r=[n,s,d];s+=d;return r;});})();
const VENI=[
  [['B3','D4','F#4','F#4','F#4','E4','G4','F#4','E4','D4'],null],
  [['E4','F#4','D4','B3','D4','E4','C#4','B3','A3','B3'],['C#4','D4','B3','G3','B3','C#4','A3','G3','F#3','F#3']]
];

const Mus={
  on:true, ctx:null, modo:null, paso:0, next:0, dt:.4167, timer:null, amb0:0,
  boot(ctx){
    if(this.ctx) return true;
    try{const C=window.AudioContext||window.webkitAudioContext; this.ctx=ctx||new C();}catch(e){this.ctx=null;return false;}
    const c=this.ctx;
    this.master=c.createGain(); this.master.gain.value=this.on?1:0;
    const comp=c.createDynamicsCompressor(); comp.threshold.value=-18; comp.ratio.value=3.5; comp.attack.value=.008; comp.release.value=.28;
    comp.connect(this.master); this.master.connect(c.destination); this.dry=comp;
    const len=Math.floor(c.sampleRate*3.2), ir=c.createBuffer(2,len,c.sampleRate);
    for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++){const t=i/len;d[i]=(Math.random()*2-1)*Math.pow(1-t,2.8)*(i<300?i/300:1);}}
    this.rev=c.createConvolver(); this.rev.buffer=ir; const rg=c.createGain(); rg.gain.value=.5; this.rev.connect(rg); rg.connect(comp);
    this.del=c.createDelay(2); this.del.delayTime.value=.625;
    const fb=c.createGain(); fb.gain.value=.4; const dl=c.createBiquadFilter(); dl.type='lowpass'; dl.frequency.value=2400;
    this.del.connect(dl); dl.connect(fb); fb.connect(this.del); const dg=c.createGain(); dg.gain.value=.55; dl.connect(dg); dg.connect(comp); dg.connect(this.rev);
    const nb=c.createBuffer(1,c.sampleRate,c.sampleRate), nd=nb.getChannelData(0); for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1; this.noise=nb;
    return true;
  },
  send(node,dry,rev,del,pan){
    const c=this.ctx; let n=node;
    if(pan&&c.createStereoPanner){const p=c.createStereoPanner(); p.pan.value=pan; n.connect(p); n=p;}
    if(dry){const g=c.createGain(); g.gain.value=dry; n.connect(g); g.connect(this.dry);}
    if(rev){const g=c.createGain(); g.gain.value=rev; n.connect(g); g.connect(this.rev);}
    if(del){const g=c.createGain(); g.gain.value=del; n.connect(g); g.connect(this.del);}
  },
  /* voz: dos sierras con vibrato → formantes de vocal (u, o, a, m) */
  voz(f,t,dur,vol=.05,v='u',pan=0,att=.12){
    const c=this.ctx, F={u:[310,870,2250,1,.4,.05],o:[450,820,2400,1,.5,.07],a:[720,1120,2500,1,.6,.13],m:[260,700,2100,.9,.16,.01]}[v];
    const env=c.createGain(); env.gain.setValueAtTime(0,t); env.gain.linearRampToValueAtTime(vol,t+att); env.gain.setTargetAtTime(0,t+Math.max(att,dur),.09);
    const mix=c.createGain(); mix.gain.value=1;
    for(let i=0;i<3;i++){const b=c.createBiquadFilter(); b.type='bandpass'; b.frequency.value=F[i]; b.Q.value=[3.2,6,8][i]; const g=c.createGain(); g.gain.value=F[3+i]*2.2; mix.connect(b); b.connect(g); g.connect(env);}
    const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=Math.min(900,f*2.2); const lg=c.createGain(); lg.gain.value=.5; mix.connect(lp); lp.connect(lg); lg.connect(env);
    const lfo=c.createOscillator(), ld=c.createGain(); lfo.frequency.value=4.8+Math.random()*.8; ld.gain.setValueAtTime(0,t); ld.gain.linearRampToValueAtTime(dur>.6?9:2,t+Math.min(.5,dur)); lfo.connect(ld);
    const end=t+dur+.7;
    [-6,7].forEach(d=>{const o=c.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(f*.982,t); o.frequency.exponentialRampToValueAtTime(f,t+.06); o.detune.value=d+(Math.random()*4-2); ld.connect(o.detune); const og=c.createGain(); og.gain.value=.5; o.connect(og); og.connect(mix); o.start(t); o.stop(end);});
    lfo.start(t); lfo.stop(end);
    this.send(env,1,.42,0,pan);
  },
  coro(notas,t,dur,vol,v='u',tr=0,att=.12){const n=notas.length; notas.forEach((nt,i)=>this.voz(hz(nt,tr),t+i*.006,dur,vol,v,n>1?(i/(n-1)-.5)*.9:0,att));},
  bajo(f,t,dur,vol=.2){
    const c=this.ctx, env=c.createGain(); env.gain.setValueAtTime(0,t); env.gain.linearRampToValueAtTime(vol,t+.014); env.gain.exponentialRampToValueAtTime(vol*.62,t+.14); env.gain.setTargetAtTime(0,t+dur,.05);
    const s=c.createOscillator(); s.type='sine'; s.frequency.setValueAtTime(f*.9,t); s.frequency.exponentialRampToValueAtTime(f,t+.05);
    const w=c.createOscillator(); w.type='sawtooth'; w.frequency.setValueAtTime(f*.9,t); w.frequency.exponentialRampToValueAtTime(f,t+.05);
    const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=620; lp.Q.value=1.2; const wg=c.createGain(); wg.gain.value=.55;
    s.connect(env); w.connect(lp); lp.connect(wg); wg.connect(env); s.start(t); w.start(t); s.stop(t+dur+.4); w.stop(t+dur+.4);
    this.send(env,1,.08);
  },
  ruido(t,dur,tipo,frec,q,vol,rev=.1){
    const c=this.ctx, src=c.createBufferSource(); src.buffer=this.noise; const fl=c.createBiquadFilter(); fl.type=tipo; fl.frequency.value=frec; fl.Q.value=q;
    const env=c.createGain(); env.gain.setValueAtTime(0,t); env.gain.linearRampToValueAtTime(vol,t+.002); env.gain.exponentialRampToValueAtTime(.0001,t+dur);
    src.connect(fl); fl.connect(env); src.start(t,Math.random()*.5); src.stop(t+dur+.05); this.send(env,1,rev);
  },
  kick(t,vol=.34){const c=this.ctx,o=c.createOscillator(),g=c.createGain(); o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(48,t+.11); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0001,t+.24); o.connect(g); o.start(t); o.stop(t+.3); this.send(g,1,.04); this.ruido(t,.035,'lowpass',420,.7,vol*.35,0);},
  pf(t,vol=.13){this.ruido(t,.13,'bandpass',1900,.8,vol,.22);},
  ts(t,vol=.035){this.ruido(t,.04,'highpass',7000,.7,vol,.05);},
  snap(t,vol=.1){this.ruido(t,.04,'bandpass',2400,3,vol,.5);},
  pad(notas,t,dur,vol=.03){
    const c=this.ctx;
    notas.forEach((nt,i)=>{const f=hz(nt), env=c.createGain(); env.gain.setValueAtTime(0,t); env.gain.linearRampToValueAtTime(vol,t+dur*.38); env.gain.setTargetAtTime(0,t+dur*.8,dur*.22);
      const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.Q.value=.6; lp.frequency.setValueAtTime(480,t); lp.frequency.linearRampToValueAtTime(1500,t+dur*.5); lp.frequency.linearRampToValueAtTime(650,t+dur*1.2);
      [-8,8].forEach(d=>{const o=c.createOscillator(); o.type='sawtooth'; o.frequency.value=f; o.detune.value=d; o.connect(lp); o.start(t); o.stop(t+dur*2);});
      lp.connect(env); this.send(env,.7,.75,0,(i%2?.4:-.4));});
  },
  pluck(f,t,vol=.05){
    const c=this.ctx, env=c.createGain(); env.gain.setValueAtTime(0,t); env.gain.linearRampToValueAtTime(vol,t+.004); env.gain.exponentialRampToValueAtTime(.0001,t+1.1);
    const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(3400,t); lp.frequency.exponentialRampToValueAtTime(900,t+.3);
    ['sawtooth','triangle'].forEach((ty,i)=>{const o=c.createOscillator(); o.type=ty; o.frequency.value=f; o.detune.value=i*5; o.connect(lp); o.start(t); o.stop(t+1.2);});
    lp.connect(env); this.send(env,.75,.35,.75,.2);
  },
  piano(f,t,vol=.06){
    const c=this.ctx, env=c.createGain(); env.gain.setValueAtTime(0,t); env.gain.linearRampToValueAtTime(vol,t+.006); env.gain.exponentialRampToValueAtTime(.0001,t+2.6);
    [[1,'triangle',1],[2,'sine',.3],[3,'sine',.1]].forEach(([m,ty,g])=>{const o=c.createOscillator(), og=c.createGain(); o.type=ty; o.frequency.value=f*m; og.gain.value=g; o.connect(og); og.connect(env); o.start(t); o.stop(t+2.7);});
    this.send(env,.8,.6,.15,-.2);
  },

  /* ---- secuenciador: cada paso es una corchea ---- */
  step(k,t){
    const m=this.modo;
    if(m==='ambiente'||m==='oracion'){
      const suave=m==='oracion', bar=Math.floor(k/8), s=k%8;
      if(k%16===0){const ch=AMB[(k/16+this.amb0)%8]; this.pad(ch[0],t,this.dt*16,suave?.045:.06); this.pad([ch[1]],t,this.dt*16,suave?.06:.08);}
      const ch=AMB[(Math.floor(k/16)+this.amb0)%8];
      if(!suave){
        if(bar%2===0&&(s===0||s===2||s===4||s===6)) this.pluck(hz(ch[2][s/2]),t,.085);
        if(bar%2===1&&s===3) this.pluck(hz(ch[2][1]),t,.065);
        if(bar%4===1&&s===0) this.piano(hz(ch[0][3],12),t,.1);
        if(bar%4===3&&s===4) this.piano(hz(ch[0][2],12),t,.09);
      }else if(k%32===8) this.piano(hz(ch[0][3],12),t,.07);
    }else if(m==='alegre'){
      const bar=Math.floor(k/8)%8, s=k%8, [b,up]=GROOVE[bar], sw=(s%2?this.dt*.14:0), tt=t+sw, nb=GROOVE[(bar+1)%8][0];
      if(s===0){this.kick(tt); this.bajo(hz(b),tt,this.dt*1.5); this.coro(up,tt,this.dt*2.3,.034,'u',0,.05);}
      if(s===3){this.bajo(hz(b),tt,this.dt*.7,.15); this.coro(up,tt,this.dt*.8,.026,'u',0,.03); if(bar%2) this.kick(tt,.2);}
      if(s===4){this.kick(tt,.3); this.bajo(hz(b,7),tt,this.dt*1.3,.17);}
      if(s===5) this.coro(up,tt,this.dt*1.9,.036,'a',0,.04);
      if(s===6) this.bajo(hz(b,bar%4===3?12:0),tt,this.dt*.8,.15);
      if(s===7) this.bajo(hz(nb,-1),tt,this.dt*.7,.12);
      if(s===2||s===6) this.pf(tt);
      if(s%2) this.ts(tt); else if(s===2||s===6) this.snap(tt,.05);
    }else if(m==='final'){
      const TR=2, bar=Math.floor(k/6), s=k%6;
      if(k===0) this.pad(['D3','A3','E4'],t,this.dt*24,.02);
      if(k>0&&k%24===0&&bar<24) this.pad(['D3','A3','E4'],t,this.dt*24,.02);
      if(bar<24){
        const [b,up]=NP_BARS[bar];
        if(s===0){this.bajo(hz(b,TR),t,this.dt*4.6,.17); this.coro(up,t,this.dt*5.6,.03,'u',TR,.25);}
        if(s===3&&bar>3) this.snap(t,.035);
        if(s===5&&bar%4===3&&bar<23) this.bajo(hz(NP_BARS[bar+1][0],TR-1),t,this.dt*.8,.1);
      }
      NP_START.forEach(([n,st,d])=>{if(st===k) this.voz(hz(n,TR),t,d*this.dt-.04,.07,'a',0,.09);});
      if(k===148){this.coro(['F#3','A3','B3','E4','A4'],t,this.dt*8,.03,'a',0,.6); this.pluck(hz('D5'),t,.04); this.pluck(hz('A5'),t+.3,.04); this.pluck(hz('E6'),t+.6,.035);}
      if(k===164){this.amb0=0; this.setModo('ambiente');}
    }
  },
  run(hasta){while(this.next<hasta){this.step(this.paso,this.next); this.paso++; this.next+=this.dt;}},
  setModo(m){
    if(this.modo===m) return; this.modo=m; this.paso=0;
    this.dt={ambiente:.4167,oracion:.5,alegre:.3125,final:.4}[m]||.5;
    if(this.ctx){this.next=this.ctx.currentTime+.12; if(this.del) this.del.delayTime.value=(m==='alegre')?.469:.625;}
  },
  start(){
    if(!this.on) return;
    if(!this.boot()) return;
    if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
    if(!this.timer){this.next=this.ctx.currentTime+.15; this.timer=setInterval(()=>{if(this.on&&this.modo&&this.ctx.state==='running') this.run(this.ctx.currentTime+.4);},90);}
  },
  toggle(){
    this.on=!this.on;
    if(this.on){this.start(); if(this.master) this.master.gain.setTargetAtTime(1,this.ctx.currentTime,.05); if(this.ctx) this.next=this.ctx.currentTime+.15;}
    else if(this.master) this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.05);
    return this.on;
  },
  listo(){return this.on&&this.ctx&&this.ctx.state==='running';},
  /* ---- efectos ---- */
  veni(i){ if(!this.listo()) return; const [mel,arm]=VENI[i%2], t0=this.ctx.currentTime+1.3, q=.62;
    this.coro(['B2','F#3'],t0-.3,q*11,.022,'m',0,.8);
    mel.forEach((n,j)=>{const last=j===mel.length-1; this.voz(hz(n),t0+j*q,last?q*2.6:q*.96,.05,'u',-.1,.1); if(arm) this.voz(hz(arm[j]),t0+j*q,last?q*2.6:q*.96,.036,'u',.3,.1);});
  },
  luz(){ if(!this.listo()) return; const t=this.ctx.currentTime+.05;
    this.bajo(hz('E2'),t,.6,.16); this.coro(['G3','B3','D4','F#4'],t,.62,.04,'u',0,.06);
    this.bajo(hz('A2'),t+.7,.6,.16); this.coro(['G3','Bb3','C#4','F#4'],t+.7,.62,.04,'o',0,.06); this.snap(t+.7,.07);
    this.bajo(hz('D2'),t+1.4,2.2,.18); this.coro(['F#3','A3','B3','E4','A4'],t+1.4,2.6,.042,'a',0,.1);
    ['D5','F#5','A5','E6'].forEach((n,i)=>this.pluck(hz(n),t+1.5+i*.16,.04));
  },
  tick(){ if(this.listo()) this.snap(this.ctx.currentTime+.005,.06); },
  elegido(){ if(!this.listo()) return; const t=this.ctx.currentTime+.03; this.kick(t,.3); this.bajo(hz('D2'),t,1.2,.18); this.coro(['F#3','A3','C#4','E4','A4'],t,1.3,.045,'a',0,.04); this.pluck(hz('A5'),t+.1,.04); this.pluck(hz('D6'),t+.26,.04); }
};
