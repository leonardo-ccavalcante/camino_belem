/* ===== Escenas: teatro de papel en SVG (viewBox 800x500). Personajes originales. ===== */
const SK = {a:'#c8946b', b:'#b47b52', c:'#d6a67e', d:'#9d6b48'};
function shade(h,f){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const t=f<0?0:255,p=Math.abs(f);r=Math.round((t-r)*p+r);g=Math.round((t-g)*p+g);b=Math.round((t-b)*p+b);return '#'+(1<<24|r<<16|g<<8|b).toString(16).slice(1);}
function rng(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>((s=s*16807%2147483647)-1)/2147483646;}
const ap=(n,c,x='')=>`<g class="ap ${x}" data-a="${n}">${c}</g>`;
const hid=(n,c)=>`<g class="ap" data-h="${n}">${c}</g>`;
const apH=(a,h,c)=>`<g class="ap" data-a="${a}" data-h="${h}">${c}</g>`;
const swap=(n,a,b)=>hid(n,a)+ap(n,b);
const mv=(spec,c,x='')=>`<g class="mv ${x}" data-m="${spec}">${c}</g>`;
let _sk=0;
const sky=k=>`<rect width="800" height="500" fill="url(#sky-${k})"/>`+((k==='night'||k==='deep')?`<path class="fugaz" style="animation-delay:-${(++_sk*3.7)%11}s" d="M${520+(_sk*97)%200},${50+(_sk*31)%60} l-44,22" stroke="#fff6dc" stroke-width="2" stroke-linecap="round"/>`:'');
const land=(d,fill)=>`<path d="${d}" fill="${fill}"/>`;

function stars(seed,n,ymax=300){const r=rng(seed);let o='';for(let i=0;i<n;i++){o+=`<circle class="tw" cx="${(r()*800).toFixed(1)}" cy="${(r()*ymax).toFixed(1)}" r="${(0.6+r()*1.5).toFixed(2)}" style="animation-delay:-${(r()*5).toFixed(2)}s;animation-duration:${(2.6+r()*3.4).toFixed(2)}s"/>`;}return `<g fill="#fff6dc">${o}</g>`;}
function bigStar(x,y,s){return `<g transform="translate(${x},${y}) scale(${s})"><circle r="70" fill="url(#gGlow)"/><g class="pulso"><path d="M0,-58 L5,-7 L40,0 L5,7 L0,96 L-5,7 L-40,0 L-5,-7Z" fill="#fff3c4"/><path d="M0,-24 L4,-4 L24,0 L4,4 L0,24 L-4,4 L-24,0 L-4,-4Z" transform="rotate(45)" fill="#ffe08a"/><circle r="6" fill="#fff"/></g></g>`;}
function sparks(x,y,n,seed,w=120,h=120){const r=rng(seed);let o='';for(let i=0;i<n;i++){const px=x+(r()-.5)*w,py=y+(r()-.5)*h,sc=.5+r()*.9;o+=`<path class="chispa" transform="translate(${px.toFixed(0)},${py.toFixed(0)}) scale(${sc.toFixed(2)})" d="M0,-9 L2,-2 L9,0 L2,2 L0,9 L-2,2 L-9,0 L-2,-2Z" fill="#ffe08a" style="animation-delay:-${(r()*3).toFixed(2)}s"/>`;}return o;}

let _pid=0;
function person(o){
  const p=Object.assign({x:0,y:0,s:1,robe:'#3f6fb0',robe2:null,veil:null,cloth:null,band:'#7a4b2a',skin:SK.a,beard:null,hair:'#2e211b',flip:false,arm:'down',belly:false,halo:false,staff:false,rot:0,sash:null,eyes:'open',cls:'',shadow:true},o);
  const sx=p.flip?-p.s:p.s, dk=shade(p.robe,-.18), ac=p.robe2||dk, d=((++_pid*37)%56/10).toFixed(1);
  let g=`<g class="fig ${p.cls}" transform="translate(${p.x},${p.y}) rotate(${p.rot}) scale(${sx},${p.s})">`;
  if(p.shadow&&!p.rot) g+=`<ellipse cx="0" cy="2" rx="27" ry="5.5" fill="#000" opacity=".22"/>`;
  g+=`<g class="resp" style="animation-delay:-${d}s">`;
  if(p.halo) g+=`<circle cx="0" cy="-103" r="39" fill="url(#gHalo)"/>`;
  if(p.staff) g+=`<path d="M31,2 L31,-122 q0,-14 -13,-11" stroke="#8a6238" stroke-width="4.8" fill="none" stroke-linecap="round"/>`;
  if(p.veil) g+=`<path d="M-21,-106 Q-23,-127 0,-128 Q23,-127 21,-106 L27,-44 Q0,-35 -27,-44Z" fill="${shade(p.veil,-.14)}"/>`;
  if(p.cloth) g+=`<path d="M-20,-106 Q-22,-126 0,-127 Q22,-126 20,-106 L22,-70 Q0,-62 -22,-70Z" fill="${shade(p.cloth,-.12)}"/>`;
  if(!p.rot) g+=`<ellipse class="pie pi" cx="-9" cy="1.5" rx="7" ry="3.6" fill="#5a3a2a"/><ellipse class="pie pd" cx="9" cy="1.5" rx="7" ry="3.6" fill="#5a3a2a"/>`;
  g+=`<path d="M-21,0 Q-27,-46 -12,-79 Q0,-88 12,-79 Q27,-46 21,0 Q0,6 -21,0Z" fill="${p.robe}"/>`;
  if(p.belly) g+=`<ellipse cx="11" cy="-42" rx="15" ry="18" fill="${p.robe}"/>`;
  g+=`<path d="M3,-86 Q12,-83 12,-79 Q27,-46 21,0 Q12,4 3,4.4Z" fill="#000" opacity=".1"/><path d="M-14,-70 Q-21,-44 -17,-8" stroke="#fff" stroke-width="3" fill="none" opacity=".14" stroke-linecap="round"/>`;
  if(p.robe2) g+=`<path d="M-21,0 Q-27,-46 -12,-79 Q-5,-85 0,-85 Q-14,-42 -8,3 Q-15,3 -21,0Z" fill="${p.robe2}"/>`;
  g+=`<path d="M-21,0 Q0,6 21,0 L21.6,-6 Q0,0 -21.6,-6Z" fill="${dk}" opacity=".5"/>`;
  if(p.sash) g+=`<path d="M-18,-54 Q0,-47 18,-54 L18.5,-47 Q0,-40 -18.5,-47Z" fill="${p.sash}"/>`;
  const H={pray:[[-4,-60],[4,-60]],up:[[-30,-112],[30,-112]],open:[[-38,-62],[38,-62]],reach:[[-17,-42],[40,-70]],point:[[-17,-42],[40,-104]],belly:[[-2,-46],[16,-40]],hold:[[-8,-54],[12,-54]]}[p.arm];
  if(H){[[-13,-73],[13,-73]].forEach((sh,i)=>{g+=`<path d="M${sh[0]},${sh[1]} L${H[i][0]},${H[i][1]}" stroke="${ac}" stroke-width="10.5" stroke-linecap="round" fill="none"/><circle cx="${H[i][0]}" cy="${H[i][1]}" r="5" fill="${p.skin}"/>`;});}
  g+=`<circle cx="0" cy="-103" r="18" fill="${p.skin}"/><path d="M4,-121 A18,18 0 0 1 4,-85 A26,26 0 0 0 4,-121Z" fill="#000" opacity=".07"/>`;
  g+=`<ellipse cx="-11.6" cy="-95.4" rx="4.2" ry="3.2" fill="#e9805a" opacity=".4"/><ellipse cx="11.6" cy="-95.4" rx="4.2" ry="3.2" fill="#e9805a" opacity=".4"/>`;
  const cap=`M-18.9,-104 Q-18.6,-123.6 0,-123.6 Q18.6,-123.6 18.9,-104 Q10,-116 0,-116 Q-10,-116 -18.9,-104Z`;
  if(p.veil) g+=`<path d="${cap}" fill="${p.veil}"/>`;
  else if(p.cloth) g+=`<path d="${cap}" fill="${p.cloth}"/><path d="M-18.2,-110.5 Q0,-119 18.2,-110.5" stroke="${p.band}" stroke-width="3" fill="none"/>`;
  else g+=`<path d="${cap}" fill="${p.hair}"/>`;
  if(p.beard) g+=`<path d="M-16.8,-99 Q-16.4,-76 0,-72 Q16.4,-76 16.8,-99 Q9,-90 0,-90 Q-9,-90 -16.8,-99Z" fill="${p.beard}"/>`;
  if(p.eyes==='calm') g+=`<path d="M-11,-101.5 q4,3.2 8,0 M3,-101.5 q4,3.2 8,0" stroke="#2a1c15" stroke-width="1.9" fill="none" stroke-linecap="round"/>`;
  else if(p.eyes==='joy') g+=`<path d="M-11,-100 q4,-4.6 8,0 M3,-100 q4,-4.6 8,0" stroke="#2a1c15" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  else g+=`<g class="ojos" style="animation-delay:-${d}s"><ellipse cx="-7" cy="-101" rx="3.3" ry="3.9" fill="#2e1f17"/><ellipse cx="7" cy="-101" rx="3.3" ry="3.9" fill="#2e1f17"/><circle cx="-5.9" cy="-102.5" r="1.25" fill="#fff"/><circle cx="8.1" cy="-102.5" r="1.25" fill="#fff"/><circle cx="-8" cy="-99.4" r=".6" fill="#fff" opacity=".7"/><circle cx="6" cy="-99.4" r=".6" fill="#fff" opacity=".7"/></g><path d="M-11,-103.6 q4,-3.2 8.2,-.8 M2.8,-104.4 q4.2,-2.4 8.2,.8" stroke="#2a1c15" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M-11.4,-107.6 q3.6,-1.8 7.4,-1 M4,-108.6 q3.8,-.8 7.4,1" stroke="#2a1c15" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".38"/>`;
  g+=`<path d="M-1.2,-97.4 q1.2,1.5 2.4,0" stroke="#000" stroke-width="1.1" fill="none" opacity=".28" stroke-linecap="round"/>`;
  if(p.eyes==='joy'&&!p.beard) g+=`<path d="M-4.8,-94 Q0,-86.5 4.8,-94Z" fill="#7a2e2a"/>`;
  else g+=`<path d="M-5,-93.4 q5,4.6 10,0" stroke="${p.beard?shade(p.beard,-.5):'#7a3b2a'}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
  return g+'</g></g>';
}
function angel(x,y,s=1,glow=true){return `<g transform="translate(${x},${y}) scale(${s})"><g class="flota">${glow?'<circle cx="0" cy="-60" r="120" fill="url(#gGlow)"/>':''}
<path class="ala" style="transform-origin:-8px -66px" d="M-8,-78 Q-74,-124 -90,-48 Q-62,-64 -48,-38 Q-30,-58 -10,-50Z" fill="#fff7df" opacity=".94"/><path class="ala ad" style="transform-origin:8px -66px" d="M8,-78 Q74,-124 90,-48 Q62,-64 48,-38 Q30,-58 10,-50Z" fill="#fff7df" opacity=".94"/>
<path d="M-20,8 Q-25,-44 -11,-77 Q0,-85 11,-77 Q25,-44 20,8 Q10,0 0,8 Q-10,0 -20,8Z" fill="url(#gAngel)"/>
<path d="M-12,-72 L-32,-52 M12,-72 L32,-52" stroke="#fff3d6" stroke-width="10" stroke-linecap="round"/><circle cx="-32" cy="-52" r="4.6" fill="#efc9a0"/><circle cx="32" cy="-52" r="4.6" fill="#efc9a0"/>
<circle cx="0" cy="-96" r="13.5" fill="#efc9a0"/><path d="M-14,-97 Q-14,-112 0,-112 Q14,-112 14,-97 Q7,-105 0,-105 Q-7,-105 -14,-97Z" fill="#e7b04f"/>
<path d="M-7.8,-95 q2.6,-3.2 5.2,0 M2.6,-95 q2.6,-3.2 5.2,0" stroke="#5a3a20" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M-3,-89.5 q3,2.4 6,0" stroke="#a0603a" stroke-width="1.4" fill="none" stroke-linecap="round"/>
<ellipse cx="0" cy="-116" rx="15" ry="4.2" fill="none" stroke="#ffe08a" stroke-width="2.6"/></g></g>`;}
function donkey(x,y,s=1,flip=false){return `<g transform="translate(${x},${y}) scale(${flip?-s:s},${s})"><ellipse cx="6" cy="2" rx="54" ry="6" fill="#000" opacity=".22"/>
<rect class="pata b" x="-36" y="-34" width="9" height="36" rx="3.5" fill="#5f5048"/><rect class="pata" x="24" y="-34" width="9" height="36" rx="3.5" fill="#5f5048"/>
<path class="cola" style="transform-origin:-44px -56px" d="M-44,-56 q-13,8 -8,28" stroke="#5f5048" stroke-width="4.5" fill="none" stroke-linecap="round"/>
<path d="M26,-62 L46,-98 L66,-88 L44,-36Z" fill="#8c7a6d"/><ellipse cx="0" cy="-50" rx="46" ry="24" fill="#8c7a6d"/><ellipse cx="0" cy="-36" rx="34" ry="9" fill="#b3a293" opacity=".6"/>
<path d="M-24,-71 Q0,-78 22,-70 L25,-48 Q0,-42 -27,-49Z" fill="#b4553a"/><path d="M-26,-55 Q0,-48 24.5,-54" stroke="#f6c667" stroke-width="2.4" fill="none"/>
<rect class="pata" x="-24" y="-34" width="9" height="36" rx="3.5" fill="#7a695d"/><rect class="pata b" x="12" y="-34" width="9" height="36" rx="3.5" fill="#7a695d"/>
<path d="M30,-66 L48,-100" stroke="#4d403a" stroke-width="5" stroke-linecap="round"/>
<g class="oreja" style="transform-origin:48px -104px"><path d="M45,-104 q-9,-30 2,-36 q9,10 6,36Z" fill="#7a695d"/></g><g class="oreja o2" style="transform-origin:58px -106px"><path d="M55,-106 q-2,-31 10,-34 q7,12 0,35Z" fill="#8c7a6d"/><path d="M58,-106 q0,-22 6,-25 q3,9 0,25Z" fill="#d9a59a"/></g>
<ellipse cx="60" cy="-92" rx="21" ry="13.5" transform="rotate(24 60 -92)" fill="#8c7a6d"/><ellipse cx="73" cy="-84" rx="10.5" ry="8.5" fill="#dccfc0"/>
<g class="ojos"><ellipse cx="58.5" cy="-96" rx="3.4" ry="4" fill="#241a15"/><circle cx="59.7" cy="-97.5" r="1.25" fill="#fff"/></g><path d="M54,-99 q4.5,-3 9,-.4" stroke="#4d403a" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<circle cx="77" cy="-85" r="1.2" fill="#6b5a50"/><path d="M68,-79 q5,3.4 10,-1" stroke="#6b5a50" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`;}
function sheep(x,y,s=1,flip=false,sleep=false){return `<g transform="translate(${x},${y}) scale(${flip?-s:s},${s})">${sleep?'':'<rect x="-12" y="-10" width="4.5" height="12" rx="2" fill="#4a3a33"/><rect x="8" y="-10" width="4.5" height="12" rx="2" fill="#4a3a33"/>'}
<g fill="#f3eadb"><circle cx="0" cy="${sleep?-12:-21}" r="15"/><circle cx="-13" cy="${sleep?-10:-19}" r="11"/><circle cx="13" cy="${sleep?-10:-19}" r="11"/><circle cx="-6" cy="${sleep?-20:-29}" r="10"/><circle cx="7" cy="${sleep?-20:-29}" r="10"/></g>
<ellipse cx="22" cy="${sleep?-11:-25}" rx="8" ry="9" fill="#4a3a33"/><ellipse cx="16" cy="${sleep?-17:-31}" rx="5" ry="3" transform="rotate(-30 16 ${sleep?-17:-31})" fill="#4a3a33"/>${sleep?`<path d="M20,-11 q2.4,2 4.8,0" stroke="#f3eadb" stroke-width="1.2" fill="none"/>`:`<circle cx="24" cy="-27" r="1.5" fill="#f3eadb"/>`}</g>`;}
function town(x,y,s,fill,win='#f7c765'){const b=[[0,40,34],[30,58,40],[66,36,30],[92,66,44],[132,46,36],[164,32,30]];let o=`<g transform="translate(${x},${y}) scale(${s})">`;b.forEach(([bx,h,w],i)=>{o+=`<rect x="${bx}" y="${-h}" width="${w}" height="${h+6}" fill="${fill}"/>`;if(i%2===0||i===3)o+=`<rect x="${bx+w/2-3}" y="${-h+11}" width="6" height="9" rx="3" fill="${win}"/>`;});o+=`<path d="M98,-66 a16,15 0 0 1 32,0Z" fill="${fill}"/>`;return o+'</g>';}
function tent(x,y,s){return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-72,0 L0,-96 L72,0Z" fill="#7b4a3c"/><path d="M-72,0 L0,-96 L-36,0Z" fill="#935c45"/><path d="M36,0 L0,-96 L52,0Z" fill="#935c45" opacity=".55"/><path d="M-17,0 L0,-60 L17,0Z" fill="#f7c765"/><path d="M-17,0 L0,-60 L17,0Z" fill="url(#gWarm)"/><path d="M0,-96 L0,-112" stroke="#5a3a2a" stroke-width="3"/></g>`;}
function fire(x,y,s){return `<g transform="translate(${x},${y}) scale(${s})"><circle cx="0" cy="-20" r="150" fill="url(#gFire)"/><path d="M-26,0 L22,-9 M26,0 L-22,-9" stroke="#5a3a2a" stroke-width="7" stroke-linecap="round"/><path class="llama" d="M-15,-6 Q-20,-30 -3,-50 Q0,-32 12,-40 Q21,-22 15,-6Z" fill="#e9703a"/><path class="llama l2" d="M-8,-6 Q-11,-22 0,-36 Q8,-22 8,-6Z" fill="#ffd36b"/></g>`;}
function manger(x,y,s){return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-30,2 L-12,-22 M-12,2 L-30,-22 M30,2 L12,-22 M12,2 L30,-22" stroke="#7a5230" stroke-width="5" stroke-linecap="round"/><path d="M-38,-36 L38,-36 L29,-16 L-29,-16Z" fill="#8a5d36"/><path d="M-36,-37 q6,-9 12,-1 q5,-10 12,0 q6,-9 12,0 q6,-10 12,0 q6,-8 12,1" stroke="#e7c35f" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;}
function baby(x,y,s){return `<g transform="translate(${x},${y}) scale(${s})"><circle cx="0" cy="-4" r="78" fill="url(#gGlow)"/><ellipse cx="-3" cy="0" rx="21" ry="9.5" fill="#fbf4e4"/><path d="M-18,-4 L10,6 M-10,-8 L16,2" stroke="#e6d9bf" stroke-width="2"/><circle cx="17" cy="-4" r="8.2" fill="#d6a67e"/><path d="M12.6,-5 q2,1.8 4,0 M18.4,-5 q2,1.8 4,0" stroke="#2a1c15" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M15,-0.5 q2.2,1.8 4.4,0" stroke="#7a3b2a" stroke-width="1.1" fill="none" stroke-linecap="round"/></g>`;}
function bubble(x,y,tx,cls=''){const t=esc(tx),w=tx.length*8.2+24;return `<g class="${cls}" transform="translate(${x},${y})"><path d="M${-w/2},-34 h${w} a10,10 0 0 1 10,10 v12 a10,10 0 0 1 -10,10 h${-w/2+8} l-8,11 l-6,-11 h${-w/2+6} a10,10 0 0 1 -10,-10 v-12 a10,10 0 0 1 10,-10Z" fill="#fbf4e4"/><text x="0" y="-13" text-anchor="middle" font-family="Figtree,system-ui,sans-serif" font-weight="600" font-size="15" fill="#2a2140">${t}</text></g>`;}

const P = { /* reparto: colores fijos por personaje para reconocerlos de una estación a otra */
  maria:{robe:'#d98b7b',veil:'#2f5fa6',robe2:'#2f5fa6',skin:SK.a},
  jose:{robe:'#7d5b3c',sash:'#4a3526',cloth:'#cdb68c',beard:'#3a2a20',skin:SK.b},
  isabel:{robe:'#4f8a86',veil:'#8a557f',skin:SK.c,hair:'#ddd'},
  zacarias:{robe:'#efe6d2',sash:'#3d5fa8',cloth:'#f6f0e2',band:'#3d5fa8',beard:'#cfc8be',skin:SK.d},
  past1:{robe:'#7a6a4f',cloth:'#b9a888',beard:'#bdb5aa',skin:SK.d,staff:true},
  past2:{robe:'#8a5a3c',skin:SK.b,hair:'#2a1c15'},
  past3:{robe:'#5f7f58',skin:SK.c,hair:'#3a2418'}
};
const per=(who,o)=>person(Object.assign({},P[who],o));
function familia(x,y,s=1){ /* José guía al borrico con María */
  return `<g transform="translate(${x},${y}) scale(${s})"><g class="anda">${donkey(-112,0,1.2)}${per('maria',{x:-116,y:-38,s:1.12,belly:true,halo:true,arm:'belly',shadow:false})}<path d="M-28,-98 L-14,-92" stroke="#5a3a2a" stroke-width="2.5"/></g><g class="anda a2">${per('jose',{x:0,y:0,s:1.5,staff:true})}</g></g>`;
}

const ESCENAS = {
hero:()=> sky('night')+stars(7,90,320)+'<!--f-->'+bigStar(560,112,1)
  +land('M0,330 Q180,270 400,315 T800,290 L800,500 L0,500Z','#232766')+town(470,300,.95,'#191c4e')
  +land('M0,390 Q220,340 450,378 T800,360 L800,500 L0,500Z','#2e2b6c')
  +`<path d="M-20,480 Q220,430 420,440 T720,330" stroke="#8e7fb8" stroke-width="20" fill="none" opacity=".35" stroke-linecap="round"/>`
  +land('M0,455 Q250,425 520,450 T800,440 L800,500 L0,500Z','#3c3274')+familia(330,452,1.05),

abraham:()=> sky('night')+stars(11,40,300)+'<!--f-->'+ap(3,stars(12,70,330))+ap(3,stars(13,80,340),'d1')+ap(3,stars(14,90,350),'d2')
  +ap(4,bigStar(640,130,.6))
  +land('M0,370 Q200,300 420,350 T800,330 L800,500 L0,500Z','#262659')
  +land('M0,410 Q160,360 360,395 T800,380 L800,500 L0,500Z','#33295f')
  +tent(150,436,1.3)+per('isabel',{x:262,y:440,s:1.3,robe:'#8a6a9a',veil:'#c9b28a',hair:'#ddd'})
  +land('M0,452 Q250,424 520,446 T800,440 L800,500 L0,500Z','#45315f')
  +swap(3,person({x:520,y:466,s:1.75,robe:'#b9683c',cloth:'#eadfc8',beard:'#f0ebe2',staff:true,skin:SK.b}),
          person({x:520,y:466,s:1.75,robe:'#b9683c',cloth:'#eadfc8',beard:'#f0ebe2',staff:true,skin:SK.b,eyes:'joy',arm:'point',rot:-5})),

david:()=> sky('dusk')+stars(21,28,170)+'<!--f-->'
  +land('M0,330 Q200,270 430,318 T800,296 L800,500 L0,500Z','#3b4273')+ap(4,town(520,300,.9,'#2a2d5c')+bigStar(610,150,.5))
  +land('M0,385 Q220,340 470,372 T800,356 L800,500 L0,500Z','#476458')
  +sheep(120,410,1.15)+sheep(640,400,1.05,true)+sheep(720,420,1.2)
  +land('M0,440 Q240,410 500,436 T800,426 L800,500 L0,500Z','#587a54')
  +sheep(190,470,1.35,true)+sheep(600,478,1.3)
  +ap(3,`<circle cx="290" cy="320" r="90" fill="url(#gGlow)"/><path d="M270,286 l5,-16 l8,11 l7,-15 l7,15 l8,-11 l5,16Z" fill="#f7c765"/>`)
  +person({x:290,y:466,s:1.4,robe:'#c9743f',sash:'#7a4b2a',skin:SK.a,hair:'#3a2418',eyes:'joy'})
  +`<g transform="translate(336,418)"><path d="M-9,-22 Q-13,10 0,12 Q13,10 9,-22" stroke="#e2b455" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-9,-20 L9,-20 M-5,-20 L-5,8 M0,-20 L0,11 M5,-20 L5,8" stroke="#f3dca0" stroke-width="1.4"/></g>`
  +ap(2,person({x:420,y:470,s:1.75,robe:'#6b5a94',cloth:'#eee6d6',beard:'#cfc8be',skin:SK.d,arm:'reach',flip:true})+`<path d="M356,340 q-12,-4 -16,8 q10,2 16,-8Z" fill="#e2b455"/>`),

isaias:()=> sky('deep')+stars(31,24,220)+'<!--f-->'
  +ap(3,`<ellipse cx="260" cy="372" rx="430" ry="210" fill="url(#gDawn)"/>`)
  +`<path d="M0,372 L0,300 L40,300 L40,322 L90,322 L90,280 L150,280 L150,340 L250,340 L250,372Z M560,372 L560,310 L620,310 L620,270 L660,270 L660,330 L800,330 L800,372Z" fill="#12163a"/>`
  +land('M0,372 Q220,350 430,366 T800,356 L800,500 L0,500Z','#191c40')
  +ap(4,bigStar(260,150,.75))
  +land('M0,440 Q240,418 500,438 T800,430 L800,500 L0,500Z','#23214a')
  +`<g class="anda">${person({x:110,y:462,s:1.3,robe:'#3a3f6a',veil:'#2d3158',skin:SK.d})}${person({x:285,y:466,s:1.4,robe:'#34506a',cloth:'#4a5a78',beard:'#8a8580',skin:SK.b})}</g><g class="anda a2">${person({x:195,y:468,s:1.05,robe:'#5a4660',skin:SK.c,hair:'#241a15'})}${person({x:375,y:464,s:1.3,robe:'#4a3b5e',veil:'#3a2f52',skin:SK.a})}</g>`
  +ap(2,`<path d="M560,470 Q570,420 630,414 Q700,418 720,470Z" fill="#2d2a55"/>`+person({x:640,y:422,s:1.75,robe:'#8a3f3a',cloth:'#d9cdb4',beard:'#e8e2d8',skin:SK.b,arm:'point',flip:true,eyes:'open'})+`<rect x="656" y="330" width="26" height="34" rx="4" fill="#f1e6c8"/><path d="M661,340 h16 M661,347 h16 M661,354 h10" stroke="#9a8a60" stroke-width="1.6"/>`)
  +hid(3,`<rect width="800" height="500" fill="#03050f" opacity=".38"/>`),

clamor:()=> sky('night')+stars(41,60,300)+'<!--f-->'
  +ap(3,`<path d="M452,0 L470,70 L446,120 L474,190 L456,250 L462,190 L436,124 L458,72 L440,0Z" fill="#fff3c4"/><ellipse cx="456" cy="120" rx="90" ry="170" fill="url(#gGlow)"/>`)
  +land('M0,350 Q200,320 430,344 T800,318 L800,500 L0,500Z','#1e2250')
  +ap(4,town(590,318,.8,'#151840')+`<circle cx="662" cy="262" r="90" fill="url(#gGlow)"/>`+bigStar(662,196,.42))
  +`<path d="M0,500 L0,236 h22 v-16 h22 v16 h22 v-16 h22 v16 h22 v-16 h22 v16 h22 v-16 h22 v16 h14 V150 h18 v-18 h20 v18 h22 v-18 h20 v18 h18 V500Z" fill="#161a44"/><rect x="232" y="240" width="20" height="34" rx="10" fill="#0b0e2a"/>`
  +ap(2,`<circle cx="268" cy="96" r="60" fill="url(#gGlow)"/>`)
  +person({x:248,y:150,s:.82,shadow:false,robe:'#5a4a78',cloth:'#8a86a8',beard:'#3a2a20',skin:SK.b,eyes:'open',staff:true})+`<circle cx="268" cy="98" r="5" fill="#f7c765"/>`
  +land('M0,440 Q240,414 500,436 T800,426 L800,500 L0,500Z','#2a2452')
  +swap(3,person({x:405,y:466,s:1.6,robe:'#6a5a44',cloth:'#cbbf9f',beard:'#ece6dc',skin:SK.d,arm:'pray',staff:true})+person({x:500,y:468,s:1.55,robe:'#7a4a6a',veil:'#a7a2b8',skin:SK.c,arm:'pray'})+person({x:592,y:468,s:1.65,robe:'#3f6f8a',veil:'#c0714a',skin:SK.a,arm:'pray'})+person({x:668,y:470,s:1.08,robe:'#c9a23f',skin:SK.b,hair:'#241a15',eyes:'open'}),
          person({x:405,y:466,s:1.6,robe:'#6a5a44',cloth:'#cbbf9f',beard:'#ece6dc',skin:SK.d,arm:'up',staff:true})+person({x:500,y:468,s:1.55,robe:'#7a4a6a',veil:'#a7a2b8',skin:SK.c,arm:'up'})+person({x:592,y:468,s:1.65,robe:'#3f6f8a',veil:'#c0714a',skin:SK.a,arm:'up'})+person({x:668,y:470,s:1.08,robe:'#c9a23f',skin:SK.b,hair:'#241a15',eyes:'open',arm:'up'})),

zacarias:()=> `<rect width="800" height="500" fill="url(#gTemple)"/>`
  +`<path d="M250,0 H550 L562,336 Q400,356 238,336Z" fill="#4b2a66"/><path d="M300,0 L296,340 M350,0 L348,346 M400,0 V348 M450,0 L452,346 M500,0 L504,340" stroke="#3a1f52" stroke-width="5"/><path d="M240,318 Q400,338 560,318 L561,334 Q400,354 239,334Z" fill="#e2b455"/>`
  +`<g fill="#c9a15d"><rect x="52" y="60" width="62" height="372"/><rect x="686" y="60" width="62" height="372"/></g><g fill="#e2c07a"><rect x="40" y="40" width="86" height="24" rx="5"/><rect x="674" y="40" width="86" height="24" rx="5"/><rect x="42" y="420" width="82" height="16" rx="4"/><rect x="676" y="420" width="82" height="16" rx="4"/></g><path d="M72,64 V420 M94,64 V420 M706,64 V420 M728,64 V420" stroke="#a9833f" stroke-width="3"/>`
  +`<path d="M0,430 H800 V500 H0Z" fill="#3a2430"/><path d="M0,452 H800 M0,476 H800 M120,430 L60,500 M300,430 L270,500 M500,430 L530,500 M680,430 L740,500" stroke="#2c1a26" stroke-width="2"/>`
  +`<g transform="translate(176,438)" stroke="#e2b455" stroke-width="5" fill="none" stroke-linecap="round"><path d="M0,0 V-92 M-12,0 H12 M-36,-92 Q-36,-50 0,-50 Q36,-50 36,-92 M-24,-92 Q-24,-64 0,-64 Q24,-64 24,-92 M-12,-92 Q-12,-76 0,-76 Q12,-76 12,-92"/></g>`
  +[-36,-24,-12,0,12,24,36].map((d,i)=>`<path class="llama" style="animation-delay:-${i*.17}s" d="M${176+d-3.5},346 q3.5,-13 7,0 q-3.5,5 -7,0Z" fill="#ffd36b"/>`).join('')
  +`<path d="M360,440 V384 H440 V440Z" fill="#b9935a"/><path d="M352,384 H448 V372 H352Z" fill="#e2c07a"/><path d="M380,372 q20,-16 40,0Z" fill="#8a5d36"/>`
  +`<g fill="none" stroke="#e9e2f2" stroke-linecap="round" opacity=".7"><path class="humo" d="M400,360 q-16,-22 0,-44 q16,-22 0,-48" stroke-width="5"/><path class="humo h2" d="M392,362 q14,-20 -2,-40 q-14,-20 4,-44" stroke-width="3.5"/></g>`
  +apH(2,4,angel(590,372,1.3))
  +swap(3,per('zacarias',{x:280,y:462,s:1.75,arm:'open',eyes:'open'}),per('zacarias',{x:280,y:462,s:1.75,arm:'pray'})+`<g fill="#fbf4e4"><circle class="tw" cx="262" cy="236" r="4"/><circle class="tw" cx="280" cy="230" r="4" style="animation-delay:-.6s"/><circle class="tw" cx="298" cy="236" r="4" style="animation-delay:-1.2s"/></g>`)
  +ap(4,`<circle cx="610" cy="320" r="150" fill="#6b4a3a"/><circle cx="610" cy="320" r="150" fill="url(#gWarm)"/>`+per('isabel',{x:610,y:436,s:1.6,belly:true,arm:'belly',eyes:'joy',halo:true})),

anunciacion:()=> `<rect width="800" height="500" fill="url(#gWall)"/><path d="M0,430 H800 V500 H0Z" fill="#4a3328"/>`
  +`<path d="M84,306 V176 a62,62 0 0 1 124,0 V306Z" fill="#3d2a20"/><path d="M92,300 V178 a54,54 0 0 1 108,0 V300Z" fill="url(#sky-night)"/><g fill="#fff6dc"><circle class="tw" cx="120" cy="170" r="1.6"/><circle class="tw" cx="160" cy="150" r="2" style="animation-delay:-1s"/><circle class="tw" cx="180" cy="200" r="1.4" style="animation-delay:-2s"/><circle class="tw" cx="134" cy="232" r="1.5" style="animation-delay:-3s"/></g>`
  +`<path d="M664,196 H770 V204 H664Z" fill="#3d2a20"/><path d="M684,196 q-8,-24 6,-34 h12 q14,10 6,34Z" fill="#b9683c"/><path d="M730,196 q-6,-16 4,-22 h10 q10,6 4,22Z" fill="#8a6a9a"/>`
  +`<ellipse cx="330" cy="462" rx="130" ry="20" fill="#8a3f3a" opacity=".7"/><ellipse cx="330" cy="462" rx="104" ry="14" fill="none" stroke="#e2b455" stroke-width="2" opacity=".6"/>`
  +`<path d="M706,440 V396 H750 V440 M700,396 H756" stroke="#3d2a20" stroke-width="6" fill="none"/><path d="M716,394 q12,-10 24,0Z" fill="#b9935a"/><path class="llama" d="M724,384 q4,-14 8,0 q-4,6 -8,0Z" fill="#ffd36b"/>`
  +ap(2,`<circle cx="575" cy="290" r="290" fill="url(#gGlow)"/>`)
  +ap(3,`<path d="M470,0 H640 L400,400 H290Z" fill="url(#gRay)"/>`)
  +swap(4,per('maria',{x:330,y:462,s:1.8,eyes:'open'}),per('maria',{x:330,y:462,s:1.8,arm:'pray',halo:true,rot:5}))
  +ap(2,angel(580,392,1.4,false))+ap(4,sparks(330,250,10,61,300,220)),

visitacion:()=> sky('dawn')+'<!--f-->'+`<circle cx="130" cy="330" r="130" fill="url(#gGlow)"/>`
  +land('M0,330 Q160,250 360,300 T800,250 L800,500 L0,500Z','#8f87b6')
  +land('M0,380 Q200,320 460,362 T800,330 L800,500 L0,500Z','#7b9a76')
  +`<path d="M-20,470 Q200,430 400,440 T660,424" stroke="#ecd9ae" stroke-width="26" fill="none" opacity=".7" stroke-linecap="round"/>`
  +`<path d="M560,438 V236 H780 V438Z" fill="#efe2c8"/><path d="M700,438 V236 H780 V438Z" fill="#d9c7a3"/><path d="M548,236 H792 V222 H548Z" fill="#c9b28a"/><path d="M604,438 V330 a36,36 0 0 1 72,0 V438Z" fill="#4a3328"/><rect x="722" y="286" width="30" height="40" rx="15" fill="#4a3328"/>`
  +`<path d="M560,300 q-22,-40 6,-70 q10,26 -6,70Z M566,260 q-26,-18 -18,-52 q22,14 18,52Z" fill="#5f7f58"/>`
  +land('M0,444 Q240,424 500,440 T800,434 L800,500 L0,500Z','#93a965')
  +`<g transform="translate(60,444)"><path d="M0,0 q-6,-40 4,-76" stroke="#6b4a3a" stroke-width="9" fill="none" stroke-linecap="round"/><g fill="#6f8f5a"><ellipse cx="-22" cy="-88" rx="34" ry="20"/><ellipse cx="26" cy="-98" rx="36" ry="22"/><ellipse cx="2" cy="-116" rx="30" ry="18"/></g></g>`
  +ap(4,per('zacarias',{x:734,y:462,s:1.6,robe:'#b9a888',eyes:'joy',cloth:'#eee6d6'}))
  +swap(3,per('isabel',{x:640,y:464,s:1.7,belly:true,flip:true}),per('isabel',{x:640,y:464,s:1.7,belly:true,flip:true,arm:'reach',eyes:'joy'}))
  +mv('1:0,0;2:170,0;3:350,0',swap(3,`<g class="anda">${per('maria',{x:145,y:466,s:1.7,eyes:'joy'})}</g>`,per('maria',{x:145,y:466,s:1.7,eyes:'joy',arm:'reach',halo:true})))
  +ap(3,sparks(570,330,9,71,150,150)),

magnificat:()=> sky('dusk')+stars(81,70,250)+'<!--f-->'+`<path d="M660,70 a32,32 0 1 0 30,44 a26,26 0 1 1 -30,-44Z" fill="#fdf0c4"/>`
  +land('M0,350 Q200,300 430,336 T800,310 L800,500 L0,500Z','#3a3566')+town(40,340,.8,'#2c2a58')
  +`<path d="M0,500 V420 H800 V500Z" fill="#6b5a86"/><path d="M0,420 H800 V404 H0Z" fill="#8573a0"/><path d="M0,404 h40 v-14 h40 v14 h40 v-14 h40 v14" stroke="none" fill="#8573a0"/>`
  +ap(3,`<g transform="translate(140,418) rotate(-28)"><path d="M-26,0 V-70 H26 V0 H16 V-30 H-16 V0Z" fill="#c9a23f"/><path d="M-26,-70 V-104 H26 V-70Z" fill="#e2b455"/></g><path class="cae" d="M196,300 l5,-14 l7,10 l6,-13 l6,13 l7,-10 l5,14Z" fill="#f7c765"/>`)
  +ap(3,`<g transform="translate(690,470)"><circle cx="0" cy="-30" r="70" fill="url(#gGlow)"/><path d="M-30,0 Q-34,-26 -26,-30 H26 Q34,-26 30,0Z" fill="#8a5d36"/><g fill="#e7b96a"><ellipse cx="-12" cy="-34" rx="13" ry="8"/><ellipse cx="12" cy="-34" rx="13" ry="8"/><ellipse cx="0" cy="-43" rx="13" ry="8"/></g></g>`)
  +ap(2,sparks(400,200,16,82,360,260))
  +swap(2,per('maria',{x:400,y:476,s:1.95,arm:'pray',eyes:'joy'}),per('maria',{x:400,y:476,s:1.95,arm:'up',eyes:'joy',halo:true,rot:-2}))
  +per('isabel',{x:560,y:476,s:1.75,belly:true,arm:'pray',eyes:'joy'})
  +ap(4,per('zacarias',{x:265,y:476,s:1.7,robe:'#b9a888',cloth:'#eee6d6',eyes:'joy',arm:'pray'})),

juan:()=> `<rect width="800" height="500" fill="url(#gWall2)"/><path d="M0,432 H800 V500 H0Z" fill="#5a3d2e"/>`
  +`<path d="M330,236 V130 a70,70 0 0 1 140,0 V236Z" fill="#3d2a20"/><path d="M340,228 V132 a60,60 0 0 1 120,0 V228Z" fill="url(#sky-dawn)"/><svg x="340" y="72" width="120" height="156" viewBox="340 72 120 156">${mv('1:0,70;4:0,0',`<circle cx="400" cy="190" r="26" fill="#ffe08a"/><circle cx="400" cy="190" r="70" fill="url(#gGlow)"/>`)}</svg>`
  +ap(4,`<path d="M340,228 L180,500 H620 L460,228Z" fill="url(#gRay)" opacity=".8"/>`)
  +`<path d="M20,70 Q200,130 400,84 T780,70" stroke="#3d2a20" stroke-width="2" fill="none"/>`+[[80,92,'#e9805a'],[160,108,'#f7c765'],[240,108,'#9fc3a6'],[320,96,'#e9805a'],[480,82,'#f7c765'],[560,86,'#9fc3a6'],[640,84,'#e9805a'],[720,76,'#f7c765']].map(([x,y,c])=>`<path d="M${x-8},${y} h16 l-8,18Z" fill="${c}"/>`).join('')
  +person({x:120,y:468,s:1.6,robe:'#5f7f58',veil:'#e2c07a',skin:SK.b,eyes:'joy',arm:'open'})+person({x:225,y:470,s:1.7,robe:'#b9683c',cloth:'#eadfc8',beard:'#3a2a20',skin:SK.d,eyes:'joy',arm:'up'})
  +per('isabel',{x:400,y:472,s:1.8,arm:'hold',eyes:'joy',halo:true})+`<g transform="translate(404,376) rotate(-12)"><ellipse cx="0" cy="0" rx="24" ry="11" fill="#fbf4e4"/><circle cx="20" cy="-5" r="9" fill="#d6a67e"/><path d="M15.4,-6 q2,1.8 4,0 M21,-6 q2,1.8 4,0" stroke="#2a1c15" stroke-width="1.2" fill="none"/></g>`
  +hid(4,per('zacarias',{x:590,y:470,s:1.75,robe:'#b9a888',cloth:'#eee6d6',arm:'hold'}))
  +apH(3,4,`<g transform="translate(594,372)"><rect x="-34" y="-24" width="68" height="46" rx="5" fill="#8a5d36"/><rect x="-29" y="-19" width="58" height="36" rx="3" fill="#f1e6c8"/><text x="0" y="6" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-style="italic" font-weight="600" font-size="${t('e_juan').length>5?13.5:20}" fill="#3d2a20">${t('e_juan')}</text></g>`)
  +ap(4,per('zacarias',{x:590,y:470,s:1.75,robe:'#b9a888',cloth:'#eee6d6',arm:'up',eyes:'joy'})+sparks(590,230,7,91,160,90)),

jose:()=> `<rect width="800" height="500" fill="url(#gNoche2)"/><path d="M0,438 H800 V500 H0Z" fill="#241a22"/>`
  +`<path d="M84,270 V150 a56,56 0 0 1 112,0 V270Z" fill="#191320"/><path d="M92,264 V152 a48,48 0 0 1 96,0 V264Z" fill="url(#sky-night)"/><path d="M150,150 a20,20 0 1 0 18,28 a16,16 0 1 1 -18,-28Z" fill="#fdf0c4"/><circle class="tw" cx="116" cy="210" r="1.6" fill="#fff6dc"/><circle class="tw" cx="126" cy="150" r="1.4" fill="#fff6dc" style="animation-delay:-2s"/>`
  +`<path d="M560,440 V356 M760,440 V356" stroke="#5a3d2e" stroke-width="12"/><path d="M540,356 H780 V340 H540Z" fill="#7a5230"/><path d="M580,340 l70,-12 v12Z" fill="#b9935a"/><path d="M690,338 h40 M730,338 v-22 h-14 v10" stroke="#8a8fa0" stroke-width="5" fill="none"/><path d="M600,444 q8,-12 16,0 M640,446 q10,-14 20,0" stroke="#b9935a" stroke-width="3" fill="none"/><path d="M500,440 L520,250 L536,250 L522,440Z M470,440 L484,290 L498,290 L490,440Z" fill="#6b4a3a"/>`
  +ap(4,`<path d="M800,120 L560,500 H800Z" fill="url(#gRay)"/>`)
  +hid(2,per('jose',{x:330,y:466,s:1.8,arm:'pray'}))
  +apH(2,4,`<rect x="170" y="446" width="300" height="14" rx="7" fill="#5a4a3a"/>`+per('jose',{x:216,y:424,s:1.65,rot:90})+`<path d="M214,392 H340 Q346,424 340,456 H214Z" fill="#5a4a78"/><path d="M214,392 H340" stroke="#7a6a9a" stroke-width="4"/>`)
  +apH(3,4,`<g opacity=".95">${angel(560,250,1.05)}</g><circle cx="430" cy="330" r="7" fill="#fff3c4" opacity=".7"/><circle cx="462" cy="296" r="11" fill="#fff3c4" opacity=".7"/>`)
  +ap(4,per('jose',{x:350,y:468,s:1.8,arm:'reach',eyes:'joy'})+per('maria',{x:505,y:468,s:1.7,belly:true,halo:true,arm:'belly',flip:true})),

camino:()=> sky('dusk')+stars(111,40,190)+'<!--f-->'
  +land('M0,330 Q220,300 430,316 T800,236 L800,500 L0,500Z','#3d3a70')+town(600,262,.75,'#2c2a58')
  +`<g opacity=".55">${bigStar(690,112,.4)}</g>`+ap(4,bigStar(690,112,.78))
  +land('M0,386 Q220,350 470,372 T800,330 L800,500 L0,500Z','#514a7a')
  +`<path d="M-20,476 Q200,440 400,446 T660,392 T770,286" stroke="#e0c193" stroke-width="22" fill="none" opacity=".45" stroke-linecap="round"/>`
  +land('M0,470 Q250,450 520,468 T800,452 L800,500 L0,500Z','#5e4f72')
  +hid(3,`<g transform="translate(64,468)"><path d="M0,0 V-96" stroke="#5a3a2a" stroke-width="6"/><rect x="-34" y="-104" width="68" height="46" rx="4" fill="#f1e6c8"/><text x="0" y="-84" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-weight="700" font-size="${(n=>n>6?Math.max(7,Math.min(9.5,58/(n*.68))).toFixed(1):14)(t('e_censo').length)}" fill="#8a3f3a">${t('e_censo')}</text><path d="M-22,-76 h44 M-22,-68 h30" stroke="#9a8a60" stroke-width="1.6"/></g>`)
  +mv('1:0,0;2:140,-6;3:285,-22;4:420,-64',familia(250,462,1.05)),

posada:()=> sky('night')+stars(121,40,170)+'<!--f-->'
  +ap(4,`<path d="M640,470 Q650,250 800,236 V470Z" fill="#221d45"/><path d="M690,470 Q694,330 800,318 V470Z" fill="#5a3d33"/><path d="M690,470 Q694,330 800,318 V470Z" fill="url(#gWarm)"/>`+bigStar(742,170,.5))
  +`<path d="M30,440 V236 H250 V440Z" fill="#3a3462"/><path d="M270,440 V190 H500 V440Z" fill="#453a66"/><path d="M520,440 V250 H690 V440Z" fill="#3a3462"/><path d="M20,236 H260 V224 H20Z M260,190 H510 V178 H260Z M510,250 H700 V238 H510Z" fill="#2a2550"/>`
  +`<g fill="#1a1638"><path d="M110,440 V340 a30,30 0 0 1 60,0 V440Z"/><path d="M352,440 V330 a33,33 0 0 1 66,0 V440Z"/><path d="M576,440 V352 a28,28 0 0 1 56,0 V440Z"/></g>`
  +`<g fill="#f7c765"><rect x="60" y="270" width="30" height="38" rx="15"/><rect x="194" y="270" width="30" height="38" rx="15"/><rect x="300" y="226" width="32" height="42" rx="16"/><rect x="438" y="226" width="32" height="42" rx="16"/><rect x="540" y="284" width="26" height="34" rx="13"/><rect x="644" y="284" width="26" height="34" rx="13"/></g>`
  
  +`<path d="M0,440 H800 V500 H0Z" fill="#2a2550"/><path d="M0,460 H800" stroke="#231f47" stroke-width="2"/>`
  +apH(2,3,person({x:385,y:440,s:1.3,robe:'#8a3f3a',cloth:'#d9cdb4',beard:'#3a2a20',skin:SK.d,arm:'open',eyes:'open'}))
  +apH(2,4,bubble(140,318,t('e_nohay')))+`<g class="ap d1" data-a="2" data-h="4">${bubble(400,276,t('e_nohay'))}</g><g class="ap d2" data-a="2" data-h="4">${bubble(604,330,t('e_lleno'))}</g>`
  +mv('1:0,0;4:300,0',`<g transform="translate(86,474)">${donkey(0,0,1.15)}${per('maria',{x:-4,y:-36,s:1.1,belly:true,halo:true,arm:'belly',shadow:false})}</g>`+swap(4,per('jose',{x:292,y:474,s:1.6,arm:'reach',eyes:'open'}),per('jose',{x:232,y:474,s:1.6,staff:true})))
  +hid(4,`<rect width="800" height="500" fill="#03050f" opacity="0"/>`),

pastores:()=> sky('night')+stars(131,60,300)+'<!--f-->'+ap(3,stars(132,110,320))
  +land('M0,340 Q200,290 430,330 T800,300 L800,500 L0,500Z','#20245a')+town(540,312,.8,'#151840')
  +ap(2,`<path d="M556,262 Q610,282 690,256" stroke="#3a3a70" stroke-width="1.5" fill="none"/><g><circle cx="572" cy="268" r="3" fill="#e9805a"/><circle cx="600" cy="273" r="3" fill="#f7c765"/><circle cx="630" cy="272" r="3" fill="#9fc3a6"/><circle cx="660" cy="266" r="3" fill="#e9805a"/></g>`)
  +ap(4,mv('1:0,70;4:0,0',bigStar(616,150,.8)))
  +land('M0,400 Q220,360 470,388 T800,372 L800,500 L0,500Z','#2a2f5c')
  +sheep(96,420,1.15,true,true)+sheep(690,418,1.2)+sheep(748,440,1.05,false,true)
  +land('M0,452 Q240,430 500,448 T800,440 L800,500 L0,500Z','#343a66')
  +fire(400,470,1.25)
  +swap(4,per('past1',{x:268,y:476,s:1.65}),per('past1',{x:268,y:476,s:1.65,arm:'point',eyes:'open',rot:-3}))
  +per('past2',{x:520,y:478,s:1.55,arm:'pray',flip:true})+per('past3',{x:604,y:480,s:1.1,eyes:'open'})
  +sheep(150,486,1.35)+sheep(690,490,1.3,true),

nacimiento:()=> sky('night')+stars(141,80,300)+'<!--f-->'
  +land('M0,360 Q200,320 430,344 T800,326 L800,500 L0,500Z','#22265a')
  +`<g opacity=".6">${bigStar(400,92,.7)}</g>`+ap(2,`<path d="M388,100 L412,100 L470,300 L330,300Z" fill="url(#gRay)"/>`+bigStar(400,92,1.12))
  +`<path d="M176,476 Q170,236 400,206 Q630,236 624,476Z" fill="#3a2b3f"/><path d="M236,476 Q232,286 400,260 Q568,286 564,476Z" fill="#4f372f"/>`
  +ap(2,`<path d="M236,476 Q232,286 400,260 Q568,286 564,476Z" fill="url(#gWarm)"/>`)
  +`<path d="M228,300 L400,246 L572,300" stroke="#6b4a3a" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M0,470 H800 V500 H0Z" fill="#2d2a55"/>`
  +ap(3,angel(120,196,1.05))
  +ap(4,angel(676,170,.7)+angel(590,96,.5,false)+angel(246,92,.5,false)+`<path id="arcoGloria" d="M190,150 Q400,10 610,150" fill="none"/><text font-family="Fraunces,Georgia,serif" font-style="italic" font-weight="600" font-size="${t('e_gloria').length>26?19:23}" fill="#ffe08a" stroke="#1b1433" stroke-opacity=".5" stroke-width="3" paint-order="stroke" stroke-linejoin="round" letter-spacing="${t('e_gloria').length>26?.6:1.5}"><textPath href="#arcoGloria" startOffset="50%" text-anchor="middle">${t('e_gloria')}</textPath></text>`+sparks(400,150,14,142,560,200))
  +donkey(296,474,.95)+manger(398,476,1.1)
  +ap(2,baby(396,430,1.05))
  +swap(2,per('maria',{x:462,y:476,s:1.5,belly:true,arm:'belly'}),per('maria',{x:462,y:476,s:1.45,arm:'pray',eyes:'joy',halo:true,flip:true,rot:-6}))
  +per('jose',{x:526,y:476,s:1.6,staff:true,eyes:'joy'})
  +ap(3,mv('1:0,0;5:66,0',per('past1',{x:84,y:478,s:1.5,eyes:'joy'})+per('past3',{x:160,y:480,s:1.05,eyes:'joy',arm:'up'})+sheep(34,488,1.1)))+ap(3,mv('1:0,0;5:-40,0',per('past2',{x:690,y:478,s:1.45,flip:true,eyes:'joy',arm:'pray'})+sheep(748,488,1.1,true)))
  +ap(5,sparks(400,400,10,143,300,120)),

final:()=> sky('night')+stars(151,110,320)+'<!--f-->'
  +land('M0,360 Q200,320 430,344 T800,326 L800,500 L0,500Z','#22265a')
  +`<path d="M388,100 L412,100 L470,300 L330,300Z" fill="url(#gRay)"/>`+bigStar(400,96,1.05)
  +`<path d="M176,476 Q170,236 400,206 Q630,236 624,476Z" fill="#3a2b3f"/><path d="M236,476 Q232,286 400,260 Q568,286 564,476Z" fill="#4f372f"/><path d="M236,476 Q232,286 400,260 Q568,286 564,476Z" fill="url(#gWarm)"/>`
  +`<path d="M228,300 L400,246 L572,300" stroke="#6b4a3a" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M0,470 H800 V500 H0Z" fill="#2d2a55"/>`
  +donkey(296,474,.95)+manger(398,476,1.1)+baby(396,430,1.05)
  +per('maria',{x:462,y:476,s:1.45,arm:'pray',eyes:'joy',halo:true,flip:true,rot:-6})+per('jose',{x:526,y:476,s:1.6,staff:true,eyes:'joy'})
  +per('past1',{x:120,y:478,s:1.5,eyes:'joy'})+per('past3',{x:196,y:480,s:1.05,eyes:'joy',arm:'up'})+sheep(52,488,1.1)+per('past2',{x:672,y:478,s:1.45,flip:true,eyes:'joy',arm:'pray'})+sheep(740,488,1.1,true)
};
const HUECOS = [[250,56],[550,56],[140,108],[660,108],[280,154],[520,154],[130,204],[670,204],[292,202],[508,202],[100,254],[700,254],[90,296],[710,296]];
function nombresCielo(nombres){return nombres.slice(0,14).map((n,i)=>{const [x,y]=HUECOS[i];const t=n.length>11?n.slice(0,10)+'…':n;return `<g class="nombre-estrella" style="animation-delay:${(i*.35).toFixed(2)}s"><path class="tw" transform="translate(${x},${y-24})" d="M0,-8 L2,-2 L8,0 L2,2 L0,8 L-2,2 L-8,0 L-2,-2Z" fill="#ffe08a" style="animation-delay:-${i*.4}s"/><text x="${x}" y="${y+6}" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-weight="600" font-size="25" fill="#fbf4e4" paint-order="stroke" stroke="#0a0e24" stroke-width="4">${esc(t)}</text></g>`;}).join('');}

const CAM={
  hero:'1:1.1,420,330', abraham:'1:1.3,340,400;2:1.4,260,400;3:1,400,250;4:1.25,600,240', david:'1:1.35,260,410;2:1.35,360,400;3:1.6,300,370;4:1,400,250',
  isaias:'1:1.3,240,420;2:1.35,610,370;3:1,400,250;4:1.15,340,230', clamor:'1:1.3,540,410;2:1.55,260,170;3:1.1,480,250;4:1.3,630,300',
  zacarias:'1:1.2,330,350;2:1.3,450,340;3:1.7,285,320;4:1.35,580,330', anunciacion:'1:1.35,300,350;2:1.12,450,330;3:1.3,420,300;4:1.4,410,310',
  visitacion:'1:1.3,230,380;2:1.18,380,380;3:1.7,570,340;4:1.35,640,340', magnificat:'1:1.35,440,380;2:1.6,400,290;3:1,400,250;4:1.3,430,370',
  juan:'1:1.25,320,360;2:1.6,400,330;3:1.7,580,340;4:1.1,430,300', jose:'1:1.45,340,350;2:1.45,320,400;3:1.15,420,320;4:1.45,430,350',
  camino:'1:1.35,200,380;2:1.3,350,380;3:1.15,470,350;4:1.2,600,280', posada:'1:1.25,220,380;2:1.35,350,350;3:1.6,320,370;4:1.15,600,360',
  pastores:'1:1.3,400,400;2:1.3,540,350;3:1.2,380,330;4:1.05,480,260', nacimiento:'1:1.45,420,400;2:1.9,405,415;3:1.15,280,300;4:1,400,250;5:1.4,400,380'
};
function escena(id, extra=''){
  const raw=ESCENAS[id](), i=raw.indexOf('<!--f-->'), bg=i>-1?raw.slice(0,i):'', fg=i>-1?raw.slice(i+8):raw;
  return `<svg class="escena" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${id==='hero'?esc(t('e_hero')):esc((EST[id]||EST.nacimiento).titulo)}">${bg}<g class="cam" data-cam="${CAM[id]||''}">${fg}</g>${extra}<rect width="800" height="500" fill="url(#gVin)" pointer-events="none"/></svg>`;
}
function setBeat(root,b){
  if(!root) return;
  root.querySelectorAll('[data-a],[data-h]').forEach(el=>{const a=+(el.dataset.a||0),h=+(el.dataset.h||99);el.classList.toggle('on',b>=a&&b<h);});
  root.querySelectorAll('[data-m]').forEach(el=>{let t='0,0';el.dataset.m.split(';').forEach(p=>{const [k,v]=p.split(':');if(b>=+k)t=v;});const [x,y]=t.split(',');el.style.transform=`translate(${x}px,${y}px)`;});
  root.querySelectorAll('[data-cam]').forEach(el=>{if(!el.dataset.cam)return;let t=null;el.dataset.cam.split(';').forEach(p=>{const [k,v]=p.split(':');if(b>=+k)t=v;});if(!t)return;const [sc,fx,fy]=t.split(',').map(Number),tx=Math.min(0,Math.max(800-800*sc,400-fx*sc)),ty=Math.min(0,Math.max(500-500*sc,250-fy*sc));el.style.transform=`translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${sc})`;});
}
