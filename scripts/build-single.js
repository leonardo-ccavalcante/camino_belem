'use strict';
/* Genera dist/index.html: todo el juego en un solo archivo, para publicarlo como artefacto de Claude
   o abrirlo sin servidor. Se omite net.js: dentro de Claude sincroniza el propio artefacto.
   La analítica (analitica.js) tampoco va: se sustituye por un objeto que no hace nada. */
const fs=require('fs'), path=require('path');
const pub=path.join(__dirname,'..','public'), lee=f=>fs.readFileSync(path.join(pub,f),'utf8');
let html=lee('index.html'); const js=[];
html=html.replace(/<link rel="stylesheet" href="([^"]+)">\n?/,(_,f)=>`<style>\n${lee(f)}</style>\n`);
html=html.replace(/<script src="([^"]+)"><\/script>\n?/g,(_,f)=>{ if(f.endsWith('analitica.js')) js.push('const Ana={ev(){},error(){}};\n'); else if(!f.endsWith('net.js')) js.push(lee(f)); return ''; });
if(!js.length||/<script src=/.test(html)||/<link rel="stylesheet" href="css/.test(html)) throw new Error('index.html no tiene la forma esperada');
html=html.replace('</body>',()=>`<script>\n${js.join('')}</script>\n</body>`);
const dist=path.join(__dirname,'..','dist'); fs.mkdirSync(dist,{recursive:true});
fs.writeFileSync(path.join(dist,'index.html'),html);
console.log(`dist/index.html · ${html.length} caracteres`);
