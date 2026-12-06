/* Fuerza bruta: (A) carga, concurrencia y entradas malformadas contra el servidor; (B) "monos" que pulsan al azar en cuatro
   dispositivos a la vez, en los seis idiomas, con recargas, cambios de tamaño, nombres hostiles, acciones forzadas y un reinicio
   del servidor; (C) lo mismo en un solo dispositivo, también con el archivo único. Tras cada tanda se comprueba que no hay errores,
   que todos los dispositivos ven la misma partida, que el estado es coherente y que nada se desborda.
   Uso: npm run test:estres   ·   mismas variables que suite.js (PW, CHROME). SEMILLAS=1,2,3 y PASOS=450 para ajustar. */
const {chromium}=require(process.env.PW||'playwright'); const fs=require('fs'), http=require('http'), net=require('net'), path=require('path'), {spawn,execFileSync}=require('child_process');
let ok=0, ko=0; const fallos=[];
const t=(c,m,extra)=>{ if(c){ok++;} else {ko++; fallos.push(m+(extra!==undefined?' → '+JSON.stringify(extra).slice(0,600):'')); console.log('  ✗ '+m, extra!==undefined?JSON.stringify(extra).slice(0,600):'');} };
const sec=n=>console.log('\n== '+n), duerme=ms=>new Promise(r=>setTimeout(r,ms));
const RAIZ=path.resolve(__dirname,'..'), SEMILLAS=(process.env.SEMILLAS||'1,2,3').split(',').map(Number), PASOS=Number(process.env.PASOS)||450;
function azar(s){ return ()=>{ s|=0; s=s+0x6D2B79F5|0; let x=Math.imul(s^s>>>15,1|s); x=x+Math.imul(x^x>>>7,61|x)^x; return ((x^x>>>14)>>>0)/4294967296; }; }
const agente=new http.Agent({keepAlive:true,maxSockets:64});
function Servidor(puerto,env={}){ const origen='http://127.0.0.1:'+puerto; let proc=null, salidas=0;
  const pide=(ruta,opt={})=>new Promise(res=>{ let r; try{ r=http.request(origen+ruta,{method:opt.method||'GET',headers:opt.headers||{},agent:opt.agente===false?undefined:agente},q=>{ const c=[]; q.on('data',x=>c.push(x)); q.on('end',()=>res({status:q.statusCode,headers:q.headers,body:Buffer.concat(c).toString('utf8')})); }); }catch(e){ return res({status:-1,body:String(e.message)}); } r.on('error',e=>res({status:0,body:String(e.message)})); if(opt.body!==undefined) r.write(opt.body); r.end(); });
  const arranca=async()=>{ proc=spawn(process.execPath,[path.join(RAIZ,'server.js')],{env:{...process.env,PORT:String(puerto),POSTHOG_PROJECT_TOKEN:'',POSTHOG_HOST:'',...env},stdio:'ignore'}); const p=proc; p.on('exit',c=>{ if(proc===p){ salidas++; proc=null; } }); for(let i=0;i<60;i++){ if((await pide('/health',{agente:false})).status===200) return; await duerme(100); } throw new Error('el servidor no arranca'); };
  const para=async()=>{ if(!proc) return; const p=proc; proc=null; await new Promise(r=>{ p.on('exit',r); p.kill('SIGTERM'); }); };
  const foto=sala=>new Promise(res=>{ const r=http.get(origen+'/api/sala/'+sala+'/eventos',q=>{ if(q.statusCode!==200){ r.destroy(); return res(null); } let buf=''; q.on('data',x=>{ buf+=x; const m=/data: (.*)\n/.exec(buf); if(m){ r.destroy(); try{res(JSON.parse(m[1]));}catch(e){res(null);} } }); }); r.on('error',()=>res(null)); });
  return {origen,pide,arranca,para,foto,get caidas(){return salidas;},get vivo(){return !!proc;}};
}
const J={'content-type':'application/json'};

(async()=>{
  /* ================= A. Servidor ================= */
  sec('A. Servidor: concurrencia, difusión, entradas malformadas, límites');
  { const sv=Servidor(8768,{MAX_SALAS:'120'}); await sv.arranca(); const P=(ruta,body)=>sv.pide(ruta,{method:'POST',headers:J,body});
    /* 400 escrituras simultáneas sobre la misma partida: no se pierde ninguna */
    await P('/api/sala/carga','{"op":"set","d":{"rev":1,"jug":{}}}');
    const rs=await Promise.all(Array.from({length:400},(_,i)=>P('/api/sala/carga',JSON.stringify({op:'update',d:{jug:{['k'+i]:{n:'N'+i,t:i}}}}))));
    const f1=await sv.foto('carga'); t(rs.every(r=>r.status===204)&&f1&&Object.keys(f1.data.jug).length===400,'400 escrituras simultáneas: todas aceptadas y ninguna perdida',[rs.filter(r=>r.status!==204).length,f1&&Object.keys(f1.data.jug).length]);
    /* 150 oyentes reciben el mismo cambio */
    const oy=[], recibidos=new Set(); await Promise.all(Array.from({length:150},(_,i)=>new Promise(res=>{ const r=http.get(sv.origen+'/api/sala/coro/eventos',q=>{ let prim=true; q.on('data',x=>{ if(prim){prim=false; res();} if(String(x).includes('"marca":"hola"')) recibidos.add(i); }); }); r.on('error',()=>{}); oy.push(r); })));
    await P('/api/sala/coro','{"op":"set","d":{"rev":1,"marca":"hola"}}'); for(let i=0;i<30&&recibidos.size<150;i++) await duerme(100);
    t(recibidos.size===150,'150 dispositivos escuchando la misma sala reciben el cambio',recibidos.size);
    let h=JSON.parse((await sv.pide('/health')).body); t(h.oyentes===150,'el servidor cuenta 150 oyentes',h.oyentes); oy.forEach(r=>r.destroy()); await duerme(400);
    h=JSON.parse((await sv.pide('/health')).body); t(h.oyentes===0,'al desconectarse, no queda ningún oyente colgado',h.oyentes);
    /* partidas muy profundas o enormes */
    const hondo=n=>'{"a":'.repeat(n)+'1'+'}'.repeat(n);
    const r1=await P('/api/sala/hondo','{"op":"set","d":'+hondo(9000)+'}'), r2=await P('/api/sala/hondo','{"op":"update","d":'+hondo(9000)+'}'), r3=await P('/api/sala/hondo','{"op":"update","d":'+hondo(9000)+'}');
    t([r1,r2,r3].every(r=>[204,400,409,413].includes(r.status))&&(await sv.pide('/health')).status===200,'un JSON anidado 9000 niveles se rechaza o se acepta, pero no tumba el servidor',[r1.status,r2.status,r3.status]);
    const grande=JSON.stringify({op:'set',d:{rev:1,jug:Object.fromEntries(Array.from({length:14},(_,i)=>['k'+i,{n:'Nombre muy largo '+i,t:i}])),pal:Object.fromEntries(Array.from({length:120},(_,i)=>['p'+i,{p:'Palabra número '+i,t:i}])),plan:Array(14).fill('nacimiento'),hechos:Array.from({length:14},(_,i)=>({n:'Nombre muy largo '+i,id:'nacimiento'}))}});
    t((await P('/api/sala/grande',grande)).status===204,'una partida real de 14 personas con 120 palabras cabe de sobra',grande.length);
    /* peticiones al azar: métodos, rutas y cuerpos rotos */
    const r=azar(7), pick=a=>a[Math.floor(r()*a.length)], basura=n=>Array.from({length:n},()=>String.fromCharCode(32+Math.floor(r()*95))).join('');
    const metodos=['GET','POST','PUT','DELETE','HEAD','OPTIONS','PATCH'], rutas=()=>pick(['/','/index.html','/js/app.js','/api/sala/'+basura(1+Math.floor(r()*8)).replace(/[^a-z0-9-]/gi,'x').toLowerCase(),'/api/sala/'+encodeURIComponent(basura(12)),'/api/sala/a/eventos/'+basura(3),'/api/'+basura(6).replace(/[#? ]/g,''),'/'+encodeURIComponent(basura(20)),'/..%2f..%2fetc%2fpasswd','/%2e%2e/%2e%2e/server.js','/js/%2e%2e/%2e%2e/package.json','/%00','/%zz','/%E0%A4%A','/'+'a'.repeat(6000),'/js//app.js','/css/../js/app.js','//evil.example/x','/health/x','/api/sala//eventos','/?sala='+encodeURIComponent(basura(30)),'/index.html?'+'x='.repeat(500)]);
    const cuerpos=()=>pick(['','{','null','[]','"x"','{"op":"set"}','{"op":"set","d":null}','{"op":"set","d":"x"}','{"op":"update","d":{"__proto__":{"a":1}}}','{"op":"set","d":{"constructor":{"prototype":{"a":1}}}}','{"op":"set","d":{"a":'+'['.repeat(3000)+']'.repeat(3000)+'}}',basura(200),'\u0000\u0001\u0002','{"op":"set","d":{"rev":1e400}}','{"op":"set","d":{"😀":"🎄","rev":-1}}',JSON.stringify({op:'update',d:{x:basura(5000)}}),'{"op":"update","d":{"jug":"texto en vez de objeto","hechos":{"no":"lista"},"plan":7}}']);
    const raras={}; let n5=0, n0=0; const lote=[];
    for(let i=0;i<1500;i++){ const m=pick(metodos); lote.push(sv.pide(rutas(),{method:m,headers:J,body:['POST','PUT','PATCH'].includes(m)?cuerpos():undefined}).then(q=>{ if(q.status>=500&&q.status!==503) n5++; if(q.status===0) n0++; if(![200,204,304,400,404,405,409,413,414,431,503,-1].includes(q.status)) raras[q.status]=(raras[q.status]||0)+1; })); if(lote.length>=50){ await Promise.all(lote.splice(0)); } }
    await Promise.all(lote);
    t(n5===0&&n0===0&&Object.keys(raras).length===0,'1500 peticiones al azar: ninguna respuesta 5xx ni conexión rota',{n5,n0,raras});
    /* bytes crudos: HTTP roto, cabeceras gigantes, cuerpos a medias */
    const crudo=(datos,cierra=300)=>new Promise(res=>{ const s=net.connect(8768,'127.0.0.1',()=>{ s.write(datos); setTimeout(()=>s.destroy(),cierra); }); let b=''; s.on('data',x=>b+=x); s.on('close',()=>res(b)); s.on('error',()=>res(b)); });
    await Promise.all(['\x00\x01\x02\x03\r\n\r\n','GET / HTTP/9.9\r\n\r\n','GET /\x00 HTTP/1.1\r\nHost: x\r\n\r\n','POST /api/sala/a HTTP/1.1\r\nHost: x\r\nContent-Length: 5000\r\n\r\n{"op":','GET / HTTP/1.1\r\nHost: x\r\nX-A: '+'a'.repeat(100000)+'\r\n\r\n','POST /api/sala/a HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\nzz\r\n','GET /api/sala/a/eventos HTTP/1.1\r\nHost: x\r\n\r\n','POST /api/sala/a HTTP/1.1\r\nHost: x\r\nContent-Length: 200000\r\n\r\n'+'x'.repeat(200000)].flatMap(d=>[crudo(d),crudo(d),crudo(d)]));
    await duerme(300); h=JSON.parse((await sv.pide('/health')).body||'{}'); t(h.ok===true&&h.oyentes===0&&sv.caidas===0,'tras HTTP roto, cabeceras gigantes y cuerpos a medias, el servidor sigue en pie y sin oyentes colgados',[h,sv.caidas]);
    const f2=await sv.foto('carga'); t(f2&&Object.keys(f2.data.jug).length===400&&({}).a===undefined,'y la partida de la primera prueba sigue intacta');
    /* códigos: 40 sesiones abiertas a la vez tienen códigos distintos; una sesión cerrada resiste 300 intentos */
    const cods=(await Promise.all(Array.from({length:40},()=>sv.pide('/api/sala',{method:'POST'})))).map(q=>{ try{ return JSON.parse(q.body).codigo; }catch(e){ return q.status; } });
    t(cods.every(c=>/^\d{6}$/.test(c))&&new Set(cods).size===40,'40 sesiones abiertas a la vez: 40 códigos de 6 cifras distintos',cods.filter(c=>!/^\d{6}$/.test(c)).slice(0,5));
    const kc=cods[0]; await P('/api/sala/'+kc,JSON.stringify({op:'set',u:'anfitrion1',d:{rev:1,cerrada:true,disp:{anfitrion1:{t:1},dentro22:{t:2}},jug:{}}}));
    const us=()=>pick(['','x','intruso'+Math.floor(r()*1e6),'__proto__','constructor','disp','toString','valueOf','anfitrion1 ','ANFITRION1','dentro2','dentro222',basura(8),basura(30),'a'.repeat(50),'../anfitrion1','anfitrion1%00','null','0']);
    const ataques=await Promise.all(Array.from({length:300},(_,i)=>{ const u=us(), d=pick([{cerrada:false},{disp:{[u||'x']:{t:1}}},{rev:99,pantalla:'final'},{disp:null},{cerrada:0}]); return i%3===0?new Promise(res=>{ const q=http.get(sv.origen+'/api/sala/'+kc+'/eventos?u='+encodeURIComponent(u),w=>{ res(w.statusCode); q.destroy(); }); q.on('error',()=>res(0)); }):P('/api/sala/'+kc,JSON.stringify({op:i%3===1?'update':'set',u,d})).then(q=>q.status); }));
    const fk=await sv.foto(kc), ik=JSON.parse((await sv.pide('/api/sala/'+kc+'?u=intruso1')).body);
    t(ataques.every(x=>x===403)&&ik.cerrada&&!ik.miembro&&fk===null,'una sesión cerrada rechaza 300 intentos de escuchar, escribir, colarse o reabrirla',[...new Set(ataques)]);
    t((await P('/api/sala/'+kc,JSON.stringify({op:'update',u:'dentro22',d:{beat:3}}))).status===204,'y quien estaba dentro sigue pudiendo escribir');
    /* tope de salas */
    const cs=[]; for(let i=0;i<200;i++) cs.push((await P('/api/sala/tope-'+i,'{"op":"set","d":{"rev":1}}')).status); h=JSON.parse((await sv.pide('/health')).body);
    t(cs.includes(503)&&cs.every(c=>c===204||c===503)&&h.salas<=120&&(await sv.pide('/api/sala',{method:'POST'})).status===503&&(await P('/api/sala/carga','{"op":"update","d":{"sigue":1}}')).status===204,'al llegar al tope de salas responde 503 y las partidas existentes siguen funcionando',[h.salas,cs.filter(c=>c===503).length]);
    t(sv.caidas===0&&sv.vivo,'el servidor no se ha caído ni una vez en toda la carga',sv.caidas); await sv.para(); }

  /* ================= B y C. Monos ================= */
  const sv=Servidor(8767); await sv.arranca();
  const chrome=process.env.CHROME||(fs.existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined);
  const b=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
  const errs=[]; let tolera=0; const vistas=new Set(), enReinicio=()=>Date.now()<tolera;   /* durante un reinicio provocado se esperan cortes de red y 409 ("devuélveme la partida") */
  const NOMBRES=['Ana','Leo','<img src=x onerror=window.__xss=1>','"><script>window.__xss=1</script>','👨‍👩‍👧‍👦🎄','مريم العذراء','WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW','   ','  José   María  ','${alert(1)}','{k}','{n}','null','0','__proto__','constructor','&amp;&lt;','‮oculto','a​b','María-José Ñandú','x'.repeat(200),"O'Neil \"Ñ\" & Cía",'İstanbul','ß','<b>negrita</b>','javascript:alert(1)','\\','%','¿?','Zoë'];
  const preparaPagina=()=>{ window.__RAPIDO=true;
    window.__botones=()=>[...document.querySelectorAll('#app [data-act], header [data-act], #guia [data-act]')].filter(e=>!e.disabled&&!e.hidden&&(e.offsetParent!==null||e.closest('dialog[open]'))).map(e=>e.dataset.act+'|'+(e.classList.contains('primario')?1:0));
    window.__pulsa=(act,i)=>{ if(act==='lang'){ const sl=document.querySelector('#sel-lang'); if(!sl||sl.closest('[hidden]')) return false; sl.value=LANGS[(LANGS.indexOf(idioma())+1+i)%LANGS.length]; sl.dispatchEvent(new Event('change',{bubbles:true})); return true; } const l=[...document.querySelectorAll(`#app [data-act="${act}"], header [data-act="${act}"], #guia [data-act="${act}"]`)].filter(e=>!e.disabled&&!e.hidden); const e=l[i%Math.max(1,l.length)]; if(e) e.click(); return !!e; };
    window.__inv=()=>{ const f=[]; try{
        const P=['inscripcion','umbral','ruleta','relato','oracion','final'], app=document.querySelector('#app');
        if(!P.includes(S.pantalla)) f.push('pantalla desconocida '+S.pantalla); if(!LANGS.includes(S.lang)) f.push('idioma desconocido '+S.lang);
        if(!Array.isArray(S.plan)||!Array.isArray(S.hechos)||!Array.isArray(S.restantes)||typeof S.jug!=='object'||typeof S.pal!=='object') f.push('forma del estado');
        else { if(S.plan.length){ if(S.plan[S.plan.length-1]!=='nacimiento') f.push('el plan no acaba en Belén'); if(S.plan.some(id=>!ORDEN.includes(id))) f.push('estación desconocida'); if(new Set(S.plan).size!==S.plan.length) f.push('estación repetida'); if(S.hechos.length>S.plan.length) f.push('más estaciones hechas que planeadas');
            if(['ruleta','relato','oracion','final'].includes(S.pantalla)){ if(S.hechos.length+S.restantes.length!==S.plan.length) f.push('hechos+restantes≠plan '+S.hechos.length+'+'+S.restantes.length+'≠'+S.plan.length); if(S.hechos.some(h=>S.restantes.includes(h.n))) f.push('alguien guía dos veces'); } }
          else if(['ruleta','relato','oracion','final'].includes(S.pantalla)) f.push('en camino sin plan');
          if(S.pantalla==='final'&&S.hechos.length!==S.plan.length) f.push('final sin terminar');
          if(S.pantalla==='final'&&dentro){ const pp=document.querySelector('.papa'); if(!pp||!PAPAS[Number(pp.dataset.papa)]||pp.querySelector('blockquote').textContent!==PAPAS[Number(pp.dataset.papa)][idioma()]) f.push('final sin reflexión del Papa'); if(document.querySelector('.t-3')) f.push('sigue la caja Nosotros'); }
          if(S.papa!==null&&!(Number.isInteger(S.papa)&&S.papa>=0&&S.papa<PAPAS.length)) f.push('reflexión fuera de rango '+S.papa);
          if(S.actual){ if(!S.restantes.includes(S.actual.n)) f.push('guía que no está entre los restantes'); const st=EST[S.plan[S.hechos.length]]; if(!st) f.push('guía sin estación'); else if(!(S.beat>=1&&S.beat<=st.beats.length)) f.push('tiempo del relato fuera de rango '+S.beat); if(!['relato','palabra'].includes(S.fase)) f.push('fase '+S.fase); }
          if(Object.keys(S.jug).length>400) f.push('demasiados jugadores'); }
        if(!app.firstElementChild) f.push('pantalla vacía');
        const tx=document.querySelector('header').textContent+' '+app.textContent+' '+document.querySelector('#guia-c').textContent; if(/undefined|NaN|\[object |\{[a-z_]+\}(?!\w)/.test(tx.replace(/\{k\}|\{n\}/g,''))) f.push('texto roto: '+(/.{0,30}(undefined|NaN|\[object |\{[a-z_]+\}).{0,20}/.exec(tx.replace(/\{k\}|\{n\}/g,''))||[''])[0]);
        if(document.querySelector('#app img, #app script, #app iframe, #app b:not(.tres b):not(.llevamos b)')&&document.querySelector('#app img, #app script, #app iframe')) f.push('HTML inyectado'); if(window.__xss) f.push('script inyectado');
        if(document.documentElement.scrollWidth>document.documentElement.clientWidth+1) f.push('desbordamiento horizontal '+document.documentElement.scrollWidth+'>'+document.documentElement.clientWidth+' en '+(dentro?S.pantalla:'home'));
        const bar=document.querySelector('.barra').getBoundingClientRect(); if(bar.height>70) f.push('cabecera en dos líneas '+Math.round(bar.height)+' a '+innerWidth+'px en '+(dentro?S.pantalla:'home'));
        const sin=[...document.querySelectorAll('button, input')].filter(e=>!(e.textContent.trim()||e.getAttribute('aria-label')||e.placeholder)).length; if(sin) f.push('botón sin nombre accesible');
        if(document.documentElement.lang!==LANG_HTML[idioma()]) f.push('<html lang> no coincide');
        if(!document.querySelector('#guia').open&&document.querySelector('#app .retablo')&&!document.querySelector('#app .retablo svg')) f.push('retablo sin escena');
      }catch(e){ f.push('excepción al comprobar: '+e.message); } return f; };
    window.__foto=()=>Red.salas&&!Red.codigo?'fuera':JSON.stringify(S); window.__fuera=()=>!!(Red.salas&&!Red.codigo); window.__donde=()=>dentro?S.pantalla:'home'; };
  async function dispositivo(nombre,url,vp,locale,real=true){ const ctx=await b.newContext({viewport:vp,locale}); const p=await ctx.newPage();
    p.on('console',m=>{ if(m.type()!=='error') return; if(enReinicio()&&/net::ERR_|status of 409/.test(m.text())) return; errs.push(nombre+' console: '+m.text()); }); p.on('pageerror',e=>errs.push(nombre+' pageerror: '+e.message+' @ '+(e.stack||'').split('\n')[1])); p.on('response',q=>{ if(q.status()>=400&&!(enReinicio()&&(q.status()>=500||q.status()===409))) errs.push(nombre+' http '+q.status()+' '+q.url()); });
    await ctx.addInitScript(preparaPagina); if(!real) await ctx.route('**/health',r=>r.fulfill({status:200,contentType:'application/json',body:'{"ok":true,"sync":false}'})); await p.goto(url); return p; }
  async function mono(ps,r,pasos,etiqueta,opc={}){
    const pick=a=>a[Math.floor(r()*a.length)], malas=new Map(); let hechos=0, enCorte=false, cierres=0;
    const anota=(m)=>malas.set(m,(malas.get(m)||0)+1);
    const accion=async p=>{ const x=r(), donde=await p.evaluate(()=>window.__donde()); vistas.add(donde);
      if(await p.evaluate(()=>document.querySelector('#guia').open)){ if(r()<.7) await p.evaluate(()=>window.__pulsa('cerrar-guia',0)); else await p.keyboard.press('Escape'); return; }
      if(await p.evaluate(()=>window.__fuera())){ vistas.add('portada sin sesión'); const y=r();   /* sin sesión: escribe el código (o uno malo); nunca abre otra, para que los cuatro sigan juntos */
        if(opc.codigo&&y<.85){ await p.fill('#in-codigo',y<.68?opc.codigo:pick(['000000','12','abc','999999999999','<b>x</b>','   ',opc.codigo+'1','١٢٣٤٥٦','-'])).catch(()=>{}); await p.press('#in-codigo','Enter').catch(()=>{}); await duerme(260); }
        else await p.evaluate(a=>window.__pulsa(a,0),pick(['lang','guia','musica'])); return; }
      if(donde==='home'&&x<.85){ const bs=await p.evaluate(()=>window.__botones()); const a=bs.some(s=>s.startsWith('entrar'))?'entrar':bs.some(s=>s.startsWith('continuar'))&&r()<.7?'continuar':'crear'; await p.evaluate(a=>window.__pulsa(a,0),a); return; }
      if(x<.58){ let bs=(await p.evaluate(()=>window.__botones())).map(s=>s.split('|')); if(!bs.length) return; const prim=bs.filter(q=>q[1]==='1'&&q[0]!=='crear'); let el=r()<.6&&prim.length?pick(prim):pick(bs);
        if(['crear','inicio'].includes(el[0])&&r()>.06) el=pick(bs.filter(q=>!['crear','inicio'].includes(q[0])).concat([el]).slice(0,-1).length?bs.filter(q=>!['crear','inicio'].includes(q[0])):[el]);
        if(el[0]==='musica'&&r()<.7) return; await p.evaluate(([a,i])=>window.__pulsa(a,i),[el[0],Math.floor(r()*5)]); return; }
      if(x<.72){ const sel=await p.evaluate(()=>document.querySelector('#in-nombre:not([disabled])')?'#in-nombre':document.querySelector('#in-palabra')?'#in-palabra':null); if(sel){ await p.fill(sel,pick(NOMBRES)).catch(()=>{}); await p.press(sel,'Enter').catch(()=>{}); } else await p.evaluate(()=>window.__pulsa((window.__botones().find(s=>s.endsWith('|1'))||'x|0').split('|')[0],0)); return; }
      if(x<.78){ await p.evaluate(a=>window.__pulsa(a,0),pick(['lang','guia','musica','lang'])); return; }
      if(x<.83){ if(opc.sinRecarga||enCorte) return; await p.reload().catch(()=>{}); await p.waitForFunction(()=>typeof window.__donde==='function'&&document.querySelector('#app').firstElementChild).catch(()=>{}); return; }
      if(x<.89){ await p.evaluate(([k,l,i])=>{ const ks=Object.keys(ACC).filter(a=>a!=='crear'&&a!=='guia'), jk=Object.keys(S.jug); try{ ACC[ks[i%ks.length]]({dataset:{k:jk.length?jk[i%jk.length]:'nadie',l}}); }catch(e){ throw new Error('acción forzada '+ks[i%ks.length]+': '+e.message); } },[null,pick(['es','pt','it','xx']),Math.floor(r()*1000)]).catch(e=>{ if(!/Execution context was destroyed|Target closed|navigation/.test(e.message)) errs.push(etiqueta+' '+e.message.split('\n')[0]); }); return; }
      if(x<.93){ await p.keyboard.press(pick(['ArrowRight','Tab','Enter','Escape','ArrowRight','Space'])).catch(()=>{}); return; }
      if(x<.97){ await p.setViewportSize({width:320+Math.floor(r()*1100),height:480+Math.floor(r()*520)}); return; }
      await p.evaluate(()=>window.__pulsa('inicio',0)); };
    const comprueba=async paso=>{ let fotos=[]; for(let i=0;i<50;i++){ fotos=await Promise.all(ps.map(p=>p.evaluate(()=>window.__foto()).catch(()=>'recargando'))); const d=fotos.filter(f=>f!=='fuera'); if(d.every(f=>f===d[0])) break; await duerme(100); }
      if(opc.codigo&&!enReinicio()){ const mira=async()=>{ try{ return JSON.parse((await sv.pide('/api/sala/'+opc.codigo+'?u=intruso'+paso)).body); }catch(e){ return {}; } }, a=await mira();   /* un intruso prueba la puerta: si está cerrada, no pasa */
        if(a.cerrada){ cierres++; const w=await sv.pide('/api/sala/'+opc.codigo,{method:'POST',headers:J,body:JSON.stringify({op:'update',u:'intruso'+paso,d:{}})}), e=await new Promise(res=>{ const q=http.get(sv.origen+'/api/sala/'+opc.codigo+'/eventos?u=intruso'+paso,x=>{ res(x.statusCode); q.destroy(); }); q.on('error',()=>res(0)); }), b=await mira(); if(b.cerrada&&(w.status!==403||e!==403||a.miembro)) anota('una sesión cerrada dejó pasar a un intruso: '+w.status+'/'+e); } }
      fotos=fotos.filter(f=>f!=='fuera');
      if(fotos.length>1&&!fotos.every(f=>f===fotos[0])){ const o=fotos.map(f=>{try{const s=JSON.parse(f); return s.pantalla+' rev'+s.rev+' h'+s.hechos.length+' b'+s.beat+' j'+Object.keys(s.jug).length+' '+s.lang+' '+s.wid;}catch(e){return f;}}); anota('los dispositivos no convergen: '+o.join(' | ')); }
      for(let i=0;i<ps.length;i++){ const f=await ps[i].evaluate(()=>window.__inv()).catch(e=>['no se pudo comprobar: '+e.message.split('\n')[0]]); for(const m of f) anota(m); } };
    for(let k=0;k<pasos;k++){
      if(opc.reinicioEn===k){ tolera=Infinity; enCorte=true; await sv.para(); await duerme(300); for(let i=0;i<4;i++){ await accion(pick(ps)).catch(()=>{}); await duerme(60); } await sv.arranca(); enCorte=false; tolera=Date.now()+8000; await duerme(3600); }
      const rafaga=r()<.05?3:1; const tanda=[]; for(let i=0;i<rafaga;i++) tanda.push(accion(pick(ps)).catch(e=>{ if(!/Target closed|Execution context was destroyed|navigation/.test(e.message)) errs.push(etiqueta+' acción: '+e.message.split('\n')[0]); }));
      await Promise.all(tanda); hechos+=rafaga; await duerme(20+Math.floor(r()*60));
      if(k%12===11){ await duerme(320); await comprueba(k); } }
    await duerme(700); await comprueba(pasos);
    t(malas.size===0,`${etiqueta}: ${hechos} acciones al azar sin romper ninguna regla`,[...malas].slice(0,8).map(([m,n])=>n+'× '+m)); return cierres; }

  sec('B. Monos en cuatro dispositivos a la vez (servidor real)');
  const IDI=[['es','es-ES'],['pt','pt-BR'],['it','it-IT'],['en','en-US'],['de','de-DE'],['fr','fr-FR']];
  const abreSesion=async p=>{ await p.evaluate(()=>window.__pulsa('crear',0)); await p.waitForSelector('.pin',{timeout:8000}); return (await p.textContent('.pin')).replace(/\s/g,''); };
  const entraCodigo=async(p,c)=>{ await p.fill('#in-codigo',c); await p.press('#in-codigo','Enter'); await p.waitForFunction(()=>dentro,null,{timeout:8000}).catch(()=>{}); };
  let cierresVistos=0;
  for(const sem of SEMILLAS){ const r=azar(sem*7919), [l,loc]=IDI[(sem+2)%IDI.length], url=sv.origen+'/';
    const ps=[await dispositivo(`s${sem}A`,url,{width:360,height:640},loc), await dispositivo(`s${sem}B`,url,{width:390,height:844},'es-ES'), await dispositivo(`s${sem}C`,url,{width:768,height:1024},'it-IT'), await dispositivo(`s${sem}D`,url,{width:1280,height:800},'pt-BR')];
    await duerme(600); const codigo=await abreSesion(ps[0]); await ps[0].fill('#in-nombre','Organiza'); await ps[0].press('#in-nombre','Enter'); await duerme(300); for(const p of ps.slice(1)) await entraCodigo(p,codigo);
    t((await Promise.all(ps.map(p=>p.evaluate(()=>dentro&&Red.codigo)))).every(c=>c===codigo),`semilla ${sem}: los cuatro dispositivos entran con el código ${codigo}`);
    cierresVistos+=await mono(ps,r,PASOS,`semilla ${sem} (${l})`,{codigo,reinicioEn:sem===SEMILLAS[1]?Math.floor(PASOS/2):-1});
    /* al acabar: si la sesión está cerrada, un móvil nuevo no entra; si está abierta, entra */
    { let inf={}; try{ inf=JSON.parse((await sv.pide('/api/sala/'+codigo)).body); }catch(e){} const Q=await dispositivo(`s${sem}Q`,url,{width:390,height:844},loc); await duerme(500); await Q.fill('#in-codigo',codigo); await Q.press('#in-codigo','Enter'); await duerme(900);
      let inf2={}; try{ inf2=JSON.parse((await sv.pide('/api/sala/'+codigo)).body); }catch(e){} const fuera=await Q.evaluate(()=>window.__fuera());
      if(inf.cerrada===inf2.cerrada) t(inf.existe&&(inf.cerrada?fuera&&!!(await Q.$('.aviso-ses')):!fuera),`semilla ${sem}: un móvil nuevo ${inf.cerrada?'no entra en la sesión cerrada':'entra en la sesión abierta'}`,[inf,fuera]); await Q.context().close(); }
    for(const p of ps) await p.context().close(); }
  /* una partida dirigida hasta el final con monos estorbando: se llega a Belén en los seis idiomas */
  for(const [l,loc] of IDI){ const r=azar(l.charCodeAt(0)*131), url=sv.origen+'/'; const A=await dispositivo('f'+l+'A',url,{width:360,height:640},loc), B=await dispositivo('f'+l+'B',url,{width:414,height:896},loc);
    await duerme(500); const codigo=await abreSesion(A); for(const n of ['Uno','Dos','Tres','WWWWWWWWWWWWWWWWWW','👨‍👩‍👧‍👦 familia','Seis','Siete','Ocho','Nueve','Diez','Once','Doce','Trece','Catorce']){ await A.fill('#in-nombre',n); await A.press('#in-nombre','Enter'); } await duerme(300); await entraCodigo(B,codigo);
    let fin=false, malas=new Set(); for(let k=0;k<900&&!fin;k++){ const bs=(await A.evaluate(()=>window.__botones())).map(s=>s.split('|')); const prim=bs.find(q=>q[1]==='1'&&q[0]!=='crear'); if(prim) await A.evaluate(a=>window.__pulsa(a,0),prim[0]); else await duerme(60);
      if(r()<.3) await B.evaluate(i=>{ const ks=['beat-next','beat-prev','luz','abrir','a-oracion','a-relato','lang','salir','a-umbral','a-nombres','quitar']; try{ACC[ks[i%ks.length]]({dataset:{k:Object.keys(S.jug)[i%14],l:'es'}});}catch(e){} },Math.floor(r()*1000));
      if(k%9===0){ await duerme(120); for(const p of [A,B]) for(const m of await p.evaluate(()=>window.__inv())) malas.add(m); vistas.add(await A.evaluate(()=>window.__donde())); }
      fin=await A.evaluate(()=>S.pantalla==='final'); await duerme(15); }
    await duerme(500); const hechosA=await A.evaluate(()=>S.hechos.map(h=>h.n).sort().join('|')), igual=(await A.evaluate(()=>window.__foto()))===(await B.evaluate(()=>window.__foto())); vistas.add(await A.evaluate(()=>window.__donde()));
    for(const p of [A,B]) for(const m of await p.evaluate(()=>window.__inv())) malas.add(m);
    t(fin&&hechosA.split('|').length===14&&new Set(hechosA.split('|')).size===14&&igual&&malas.size===0,`[${l}] 14 personas llegan a Belén con otro móvil forzando acciones: cada una guía una vez y ambos ven lo mismo`,[fin,igual,[...malas].slice(0,6)]);
    t((await A.$$eval('.nombre-estrella',x=>x.length).catch(()=>0))>=0&&(await A.evaluate(()=>document.querySelectorAll('.llevamos li').length))===14,`[${l}] la pantalla final recoge a las 14 personas`);
    t((await A.textContent('.papa blockquote'))===(await B.textContent('.papa blockquote'))&&(await A.evaluate(()=>Number.isInteger(S.papa)&&S.papa===Number(document.querySelector('.papa').dataset.papa))),`[${l}] los dos móviles ven la misma reflexión del Papa`);
    await A.context().close(); await B.context().close(); }

  sec('C. Monos en un solo dispositivo (sin sincronización y archivo único)');
  execFileSync(process.execPath,[path.join(RAIZ,'scripts','build-single.js')],{stdio:'ignore'});
  for(const [i,[url,real,et]] of [[sv.origen+'/index.html',false,'servidor sin sincronización'],['file://'+path.join(RAIZ,'dist','index.html'),false,'archivo único']].entries()){
    const [l,loc]=IDI[(i+3)%IDI.length]; const p=await dispositivo('solo'+i,url,{width:320,height:568},loc,real); await duerme(400); await p.evaluate(()=>window.__pulsa('crear',0)); await p.fill('#in-nombre','Sola'); await p.press('#in-nombre','Enter');
    await mono([p],azar(4242+i),PASOS,`${et} (${l}, 320 px)`); await p.context().close(); }

  /* la ruleta a velocidad real: un cuadrado que gira no puede ensanchar la página, ni un nombre larguísimo */
  for(const ancho of [320,360,414]){ const p=await dispositivo('giro'+ancho,sv.origen+'/index.html',{width:ancho,height:640},'es-ES',false); await p.addInitScript(()=>{}); await duerme(300); await p.evaluate(()=>{window.__RAPIDO=false; window.__pulsa('crear',0);});
    for(const n of ['WWWWWWWWWWWWWWWWWW','Bartholomäus-Maria','Ana']){ await p.fill('#in-nombre',n); await p.press('#in-nombre','Enter'); } const peor=new Set(), mide=async m=>{ for(const f of await p.evaluate(()=>window.__inv())) peor.add(m+': '+f); }; await mide('inscripción');
    await p.evaluate(()=>{window.__pulsa('a-umbral',0); window.__pulsa('salir',0);}); for(let k=0;k<3;k++){ await p.evaluate(()=>window.__pulsa('girar',0)); for(let i=0;i<14;i++){ await duerme(380); await mide('giro'); } await p.waitForSelector('[data-act="abrir"]',{timeout:9000}); await mide('elegido'); await p.evaluate(()=>window.__pulsa('abrir',0)); await mide('relato'); while(await p.evaluate(()=>window.__pulsa('beat-next',0))) await duerme(30); await mide('palabra'); await p.evaluate(()=>window.__pulsa('a-oracion',0)); await mide('card'); await p.evaluate(()=>window.__pulsa('luz',0)); await duerme(200); await mide('tras la luz'); }
    t(peor.size===0&&(await p.evaluate(()=>S.pantalla))==='final',`a ${ancho} px, la ruleta a velocidad real y los nombres de 18 letras sin espacios no desbordan ninguna pantalla`,[...peor].slice(0,6)); await p.context().close(); }

  sec('Cobertura y errores');
  t(['home','portada sin sesión','inscripcion','umbral','ruleta','relato','oracion','final'].every(x=>vistas.has(x)),'los monos han pasado por todas las pantallas, incluida la portada sin sesión',[...vistas]);
  t(cierresVistos>0,'durante los monos, un intruso probó la puerta de sesiones cerradas',cierresVistos);
  t(sv.caidas===0,'el servidor no se cayó durante los monos (solo el reinicio provocado)',sv.caidas);
  const unicos=[...new Set(errs)]; t(unicos.length===0,'ningún error de consola, excepción ni respuesta 4xx/5xx en ningún dispositivo',unicos.slice(0,10));
  console.log(`\nRESULTADO: ${ok} comprobaciones correctas, ${ko} fallidas`); if(ko) console.log(fallos.map(f=>' - '+f).join('\n'));
  await b.close(); await sv.para(); process.exit(ko?1:0);
})().catch(e=>{console.error('FAIL',e); process.exit(2);});
