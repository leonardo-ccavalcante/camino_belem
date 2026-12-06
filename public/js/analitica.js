/* ===== Analítica de uso con PostHog (opcional) =====
   Solo se activa fuera de Claude y solo si el servidor trae la configuración: /health la devuelve en «ph»
   cuando existen las variables POSTHOG_PROJECT_TOKEN y POSTHOG_HOST. Sin ellas, Ana.ev() no hace nada
   y no se carga nada de PostHog.
   Privacidad:
   · sin cookies ni almacenamiento en el navegador (cookieless_mode 'always'): no hace falta aviso de cookies.
     PostHog cuenta los visitantes con un identificador anónimo que calcula en su servidor y cambia cada día.
     Necesita «Enable cookieless tracking» activado en el proyecto de PostHog; sin eso, descarta los eventos;
   · sin perfiles de persona, sin grabación de sesión y sin captura automática de clics
     (los botones llevan nombres de personas);
   · se envían la visita y unos pocos eventos del juego, sin nombres ni palabras escritas;
   · errores: PostHog recoge solo los fallos de JavaScript no controlados (capture_exceptions), y Ana.error()
     le pasa los que el juego atrapa al sincronizar. Llevan el mensaje y la traza del código, nada de lo escrito;
   · el código de la sesión (?sala=) se quita de las direcciones antes de enviarlas. */
const Ana={
  on:false, cola:[],
  ev(n,p){ if(this.on){ try{ window.posthog.capture(n,p||{}); }catch(e){} } else if(this.cola&&this.cola.length<40) this.cola.push([n,p]); },
  /* un error que el juego atrapa y del que conviene enterarse; «donde» dice en qué paso ocurrió */
  error(e,donde){ if(!this.on) return; try{ window.posthog.captureException(e instanceof Error?e:new Error(String((e&&(e.code||e.message))||e)),{where:donde}); }catch(x){} },
  sinSala(u){ if(typeof u!=='string'||u.indexOf('sala=')<0) return u; try{ const x=new URL(u); x.searchParams.delete('sala'); return x.toString(); }catch(e){ return u; } },
  limpia(ev){ const pasa=o=>{ if(o&&typeof o==='object') for(const k in o) if(typeof o[k]==='string') o[k]=Ana.sinSala(o[k]); }; if(ev){ pasa(ev.properties); pasa(ev.$set); pasa(ev.$set_once); if(ev.properties){ pasa(ev.properties.$set); pasa(ev.properties.$set_once); } } return ev; }
};
(async function(){
  if((window.claude&&window.claude.use&&!window.claude.propio)||!/^https?:$/.test(location.protocol)){ Ana.cola=null; return; }   /* dentro de Claude o como archivo suelto: nada */
  let c=null; try{ const r=await fetch('health',{cache:'no-store'}); if(r.ok) c=(await r.json()).ph; }catch(e){}
  if(!c||typeof c.k!=='string'||typeof c.h!=='string'||!c.k||!c.h){ Ana.cola=null; return; }
  /* cargador oficial de PostHog (posthog-js): deja una cola en window.posthog y pide array.js al servidor de PostHog */
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
  window.posthog.init(c.k,{
    api_host:c.h,
    defaults:'2026-08-30',
    cookieless_mode:'always',
    person_profiles:'identified_only',
    autocapture:false,
    capture_exceptions:true,
    disable_session_recording:true,
    before_send:Ana.limpia
  });
  Ana.on=true; const q=Ana.cola||[]; Ana.cola=null; for(const [n,p] of q) Ana.ev(n,p);
})();
