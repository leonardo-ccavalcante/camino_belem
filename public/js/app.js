/* ===== Juego compartido: todos ven lo mismo que quien guía ===== */
const $=(s,r=document)=>r.querySelector(s);
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const WID=Math.random().toString(36).slice(2,9), LK='camino-belen-v2-';
const L={get(k){try{return JSON.parse(localStorage.getItem(LK+k)||'null');}catch(e){return null;}},set(k,v){try{localStorage.setItem(LK+k,JSON.stringify(v));}catch(e){}}};
function detectar(){const n=String((navigator.languages&&navigator.languages[0])||navigator.language||'es').slice(0,2).toLowerCase();return LANGS.includes(n)?n:'es';}
let langLocal=LANGS.includes(L.get('lang'))?L.get('lang'):detectar();
const NUEVO=()=>({v:2,id:String(Date.now()),lang:langLocal,pantalla:'inscripcion',jug:{},pal:{},plan:[],hechos:[],restantes:[],actual:null,giro:null,beat:1,fase:'relato',anfitrion:null,cerrada:false,disp:{},vis:{},papa:null,rev:0,wid:WID});
let S=NUEVO(), dentro=false, giroVisto=null, recienEncendida=false, yo=L.get('yo'), nk=0, aviso=null, ocupadoSesion=false;
/* sesiones con código (solo con servidor propio): quien abre recibe un código, los demás lo escriben; al preparar la salida se cierra */
const limpiaCodigo=v=>String(v).toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,40);
const codigoURL=()=>{ try{ return limpiaCodigo(new URLSearchParams(location.search).get('sala')||''); }catch(e){ return ''; } };
const ponURL=c=>{ try{ history.replaceState(null,'',c?'?sala='+c:location.pathname); }catch(e){} };
const pin=c=>/^\d{6}$/.test(c)?c.slice(0,3)+' '+c.slice(3):c;
const soyMiembro=()=>!Red.salas||!!(Red.uid&&S.disp&&Object.prototype.hasOwnProperty.call(S.disp,Red.uid)&&S.disp[Red.uid]);
function expulsa(m){ Red.suelta(); S=NUEVO(); dentro=false; aviso=m; ponURL(''); estado(); pintar(); }
const MODOS={home:'ambiente',inscripcion:'ambiente',umbral:'ambiente',ruleta:'alegre',relato:'ambiente',oracion:'oracion',final:'final'};
const estActual=()=>EST[S.plan[S.hechos.length]]||EST.nacimiento;
const lista=m=>Object.entries(m||{}).filter(([k,v])=>v&&!v.x).sort((a,b)=>(a[1].t||0)-(b[1].t||0));
const nombres=()=>lista(S.jug).map(([k,v])=>v.n);
const miNombre=()=>yo&&yo.id===S.id&&yo.k&&S.jug[yo.k]&&!S.jug[yo.k].x?S.jug[yo.k].n:null;
const puedeEscribir=()=>!Red.vivo||Red.puede!==false;
const esAnfitrion=()=>!Red.vivo||(puedeEscribir()&&((yo&&yo.id===S.id&&yo.host)||(Red.uid&&S.anfitrion===Red.uid)||Red.dueno));
const controlo=()=>puedeEscribir()&&(esAnfitrion()||(S.actual&&miNombre()===S.actual.n));
const puedeReiniciar=()=>puedeEscribir()&&(!Red.vivo||!Red.existe||esAnfitrion()||Date.now()-Number(S.id)>6*3600e3);

/* ---------- red: un documento compartido ---------- */
const Red={vivo:false,doc:null,uid:null,puede:null,dueno:false,existe:false,primera:true,cola:null,ocupado:false,salas:null,db:null,codigo:null,baja:null,puede0:null,
  async init(){
    try{
      if(!window.claude||!window.claude.use) return;
      const db=await window.claude.use('db'); if(!db) return;
      const user=await window.claude.use('user');
      if(user){try{this.uid=await user.id();}catch(e){} try{this.puede=await user.can('data.write');}catch(e){} try{this.dueno=!!(await user.isOwner());}catch(e){}}
      this.puede0=this.puede;
      if(db.salas){   /* servidor propio: nadie está en una sesión hasta que la abre o escribe su código (o llega con el enlace) */
        this.db=db; this.salas=db.salas; const c=codigoURL();
        if(c){ const r=await this.conecta(c); if(r!==true){ aviso=r; this.suelta(); ponURL(''); } }
        estado(); pintar(); return;
      }
      this.doc=db.doc('partida/actual'); this.vivo=true;
      this.doc.onSnapshot(s=>this.recibe(s),()=>{this.vivo=false; estado();});
      estado();
    }catch(e){ Ana.error(e,'sync_init'); }
  },
  engancha(c){
    this.suelta(); const doc=this.db.doc('sala/'+c); this.codigo=c; this.doc=doc; this.vivo=true; this.primera=true; this.existe=false;
    return new Promise(res=>{ const tope=setTimeout(()=>res(false),8000);
      this.baja=doc.onSnapshot(s=>{ if(this.doc!==doc) return; this.recibe(s); clearTimeout(tope); res(this.doc===doc); }, ()=>{ clearTimeout(tope); if(this.doc===doc) expulsa('ses_cerrada'); res(false); }); });
  },
  suelta(){ if(this.baja){ try{this.baja();}catch(e){} } this.baja=null; this.doc=null; this.vivo=false; this.codigo=null; this.existe=false; this.cola=null; this.puede=this.puede0; },
  async conecta(c){
    let i; try{ i=await this.salas.mira(c); }catch(e){ Ana.error(e,'session_lookup'); return 'ses_error'; }
    if(!i||!i.existe) return 'ses_noexiste'; if(i.cerrada&&!i.miembro) return 'ses_cerrada';
    if(!(await this.engancha(c))) return aviso||'ses_error';
    ponURL(c); return true;
  },
  async abre(){ let c; try{ c=await this.salas.abre(); }catch(e){ Ana.error(e,'session_open'); return false; } if(!(await this.engancha(c))) return false; ponURL(c); return true; },
  recibe(snap){
    const primera=this.primera; this.primera=false; this.existe=!!snap.exists;
    if(!snap.exists){ if(dentro&&primera) this.envia(null,true); estado(); if(!dentro) pintar(); return; }
    if(dentro&&primera&&S.rev>0){ this.envia(null,true); return; }   /* empecé antes de conectar: mi partida manda */
    const d=JSON.parse(JSON.stringify(snap.data()));
    if(d.wid===WID&&d.rev<S.rev&&(this.ocupado||this.cola)) return;   /* mi escritura anterior: llega otra más nueva */
    if(JSON.stringify(d)===JSON.stringify(S)) return;                /* eco de mi propia escritura */
    const prev=S; S=Object.assign(NUEVO(),d); if(!LANGS.includes(S.lang)) S.lang='es';
    if(this.salas&&S.cerrada&&!soyMiembro()){ expulsa('ses_cerrada'); return; }   /* la sesión se cerró sin este dispositivo dentro */
    alCambio(prev);
  },
  envia(parche,crear){
    if(!this.vivo||this.puede===false) return;
    if(crear||!this.cola||this.cola.crear) this.cola={crear:!!(crear||(this.cola&&this.cola.crear)),p:parche};
    else this.cola.p=mezcla(this.cola.p||{},parche||{});
    this.bombea();
  },
  async bombea(){
    if(this.ocupado||!this.cola||!this.doc) return; this.ocupado=true; const {crear,p}=this.cola, doc=this.doc; this.cola=null;
    try{ if(crear||!this.existe){await doc.set(JSON.parse(JSON.stringify(S))); if(this.doc===doc) this.existe=true;} else await doc.update(p); }
    catch(e){ if(!(e&&e.code==='permission_denied')) Ana.error(e,'sync_write');   /* una sesión cerrada no es un fallo */
      if(this.doc===doc){ if(e&&e.code==='permission_denied'&&this.salas) expulsa('ses_cerrada'); else if(e&&(e.code==='invalid_argument'||e.code==='permission_denied')){this.puede=false; estado(); if(dentro) pintar();} } }
    this.ocupado=false; this.bombea();
  }
};
function mezcla(a,b){for(const k in b){if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])) mezcla(a[k],b[k]); else a[k]=b[k];} return a;}
function sello(){S.rev=(S.rev||0)+1; S.wid=WID; if(!Red.vivo) L.set('S',S);}
function guardar(crear){sello(); const p=JSON.parse(JSON.stringify(S)); delete p.jug; delete p.pal; delete p.vis; Red.envia(p,crear);}
function guardarMapa(campo,k,v){S[campo]=S[campo]||{}; S[campo][k]=Object.assign(S[campo][k]||{},v); sello(); Red.envia({[campo]:{[k]:v},rev:S.rev,wid:WID});}
function estado(){
  const e=$('#estado'); if(!e) return;
  e.textContent=!Red.vivo?'':Red.puede===false?t('solover'):t('vivo'); e.hidden=!Red.vivo;
  const c=$('#btn-cero'); if(c) c.hidden=!puedeReiniciar();
  const bl=$('#btn-lang'); if(bl){ bl.hidden=dentro&&!esAnfitrion(); $('.barra').classList.toggle('con-lang',!bl.hidden); }
}
function aplicarIdioma(){
  document.documentElement.lang=LANG_HTML[idioma()];
  $('#marca-t').textContent=t('marca'); $('#marca').setAttribute('aria-label',t('aria_inicio'));
  $('#btn-musica').textContent=t('musica'); $('#btn-guia').textContent=t('guia');
  const sl=$('#sel-lang'); $('#lang-c').textContent=idioma().toUpperCase(); if(!sl.options.length) sl.innerHTML=LANGS.map(l=>`<option value="${l}" lang="${LANG_HTML[l]}">${LANG_NOMBRE[l]}</option>`).join(''); sl.value=idioma(); sl.setAttribute('aria-label',t('idioma')+': '+LANG_NOMBRE[idioma()]); $('#btn-lang').title=t('idioma');
  $('#guia-c').innerHTML=`<h2>${t('g_h')}</h2><h3>${t('g_h1')}</h3><p>${t('g_p1')}${Red.salas?' '+t('g_ses'):''}</p><h3>${t('g_h2')}</h3><p>${t('g_p2')}</p><p>${t('g_p3')}</p><h3>${t('g_h3')}</h3><p>${t('g_p4')}</p><h3>${t('g_h4')}</h3><p>${t('g_p5')}</p><div class="acciones"><button class="btn primario" data-act="cerrar-guia">${t('btn_entendido')}</button><button class="btn linea" id="btn-cero" data-act="crear">${t('btn_cero')}</button></div>`;
}
function alCambio(prev){
  estado();
  if(!dentro){pintar(); return;}
  if(prev.id!==S.id) publicaVistas();   /* camino nuevo en la misma sesión */
  if(prev.id!==S.id||prev.pantalla!==S.pantalla||(prev.lang!==S.lang&&S.pantalla!=='inscripcion')){ if(prev.id===S.id&&prev.pantalla!==S.pantalla&&S.pantalla==='ruleta'&&S.hechos.length>prev.hechos.length){recienEncendida=true; Mus.luz();} pintar(); if(prev.pantalla!==S.pantalla) window.scrollTo(0,0); return;}
  if(S.pantalla==='inscripcion'||S.pantalla==='umbral'){const i=$('#in-nombre'),v=i?i.value:'',f=i&&document.activeElement===i; pintar(); const j=$('#in-nombre'); if(j){j.value=v; if(f) j.focus();}}
  else if(S.pantalla==='ruleta'){ if(S.giro&&S.giro.id!==giroVisto) animarGiro(); else if(JSON.stringify(prev.hechos)!==JSON.stringify(S.hechos)||JSON.stringify(prev.actual)!==JSON.stringify(S.actual)) pintar(); }
  else if(S.pantalla==='relato'){ if(prev.beat!==S.beat||prev.fase!==S.fase) pintarNarra(); }
  else if(S.pantalla==='final') pintarPalabras();
}

function ir(p){S.pantalla=p; guardar(); pintar(); window.scrollTo(0,0);}
function pintar(){
  const app=$('#app'); let pant=dentro?S.pantalla:'home'; if(['relato','oracion'].includes(pant)&&!S.actual) pant='ruleta';
  const v={home:vHome,inscripcion:vInscripcion,umbral:vUmbral,ruleta:vRuleta,relato:vRelato,oracion:vOracion,final:vFinal}[pant]||vHome;
  aplicarIdioma(); $('.barra').classList.toggle('juego',pant!=='home');
  app.innerHTML=v();
  estado();
  $('#progreso').textContent=['ruleta','relato','oracion'].includes(pant)?t('progreso',{a:S.hechos.length,b:S.plan.length}):'';
  if(pant==='relato'){Mus.amb0=2; Mus.modo=null;}
  Mus.setModo(MODOS[pant]);
  if(pant==='home') setBeat($('.retablo'),1);
  if(pant==='ruleta'){ if(enGiro()) animarGiro(); else giroVisto=S.giro?S.giro.id:null; }
  if(pant==='relato'){setBeat($('#retablo'),S.beat); pintarNarra(); setTimeout(()=>{const r=$('#retablo'); if(r) r.classList.add('abierto');},450); Mus.veni(S.hechos.length);}
  if(pant==='oracion') setBeat($('#retablo'),estActual().beats.length);
  if(pant==='final') marcaPapa();
  recienEncendida=false;
}
const sigue=x=>`<p class="sigue">${x}</p>`;

/* ---------- vistas ---------- */
function vHome(){
  const hay=Red.vivo&&Red.existe&&S.rev>0, g=!Red.vivo&&!Red.salas?L.get('S'):null, local=g&&g.rev>0&&g.pantalla!=='final', n=nombres().length, fuera=!!Red.salas&&!Red.codigo;
  let bot, extra='';
  if(fuera){ bot=`<button class="btn primario" data-act="crear">${t('ses_nueva')}</button>`;
    extra=`<div class="entra-codigo"><p class="eyebrow">${t('ses_tengo')}</p><form class="fila" id="f-codigo"><input id="in-codigo" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="${t('ph_codigo')}" aria-label="${t('ph_codigo')}"><button class="btn linea">${t('btn_entrar_cod')}</button></form></div>`; }
  else
  if(hay) bot=`<button class="btn primario" data-act="entrar">${t('btn_entrar')}</button>${puedeReiniciar()?`<button class="btn linea" data-act="crear">${t('btn_nuevo')}</button>`:''}`;
  else bot=`<button class="btn primario" data-act="crear">${t('btn_empezar')}</button>${local?`<button class="btn linea" data-act="continuar">${t('btn_continuar')}</button>`:''}`;
  return `<section class="pantalla home">
  <div class="retablo abierto">${escena('hero')}</div>
  <div class="txt"><p class="eyebrow">${t('home_eyebrow')}</p>
  <h1>${t('home_h1')}</h1>
  <p class="lead">${t('home_lead')}</p>
  <div class="acciones">${bot}</div>${extra}
  ${aviso?`<p class="aviso-ses" role="alert">${t(aviso)}</p>`:''}
  ${hay?`<p class="ref">${Red.codigo?`${t('ses_sesion')} <b class="pin-mini">${esc(pin(Red.codigo))}</b> · `:''}${t('home_enmarcha',{n,c:t(n===1?'caminante':'caminantes')})}</p>`:''}
  ${Red.codigo?`<p><button class="enlace" data-act="salir-sesion">${t('ses_otra')}</button></p>`:''}
  </div></section>`;
}
function vInscripcion(){
  const js=lista(S.jug), n=js.length, plan=planPara(n), lleno=n>=MAX, host=esAnfitrion(), mio=miNombre(), ver=!puedeEscribir();
  return `<section class="pantalla"><div class="cab"><p class="eyebrow">${t('paso1')}</p><h2>${t('ins_h')}</h2>
  <p class="lead">${ver?t('ins_lead_ver'):t('ins_lead',{max:MAX})}</p></div>
  ${Red.salas&&Red.codigo?`<div class="panel sesion"><p class="eyebrow">${t('ph_codigo')}</p><p class="pin">${esc(pin(Red.codigo))}</p><p class="ref">${t('ses_comparte',{h:esc(location.host)})}</p><div class="acciones"><button class="btn linea chica" data-act="copiar-enlace">${t('btn_copiar_enlace')}</button><span class="ref" id="enlace-ok" role="status"></span></div></div>`:''}
  <div class="panel">${ver?'':`<form class="fila" id="f-nombre"><input id="in-nombre" maxlength="18" placeholder="${lleno?t('ph_completo'):mio&&!host?t('ph_otro'):t('ph_tu')}" autocomplete="off" aria-label="${t('aria_nombre')}" ${lleno?'disabled':''}><button class="btn primario" ${lleno?'disabled':''}>${mio?t('btn_anadir'):t('btn_unirme')}</button></form>`}
  <ul class="nombres">${n?js.map(([k,v])=>`<li class="${yo&&yo.k===k&&yo.id===S.id?'yo':''}">${!mio&&!ver?`<button class="soy" data-act="soy" data-k="${esc(k)}" aria-label="${esc(t('aria_soy',{n:v.n}))}">${esc(v.n)}</button>`:esc(v.n)}${yo&&yo.k===k&&yo.id===S.id?` <small>${t('tu')}</small>`:''}${host||(yo&&yo.k===k&&yo.id===S.id)?`<button class="x" data-act="quitar" data-k="${esc(k)}" aria-label="${esc(t('aria_quitar',{n:v.n}))}">×</button>`:''}</li>`).join(''):`<li class="vacio" style="background:none;padding:0">${t('ins_vacio')}</li>`}</ul>
  ${!mio&&!ver&&n?`<p class="ref">${t('ins_toca')}</p>`:''}</div>
  ${n?`<div><p class="eyebrow" style="margin-bottom:8px">${t('ins_plan',{n,e:t(n===1?'estacion':'estaciones')})}</p><ol class="plan">${plan.map(id=>`<li>${EST[id].corto}</li>`).join('')}</ol></div>`:''}
  <div class="acciones">${host?`<button class="btn primario" data-act="a-umbral" ${n?'':'disabled'}>${t('btn_preparar')}</button>`:sigue(t('ins_espera'))}</div>
  ${host&&Red.salas&&Red.codigo?`<p class="ref">${t('ses_cierra')}</p>`:''}</section>`;
}
function vUmbral(){
  return `<section class="pantalla"><div class="cab"><p class="eyebrow">${t('paso2')}</p><h2>${t('umb_h')}</h2></div>
  <ol class="pasos-lista"><li>${t('umb_1')}</li><li>${t('umb_2')}</li><li>${t('umb_3')}</li><li>${t('umb_4')}</li></ol>
  <div class="panel"><p class="eyebrow">${t('umb_rezad')}</p><p class="oracion-inicial">${t('umb_oracion')}</p></div>
  <div class="acciones">${esAnfitrion()?`<button class="btn fantasma" data-act="a-nombres" aria-label="${t('aria_volver_nombres')}">←</button><button class="btn primario" data-act="salir">${t('btn_primera')}</button>`:sigue(t('umb_espera'))}</div></section>`;
}
const COL=['#2f4f9d','#7a3f73','#b4553a','#2f7a72','#a9812c','#4b3f8f','#8a3f4f'];
function discoSVG(ns){
  const n=ns.length,R=150; let o=`<svg class="disco" viewBox="-160 -160 320 320" aria-hidden="true"><circle r="158" fill="#1b1433"/>`;
  if(n<=1) o+=`<circle r="${R}" fill="${COL[0]}"/><text y="-64" text-anchor="middle" font-family="Figtree,system-ui,sans-serif" font-weight="700" font-size="24" fill="#fbf4e4">${esc(ns[0]||'')}</text>`;
  else ns.forEach((nm,i)=>{
    const a0=i*360/n,a1=(i+1)*360/n,pt=a=>[(R*Math.sin(a*Math.PI/180)).toFixed(2),(-R*Math.cos(a*Math.PI/180)).toFixed(2)],[x0,y0]=pt(a0),[x1,y1]=pt(a1),mid=(a0+a1)/2;
    let c=COL[i%COL.length]; if(i===n-1&&i%COL.length===0) c=COL[3];
    const tx=nm.length>14?nm.slice(0,13)+'…':nm, fs=Math.min(n<=4?22:n<=8?17:13,Math.floor(104/(tx.length*.6)));
    o+=`<path d="M0,0 L${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1}Z" fill="${c}" stroke="#1b1433" stroke-width="1.5"/><text transform="rotate(${(mid-90).toFixed(2)}) translate(${R-12},0)" text-anchor="end" dominant-baseline="central" font-family="Figtree,system-ui,sans-serif" font-weight="700" font-size="${fs}" fill="#fbf4e4">${esc(tx)}</text>`;
  });
  return o+`<circle r="${R+3}" fill="none" stroke="#f6c667" stroke-width="3"/></svg>`;
}
function caminoHTML(){
  const k=S.hechos.length,N=S.plan.length;
  return `<ol class="camino" aria-label="${t('aria_camino')}">${S.plan.map((id,i)=>`<li class="${i<k?'hecha':i===k?'actual':''}${i===k-1&&recienEncendida?' nueva':''}"><svg aria-hidden="true"><use href="#i-${i===N-1?'belen':'estrella'}"/></svg><span>${i<k?esc(S.hechos[i].n):esc(EST[id].corto)}</span></li>`).join('')}</ol>`;
}
const enGiro=()=>!!(S.actual&&S.giro&&S.giro.id!==giroVisto&&Math.abs(Date.now()-S.giro.id)<9000);
function elegidoHTML(){
  const k=S.hechos.length, n=S.actual.n, soy=miNombre()===n;
  return `<div class="elegido"><p class="eyebrow">${t('el_guia',{k:k+1})}</p><p class="nombre">${esc(n)}</p><p class="lead">${soy?t('el_tetoca'):''}${k===S.plan.length-1?t('el_belen'):t('el_abre')}</p>${controlo()?`<button class="btn primario" data-act="abrir">${t('btn_abrir')}</button>`:sigue(t('el_espera',{n:esc(n)}))}</div>`;
}
function vRuleta(){
  const k=S.hechos.length,N=S.plan.length, giro=enGiro(), resuelto=S.actual&&!giro;
  const tit=resuelto?'':giro?t('rt_girando'):k===0?t('rt_abre'):k===N-1?t('rt_ultima'):t('rt_sig');
  return `<section class="pantalla">${caminoHTML()}
  <div class="ruleta-zona"><h2 id="rt">${tit}</h2>
  <div class="rueda" id="rueda" style="--rot:${resuelto&&S.giro?(S.giro.dest%360).toFixed(2):0}deg"><svg class="puntero" viewBox="0 0 34 40" aria-hidden="true"><path d="M17,39 L4,13 A14,14 0 1 1 30,13Z" fill="#f6c667" stroke="#1b1433" stroke-width="2"/></svg>${discoSVG(S.restantes)}<div class="eje"><svg aria-hidden="true"><use href="#i-estrella"/></svg></div></div>
  <div id="zona-accion" aria-live="polite">${resuelto?elegidoHTML():giro?'':puedeEscribir()?`<button class="btn primario" data-act="girar">${t('btn_girar')}</button>`:sigue(t('rt_espera'))}</div></div></section>`;
}
function vRelato(){
  const k=S.hechos.length,id=S.plan[k],st=EST[id];
  return `<section class="pantalla relato"><div class="cab"><p class="eyebrow">${t('rel_eyebrow',{k:k+1,n:S.plan.length,g:esc(S.actual.n)})}</p><h2>${st.titulo}</h2><p class="ref lugar">${st.donde} · ${st.cuando}</p></div>
  <div class="retablo" id="retablo">${escena(id)}<div class="puerta izq"></div><div class="puerta der"></div><div class="sello">${k+1}</div></div>
  <div class="narra" id="narra"></div></section>`;
}
function palabras(tx){let q=false,i=0;return tx.split(' ').map(w=>{if(w.includes('«'))q=true;const c=q?'w voz':'w';if(w.includes('»'))q=false;return `<span class="${c}" style="--i:${i++}">${w}</span>`;}).join(' ');}
function pintarNarra(){
  const st=estActual(),nb=st.beats.length,el=$('#narra'); if(!el||!S.actual) return;
  const c=controlo(), n=esc(S.actual.n);
  setBeat($('#retablo'),S.fase==='palabra'?nb:S.beat);
  if(S.fase==='palabra'){
    const fuente=st.palabra[2]?`${t('pal_fuente')} <a href="${st.palabra[2]}" target="_blank" rel="noopener">${t('pal_leer',{ref:st.ref})}</a>`:`${t('pal_fuente')} ${t('pal_leer',{ref:st.ref})}.`;
    el.innerHTML=`<div class="palabra"><p class="eyebrow">${t('pal_eyebrow',{r:st.palabra[1]})}</p><blockquote>${st.palabra[0]}</blockquote><p class="idea">${st.idea}</p><p class="ref fuente">${fuente}</p><div class="acciones">${c?`<button class="btn fantasma" data-act="beat-prev" aria-label="${t('aria_volver')}">←</button><button class="btn primario" data-act="a-oracion">${t('btn_historia')}</button>`:sigue(t('ritmo',{g:n}))}</div></div>`;
    return;
  }
  el.innerHTML=`${S.beat===1?`<p class="aviso">${t('rel_aviso',{g:n})}</p>`:''}<p class="relato-texto" aria-live="polite">${palabras(st.beats[S.beat-1])}</p>
  <div class="pie"><div class="puntos" aria-hidden="true">${st.beats.map((_,i)=>`<i class="${i<S.beat?'on':''}"></i>`).join('')}</div><div class="acciones">${c?`${S.beat>1?`<button class="btn fantasma" data-act="beat-prev" aria-label="${t('aria_volver')}">←</button>`:''}<button class="btn primario" data-act="beat-next">${S.beat<nb?t('btn_sigue'):t('btn_palabra')}</button>`:sigue(t('ritmo',{g:n}))}</div></div>`;
}
const conPregunta=x=>x.replace(/\{([^}]+)\}/g,'<em>$1</em>').replace(/(¿[^?]+\?)/g,'<em>$1</em>');
function vOracion(){
  const k=S.hechos.length,id=S.plan[k],st=EST[id],n=S.actual.n,ult=id==='nacimiento',c=controlo(),cd=st.card;
  return `<section class="pantalla"><div class="retablo abierto" id="retablo" style="--maxh:24dvh">${escena(id)}</div>
  <p class="eyebrow">${st.corto} · ${t('w_guia')} <strong>${esc(n)}</strong></p>
  <article class="tarjeta unica"><h3>${cd.t}</h3>${cd.p.map((x,i)=>`<p class="${i===1?'pregunta':'texto'}">${i===1?conPregunta(x):x}</p>`).join('')}</article>
  <div class="acciones">${c?`<button class="btn fantasma" data-act="a-relato" aria-label="${t('aria_volver')}">←</button><button class="btn primario" data-act="luz">${ult?t('btn_belen'):t('btn_luz',{g:esc(n)})}</button>`:sigue(t('ritmo',{g:esc(n)}))}</div></section>`;
}
const palabrasHTML=()=>lista(S.pal).map(([k,v])=>`<li>${esc(v.p)}</li>`).join('');
function pintarPalabras(){const u=$('#palabras'); if(u) u.innerHTML=palabrasHTML();}
/* Reflexión final de los papas: la misma para toda la sesión (va en la partida, S.papa) y distinta en cada camino:
   cada dispositivo recuerda las que ya vio y las publica al entrar (S.vis), y quien cierra el camino elige una que nadie haya visto. */
const vistasPapa=()=>{ const v=L.get('papas'); return Array.isArray(v)?[...new Set(v.filter(i=>Number.isInteger(i)&&i>=0&&i<PAPAS.length))]:[]; };
function publicaVistas(){ if(!(Red.vivo&&Red.uid&&puedeEscribir()&&soyMiembro())) return; const l=vistasPapa(), ya=S.vis&&S.vis[Red.uid]&&S.vis[Red.uid].l; if(JSON.stringify(ya||null)!==JSON.stringify(l)) guardarMapa('vis',Red.uid,{l}); }
function eligePapa(){
  const todas=[...PAPAS.keys()], mias=new Set(vistasPapa()), vistas=new Set(mias);
  for(const k in (S.vis||{})){ const l=S.vis[k]&&S.vis[k].l; if(Array.isArray(l)) for(const i of l) if(Number.isInteger(i)&&i>=0&&i<PAPAS.length) vistas.add(i); }
  const plan=new Set(S.plan||[]), delCamino=l=>{ const d=l.filter(i=>plan.has(PAPAS[i].e)); return d.length?d:l; };   /* primero, las que enlazan con una estación recorrida */
  let c=todas.filter(i=>!vistas.has(i));                 /* nadie de la sesión la ha visto */
  if(!c.length) c=todas.filter(i=>!mias.has(i));         /* al menos, que sea nueva para este dispositivo */
  if(!c.length){ L.set('papas',[]); c=todas; }           /* ya las vio todas: vuelve a empezar */
  c=delCamino(c);
  const enIdioma=c.filter(i=>PAPAS[i][idioma()]); if(enIdioma.length) c=enIdioma;   /* mejor una que exista en el idioma de la sesión */
  return c[Math.floor(Math.random()*c.length)];
}
const papaActual=()=>Number.isInteger(S.papa)&&PAPAS[S.papa]?S.papa:[...String(S.id)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)%PAPAS.length;
function marcaPapa(){ const v=vistasPapa(), i=papaActual(); if(!v.includes(i)){ v.push(i); L.set('papas',v); } }
const COMILLAS={en:'“”',de:'„“'};   /* comillas del título de una carta, según el idioma */
function papaHTML(){
  const p=PAPAS[papaActual()], l=idioma(), lt=papaLang(p,l), fecha=new Date(p.d+'T12:00:00').toLocaleDateString(LANG_HTML[l],{day:'numeric',month:'long',year:'numeric'});
  return `<article class="tarjeta papa" data-papa="${papaActual()}"><p class="eyebrow">${t('papa_et')}${(S.plan||[]).includes(p.e)?' · <strong>'+EST[p.e].corto+'</strong>':''}</p><blockquote lang="${LANG_HTML[lt]}">${esc(p[lt])}</blockquote>
    <p class="quien"><b>${t(p.a==='l'?'papa_l':'papa_f')}</b> · ${t('pk_'+p.k)}${p.n?' '+(COMILLAS[l]||'«»')[0]+esc(p.n)+(COMILLAS[l]||'«»')[1]:''}, ${fecha}. <a href="${papaURL(p,lt)}" target="_blank" rel="noopener">${t('papa_leer')}</a></p></article>`;
}
const GLORIA_URL={es:'https://www.conferenciaepiscopal.es/biblia/lucas/#cap2',it:'https://www.bibbiaedu.it/CEI2008/nt/Lc/2/'};
/* «Si tenemos tiempo…» es un desplegable: empieza cerrado y, si alguien lo abre, sigue abierto en su pantalla aunque esta se repinte. */
let tiempoAbierto=null;
document.addEventListener('click',e=>{ const su=e.target.closest&&e.target.closest('#si-tiempo > summary'); if(su) tiempoAbierto=su.parentNode.open?null:S.id; });   /* se anota al tocar, antes de que cambie */
function vFinal(){
  const gu=GLORIA_URL[idioma()];
  return `<section class="pantalla final">
  <div class="retablo abierto" style="--maxh:54dvh">${escena('final',nombresCielo(S.hechos.map(h=>h.n)))}</div>
  <div class="cab"><p class="eyebrow">${t('fin_eyebrow')}</p><h2>${t('fin_h')}</h2><p class="gloria">${t('fin_gloria')}</p><p class="ref gloria-ref">${gu?`<a href="${gu}" target="_blank" rel="noopener">${t('fin_gloria_ref')}</a>`:t('fin_gloria_ref')}</p><p class="lead">${t('fin_lead')}</p></div>
  <div class="panel"><p class="eyebrow">${t('fin_pal_t')}</p><p>${t('fin_pal_p')}</p>
    ${puedeEscribir()?`<form class="fila" id="f-palabra"><input id="in-palabra" maxlength="20" placeholder="${t('ph_palabra')}" autocomplete="off" aria-label="${t('aria_palabra')}"><button class="btn primario">${t('btn_dejar')}</button></form>`:''}
    <ul class="palabras" id="palabras">${palabrasHTML()}</ul></div>
  ${papaHTML()}
  <details class="si-tiempo" id="si-tiempo"${tiempoAbierto===S.id?' open':''}><summary><span class="eyebrow">${t('fin_repasa')}</span></summary><div class="rejilla">
    <article class="tarjeta t-1"><h3>${t('fin_g1')}</h3><p class="contexto">${t('fin_g1p')}</p></article>
    <article class="tarjeta t-2"><h3>${t('fin_g2')}</h3><p class="contexto">${t('fin_g2p')}</p></article>
    <article class="tarjeta t-4"><h3>${t('fin_g3')}</h3><p class="contexto">${t('fin_g3p')}</p></article></div></details>
  <div class="panel"><p class="eyebrow">${t('fin_llev')}</p><ul class="llevamos">${S.hechos.map(h=>`<li><span><b>${esc(h.n)}</b> · <small>${EST[h.id].titulo}</small></span><span>${EST[h.id].gesto}</span></li>`).join('')}</ul>
    <div class="acciones"><button class="btn linea" data-act="copiar">${t('btn_copiar')}</button><span class="ref" id="copiado" role="status"></span></div></div>
  <p class="bendicion">${t('fin_bend')}</p>
  <div class="acciones">${esAnfitrion()?`<button class="btn primario" data-act="crear">${t('btn_otro')}</button>`:''}<button class="btn linea" data-act="noche">${t('btn_noche')}</button></div></section>`;
}

/* ---------- acciones ---------- */
function animarGiro(){
  const el=$('#rueda'), g=S.giro; if(!el||!g) return; giroVisto=g.id; const T=window.__RAPIDO?250:5200;
  const z=$('#zona-accion'), tt=$('#rt'); if(z) z.innerHTML=''; if(tt) tt.textContent=t('rt_girando');
  el.style.setProperty('--rot','0deg'); el.classList.add('gira');
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.style.setProperty('--rot',g.dest+'deg')));
  for(let i=1;i<=24;i++) setTimeout(()=>Mus.tick(),T*Math.pow(i/24,1.9)*.96);
  setTimeout(()=>{ if(!dentro||S.pantalla!=='ruleta'||!S.giro||S.giro.id!==g.id||!S.actual) return; Mus.elegido(); const t2=$('#rt'), z2=$('#zona-accion'); if(t2) t2.textContent=''; if(z2) z2.innerHTML=elegidoHTML(); },T+200);
}
function girar(){
  if(!dentro||S.pantalla!=='ruleta'||S.actual||!puedeEscribir()||!S.restantes.length) return;
  const ns=S.restantes,n=ns.length,w=Math.floor(Math.random()*n),seg=360/n;
  const dest=n===1?360*5:360*6+(360-(w+.5)*seg)+(Math.random()-.5)*seg*.6;
  S.giro={id:Date.now(),dest:+dest.toFixed(2),n:ns[w]}; S.actual={n:ns[w]}; guardar(); animarGiro();
}
/* cada acción vale solo en su pantalla: un botón viejo, una pulsación doble o una llamada forzada no descolocan la partida */
const en=ps=>!ps.length||ps.includes(S.pantalla);
const G=(f,...ps)=>()=>{if(dentro&&S.actual&&controlo()&&en(ps)) f();}, H=(f,...ps)=>b=>{if(dentro&&esAnfitrion()&&en(ps)) f(b);};
const ACC={
  inicio(){dentro=false; pintar();},
  'salir-sesion'(){ if(!Red.salas||ocupadoSesion) return; Red.suelta(); S=NUEVO(); dentro=false; aviso=null; ponURL(''); estado(); pintar(); },
  'copiar-enlace'(){ if(!Red.codigo) return; const pon=k=>{const el=$('#enlace-ok'); if(el) el.textContent=t(k);}; try{ navigator.clipboard.writeText(location.origin+location.pathname+'?sala='+Red.codigo).then(()=>pon('enlace_ok'),()=>pon('cop_ko')); }catch(e){ pon('cop_ko'); } },
  lang(b){const l=(b&&b.dataset&&b.dataset.l)||LANGS[(LANGS.indexOf(idioma())+1)%LANGS.length]; if(!LANGS.includes(l)) return; if(dentro){ if(!esAnfitrion()||(S.giro&&Date.now()-S.giro.id<(window.__RAPIDO?600:6000))) return; langLocal=l; L.set('lang',l); S.lang=l; guardar(); pintar(); } else { langLocal=l; L.set('lang',l); pintar(); } Ana.ev('language_changed',{language:l,in_journey:!!dentro});},
  async crear(){
    if(ocupadoSesion) return;
    if(Red.salas&&!Red.codigo){ ocupadoSesion=true; aviso=null; const ok=await Red.abre(); ocupadoSesion=false; if(!ok){ Red.suelta(); aviso='ses_error'; pintar(); return; } }   /* abrir una sesión nueva: el servidor da el código */
    if(!puedeReiniciar()) return; ACC['cerrar-guia'](); const dentroAntes=Red.salas&&S.rev>0&&S.disp?S.disp:{};
    S=NUEVO(); S.anfitrion=Red.uid||null; if(Red.salas&&Red.uid) S.disp=Object.assign({},dentroAntes,{[Red.uid]:{t:Date.now()}});   /* quienes ya estaban en la sesión siguen dentro */
    if(Red.uid) S.vis={[Red.uid]:{l:vistasPapa()}};
    yo={id:S.id,k:null,host:true}; L.set('yo',yo); dentro=true; giroVisto=null; setMusica(true); guardar(true); pintar(); window.scrollTo(0,0); Ana.ev('journey_created',anaBase());
  },
  entrar(){
    if(Red.salas){ if(!Red.codigo||!Red.existe) return; if(S.cerrada&&!soyMiembro()){ expulsa('ses_cerrada'); return; } if(!soyMiembro()) guardarMapa('disp',Red.uid,{t:Date.now()}); aviso=null; }
    dentro=true; publicaVistas(); if(Red.vivo&&!esAnfitrion()) setMusica(false); pintar(); window.scrollTo(0,0); if(Red.salas&&!esAnfitrion()) Ana.ev('session_joined',anaBase());},
  continuar(){const g=L.get('S'); if(g){S=Object.assign(NUEVO(),g); if(!LANGS.includes(S.lang)) S.lang=langLocal; dentro=true; pintar();}},
  soy(b){const k=b.dataset.k; if(!dentro||S.pantalla!=='inscripcion'||!S.jug[k]||S.jug[k].x) return; yo={id:S.id,k,host:!!(yo&&yo.id===S.id&&yo.host)}; L.set('yo',yo); pintar();},
  quitar(b){const k=b.dataset.k; if(!dentro||S.pantalla!=='inscripcion'||!S.jug[k]||!(esAnfitrion()||(yo&&yo.k===k))) return; guardarMapa('jug',k,{x:true}); if(yo&&yo.k===k){yo.k=null; L.set('yo',yo);} pintar();},
  'a-umbral':H(()=>{if(nombres().length){ S.cerrada=true; ir('umbral'); }},'inscripcion'),   /* preparar la salida cierra la sesión a personas nuevas */
  'a-nombres':H(()=>{ S.cerrada=false; ir('inscripcion'); },'umbral'),
  salir:H(()=>{const ns=nombres().slice(0,MAX); if(!ns.length) return; S.plan=planPara(ns.length); S.hechos=[]; S.restantes=ns; S.actual=null; S.giro=null; ir('ruleta'); Ana.ev('journey_started',Object.assign(anaBase(),{players:ns.length}));},'umbral'),
  girar,
  abrir:G(()=>{S.beat=1; S.fase='relato'; ir('relato');},'ruleta'),
  'beat-next':G(()=>{const nb=estActual().beats.length; if(S.beat<nb) S.beat++; else S.fase='palabra'; guardar(); pintarNarra();},'relato'),
  'beat-prev':G(()=>{if(S.fase==='palabra') S.fase='relato'; else if(S.beat>1) S.beat--; guardar(); pintarNarra();},'relato'),
  'a-oracion':G(()=>{if(S.fase==='palabra') ir('oracion');},'relato'),
  'a-relato':G(()=>{S.fase='palabra'; ir('relato');},'oracion'),
  luz:G(()=>{
    const n=S.actual.n, id=S.plan[S.hechos.length]; S.hechos=[...S.hechos,{n,id}];
    const r=[...S.restantes], i=r.indexOf(n); if(i>-1) r.splice(i,1); S.restantes=r;
    S.actual=null; S.giro=null; S.beat=1; S.fase='relato';
    Ana.ev('station_completed',Object.assign(anaBase(),{station:id,position:S.hechos.length,stations:S.plan.length}));
    if(S.hechos.length>=S.plan.length){ S.papa=eligePapa(); ir('final'); Ana.ev('journey_finished',Object.assign(anaBase(),{players:S.plan.length})); }
    else {Mus.luz(); S.pantalla='ruleta'; guardar(); recienEncendida=true; pintar(); window.scrollTo(0,0);}
  },'oracion'),
  musica(){setMusica(!Mus.on);},
  guia(){const d=$('#guia'); try{d.showModal();}catch(e){d.setAttribute('open','');}},
  'cerrar-guia'(){const d=$('#guia'); try{d.close();}catch(e){d.removeAttribute('open');}},
  noche(){Mus.modo=null; Mus.setModo('final');},
  copiar(){
    const ps=lista(S.pal).map(([k,v])=>v.p);
    const txt=t('cop_tit')+'\n\n'+S.hechos.map(h=>`${h.n} (${EST[h.id].titulo}): ${EST[h.id].gesto}`).join('\n')+(ps.length?'\n\n'+t('cop_pal')+ps.join(', '):'');
    if(!dentro||S.pantalla!=='final') return;
    const pon=k=>{const el=$('#copiado'); if(el) el.textContent=t(k);}, ok=()=>pon('cop_ok'), ko=()=>pon('cop_ko');   /* la pantalla puede haber cambiado cuando responde el portapapeles */
    try{navigator.clipboard.writeText(txt).then(ok,ko);}catch(e){ko();}
  }
};
function setMusica(on){if(Mus.on!==on) Mus.toggle(); const b=$('#btn-musica'); if(b) b.setAttribute('aria-pressed',Mus.on?'true':'false');}
/* Analítica: datos comunes de cada evento (nunca nombres ni textos escritos) y el enlace al texto del Papa. */
function anaBase(){ return {language:S.lang,mode:Red.salas?'session':'solo'}; }
document.addEventListener('click',e=>{ const a=e.target.closest&&e.target.closest('.papa a'); if(a){ const p=PAPAS[papaActual()]; Ana.ev('reflection_opened',Object.assign(anaBase(),{pope:p.a==='l'?'leo-xiv':'francis',document_date:p.d})); } });
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]'); if(!b||b.disabled) return; const a=ACC[b.dataset.act]; if(a) a(b); Mus.start();});
/* El idioma se elige en la lista de la barra; si el cambio no procede (no organiza, o la ruleta acaba de girar), la lista vuelve a su sitio. */
document.addEventListener('change',e=>{ if(e.target.id!=='sel-lang') return; ACC.lang({dataset:{l:e.target.value}}); e.target.value=idioma(); Mus.start(); });
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='f-codigo'){
    const i=$('#in-codigo'), c=limpiaCodigo(i?i.value:''); if(!c||!Red.salas||Red.codigo||ocupadoSesion) return;
    ocupadoSesion=true; aviso=null;
    Red.conecta(c).then(r=>{ ocupadoSesion=false; if(r===true){ ACC.entrar(); if(!dentro) pintar(); } else { Red.suelta(); aviso=r; pintar(); const j=$('#in-codigo'); if(j) j.value=c; } });
  }
  if(e.target.id==='f-nombre'){
    const i=$('#in-nombre'); if(!i||!dentro||S.pantalla!=='inscripcion') return; let v=[...i.value.trim().replace(/\s+/g,' ')].slice(0,18).join('').trim(); const ns=nombres(); if(!v||ns.length>=MAX||!puedeEscribir()) return;
    let base=v,c=2; while(ns.includes(v)) v=`${base} ${c++}`;
    const k=WID+'-'+(++nk); guardarMapa('jug',k,{n:v,t:Date.now()});
    if(!miNombre()){yo={id:S.id,k,host:!!(yo&&yo.id===S.id&&yo.host)}; L.set('yo',yo);}
    pintar(); const j=$('#in-nombre'); if(j&&!j.disabled&&esAnfitrion()) j.focus();
  }
  if(e.target.id==='f-palabra'){
    const i=$('#in-palabra'); if(!i||!dentro||S.pantalla!=='final') return; const v=[...i.value.trim().replace(/\s+/g,' ')].slice(0,20).join('').trim(); if(!v||!puedeEscribir()) return;
    guardarMapa('pal',WID+'-'+(++nk),{p:v,t:Date.now()}); pintarPalabras(); i.value=''; Ana.ev('manger_word_left',anaBase());
    if(Mus.listo()) Mus.pluck(hz(['D5','F#5','A5','B5','E6'][lista(S.pal).length%5]),Mus.ctx.currentTime+.02,.05);
  }
  Mus.start();
});
document.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'||/INPUT|TEXTAREA/.test(e.target.tagName)) return; if(!dentro||!['relato','oracion'].includes(S.pantalla)) return; const b=$('#app .btn.primario'); if(b){e.preventDefault(); b.click();}});

/* ---------- arranque ---------- */
(function cielo(){const r=rng(5),w=1200,h=900;let o='';for(let i=0;i<90;i++)o+=`<circle class="tw" cx="${(r()*w).toFixed(0)}" cy="${(r()*h).toFixed(0)}" r="${(0.5+r()*1.3).toFixed(2)}" fill="#fff6dc" style="animation-delay:-${(r()*5).toFixed(2)}s;animation-duration:${(3+r()*4).toFixed(2)}s"/>`;const c=$('#cielo');c.setAttribute('viewBox',`0 0 ${w} ${h}`);c.setAttribute('preserveAspectRatio','xMidYMid slice');c.innerHTML=o;})();
pintar(); Red.init();
