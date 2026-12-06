/* ===== Sincronización fuera de Claude =====
   Dentro de Claude, el juego usa el almacén compartido del artefacto (window.claude).
   Fuera (Railway u otro servidor con server.js), este adaptador ofrece el mismo contrato
   —doc().onSnapshot / set / update y user.id / can / isOwner— sobre el servidor propio:
   eventos del servidor (SSE) para recibir y POST para escribir.
   Además ofrece sesiones con código, como en Kahoot: db.salas.abre() pide un código nuevo al
   servidor y db.salas.mira(codigo) dice si existe, si está cerrada y si este dispositivo ya estaba dentro.
   Cada sesión es el documento "sala/<código>".
   Si no hay servidor de sincronización (archivo abierto en local, alojamiento estático),
   devuelve null y el juego funciona en un solo dispositivo. */
(function(){
  if(window.claude&&window.claude.use) return;
  if(!/^https?:$/.test(location.protocol)) return;
  const espera=ms=>new Promise(r=>setTimeout(r,ms));
  const copia=o=>JSON.parse(JSON.stringify(o));
  const mezcla=(a,b)=>{for(const k in b){ if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])) mezcla(a[k],b[k]); else a[k]=b[k]; } return a;};
  let uid; try{ uid=localStorage.getItem('camino-belen-dispositivo'); if(!uid){ uid='d'+Math.random().toString(36).slice(2,12); localStorage.setItem('camino-belen-dispositivo',uid); } }catch(e){ uid='d'+Math.random().toString(36).slice(2,12); }
  function documento(ruta){
    const sala=String(ruta).split('/').pop(), base='api/sala/'+encodeURIComponent(sala);
    let cache=null, es=null; const subs=[];
    const foto=()=>({id:sala,exists:!!cache,data:()=>cache?copia(cache):undefined});
    async function envia(op,d){
      for(let i=0;;i++){
        try{
          const r=await fetch(base,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,d,u:uid})});
          if(r.ok) return;
          if(r.status===409&&op==='update') return envia('set',mezcla(cache?copia(cache):{},d));   /* el servidor se reinició: se le devuelve la partida */
          if(r.status===403) throw {code:'permission_denied'};                                    /* sesión cerrada para este dispositivo */
          if(r.status<500) throw {code:'failed_precondition'};
        }catch(e){ if(e&&e.code) throw e; }
        if(i>=3) throw {code:'unavailable'};
        await espera(400*(i+1));
      }
    }
    function escucha(){
      es=new EventSource(base+'/eventos?u='+encodeURIComponent(uid));
      es.onmessage=ev=>{
        let m; try{m=JSON.parse(ev.data);}catch(e){return;}
        if(!m.exists&&cache&&cache.rev>0){ envia('set',cache).catch(()=>{}); return; }   /* servidor reiniciado: este dispositivo repone la partida */
        cache=m.exists?m.data:null; subs.slice().forEach(s=>s.f(foto()));
      };
      /* un corte de red se reconecta solo; si el servidor rechaza la conexión (sesión cerrada), EventSource se cierra y se avisa */
      es.onerror=()=>{ if(es&&es.readyState===2){ es=null; subs.slice().forEach(s=>s.e&&s.e({code:'permission_denied'})); } };
    }
    return {
      onSnapshot(f,e){ const s={f,e}; subs.push(s); if(!es) escucha(); else f(foto()); return()=>{ const i=subs.indexOf(s); if(i>-1) subs.splice(i,1); if(!subs.length&&es){ es.close(); es=null; } }; },
      set:d=>envia('set',d),
      update:p=>envia('update',p)
    };
  }
  const salas={
    async abre(){ const r=await fetch('api/sala',{method:'POST'}); if(!r.ok) throw {code:r.status===503?'resource_exhausted':'unavailable'}; return (await r.json()).codigo; },
    async mira(codigo){ const r=await fetch('api/sala/'+encodeURIComponent(codigo)+'?u='+encodeURIComponent(uid),{cache:'no-store'}); if(r.status===400) return {existe:false,cerrada:false,miembro:false}; if(!r.ok) throw {code:'unavailable'}; return r.json(); }
  };
  const user={id:async()=>uid,can:async()=>true,isOwner:async()=>false};
  let hay=null;
  window.claude={propio:true,use:async n=>{   /* «propio» distingue este adaptador del almacén real de Claude */
    if(hay===null){ try{ const r=await fetch('health',{cache:'no-store'}); hay=r.ok&&(await r.json()).sync===true; }catch(e){ hay=false; } }
    if(!hay) return null;
    return n==='db'?{doc:documento,salas}:n==='user'?user:null;
  }};
})();
