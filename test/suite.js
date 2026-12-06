/* Batería completa contra el servidor real (server.js): datos, escenas, audio, partidas en un dispositivo (1, 2, 5 y 14 personas),
   varios dispositivos con almacén simulado (el contrato del artefacto de Claude), idiomas, y sincronización real por el servidor.
   Uso: npm test   ·   requiere Playwright (npm i --no-save playwright && npx playwright install chromium).
   Variables opcionales: PW (ruta al módulo playwright), CHROME (ruta a un Chrome/Chromium ya instalado), PUERTO. */
const {chromium}=require(process.env.PW||'playwright'); const fs=require('fs'), http=require('http'), path=require('path'), {spawn,execFileSync}=require('child_process');
let ok=0, ko=0; const fallos=[];
const t=(c,m,extra)=>{ if(c){ok++;} else {ko++; fallos.push(m+(extra!==undefined?' → '+JSON.stringify(extra):'')); console.log('  ✗ '+m, extra!==undefined?JSON.stringify(extra).slice(0,300):'');} };
const sec=n=>console.log('\n== '+n);
const PUERTO=process.env.PUERTO||'8766', ORIGEN='http://127.0.0.1:'+PUERTO, RAIZ=path.resolve(__dirname,'..');
const pide=(ruta,opt={})=>new Promise(res=>{ const r=http.request(ORIGEN+ruta,{method:opt.method||'GET',headers:opt.headers||{}},q=>{ const c=[]; q.on('data',x=>c.push(x)); q.on('end',()=>res({status:q.statusCode,headers:q.headers,body:Buffer.concat(c).toString('utf8')})); }); r.on('error',()=>res({status:0,headers:{},body:''})); if(opt.body!==undefined) r.write(opt.body); r.end(); });
let proc=null;
async function arranca(){ proc=spawn(process.execPath,[path.join(RAIZ,'server.js')],{env:{...process.env,PORT:PUERTO,POSTHOG_PROJECT_TOKEN:'',POSTHOG_HOST:''},stdio:'ignore'}); for(let i=0;i<60;i++){ if((await pide('/health')).status===200) return; await new Promise(r=>setTimeout(r,100)); } throw new Error('el servidor no arranca'); }
async function para(){ if(!proc) return; const p=proc; proc=null; await new Promise(r=>{ p.on('exit',r); p.kill('SIGTERM'); }); }
const URL=ORIGEN+'/index.html';
/* almacén compartido simulado, con la misma forma que la capacidad db: set reemplaza, update mezcla objetos, el eco llega a todos */
function Sala(){ let store=null; const pages=new Set();
  const merge=(a,b)=>{for(const k in b){ if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])) merge(a[k],b[k]); else a[k]=b[k]; } return a;};
  const push=async()=>{const j=JSON.stringify(store); for(const p of pages){ if(!p.isClosed()) p.evaluate(j=>window.__dbPush&&window.__dbPush(j),j).catch(()=>{}); }};
  return { get store(){return store;}, pages,
    async attach(page,{role='interact',owner=false,delay=40,noDb=false}={}){
      pages.add(page);
      await page.exposeFunction('__dbWrite',async(kind,json)=>{ await new Promise(r=>setTimeout(r,delay)); const d=JSON.parse(json); if(kind==='set') store=d; else { if(!store) return 'noexiste'; merge(store,d);} push(); return 'ok'; });
      await page.exposeFunction('__dbRead',()=>JSON.stringify(store));
      await page.addInitScript(({role,owner,noDb})=>{
        let cache=null; const subs=[]; const uid='u'+Math.random().toString(36).slice(2,8);
        const snap=()=>({id:'actual',exists:!!cache,data:()=>cache?JSON.parse(JSON.stringify(cache)):undefined,metadata:{fromCache:false,hasPendingWrites:false}});
        window.__dbPush=j=>{cache=JSON.parse(j); subs.forEach(f=>f(snap()));};
        window.__rol=role;
        const doc={ onSnapshot(n){subs.push(n); window.__dbRead().then(j=>{cache=JSON.parse(j); n(snap());}); return()=>{};},
          async set(d){ if(window.__rol==='view') throw {code:'invalid_argument'}; await window.__dbWrite('set',JSON.stringify(d)); },
          async update(p){ if(window.__rol==='view') throw {code:'invalid_argument'}; const r=await window.__dbWrite('update',JSON.stringify(p)); if(r==='noexiste') throw {code:'invalid_argument'}; } };
        window.claude={use:async n=>{ await new Promise(r=>setTimeout(r,120)); if(noDb) return null; if(n==='db') return {doc:()=>doc}; if(n==='user') return {id:async()=>uid,can:async()=>role==='view'?false:role==='nose'?null:true,isOwner:async()=>owner}; return null; }};
      },{role,owner,noDb});
    } };
}
(async()=>{
  await arranca();
  const chrome=process.env.CHROME||(fs.existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined);
  const b=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const errs=[]; let reinicio=false;
  const nueva=async(opt={})=>{ const ctx=await b.newContext({viewport:opt.vp||{width:390,height:844},reducedMotion:opt.reduced?'reduce':'no-preference',locale:opt.locale||'es-ES'}); const p=await ctx.newPage(); p.on('console',m=>{ if(m.type()!=='error') return; if(opt.real&&reinicio&&/net::ERR_/.test(m.text())) return; /* cortes esperados mientras el servidor se reinicia */ errs.push((opt.n||'p')+' console: '+m.text()); }); p.on('pageerror',e=>errs.push((opt.n||'p')+' pageerror: '+e.message)); if(opt.rapido!==false) await p.addInitScript(()=>{window.__RAPIDO=true;}); if(opt.sala) await opt.sala.attach(p,opt); if(!opt.real) await ctx.route('**/health',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true,"sync":false}'})); /* como en un alojamiento sin sincronización: un solo dispositivo */ if(!opt.sinIr) await p.goto(opt.url||URL); return p; };
  const has=(p,a)=>p.$(`[data-act="${a}"]`), w=(p,ms)=>p.waitForTimeout(ms);
  const txt=async(p,sel)=>{const e=await p.$(sel); return e?(await e.textContent()).trim().replace(/\s+/g,' '):null;};
  const iguales=async(ps,sel,m)=>{const v=[]; for(const p of ps) v.push(await txt(p,sel)); t(v.every(x=>x!==null&&x===v[0]),'todos ven lo mismo: '+m,v); return v[0];};
  const noDesborda=async(p,m)=>t(!(await p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1)),'sin desbordamiento horizontal: '+m);

  /* ---------- 1. Datos ---------- */
  sec('1. Datos y plan de estaciones');
  { const p=await nueva({n:'datos'});
    const r=await p.evaluate(()=>{ const out={planes:[],campos:[],etiquetas:[],largos:[]};
      for(let n=1;n<=14;n++){const pl=planPara(n); out.planes.push({n,len:pl.length,ult:pl[pl.length-1],orden:pl.every((id,i)=>i===0||ORDEN.indexOf(pl[i-1])<ORDEN.indexOf(id)),unicos:new Set(pl).size===pl.length});}
      out.p0=planPara(0).length; out.p20=planPara(20).length;
      const req=['titulo','corto','ref','donde','cuando','idea','beats','palabra','card','gesto']; out.preg=[]; out.pal=[];
      for(const id of ORDEN){const s=EST[id]; for(const k of req) if(!s||!s[k]||(typeof s[k]==='string'&&!s[k].trim())) out.campos.push(id+'.'+k);
        { const c=s.card||{}, pp=c.p||[]; if(!c.t||pp.length!==3||(pp[1].match(/¿/g)||[]).length!==1||!pp[1].trim().endsWith('?')||/\?/.test(pp[0]+pp[2])||!/juntos/.test(pp[2])||!/gracias|[Aa]grad|gratitud/.test(pp[2])||pp.some(x=>x.length<80||x.length>340)) out.preg.push(id+'.card'); }
        if(!s.palabra||s.palabra.length!==3||s.palabra[0].length>130||!/^https:\/\/www\.conferenciaepiscopal\.es\/biblia\/[a-z0-9-]+\/#cap\d+$/.test(s.palabra[2])) out.pal.push(id);
        if(!ESCENAS[id]) out.campos.push(id+'.escena'); if(!CAM[id]) out.campos.push(id+'.cam'); if(s.beats.length<4||s.beats.length>5) out.campos.push(id+'.beats#');
        if((CAM[id]||'').split(';').length!==s.beats.length) out.campos.push(id+'.cam#');
        const todo=JSON.stringify(s); for(const pal of ['Ignacio','Ubuntu','Francisco','undefined','NaN']) if(todo.includes(pal)) out.etiquetas.push(id+':'+pal);
        for(const bt of s.beats){ if(bt.length>260) out.largos.push(id); const a=(bt.match(/«/g)||[]).length,c=(bt.match(/»/g)||[]).length; if(a!==c) out.largos.push(id+':comillas'); } }
      out.prio=[...PRIORIDAD].sort().join()===[...ORDEN].sort().join();
      return out; });
    for(const pl of r.planes) t(pl.len===pl.n&&pl.ult==='nacimiento'&&pl.orden&&pl.unicos,`plan para ${pl.n}: ${pl.n} estaciones, en orden y acaba en Belén`,pl);
    { const q=await p.evaluate(()=>{ const out={n:PAPAS.length,f:PAPAS.filter(x=>x.a==='f').length,l:PAPAS.filter(x=>x.a==='l').length,adviento:PAPAS.filter(x=>x.k!=='noche'&&x.d.slice(5)>='11-27'&&x.d.slice(5)<='12-24').length,sinEstacion:ORDEN.filter(e=>!PAPAS.some(x=>x.e===e)),mal:[],urls:new Set(PAPAS.map(x=>x.a+x.u)).size,textos:new Set(PAPAS.map(x=>x.es)).size};
        const pal=s=>(s.match(/[\p{L}\p{N}][\p{L}\p{N}’'-]*/gu)||[]).length;
        PAPAS.forEach((x,i)=>{ if(!ORDEN.includes(x.e)) out.mal.push(i+':estación'); if(!['f','l'].includes(x.a)||!UI.es['pk_'+x.k]||!/^20\d\d-\d\d-\d\d$/.test(x.d)||isNaN(new Date(x.d+'T12:00:00'))) out.mal.push(i+':ficha'); if(!/^[a-z_]+\/[A-Za-z0-9_\/.-]+\.html$/.test(x.u)||!x.u.includes(x.d.replace(/-/g,''))) out.mal.push(i+':ruta');
          if((x.a==='l')!==(x.d>='2025-05-08')) out.mal.push(i+':papa y fecha no cuadran');
          for(const l of LANGS){ const s=x[l]; if(s===undefined&&['en','de','fr'].includes(l)){ (out.faltan=out.faltan||[]).push(i+l); if(papaLang(x,l)!=='it') out.mal.push(i+l+':respaldo'); continue; } if(typeof s!=='string'||pal(s)<3||pal(s)>14||/[<>]|undefined/.test(s)||s!==s.trim()||papaLang(x,l)!==l) out.mal.push(i+l+':texto '+pal(s||'')); if(!/^https:\/\/www\.vatican\.va\/content\/(francesco|leo-xiv)\/(es|pt|it|en|de|fr)\/.+\.html$/.test(papaURL(x,l))) out.mal.push(i+l+':url'); } });
        /* elegir sin repetir: un dispositivo recorre todas antes de repetir, y evita las que otros ya vieron */
        const guarda=localStorage.getItem('camino-belen-v2-papas'), S0=S; localStorage.removeItem('camino-belen-v2-papas'); S=NUEVO(); const serie=[]; for(let k=0;k<PAPAS.length;k++){ const i=eligePapa(); serie.push(i); S.papa=i; marcaPapa(); } out.sinRepetir=new Set(serie).size===PAPAS.length; out.trasVuelta=Number.isInteger(eligePapa())&&vistasPapa().length===0;
        const otros=[...PAPAS.keys()].filter(i=>i%2===0); localStorage.setItem('camino-belen-v2-papas',JSON.stringify([1,3])); S=NUEVO(); S.vis={otro:{l:otros},roto:{l:'x'},raro:null,fuera:{l:[-1,999,'a',1.5]}}; out.evita=Array.from({length:60},()=>eligePapa()).every(i=>!otros.includes(i)&&i!==1&&i!==3);
        S.vis={todos:{l:[...PAPAS.keys()]}}; out.agotadas=Array.from({length:40},()=>eligePapa()).every(i=>i!==1&&i!==3);
        localStorage.removeItem('camino-belen-v2-papas'); S=NUEVO(); S.plan=['isaias','posada','nacimiento']; const delPlan=PAPAS.filter(x=>S.plan.includes(x.e)).length, serie2=[]; for(let k=0;k<PAPAS.length;k++){ const i=eligePapa(); serie2.push(i); S.papa=i; marcaPapa(); }
        out.primeroLoVivido=delPlan>=10&&serie2.slice(0,delPlan).every(i=>S.plan.includes(PAPAS[i].e))&&serie2.slice(delPlan).every(i=>!S.plan.includes(PAPAS[i].e))&&new Set(serie2).size===PAPAS.length;
        S=NUEVO(); S.id='123'; const a=papaActual(); S.papa=999; const b=papaActual(); S.papa='x'; out.respaldo=a===b&&b===papaActual()&&Number.isInteger(a)&&a>=0&&a<PAPAS.length;
        { const ll=langLocal; langLocal='fr'; localStorage.removeItem('camino-belen-v2-papas'); S=NUEVO(); out.sinFr=PAPAS.filter(x=>!x.fr).length; out.prefIdioma=Array.from({length:200},()=>eligePapa()).every(i=>!!PAPAS[i].fr); langLocal=ll; }
        if(guarda===null) localStorage.removeItem('camino-belen-v2-papas'); else localStorage.setItem('camino-belen-v2-papas',guarda); S=S0; return out; });
      t(q.n>=30&&q.f>=20&&q.l>=5,'al menos 30 reflexiones, de Francisco y de León XIV',[q.n,q.f,q.l]); t(q.adviento>=12,'hay reflexiones del tiempo de Adviento, no solo de Navidad',q.adviento); t(q.sinEstacion.length===0,'todas las estaciones del camino tienen alguna reflexión unida a ellas',q.sinEstacion); t(q.primeroLoVivido,'primero salen las reflexiones unidas a las estaciones que el grupo recorrió'); t(q.mal.length===0,'cada reflexión tiene papa, tipo, fecha, ruta y texto breve (3 a 14 palabras) en sus idiomas',q.mal.slice(0,8)); t((q.faltan||[]).length<=2,'las reflexiones están en los seis idiomas (como mucho dos sin versión oficial, que salen en el original italiano)',q.faltan); t(q.prefIdioma,'se prefiere una reflexión que exista en el idioma de la sesión',q.sinFr); t(q.urls===q.n&&q.textos===q.n,'una sola frase por documento, sin repetidas',[q.urls,q.textos]);
      t(q.sinRepetir&&q.trasVuelta,'un dispositivo recorre todas las reflexiones antes de repetir ninguna'); t(q.evita,'la elección evita las que ya vieron los demás dispositivos de la sesión (y tolera datos rotos)'); t(q.agotadas,'si la sesión ya las vio todas, al menos es nueva para quien elige'); t(q.respaldo,'una partida antigua sin reflexión elegida muestra siempre la misma'); }
    t(r.p0===1&&r.p20===14,'plan acotado entre 1 y 14',[r.p0,r.p20]); t(r.prio,'PRIORIDAD y ORDEN contienen las mismas 14 estaciones');
    t(r.campos.length===0,'todas las estaciones tienen todos los campos, escena y cámara',r.campos);
    t(r.etiquetas.length===0,'las estaciones no nombran las fuentes ni contienen "undefined"',r.etiquetas);
    t(r.largos.length===0,'relatos de longitud razonable y comillas equilibradas',r.largos);
    t(r.preg.length===0,'cada estación tiene un único card: historia, una sola pregunta y un cierre que agradece y camina «juntos»',r.preg);
    t(r.pal.length===0,'cada estación tiene un versículo breve con enlace al pasaje en la Biblia de la CEE',r.pal);

    /* ---------- 2. Escenas ---------- */
    sec('2. Escenas en todos sus tiempos');
    const e=await p.evaluate(()=>{ const out={malas:[],sinCam:[],vacias:[]}; const host=document.createElement('div'); host.style.cssText='width:800px;position:absolute;left:-9999px'; document.body.appendChild(host);
      for(const id of Object.keys(ESCENAS)){ const svg=escena(id, id==='final'?nombresCielo(['A','<b>x</b>','C']):''); if(/undefined|NaN|null,/.test(svg)) out.malas.push(id);
        host.innerHTML='<div class="retablo abierto" style="width:800px">'+svg+'</div>'; const r=host.firstChild; const nb=EST[id]?EST[id].beats.length:1;
        if(host.querySelectorAll('svg.escena').length!==1||host.querySelector('parsererror')) out.malas.push(id+':svg');
        if(host.querySelector('svg.escena b')) out.malas.push(id+':inyeccion');
        for(let bt=1;bt<=nb;bt++){ setBeat(r,bt); const vis=[...host.querySelectorAll('.fig')].filter(f=>{let n=f; while(n&&n!==host){ if(n.classList&&n.classList.contains('ap')&&!n.classList.contains('on')) return false; n=n.parentNode;} return true;}).length; if(EST[id]&&vis===0) out.vacias.push(id+'@'+bt);
          const cam=host.querySelector('.cam'); if(CAM[id]&&!/translate\(.+\) scale\(/.test(cam.style.transform)) out.sinCam.push(id+'@'+bt);
          const m=/translate\((-?[\d.]+)px, ?(-?[\d.]+)px\) scale\(([\d.]+)\)/.exec(cam.style.transform||''); if(m){const [,tx,ty,sc]=m.map(Number); if(tx>0.01||ty>0.01||tx<800-800*sc-0.01||ty<500-500*sc-0.01) out.sinCam.push(id+'@'+bt+':fuera');} } }
      host.remove(); return out; });
    t(e.malas.length===0,'las 16 escenas generan SVG válido y escapan los nombres',e.malas);
    t(e.vacias.length===0,'en cada tiempo de cada estación hay personajes visibles',e.vacias);
    t(e.sinCam.length===0,'la cámara encuadra dentro de la escena en todos los tiempos',e.sinCam);

    /* ---------- 3. Música ---------- */
    sec('3. Música (render fuera de línea)');
    const a=await p.evaluate(async()=>{ const out={};
      for(const modo of ['ambiente','oracion','alegre','final']){ const secs=modo==='final'?72:16, sr=22050, oc=new OfflineAudioContext(2,sr*secs,sr);
        Mus.ctx=null; Mus.on=true; Mus.boot(oc); Mus.modo=null; Mus.setModo(modo); Mus.next=.1; let err=null; try{Mus.run(secs-1);}catch(x){err=String(x);} const buf=await oc.startRendering(), d=buf.getChannelData(0); let pk=0,sq=0,nan=0; for(let i=0;i<d.length;i++){const v=d[i]; if(v!==v)nan++; const m=Math.abs(v); if(m>pk)pk=m; sq+=v*v;} out[modo]={pk:+pk.toFixed(3),rms:+Math.sqrt(sq/d.length).toFixed(4),nan,err,modoFin:Mus.modo}; }
      const oc=new OfflineAudioContext(2,22050*14,22050); Mus.ctx=null; Mus.boot(oc); const l=Mus.listo; Mus.listo=()=>true; let err=null; try{Mus.luz(); Mus.veni(0); Mus.veni(1); Mus.elegido(); Mus.tick();}catch(x){err=String(x);} Mus.listo=l;
      const buf=await oc.startRendering(), d=buf.getChannelData(0); let pk=0; for(let i=0;i<d.length;i++){const m=Math.abs(d[i]); if(m>pk)pk=m;} out.efectos={pk:+pk.toFixed(3),rms:1,nan:0,err};
      const mel=NP_MEL.reduce((s,x)=>s+x[1],0); out.compases=[mel,NP_BARS.length*6]; Mus.ctx=null; Mus.timer=null; Mus.modo=null; return out; });
    for(const k of ['ambiente','oracion','alegre','final','efectos']) t(!a[k].err&&a[k].nan===0&&a[k].pk>0.03&&a[k].pk<0.98&&a[k].rms>0.005,`audio "${k}" suena, sin errores ni saturación`,a[k]);
    t(a.compases[0]===a.compases[1],'«Noche de paz»: la melodía dura exactamente 24 compases',a.compases);
    t(a.final.modoFin==='ambiente','tras «Noche de paz» vuelve la música ambiente',a.final.modoFin);
    await p.context().close(); }

  /* ---------- 4. Partidas completas en un solo dispositivo ---------- */
  async function partidaSolo(nombresJ,modo,vp){
    const N=nombresJ.length, p=await nueva({n:'solo'+N,vp});
    await w(p,400); t(!!(await has(p,'crear')),`[${N}] inicio con botón para empezar`);
    await p.click('[data-act="crear"]');
    for(const n of nombresJ){ await p.fill('#in-nombre',n); await p.press('#in-nombre','Enter'); }
    t(!(await p.$('.ritmo')),`[${N}] ya no hay selector de ritmo`);
    t((await p.$$('.nombres li:not(.vacio)')).length===N,`[${N}] ${N} nombres apuntados`);
    t((await p.$$('.plan li')).length===N,`[${N}] el plan muestra ${N} estaciones`);
    await noDesborda(p,`inscripción [${N}]`);
    await p.click('[data-act="a-umbral"]'); await p.click('[data-act="salir"]');
    const plan=await p.evaluate(()=>S.plan), guias=[];
    for(let k=0;k<N;k++){
      t((await p.$$('.rueda svg.disco text')).length===N-k,`[${N}] ruleta ${k+1}: quedan ${N-k} nombres`);
      t((await p.$$('.camino .hecha')).length===k,`[${N}] camino: ${k} luces encendidas`);
      await p.click('[data-act="girar"]'); await p.waitForSelector('[data-act="abrir"]',{timeout:8000});
      const g=await txt(p,'.elegido .nombre'); guias.push(g);
      await p.click('[data-act="abrir"]');
      const st=await p.evaluate(()=>({id:S.plan[S.hechos.length],e:estActual()}));
      t(st.id===plan[k],`[${N}] estación ${k+1} es ${plan[k]}`,st.id);
      t((await txt(p,'.cab h2'))===st.e.titulo,`[${N}] título de ${st.id}`);
      t((await txt(p,'.lugar'))===st.e.donde+' · '+st.e.cuando&&!(await p.$('.ficha')),`[${N}] lugar y momento en una línea, sin ficha rotulada, en ${st.id}`);
      for(let bt=1;bt<=st.e.beats.length;bt++){ const tx=await txt(p,'.relato-texto'); t(tx===st.e.beats[bt-1].replace(/\s+/g,' '),`[${N}] ${st.id} tiempo ${bt}: texto correcto`,tx&&tx.slice(0,40)); if(k===0&&bt===1) await noDesborda(p,`relato [${N}]`); await p.click('[data-act="beat-next"]'); }
      t((await txt(p,'.idea'))===st.e.idea,`[${N}] ${st.id}: idea de la estación`); t((await txt(p,'.palabra blockquote'))===st.e.palabra[0],`[${N}] ${st.id}: Palabra de Dios`); t((await p.getAttribute('.palabra a','href'))===st.e.palabra[2]&&(await txt(p,'.palabra a')).includes(st.e.ref),`[${N}] ${st.id}: enlace al pasaje completo`);
      if(k===0){ await p.click('[data-act="beat-prev"]'); t(!!(await p.$('.relato-texto')),`[${N}] se puede volver de la Palabra al relato`); await p.click('[data-act="beat-next"]'); }
      await p.click('[data-act="a-oracion"]');
      t((await p.$$('.tarjeta')).length===1&&!(await has(p,'paso-next')),`[${N}] ${st.id}: un único card, sin pasos`);
      t((await txt(p,'.tarjeta h3'))===st.e.card.t,`[${N}] ${st.id}: título del card`);
      const ps=await p.$$eval('.tarjeta p',l=>l.map(x=>x.textContent.trim().replace(/\s+/g,' '))); t(ps.length===3&&ps.every((x,i)=>x===st.e.card.p[i].replace(/\s+/g,' ')),`[${N}] ${st.id}: los tres párrafos aprobados, sin cambios`,ps.map(x=>x.slice(0,30)));
      t((await p.$$('.tarjeta .pregunta em')).length===1&&(await txt(p,'.tarjeta .pregunta em')).startsWith('¿'),`[${N}] ${st.id}: la pregunta va destacada`);
      t(!/undefined|NaN|<em>|&lt;/.test(await txt(p,'.tarjeta')),`[${N}] ${st.id}: card sin huecos ni marcas`);
      if(k===0){ await p.click('[data-act="a-relato"]'); t(!!(await p.$('.palabra blockquote')),`[${N}] del card se puede volver a la Palabra`); await p.click('[data-act="a-oracion"]'); await noDesborda(p,`card [${N}]`); }
      t((await txt(p,'[data-act="luz"]')).includes(k===N-1?'Llegar a Belén':'Encender la luz de '+g),`[${N}] ${st.id}: botón de cierre correcto`);
      await p.click('[data-act="luz"]'); await w(p,60);
    }
    t([...guias].sort().join('|')===[...nombresJ].sort().join('|'),`[${N}] cada persona guía exactamente una estación`,guias);
    t(plan[N-1]==='nacimiento',`[${N}] la última estación es el nacimiento`);
    t((await txt(p,'.final h2'))==='Dios-con-nosotros',`[${N}] llega a la pantalla final`);
    { const f=await p.evaluate(()=>{ const q=s=>document.querySelector(s), antes=(a,b)=>!!(a&&b&&(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)); const pal=q('#palabras').closest('.panel'), tie=q('.si-tiempo'), papa=q('.papa'), llev=q('.llevamos').closest('.panel'), i=Number(papa&&papa.dataset.papa), P=PAPAS[i]||{};
        return {orden:antes(q('.final .cab'),pal)&&antes(pal,papa)&&antes(papa,tie)&&antes(tie,llev)&&antes(llev,q('.bendicion')), desp:!!tie&&tie.tagName==='DETAILS'&&!tie.open&&!!tie.querySelector('summary .eyebrow')&&!tie.querySelector('.tarjeta').checkVisibility(), tiempo:tie&&tie.querySelector('.eyebrow').textContent.trim(), preguntas:tie?tie.querySelectorAll('.tarjeta').length:0, nosotros:!!q('.t-3')||/Yo soy porque|abrazo de paz|Miraos unos a otros/i.test(q('#app').textContent), gloria:q('.gloria').textContent.trim(), ref:q('.gloria-ref').textContent.trim(), refUrl:(q('.gloria-ref a')||{}).href,
          papaOk:Number.isInteger(S.papa)&&S.papa===i&&q('.papa blockquote').textContent===P.es&&S.plan.includes(P.e)&&q('.papa .eyebrow').textContent.includes(EST[P.e].corto), quien:q('.papa .quien').textContent, url:(q('.papa a')||{}).href, esperada:P.a?papaURL(P,'es'):'', visto:vistasPapa().includes(i)}; });
      t(f.orden,`[${N}] final: primero la palabra para el pesebre, luego la reflexión del Papa, luego «Si tenemos tiempo…»`,f);
      { await p.click('#si-tiempo summary'); const ab=await p.evaluate(()=>{ const d=document.querySelector('#si-tiempo'), a=d.open&&d.querySelector('.tarjeta').checkVisibility(); pintar(); const d2=document.querySelector('#si-tiempo'); return a&&d2.open&&d2.querySelector('.tarjeta').checkVisibility(); }); await p.click('#si-tiempo summary'); const ce=await p.evaluate(()=>{ const a=!document.querySelector('#si-tiempo').open; pintar(); return a&&!document.querySelector('#si-tiempo').open; });
        t(f.desp&&ab&&ce,`[${N}] «Si tenemos tiempo…» es un desplegable: empieza cerrado, se abre al tocarlo, sigue abierto si la pantalla se repinta y se vuelve a cerrar`,[f.desp,ab,ce]); } t(f.tiempo==='Si tenemos tiempo…'&&f.preguntas===3,`[${N}] las 3 preguntas van bajo «Si tenemos tiempo…»`,[f.tiempo,f.preguntas]); t(!f.nosotros,`[${N}] ya no está la caja «Nosotros»`);
      t(f.gloria==='«Gloria a Dios en el cielo, y en la tierra paz a los hombres de buena voluntad».'&&f.ref==='Lucas 2,14'&&f.refUrl==='https://www.conferenciaepiscopal.es/biblia/lucas/#cap2',`[${N}] el Gloria lleva el texto de la CEE y su cita (Lc 2,14)`,[f.gloria,f.ref,f.refUrl]);
      t(f.papaOk&&/^Papa (Francisco|León XIV) · .+, \d{1,2} de [a-z]+ de 20\d\d\. Leer el texto completo$/.test(f.quien.trim().replace(/\s+/g,' '))&&f.url===f.esperada&&/^https:\/\/www\.vatican\.va\/content\/(francesco|leo-xiv)\/es\/.+\.html$/.test(f.url)&&f.visto,`[${N}] la reflexión del Papa enlaza con una estación recorrida, con su fuente, fecha y enlace a vatican.va, y queda anotada como vista`,[f.quien,f.url]); }
    t((await p.$$('.nombre-estrella')).length===N,`[${N}] ${N} nombres como estrellas`); t((await p.$$('.llevamos li')).length===N,`[${N}] ${N} gestos para llevarse`);
    await p.fill('#in-palabra','Paz'); await p.press('#in-palabra','Enter'); t((await txt(p,'#palabras'))==='Paz',`[${N}] palabra para el pesebre`);
    await noDesborda(p,`final [${N}]`);
    t(await p.evaluate(()=>Mus.modo==='final'&&!!Mus.ctx&&Mus.ctx.state==='running'),`[${N}] suena «Noche de paz» al llegar`);
    return p;
  }
  sec('4. Partidas completas en un dispositivo');
  (await partidaSolo(['Ana'],'profundo')).context().close();
  (await partidaSolo(['Ana','Luis'],'breve',{width:360,height:640})).context().close();
  { const p=await partidaSolo(['Leo','Catalina','Abuela Carmen','Tomás','Inés'],'profundo',{width:1280,height:800});
    await p.click('[data-act="crear"]'); t(!!(await p.$('#in-nombre'))&&(await p.$$('.nombres li:not(.vacio)')).length===0,'[5] "Empezar otro camino" vuelve a una inscripción vacía'); await p.context().close(); }
  (await partidaSolo(['Uno','Dos','Tres','Cuatro','Cinco','Seis','Siete','Ocho','Nueve','Diez','Once','Doce','Trece','Catorce'],'breve')).context().close();

  /* ---------- 5. Bordes de la inscripción, seguridad y accesibilidad ---------- */
  sec('5. Inscripción, seguridad, guardado local');
  { const p=await nueva({n:'bordes'}); await w(p,300); await p.click('[data-act="crear"]');
    t(await p.$eval('[data-act="a-umbral"]',b=>b.disabled),'sin nombres no se puede salir');
    await p.fill('#in-nombre','   '); await p.press('#in-nombre','Enter'); t((await p.$$('.nombres li:not(.vacio)')).length===0,'un nombre vacío no se apunta');
    for(const n of ['Ana','Ana','<img src=x onerror=window.__xss=1>','"O\'Neil" & <b>']){ await p.fill('#in-nombre',n); await p.press('#in-nombre','Enter'); }
    const ls=await p.$$eval('.nombres li',l=>l.map(x=>x.textContent.replace(/[×]|\(tú\)/g,'').trim()));
    t(ls[1]==='Ana 2','nombre repetido recibe sufijo',ls); t(ls[2].startsWith('<img')&&!(await p.$('.nombres img'))&&!(await p.evaluate(()=>window.__xss)),'un nombre con HTML se muestra como texto',ls[2]);
    await p.click('.nombres li:nth-child(2) .x'); t((await p.$$('.nombres li')).length===3,'se puede quitar un nombre');
    await p.click('[data-act="a-umbral"]'); await p.click('[data-act="salir"]'); await p.click('[data-act="girar"]'); await p.waitForSelector('[data-act="abrir"]'); await p.click('[data-act="abrir"]');
    t(!(await p.$('#app img'))&&!(await p.$('#app b:not(.ficha b)'))&&!(await p.evaluate(()=>window.__xss)),'ningún nombre inyecta HTML en ruleta ni relato');
    await p.click('[data-act="beat-next"]'); const antes=await txt(p,'.relato-texto');
    await p.keyboard.press('ArrowRight'); t((await txt(p,'.relato-texto'))!==antes,'la flecha derecha avanza el relato');
    const act=await txt(p,'.relato-texto'); await p.reload(); await w(p,300);
    t(!!(await has(p,'continuar')),'tras recargar, el inicio ofrece continuar'); await p.click('[data-act="continuar"]'); t((await txt(p,'.relato-texto'))===act,'continúa en el mismo punto del relato');
    await p.click('[data-act="guia"]'); t(await p.$eval('#guia',d=>d.open),'la guía se abre'); await p.click('[data-act="cerrar-guia"]'); t(!(await p.$eval('#guia',d=>d.open)),'la guía se cierra');
    await p.click('[data-act="musica"]'); t((await p.getAttribute('#btn-musica','aria-pressed'))==='false'&&!(await p.evaluate(()=>Mus.on)),'el botón apaga la música'); await p.click('[data-act="musica"]'); t(await p.evaluate(()=>Mus.on),'y la vuelve a encender');
    const sinNombre=await p.$$eval('button, input',l=>l.filter(e=>!(e.textContent.trim()||e.getAttribute('aria-label')||e.placeholder)).length); t(sinNombre===0,'todos los botones y campos tienen nombre accesible',sinNombre);
    await p.context().close();
    const q=await nueva({n:'max'}); await w(q,300); await q.click('[data-act="crear"]'); for(let i=1;i<=15;i++){ const d=await q.$eval('#in-nombre',e=>e.disabled); if(d) break; await q.fill('#in-nombre','P'+i); await q.press('#in-nombre','Enter'); }
    t((await q.$$('.nombres li')).length===14&&await q.$eval('#in-nombre',e=>e.disabled),'máximo 14 caminantes'); await q.context().close();
    const r=await nueva({n:'reducido',reduced:true}); await w(r,300); await r.click('[data-act="crear"]'); await r.fill('#in-nombre','Ana'); await r.press('#in-nombre','Enter'); await r.click('[data-act="a-umbral"]'); await r.click('[data-act="salir"]'); await r.click('[data-act="girar"]'); await r.waitForSelector('[data-act="abrir"]'); await r.click('[data-act="abrir"]'); await w(r,200);
    t(await r.$eval('.relato-texto .w',e=>getComputedStyle(e).opacity==='1'),'con movimiento reducido el texto se ve igualmente'); await r.context().close(); }

  /* ---------- 6. Varios dispositivos ---------- */
  sec('6. Varios dispositivos: todos ven lo que ve quien guía');
  { const sala=Sala();
    const A=await nueva({n:'A',sala,owner:true,vp:{width:1280,height:800}}), B=await nueva({n:'B',sala}), C=await nueva({n:'C',sala,role:'view'});
    await w(A,500); t((await txt(A,'#estado'))==='En vivo','A aparece "En vivo"');
    await A.click('[data-act="crear"]'); await A.fill('#in-nombre','Leo'); await A.press('#in-nombre','Enter'); await w(A,300);
    t(!!(await has(B,'entrar')),'B ve que hay un camino en marcha'); await B.click('[data-act="entrar"]'); await C.click('[data-act="entrar"]');
    await Promise.all([ (async()=>{await B.fill('#in-nombre','Catalina'); await B.press('#in-nombre','Enter');})(), (async()=>{await A.fill('#in-nombre','Abuela Carmen'); await A.press('#in-nombre','Enter');})() ]); await w(A,500);
    const lim=async p=>(await p.$$eval('.nombres li',l=>l.map(x=>x.textContent.replace(/[×]|\(tú\)/g,'').trim()))).join('|');
    t((await lim(A))==='Leo|Catalina|Abuela Carmen'||(await lim(A))==='Leo|Abuela Carmen|Catalina','dos altas simultáneas: no se pierde ningún nombre (A)',await lim(A)); t((await lim(A))===(await lim(B))&&(await lim(B))===(await lim(C)),'la lista es idéntica en los tres dispositivos',[await lim(A),await lim(B),await lim(C)]);
    t(!(await C.$('#f-nombre'))&&(await txt(C,'#estado'))==='Solo ver','el espectador no puede apuntarse y ve "Solo ver"'); t(!(await has(B,'a-umbral'))&&!!(await has(A,'a-umbral')),'solo quien organiza da la salida');
    t((await B.getAttribute('#btn-musica','aria-pressed'))==='false'&&(await A.getAttribute('#btn-musica','aria-pressed'))==='true','la música arranca solo en el dispositivo de quien organiza');
    await A.click('[data-act="a-umbral"]'); await w(A,300); await iguales([A,B,C],'.cab h2','umbral');
    await A.click('[data-act="salir"]'); await w(A,300); await iguales([A,B,C],'#rt','ruleta');
    const guias=[]; let tardio=null;
    for(let k=0;k<3;k++){
      t(!(await has(C,'girar')),'el espectador no puede girar'); await B.click('[data-act="girar"]'); await A.waitForSelector('.elegido .nombre',{timeout:8000}); await w(A,400);
      const g=await iguales([A,B,C],'.elegido .nombre','elegido '+(k+1)); guias.push(g); const G=g==='Catalina'?B:A, otro=g==='Catalina'?A:B;
      t(!!(await has(A,'abrir'))&&(g==='Catalina')===!!(await has(B,'abrir'))&&!(await has(C,'abrir')),`abrir: organiza sí, jugador solo si es su turno, espectador no (guía ${g})`);
      await G.click('[data-act="abrir"]'); await w(A,350); await iguales([A,B,C],'.cab h2','título de estación '+(k+1));
      if(g!=='Catalina'){ t(!(await has(B,'beat-next'))&&!!(await txt(B,'.sigue')),'quien no guía no tiene botón de avanzar y ve quién marca el ritmo'); const antes=sala.store.beat; await B.evaluate(()=>ACC['beat-next']()); await w(B,150); t(sala.store.beat===antes,'forzar la acción desde otro móvil no cambia nada'); }
      t(!(await has(C,'beat-next')),'el espectador no avanza');
      let n=0; while(await has(G,'beat-next')){ await G.click('[data-act="beat-next"]'); await w(A,180); n++; await iguales([A,B,C],'.relato-texto, .idea',`estación ${k+1}, paso ${n}`);
        const bs=[]; for(const p of [A,B,C]) bs.push(await p.evaluate(()=>[...document.querySelectorAll('#retablo [data-a]')].map(e=>e.classList.contains('on')).join())); t(bs[0]===bs[1]&&bs[1]===bs[2],`la escena está en el mismo tiempo en los tres (paso ${n})`);
        if(k===0&&n===2){ tardio=await nueva({n:'D',sala}); await w(tardio,500); await tardio.click('[data-act="entrar"]'); await w(tardio,300); t((await txt(tardio,'.relato-texto'))===(await txt(A,'.relato-texto')),'quien entra tarde aparece en el mismo punto del relato'); }
        if(k===0&&n===1){ await G.reload(); await w(G,600); await G.click('[data-act="entrar"]'); await w(G,300); t(!!(await has(G,'beat-next'))&&(await txt(G,'.relato-texto'))===(await txt(C,'.relato-texto')),'si quien guía recarga, vuelve al mismo punto y conserva el mando'); } }
      await iguales([A,B,C],'.palabra blockquote','Palabra de Dios'); await G.click('[data-act="a-oracion"]'); await w(A,250);
      await iguales([A,B,C],'.tarjeta','el card de la estación'); t(!(await has(C,'luz'))&&!(await has(otro,'luz'))===(otro===B),'solo guía u organiza encienden la luz');
      await G.click('[data-act="luz"]'); await w(A,400);
    }
    t([...guias].sort().join('|')==='Abuela Carmen|Catalina|Leo','en red, cada persona guía una vez',guias);
    await iguales([A,B,C,tardio],'.final h2','pantalla final'); await iguales([A,B,C,tardio],'.papa','todos ven la misma reflexión del Papa'); t((await Promise.all([A,B,C,tardio].map(p=>p.evaluate(()=>vistasPapa().includes(S.papa))))).every(Boolean),'y cada dispositivo la anota como vista');
    await B.fill('#in-palabra','Ternura'); await B.press('#in-palabra','Enter'); await tardio.fill('#in-palabra','Paz'); await tardio.press('#in-palabra','Enter'); await w(A,500);
    const pal=await iguales([A,B,C,tardio],'#palabras','palabras del pesebre'); t(pal==='TernuraPaz'||pal==='PazTernura','las dos palabras llegan a todos',pal);
    t(!(await C.$('#f-palabra')),'el espectador no deja palabra'); t(!(await B.$('#app [data-act="crear"]'))&&(await B.$eval('#btn-cero',e=>e.hidden))&&!!(await A.$('#app [data-act="crear"]'))&&!(await A.$eval('#btn-cero',e=>e.hidden)),'solo quien organiza empieza otro camino');
    { const id0=sala.store.id; await B.evaluate(()=>ACC.crear()); await w(B,200); t(sala.store.id===id0,'un jugador no puede reiniciar la partida de todos ni forzándolo'); await B.click('[data-act="inicio"]'); t(!!(await has(B,'entrar'))&&!(await B.$('#app [data-act="crear"]')),'en el inicio, un jugador solo puede entrar al camino en marcha'); await B.click('[data-act="entrar"]'); await w(B,200); await A.click('[data-act="inicio"]'); t(!!(await A.$('#app [data-act="crear"]'))&&!!(await has(A,'entrar')),'quien organiza puede entrar o empezar uno nuevo'); await A.click('[data-act="entrar"]'); await w(A,200); }
    await A.click('[data-act="crear"]'); await w(A,400); await iguales([A,B,C,tardio],'.cab h2','nuevo camino: todos vuelven a la inscripción'); t((await B.$$('.nombres li:not(.vacio)')).length===0,'la lista nueva empieza vacía para todos');
    /* permiso de escritura retirado a mitad de partida */
    await B.fill('#in-nombre','Bea'); await B.press('#in-nombre','Enter'); await w(B,300); await B.evaluate(()=>{window.__rol='view';}); await B.fill('#in-nombre','Otra'); await B.press('#in-nombre','Enter'); await w(B,400);
    t((await txt(B,'#estado'))==='Solo ver'&&!(await B.$('#f-nombre')),'si se rechaza una escritura, el dispositivo pasa a "Solo ver" sin romperse');
    for(const p of [A,B,C,tardio]) await p.context().close();
    /* sin almacén compartido: la capacidad responde null */
    const s2=Sala(), X=await nueva({n:'X',sala:s2,noDb:true}); await w(X,500); t((await X.$eval('#estado',e=>e.hidden))&&!!(await has(X,'crear')),'sin almacén compartido funciona en un solo dispositivo'); await X.click('[data-act="crear"]'); await X.fill('#in-nombre','Ana'); await X.press('#in-nombre','Enter'); t((await X.$$('.nombres li')).length===1,'y permite apuntarse'); await X.context().close();
    /* quien empieza antes de que conecte la red */
    const s3=Sala(), Y=await nueva({n:'Y',sala:s3,owner:true,sinIr:true}); await Y.goto(URL); await Y.click('[data-act="crear"]'); await Y.fill('#in-nombre','Rápida'); await Y.press('#in-nombre','Enter'); await w(Y,700); t(!!s3.store&&Object.values(s3.store.jug).some(j=>j.n==='Rápida'),'una partida empezada antes de conectar se publica al conectar'); await Y.context().close();
    /* ruleta a velocidad real y entrada durante el giro */
    const s4=Sala(), R1=await nueva({n:'R1',sala:s4,owner:true,rapido:false}), R2=await nueva({n:'R2',sala:s4,rapido:false}); await w(R1,500); await R1.click('[data-act="crear"]'); for(const n of ['Uno','Dos','Tres']){await R1.fill('#in-nombre',n); await R1.press('#in-nombre','Enter');} await R1.click('[data-act="a-umbral"]'); await R1.click('[data-act="salir"]'); await w(R1,300);
    await R1.click('[data-act="girar"]'); await w(R1,1500); await R2.click('[data-act="entrar"]'); await w(R2,300); t((await txt(R2,'#rt'))==='Girando…'&&!(await R2.$('.elegido')),'quien entra durante el giro ve la ruleta girando, no el resultado');
    await R1.waitForSelector('.elegido .nombre',{timeout:9000}); await R2.waitForSelector('.elegido .nombre',{timeout:9000}); const e1=await txt(R1,'.elegido .nombre'); t(e1===(await txt(R2,'.elegido .nombre')),'la ruleta real se detiene en el mismo nombre en ambos');
    const ang=await R1.evaluate(()=>{const g=S.giro,n=S.restantes.length,seg=360/n,i=S.restantes.indexOf(g.n);const a=((g.dest%360)+(i+.5)*seg)%360;return Math.min(a,360-a);}); t(ang<360/3/2,'el puntero queda dentro del sector del elegido',ang);
    await R1.context().close(); await R2.context().close(); }

  /* ---------- 7. Idiomas: español, português (Brasil), italiano ---------- */
  sec('7. Idiomas: es, pt-BR, it, en, de, fr');
  const ponLang=async(p,l)=>{ if((await p.evaluate(()=>idioma()))!==l){ await p.selectOption('#sel-lang',l); await w(p,40); } };
  const cabeOk=async(p,m)=>{ await noDesborda(p,m); const h=await p.$eval('.barra',e=>e.getBoundingClientRect().height); t(h<64,'la cabecera cabe en una línea: '+m,h); const f=await p.$$eval('.barra .der > :not([hidden])',x=>x.filter(e=>e.textContent.trim()||e.id==='estado').map(e=>{const r=e.getBoundingClientRect(); return r.right<=innerWidth+1&&r.left>=0&&r.width>0;}).every(Boolean)); t(f,'todos los botones de la cabecera quedan dentro de la pantalla: '+m); };
  const PROHIB={
    pt:['el','los','las','y','con','una','hacia','belén','quién','también','gracias','muy','hoy','niño','dios','ángel','pueblo','camino','estación','usted','vosotros','nosotros','más','aquí','pero','entonces','mientras','noche','hasta','mucho','il','della','che','è','gli','sono','betlemme','tappa'],
    it:['el','los','las','y','hacia','belén','belém','quién','también','gracias','muy','hoy','niño','dios','deus','você','vocês','não','uma','um','com','pueblo','povo','camino','caminho','estación','estação','más','aquí','entonces','mientras','noche','noite','hasta','até','são','está','muito','mucho','obrigado','então','também'],
    en:['el','los','las','y','con','una','hacia','belén','belém','quién','también','gracias','muy','hoy','niño','dios','deus','você','não','uma','pueblo','camino','caminho','estación','más','aquí','pero','entonces','mientras','noche','hasta','che','della','è','gli','betlemme','tappa','und','der','das','nicht','betlehem','avec','les','bethléem','qui','est'],
    de:['el','los','y','con','una','hacia','belén','belém','quién','también','gracias','muy','hoy','niño','dios','deus','você','não','uma','pueblo','camino','caminho','estación','más','aquí','pero','entonces','mientras','noche','hasta','che','della','è','gli','betlemme','tappa','the','and','with','you','your','bethlehem','avec','les','bethléem','qui','est'],
    fr:['el','los','con','una','hacia','belén','belém','quién','también','gracias','muy','hoy','niño','dios','deus','você','não','uma','pueblo','camino','caminho','estación','más','aquí','pero','entonces','mientras','noche','hasta','che','della','è','gli','betlemme','tappa','the','and','with','you','your','bethlehem','und','der','das','nicht','betlehem']
  };
  const fuga=(texto,l,excl=[])=>{ const ex=new Set(excl.join(' ').toLowerCase().match(/\p{L}+/gu)||[]), set=new Set(PROHIB[l]); return [...new Set((texto.toLowerCase().replace(/\bcom[’'](?=\p{L})/gu,' ').match(/\p{L}+/gu)||[]).filter(x=>set.has(x)&&!ex.has(x)))]; };
  { const p=await nueva({n:'i18n-datos'}); await w(p,300);
    const r=await p.evaluate(()=>{ const out={claves:[],vars:[],signos:[],datos:[],pal:[],card:[],largos:[],fuentes:[],escenas:[]};
      const ph=s=>(String(s).match(/\{[a-z]+\}/g)||[]).sort().join();
      const G={pt:/[Oo]brigad|[Aa]grade|[Gg]ratid/,it:/[Gg]razi|[Rr]ingrazi|[Gg]ratitudin/,en:/[Tt]hank|[Gg]rateful|[Gg]ratitude/,de:/[Dd]ank/,fr:/[Mm]erci|[Rr]emerci|[Gg]ratitude|[Rr]ends grâce/}, J={pt:/juntos/,it:/insieme/,en:/together/,de:/gemeinsam/,fr:/ensemble/};
      for(const l of LANGS.filter(x=>x!=='es')){
        for(const k in UI.es){ const v=UI[l][k]; if(typeof v!=='string'||!v.trim()) out.claves.push(l+'.'+k); else { if(ph(v)!==ph(UI.es[k])) out.vars.push(l+'.'+k); if(/[¿¡]/.test(v)) out.signos.push(l+'.'+k); if(!(l!=='it'&&k==='g_p5')&&(v.match(/</g)||[]).length!==(UI.es[k].match(/</g)||[]).length) out.vars.push(l+'.'+k+':html'); } }
        for(const k in UI[l]) if(!(k in UI.es)) out.claves.push(l+'.'+k+':sobra');
        const D=DATOS[l]; if(Object.keys(D).sort().join()!==[...ORDEN].sort().join()) out.datos.push(l+':ids');
        for(const id of ORDEN){ const s=D[id], e=DATOS.es[id]; if(!s){out.datos.push(l+'.'+id); continue;}
          for(const k of ['titulo','corto','ref','donde','cuando','idea','gesto']) if(typeof s[k]!=='string'||!s[k].trim()) out.datos.push(l+'.'+id+'.'+k);
          if(!Array.isArray(s.beats)||s.beats.length!==e.beats.length) out.datos.push(l+'.'+id+'.beats#');
          for(const bt of s.beats||[]){ if(bt.length>290) out.largos.push(l+'.'+id+':'+bt.length); if((bt.match(/«/g)||[]).length!==(bt.match(/»/g)||[]).length) out.largos.push(l+'.'+id+':comillas'); }
          const todo=JSON.stringify(s); if(/[¿¡]/.test(todo)) out.signos.push(l+'.'+id);
          for(const w of ['Ignacio','Inácio','Ignazio','Ignati','Ignace','Ubuntu','Francisco','Francesco','Franziskus','François','Pope ','undefined','NaN']) if(todo.includes(w)) out.fuentes.push(l+'.'+id+':'+w);
          const c=s.card||{}, pp=c.p||[], g=G[l], j=J[l];
          if(!c.t||pp.length!==3||(pp[1].match(/\{[^{}]+\?\}/g)||[]).length!==1||(pp[1].match(/[{}]/g)||[]).length!==2||/[{}?]/.test(pp[0]+pp[2])||!j.test(pp[2])||!g.test(pp[2])||pp.some(x=>x.length<80||x.length>380)) out.card.push(l+'.'+id);
          const pa=s.palabra||[]; if(pa.length!==3||!pa[0]||pa[0].length>150||!pa[1]) out.pal.push(l+'.'+id);
          else if(l!=='it'&&pa[2]!=='') out.pal.push(l+'.'+id+':url'); else if(l==='it'&&!/^https:\/\/www\.bibbiaedu\.it\/CEI2008\/(at|nt)\/[A-Za-z0-9]+\/\d+\/$/.test(pa[2])) out.pal.push(l+'.'+id+':url'); }
      }
      const antes=langLocal;
      for(const l of LANGS){ langLocal=l; const todo=[...ORDEN,'hero','final'].map(id=>escena(id)).join(''); const d=document.createElement('div'); d.innerHTML=todo; const tx=d.textContent;
        for(const k of ['e_nohay','e_lleno','e_censo','e_juan','e_gloria']) if(!tx.includes(UI[l][k])) out.escenas.push(l+':falta '+k);
        if(l!=='es') for(const k of ['e_nohay','e_lleno','e_juan','e_gloria']) if(UI[l][k]!==UI.es[k]&&tx.includes(UI.es[k])) out.escenas.push(l+':queda '+k);
        if(/undefined|NaN/.test(todo)) out.escenas.push(l+':undefined'); }
      langLocal=antes; return out; });
    t(r.claves.length===0,'los seis idiomas tienen exactamente las mismas claves de interfaz',r.claves);
    t(r.vars.length===0,'las frases traducidas conservan variables y marcas',r.vars);
    t(r.signos.length===0,'los demás idiomas, sin signos de apertura españoles',r.signos);
    t(r.datos.length===0,'pt, it, en, de y fr: 14 estaciones con todos los campos y los mismos tiempos de relato',r.datos);
    t(r.card.length===0,'pt, it, en, de y fr: un solo card por estación (historia, una pregunta, cierre con gratitud y "juntos")',r.card);
    t(r.pal.length===0,'pt, it, en, de y fr: versículo breve con cita; enlace CEI en italiano, sin enlace en los demás',r.pal);
    t(r.largos.length===0,'pt, it, en, de y fr: relatos de longitud razonable y comillas equilibradas',r.largos);
    t(r.fuentes.length===0,'pt, it, en, de y fr: las estaciones no nombran las fuentes',r.fuentes);
    t(r.escenas.length===0,'los textos dentro de las escenas cambian con el idioma',r.escenas);
    await p.context().close(); }
  async function partidaIdioma(l,locale,vp){
    const NJ=['Ana','Bia','Caio','Davi','Eva','Fabi','Gabi','Hugo','Iris','Joca','Kiko','Lia','Mel','Nico'], N=NJ.length, p=await nueva({n:'lang-'+l,locale,vp}); await w(p,400);
    const U=await p.evaluate(l=>{ const o={}; for(const k in UI[l]) o[k]=UI[l][k].replace(/\s+/g,' '); return o; },l), D=await p.evaluate(l=>{const pl=s=>{const d=document.createElement('div'); d.innerHTML=s; return d.textContent.trim().replace(/\s+/g,' ');}; const o={}; for(const id of ORDEN){const s=DATOS[l][id]; o[id]={titulo:pl(s.titulo),corto:pl(s.corto),beats:s.beats.map(pl),pal:pl(s.palabra[0]),url:s.palabra[2],idea:pl(s.idea),ct:pl(s.card.t),cp:s.card.p.map(x=>pl(x.replace(/[{}]/g,''))),q:pl((s.card.p[1].match(/\{([^}]+)\}/)||[])[1]||''),gesto:pl(s.gesto)};} return o;},l);
    const fugas=[], mira=async m=>{ const tx=await p.evaluate(()=>document.querySelector('header').textContent+' '+document.querySelector('#app').textContent+' '+[...document.querySelectorAll('#app [aria-label],#app [placeholder],header [aria-label]')].map(e=>(e.getAttribute('aria-label')||'')+' '+(e.placeholder||'')).join(' ')); const f=fuga(tx,l,NJ); if(f.length) fugas.push(m+': '+f.join(',')); if(/undefined|NaN|\{[a-z]+\}/.test(tx)) fugas.push(m+': undefined/variable sin sustituir'); };
    t((await p.evaluate(()=>idioma()))===l,`[${l}] el idioma se detecta del navegador (${locale})`); t((await p.getAttribute('html','lang'))===(l==='pt'?'pt-BR':l),`[${l}] <html lang> correcto`);
    t((await txt(p,'.home h1'))===U.home_h1.replace(/<[^>]+>/g,''),`[${l}] portada en el idioma`,await txt(p,'.home h1')); t((await txt(p,'#marca-t'))===U.marca&&(await txt(p,'#btn-guia'))===U.guia,`[${l}] cabecera en el idioma`);
    t((await txt(p,'#lang-c'))===l.toUpperCase()&&(await p.$eval('#btn-lang',e=>!e.hidden&&e.nextElementSibling.id==='btn-musica'))&&(await p.$eval('#sel-lang',(e,l)=>e.value===l&&e.options.length===LANGS.length&&e.getAttribute('aria-label').length>6,l))&&!(await p.$('#app [data-act="lang"]')),`[${l}] el idioma es un botón de la barra superior, junto a la música, y muestra el idioma activo`); await cabeOk(p,`inicio [${l}] a 360 px`);
    await mira('inicio'); await noDesborda(p,`inicio [${l}]`);
    t(!(await p.$('.tres'))&&!(await p.$('.home ol'))&&(await p.$$eval('.home .txt > *',x=>x.length))<=5,`[${l}] la portada ya no lleva los tres pasos ni la nota de los móviles`,await p.$$eval('.home .txt > *',x=>x.map(e=>e.tagName+'.'+e.className)));
    await p.click('[data-act="guia"]'); const gt=await txt(p,'#guia-c'); t(gt.startsWith(U.g_h)&&fuga(gt,l).length===0,`[${l}] la guía está en el idioma`,fuga(gt,l)); t(gt.includes({it:'Conferenza Episcopale Italiana',pt:'CNBB',en:'World English Bible',de:'in freier Übersetzung',fr:'Bible Crampon'}[l]),`[${l}] la guía nombra la Biblia que corresponde`); await p.click('[data-act="cerrar-guia"]');
    await p.click('[data-act="crear"]'); t((await p.evaluate(()=>S.lang))===l,`[${l}] la partida nace en ese idioma`);
    for(const n of NJ){ await p.fill('#in-nombre',n); await p.press('#in-nombre','Enter'); }
    t((await txt(p,'.cab h2'))===U.ins_h,`[${l}] inscripción en el idioma`); await mira('inscripción'); await noDesborda(p,`inscripción [${l}]`);
    const plan0=await p.evaluate(()=>planPara(14)); t((await p.$$eval('.plan li',x=>x.map(e=>e.textContent.trim()))).join('|')===plan0.map(id=>D[id].corto).join('|'),`[${l}] el plan de estaciones está en el idioma`);
    await p.click('[data-act="a-umbral"]'); t((await txt(p,'.cab h2'))===U.umb_h&&(await txt(p,'.oracion-inicial'))===U.umb_oracion,`[${l}] umbral y oración inicial en el idioma`); await mira('umbral'); await p.click('[data-act="salir"]');
    const plan=await p.evaluate(()=>S.plan); let malas=[];
    for(let k=0;k<N;k++){ const id=plan[k], d=D[id];
      if(k===0){ t((await txt(p,'#rt'))===U.rt_abre,`[${l}] ruleta en el idioma`); await mira('ruleta'); }
      await p.click('[data-act="girar"]'); await p.waitForSelector('[data-act="abrir"]',{timeout:8000}); if(k<2) await mira('elegido '+k); await p.click('[data-act="abrir"]');
      if((await txt(p,'.relato .cab h2'))!==d.titulo) malas.push(id+':titulo');
      for(let i=0;i<d.beats.length;i++){ if((await txt(p,'.relato-texto'))!==d.beats[i]) malas.push(id+':beat'+(i+1)); if(k<3||k===N-1) await mira(id+' relato '+(i+1)); await p.click('[data-act="beat-next"]'); }
      if((await txt(p,'.palabra blockquote'))!==d.pal) malas.push(id+':palabra'); if((await txt(p,'.palabra .idea'))!==d.idea) malas.push(id+':idea');
      const href=await p.$eval('.fuente',e=>{const a=e.querySelector('a'); return a?a.getAttribute('href'):'';}); if(href!==d.url) malas.push(id+':enlace '+href);
      const ft=await txt(p,'.fuente'); if(l==='pt'&&!/CNBB/.test(ft)) malas.push(id+':fuente CNBB'); if(l==='it'&&!/CEI 2008/.test(ft)) malas.push(id+':fuente CEI'); if(l==='en'&&!/World English Bible/.test(ft)) malas.push(id+':fuente WEB'); if(l==='de'&&!/Freie Übersetzung/.test(ft)) malas.push(id+':fuente libre'); if(l==='fr'&&!/Crampon/.test(ft)) malas.push(id+':fuente Crampon');
      await mira(id+' palabra'); if(k===0||id==='nacimiento') await noDesborda(p,`palabra ${id} [${l}]`);
      await p.click('[data-act="a-oracion"]');
      if((await txt(p,'.tarjeta.unica h3'))!==d.ct) malas.push(id+':card título'); const ps=await p.$$eval('.tarjeta.unica p',x=>x.map(e=>e.textContent.trim().replace(/\s+/g,' '))); if(ps.join('|')!==d.cp.join('|')) malas.push(id+':card texto');
      const em=await p.$$eval('.tarjeta.unica .pregunta em',x=>x.map(e=>e.textContent.trim().replace(/\s+/g,' '))); if(em.length!==1||em[0]!==d.q||!d.q.endsWith('?')) malas.push(id+':pregunta destacada'); if(/[{}]/.test(ps.join(''))) malas.push(id+':llaves visibles');
      await mira(id+' card'); if(k===0||id==='nacimiento') await noDesborda(p,`card ${id} [${l}]`);
      await p.click('[data-act="luz"]'); await w(p,60); }
    t(malas.length===0,`[${l}] las 14 estaciones muestran título, relato, Palabra, enlace y card del idioma`,malas);
    t((await txt(p,'.final h2'))===U.fin_h&&(await txt(p,'.bendicion'))===U.fin_bend,`[${l}] pantalla final en el idioma`);
    { const f=await p.evaluate(l=>{ const q=s=>document.querySelector(s), P=PAPAS[S.papa]||{}; return {gloria:q('.gloria').textContent.trim().replace(/\s+/g,' '), ref:q('.gloria-ref').textContent.trim().replace(/\s+/g,' '), refUrl:(q('.gloria-ref a')||{}).href||'', lt:P.a?papaLang(P,l):l, cita:q('.papa blockquote').textContent===P[P.a?papaLang(P,l):l]&&q('.papa blockquote').lang===LANG_HTML[P.a?papaLang(P,l):l], quien:q('.papa .quien').textContent.trim().replace(/\s+/g,' '), url:(q('.papa a')||{}).href, esperada:P.a?papaURL(P,papaLang(P,l)):'', tiempo:q('.si-tiempo .eyebrow').textContent.trim().replace(/\s+/g,' ')}; },l);
      t(f.gloria===U.fin_gloria&&f.ref===U.fin_gloria_ref&&(l==='it'?f.refUrl==='https://www.bibbiaedu.it/CEI2008/nt/Lc/2/'&&f.gloria==='«Gloria a Dio nel più alto dei cieli e sulla terra pace agli uomini, che egli ama».':f.refUrl===''&&({pt:/tradução livre/,en:/World English Bible/,de:/freie Übersetzung/,fr:/Crampon/}[l]).test(f.ref)),`[${l}] el Gloria con su cita: ${l==='it'?'texto y enlace CEI':'con su fuente, sin enlace'}`,[f.gloria,f.ref,f.refUrl]);
      t(f.cita&&f.url===f.esperada&&f.url.includes('/content/')&&f.url.includes('/'+f.lt+'/')&&(f.quien.startsWith(U.papa_f)||f.quien.startsWith(U.papa_l))&&f.quien.endsWith(U.papa_leer)&&f.tiempo===U.fin_repasa,`[${l}] la reflexión del Papa sale en el idioma, con enlace a la versión ${l} de vatican.va`,[f.quien,f.url]); } await mira('final'); await noDesborda(p,`final [${l}]`);
    t((await p.$$eval('.llevamos li',x=>x.map(e=>e.textContent.replace(/\s+/g,' ')))).every((x,i)=>x.includes(D[plan[i]].titulo)&&x.includes(D[plan[i]].gesto)),`[${l}] "lo que nos llevamos" en el idioma`);
    t(fugas.length===0,`[${l}] ninguna pantalla mezcla idiomas ni deja variables sin sustituir`,fugas.slice(0,12));
    const sinNombre=await p.$$eval('button, input',x=>x.filter(e=>!(e.textContent.trim()||e.getAttribute('aria-label')||e.placeholder)).length); t(sinNombre===0,`[${l}] todos los botones y campos tienen nombre accesible`,sinNombre);
    return p; }
  (await partidaIdioma('pt','pt-BR',{width:360,height:640})).context().close();
  (await partidaIdioma('it','it-IT',{width:360,height:640})).context().close();
  (await partidaIdioma('en','en-US',{width:360,height:640})).context().close();
  (await partidaIdioma('de','de-DE',{width:360,height:640})).context().close();
  (await partidaIdioma('fr','fr-FR',{width:360,height:640})).context().close();
  { /* selector, persistencia y partida guardada */
    const p=await nueva({n:'selector',locale:'ja-JP'}); await w(p,300);
    t((await p.evaluate(()=>idioma()))==='es'&&(await p.getAttribute('html','lang'))==='es','con otro idioma de navegador, el juego abre en español');
    await ponLang(p,'it'); t((await txt(p,'#lang-c'))==='IT'&&(await txt(p,'#marca-t'))==='Verso Betlemme'&&(await txt(p,'.home h1'))==='Cammino verso Betlemme'&&(await p.getAttribute('html','lang'))==='it'&&(await txt(p,'#btn-musica'))==='Musica','elegir italiano cambia portada y cabecera al momento');
    await p.reload(); await w(p,300); t((await p.evaluate(()=>idioma()))==='it'&&(await txt(p,'[data-act="crear"]'))==='Inizia il cammino','el idioma elegido se recuerda al recargar');
    await ponLang(p,'es'); t((await p.evaluate(()=>idioma()))==='es'&&(await txt(p,'#lang-c'))==='ES'&&(await p.$$eval('#sel-lang option',x=>x.map(o=>o.value+':'+o.textContent).join()))==='es:Español,pt:Português,it:Italiano,en:English,de:Deutsch,fr:Français','la lista de la barra ofrece los seis idiomas, cada uno con su nombre');
    for(const [l,h1,mus] of [['en','The Way to Bethlehem','Music'],['de','Weg nach Betlehem','Musik'],['fr','En chemin vers Bethléem','Musique']]){ await ponLang(p,l); t((await txt(p,'#lang-c'))===l.toUpperCase()&&(await txt(p,'.home h1'))===h1&&(await p.getAttribute('html','lang'))===l&&(await txt(p,'#btn-musica'))===mus&&(await p.$eval('#sel-lang',(e,l)=>e.value===l,l)),`elegir ${l} en la lista cambia portada y cabecera al momento`,await txt(p,'.home h1')); await cabeOk(p,`portada [${l}] a 390 px`); }
    await ponLang(p,'pt'); t((await txt(p,'#lang-c'))==='PT'&&(await p.getAttribute('html','lang'))==='pt-BR'&&(await txt(p,'[data-act="crear"]'))==='Começar o caminho','y se puede cambiar a portugués');
    await p.click('[data-act="crear"]'); await p.fill('#in-nombre','Ana'); await p.press('#in-nombre','Enter'); await p.fill('#in-nombre','Bia'); await p.press('#in-nombre','Enter');
    t((await p.$eval('#btn-lang',e=>!e.hidden))&&(await txt(p,'.cab h2'))==='Quem caminha hoje?','quien organiza conserva el botón de idioma en la inscripción');
    await p.fill('#in-nombre','Cai'); await ponLang(p,'es'); t((await txt(p,'.cab h2'))==='¿Quiénes caminan hoy?'&&(await p.evaluate(()=>S.lang))==='es'&&(await p.$$('.nombres li')).length===2,'cambiar de idioma en la inscripción conserva los nombres');
    await ponLang(p,'it'); await p.click('[data-act="a-umbral"]'); await p.click('[data-act="salir"]'); await p.click('[data-act="girar"]'); await p.waitForSelector('[data-act="abrir"]'); await p.click('[data-act="abrir"]'); await p.click('[data-act="beat-next"]');
    const act=await txt(p,'.relato-texto'), es1=await p.evaluate(()=>DATOS.es[S.plan[0]].beats[1]); t(act!==es1,'el relato sale en italiano'); await w(p,700); await ponLang(p,'es'); t((await txt(p,'.relato-texto'))===es1&&(await p.evaluate(()=>S.beat))===2&&(await txt(p,'#lang-c'))==='ES','a mitad del relato, el botón cambia el idioma sin perder el punto'); await ponLang(p,'it'); t((await txt(p,'.relato-texto'))===act,'y vuelve al italiano en el mismo punto');
    await p.reload(); await w(p,300); await ponLang(p,'es'); t((await txt(p,'[data-act="continuar"]'))==='Continuar el camino guardado','en el inicio manda el idioma del dispositivo'); await p.click('[data-act="continuar"]');
    t((await txt(p,'.relato-texto'))===act&&(await p.getAttribute('html','lang'))==='it','al continuar, la partida guardada vuelve en su idioma'); await p.context().close(); }
  { /* varios dispositivos: el idioma es de la partida */
    const sala=Sala(), A=await nueva({n:'LA',sala,owner:true,locale:'it-IT'}), B=await nueva({n:'LB',sala,locale:'es-ES'}), C=await nueva({n:'LC',sala,role:'view',locale:'pt-BR',vp:{width:360,height:640}});
    await w(A,500); t((await txt(A,'#estado'))==='In diretta','[red] el anfitrión italiano ve "In diretta"'); await A.click('[data-act="crear"]'); await A.fill('#in-nombre','Leo'); await A.press('#in-nombre','Enter'); await w(A,300);
    t(sala.store.lang==='it','[red] la partida guarda su idioma',sala.store.lang); t((await txt(B,'[data-act="entrar"]'))==='Entrar en el camino'&&(await txt(C,'[data-act="entrar"]'))==='Entrar no caminho','[red] antes de entrar, cada uno ve la portada en su idioma');
    await B.click('[data-act="entrar"]'); await C.click('[data-act="entrar"]'); await w(B,200);
    await iguales([A,B,C],'.cab h2','[red] inscripción en el idioma de la partida'); for(const q of [B,C]){ await noDesborda(q,'[red] inscripción en italiano'); t((await q.$eval('.barra',e=>e.getBoundingClientRect().height))<64,'[red] cabecera italiana en una línea',await q.$eval('.barra',e=>e.getBoundingClientRect().height)); } t((await txt(B,'.cab h2'))==='Chi cammina oggi?'&&(await B.getAttribute('html','lang'))==='it'&&(await txt(C,'#estado'))==='Solo vedere','[red] quien entra adopta el italiano de la partida');
    t((await A.$eval('#btn-lang',e=>!e.hidden))&&(await B.$eval('#btn-lang',e=>e.hidden))&&(await C.$eval('#btn-lang',e=>e.hidden)),'[red] dentro de la partida, solo quien organiza tiene el botón de idioma'); await cabeOk(A,'[red] anfitrión en vivo, inscripción');
    await B.evaluate(()=>ACC.lang({dataset:{l:'es'}})); await w(B,200); t(sala.store.lang==='it'&&(await txt(B,'.cab h2'))==='Chi cammina oggi?','[red] un jugador no puede cambiar el idioma de todos ni forzándolo');
    await B.fill('#in-nombre','Catalina'); await B.press('#in-nombre','Enter'); await w(B,300); await B.fill('#in-nombre','Abu');
    await ponLang(A,'pt'); await w(A,400); t(sala.store.lang==='pt','[red] el anfitrión cambia a portugués'); await iguales([A,B,C],'.cab h2','[red] todos pasan a portugués');
    t((await txt(B,'.cab h2'))==='Quem caminha hoje?'&&(await B.$eval('#in-nombre',e=>e.value))==='Abu'&&(await txt(C,'#estado'))==='Só ver'&&(await txt(A,'#estado'))==='Ao vivo','[red] el cambio llega sin perder lo que el otro estaba escribiendo');
    t((await B.$$('.nombres li')).length===2&&(await A.$$('.nombres li')).length===2,'[red] el cambio de idioma no pierde nombres');
    await A.click('[data-act="a-umbral"]'); await w(A,250); await A.click('[data-act="salir"]'); await w(A,250); await iguales([A,B,C],'#rt','[red] ruleta en portugués');
    await A.click('[data-act="girar"]'); await A.waitForSelector('[data-act="abrir"]',{timeout:8000}); await w(A,300); await A.click('[data-act="abrir"]'); await w(A,300);
    for(const [q,m] of [[B,'390'],[C,'360']]){ await noDesborda(q,'[red] relato en vivo a '+m+' px'); t((await q.$eval('.barra',e=>e.getBoundingClientRect().height))<64,'[red] la cabecera cabe en una línea a '+m+' px',await q.$eval('.barra',e=>e.getBoundingClientRect().height)); }
    await cabeOk(A,'[red] anfitrión en vivo, relato');
    const tit=await iguales([A,B,C],'.relato .cab h2','[red] título de la estación'); t(tit===(await A.evaluate(()=>{const d=document.createElement('div'); d.innerHTML=DATOS.pt[S.plan[0]].titulo; return d.textContent.trim();})),'[red] el título es el portugués',tit);
    while(await has(A,'beat-next')){ await A.click('[data-act="beat-next"]'); await w(A,150); } await iguales([A,B,C],'.palabra blockquote','[red] la Palabra en portugués'); t(!(await B.$('.fuente a')),'[red] en portugués no hay enlace al pasaje');
    await B.reload(); await w(B,600); t((await txt(B,'[data-act="entrar"]'))==='Entrar en el camino'&&(await B.$eval('#btn-lang',e=>!e.hidden)),'[red] al recargar, la portada vuelve al idioma del dispositivo y ofrece el botón'); await B.click('[data-act="entrar"]'); await w(B,250); t((await txt(B,'.palabra blockquote'))===(await txt(A,'.palabra blockquote')),'[red] y al entrar ve el mismo texto que todos');
    await w(A,700); await ponLang(A,'it'); await w(A,400); t(sala.store.lang==='it','[red] el anfitrión cambia de idioma a mitad de la estación'); await iguales([A,B,C],'.palabra blockquote','[red] todos pasan al italiano en el mismo punto'); t(!!(await C.$('.fuente a'))&&(await B.$eval('#btn-lang',e=>e.hidden)),'[red] el enlace CEI aparece para todos y el jugador sigue sin botón de idioma');
    for(const p of [A,B,C]) await p.context().close();
    const s5=Sala(), E=await nueva({n:'LE',sala:s5,owner:true,locale:'it-IT',vp:{width:360,height:640}}); await w(E,500); await cabeOk(E,'[red] portada en vivo a 360 px'); await E.click('[data-act="crear"]'); for(const n of ['Uno','Due']){await E.fill('#in-nombre',n); await E.press('#in-nombre','Enter');} await cabeOk(E,'[red] anfitrión a 360 px, inscripción');
    await E.click('[data-act="a-umbral"]'); await E.click('[data-act="salir"]'); await E.click('[data-act="girar"]'); await E.waitForSelector('[data-act="abrir"]'); const lg=await E.evaluate(()=>S.lang); await E.selectOption('#sel-lang','es'); await w(E,100); t(((await E.evaluate(()=>S.lang))===lg||!!(await E.$('.elegido')))&&(await E.$eval('#sel-lang',e=>e.value===idioma())),'[red] cambiar de idioma justo tras el giro no rompe la ruleta, y la lista muestra siempre el idioma en uso'); await E.click('[data-act="abrir"]'); await w(E,300); await cabeOk(E,'[red] anfitrión a 360 px, relato con progreso'); await E.context().close(); }

  /* ---------- 8. Servidor real: archivos, salas y sincronización ---------- */
  sec('8. Servidor real (server.js)');
  { const h=await pide('/health'); let hj={}; try{hj=JSON.parse(h.body);}catch(e){} t(h.status===200&&hj.ok===true&&hj.sync===true,'/health responde y anuncia la sincronización',h.body);
    const i=await pide('/'), i2=await pide('/index.html'); t(i.status===200&&/text\/html/.test(i.headers['content-type'])&&i.body===i2.body&&i.body.includes('js/app.js'),'la raíz sirve index.html');
    const refs=[...i.body.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m=>m[1]); let malos=[]; for(const r of refs){ const q=await pide('/'+r); if(q.status!==200||!(r.endsWith('.js')?/javascript/:/text\/css/).test(q.headers['content-type'])||q.headers['x-content-type-options']!=='nosniff') malos.push(r); } t(refs.length===14&&malos.length===0,'los 14 archivos que pide la página existen, con su tipo y sin "sniffing"',[refs.length,malos]);
    const gz=await pide('/js/scenes.js',{headers:{'accept-encoding':'gzip'}}); t(gz.headers['content-encoding']==='gzip'&&Number(gz.headers['content-length'])<20000,'el texto viaja comprimido',gz.headers['content-length']);
    const et=await pide('/js/app.js'), nm=await pide('/js/app.js',{headers:{'if-none-match':et.headers.etag}}); t(!!et.headers.etag&&nm.status===304,'un archivo sin cambios responde 304');
    const tr=[]; for(const r of ['/../server.js','/..%2fserver.js','/%2e%2e/package.json','/js/../../server.js','/server.js','/package.json','/.git/config','/nada.html']) { const q=await pide(r); if(q.status!==404&&q.status!==400) tr.push(r+':'+q.status); if(/createServer|"scripts"/.test(q.body)) tr.push(r+':FUGA'); } t(tr.length===0,'no se sirve nada fuera de public/',tr);
    const J={'content-type':'application/json'}, P=(ruta,body)=>pide(ruta,{method:'POST',headers:J,body});
    t((await P('/api/sala/t-api','{"op":"update","d":{"a":1}}')).status===409,'update en una sala sin partida → 409');
    t((await P('/api/sala/t-api','{no json')).status===400&&(await P('/api/sala/t-api','{"op":"borra","d":{}}')).status===400&&(await P('/api/sala/t-api','{"op":"set","d":[1]}')).status===400,'peticiones mal formadas → 400');
    t((await P('/api/sala/Mala_Sala!','{"op":"set","d":{}}')).status===400&&(await pide('/api/sala/'+'x'.repeat(41)+'/eventos')).status===400,'nombres de sala no válidos → 400');
    t((await pide('/api/sala')).status===405&&(await pide('/api/sala/t-api',{method:'PUT'})).status===405&&(await pide('/api/otra')).status===404&&(await pide('/',{method:'DELETE'})).status===405,'métodos y rutas no previstos se rechazan');
    t((await P('/api/sala/t-api','{"op":"set","d":{"rev":1,"jug":{"a":{"n":"Ana"}},"lista":[1,2]}}')).status===204&&(await P('/api/sala/t-api','{"op":"update","d":{"jug":{"b":{"n":"Bia"}},"lista":[3],"__proto__":{"pwn":1},"constructor":{"prototype":{"pwn":1}}}}')).status===204,'set y update se aceptan');
    const ev=await new Promise(res=>{ const r=http.get(ORIGEN+'/api/sala/t-api/eventos',q=>{ let buf=''; q.on('data',x=>{ buf+=x; if(buf.includes('data: ')){ r.destroy(); res({tipo:q.headers['content-type'],buf}); } }); }); r.on('error',()=>{}); });
    let doc={}; try{doc=JSON.parse(ev.buf.split('data: ')[1].split('\n')[0]);}catch(e){} t(/event-stream/.test(ev.tipo)&&doc.exists&&doc.data.jug.a.n==='Ana'&&doc.data.jug.b.n==='Bia'&&doc.data.lista.join()==='3'&&doc.data.rev===1,'el flujo de eventos entrega la partida: los objetos se mezclan y las listas se reemplazan',doc);
    t(({}).pwn===undefined&&!('pwn' in (doc.data||{}))&&(await pide('/health')).status===200,'un parche con __proto__ no contamina ni tumba el servidor');
    t((await P('/api/sala/t-api',JSON.stringify({op:'update',d:{x:'y'.repeat(70000)}}))).status===413,'una escritura enorme → 413'); const tras=await new Promise(res=>{ const r=http.get(ORIGEN+'/api/sala/t-api/eventos',q=>{ let buf=''; q.on('data',x=>{ buf+=x; if(buf.includes('data: ')){ r.destroy(); res(buf); } }); }); }); t(tras.includes('"Ana"')&&!tras.includes('yyyy'),'y la partida anterior se conserva'); }
  { /* sesiones con código en la API */
    const J={'content-type':'application/json'}, P=(ruta,o)=>pide(ruta,{method:'POST',headers:J,body:JSON.stringify(o)}), G=async ruta=>{ const q=await pide(ruta); try{ return JSON.parse(q.body); }catch(e){ return {status:q.status}; } };
    const c1=await pide('/api/sala',{method:'POST'}), c2=await pide('/api/sala',{method:'POST'}); let k1='',k2=''; try{ k1=JSON.parse(c1.body).codigo; k2=JSON.parse(c2.body).codigo; }catch(e){}
    t(c1.status===201&&/^\d{6}$/.test(k1)&&/^\d{6}$/.test(k2)&&k1!==k2,'abrir sesión devuelve códigos de 6 cifras distintos',[k1,k2]);
    let i=await G('/api/sala/'+k1+'?u=disp-aaaa'); t(i.existe===false&&i.cerrada===false&&i.miembro===false,'un código recién abierto aún no tiene partida',i);
    i=await G('/api/sala/000001'); t(i.existe===false,'un código que nadie abrió no existe',i);
    t((await P('/api/sala/'+k1,{op:'set',u:'disp-aaaa',d:{rev:1,cerrada:false,disp:{'disp-aaaa':{t:1}},jug:{}}})).status===204&&(await P('/api/sala/'+k1,{op:'update',u:'disp-bbbb',d:{disp:{'disp-bbbb':{t:2}}}})).status===204,'con la sesión abierta, otro dispositivo entra');
    t((await P('/api/sala/'+k1,{op:'update',u:'disp-aaaa',d:{cerrada:true}})).status===204,'quien organiza cierra la sesión');
    i=await G('/api/sala/'+k1+'?u=disp-bbbb'); const i2=await G('/api/sala/'+k1+'?u=disp-cccc'), i3=await G('/api/sala/'+k1);
    t(i.existe&&i.cerrada&&i.miembro&&i2.cerrada&&!i2.miembro&&!i3.miembro,'el servidor distingue quién estaba dentro',[i,i2,i3]);
    const st=async ruta=>new Promise(res=>{ const r=http.get(ORIGEN+ruta,q=>{ res(q.statusCode); r.destroy(); }); r.on('error',()=>res(0)); });
    t((await st('/api/sala/'+k1+'/eventos?u=disp-cccc'))===403&&(await st('/api/sala/'+k1+'/eventos'))===403&&(await st('/api/sala/'+k1+'/eventos?u=disp-bbbb'))===200,'sesión cerrada: solo escucha quien estaba dentro');
    const ints=[]; for(const u of ['disp-cccc','','__proto__','constructor','toString','hasOwnProperty','disp','x','a'.repeat(41),'disp-aaaa ','DISP-AAAA']) ints.push((await P('/api/sala/'+k1,{op:'update',u,d:{intruso:1}})).status); ints.push((await P('/api/sala/'+k1,{op:'set',u:'disp-cccc',d:{rev:9,disp:{'disp-cccc':{t:1}}}})).status); ints.push((await P('/api/sala/'+k1,{op:'update',d:{disp:{'disp-cccc':{t:1}},cerrada:false}})).status);
    i=await G('/api/sala/'+k1+'?u=disp-cccc'); t(ints.every(x=>x===403)&&i.cerrada&&!i.miembro,'sesión cerrada: nadie de fuera escribe, se cuela ni la reabre',ints);
    t((await P('/api/sala/'+k1,{op:'update',u:'disp-bbbb',d:{beat:2}})).status===204&&(await P('/api/sala/'+k1,{op:'update',u:'disp-aaaa',d:{cerrada:false}})).status===204&&(await P('/api/sala/'+k1,{op:'update',u:'disp-cccc',d:{disp:{'disp-cccc':{t:3}}}})).status===204,'quien estaba dentro sigue escribiendo; al reabrir, vuelve a entrar gente nueva'); }
  { const real=(n,extra={})=>nueva({n,real:true,url:ORIGEN+'/',...extra}), cod=async(p,c)=>{ await p.fill('#in-codigo',c); await p.press('#in-codigo','Enter'); await w(p,600); }, info=async c=>{ try{ return JSON.parse((await pide('/api/sala/'+c)).body); }catch(e){ return {}; } };
    const CERRADA='Esa sesión ya ha salido y no admite a más personas.';
    const A=await real('RA',{vp:{width:1280,height:800}}), B=await real('RB'), C=await real('RC',{vp:{width:360,height:640}}); await w(A,700);
    t((await txt(A,'[data-act="crear"]'))==='Abrir una sesión nueva'&&!!(await A.$('#f-codigo'))&&!(await has(A,'entrar'))&&(await A.$eval('#estado',e=>e.hidden)),'[sesión] la portada ofrece abrir una sesión nueva o escribir un código'); await noDesborda(C,'[sesión] portada con el campo del código a 360 px'); t(!(await C.$('.tres'))&&!(await C.$('.home ol'))&&!/Gira la ruleta|desde su móvil/.test(await txt(C,'.home .txt')),'[sesión] la portada termina en el campo del código, sin los tres pasos');
    await A.click('[data-act="crear"]'); await A.waitForSelector('.pin'); const codigo=(await txt(A,'.pin')).replace(/\s/g,'');
    t(/^\d{6}$/.test(codigo)&&A.url().endsWith('?sala='+codigo)&&(await txt(A,'#estado'))==='En vivo','[sesión] quien abre recibe un código de 6 cifras y queda "En vivo"',codigo);
    await A.fill('#in-nombre','Leo'); await A.press('#in-nombre','Enter'); await w(A,300);
    await cod(B,codigo==='999999'?'111111':'999999'); t((await txt(B,'.aviso-ses'))==='No hay ninguna sesión con ese código.'&&!(await B.$('.pin'))&&!B.url().includes('sala='),'[sesión] un código que no existe avisa y no entra',await txt(B,'.aviso-ses'));
    await cod(B,' '+codigo.slice(0,3)+' '+codigo.slice(3)+' '); t((await txt(B,'.cab h2'))==='¿Quiénes caminan hoy?'&&((await txt(B,'.pin'))||'').replace(/\s/g,'')===codigo&&B.url().endsWith('?sala='+codigo)&&(await txt(B,'#estado'))==='En vivo','[sesión] con el código (aunque lleve espacios) se entra en la sesión');
    await C.goto(ORIGEN+'/?sala='+codigo); await w(C,700); t(!!(await has(C,'entrar'))&&/Sesión/.test(await txt(C,'.home .ref'))&&/1 caminante/.test(await txt(C,'.home .ref')),'[sesión] el enlace con el código lleva a la portada de esa sesión',await txt(C,'.home .ref')); await C.click('[data-act="entrar"]'); await w(C,300); await noDesborda(C,'[sesión] inscripción con el código a 360 px');
    await Promise.all([ (async()=>{await B.fill('#in-nombre','Catalina'); await B.press('#in-nombre','Enter');})(), (async()=>{await A.fill('#in-nombre','Abuela Carmen'); await A.press('#in-nombre','Enter');})() ]); await w(A,600);
    const lim=async p=>(await p.$$eval('.nombres li',l=>l.map(x=>x.textContent.replace(/[×]|\(tú\)/g,'').trim()))).sort().join('|');
    t((await lim(A))==='Abuela Carmen|Catalina|Leo'&&(await lim(A))===(await lim(B))&&(await lim(B))===(await lim(C)),'[real] dos altas simultáneas: no se pierde ningún nombre',[await lim(A),await lim(B),await lim(C)]);
    const nota=p=>p.$$eval('#app .ref',x=>x.some(e=>/la sesión se cierra/.test(e.textContent)));
    t(!!(await has(A,'a-umbral'))&&!(await has(B,'a-umbral'))&&(await A.$eval('#btn-lang',e=>!e.hidden))&&(await B.$eval('#btn-lang',e=>e.hidden))&&(await nota(A))&&!(await nota(B)),'[real] quien abrió la sesión organiza (y ve que la salida cierra la sesión); el otro móvil no');
    const X=await real('RX'); await w(X,500); await X.click('[data-act="crear"]'); await X.waitForSelector('.pin'); const cod2=(await txt(X,'.pin')).replace(/\s/g,''); t(cod2!==codigo&&(await X.$$('.nombres li:not(.vacio)')).length===0,'[sesión] otra sesión tiene otro código y no ve esta partida',[codigo,cod2]); await X.context().close();
    /* preparar la salida cierra la sesión */
    await A.click('[data-act="a-umbral"]'); await w(A,400); await iguales([A,B,C],'.cab h2','[real] umbral'); let inf=await info(codigo); t(inf.existe&&inf.cerrada&&!inf.miembro,'[sesión] al preparar la salida, la sesión queda cerrada en el servidor',inf);
    const N=await real('RN'); await w(N,500); await cod(N,codigo); t((await txt(N,'.aviso-ses'))===CERRADA&&!N.url().includes('sala=')&&!(await N.$('.pin'))&&!!(await has(N,'crear')),'[sesión] cerrada: una persona nueva con el código no entra',await txt(N,'.aviso-ses'));
    await N.goto(ORIGEN+'/?sala='+codigo); await w(N,700); t((await txt(N,'.aviso-ses'))===CERRADA&&!N.url().includes('sala=')&&!(await has(N,'entrar')),'[sesión] cerrada: tampoco con el enlace');
    await B.reload(); await w(B,700); t(!!(await has(B,'entrar')),'[sesión] cerrada: quien ya estaba dentro puede recargar y volver'); await B.click('[data-act="entrar"]'); await w(B,300); t((await txt(B,'.cab h2'))===(await txt(A,'.cab h2')),'[sesión] y vuelve a la misma pantalla que todos');
    /* volver a los nombres la reabre; entra N y se vuelve a cerrar */
    await A.click('[data-act="a-nombres"]'); await w(A,400); inf=await info(codigo); await cod(N,codigo); t(!inf.cerrada&&(await txt(N,'.cab h2'))==='¿Quiénes caminan hoy?','[sesión] al volver a los nombres se reabre y entra quien faltaba',inf);
    await A.click('[data-act="a-umbral"]'); await w(A,400); await iguales([A,B,C,N],'.cab h2','[real] umbral con el cuarto móvil dentro'); await A.click('[data-act="salir"]'); await w(A,300);
    const guias=[];
    for(let k=0;k<3;k++){
      await B.click('[data-act="girar"]'); await A.waitForSelector('.elegido .nombre',{timeout:8000}); await w(A,400);
      const g=await iguales([A,B,C,N],'.elegido .nombre','[real] elegido '+(k+1)); guias.push(g); const G=g==='Catalina'?B:A;
      t((g==='Catalina')===!!(await has(B,'abrir'))&&!!(await has(A,'abrir'))&&!(await has(C,'abrir')),'[real] abre la puerta quien guía o quien organiza');
      await G.click('[data-act="abrir"]'); await w(A,350); await iguales([A,B,C,N],'.relato .cab h2','[real] título de estación '+(k+1));
      let n=0; while(await has(G,'beat-next')){ await G.click('[data-act="beat-next"]'); await w(A,220); n++; await iguales([A,B,C,N],'.relato-texto, .idea',`[real] estación ${k+1}, paso ${n}`);
        if(k===0&&n===1){ await G.reload(); await w(G,800); await G.click('[data-act="entrar"]'); await w(G,300); t(!!(await has(G,'beat-next'))&&(await txt(A,'.relato-texto'))===(await txt(B,'.relato-texto')),'[real] quien guía recarga y conserva el mando y el punto'); }
        if(k===0&&n===2){ const T=await real('RT'); await w(T,500); await cod(T,codigo); t((await txt(T,'.aviso-ses'))===CERRADA&&!(await T.$('.relato-texto')),'[sesión] a mitad del camino, quien llega tarde con el código ya no entra'); await T.context().close(); }
        if(k===1&&n===1){ /* el servidor se reinicia a mitad de partida (un despliegue nuevo) */
          const antes=await txt(A,'.relato-texto'); reinicio=true; await para(); await w(A,500); await arranca(); await w(A,3500); reinicio=false;
          inf=await info(codigo); t(inf.existe&&inf.cerrada,'[real] tras reiniciar el servidor, los móviles conectados le devuelven la partida, que sigue cerrada',inf);
          await C.reload(); await w(C,800); await C.click('[data-act="entrar"]'); await w(C,300); t((await txt(C,'.relato-texto'))===antes&&(await txt(A,'.relato-texto'))===antes&&(await txt(B,'.relato-texto'))===antes,'[real] y nadie pierde el punto del relato, tampoco quien recarga'); } }
      await iguales([A,B,C,N],'.palabra blockquote','[real] Palabra de Dios'); await G.click('[data-act="a-oracion"]'); await w(A,250); await iguales([A,B,C,N],'.tarjeta','[real] card'); await G.click('[data-act="luz"]'); await w(A,450);
    }
    t([...guias].sort().join('|')==='Abuela Carmen|Catalina|Leo','[real] cada persona guía una vez',guias); await iguales([A,B,C,N],'.final h2','[real] pantalla final'); await iguales([A,B,C,N],'.papa','[real] todos ven la misma reflexión del Papa'); const papa1=await A.evaluate(()=>S.papa);
    await B.fill('#in-palabra','Ternura'); await B.press('#in-palabra','Enter'); await N.fill('#in-palabra','Paz'); await N.press('#in-palabra','Enter'); await w(A,600); const pal=await iguales([A,B,C,N],'#palabras','[real] palabras del pesebre'); t(pal==='TernuraPaz'||pal==='PazTernura','[real] las palabras llegan a todos',pal);
    t(!!(await A.$('#app [data-act="crear"]'))&&!(await B.$('#app [data-act="crear"]')),'[real] solo quien organiza empieza otro camino');
    /* otro camino en la misma sesión: mismo código, abierta de nuevo, y los de antes siguen dentro */
    await A.click('#app [data-act="crear"]'); await w(A,500); await iguales([A,B,C,N],'.cab h2','[sesión] otro camino: todos vuelven a la inscripción'); inf=await info(codigo);
    t(((await txt(B,'.pin'))||'').replace(/\s/g,'')===codigo&&inf.existe&&!inf.cerrada&&(await B.$$('.nombres li:not(.vacio)')).length===0,'[sesión] el código es el mismo, la lista empieza vacía y la sesión vuelve a estar abierta',inf);
    await A.fill('#in-nombre','Leo'); await A.press('#in-nombre','Enter'); await w(A,300); await A.click('[data-act="a-umbral"]'); await w(A,500);
    t((await txt(B,'.cab h2'))==='Antes de salir'&&(await txt(C,'.cab h2'))==='Antes de salir'&&(await txt(N,'.cab h2'))==='Antes de salir'&&!(await B.$('.aviso-ses')),'[sesión] al cerrar de nuevo, quienes ya estaban en la sesión siguen dentro');
    { /* segundo camino en la misma sesión: la reflexión cambia, porque todos publicaron la que ya vieron */
      await w(A,400); const vis=await A.evaluate(p=>Object.values(S.vis||{}).filter(v=>v&&Array.isArray(v.l)&&v.l.includes(p)).length,papa1); t(vis>=3,'[real] al empezar otro camino, cada dispositivo publica las reflexiones que ya vio',vis);
      await A.click('[data-act="salir"]'); await w(A,300); await A.click('[data-act="girar"]'); await A.waitForSelector('[data-act="abrir"]',{timeout:8000}); await A.click('[data-act="abrir"]'); while(await has(A,'beat-next')){ await A.click('[data-act="beat-next"]'); await w(A,60); } await A.click('[data-act="a-oracion"]'); await w(A,150); await A.click('[data-act="luz"]'); await w(A,600);
      const papa2=await iguales([A,B,C,N],'.papa','[real] segundo camino: de nuevo la misma reflexión para todos'); t((await A.evaluate(()=>S.papa))!==papa1&&(await B.evaluate(()=>S.papa))!==papa1,'[real] y es distinta de la del primer camino',[papa1,await A.evaluate(()=>S.papa)]);
      await A.click('#app [data-act="crear"]'); await w(A,500); await A.fill('#in-nombre','Leo'); await A.press('#in-nombre','Enter'); await w(A,300); await A.click('[data-act="a-umbral"]'); await w(A,500); }
    await B.click('[data-act="inicio"]'); t(!!(await has(B,'salir-sesion')),'[sesión] desde la portada se puede dejar la sesión'); await B.click('[data-act="salir-sesion"]'); await w(B,200); t(!!(await B.$('#f-codigo'))&&!B.url().includes('sala=')&&(await B.$eval('#estado',e=>e.hidden)),'[sesión] "Usar otro código" vuelve a la portada sin sesión');
    await cod(B,codigo); t((await txt(B,'.cab h2'))==='Antes de salir','[sesión] y quien ya estaba dentro puede volver con el código aunque esté cerrada');
    for(const p of [A,B,C,N]) await p.context().close();
    /* el archivo único (el que se publica como artefacto de Claude) */
    execFileSync(process.execPath,[path.join(RAIZ,'scripts','build-single.js')],{stdio:'ignore'}); const unico=fs.readFileSync(path.join(RAIZ,'dist','index.html'),'utf8');
    t(!/<script src=|href="css\//.test(unico)&&!unico.includes('camino-belen-dispositivo')&&unico.includes('const EST_IT'),'el archivo único lleva todo dentro y no incluye el adaptador de red');
    const F=await nueva({n:'unico',sinIr:true}); await F.goto('file://'+path.join(RAIZ,'dist','index.html')); await w(F,400); await F.click('[data-act="crear"]'); await F.fill('#in-nombre','Ana'); await F.press('#in-nombre','Enter'); await F.click('[data-act="a-umbral"]'); await F.click('[data-act="salir"]'); await F.click('[data-act="girar"]'); await F.waitForSelector('[data-act="abrir"]'); await F.click('[data-act="abrir"]'); while(await has(F,'beat-next')) await F.click('[data-act="beat-next"]'); await F.click('[data-act="a-oracion"]'); await F.click('[data-act="luz"]');
    t((await txt(F,'.final h2'))==='Dios-con-nosotros'&&(await F.$eval('#estado',e=>e.hidden)),'el archivo único se juega entero abierto como archivo, en un solo dispositivo'); await F.context().close(); }

  /* ---------- 9. Analítica con PostHog: opcional, y sin datos personales ---------- */
  sec('9. Analítica (PostHog), opcional');
  { const otro=async(puerto,env)=>{ const pr=spawn(process.execPath,[path.join(RAIZ,'server.js')],{env:{...process.env,PORT:String(puerto),...env},stdio:'ignore'}); for(let i=0;i<60;i++){ try{ const r=await fetch(`http://localhost:${puerto}/health`); if(r.ok) return {pr,salud:await r.json()}; }catch(e){} await new Promise(r=>setTimeout(r,100)); } pr.kill(); throw new Error('el servidor de analítica no arranca'); };
    const TOKEN='phc_'+'T'.repeat(40), HOST='https://eu.i.posthog.com', LANGS6=['es','pt','it','en','de','fr'];
    const STUB=`(function(){ const q=window.posthog||[], R=window.__ph={init:null,cap:[],exc:[],n:0}; const real={captureException(e,p){ R.exc.push({error:e instanceof Error,m:String(e&&e.message),p:p||{}}); }, init(k,c){ R.n++; R.init={k,c:Object.assign({},c,{before_send:typeof c.before_send})}; real._bs=c.before_send; }, capture(n,p){ let ev={event:n,properties:Object.assign({$current_url:location.href,$set_once:{$initial_current_url:location.href}},p)}; if(real._bs) ev=real._bs(ev); R.cap.push(ev); }}; (q._i||[]).forEach(a=>real.init(a[0],a[1])); for(const it of q) if(Array.isArray(it)&&typeof real[it[0]]==='function') real[it[0]].apply(real,it.slice(1)); window.posthog=real; })();`;
    /* sin variables: nada de PostHog */
    { const h=JSON.parse((await pide('/health')).body); t(!('ph' in h),'sin variables de entorno, /health no trae configuración de analítica',h);
      const ctx=await b.newContext({locale:'es-ES'}), p=await ctx.newPage(), fuera=[]; p.on('request',r=>{ if(/posthog/i.test(r.url())) fuera.push(r.url()); }); await p.addInitScript(()=>{window.__RAPIDO=true;});
      await p.goto(ORIGEN+'/'); await w(p,700); await p.click('[data-act="crear"]'); await p.waitForSelector('#in-nombre'); await w(p,300);
      const e=await p.evaluate(()=>({on:Ana.on,cola:Ana.cola,ph:typeof window.posthog,sin:(()=>{ try{ Ana.ev('x',{a:1}); Ana.error(new Error('x'),'prueba'); return true; }catch(e){ return false; } })()}));
      t(fuera.length===0&&e.on===false&&e.cola===null&&e.ph==='undefined'&&e.sin,'sin configuración, el juego no carga ni envía nada a PostHog, y los eventos no hacen nada',[fuera,e]); await ctx.close(); }
    /* variables mal puestas: tampoco */
    for(const [k,h,m] of [['no-vale',HOST,'token sin forma de token'],[TOKEN,'http://eu.i.posthog.com','host sin https'],[TOKEN,'https://x.test/"><script>','host con caracteres raros'],[TOKEN,'','host vacío']]){ const s=await otro(8771,{POSTHOG_PROJECT_TOKEN:k,POSTHOG_HOST:h}); t(!('ph' in s.salud),'no se activa la analítica con '+m,s.salud); s.pr.kill(); await new Promise(r=>setTimeout(r,150)); }
    /* con variables: se carga, con la configuración de privacidad, y los eventos no llevan nombres ni textos */
    { const s=await otro(8772,{POSTHOG_PROJECT_TOKEN:TOKEN,POSTHOG_HOST:HOST+'/'}); t(s.salud.ph&&s.salud.ph.k===TOKEN&&s.salud.ph.h===HOST,'con las dos variables, /health entrega token y host (sin barra final)',s.salud);
      const ctx=await b.newContext({locale:'es-ES',viewport:{width:390,height:844}}), p=await ctx.newPage(), pedidas=[], ex=[]; p.on('pageerror',e=>ex.push(e.message)); p.on('console',m=>{ if(m.type()==='error') ex.push(m.text()); });
      await ctx.route(/posthog\.com/,r=>{ const u=r.request().url(); pedidas.push(u); return u==='https://eu-assets.i.posthog.com/static/array.js'?r.fulfill({contentType:'application/javascript',body:STUB}):r.fulfill({status:204,body:''}); });
      await p.addInitScript(()=>{window.__RAPIDO=true;}); await p.goto('http://localhost:8772/?utm_source=prueba'); await p.waitForFunction(()=>window.__ph&&window.__ph.init,null,{timeout:8000});
      await p.click('[data-act="crear"]'); await p.waitForSelector('#in-nombre'); await p.fill('#in-nombre','NombreSecreto'); await p.press('#in-nombre','Enter'); const conSala=/\?sala=\d{6}$/.test(p.url());
      await p.selectOption('#sel-lang','fr'); await p.click('[data-act="a-umbral"]'); await p.click('[data-act="salir"]'); await p.click('[data-act="girar"]'); await p.waitForSelector('[data-act="abrir"]',{timeout:9000}); await p.click('[data-act="abrir"]');
      while(await p.$('[data-act="beat-next"]')){ await p.click('[data-act="beat-next"]'); await w(p,30); } await p.click('[data-act="a-oracion"]'); await p.click('[data-act="luz"]'); await p.waitForSelector('.final');
      await p.fill('#in-palabra','PalabraSecreta'); await p.press('#in-palabra','Enter'); await p.evaluate(()=>{ const a=document.querySelector('.papa a'); a.addEventListener('click',e=>e.preventDefault()); a.click(); }); await w(p,200);
      const r=await p.evaluate(()=>({init:window.__ph.init,n:window.__ph.n,cap:window.__ph.cap,on:Ana.on,cookie:document.cookie,ls:Object.keys(localStorage).filter(k=>/ph_|posthog/i.test(k)),limpia:Ana.sinSala(location.origin+'/?sala=123456&utm_source=x')}));
      const c=r.init.c, ev=n=>r.cap.filter(e=>e.event===n), todo=JSON.stringify(r.cap), pr=n=>(ev(n)[0]||{}).properties||{};
      t(r.n===1&&r.init.k===TOKEN&&c.api_host===HOST&&c.defaults==='2026-08-30','PostHog se inicia una sola vez, con el token y el host del servidor',r.init);
      t(c.cookieless_mode==='always'&&c.persistence===undefined&&c.capture_exceptions===true&&c.autocapture===false&&c.disable_session_recording===true&&c.person_profiles==='identified_only'&&c.before_send==='function'&&r.cookie===''&&r.ls.length===0,'configuración: sin cookies ni almacenamiento, sin captura automática de clics, sin grabación, sin perfiles, y con captura de errores',[c,r.cookie,r.ls]);
      t(pedidas.includes('https://eu-assets.i.posthog.com/static/array.js')&&pedidas.every(u=>/^https:\/\/eu(-assets)?\.i\.posthog\.com\//.test(u)),'la biblioteca se pide a la nube europea de PostHog',pedidas);
      t(ev('journey_created').length===1&&ev('journey_started').length===1&&pr('journey_started').players===1&&ev('station_completed').length===1&&pr('station_completed').station==='nacimiento'&&pr('station_completed').position===1&&pr('station_completed').stations===1&&ev('journey_finished').length===1&&ev('manger_word_left').length===1&&ev('reflection_opened').length===1&&/^(francis|leo-xiv)$/.test(pr('reflection_opened').pope)&&ev('language_changed').length===1&&pr('language_changed').language==='fr','un camino completo deja los eventos del juego, una vez cada uno',r.cap.map(e=>e.event));
      t(r.cap.every(e=>e.event==='language_changed'||(e.properties.mode==='session'&&LANGS6.includes(e.properties.language)))&&pr('journey_finished').language==='fr','cada evento dice el idioma y si es sesión o un solo dispositivo',r.cap.map(e=>[e.event,e.properties.language,e.properties.mode]));
      t(conSala&&!todo.includes('NombreSecreto')&&!todo.includes('PalabraSecreta')&&!/sala=/.test(todo)&&r.limpia===`http://localhost:8772/?utm_source=x`,'ningún evento lleva nombres, palabras escritas ni el código de la sesión',todo.slice(0,300));
      { const e=await p.evaluate(async()=>{ const antes=window.__ph.exc.length; Ana.error({code:'unavailable'},'sync_write'); Ana.error(new Error('fallo de prueba'),'sync_init'); Ana.error('texto','otro'); const mira=Red.salas.mira; Red.salas.mira=()=>{ throw new Error('sin red'); }; const r=await Red.conecta('123456'); Red.salas.mira=mira; return {antes,r,exc:window.__ph.exc}; });
        t(e.antes===0&&e.exc.length===4&&e.exc.every(x=>x.error)&&e.exc[0].m==='unavailable'&&e.exc[0].p.where==='sync_write'&&e.exc[1].m==='fallo de prueba'&&e.exc[2].m==='texto'&&e.r==='ses_error'&&e.exc[3].m==='sin red'&&e.exc[3].p.where==='session_lookup','los fallos que el juego atrapa llegan a PostHog como errores, con el paso en que ocurrieron; un camino sin fallos no envía ninguno',e);
        t(!JSON.stringify(e.exc).includes('NombreSecreto')&&!JSON.stringify(e.exc).includes('PalabraSecreta'),'los errores no llevan nombres ni palabras escritas'); }
      t(ex.length===0,'la analítica no produce errores en la página',ex); await ctx.close(); s.pr.kill(); }
    /* archivo único (artefacto de Claude): sin PostHog */
    { execFileSync(process.execPath,[path.join(RAIZ,'scripts','build-single.js')],{stdio:'ignore'}); const d=fs.readFileSync(path.join(RAIZ,'dist','index.html'),'utf8'); t(!/posthog/i.test(d)&&d.includes('const Ana={ev(){},error(){}};'),'el archivo único no lleva PostHog: los eventos son un objeto que no hace nada'); } }

  sec('Errores de consola'); t(errs.length===0,'ningún error de consola ni excepción en toda la batería',errs);
  console.log(`\nRESULTADO: ${ok} comprobaciones correctas, ${ko} fallidas`); if(ko) console.log(fallos.map(f=>' - '+f).join('\n'));
  await b.close(); await para(); process.exit(ko?1:0);
})().catch(async e=>{console.error('FAIL',e); await para(); process.exit(2);});
