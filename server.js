'use strict';
/* Camino a Belén — servidor.
   Sin dependencias: sirve public/ y sincroniza cada sesión (una "sala" con su código) entre dispositivos.
     GET  /health                    → estado del servidor (y la configuración de analítica, si la hay)
     POST /api/sala                  → abre una sesión y devuelve su código de 6 cifras
     GET  /api/sala/:id?u=disp       → {existe, cerrada, miembro}: para comprobar un código antes de entrar
     GET  /api/sala/:id/eventos?u=   → flujo de eventos (SSE) con la partida actual y cada cambio
     POST /api/sala/:id {op,d,u}     → op "set" reemplaza la partida; "update" mezcla el parche
   Una sesión cerrada (partida con cerrada:true) solo admite a los dispositivos que ya estaban dentro (partida.disp).
   Las partidas viven en memoria. Si el servidor se reinicia, el primer dispositivo que
   reconecta le devuelve la partida (ver public/js/net.js). */
const http=require('http'), fs=require('fs'), path=require('path'), zlib=require('zlib'), crypto=require('crypto');

const PORT=Number(process.env.PORT)||3000;
const RAIZ=path.join(__dirname,'public');
const MAX_SALAS=Number(process.env.MAX_SALAS)||500;      /* partidas simultáneas */
const MAX_BYTES=64*1024;                                  /* tamaño máximo de una escritura y de una partida */
const CADUCA_MS=24*3600e3;                                /* una sala sin nadie conectado se borra tras 24 h */
/* Analítica con PostHog, opcional: solo si están las dos variables. El token de proyecto es público (acaba en el navegador). */
const PH=(()=>{ const k=process.env.POSTHOG_PROJECT_TOKEN||'', h=(process.env.POSTHOG_HOST||'').replace(/\/+$/,''); return /^phc_[A-Za-z0-9_]{16,80}$/.test(k)&&/^https:\/\/[a-z0-9.-]{4,80}$/i.test(h)?{k,h}:null; })();
const VACIA_MS=10*60e3;                                   /* y a los 10 minutos si nunca llegó a tener partida */
const TIPOS={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8','.webmanifest':'application/manifest+json'};

/* ---------- archivos estáticos (en memoria, comprimidos) ---------- */
const archivos=new Map();
(function carga(dir){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
    const p=path.join(dir,e.name);
    if(e.isDirectory()) carga(p);
    else if(TIPOS[path.extname(e.name)]){
      const buf=fs.readFileSync(p), tipo=TIPOS[path.extname(e.name)], texto=/text|javascript|json|svg/.test(tipo);
      archivos.set('/'+path.relative(RAIZ,p).split(path.sep).join('/'),{buf,gz:texto?zlib.gzipSync(buf):null,tipo,etag:'"'+crypto.createHash('sha1').update(buf).digest('hex').slice(0,16)+'"'});
    }
  }
})(RAIZ);

function estatico(req,res,ruta){
  if(ruta==='/') ruta='/index.html';
  const f=archivos.get(ruta);
  if(!f) return fin(res,404,'No encontrado');
  const cab={'Content-Type':f.tipo,'ETag':f.etag,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Vary':'Accept-Encoding'};
  if(req.headers['if-none-match']===f.etag){ res.writeHead(304,cab); return res.end(); }
  const gz=f.gz&&/\bgzip\b/.test(req.headers['accept-encoding']||'');
  if(gz) cab['Content-Encoding']='gzip';
  const cuerpo=gz?f.gz:f.buf; cab['Content-Length']=cuerpo.length;
  res.writeHead(200,cab); res.end(req.method==='HEAD'?undefined:cuerpo);
}

/* ---------- salas ---------- */
const salas=new Map();   /* id → {doc, oyentes:Set<res>, visto:ms} */
const ID=/^[a-z0-9-]{1,40}$/;
const esObjeto=x=>x&&typeof x==='object'&&!Array.isArray(x);
const PROHIBIDAS=new Set(['__proto__','constructor','prototype']);
const MAX_NIVELES=8;                                      /* una partida real tiene 4 niveles */
function niveles(x){ let n=0, capa=[x]; while(capa.length){ if(++n>MAX_NIVELES) return n; const sig=[]; for(const o of capa) if(o&&typeof o==='object') for(const k in o) if(o[k]&&typeof o[k]==='object') sig.push(o[k]); capa=sig; } return n; }
function mezcla(a,b){
  for(const k of Object.keys(b)){
    if(PROHIBIDAS.has(k)) continue;
    if(esObjeto(b[k])&&esObjeto(a[k])) mezcla(a[k],b[k]); else a[k]=b[k];
  }
  return a;
}
function sala(id,crear){
  let s=salas.get(id);
  if(!s&&crear){ if(salas.size>=MAX_SALAS) return null; s={doc:null,oyentes:new Set(),visto:Date.now()}; salas.set(id,s); }
  return s;
}
const DISP=/^[A-Za-z0-9_-]{4,40}$/;
const esMiembro=(doc,u)=>!!(u&&DISP.test(u)&&esObjeto(doc.disp)&&Object.prototype.hasOwnProperty.call(doc.disp,u)&&doc.disp[u]);
const vetado=(s,u)=>!!(s&&s.doc&&s.doc.cerrada===true&&!esMiembro(s.doc,u));   /* sesión cerrada y dispositivo que no estaba dentro */
function abre(res){
  if(salas.size>=MAX_SALAS) return fin(res,503,'Demasiadas salas');
  let id; do{ id=String(crypto.randomInt(100000,1000000)); }while(salas.has(id));
  salas.set(id,{doc:null,oyentes:new Set(),visto:Date.now()});
  json(res,201,{codigo:id});
}
function mira(res,id,u){ const s=salas.get(id), existe=!!(s&&s.doc); json(res,200,{existe,cerrada:existe&&s.doc.cerrada===true,miembro:existe&&esMiembro(s.doc,u)}); }
function json(res,cod,o){ res.writeHead(cod,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(JSON.stringify(o)); }
const foto=s=>'data: '+JSON.stringify({exists:!!s.doc,data:s.doc||undefined})+'\n\n';
function difunde(s){ const m=foto(s); for(const r of s.oyentes) r.write(m); }

function eventos(req,res,id,u){
  if(vetado(salas.get(id),u)) return fin(res,403,'La sesión está cerrada');
  const s=sala(id,true); if(!s) return fin(res,503,'Demasiadas salas');
  res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});
  res.write('retry: 2000\n\n'+foto(s));
  s.oyentes.add(res); s.visto=Date.now();
  req.on('close',()=>{ s.oyentes.delete(res); s.visto=Date.now(); });
}
function escribe(req,res,id){
  const trozos=[]; let n=0, pasado=false;
  req.on('data',c=>{ n+=c.length; if(n>MAX_BYTES) pasado=true; else trozos.push(c); });
  req.on('error',()=>{});
  req.on('end',()=>{ try{
    if(pasado) return fin(res,413,'Demasiado grande');
    let m; try{ m=JSON.parse(Buffer.concat(trozos).toString('utf8')); }catch(e){ return fin(res,400,'JSON no válido'); }
    if(!esObjeto(m)||!esObjeto(m.d)||(m.op!=='set'&&m.op!=='update')) return fin(res,400,'Petición no válida');
    if(niveles(m.d)>MAX_NIVELES) return fin(res,400,'Partida demasiado anidada');
    if(vetado(salas.get(id),typeof m.u==='string'?m.u:'')) return fin(res,403,'La sesión está cerrada');
    const s=sala(id,m.op==='set'); if(!s) return fin(res,m.op==='set'?503:409,m.op==='set'?'Demasiadas salas':'La sala no tiene partida');
    if(m.op==='update'&&!s.doc) return fin(res,409,'La sala no tiene partida');
    const nuevo=mezcla(m.op==='set'?{}:JSON.parse(JSON.stringify(s.doc)),m.d);
    if(JSON.stringify(nuevo).length>MAX_BYTES) return fin(res,413,'Partida demasiado grande');   /* la partida anterior se conserva */
    s.doc=nuevo; s.visto=Date.now(); difunde(s);
    res.writeHead(204,{'Cache-Control':'no-store'}); res.end();
  }catch(e){ console.error('Error al escribir en la sala',id,e); if(!res.headersSent) fin(res,500,'Error interno'); } });
}
function fin(res,cod,txt){ res.writeHead(cod,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(txt); }

/* ---------- servidor ---------- */
const servidor=http.createServer((req,res)=>{
  try{ atiende(req,res); }catch(e){ console.error('Error al atender',req.method,req.url,e); if(!res.headersSent) fin(res,500,'Error interno'); else res.end(); }
});
function atiende(req,res){
  let ruta, u=''; try{ const url=new URL(req.url,'http://x'); ruta=decodeURIComponent(url.pathname); u=url.searchParams.get('u')||''; }catch(e){ return fin(res,400,'Ruta no válida'); }
  if(ruta==='/health'){ res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}); let oyentes=0; for(const x of salas.values()) oyentes+=x.oyentes.size; return res.end(JSON.stringify(PH?{ok:true,sync:true,salas:salas.size,oyentes,ph:PH}:{ok:true,sync:true,salas:salas.size,oyentes})); }
  if(ruta==='/api/sala'){ if(req.method!=='POST') return fin(res,405,'Método no permitido'); req.resume(); return abre(res); }
  const m=/^\/api\/sala\/([^/]+)(\/eventos)?$/.exec(ruta);
  if(m){
    if(!ID.test(m[1])) return fin(res,400,'Nombre de sala no válido');
    if(m[2]&&req.method==='GET') return eventos(req,res,m[1],u);
    if(!m[2]&&req.method==='GET') return mira(res,m[1],u);
    if(!m[2]&&req.method==='POST') return escribe(req,res,m[1]);
    return fin(res,405,'Método no permitido');
  }
  if(ruta.startsWith('/api/')) return fin(res,404,'No encontrado');
  if(req.method!=='GET'&&req.method!=='HEAD') return fin(res,405,'Método no permitido');
  estatico(req,res,ruta);
}
servidor.keepAliveTimeout=65e3;

const latido=setInterval(()=>{
  const ahora=Date.now();
  for(const [id,s] of salas){
    for(const r of s.oyentes) r.write(': latido\n\n');                               /* mantiene viva la conexión tras proxies */
    if(!s.oyentes.size&&ahora-s.visto>(s.doc?CADUCA_MS:VACIA_MS)) salas.delete(id);
  }
},20e3);
latido.unref();

servidor.listen(PORT,'0.0.0.0',()=>console.log(`Camino a Belén en el puerto ${PORT} · ${archivos.size} archivos`));
for(const sen of ['SIGTERM','SIGINT']) process.on(sen,()=>{ for(const s of salas.values()) for(const r of s.oyentes) r.end(); servidor.close(()=>process.exit(0)); setTimeout(()=>process.exit(0),1500).unref(); });
