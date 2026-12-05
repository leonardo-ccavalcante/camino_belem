/* ===== Sincronización fuera de Claude =====
   Dentro de Claude, el juego usa el almacén compartido del artefacto (window.claude).
   Fuera (Railway u otro servidor con server.js), este adaptador ofrece el mismo contrato
   —doc().onSnapshot / set / update y user.id / can / isOwner— sobre el servidor propio:
   eventos del servidor (SSE) para recibir y POST para escribir.
   Cada sala es una partida: ?sala=familia. Sin parámetro, la sala es "principal".
   Si no hay servidor de sincronización (archivo abierto en local, alojamiento estático),
   devuelve null y el juego funciona en un solo dispositivo. */
(function(){
  if(window.claude&&window.claude.use) return;
  if(!/^https?:$/.test(location.protocol)) return;
  const sala=(new URLSearchParams(location.search).get('sala')||'principal').toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,40)||'principal';
  const base='api/sala/'+sala, espera=ms=>new Promise(r=>setTimeout(r,ms));
  let cache=null; const subs=[];
  const copia=o=>JSON.parse(JSON.stringify(o));
  const mezcla=(a,b)=>{for(const k in b){ if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k])) mezcla(a[k],b[k]); else a[k]=b[k]; } return a;};
  const foto=()=>({id:sala,exists:!!cache,data:()=>cache?copia(cache):undefined});
  async function envia(op,d){
    for(let i=0;;i++){
      try{
        const r=await fetch(base,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,d})});
        if(r.ok) return;
        if(r.status===409&&op==='update'){ return envia('set',mezcla(cache?copia(cache):{},d)); }   /* el servidor se reinició: se le devuelve la partida */
        if(r.status<500) throw {code:'failed_precondition'};
      }catch(e){ if(e&&e.code) throw e; }
      if(i>=3) throw {code:'unavailable'};
      await espera(400*(i+1));
    }
  }
  function escucha(){
    const es=new EventSource(base+'/eventos');
    es.onmessage=ev=>{
      let m; try{m=JSON.parse(ev.data);}catch(e){return;}
      if(!m.exists&&cache&&cache.rev>0){ envia('set',cache).catch(()=>{}); return; }   /* servidor reiniciado: este dispositivo repone la partida */
      cache=m.exists?m.data:null; subs.forEach(f=>f(foto()));
    };
    /* si se corta, EventSource reconecta solo y el servidor reenvía la partida actual */
  }
  const doc={
    onSnapshot(f){ subs.push(f); if(subs.length===1) escucha(); else f(foto()); return()=>{const i=subs.indexOf(f); if(i>-1) subs.splice(i,1);}; },
    set:d=>envia('set',d),
    update:p=>envia('update',p)
  };
  let uid; try{ uid=localStorage.getItem('camino-belen-dispositivo'); if(!uid){ uid='d'+Math.random().toString(36).slice(2,12); localStorage.setItem('camino-belen-dispositivo',uid); } }catch(e){ uid='d'+Math.random().toString(36).slice(2,12); }
  const user={id:async()=>uid,can:async()=>true,isOwner:async()=>false};
  let hay=null;
  window.claude={use:async n=>{
    if(hay===null){ try{ const r=await fetch('health',{cache:'no-store'}); hay=r.ok&&(await r.json()).sync===true; }catch(e){ hay=false; } }
    if(!hay) return null;
    return n==='db'?{doc:()=>doc}:n==='user'?user:null;
  }};
})();
