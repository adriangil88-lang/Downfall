'use strict';
// Downfall digital — interfaz. Motor y IA en engine.js (global DF).
(function(){
const {createGame,En,AD,AI,CL,Rng,R,geo}=DF;
const $=id=>document.getElementById(id);
const ES={SOV:'Soviéticos',WEST:'Occidente',OKH:'OKH',OKW:'OKW',AXIS:'Eje'};
const TEAM=AI.TEAM,ALLY={P1:'SOV',P2:'WEST'};
const MW=6600,MH=5100;
let G=null;               // partida
let cfg={scenario:'Campaign',mode:'ai',human:'P1',level:'medium',auto:true};
let busy=false,thinking=false;
const rngUI=new Rng(Date.now()>>>0);
// ---------- almacenamiento ----------
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
let WEIGHTS=null;
async function loadWeights(){let w=LS.get('df_weights',null);let base=null;try{const r=await fetch('ai_weights.json');if(r.ok)base=await r.json();}catch(e){}
  const sig=base?String(base.length)+':'+base.slice(0,6).map(x=>Math.round(x*1e4)).join(','):'';
  if(w&&sig&&LS.get('df_weights_sig','')!==sig){w=null;} // pesos nuevos del repositorio sustituyen a los guardados de una versión anterior
  if(!w){w=base;if(sig)LS.set('df_weights_sig',sig);LS.set('df_weights',null);}
  WEIGHTS=(w&&w.length===AI.NF)?w:AI.defaultWeights();}
// ---------- imágenes ----------
const IMG={};function img(name,cb){if(!name)return null;let e=IMG[name];if(e)return e.ok?e.i:null;
  const i=new Image();e=IMG[name]={i,ok:false};i.onload=()=>{e.ok=true;if(cb)cb();else draw();};i.onerror=()=>{e.err=true;};i.src='img/'+encodeURIComponent(name).replace(/%2F/g,'/');return null;}
const unitDef=u=>geo.unitDefs[u.gpid]||{};
const unitImg=u=>{const d=unitDef(u);return(u.back&&d.back)?d.back:d.front;};
const fleetImg=f=>{const d=geo.fleetDefs[f.gpid]||{};return f.ready===false?(d.back||d.img):d.img;};
const airImg=a=>a.faction==='SOV'?'Airpower Soviet.png':a.faction==='WEST'?(a.elite?'Airpower West Elite (x3).png':'Airpower West.png'):a.faction==='OKH'?(a.elite?'Airpower OKH Elite.png':'Airpower OKH.png'):(a.elite?'Airpower OKW Elite.png':'Airpower OKW.png');
const partImg=p=>p.faction==='SOV'?'Partisans Soviet.png':'Partisans West.png';
// v058: geo.cards = {meta,events,axis,soviet,west,weather}: cada mazo es un ARRAY de cartas; antes se buscaba en Object.values(geo.cards) (arrays/objetos sin id) y NINGUNA carta mostraba imagen ni título.
let _allCards=null;const allCards=()=>{if(_allCards)return _allCards;const c=geo.cards||{};const L=Array.isArray(c)?c:(Array.isArray(c.cards)?c.cards:Object.values(c).flatMap(v=>Array.isArray(v)?v:(v&&typeof v==='object'&&Array.isArray(v.cards)?v.cards:[])));_allCards=L.filter(k=>k&&k.id);return _allCards;};
const cardImgName=id=>{const x=allCards().find(k=>k.id===id);return x?x.image:null;};
const cardDef=id=>allCards().find(k=>k.id===id)||{id,title:id,text:''};
function cardEl(id,opts={}){const d=document.createElement('div');d.className='card'+(opts.big?' big':'');const im=cardImgName(id);
  d.innerHTML=(im?'<img src="img/'+encodeURIComponent(im)+'" alt="'+id+'">':'')+'<div>'+id+' · '+(cardDef(id).title||'')+'</div>';return d;}
// ---------- vista del mapa ----------
const cv=$('map'),cx=cv.getContext('2d');
let view={x:MW/2,y:MH/2,s:0.2},DPR=1;
function resize(){DPR=Math.min(window.devicePixelRatio||1,2);cv.width=Math.floor(innerWidth*DPR);cv.height=Math.floor(innerHeight*DPR);draw();}
function toScreen(x,y){return[(x-view.x)*view.s+innerWidth/2,(y-view.y)*view.s+innerHeight/2];}
function toMap(px,py){return[(px-innerWidth/2)/view.s+view.x,(py-innerHeight/2)/view.s+view.y];}
function fit(){const por=innerWidth<innerHeight*0.9;view.s=por?innerHeight/MH*1.25:Math.min(innerWidth/MW,innerHeight/MH)*1.0;view.x=por?MW*0.5:MW/2;view.y=MH/2;draw();}
const TILES={};function tile(k,src){let e=TILES[k];if(e)return e.ok?e.i:null;const i=new Image();e=TILES[k]={i,ok:false};i.onload=()=>{e.ok=true;draw();};i.src=src;return null;}
function drawMap(){
  const W=innerWidth,H=innerHeight;cx.setTransform(DPR,0,0,DPR,0,0);cx.fillStyle='#1b2a36';cx.fillRect(0,0,W,H);
  const [x0,y0]=toScreen(0,0);const l0=tile('l0','map/l0.jpg');if(l0)cx.drawImage(l0,x0,y0,MW*view.s,MH*view.s);
  const vis=(mx,my,mw,mh)=>{const [a,b]=toScreen(mx,my);return a<W&&b<H&&a+mw*view.s>0&&b+mh*view.s>0;};
  if(view.s>=0.28){const tw=3300,th=2550;for(let ty=0;ty<2;ty++)for(let tx=0;tx<2;tx++){if(!vis(tx*tw,ty*th,tw,th))continue;const t=tile('l1_'+tx+'_'+ty,'map/l1_'+tx+'_'+ty+'.jpg');if(t){const [a,b]=toScreen(tx*tw,ty*th);cx.drawImage(t,a,b,tw*view.s+0.5,th*view.s+0.5);}}}
  if(view.s>=0.55){const tw=1650,th=1275;for(let ty=0;ty<4;ty++)for(let tx=0;tx<4;tx++){if(!vis(tx*tw,ty*th,tw,th))continue;const t=tile('l2_'+tx+'_'+ty,'map/l2_'+tx+'_'+ty+'.jpg');if(t){const [a,b]=toScreen(tx*tw,ty*th);cx.drawImage(t,a,b,tw*view.s+0.5,th*view.s+0.5);}}}
}
// ---------- piezas ----------
const HEXR=50;
function hexXY(h){const g=geo.hexes[h];return g?[g.x,g.y]:null;}
function ideo(f){return f==='OKH'||f==='OKW'?'AXIS':f;}
function piecesAt(h){const o=[];if(!G)return o;h=String(h);
  for(const u of Object.values(G.units))if(!u.removed&&u.hex===h)o.push({k:'unit',id:u.id,o:u});
  for(const [id,p] of Object.entries(G.partisans))if(p.hex===h)o.push({k:'part',id,o:p});
  for(const a of Object.values(G.air))if(a.hex===h)o.push({k:'air',id:a.id,o:a});
  return o;}
function pieceImg(p){return p.k==='unit'?unitImg(p.o):p.k==='part'?partImg(p.o):p.k==='air'?airImg(p.o):null;}
function pieceLabel(p){const o=p.o;if(p.k==='unit')return o.name+' · '+o.steps+' paso(s)'+(o.iso?' · aislada '+o.iso:'');if(p.k==='part')return 'Partisano '+ES[o.faction];if(p.k==='air')return 'Aire '+ES[o.faction]+(o.elite?' (élite)':'');return '';}
let hl={hexes:new Set(),color:'#ffd35a',sel:new Set()};   // resaltado de selección
function drawPieces(){const S=view.s;const sz=Math.max(26,Math.min(78,68*Math.max(S*2.2,0.45)))/S*S;   // tamaño en pantalla
  const px=Math.min(88,Math.max(20,HEXR*1.5*S*1.15));
  const stacks={};
  for(const u of Object.values(G.units)){if(u.removed||!u.hex)continue;(stacks[u.hex]=stacks[u.hex]||[]).push({k:'unit',o:u});}
  for(const p of Object.values(G.partisans)){if(p.hex)(stacks[p.hex]=stacks[p.hex]||[]).push({k:'part',o:p});}
  for(const a of Object.values(G.air)){if(a.hex)(stacks[a.hex]=stacks[a.hex]||[]).push({k:'air',o:a});}
  for(const [h,L] of Object.entries(stacks)){const xy=hexXY(h);if(!xy)continue;const [sx,sy]=toScreen(xy[0],xy[1]);if(sx<-80||sy<-80||sx>innerWidth+80||sy>innerHeight+80)continue;
    L.sort((a,b)=>({unit:0,part:1,air:2}[a.k]-({unit:0,part:1,air:2}[b.k])));
    L.forEach((p,i)=>{const im=img(pieceImg(p));const off=i*Math.max(3,px*0.16);const x=sx-px/2+off,y=sy-px/2-off;
      if(im){cx.drawImage(im,x,y,px,px*(im.height/im.width));}else{cx.fillStyle='#888';cx.fillRect(x,y,px,px);}
      if(p.k==='unit'&&p.o.iso){cx.fillStyle='#d33';cx.fillRect(x,y,px*0.28,px*0.28);}
      cx.strokeStyle=p.k==='unit'?(ideo(p.o.faction)==='AXIS'?'#222':p.o.faction==='SOV'?'#a22':'#27a'):'#444';cx.lineWidth=1;cx.strokeRect(x,y,px,px*(im?im.height/im.width:1));});
    if(L.length>1&&px>=26){cx.fillStyle='#000c';cx.beginPath();cx.arc(sx+px/2,sy+px/2,9,0,7);cx.fill();cx.fillStyle='#fff';cx.font='bold 11px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(L.length,sx+px/2,sy+px/2);}}
  // playas
  if(G.beach)for(const m of G.beach.markers){if(m.status==='map'&&m.hex){const xy=hexXY(m.hex);if(!xy)continue;const [sx,sy]=toScreen(xy[0],xy[1]);cx.fillStyle=m.mulberry?'#e8d06a':'#68b0e0';cx.beginPath();cx.arc(sx-px*0.45,sy+px*0.4,Math.max(5,px*0.22),0,7);cx.fill();cx.strokeStyle='#000';cx.stroke();}}
  // control de objetivos
  for(const [h,s] of Object.entries(G.objectives||{})){const xy=hexXY(h);if(!xy)continue;const [sx,sy]=toScreen(xy[0],xy[1]);if(sx<-40||sy<-40||sx>innerWidth+40||sy>innerHeight+40)continue;
    cx.fillStyle=s==='SOV'?'#d33':'#39f';cx.beginPath();cx.arc(sx+px*0.4,sy-px*0.45,Math.max(4,px*0.16),0,7);cx.fill();cx.strokeStyle='#fff';cx.lineWidth=1.2;cx.stroke();}
  // flotas y cajas fuera de mapa
  drawBoxes(px);}
function boxContent(){const m={};const add=(b,it)=>{if(!b)return;(m[b]=m[b]||[]).push(it);};
  for(const u of Object.values(G.units))if(!u.removed&&!u.hex)add(u.box,{k:'unit',o:u});
  for(const u of Object.values(G.units))if(u.removed)add('Eliminated',{k:'unit',o:u});
  for(const a of Object.values(G.air))if(!a.hex)add(a.box,{k:'air',o:a});
  for(const [id,p] of Object.entries(G.partisans))if(!p.hex)add(p.box||'Eliminated',{k:'part',o:p});
  for(const f of Object.values(G.fleets))if(!f.removed)add(f.area,{k:'fleet',o:f});
  return m;}
function drawBoxes(px){if(view.s<0.12)return;const C=boxContent();
  for(const [b,L] of Object.entries(C)){const g=geo.boxes[b];if(!g)continue;const [sx,sy]=toScreen(g.x,g.y);if(sx<-80||sy<-80||sx>innerWidth+80||sy>innerHeight+80)continue;
    const fl=L.filter(x=>x.k==='fleet');const rest=L.length-fl.length;
    fl.forEach((p,i)=>{const im=img(fleetImg(p.o));const s=px*0.9;if(im)cx.drawImage(im,sx-s/2+i*s*0.5,sy-s/2,s,s*(im.height/im.width));});
    if(/Turn|Pool|Pending|Eliminated|Area|Kingdom|States|East|Ocean/.test(b)&&rest>0){cx.fillStyle='#000b';cx.fillRect(sx-14,sy+px*0.45,28,16);cx.fillStyle='#fff';cx.font='bold 11px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(rest+'',sx,sy+px*0.45+8);}}}
function drawHL(){if(!hl.hexes.size&&!hl.sel.size)return;const R0=HEXR*view.s;
  for(const [set,col,fill] of[[hl.hexes,hl.color,0.22],[hl.sel,'#5dff8a',0.35]]){for(const h of set){const xy=hexXY(h);if(!xy)continue;const [sx,sy]=toScreen(xy[0],xy[1]);if(sx<-80||sy<-80||sx>innerWidth+80||sy>innerHeight+80)continue;
    cx.beginPath();for(let k=0;k<6;k++){const a=Math.PI/3*k+Math.PI/6;const x=sx+R0*Math.cos(a),y=sy+R0*Math.sin(a);k?cx.lineTo(x,y):cx.moveTo(x,y);}cx.closePath();
    cx.globalAlpha=fill;cx.fillStyle=col;cx.fill();cx.globalAlpha=1;cx.lineWidth=2;cx.strokeStyle=col;cx.stroke();}}}
let raf=0;function draw(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;drawMap();if(G){drawHL();drawPieces();}});}
// ---------- entrada (pan / zoom / toque) ----------
const ptr=new Map();let pinch=null,moved=false,downAt=null;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=false;downAt={x:e.clientX,y:e.clientY,t:Date.now()};if(ptr.size===2){const [a,b]=[...ptr.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),s:view.s};}});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(ptr.size===2&&pinch){p.x=e.clientX;p.y=e.clientY;const [a,b]=[...ptr.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;const [wx,wy]=toMap(mx,my);view.s=Math.max(0.1,Math.min(2.4,pinch.s*d/pinch.d));view.x=wx-(mx-innerWidth/2)/view.s;view.y=wy-(my-innerHeight/2)/view.s;moved=true;draw();return;}
  if(Math.abs(e.clientX-downAt.x)+Math.abs(e.clientY-downAt.y)>6)moved=true;if(moved&&ptr.size===1){view.x-=dx/view.s;view.y-=dy/view.s;p.x=e.clientX;p.y=e.clientY;draw();}});
function up(e){const was=ptr.has(e.pointerId);ptr.delete(e.pointerId);if(ptr.size<2)pinch=null;if(was&&!moved&&e.type==='pointerup'&&ptr.size===0)tap(e.clientX,e.clientY);}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();const [wx,wy]=toMap(e.clientX,e.clientY);view.s=Math.max(0.1,Math.min(2.4,view.s*(e.deltaY<0?1.15:1/1.15)));view.x=wx-(e.clientX-innerWidth/2)/view.s;view.y=wy-(e.clientY-innerHeight/2)/view.s;draw();},{passive:false});
function hexAt(px,py){const [mx,my]=toMap(px,py);let best=null,bd=(HEXR*1.05)**2;for(const [h,g] of Object.entries(geo.hexes)){const dx=g.x-mx,dy=g.y-my;const d=dx*dx+dy*dy;if(d<bd){bd=d;best=h;}}return best;}
function boxAt(px,py){const [mx,my]=toMap(px,py);let best=null,bd=(HEXR*1.1)**2;for(const [b,g] of Object.entries(geo.boxes)){const dx=g.x-mx,dy=g.y-my;const d=dx*dx+dy*dy;if(d<bd){bd=d;best=b;}}return best;}
let tapHandler=null;     // lo fija el flujo de decisión
function tap(px,py){const h=hexAt(px,py);if(tapHandler&&tapHandler(h,px,py))return;
  if(h){inspectHex(h);return;}const b=boxAt(px,py);if(b)inspectBox(b);}
$('z-in').onclick=()=>{view.s=Math.min(2.4,view.s*1.3);draw();};$('z-out').onclick=()=>{view.s=Math.max(0.1,view.s/1.3);draw();};$('z-fit').onclick=fit;
// ---------- UI genérica ----------
function toast(t,ms=2200){const e=$('toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',ms);}
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e;}
function btn(label,fn,cls){const b=el('button','btn'+(cls?' '+cls:''),label);b.onclick=fn;return b;}
const sheet=$('sheet'),sheetT=$('sheet-t'),sheetB=$('sheet-b');
let sheetCloseCb=null;
function openSheet(title,tall){sheetT.textContent=title;sheet.classList.add('open');sheet.classList.toggle('tall',!!tall);sheetB.innerHTML='';const rb=document.getElementById('reopen');if(rb)rb.style.display='none';return sheetB;}
function closeSheet(){sheet.classList.remove('open');sheetCloseCb&&sheetCloseCb();sheetCloseCb=null;}
$('sheet-x').textContent='✕';$('sheet-x').onclick=()=>{closeSheet();
  // ✕ oculta la hoja para ver el mapa; un botón flotante la reabre (nunca deja la partida bloqueada)
  let rb=document.getElementById('reopen');if(!rb){rb=document.createElement('button');rb.id='reopen';rb.textContent='↩ Volver a la decisión';
    rb.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:60;padding:12px 18px;border-radius:22px;border:0;background:#e8923a;color:#fff;font-weight:700;box-shadow:0 4px 14px #0006';document.body.appendChild(rb);}
  rb.style.display='block';rb.onclick=()=>{rb.style.display='none';try{humanTurn(actingFaction());}catch(e){}};};
function modal(title,body,buttons,opts={}){const w=$('modal-wrap');w.innerHTML='';const m=el('div','modal');const h=el('h3','',''); const t=el('span','',title);h.appendChild(t);
  if(opts.closable!==false){const x=el('span','x','✕');x.onclick=()=>{closeModal();opts.onClose&&opts.onClose();};h.appendChild(x);}m.appendChild(h);
  const mb=el('div','mb');if(typeof body==='string')mb.innerHTML=body;else if(body)mb.appendChild(body);m.appendChild(mb);
  if(buttons&&buttons.length){const mf=el('div','mf');for(const b of buttons)mf.appendChild(b);m.appendChild(mf);}
  w.appendChild(m);w.classList.add('open');return m;}
function closeModal(){const w=$('modal-wrap');w.classList.remove('open');w.innerHTML='';}
function info(title,html,okLabel,cb){return modal(title,html,[btn(okLabel||'OK',()=>{closeModal();cb&&cb();},'pri')],{closable:false});}

// ---- v056 (audit48, tarea 1) ----
// Dados visibles y animados (los valores ya los fijó el motor; aquí solo se muestran girando y asentándose) + tablas ANTES de cada tirada.
(function(){if(document.getElementById('dice56'))return;const st=document.createElement('style');st.id='dice56';
  st.textContent='@keyframes d56{0%{transform:rotate(0) scale(1)}25%{transform:rotate(90deg) scale(1.15)}50%{transform:rotate(180deg) scale(.95)}75%{transform:rotate(270deg) scale(1.15)}100%{transform:rotate(360deg) scale(1)}}.dice56{margin:6px 0;display:flex;gap:8px}.dice56 .dice{display:inline-block;min-width:34px;height:34px;line-height:34px;text-align:center;font-weight:700;font-size:20px;border:2px solid #7a5c2e;border-radius:8px;background:#fff8e6;color:#3a2a10}.dice56 .dice.rolling{animation:d56 .35s linear infinite}';
  document.head.appendChild(st);})();
function diceEl(dice,cb){const w=el('div','dice56');const sp=dice.map(()=>{const s2=el('span','dice rolling','?');w.appendChild(s2);return s2;});
  const ms=cfg.diceMs===undefined?700:cfg.diceMs;let done=false,iv=0;
  const fin=()=>{if(done)return;done=true;if(iv)clearInterval(iv);sp.forEach((s2,i)=>{s2.textContent=dice[i];s2.classList.remove('rolling');});cb&&cb();};
  if(ms>0){iv=setInterval(()=>sp.forEach(s2=>{s2.textContent=1+Math.floor(Math.random()*6);}),70);setTimeout(fin,ms);}else fin();
  w.skip=fin;return w;}
const noticeDice=x=>Array.isArray(x.dice)?x.dice:(x.roll&&Array.isArray(x.roll.dice)?x.roll.dice:null);
const WXTAB={1:['snow','snow','snow'],2:['fair','mud','fair'],3:['fair','fair','mud'],4:['snow','snow','snow'],5:['fair','mud','fair'],6:['fair','fair','mud'],7:['snow','snow','snow'],8:['fair','fair','fin']};
const WXES={fair:'Despejado',mud:'Barro',snow:'Nieve',fin:'Fin'};const WXIMG={fair:'Weather Fair.jpg',mud:'Weather Mud.jpg',snow:'Weather Snow.jpg'};
function weatherTableEl(){const t=el('table','t');t.style.cssText='width:100%;font-size:13px';let h='<tr><th>Turno</th><th>Periodo 1 (1–30)</th><th>Periodo 2 (31–60)</th><th>Periodo 3 (61–91)</th></tr>';
  for(const k of Object.keys(WXTAB)){h+='<tr'+(+k===G.turn?' style="font-weight:700;background:#fff0c8;color:#1a2027"':'')+'><td>'+k+'</td>'+WXTAB[k].map(x=>'<td>'+WXES[x]+'</td>').join('')+'</tr>';}t.innerHTML=h;return t;}
// Tabla de cada tipo de tirada (antes de tirar / antes de repetir por Fate). Devuelve un elemento.
function rollKindEl(kind,p){const b=el('div');
  if(kind==='pw'||kind==='pt'){if(kind==='pw')b.appendChild(el('div','info','Tirada de 2d6 (más los modificadores persistentes): <b>2–4</b> fallo · <b>5–9</b> un partisano · <b>10+</b> dos partisanos.'));
    let t='<table style="width:100%;font-size:13px"><tr><th>2d6</th><th>País (Soviéticos)</th><th>País (Occidente)</th></tr>';for(const [n,c] of Object.entries(PWTAB))t+='<tr><td>'+n+'</td><td>'+c[0]+'</td><td>'+c[1]+'</td></tr>';t+='</table>';b.appendChild(el('div','info','Tabla de partisanos (2d6):'+t));}
  else if(kind==='sw')b.appendChild(el('div','info','Tirada de 2d6 (más los modificadores persistentes): <b>2–4</b> fallo · <b>5–9</b> mueves el marcador de guerra estratégica 1 casilla · <b>10+</b> 2 casillas.'));
  else if(kind==='cmdfail')b.appendChild(el('div','info','Fallo de mando: <b>1 dado</b> (más los modificadores persistentes); la otra facción del Eje paga en iniciativa el resultado (1 = 1 … 6 = 6).'));
  else if(kind==='weather'){b.appendChild(el('div','info','Clima: 2d6 sin modificadores; el marcador de clima avanza esa cantidad en la pista de iniciativa, sin pasar el marcador más adelantado. Si rebasa la casilla 91 empieza un <b>Nuevo Turno</b>.'));b.appendChild(weatherTableEl());}
  else if(kind==='sea')b.appendChild(el('div','info','Ataque marítimo: 2d6 + diferencia de fuerza: <b>4−</b> interdicción · <b>5–9</b> 1 impacto · <b>10–14</b> 2 · <b>15+</b> 3.'));
  else if(kind==='a11')b.appendChild(el('div','info','Heavy Tanks (A11): 2d6: <b>5–9</b> voltea 1 unidad · <b>10+</b> voltea 2.'));
  else if(kind==='w19')b.appendChild(el('div','info','Airdrop (W19), final de la orden, un marcador de airdrop apilado con una unidad enemiga: tirada de <b>1 dado</b> (más los modificadores persistentes): <b>1–3</b> la unidad aerotransportada es eliminada · <b>4+</b> se voltea y va a la reserva occidental. Si ya está sobreapilada con unidades occidentales, no se tira: se voltea y va a la reserva.'));
  else if(kind==='a25')b.appendChild(el('div','info','Army Group F (A25): 2d6 (más los modificadores persistentes): <b>2–4</b> la unidad del Eje pierde 1 paso y se elimina 1 partisano en su ZOC · <b>5–9</b> se elimina 1 partisano en su ZOC · <b>10+</b> hasta 2 partisanos en su ZOC.'));
  else if(kind==='si')b.appendChild(el('div','info','Impacto estratégico (E10): cada facción (Aliados y OKW) tira <b>1 dado</b> (más los modificadores persistentes) y suma 1 por cada pista de guerra estratégica en la que tenga la ventaja (las inactivas son ventaja aliada). La facción con el total más bajo pierde ⌛ de iniciativa igual a la diferencia.'));
  else if(kind==='li')b.appendChild(el('div','info','Lobos (A6, Wolf Packs): <b>1 dado</b> (más los modificadores persistentes): la facción afectada pierde esa cantidad de ⌛ de iniciativa (1 = 1 … 6 = 6).'));
  else b.appendChild(el('div','info','Se tirarán de nuevo los dados; el resultado anterior se descarta y vale el nuevo.'));
  return b;}
function fateTableFirst(p,go){const b=el('div');const cb=G.combat;
  if(p.type==='fate_offer'&&cb&&cb.preview){const pv=cb.preview;b.appendChild(el('div','info','Se repetirá la tirada de combate (2d6). Columna <b>'+pv.column+'</b> · modificador <b>'+(pv.mod>=0?'+':'')+pv.mod+'</b>. La nueva tirada sustituye a la anterior; abajo, el número que necesitas en cada fila.'));b.appendChild(combatTableEl(pv,pv.mod));}
  else{b.appendChild(el('div','info','Se repetirá la tirada: el resultado anterior se descarta. Tabla aplicable:'));b.appendChild(rollKindEl(p.ctx&&p.ctx.kind,p));}
  modal('Antes de repetir la tirada (Fate)',b,[btn('OK, repetir',()=>{closeModal();go();},'pri')],{closable:false});}
// ---------- apilamiento estilo Combat Commander ----------
// items: [{id,img,label,extra}] → popup con «Elegir» por ficha. Con una sola ficha elegible se elige directamente. Se cierra solo con ✕.
function stackPick(title,items,cb,opts={}){if(items.length===1&&!opts.force){cb(items[0].id);return;}
  const b=el('div');for(const it of items){const r=el('div','stackitem');if(it.img){const i=el('img');i.src='img/'+encodeURIComponent(it.img);r.appendChild(i);}
    r.appendChild(el('div','t','<b>'+(it.label||'')+'</b><div class="small">'+(it.extra||'')+'</div>'));
    r.appendChild(btn('Elegir',()=>{closeModal();cb(it.id);},'pri'));b.appendChild(r);}
  modal(title,b,[],{closable:true});}
function pieceItems(ps){return ps.map(p=>({id:p.id,img:pieceImg(p),label:pieceLabel(p)}));}
const hexName=h=>String(h)==='1234'?'Oriente Medio (área terrestre occidental, sin límite de apilamiento)':String(h);
function inspectHex(h){const g=geo.hexes[h];if(!g)return;const ps=piecesAt(h);const b=el('div');
  const ctrl=G.objectives&&G.objectives[h];
  b.appendChild(el('div','info','Hex '+hexName(h)+' · '+(g.kind==='land'?(g.terrain||''):'mar')+(g.city?' · ciudad':'')+(g.port?' · puerto':'')+(g.country?' · '+g.country:'')+(g.objective?' · objetivo '+g.objective+(ctrl?' ('+ES[ctrl]+')':' (Eje)'):'')));
  for(const it of pieceItems(ps)){const r=el('div','stackitem');if(it.img){const i=el('img');i.src='img/'+encodeURIComponent(it.img);r.appendChild(i);}r.appendChild(el('div','t','<b>'+it.label+'</b>'));b.appendChild(r);}
  if(!ps.length)b.appendChild(el('div','info','Sin fichas'));
  modal('Hex '+(String(h)==='1234'?'Oriente Medio':h),b,[],{closable:true});}
function inspectBox(name){const C=boxContent();const L=C[name]||[];const b=el('div');
  for(const p of L){const r=el('div','stackitem');const im=p.k==='fleet'?fleetImg(p.o):pieceImg(p);if(im){const i=el('img');i.src='img/'+encodeURIComponent(im);r.appendChild(i);}
    r.appendChild(el('div','t','<b>'+(p.k==='fleet'?p.o.name+(p.o.ready===false?' (interdicta)':''):pieceLabel(p))+'</b>'));b.appendChild(r);}
  if(!L.length)b.appendChild(el('div','info','Vacío'));modal(name,b,[],{closable:true});}
// ---------- selección en el mapa ----------
function mapPick(opts){ // opts: {hexes:[], onHex(h), title, extra: [botones]}
  const set=new Set(opts.hexes.map(String));hl.hexes=set;hl.color=opts.color||'#ffd35a';hl.sel=new Set(opts.sel||[]);
  tapHandler=(h)=>{if(h&&set.has(h)){opts.onHex(h);return true;}return false;};draw();
  if(opts.focus!==false&&opts.hexes.length)focusOn(opts.hexes);}
function clearPick(){tapHandler=null;hl.hexes=new Set();hl.sel=new Set();draw();}
// v066: zona de mapa LIBRE (sin la hoja lateral de ≥900 px y de móvil apaisado); antes focusOn daba por «dentro» hexes tapados por la hoja lateral (iPad horizontal)
/* v066 (audit58): hex de entrada de refuerzo respetando p.rowMax (S23: «en o al sur de la fila 29»; fila = 2 primeras cifras, el sur tiene números menores) */
function entryHexesP(u,p){const hx=DF.R.entryHexes(G,En.getMap(),u);return p&&p.rowMax!=null?hx.filter(h=>!String(h).startsWith('area:')&&Math.floor(Number(h)/100)<=p.rowMax):hx;}
function freeRect(){const mm=q=>{try{return typeof matchMedia==='function'&&matchMedia(q).matches;}catch(e){return false;}};const side=mm('(min-width:900px)')?430:mm('(orientation:landscape) and (max-height:520px) and (max-width:899px)')?Math.min(380,innerWidth*0.48):0;
  return side?{l:20,t:70,r:innerWidth-side-20,b:innerHeight-20}:{l:20,t:70,r:innerWidth-20,b:innerHeight*0.55};}
function focusOn(hexes){const pts=hexes.map(hexXY).filter(Boolean);if(!pts.length)return;
  const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys);
  const fr=freeRect();const inside=pts.every(p=>{const [a,b]=toScreen(p[0],p[1]);return a>fr.l&&b>fr.t&&a<fr.r&&b<fr.b;});
  if(inside)return;const cx=(minx+maxx)/2,cy=(miny+maxy)/2;const w=Math.max(500,maxx-minx+400),h=Math.max(400,maxy-miny+400);
  view.s=Math.max(0.12,Math.min(0.9,Math.min((fr.r-fr.l)/w,(fr.b-fr.t)/h)));const scx=(fr.l+fr.r)/2,scy=(fr.t+fr.b)/2;view.x=cx-(scx-innerWidth/2)/view.s;view.y=cy-(scy-innerHeight/2)/view.s;draw();}
// elegir una pieza entre las elegibles de un hex (ids de unidades)
function pickUnitAtHex(hex,ids,title,cb){const items=ids.map(i=>({id:i,img:unitImg(G.units[i]),label:pieceLabel({k:'unit',o:G.units[i]})}));stackPick(title,items,cb);}
// ---------- tablas de resolución ----------
function combatTable(cb){const t=G.combatTable||null;return t;}
// ---------- bucle de juego ----------
const {PM,AT,PT,I,O,V}=DF;
const ORDIMG={};(function scan(x){if(Array.isArray(x))x.forEach(scan);else if(x&&typeof x==='object'){if(x.id&&x.img)ORDIMG[x.id]=x;Object.values(x).forEach(scan);}})(geo.orders);
const ORDNAME={redeploy:'Redeploy',attack:'Ataque',ra:'Redeploy+Ataque',ar:'Ataque+Redeploy',recruit:'Recruit',mechanize:'Mechanize',pw:'Guerra de partisanos',sw:'Guerra estratégica',cmdfail:'Fallo de mando',hq:'HQ'};
(function(){const add=(id,img,kind)=>{if(!ORDIMG[id])ORDIMG[id]={id,img,kind};};const M=(geo.orders&&geo.orders.markers)||{};
  for(const id of [].concat(...Object.values(M))){
    if(/^sov_rm/.test(id))add(id,'Orders Soviet Recruit (x3).png','rm');else if(/^wst_rm/.test(id))add(id,'Orders West Recruit (x3).png','rm');
    else if(id==='sov_pw')add(id,'Orders Soviet Partisan Warfare.png','pw');else if(id==='wst_pw')add(id,'Orders West Partisan Warfare.png','pw');
    else if(id==='sov_hq')add(id,'Orders Soviet Stavka.png','hq');else if(id==='wst_hq')add(id,'Orders West CCoS.png','hq');
    else if(/^ax_hq/.test(id))add(id,'Orders OKH.png','hq');else if(/^ax_recruit/.test(id))add(id,'Orders OKH Recruit.png','recruit');else if(/^ax_mechanize/.test(id))add(id,'Orders OKH Mechanize.png','mechanize');}
  ORDNAME.rm='Reclutar/Mecanizar';ORDNAME.attack_redeploy='Ataque+Redeploy';ORDNAME.redeploy_attack='Redeploy+Ataque';})();
function acting(){return AI.__acting?AI.__acting(G):null;}
function actingFaction(){let f=G.pending&&G.pending.faction?G.pending.faction:G.active;
  if(!TEAM[f]){const sf=(G.sit&&G.sit.F)||(G.sitCont&&G.sitCont.F)||G.active;f=ALLY[(TEAM[sf]||'P1')==='P1'?'P2':'P1'];}return f;}
function isHuman(f){if(cfg.mode==='hotseat')return true;if(cfg.mode==='aivai')return false;return TEAM[f]===cfg.human;}
// v055 (audit47, tarea 6): anuncio PREVIO de efectos automáticos. Antes de aplicar una acción del jugador se simula en un CLON (mismo estado y semilla: los dados no se revelan)
// y, si la acción dispara pagos de iniciativa, comprobaciones de suministro, eliminaciones o tiradas automáticas, se avisa con popup + OK antes de aplicarla.
const PREANN={initiative:'Se pagará iniciativa automáticamente',supply_check:'Comprobación automática de suministro (unidades aisladas)',unit_eliminated:'Se eliminarán unidades automáticamente',strategic_impact:'Impacto estratégico automático de la carta de evento',material_shortages:'Escasez de material: efecto automático',command_failure:'Fallo de mando: tirada automática de 1 dado (1–6 = iniciativa que paga la otra facción del Eje)',pw_roll:'Guerra de partisanos: tirada automática de 2d6',pw_table:'Tabla de partisanos: tirada automática de 2d6',sit_roll:'Carta de situación: tirada automática',sw_roll:'Guerra estratégica: tirada automática de 2d6 (2–4 fallo · 5–9 una casilla · 10+ dos)',a11_roll:'Heavy Tanks (A11): tirada automática (5–9: 1 unidad · 10+: 2)',new_turn:'Comienza un nuevo turno (pasos automáticos del cap. 12)',weather_roll:'Tirada de clima automática'};
const PRESKIP=['begin','resolveNT','resolveEvent','endOrder','passNoOrder'];
function previewAuto(a){if(thinking||cfg.quietAuto||PRESKIP.includes(a.t))return null;if(a.t==='decide'&&G.pending&&G.pending.type==='combat_confirm')return null;
  if(a.t==='pick'||a.t==='pickPlanning'){/* la tabla de la orden ya se muestra en rollTableFirst */}
  let c;try{c=CL.clone(G);c.notices=[];En.step(c,a);}catch(e){return null;}
  const n=c.notices||[];const seen=[];for(const x of n){const k=x.type==='initiative'?(x.why?'initiative':null):x.type;if(k&&PREANN[k]&&!seen.includes(k)&&!(k==='weather_roll'&&!isHuman(x.faction)))seen.push(k);}
  return seen.length?{seen,n:n.filter(x=>x.type==='initiative'&&x.why)}:null;}
function stepG(a,skipPre){if(!skipPre&&G&&!G.over){const pv=previewAuto(a);if(pv){const b=el('div');b.appendChild(el('div','info','Al confirmar, el motor aplicará automáticamente (sin más decisiones tuyas):'));
    for(const k of pv.seen){let t='• '+PREANN[k];if(k==='initiative'&&pv.n.length)t+=': '+pv.n.map(x=>x.amount+' ('+x.why+')').join(' · ');b.appendChild(el('div','info',t));}
    if(pv.seen.includes('pw_roll')||pv.seen.includes('pw_table')){let t='<table style="width:100%;font-size:13px"><tr><th>2d6</th><th>País (Soviéticos)</th><th>País (Occidente)</th></tr>';for(const [k,c] of Object.entries(PWTAB))t+='<tr><td>'+k+'</td><td>'+c[0]+'</td><td>'+c[1]+'</td></tr>';t+='</table>';b.appendChild(el('div','info','Tirada 2d6: <b>2–4</b> fallo · <b>5–9</b> un partisano · <b>10+</b> dos. Tabla de país:'+t));}
    modal('Antes de aplicar: efectos automáticos',b,[btn('OK, aplicar',()=>{closeModal();stepG(a,true);},'pri'),btn('Cancelar',()=>{closeModal();setTimeout(tick,0);})],{closable:false});return;}}
  G.notices=[];try{En.step(G,a);}catch(e){console.warn('ENGINE: '+e.message+' @'+(G.pending&&G.pending.type));toast('⚠ '+e.message,4500);G.notices=[];setTimeout(tick,0);return;}afterStep();}
function afterStep(){recordTraj();const n=G.notices||[];const cr=n.find(x=>x.type==='combat_roll');for(const x of n)logLine(x);G.notices=[];
  if(cfg.auto)LS.set('df_save',CL.serialize(G));
  if(G.over){clearPick();showOver();return;}
  if(cr&&!thinking){draw();const b=el('div');const inf=el('div','info','Dados: <b>'+cr.dice[0]+' + '+cr.dice[1]+'</b> = '+(cr.dice[0]+cr.dice[1])+(cr.modified!==undefined?' · con modificadores: <b>'+cr.modified+'</b>':'')+(cr.column!==undefined?' · columna '+cr.column:'')+'<br>Impactos del atacante: <b>'+cr.aHits+'</b> · impactos del defensor: <b>'+cr.dHits+'</b>');inf.style.visibility='hidden';const dw=diceEl(cr.dice.slice(),()=>{inf.style.visibility='visible';});b.appendChild(dw);b.appendChild(inf);
    modal('Resultado del combate',b,[btn('OK',()=>{dw.skip();closeModal();setTimeout(tick,0);},'pri')],{closable:false});return;}
  const AUTO=['partisan_placed','supply_check','command_failure','material_shortages','sw_roll','unit_eliminated','reinforced','pw_roll','pw_table','sea_attack','sit_roll','a11_roll','strategic_impact'];
  const wchg=n.some(x=>x.type==='weather'||x.type==='new_turn');const au=n.filter(x=>AUTO.includes(x.type)||(x.type==='initiative'&&x.why)||(x.type==='weather_roll'&&(wchg||isHuman(x.faction)))||(x.type==='weather'&&wchg)||(x.type==='new_turn'));
  if(au.length&&!thinking&&!cfg.quietAuto){draw();const b=el('div');for(const x of au){const t=fmtNotice(x);const dd=noticeDice(x);if(dd&&t)b.appendChild(diceEl(dd));if(t)b.appendChild(el('div','info',t));}
    modal('Efectos automáticos del motor',b,[btn('OK',()=>{closeModal();setTimeout(tick,0);},'pri')],{closable:false});return;}
  draw();setTimeout(tick,0);}
const LOG=[];function logLine(x){const t=fmtNotice(x);if(t){LOG.push(t);if(LOG.length>400)LOG.shift();}return t;}
function fmtNotice(x){const f=x.faction?ES[x.faction]+': ':'';
  switch(x.type){case'round':return 'Ronda: '+ES[x.faction]+' (turno '+x.turn+')';
  case'weather_roll':return 'Clima ('+(x.faction?ES[x.faction]:'')+'): tirada '+(x.dice?x.dice.join(' + ')+' = ':'')+x.roll+(x.fate?' (repetida por Fate)':'')+' · el marcador de clima avanza esa cantidad, sin pasar al marcador de iniciativa más adelantado';case'weather':return 'Clima → '+x.weather;case'new_turn':return 'Nuevo turno '+x.turn;
  case'card_played':return f+'juega '+x.card+' · '+(x.title||cardDef(x.card).title||'');case'initiative':return f+'paga '+x.amount+' de iniciativa'+(x.why?' ('+x.why+')':'');
  case'combat_declared':return 'Ataque a '+x.target;case'combat_roll':return 'Tirada de combate '+x.dice.join('+')+' → '+x.modified+' (columna '+x.column+')';
  case'unit_eliminated':return 'Eliminada: '+(x.name||x.unit)+(x.why?' ('+x.why+')':'');case'retreat':return 'Retirada';case'advance':return 'Avance';
  case'pw_roll':return 'Guerra de partisanos ('+(x.faction?ES[x.faction]:'')+'): tirada '+x.roll.dice.join(' + ')+(x.roll.mod?' (mod '+(x.roll.mod>0?'+':'')+x.roll.mod+')':'')+' = '+x.roll.total+' → '+(x.partisans?x.partisans+' partisano(s)':'fallo (2–4)');case'pw_table':return 'Tabla de partisanos: tirada '+x.roll.dice.join(' + ')+(x.roll.mod?' (mod '+(x.roll.mod>0?'+':'')+x.roll.mod+')':'')+' = '+x.roll.total+' → '+x.country;case'sea_attack':return 'Ataque marítimo en '+x.area+': dados '+x.dice.join(' + ')+(x.mod?' (mod '+(x.mod>0?'+':'')+x.mod+')':'')+' = '+x.total+' → '+((x.res&&x.res.hits)||0)+' impacto(s) (4− interdicción · 5–9: 1 · 10–14: 2 · 15+: 3)';case'sit_roll':return 'Carta '+x.card+': tirada '+x.roll;case'a11_roll':return 'Heavy Tanks (A11): tirada '+x.roll+' → voltea '+x.flips+' unidad(es) (5–9: 1 · 10+: 2)';case'strategic_impact':return 'Impacto estratégico: Aliados dado '+x.allied.die+' + ventaja '+x.allied.adv+' = '+x.allied.total+' · OKW dado '+x.okw.die+' + ventaja '+x.okw.adv+' = '+x.okw.total+(x.allied.total===x.okw.total?' (empate: nadie pierde)':'');case'command_failure':return 'Fallo de mando: dado '+x.die+' → el otro Eje paga '+x.die+' de iniciativa';case'sw_roll':return 'Guerra estratégica: tirada '+(x.roll&&x.roll.dice?x.roll.dice.join('+'):'')+' → '+x.steps+' casilla(s)';
  case'partisan_placed':return 'Partisano colocado en '+x.hex;case'partisan_moved':return 'Partisano movido de '+x.from+' a '+x.to;case'airdrop':return 'Airdrop en '+x.hex;
  case'game_end':return 'FIN DE LA PARTIDA: '+JSON.stringify(x);default:return x.type+(x.unit?' '+x.unit:'')+(x.hex?' '+x.hex:'');}}
function describeAuto(a){switch(a.t){
  case'begin':return['Comienza la ronda de acción','Se actualiza el clima de la pista de iniciativa si procede (tirada 2d6) y se rellena la pista de acción con marcadores del cup. Después '+ES[G.active]+' elige una orden.'];
  case'resolveNT':return['Nuevo turno','Se resuelven los pasos automáticos del cap. 12 (ajuste de aviones, refuerzos y marcadores).'];
  case'resolveEvent':return['Procedimiento de evento de '+ES[a.faction]||'','Se resuelve el Procedimiento de Eventos (10.1): carta actual, pendiente, robo de cartas de acción y colocación de aviones.'];
  case'endOrder':return['Fin de la orden','La orden termina. Se pasa a la siguiente ronda de acción o a los eventos pendientes.'];
  case'passNoOrder':return['Sin orden disponible','No hay ninguna orden elegible: se pasa la ronda.'];default:return null;}}
function updateHud(){const F=G.pending&&G.pending.faction?actingFaction():G.active;
  $('h-turn').textContent='T'+G.turn+' · '+({fair:'☀',mud:'🌧',snow:'❄'}[G.weather]||G.weather);
  const vp=G.vp>0?'SOV +'+G.vp:G.vp<0?'WEST +'+(-G.vp):'0';
  $('h-who').textContent=(thinking?'🤔 ':'')+ES[F]+(isHuman(F)?'':' (IA)');$('h-info').textContent='VP '+vp+' · PT '+G.tp+' · GUERRA '+G.war+' · '+G.phase;}
function tick(){if(!G||thinking||busy)return;if(G.over){showOver();return;}updateHud();
  const F=actingFaction();if(!isHuman(F)){aiMove();return;}humanTurn(F);}
let aiTimer=0;

// v056: `begin` anuncia el clima y un posible Nuevo Turno ANTES de que el motor tire (la decisión de tirar no depende de los dados: solo de si el marcador de clima va por delante).
function beginAnnounce(F,cb,ai){const w=G.init.weather,m=G.init.markers[F];const SZ=91,per=x=>x>=61?3:x>=31?2:1;
  const ahead=w.circ>m.circ||(w.circ===m.circ&&w.pos>m.pos);const b=el('div');
  b.appendChild(el('div','info','Comienza la ronda de acción de <b>'+ES[F]+'</b>'+(ai?' (IA)':'')+' · turno '+G.turn+' · clima actual: <b>'+WXES[G.weather]+'</b>.'));
  let ntp=false;
  if(ahead)b.appendChild(el('div','info','El marcador de clima va por delante del marcador de iniciativa de '+ES[F]+': <b>no hay tirada de clima</b> en esta ronda. Después se rellena la pista de acción con marcadores del cup.'));
  else{let lead=null;for(const f of Object.keys(G.init.markers)){const x=G.init.markers[f];if(!lead||x.circ>lead.circ||(x.circ===lead.circ&&x.pos>lead.pos))lead=x;}
    const limit=lead.circ>m.circ?SZ+lead.pos:lead.pos;const maxT=Math.min(m.pos+12,limit);ntp=maxT>SZ;const pc=per(m.pos)!==per(Math.min(maxT,SZ));
    b.appendChild(el('div','info','El marcador de clima NO va por delante: se tirará <b>2d6 de clima</b> (sin modificadores). El marcador avanza esa cantidad desde tu casilla de iniciativa ('+m.pos+'), sin pasar el marcador de iniciativa más adelantado ('+lead.pos+').'
      +(ntp?' <b>Con la tirada suficiente se rebasa la casilla 91 y empieza un NUEVO TURNO</b> (cap. 12).':'')+(pc&&!ntp?' Puede cambiar el periodo (y el clima).':'')+' Los dados no se conocen aún.'));
    b.appendChild(weatherTableEl());
    const im=el('div','');im.style.cssText='display:flex;gap:6px;margin-top:6px';for(const k of['fair','mud','snow']){im.insertAdjacentHTML('beforeend','<img style="height:min(70px,14vh)" alt="'+WXES[k]+'" src="img/'+encodeURIComponent(WXIMG[k])+'">');}b.appendChild(im);
    if(ntp)b.insertAdjacentHTML('beforeend','<img style="display:block;max-width:100%;max-height:38vh;object-fit:contain;margin:6px auto 0" alt="Nuevo turno" src="img/'+encodeURIComponent('Aid New Turn.jpg')+'">');}
  modal('Ronda de acción: clima',b,[btn('OK',()=>{closeModal();cb();},'pri')],{closable:false});}
function aiPreModal(F,a,go){if(cfg.quietAuto||cfg.mode!=='ai')return false;
  if(a.t==='begin'){beginAnnounce(F,go,true);return true;}
  if(a.t==='decide'&&G.pending&&G.pending.type==='combat_confirm'&&G.combat&&G.combat.preview){const pv=G.combat.preview,b=el('div');
    b.appendChild(el('div','info','Combate de '+ES[F]+' (IA) en <b>'+G.combat.target+'</b>: fuerza atacante '+pv.a+' · defensora '+pv.d+' → columna <b>'+pv.column+'</b>, modificador <b>'+(pv.mod>=0?'+':'')+pv.mod+'</b>. Se tirarán 2d6; el número necesario para cada resultado está en la tabla.'));b.appendChild(combatTableEl(pv,pv.mod));
    modal('Combate (IA): tabla antes de tirar',b,[btn('OK, tirar 2d6',()=>{closeModal();go();},'pri')],{closable:false});return true;}
  return false;}
function aiMove(){thinking=true;updateHud();clearPick();closeSheet();clearTimeout(aiTimer);
  aiTimer=setTimeout(()=>{try{const F=actingFaction();const ais={w:WEIGHTS,level:cfg.level,rng:rngUI,traj:null};const a=AI.choose(G,ais);
      const go=()=>{thinking=false;busy=false;const pre=G.log.length;G.notices=[];En.step(G,a.t==='decide'?{t:'decide',d:a.d}:a);const nn=G.notices.slice();aiReport(F,nn,()=>{afterStep();});};
      if(aiPreModal(F,a,go)){thinking=false;busy=true;return;}go();}
    catch(e){thinking=false;console.error(e);toast('Error IA: '+e.message,6000);}},cfg.aiDelay??60);}
function aiReport(F,ns,cb){const keys=ns.filter(n=>['card_played','combat_roll','unit_eliminated','airdrop','sw_roll','game_end','retreat','advance','fleet_removed'].includes(n.type));
  const humanInvolved=ns.some(n=>n.type==='card_played')||ns.some(n=>n.type==='combat_roll');
  if(humanInvolved&&cfg.mode==='ai'){const b=el('div');for(const n of ns){const t=fmtNotice(n);const dd=noticeDice(n);if(dd&&t)b.appendChild(diceEl(dd));if(t){b.appendChild(el('div','info',t));}}
    for(const n of ns)if(n.type==='card_played'){const c=cardEl(n.card,{big:true});b.appendChild(c);}
    for(const n of ns)LOG.push(fmtNotice(n)||'');
    modal('Jugada de '+ES[F]+' (IA)',b,[btn('OK',()=>{closeModal();cb();},'pri')],{closable:false});return;}
  cb();}
function humanTurn(F){clearPick();
  const L=En.legalActions(G);
  if(!G.pending&&L.length===1&&['begin','resolveNT','resolveEvent','endOrder','passNoOrder'].includes(L[0].t)){const d=describeAuto(L[0]);
    if(d){busy=true;if(L[0].t==='begin'){beginAnnounce(F,()=>{busy=false;stepG(L[0]);});return;}info(d[0],d[1],'OK',()=>{busy=false;stepG(L[0]);});return;}stepG(L[0]);return;}
  if(G.phase==='pick'&&!G.pending)return pickUI(F,L);
  if(G.phase==='hq_choose')return hqUI(F,L);
  if(G.pending)return pendingUI(G.pending,F);
  stepG(L[0]);}
// ---------- elección de orden ----------
function ordImg(id){const o=ORDIMG[id];return o?o.img:null;}
const BOXNAME={sw1:'Casilla SW 1',sw2:'Casilla SW 2',sw3:'Casilla SW 3',sw:'Casilla SW',hq:'Casilla HQ',recruit:'Casilla Recruit',recruit1:'Casilla Recruit 1',recruit2:'Casilla Recruit 2',mech1:'Casilla Mechanize 1',mech2:'Casilla Mechanize 2',mechanize:'Casilla Mechanize',pw:'Casilla Partisanos',matshort:'Casilla Escasez de material',cmdfail:'Casilla Fallo de mando'};
// v061 (cosmético): la hoja de elección de orden mostraba ids internos (wst_r5); ahora nombra la casilla del display
function boxLabel(b){if(!b)return 'jugar';if(BOXNAME[b])return BOXNAME[b];const o=ORDIMG[b];if(!o)return b;return 'Casilla '+(ORDNAME[o.kind]||o.kind||b)+(o.mp?' '+o.mp+' PM':'')+(o.attacks?' '+o.attacks+' at.':'');}
function ordText(id){const o=ORDIMG[id];if(!o)return id;return (ORDNAME[o.kind]||o.kind||id)+(o.cost!==undefined?' · coste '+o.cost:'')+(o.mp?' · '+o.mp+' PM':'')+(o.attacks?' · '+o.attacks+' ataque(s)':'');}
function pickUI(F,L){const b=openSheet(ES[F]+': elige una orden (pista de acción)',true);
  b.appendChild(el('div','info','Toca un marcador de la pista de acción o de tu casilla de planificación. El coste sube 1 por cada marcador que dejes por delante.'));
  const wrap=el('div','cards');const seen={};
  const groups={};for(const a of L){if(a.t==='pick'){(groups['i'+a.idx]=groups['i'+a.idx]||{idx:a.idx,id:G.track[a.idx],acts:[]}).acts.push(a);}}
  for(const g of Object.values(groups)){const c=el('div','card');const im=ordImg(g.id);c.innerHTML=(im?'<img src="img/'+encodeURIComponent(im)+'">':'')+'<div>'+ordText(g.id)+'</div><div class="small">desde coste '+Math.min(...g.acts.map(x=>x.cost))+'</div>';
    c.onclick=()=>chooseOrderOpts(g,F);wrap.appendChild(c);}
  const pl=L.filter(a=>a.t==='pickPlanning');
  if(pl.length){const id=G.orders[F].planning;const c=el('div','card');const im=ordImg(id);c.innerHTML=(im?'<img src="img/'+encodeURIComponent(im)+'">':'')+'<div>Planificación: '+ordText(id)+'</div>';c.onclick=()=>chooseOrderOpts({id,acts:pl},F);wrap.appendChild(c);}
  b.appendChild(wrap);
  const row=el('div','row');
  for(const a of L.filter(x=>x.t==='toPlanning'))row.appendChild(btn('Guardar '+(ORDIMG[G.track[a.idx]]?ordText(G.track[a.idx]).split(' · ')[0]:G.track[a.idx])+' en planificación (coste '+a.cost+')',()=>{closeSheet();stepG(a);}));
  for(const a of L.filter(x=>x.t==='reseed'))row.appendChild(btn('Rebarajar la pista (coste '+a.cost+')',()=>{closeSheet();stepG(a);}));
  for(const a of L.filter(x=>x.t==='freeAttack'))row.appendChild(btn('Ataque gratuito: '+a.card+' '+(cardDef(a.card).title||''),()=>{closeSheet();stepG(a);},'pri'));
  for(const a of L.filter(x=>x.t==='passNoOrder'))row.appendChild(btn('Pasar',()=>{closeSheet();stepG(a);}));
  b.appendChild(row);aiHint(b);}
const PWTAB={"2":["Montenegro","Croacia"],"3":["Grecia","Francia"],"4":["Ostland","Croacia"],"5":["Croacia","Serbia"],"6":["Ostland","Francia"],"7":["Ucrania","Grecia"],"8":["Unión Soviética","Polonia (Gob. General)"],"9":["Serbia","Italia*"],"10":["Francia","Noruega"],"11":["Albania","Ucrania"],"12":["Ucrania","Polonia (Gob. General)"]};
// Tablas de resolución: se muestran ANTES de la tirada (guerra de partisanos / guerra estratégica)
function rollTableFirst(a,F,go){const k=a.order;if(k!=='pw'&&k!=='sw'&&k!=='cmdfail'){go();return;}
  const b=el('div');
  if(k==='pw'){b.appendChild(el('div','info','Tirada de 2d6 (más los modificadores persistentes): <b>2–4</b> fallo · <b>5–9</b> un partisano · <b>10+</b> dos partisanos.'));
    let t='<table style="width:100%;font-size:13px"><tr><th>2d6</th><th>País (Soviéticos)</th><th>País (Occidente)</th></tr>';for(const [n,c] of Object.entries(PWTAB))t+='<tr><td>'+n+'</td><td>'+c[0]+'</td><td>'+c[1]+'</td></tr>';t+='</table>';
    b.appendChild(el('div','info','Después, por cada partisano, se tira 2d6 en la <b>Tabla de partisanos</b>:'+t+'<div class="small">*Italia: si aún no se ha rendido, se repite la tirada.</div>'));}
  else if(k==='cmdfail')b.appendChild(el('div','info','Fallo de mando: se tira <b>1 dado</b> (más los modificadores persistentes). La otra facción del Eje paga en iniciativa el resultado: <b>1</b> = 1 · <b>2</b> = 2 · <b>3</b> = 3 · <b>4</b> = 4 · <b>5</b> = 5 · <b>6</b> = 6.'));
  else b.appendChild(el('div','info','Tirada de 2d6 (más los modificadores persistentes): <b>2–4</b> fallo · <b>5–9</b> mueves el marcador de guerra estratégica 1 casilla · <b>10+</b> 2 casillas. Tú eliges el sentido del movimiento.'));
  modal(k==='pw'?'Guerra de partisanos: tablas':k==='cmdfail'?'Fallo de mando: tabla':'Guerra estratégica: tabla',b,[btn('OK, tirar',()=>{closeModal();go();},'pri')],{closable:false});}
function chooseOrderOpts(g,F){const b=el('div');b.appendChild(el('div','info','Elige cómo jugar la orden y en qué casilla de tu display.'));
  const m=modal(ordText(g.id).split(' · ')[0],b,[],{closable:true});
  const byOpt={};for(const a of g.acts)(byOpt[a.opt+'|'+a.order]=byOpt[a.opt+'|'+a.order]||[]).push(a);
  for(const [k,list] of Object.entries(byOpt)){const r=el('div','row');r.appendChild(el('span','tag',ORDNAME[list[0].order]||(ORDIMG[list[0].order]&&(ORDNAME[ORDIMG[list[0].order].kind]||ORDIMG[list[0].order].kind))||list[0].order));r.appendChild(el('span','small','coste '+list[0].cost));
    for(const a of list)r.appendChild(btn(boxLabel(a.box),()=>{closeModal();closeSheet();rollTableFirst(a,F,()=>stepG(a));},'pri'));b.appendChild(r);}}
function hqUI(F,L){const b=openSheet(ES[F]+': HQ — elige una de tus órdenes para ejecutar',true);const row=el('div','cards');
  for(const a of L){if(a.t!=='hqChoose')continue;const id=G.orders[F].boxes[a.box];const c=el('div','card');const im=ordImg(id);c.innerHTML=(im?'<img src="img/'+encodeURIComponent(im)+'">':'')+'<div>'+ordText(id)+'</div>';c.onclick=()=>{closeSheet();stepG(a);};row.appendChild(c);}
  b.appendChild(row);aiHint(b);}
// sugerencia de la IA para cualquier decisión (también sirve de respaldo para tipos sin interfaz propia)
function aiHint(container){const row=el('div','row');row.appendChild(btn('💡 Sugerencia de la IA',()=>{const a=AI.choose(G,{w:WEIGHTS,level:'hard',rng:rngUI,traj:null});closeSheet();clearPick();stepG(a.t==='decide'?{t:'decide',d:a.d}:a);}));container.appendChild(row);}
// ---------- decisiones pendientes ----------
const H={};
function submit(d){clearPick();closeSheet();closeModal();stepG({t:'decide',d});}
function pendingUI(p,F){clearPick();const h=H[p.type];
  if(h){try{h(p,F);}catch(e){console.error(e);fallbackUI(p,F,e);}}else fallbackUI(p,F);}
function fallbackUI(p,F,err){fallbackCount++;window.__lastFallback={type:p.type,err:err&&err.message};const b=openSheet(ES[F]+' · '+p.type,true);b.appendChild(el('div','info',p.info||''));if(err)b.appendChild(el('div','info','⚠ '+err.message));
  const pre=el('pre','small');pre.style.whiteSpace='pre-wrap';pre.textContent=JSON.stringify(p,null,1).slice(0,1500);b.appendChild(pre);aiHint(b);}
function titleOf(p,F,t){return ES[F]+' · '+(t||p.info||p.type);}
function sheetFor(p,F,t,tall){const b=openSheet(titleOf(p,F,t),tall);if(p.info&&t)b.appendChild(el('div','info',p.info));return b;}
// ----- tabla de combate (se muestra antes de tirar) -----
function combatTableEl(pv,mod){const T=geo.combat;const col=Math.max(-4,Math.min(8,pv.column));const ci=T.cols.indexOf(col);const t=el('table','t');
  let hd='<tr><th>2d6'+(mod?(' '+(mod>0?'+':'')+mod):'')+'</th><th class="hl">Col '+col+'</th><th>Atac.</th><th>Def.</th></tr>';t.innerHTML=hd;
  const keys=['<=2','3','4','5','6','7','8','9','10','11','>=12'];
  for(const k of keys){const c=T.rows[k][ci];const tot=k==='<=2'?2:k==='>=12'?12:+k;const need=tot-mod;
    // v057: etiqueta exacta del 2d6 BRUTO que da esa fila (fila ≤2: dado bruto ≤ 2−mod; fila ≥12: ≥ 12−mod; el 2d6 bruto va de 2 a 12)
    const lab=k==='<=2'?(need<2?'imposible':need===2?'2':'≤'+need):k==='>=12'?(need>12?'imposible':need===12?'12':'≥'+need):(need<2||need>12?'imposible':need);
    t.insertAdjacentHTML('beforeend','<tr><td>'+lab+' → '+k+'</td><td class="hl">'+(c.s?'S ':'')+(c.g?'G ':'')+'</td><td>'+c.a+'</td><td>'+c.d+'</td></tr>');}
  return t;}
H.combat_confirm=function(p,F){const cb=G.combat;const pv=cb.preview;const b=openSheet(titleOf(p,F,'Combate en '+cb.target),true);
  b.appendChild(el('div','info','Fuerza atacante '+pv.a+' · defensora '+pv.d+' · diferencia '+pv.diff+' → columna '+pv.column+'. Modificador de dado: '+(pv.mod>=0?'+':'')+pv.mod+'. El resultado de la tabla se aplica tras sumar el modificador al 2d6.'));
  b.appendChild(combatTableEl(pv,pv.mod));
  const r=el('div','row');r.appendChild(btn('🎲 Tirar 2d6',()=>{closeSheet();stepG({t:'decide',d:{ok:true}});},'pri'));b.appendChild(r);};
H.combat_cards=function(p,F){const cb=G.combat;const b=openSheet(titleOf(p,F,(p.role==='att'?'Atacante':'Defensor')+': cartas de '+(p.cardType==='hq'?'HQ':'combate')),true);
  b.appendChild(el('div','info','Combate en '+cb.target+' · puedes jugar '+(p.cardType==='hq'?'UNA carta HQ':'las cartas de combate que quieras')+'.'));
  const sel=new Set();const wrap=el('div','cards');
  for(const o of p.options){const c=cardEl(o.card);c.onclick=()=>{if(sel.has(o.card)){sel.delete(o.card);c.classList.remove('sel');}else{if(p.cardType==='hq')for(const x of sel)sel.delete(x),[...wrap.children].forEach(y=>y.classList.remove('sel'));sel.add(o.card);c.classList.add('sel');}};
    if(o.pips!==undefined)c.appendChild(el('div','small','+'+o.pips+' fuerza · DRM '+o.drm));wrap.appendChild(c);}
  b.appendChild(wrap);const r=el('div','row');r.appendChild(btn('Jugar seleccionadas',()=>submit({play:[...sel]}),'pri'));r.appendChild(btn('No jugar',()=>submit({play:[]})));b.appendChild(r);};
H.react_offer=function(p,F){const b=modal('Reacción con '+p.react+' · '+ES[p.faction],'',[],{closable:false});const body=b.querySelector('.mb');
  body.appendChild(el('div','info',p.info||('Puedes jugar '+p.react+' contra '+p.card)));body.appendChild(cardEl(p.react,{big:true}));
  const mf=el('div','mf');mf.appendChild(btn('No jugar',()=>submit({play:false})));
  if(p.react==='A16'&&p.partisans&&p.partisans.length)for(const x of p.partisans)mf.appendChild(btn('Partisano en '+x.hex,()=>submit({play:true,choice:'partisan',id:x.id}),'warn'));
  mf.appendChild(btn(p.react==='A16'?'Cancelar la carta y robarla':'Jugar '+p.react,()=>submit({play:true,choice:'take'}),'pri'));b.appendChild(mf);};
H.w11_offer=function(p,F){const b=modal('Reacción · W11 Naval Assets · '+ES[p.faction],'',[],{closable:false});const body=b.querySelector('.mb');
  body.appendChild(el('div','info',p.info+' Si juegas W11, la facción OKW descarta una carta de acción al azar.'));body.appendChild(cardEl('W11',{big:true}));
  const mf=el('div','mf');mf.appendChild(btn('No jugar',()=>submit({play:false})));mf.appendChild(btn('Jugar W11',()=>submit({play:true}),'pri'));b.appendChild(mf);};
H.air_rebase=function(p,F){const b=modal('Rebase aéreo · '+ES[p.faction],'',[],{closable:false});const body=b.querySelector('.mb');
  body.appendChild(el('div','info',p.info+'. Está en el hex '+p.from+'.'));
  const ch=[...(p.options||[]).map(h=>({k:h,d:{hex:h},t:'hex '+h})),...(p.areas||[]).map(a=>({k:a,d:{area:a},t:'área '+a}))]; // 2.3.2: hex o área terrestre apto más cercano (Occidente: Reino Unido / Oriente Medio)
  const mf=el('div','mf');if(ch.length===1)mf.appendChild(btn('OK · reubicar a '+ch[0].t,()=>submit(ch[0].d),'pri'));
  else{body.appendChild(el('div','small','Hay varias opciones igual de cercanas: elige una.'));for(const c of ch)mf.appendChild(btn('Reubicar a '+c.t,()=>submit(c.d),'pri'));}
  b.appendChild(mf);};
H.fate_offer=function(p,F){const b=modal('Fate · '+ES[p.faction],'',[],{closable:false});const body=b.querySelector('.mb');body.appendChild(el('div','info',p.info));
  body.appendChild(diceEl(p.roll));body.appendChild(el('div','info','→ '+p.modified));body.appendChild(cardEl(p.card));
  const mf=el('div','mf');mf.appendChild(btn('No jugar',()=>submit({play:false})));mf.appendChild(btn('Obligar a repetir',()=>fateTableFirst(p,()=>submit({play:true})),'pri'));b.appendChild(mf);};
H.roll_fate=function(p,F){const b=modal('Fate / W3 · '+ES[p.faction],'',[],{closable:false});const body=b.querySelector('.mb');body.appendChild(el('div','info',p.info));
  body.appendChild(diceEl(p.roll));body.appendChild(el('div','info','= '+p.total));body.appendChild(cardEl(p.card));
  const mf=el('div','mf');mf.appendChild(btn('No jugar',()=>submit({play:false})));mf.appendChild(btn('Repetir la tirada',()=>fateTableFirst(p,()=>submit({play:true})),'pri'));b.appendChild(mf);};
H.a11_flip=function(p,F){const b=sheetFor(p,F,'Heavy Tanks: voltea '+Math.min(p.n,p.options.length)+' unidad(es)',true);const sel=new Set();const need=Math.min(p.n,p.options.length);
  const hexes=p.options.map(i=>G.units[i].hex);mapPick({hexes,onHex:h=>{const ids=p.options.filter(i=>G.units[i].hex===h&&!sel.has(i));if(!ids.length)return;pickUnitAtHex(h,ids,'Unidad a voltear',id=>{sel.add(id);hl.sel=new Set([...sel].map(i=>G.units[i].hex));draw();cnt();});}});
  const c=el('div','info','');b.appendChild(c);const cnt=()=>{c.textContent='Seleccionadas '+sel.size+'/'+need;};cnt();
  b.appendChild(btn('Confirmar',()=>{if(sel.size!==need)return toast('Faltan unidades');submit({ids:[...sel]});},'pri'));};
H.combat_fw=function(p,F){info('Fighting Withdrawal',p.info,'OK',()=>submit({ok:true}));};
H.sit_airdrop_roll=function(p,F){const b=sheetFor(p,F,'Airdrop: tirada en '+p.hex,true);const t=el('table','t');t.innerHTML='<tr><th>1d6</th><th>Resultado</th></tr>'+p.table.map(r=>'<tr><td class="hl">'+r.range[0]+(r.range[1]!==r.range[0]?'–'+r.range[1]:'')+'</td><td>'+r.do+'</td></tr>').join('');b.appendChild(t);
  b.appendChild(btn('🎲 Tirar',()=>submit({}),'pri'));};
// ----- impactos, retirada y avance -----
H.apply_hits=function(p,F){const cb=G.combat;const b=openSheet(titleOf(p,F,(p.side==='att'?'El atacante':'El defensor')+' sufre '+p.hits+' impacto(s)'),true);
  const losses=[];const st={};for(const o of p.options)st[o.id]={steps:G.units[o.id].steps,flip:o.canFlip};let retreat=0;
  const lst=el('div');b.appendChild(lst);
  const rule=[];if(p.mustFlipFirst)rule.push('El primer impacto debe voltear una unidad blindada.');if(p.mustReduceFortress)rule.push('El primer impacto debe reducir una fortaleza.');
  if(rule.length)b.appendChild(el('div','info',rule.join(' ')));
  const parts=(p.partisans||[]).filter(i=>G.partisans[i]&&G.partisans[i].hex);
  const need=()=>Math.min(p.hits-retreat,p.options.reduce((t,o)=>t+G.units[o.id].steps+(o.canFlip?1:0),0)+parts.length);
  function render(){lst.innerHTML='';lst.appendChild(el('div','info','Impactos por asignar: '+(need()-losses.length)+(p.canRetreat?' · retirada: '+retreat+' hex (cada hex de retirada absorbe 1 impacto, máx. '+p.retreatMax+')':'')));
    for(const o of p.options){const u=G.units[o.id];const s=st[o.id];const r=el('div','stackitem');const i=el('img');i.src='img/'+encodeURIComponent(unitImg(u));r.appendChild(i);r.appendChild(el('div','t','<b>'+u.name+'</b><div class="small">pasos '+s.steps+(s.flip?' · puede voltearse':'')+(o.fortress?' · fortaleza':'')+'</div>'));
      const can=losses.length<need();const capLeft=p.options.reduce((t,q)=>t+st[q.id].steps+(st[q.id].flip?1:0),0)+parts.filter(i=>!losses.some(l=>l.partisan===i)).length;
      const first=losses.length===0;
      if(s.flip&&s.steps>0&&can&&!(p.mustReduceFortress&&first))r.appendChild(btn('Voltear',()=>{losses.push({id:o.id,kind:'flip'});s.flip=false;render();},'warn'));
      if(s.steps>0&&can&&!(s.flip&&s.steps===1&&need()-losses.length>=capLeft)&&!(p.mustFlipFirst&&first&&p.options.some(x=>st[x.id].flip))&&!(p.mustReduceFortress&&first&&!o.fortress))r.appendChild(btn('−1 paso',()=>{losses.push({id:o.id,kind:'step'});s.steps--;render();},'warn'));lst.appendChild(r);}
    for(const pid of parts){if(losses.some(l=>l.partisan===pid))continue;const r=el('div','stackitem');r.appendChild(el('div','t','Partisano '+pid));if(losses.length<need()&&!p.mustFlipFirst)r.appendChild(btn('Eliminar',()=>{losses.push({partisan:pid});render();},'warn'));lst.appendChild(r);}
    const r2=el('div','row');
    const undo=()=>{const l=losses.pop();if(!l)return;if(l.kind==='flip')st[l.id].flip=true;else if(l.kind==='step')st[l.id].steps++;};
    if(losses.length)r2.appendChild(btn('Deshacer',()=>{undo();render();}));
    if(p.canRetreat&&p.retreatMax){if(retreat<p.retreatMax)r2.appendChild(btn('Retirar +1 hex (absorbe 1 impacto)',()=>{retreat++;while(losses.length>need())undo();render();}));if(retreat>0)r2.appendChild(btn('Retirar −1 hex',()=>{retreat--;render();}));}
    r2.appendChild(btn('Confirmar',()=>{if(losses.length!==need())return toast('Asigna todos los impactos ('+(need()-losses.length)+')');submit({losses,retreatHexes:retreat});},'pri'));lst.appendChild(r2);}
  render();};
H.retreat=function(p,F){const b=sheetFor(p,F,'Retirada: '+p.hexes+' hex(es)',true);const moves={},pm={};const ids=Object.keys(p.options).filter(i=>p.options[i].length);const pids=Object.keys(p.partisanOptions||{}).filter(i=>(p.partisanOptions[i]||[]).length);
  const todo=[...ids.map(i=>({k:'u',id:i})),...pids.map(i=>({k:'p',id:i}))];let cur=0;
  function next(){if(cur>=todo.length){const r=btn('Confirmar retirada',()=>submit({moves,partisanMoves:pm}),'pri');b.innerHTML='';b.appendChild(el('div','info','Retirada lista.'));b.appendChild(r);clearPick();return;}
    const t=todo[cur];let opts=t.k==='u'?p.options[t.id]:p.partisanOptions[t.id];
    if(t.k==='u'){const tos={};for(const [i,h] of Object.entries(moves))(tos[h]=tos[h]||[]).push(i); // apilamiento del grupo (A.1)
      const okH=opts.filter(h=>PM.stackOk(G,[...(tos[h]||[]),t.id],h,G.units[t.id].faction));
      if(okH.length)opts=okH;else if(p.groupStuck){cur++;return next();}}const name=t.k==='u'?G.units[t.id].name:'partisano';b.innerHTML='';b.appendChild(el('div','info','Retira: '+name+' ('+(cur+1)+'/'+todo.length+')'));
    if(opts.length===1&&false){}mapPick({hexes:opts,onHex:h=>{(t.k==='u'?moves:pm)[t.id]=h;cur++;next();}});}
  const stuck=(p.stuck||[]);if(stuck.length)b.appendChild(el('div','info','Sin ruta (se eliminan): '+stuck.map(i=>G.units[i].name).join(', ')));
  if(!todo.length){b.appendChild(btn('Confirmar',()=>submit({moves,partisanMoves:pm}),'pri'));}else next();};
H.advance=function(p,F){const b=sheetFor(p,F,'Avance a '+p.target,true);const sel=new Set();const ids=p.options.map(o=>o.id);b.appendChild(el('div','info','Hasta 2 unidades pueden avanzar al hex vacío. Toca el hex de origen o usa la lista.'));
  const flip=new Set();
  const lst=el('div');b.appendChild(lst);
  function render(){lst.innerHTML='';for(const o of p.options){const u=G.units[o.id];const r=el('div','stackitem');const i=el('img');i.src='img/'+encodeURIComponent(unitImg(u));r.appendChild(i);r.appendChild(el('div','t','<b>'+u.name+'</b><div class="small">'+u.hex+' · '+u.steps+' pasos</div>'));
      const on=sel.has(o.id);r.appendChild(btn(on?'✔ Avanza':'Avanzar',()=>{if(on)sel.delete(o.id);else{if(sel.size>=2)return toast('Máximo 2');if(!PM.stackOk(G,[...sel,o.id],p.target,G.combat.F))return toast('Límite de apilamiento');sel.add(o.id);}render();},on?'pri':''));
      if(o.canFlipFort&&!on)r.appendChild(btn(flip.has(o.id)?'✔ Voltear':'Voltear tropas de fortaleza',()=>{flip.has(o.id)?flip.delete(o.id):flip.add(o.id);render();}));lst.appendChild(r);}
    lst.appendChild(btn('Confirmar',()=>submit({advance:[...sel],flip:[...flip]}),'pri'));lst.appendChild(btn('No avanzar',()=>submit({advance:[],flip:[...flip]})));}
  render();};
// ----- Redeploy (movimiento) -----
H.redeploy=function(p,F){const map=En.getMap();const o=PM.options(G,map);const b=openSheet(titleOf(p,F,'Redeploy · PM '+(G.perf?G.perf.mp:'')),false);
  const hexes=o.groups.map(g=>g.hex);
  b.appendChild(el('div','info','Toca un hex resaltado para mover sus unidades.'+(o.p2pLeft!==undefined?' Puerto a puerto: '+o.p2pLeft+' pasos.':'')));
  const row=el('div','row');b.appendChild(row);
  row.appendChild(btn('Terminar movimiento',()=>submit({kind:'end'}),'pri'));
  if(o.flips&&o.flips.length)row.appendChild(btn('Voltear tropas de fortaleza ('+o.flips.length+')',()=>{stackPick('Voltear tropas de fortaleza',o.flips.map(i=>({id:i,img:unitImg(G.units[i]),label:pieceLabel({k:'unit',o:G.units[i]})})),id=>submit({kind:'flip',id}),{force:true});}));
  const fo=PM.fleetOptions(G,map);if(fo.length)row.appendChild(btn('Mover flotas',()=>fleetUI(fo)));
  const bo=PM.beachOptions(G,map);if(bo.length)row.appendChild(btn('Colocar cabeza de playa',()=>beachUI(bo)));
  const po=PM.partisanOptions(G,map);if(po.length)row.appendChild(btn('Mover partisanos ('+po.length+')',()=>partisanUI(po)));
  aiHint(b);
  mapPick({hexes,onHex:h=>selectGroup(h,o.groups.find(g=>g.hex===h),map)});};
function selectGroup(h,g,map){const items=g.ids.map(i=>({id:i,img:unitImg(G.units[i]),label:pieceLabel({k:'unit',o:G.units[i]})}));
  const go=ids=>moveDest(ids,map);
  if(items.length===1){go([items[0].id]);return;}
  const b=el('div');const sel=new Set(g.ids);const list=el('div');b.appendChild(list);
  function render(){list.innerHTML='';for(const it of items){const r=el('div','stackitem');if(it.img){const i=el('img');i.src='img/'+encodeURIComponent(it.img);r.appendChild(i);}r.appendChild(el('div','t','<b>'+it.label+'</b>'));
      r.appendChild(btn(sel.has(it.id)?'✔ Mover':'No mover',()=>{sel.has(it.id)?sel.delete(it.id):sel.add(it.id);render();},sel.has(it.id)?'pri':''));list.appendChild(r);}}
  render();modal('Unidades en '+(String(h)==='1234'?'Oriente Medio':h)+' — elige cuáles mover',b,[btn('Continuar',()=>{if(!sel.size)return;closeModal();go([...sel]);},'pri'),btn('Elegir una sola…',()=>{closeModal();stackPick('Elegir',items,id=>go([id]),{force:true});})],{closable:true});}
function moveDest(ids,map){const d=PM.destinations(G,map,ids);const p2=PM.p2pDestinations(G,map,ids);const bb=openSheet('Mover '+ids.length+' unidad(es)',false);
  bb.appendChild(el('div','info',ids.map(i=>G.units[i].name).join(', ')));
  const row=el('div','row');bb.appendChild(row);row.appendChild(btn('Cancelar',()=>{clearPick();pendingUI(G.pending,actingFaction());}));
  const mapHexes=d.map(String);const p2hexes=p2.filter(x=>!String(x.to).startsWith('area:')).map(x=>String(x.to));
  if(p2.length){row.appendChild(el('span','small','Azul = puerto a puerto'));
    for(const x of p2.filter(x=>String(x.to).startsWith('area:')))row.appendChild(btn('→ '+String(x.to).slice(5),()=>submit({kind:'p2p',ids,to:x.to}),'warn'));}
  hl.hexes=new Set([...mapHexes,...p2hexes]);hl.color='#ffd35a';draw();
  tapHandler=h=>{if(mapHexes.includes(h)){submit({kind:'move',ids,to:h});return true;}if(p2hexes.includes(h)){const x=p2.find(y=>String(y.to)===h);const conts=(x.cont||[]);
      if(conts.length){info('Puerto a puerto con riesgo',"La ruta atraviesa áreas con flota enemiga lista ("+conts.join(', ')+"): puede haber intercepción (9.1). ¿Continuar?",'Continuar',()=>submit({kind:'p2p',ids,to:h}));}else submit({kind:'p2p',ids,to:h});return true;}return false;};
  focusOn([...mapHexes,...p2hexes].slice(0,60));}
function partisanUI(po){const b=el('div');b.appendChild(el('div','info','Un partisano ignora las unidades de combate y no cruza la frontera de su país (2.2). Elige partisano y destino.'));
  for(const g of po){const r=el('div','stackitem');r.appendChild(el('div','t','<b>Partisano en '+g.hex+'</b><div class="small">'+g.dests.length+' destinos</div>'));
    r.appendChild(btn('Mover…',()=>{closeModal();clearPick();hl.hexes=new Set(g.dests);hl.color='#ffd35a';draw();tapHandler=h=>{if(g.dests.includes(h)){submit({kind:'pmove',id:g.id,to:h});return true;}return false;};focusOn(g.dests.slice(0,60));}));b.appendChild(r);}
  modal('Mover partisanos',b,[],{closable:true});}
function fleetUI(fo){const b=el('div');for(const g of fo){const r=el('div','stackitem');const f=G.fleets[g.ids[0]];const im=img(fleetImg(f));if(im){const i=el('img');i.src=im.src;r.appendChild(i);}
    r.appendChild(el('div','t','<b>'+g.ids.map(i=>G.fleets[i].name).join(', ')+'</b><div class="small">'+(f.area||'')+'</div>'));
    const dd=el('div','row');for(const dst of g.dests)dd.appendChild(btn('→ '+dst.to,()=>{closeModal();const risk=(dst.cont||[]).length;const go=()=>submit({kind:'fleet',ids:g.ids,to:dst.to});risk?info('Movimiento naval',"Atraviesa áreas contestadas ("+dst.cont.join(', ')+"): puede haber intercepción.",'Continuar',go):go();}));
    r.appendChild(dd);b.appendChild(r);}modal('Mover flotas',b,[],{closable:true});}
function beachUI(bo){const g=bo[0];const items=g.markers.map(m=>({id:m,label:'Marcador de cabeza de playa '+m}));
  const go=m=>{const hs=g.hexes.map(x=>x.hex);mapPick({hexes:hs,onHex:h=>submit({kind:'beach',marker:m,hex:h})});const bb=openSheet('Cabeza de playa: elige el hex de playa',false);bb.appendChild(el('div','info','Coste en puntos de transporte: '+g.hexes.map(x=>x.hex+'='+x.cost).join(', ')));bb.appendChild(btn('Cancelar',()=>{clearPick();pendingUI(G.pending,actingFaction());}));};
  items.length===1?go(items[0].id):stackPick('Marcador',items,go,{force:true});}
// ----- Menú de ataque -----
H.attack_menu=function(p,F){const map=En.getMap();const o=AT.options(G,map);const b=openSheet(titleOf(p,F,'Ataques restantes: '+p.left),false);
  b.appendChild(el('div','info','Toca un hex enemigo resaltado para declarar un ataque.'));
  const row=el('div','row');b.appendChild(row);row.appendChild(btn('Terminar ataques',()=>submit({kind:'end'}),'pri'));aiHint(b);
  mapPick({hexes:o.map(x=>x.target),color:'#ff6a5a',onHex:h=>declareUI(o.find(x=>x.target===h),map)});};
function declareUI(t,map){const b=el('div');let prim=t.primary[0];const fl=new Set();
  const pe=ids=>ids.map(i=>({id:i,img:unitImg(G.units[i]),label:pieceLabel({k:'unit',o:G.units[i]}),extra:G.units[i].hex+((t.ranged||[]).includes(i)?' · ataque a distancia':'')}));
  const list=el('div');b.appendChild(list);
  b.appendChild(el('div','info','Ataque a '+t.target+'. Elige el atacante primario y los flanqueadores (opcionales).'));
  function render(){list.innerHTML='';list.appendChild(el('div','info','<b>Primario</b>'));
    for(const it of pe(t.primary)){const r=el('div','stackitem');if(it.img){const i=el('img');i.src='img/'+encodeURIComponent(it.img);r.appendChild(i);}r.appendChild(el('div','t','<b>'+it.label+'</b><div class="small">'+it.extra+'</div>'));
      r.appendChild(btn(prim===it.id?'✔ Primario':'Elegir',()=>{prim=it.id;fl.delete(it.id);render();},prim===it.id?'pri':''));list.appendChild(r);}
    list.appendChild(el('div','info','<b>Flanqueadores</b>'));
    for(const it of pe(t.flankers.filter(i=>i!==prim))){const r=el('div','stackitem');if(it.img){const i=el('img');i.src='img/'+encodeURIComponent(it.img);r.appendChild(i);}r.appendChild(el('div','t','<b>'+it.label+'</b><div class="small">'+it.extra+'</div>'));
      r.appendChild(btn(fl.has(it.id)?'✔ Flanquea':'Añadir',()=>{fl.has(it.id)?fl.delete(it.id):fl.add(it.id);render();},fl.has(it.id)?'pri':''));list.appendChild(r);}}
  render();modal('Declarar ataque',b,[btn('Declarar',()=>{closeModal();submit({kind:'declare',target:t.target,primary:prim,flankers:[...fl]});},'pri')],{closable:true});}
// ----- helpers de decisiones genéricas -----
function cardsChoice(p,F,title,ids,key,extraButtons){const b=sheetFor(p,F,title,true);const w=el('div','cards');
  for(const id of ids){const c=cardEl(id);c.onclick=()=>submit({[key]:id});w.appendChild(c);}b.appendChild(w);const r=el('div','row');for(const x of(extraButtons||[]))r.appendChild(x);b.appendChild(r);return b;}
function labelButtons(p,F,title,opts,mk){const b=sheetFor(p,F,title,true);for(const o of opts)b.appendChild(btn(o.label,()=>submit(mk(o)),o.cls||''));return b;}
function unitThenHex(p,F,title,options,cb,{optional,skip,unitIdKey='id'}={}){const b=sheetFor(p,F,title,false);const r=el('div','row');b.appendChild(r);if(optional)r.appendChild(btn('Omitir',()=>submit(skip||{skip:true})));
  const uhex=o=>{const u=G.units[o[unitIdKey]]||(G.fleets[o[unitIdKey]]);return u&&u.hex;};
  const hexes=[...new Set(options.map(uhex).filter(Boolean))];
  if(!hexes.length){b.appendChild(el('div','info','Elige una opción:'));for(const o of options)b.appendChild(btn((G.units[o[unitIdKey]]||{}).name||o[unitIdKey],()=>destStep(o)));return;}
  function destStep(o){const ds=(o.hexes||o.dests||[]).map(x=>typeof x==='object'?x.to||x.hex:x).map(String);
    if(!ds.length){cb(o,null);return;}
    if(ds.every(x=>!geo.hexes[x])){const bb=openSheet(titleOf(p,F,'Destino'),false);for(const x of ds)bb.appendChild(btn(x,()=>cb(o,x)));return;}
    const bb=openSheet(titleOf(p,F,'Elige el destino'),false);bb.appendChild(btn('Atrás',()=>{clearPick();pendingUI(G.pending,F);}));
    mapPick({hexes:ds.filter(x=>geo.hexes[x]),onHex:h=>cb(o,h)});}
  mapPick({hexes,onHex:h=>{const here=options.filter(o=>uhex(o)===h);pickUnitAtHex(h,here.map(o=>o[unitIdKey]),'Unidad',id=>destStep(here.find(o=>o[unitIdKey]===id)));}});}
H.sit_offer=function(p,F){cardsChoice(p,F,'Carta situacional al inicio de tu orden',p.options,'card',[btn('No jugar ninguna',()=>submit({card:null}),'pri')]);};
H.sit_choose=function(p,F){const b=labelButtons(p,F,'Elige una opción de la carta '+(p.card||''),p.options,o=>({index:o.index}));const d=p.card?cardDef(p.card):null;if(d&&d.text){const t=el('div','info','<b>'+(d.title||p.card)+'</b>: '+String(d.text).replace(/\n/g,'<br>'));b.insertBefore(t,b.firstChild);}}; // v058: las opciones llevan nombres internos de operación; se muestra el texto de la carta para poder elegir
H.sit_discard=function(p,F){cardsChoice(p,F,'Descarta una carta',p.options,'card');};
H.sit_opp_discard=function(p,F){cardsChoice(p,F,'Descarta una carta',p.cards,'card');};
H.sit_axis_discard=function(p,F){cardsChoice(p,F,'El Eje revela su mano y descarta una carta',p.cards,'card');};
H.choice=function(p,F){const b=sheetFor(p,F,'Escasez de material',true);
  for(const o of p.options){if(o.id==='discard'){b.appendChild(btn(o.label,()=>{const bb=openSheet(titleOf(p,F,'Descarta una carta'),true);const w=el('div','cards');for(const id of G.hands[p.faction]){const c=cardEl(id);c.onclick=()=>submit({choice:'discard',card:id});w.appendChild(c);}bb.appendChild(w);}));}
    else b.appendChild(btn(o.label,()=>submit({choice:'pay'})));}};
H.reinforce_choice=function(p,F){const b=sheetFor(p,F,'Elige el tipo de refuerzo',true);const RFL={armored:'Un paso de unidad blindada',infantry:'Un paso de unidad de infantería',minor_infantry:'Un paso de infantería de una menor del Eje',minor_armored:'Un paso de unidad blindada de una menor del Eje'};const lbl=c=>typeof c==='string'?c:(c.label||Object.entries(c).map(([k,v])=>(RFL[k]||k)+(v>1?' ×'+v:'')).join(' + '));p.choice.forEach((c,i)=>b.appendChild(btn(lbl(c),()=>submit({index:i}))));};
H.isolated_choice=function(p,F){const it=p.list[p.i];const b=sheetFor(p,F,'Unidad aislada',true);const u=G.units[it.id];
  b.appendChild(el('div','info',(u?u.name:it.id)+' · '+it.steps+' paso(s) × nivel '+it.level+' = '+it.cost+' de iniciativa'));
  b.appendChild(btn('Eliminar la unidad',()=>submit({choice:'eliminate'}),'warn'));b.appendChild(btn('Pagar '+it.cost+' de iniciativa',()=>submit({choice:'pay'}),'pri'));};
H.sit_unit=function(p,F){unitThenHexless(p,F);};
function unitThenHexless(p,F){const b=sheetFor(p,F,'Elige una unidad',false);const r=el('div','row');b.appendChild(r);if(!p.mandatory)r.appendChild(btn('Ninguna',()=>submit({id:null})));
  const ids=p.options.map(o=>o.id||o);const hexes=[...new Set(ids.map(i=>G.units[i]&&G.units[i].hex).filter(Boolean))];
  mapPick({hexes,onHex:h=>pickUnitAtHex(h,ids.filter(i=>G.units[i]&&G.units[i].hex===h),'Unidad',id=>submit({id}))});}
H.sit_partisan=function(p,F){const b=sheetFor(p,F,p.n?'Elimina '+(p.upTo?'hasta ':'')+p.n+' partisano(s)':'Elimina 1 partisano',true);const sel=new Set();
  const hexes=p.options.map(o=>String(o.hex));
  const lst=el('div');b.appendChild(lst);
  function render(){lst.innerHTML='';for(const o of p.options){const r=el('div','stackitem');const i=el('img');i.src='img/'+encodeURIComponent(partImg(G.partisans[o.id]||o));r.appendChild(i);r.appendChild(el('div','t','Partisano '+ES[o.faction]+' en '+o.hex));
      if(p.n){r.appendChild(btn(sel.has(o.id)?'✔':'Elegir',()=>{if(sel.has(o.id))sel.delete(o.id);else if(sel.size<p.n)sel.add(o.id);render();hl.sel=new Set([...sel].map(i=>G.partisans[i].hex));draw();},sel.has(o.id)?'pri':''));}
      else r.appendChild(btn('Eliminar',()=>submit({id:o.id}),'warn'));lst.appendChild(r);}
    if(p.n){lst.appendChild(btn('Confirmar',()=>{if(!p.upTo&&sel.size<Math.min(p.n,p.options.length))return toast('Elige '+Math.min(p.n,p.options.length));submit({ids:[...sel]});},'pri'));}}
  render();mapPick({hexes,onHex:()=>{}});};
H.sit_reloc=function(p,F){unitThenHex(p,F,'Reubica una unidad',p.options,(o,h)=>submit({id:o.id,hex:h}));};
H.sit_yugo=function(p,F){const b=sheetFor(p,F,'Paso yugoslavo',true);for(const o of p.options){const u=G.units[o.id];
    if(o.kind==='add')b.appendChild(btn('Añadir 1 paso a '+u.name,()=>submit({id:o.id}),'pri'));else b.appendChild(btn('Colocar '+u.name+' (elige hex)',()=>{const bb=openSheet('Elige el hex',false);mapPick({hexes:o.hexes,onHex:h=>submit({id:o.id,hex:h})});}));}};
H.sit_breakout=function(p,F){const b=sheetFor(p,F,'Break Out',false);mapPick({hexes:p.options.map(o=>o.hex),onHex:h=>{const o=p.options.find(x=>x.hex===h);mapPick({hexes:o.dests,onHex:d=>submit({hex:h,dest:d})});}});};
H.sit_strat=function(p,F){unitThenHex(p,F,'Movimiento estratégico',p.options.map(o=>({id:o.id,dests:o.dests})),(o,t)=>submit({id:o.id,to:t}));};
H.sit_portreloc=function(p,F){unitThenHex(p,F,'Reubicación de puerto a puerto',p.options.map(o=>({id:o.id,dests:o.dests})),(o,t)=>submit({id:o.id,to:t}),{optional:p.optional});};
H.sit_airdrop=function(p,F){unitThenHex(p,F,'Airdrop: elige unidad aerotransportada y hex enemigo',p.options,(o,h)=>submit({id:o.id,hex:h}),{optional:true,skip:{id:null}});};
H.sit_beach=function(p,F){const g=p.options[0];const b=sheetFor(p,F,'Cabeza de playa (Naval Dominance)',false);b.appendChild(btn('Omitir',()=>submit({skip:true})));
  mapPick({hexes:g.hexes.map(x=>x.hex),onHex:h=>submit({marker:g.markers[0],hex:h})});};
H.sit_mulberry=function(p,F){const b=sheetFor(p,F,'Mulberry',false);b.appendChild(btn('Omitir',()=>submit({skip:true})));mapPick({hexes:p.options.map(o=>o.hex),onHex:h=>submit({id:p.options.find(o=>o.hex===h).id})});};
H.sit_markers=function(p,F){const b=sheetFor(p,F,'Devuelve marcadores Ops a la reserva',true);const sel=new Set();const w=el('div','cards');
  for(const o of p.options){const c=el('div','card');const im=ordImg(o.marker);c.innerHTML=(im?'<img src="img/'+encodeURIComponent(im)+'">':'')+'<div>'+ordText(o.marker)+'</div>';c.onclick=()=>{sel.has(o.box)?sel.delete(o.box):sel.add(o.box);c.classList.toggle('sel');};w.appendChild(c);}
  b.appendChild(w);b.appendChild(btn('Confirmar',()=>submit({boxes:[...sel]}),'pri'));};
H.sea_attack_offer=function(p,F){const b=modal('Intercepción en '+p.area,'',[],{closable:false});const body=b.querySelector('.mb');
  body.appendChild(el('div','info',p.info));body.appendChild(el('div','info','Diferencia de fuerza: '+p.diff+'. Ataque marítimo: 2d6 + diferencia (+1 si se mueven más de 2 pasos). 4− interdice una flota; 5–9: 1 impacto; 10–14: 2; 15+: 3.'));
  const mf=el('div','mf');mf.appendChild(btn('No atacar',()=>submit({attack:false})));mf.appendChild(btn('🎲 Ataque marítimo',()=>submit({attack:true}),'pri'));b.appendChild(mf);};
H.sea_hits=function(p,F){const b=sheetFor(p,F,'Aplica '+p.hits+' impacto(s) del ataque marítimo',true);const L=[];const fl=p.fleets.slice();const us=p.units.map(u=>({...u}));
  const box=el('div');b.appendChild(box);
  const need0=Math.min(p.hits,fl.length+p.units.reduce((t,u)=>t+u.steps+(u.canFlip?1:0),0));
  function render(){box.innerHTML='';box.appendChild(el('div','info','Faltan '+(need0-L.length)));
    box.appendChild(btn('↺ Reiniciar asignación',()=>{L.length=0;us.splice(0,us.length,...p.units.map(u=>({...u})));render();}));
    if(L.length<need0)for(const id of fl.filter(i=>!L.some(l=>l.id===i&&l.kind==='fleet'))){const f=G.fleets[id];box.appendChild(btn('Interdictar flota '+f.name,()=>{L.push({kind:'fleet',id});render();}));}
    if(L.length<need0)for(const u of us){const un=G.units[u.id];if(u.canFlip&&u.steps>0)box.appendChild(btn('Voltear '+un.name,()=>{u.canFlip=false;L.push({kind:'flip',id:u.id});render();}));if(u.steps>0)box.appendChild(btn('−1 paso '+un.name+' ('+u.steps+')',()=>{u.steps--;L.push({kind:'step',id:u.id});render();}));}
    box.appendChild(btn('Confirmar',()=>{const need=Math.min(p.hits,fl.length+p.units.reduce((t,u)=>t+u.steps+(u.canFlip?1:0),0));if(L.length!==need)return toast('Asigna '+need+' impacto(s)');submit({losses:L});},'pri'));}
  render();};
H.air_remove=function(p,F){const b=sheetFor(p,F,'Quita '+p.n+' unidad(es) aérea(s)',true);const sel=new Set();const w=el('div');b.appendChild(w);
  function render(){w.innerHTML='';for(const id of p.options){const a=G.air[id];const r=el('div','stackitem');const i=el('img');i.src='img/'+encodeURIComponent(airImg(a));r.appendChild(i);r.appendChild(el('div','t','Aire '+ES[a.faction]+(a.elite?' (élite)':'')+' en '+a.hex));
      r.appendChild(btn(sel.has(id)?'✔ Quitar':'Elegir',()=>{sel.has(id)?sel.delete(id):(sel.size<p.n&&sel.add(id));render();hl.sel=new Set([...sel].map(i=>G.air[i].hex));draw();},sel.has(id)?'warn':''));w.appendChild(r);}
    w.appendChild(btn('Confirmar',()=>{if(sel.size!==p.n)return toast('Elige '+p.n);submit({ids:[...sel]});},'pri'));}
  render();mapPick({hexes:p.options.map(i=>G.air[i].hex),onHex:h=>{const id=p.options.find(i=>G.air[i].hex===h&&!sel.has(i))||p.options.find(i=>G.air[i].hex===h);if(!id)return;sel.has(id)?sel.delete(id):(sel.size<p.n&&sel.add(id));render();hl.sel=new Set([...sel].map(i=>G.air[i].hex));draw();}});};
H.air_place=function(p,F){const b=sheetFor(p,F,'Coloca '+p.n+' unidad(es) aérea(s) en una ciudad/ferrocarril con suministro',false);const pl=[];const pool=p.pool.slice();let used=new Set();
  const have=(()=>Object.values(G.air).filter(a=>a.faction===p.faction&&(a.hex||a.land||['United States','United Kingdom','African Colonies','Middle East'].includes(a.box))).length)();
  function step(){b.innerHTML='';if(pl.length>=p.n){b.appendChild(btn('Confirmar',()=>submit({placements:pl}),'pri'));clearPick();return;}
    b.appendChild(el('div','info','Colocación '+(pl.length+1)+'/'+p.n));const cand=pool.filter(x=>!(have+pl.length===0&&x.elite));const list=cand.length?cand:pool;
    let cur=list[0];if(list.length>1){const row=el('div','row');for(const x of list)row.appendChild(btn((x.elite?'Élite':'Normal'),()=>{cur=x;toast('Elegida: '+(x.elite?'élite':'normal'));},''));b.appendChild(row);}
    if((p.areas||[]).length){const row2=el('div','row');for(const ar of p.areas)row2.appendChild(btn('Colocar en '+ar,()=>{pl.push({id:cur.id,area:ar});pool.splice(pool.indexOf(cur),1);step();},''));b.appendChild(row2);} // 10.3 (l1098): áreas Reino Unido / Oriente Medio
    mapPick({hexes:p.hexes.filter(h=>!used.has(h)),onHex:h=>{pl.push({id:cur.id,hex:h});used.add(h);pool.splice(pool.indexOf(cur),1);step();}});}
  step();};
H.partisan_place=function(p,F){const b=sheetFor(p,F,'Coloca un partisano en '+p.country,false);mapPick({hexes:p.hexes,onHex:h=>submit({hex:h})});};
H.sw_track=function(p,F){const b=sheetFor(p,F,'Guerra estratégica: elige un marcador',true);const N={malta:'Asedio de Malta',atlantic:'Batalla del Atlántico',bombing:'Bombardeo estratégico'};
  for(const t of p.tracks)b.appendChild(btn(N[t]+' (casilla '+G.sw[t].box+')',()=>submit({track:t})));};
H.sw_dir=function(p,F){const b=sheetFor(p,F,'Mueve el marcador '+p.steps+' casilla(s)',true);b.appendChild(btn('← Izquierda (ventaja Occidente)',()=>submit({dir:-1}),'pri'));b.appendChild(btn('Derecha (ventaja Eje) →',()=>submit({dir:1})));};
H.sw_adjust=function(p,F){const b=sheetFor(p,F,p.info,true);
  if(p.mode==='remove'){const sel=new Set();const w=el('div');b.appendChild(w);const render=()=>{w.innerHTML='';for(const id of p.options){const f=G.fleets[id];w.appendChild(btn((sel.has(id)?'✔ ':'')+f.name+' ('+f.area+')',()=>{sel.has(id)?sel.delete(id):(sel.size<p.n&&sel.add(id));render();}));}w.appendChild(btn('Confirmar',()=>{if(sel.size!==p.n)return toast('Elige '+p.n);submit({ids:[...sel]});},'pri'));};render();}
  else if(p.mode==='place'){const pl=[];const left=p.options.slice();const step=()=>{b.innerHTML='';if(!left.length){b.appendChild(btn('Confirmar',()=>submit({placements:pl}),'pri'));return;}const id=left[0];b.appendChild(el('div','info','Coloca '+G.fleets[id].name+' en:'));for(const s of p.seas)b.appendChild(btn(s,()=>{pl.push({id,sea:s});left.shift();step();}));};step();}
  else if(p.mode==='air_swap'){let o=p.outs[0],i=p.ins[0];const w=el('div');b.appendChild(w);const render=()=>{w.innerHTML='<div class="info">Unidad a la pantalla:</div>';for(const id of p.outs){const a=G.air[id];w.appendChild(btn((id===o?'✔ ':'')+'Aire '+(a.elite?'élite':'normal')+' en '+(a.hex||a.box),()=>{o=id;render();}));}
      w.insertAdjacentHTML('beforeend','<div class="info">Unidad de la pantalla que entra:</div>');for(const id of p.ins){const a=G.air[id];w.appendChild(btn((id===i?'✔ ':'')+'Aire '+(a.elite?'élite':'normal'),()=>{i=id;render();}));}w.appendChild(btn('Confirmar',()=>submit({out:o,in:i}),'pri'));};render();}};
H.reinforce=function(p,F){reinforceUI(p,F,false);};H.mechanize=function(p,F){reinforceUI(p,F,true);};
function reinforceUI(p,F,mech){const map=En.getMap();const b=sheetFor(p,F,(mech?'Mechanize: ':'Refuerzos: ')+p.n+' paso(s)',true);const assign=[];let left=p.n;const added={};
  const info=el('div','info');b.appendChild(info);const box=el('div');b.appendChild(box);let toWar=0,fromWar=0;
  const cands=p.addCandidates||[];const pool=p.pool||[];
  function pips(u){return Object.values(G.units).filter(x=>x.hex&&x.hex===u.hex&&!x.removed&&ideo(x.faction)===ideo(u.faction)).reduce((t,x)=>t+x.steps+(added[x.id]||0),0)+assign.filter(x=>x.kind==='enter'&&String(x.hex)===String(u.hex)).reduce((t,x)=>t+x.steps,0);}
  function roomAt(u,h,steps){if(String(h)==='1234')return true;const here=Object.values(G.units).filter(x=>x.hex===h&&!x.removed&&ideo(x.faction)===ideo(u.faction));const ex=assign.filter(x=>x.kind==='enter'&&String(x.hex)===String(h));return here.length+ex.length<2&&here.reduce((t,x)=>t+x.steps,0)+ex.reduce((t,x)=>t+x.steps,0)+steps<=6;}
  function render(){info.textContent='Pasos por asignar: '+left+(p.maxShock!=null?' · máx. choque '+p.maxShock:'')+(p.mustMinor?' · primero menores':'');box.innerHTML='';
    const lst=el('div');const mk=(u,label,fn)=>{const r=el('div','stackitem');const i=el('img');i.src='img/'+encodeURIComponent(unitImg(u));r.appendChild(i);r.appendChild(el('div','t','<b>'+u.name+'</b><div class="small">'+(u.hex||u.box)+' · '+(u.steps+(added[u.id]||0))+'/'+DF.R.def(u).maxSteps+'</div>'));r.appendChild(btn(label,fn,'pri'));lst.appendChild(r);};
    const shockUsed=assign.reduce((t,a)=>t+((G.units[a.id]&&DF.R.curType(G.units[a.id])==='shock')?(a.kind==='enter'?a.steps:1):0),0);
    for(const id of cands){const u=G.units[id];const cur=u.steps+(added[id]||0);const isShock=DF.R.curType(u)==='shock';if(left>0&&cur<DF.R.def(u).maxSteps&&pips(u)<6&&!(isShock&&p.maxShock!=null&&shockUsed>=p.maxShock))mk(u,'+1 paso',()=>{added[id]=(added[id]||0)+1;assign.push({kind:'add',id});left--;render();});
      if(mech&&!u.back&&DF.R.def(u).typeBack&&left>0&&!(assign.some(a=>a.id===id&&a.kind==='flip')))mk(u,'Voltear (1 paso)',()=>{assign.push({kind:'flip',id});left--;render();});}
    for(const id of pool){const u=G.units[id];if(assign.some(a=>a.id===id))continue;let max=Math.min(DF.R.def(u).maxSteps,left);if(DF.R.curType(u)==='shock'&&p.maxShock!=null)max=Math.min(max,p.maxShock-shockUsed);if(max<1)continue;if(DF.R.entryHexes&&!entryHexesP(u,p).length)continue;mk(u,'Entrar desde la reserva…',()=>{enterUI(u,max);});}
    box.appendChild(lst);
    if(mech&&p.war!==undefined){box.appendChild(el('div','info','WAR: '+G.war+' (puedes ajustar según la carta)'));}
    const r=el('div','row');r.style.cssText='position:sticky;bottom:-12px;background:#161b20;padding:6px 0;z-index:2;border-top:1px solid #2c3640'; /* v067: «Terminar/Confirmar» siempre visible bajo la lista (antes: bajo el pliegue en 28-67 % de los refuerzos) */if(assign.length)r.appendChild(btn('Deshacer último',()=>{const a=assign.pop();if(a.kind==='add'){added[a.id]--;left++;}else if(a.kind==='flip')left++;else left+=a.steps;render();}));
    r.appendChild(btn(left>0?'Terminar (se pierden '+left+')':'Confirmar',()=>{if(p.mustMinor&&assign.length&&!assign.some(a=>DF.R.isMinor(G.units[a.id]))&&(cands.some(i=>DF.R.isMinor(G.units[i]))||pool.some(i=>DF.R.isMinor(G.units[i])&&entryHexesP(G.units[i],p).length)))return toast('Al menos 1 paso debe ir a una unidad menor del Eje');submit(mech?{assign,toWar,fromWar}:{assign});},'pri'));box.appendChild(r);}
  function enterUI(u,max,chosen){if(!chosen&&max>1){const bb=openSheet('Entrada de '+u.name+': nivel de pasos',false);bb.appendChild(btn('Cancelar',()=>{clearPick();pendingRerender();}));bb.appendChild(el('div','info','7.6.2: la unidad entra con el nivel de pasos que elijas (1–'+max+'), gastando esos pasos.'));for(let k=1;k<=max;k++)bb.appendChild(btn('Entrar con '+k+' paso(s)',()=>enterUI(u,max,k),'pri'));return;}
    const hexes=DF.R.entryHexes?entryHexesP(u,p):[];const steps=chosen||1;const hs=hexes.filter(h=>!String(h).startsWith('area:')&&roomAt(u,String(h),steps));const ar=hexes.filter(h=>String(h).startsWith('area:'));
    const bb=openSheet('Entrada de '+u.name,false);bb.appendChild(btn('Cancelar',()=>{clearPick();pendingRerender();}));if(!hs.length&&!ar.length)bb.appendChild(el('div','info','No hay hexes de entrada válidos para esta unidad.'));ar.forEach(a=>bb.appendChild(btn('Entrar en '+a.slice(5),()=>{assign.push({kind:'enter',id:u.id,steps,hex:a});left-=steps;pendingUI(p,F);})));
    mapPick({hexes:hs,onHex:h=>{assign.push({kind:'enter',id:u.id,steps,hex:h});left-=steps;clearPick();reinforceUI.restore=1;pendingRerender();}});}
  function pendingRerender(){const bb=openSheet((mech?'Mechanize: ':'Refuerzos: ')+p.n+' paso(s)',true);bb.appendChild(info);bb.appendChild(box);render();}
  render();}
H.guard_upgrade=function(p,F){const b=sheetFor(p,F,'Sustituciones de Guardias',true);const pairs=[];const used=new Set();const w=el('div');b.appendChild(w);
  function fill(){const mt={};for(const x of pairs)mt[x.target]=x.guard;const fixed=new Set(pairs.map(x=>x.guard));const aug=(g,seen)=>{for(const t of(p.options[g]||[])){if(seen.has(t))continue;seen.add(t);if(mt[t]===undefined||aug(mt[t],seen)){mt[t]=g;return true;}}return false;};for(const g of p.guards){if(!fixed.has(g))aug(g,new Set());}pairs.length=0;used.clear();for(const t of Object.keys(mt)){pairs.push({guard:mt[t],target:t});used.add(t);}}
  function render(){w.innerHTML='';for(const g of p.guards){if(pairs.some(x=>x.guard===g))continue;const u=G.units[g];w.appendChild(el('div','info','<b>'+u.name+'</b> sustituye a:'));
      for(const t of(p.options[g]||[]).filter(x=>!used.has(x)))w.appendChild(btn(G.units[t].name+' ('+G.units[t].hex+')',()=>{pairs.push({guard:g,target:t});used.add(t);render();}));}
    w.appendChild(el('div','info','Hay que sustituir con todas las Guardias posibles (10.2 E8).'));
    w.appendChild(btn('Completar con las Guardias posibles',()=>{fill();render();}));
    if(pairs.length)w.appendChild(btn('Deshacer',()=>{pairs.length=0;used.clear();render();}));
    w.appendChild(btn('Confirmar',()=>{fill();submit({pairs});},'pri'));}render();};
H.flip_fortress=function(p,F){const b=sheetFor(p,F,'Voltear fortalezas a tropas de fortaleza (opcional)',true);const sel=new Set();const w=el('div');b.appendChild(w);
  function render(){w.innerHTML='';for(const o of p.options){const u=G.units[o.id];w.appendChild(btn((sel.has(o.id)?'✔ ':'')+u.name+' ('+u.hex+')',()=>{sel.has(o.id)?sel.delete(o.id):sel.add(o.id);render();}));}w.appendChild(btn('Confirmar',()=>submit({ids:[...sel]}),'pri'));}render();};
H.air_relocate=function(p,F){const b=sheetFor(p,F,'Aviones occidentales en África (E11)',true);const mv={};const cur0=id=>(G.air[id].elite?'élite':'normal')+' en '+(mv[id]||p.from[id]);
  function render(){b.innerHTML='';clearPick();b.appendChild(el('div','info',p.info));
    for(const id of p.ids){const cur=mv[id]||p.from[id];const row=el('div','row');{const im=el('img');im.src='img/'+encodeURIComponent(airImg(G.air[id]));im.style.cssText='height:34px;vertical-align:middle;margin-right:6px';row.appendChild(im);}row.appendChild(el('span','','Aire '+ES[G.air[id].faction]+(G.air[id].elite?' (élite)':'')+' · hex '+cur+(mv[id]?' (reubicada)':'')));
      row.appendChild(btn('Reubicar',()=>{const taken=new Set(p.ids.filter(x=>x!==id).map(x=>String(mv[x]||p.from[x])));
        b.innerHTML='';b.appendChild(el('div','info','Elige el nuevo hex para el aéreo de '+cur0(id)));b.appendChild(btn('Cancelar',render));
        mapPick({hexes:p.hexes.filter(h=>!taken.has(String(h))),onHex:h=>{mv[id]=String(h);render();}});},''));
      if(mv[id])row.appendChild(btn('Deshacer',()=>{delete mv[id];render();},''));b.appendChild(row);}
    b.appendChild(btn('Confirmar',()=>submit({moves:Object.entries(mv).map(([id,hex])=>({id,hex}))}),'pri'));}
  render();aiHint(b);};
// ---------- paneles: cartas, órdenes, pistas, registro ----------
function handsFor(){if(cfg.mode==='ai'){return cfg.human==='P1'?['SOV','OKW']:['WEST','OKH'];}if(cfg.mode==='hotseat'){const f=G.pending&&G.pending.faction?actingFaction():G.active;return TEAM[f]==='P1'?['SOV','OKW']:['WEST','OKH'];}return[];}
$('b-hand').onclick=()=>{if(!G)return;const b=openSheet('Cartas de acción',true);for(const f of handsFor()){b.appendChild(el('div','info','<span class="tag f-'+f+'">'+ES[f]+'</span> '+(G.hands[f]||[]).length+' carta(s)'));const w=el('div','cards');for(const id of G.hands[f]||[]){const c=cardEl(id);c.onclick=()=>modal(id+' · '+(cardDef(id).title||''),cardEl(id,{big:true}),[],{closable:true});w.appendChild(c);}b.appendChild(w);}
  const cur=G.events;b.appendChild(el('div','info','<b>Eventos</b> — actual: '+(cur.current||'—')+' · pendiente: '+(cur.pending||'—')+' · gastada: '+(cur.spent||'—')));
  const w2=el('div','cards');for(const id of[cur.current,cur.pending].filter(Boolean)){const c=cardEl(id);c.onclick=()=>modal(id,cardEl(id,{big:true}),[],{closable:true});w2.appendChild(c);}b.appendChild(w2);};
$('b-orders').onclick=()=>{if(!G)return;const b=openSheet('Órdenes',true);
  b.appendChild(el('div','info','<b>Pista de acción</b>'));const w=el('div','cards');for(const id of G.track){if(!id)continue;const c=el('div','card');const im=ordImg(id);c.innerHTML=(im?'<img src="img/'+encodeURIComponent(im)+'">':'')+'<div class="small">'+ordText(id)+'</div>';w.appendChild(c);}b.appendChild(w);
  for(const f of['SOV','WEST','OKH','OKW']){const d=G.orders[f];b.appendChild(el('div','info','<span class="tag f-'+f+'">'+ES[f]+'</span> display'+(d.planning?' · planificación: '+ordText(d.planning).split(' · ')[0]:'')));const ww=el('div','cards');
    for(const [bx,id] of Object.entries(d.boxes)){if(!id)continue;const c=el('div','card');const im=ordImg(id);c.innerHTML=(im?'<img src="img/'+encodeURIComponent(im)+'">':'')+'<div class="small">'+bx+'</div>';ww.appendChild(c);}b.appendChild(ww);}};
$('b-track').onclick=()=>{if(!G)return;const b=openSheet('Pistas y estado',true);const ord=I.order(G.init);
  b.appendChild(el('div','info','<b>Iniciativa</b> (de mayor a menor prioridad): '+ord.map(f=>'<span class="tag f-'+f+'">'+ES[f]+' '+G.init.markers[f].pos+(G.init.markers[f].circ?'+'+G.init.markers[f].circ+'v':'')+'</span>').join(' ')));
  b.appendChild(el('div','info','Clima: marcador en '+G.init.weather.pos+' · Turno '+G.turn+' · '+G.weather));
  b.appendChild(el('div','info','<b>VP</b> '+G.vp+' (positivo = soviético) · <b>PT</b> '+G.tp+' · <b>WAR</b> '+G.war));
  const N={malta:'Asedio de Malta',atlantic:'Batalla del Atlántico',bombing:'Bombardeo estratégico'};b.appendChild(el('div','info','<b>Guerra estratégica</b>: '+Object.keys(N).map(t=>N[t]+' '+G.sw[t].box+(G.sw[t].inactive?' (inactiva)':'')).join(' · ')));
  const ob=Object.entries(G.objectives||{});const onm=h=>(geo.hexes[h]&&geo.hexes[h].objective)||({SW_malta:'Asedio de Malta',SW_atlantic:'Batalla del Atlántico',SW_bombing:'Bombardeo estratégico'}[h])||h;b.appendChild(el('div','info','<b>Objetivos</b>: soviéticos '+ob.filter(x=>x[1]==='SOV').map(x=>onm(x[0])).join(', ')+' · occidentales '+ob.filter(x=>x[1]==='WEST').map(x=>onm(x[0])).join(', ')));
  b.appendChild(el('div','info','<b>Mazos</b>: '+Object.entries(G.decks).map(([k,d])=>k+' '+d.draw.length+'/'+d.discard.length).join(' · ')));
  const row=el('div','row');row.appendChild(btn('Reglas',showRules));row.appendChild(btn('Cartas',showCards));b.appendChild(row);};
$('b-log').onclick=()=>{const b=openSheet('Registro',true);const d=el('div','log');for(const t of LOG.slice(-150).reverse())d.appendChild(el('div','',t));b.appendChild(d);};
function showCards(){const b=el('div');const w=el('div','cards');for(const c of allCards()){const e=cardEl(c.id);e.onclick=()=>modal(c.id,cardEl(c.id,{big:true}),[],{closable:true});w.appendChild(e);}b.appendChild(w);modal('Todas las cartas',b,[],{closable:true});}
let RULES=null;async function showRules(){if(!RULES){try{RULES=await(await fetch('rules.txt')).text();}catch(e){RULES='No se pudo cargar el reglamento.';}}
  const b=el('div');const q=el('input');q.placeholder='Buscar en el reglamento…';q.style.cssText='width:100%;padding:8px;border-radius:8px;border:1px solid #556;background:#0c1014;color:#eee;margin-bottom:8px';b.appendChild(q);const pre=el('pre');pre.style.cssText='white-space:pre-wrap;font:12px/1.4 sans-serif;max-height:60vh;overflow:auto';b.appendChild(pre);
  const upd=()=>{const t=q.value.trim().toLowerCase();if(!t){pre.textContent=RULES.slice(0,20000);return;}const lines=RULES.split('\n');const out=[];lines.forEach((l,i)=>{if(l.toLowerCase().includes(t))out.push(lines.slice(Math.max(0,i-1),i+2).join('\n')+'\n—');});pre.textContent=out.slice(0,60).join('\n')||'Sin resultados';};q.oninput=upd;upd();modal('Reglamento',b,[],{closable:true});}
// ---------- fin de partida y aprendizaje ----------
// texto legible del motivo de fin de partida (antes se mostraba el JSON del estado: {"reason":...})
function overReason(g){const o=g.over||{};const R={'10 VP':'el marcador de puntos de victoria llegó a 10','turn8_period3':'fin de la partida (turno 8, tercer periodo de clima)','ve_day':'Día de la Victoria en Europa (VE-Day)','event':'resultado de un evento'};
  let t=/rinde/i.test(o.reason||'')?'Alemania se rinde (todos los objetivos están en manos soviéticas u occidentales)'+(/Berl/.test(o.reason||'')?'; desempate por el control de Berlín':''):(R[o.reason]||String(o.reason||'fin de la partida'));
  const D={'turno 8, periodo 3':'gana la ventaja en puntos de victoria','turno 8: Berlín':'puntos empatados: gana quien controla Berlín','turno 8: cartas':'empate en puntos y Berlín: gana quien tiene más cartas de acción no del Eje','empate':'empate total'};if(o.detail&&D[o.detail])t+=' — '+D[o.detail];
  return 'Motivo: '+t+'.<br>Puntos de victoria: '+(g.vp>0?'+':'')+g.vp+' (positivo = ventaja soviética).';}
let TRAJ={P1:[],P2:[]};
function recordTraj(){try{const F=actingFaction();const pl=TEAM[F];if(!pl)return;if((G.log.length%3)===0)TRAJ[pl].push(AI.features(G,En.getMap(),pl));}catch(e){}}
function showOver(){if(showOver.shown===G.seed+'|'+G.turn)return;showOver.shown=G.seed+'|'+G.turn;const w=AI.winnerOf(G);
  try{if(WEIGHTS&&(TRAJ.P1.length+TRAJ.P2.length)>10){AI.learn(WEIGHTS,TRAJ,w,0.02);LS.set('df_weights',WEIGHTS);}}catch(e){}
  LS.set('df_save',null);const msg=w?'Victoria: '+ES[w]:'Empate';info('Fin de la partida',msg+'<br>'+overReason(G)+'<br><span class="small">La IA ha aprendido de esta partida (se guarda en este dispositivo).</span>','Menú',()=>menu());}
// ---------- menú ----------
$('b-menu').onclick=()=>menu();
function menu(){const root=$('menu'),b=$('menu-body');b.innerHTML='';root.classList.add('open');
  const sel=(id,lab,opts,val)=>{const w=el('div');w.appendChild(el('label','',lab));const s=el('select');s.id=id;for(const [v,l] of opts){const o=el('option','',l);o.value=v;if(v===val)o.selected=true;s.appendChild(o);}w.appendChild(s);return w;};
  const r2=el('div','row2');
  r2.appendChild(sel('m-sc','Escenario',[['Campaign','Campaña (1941)'],['Husky','Husky (1943)'],['Overlord','Overlord (1944)']],cfg.scenario));
  r2.appendChild(sel('m-mode','Modo',[['ai','Contra la IA'],['hotseat','Dos jugadores (mismo dispositivo)'],['aivai','IA contra IA (espectador)']],cfg.mode));b.appendChild(r2);
  const r3=el('div','row2');
  r3.appendChild(sel('m-human','Tu bando (contra IA)',[['P1','Soviéticos + OKW'],['P2','Occidente + OKH']],cfg.human));
  r3.appendChild(sel('m-level','Nivel de la IA',[['easy','Fácil'],['medium','Medio'],['hard','Difícil']],cfg.level));b.appendChild(r3);
  const go=el('button','go','▶ Empezar la partida');go.id='start';go.onclick=()=>{cfg.scenario=$('m-sc').value;cfg.mode=$('m-mode').value;cfg.human=$('m-human').value;cfg.level=$('m-level').value;LS.set('df_cfg',cfg);closeMenu();newGame();};b.appendChild(go);
  const sec=(t,f,cls)=>{const x=el('button','sec'+(cls?' '+cls:''),t);x.onclick=f;return x;};
  if(G&&!G.over)b.appendChild(sec('↩ Volver a la partida en curso',()=>closeMenu(),'back'));
  if(LS.get('df_save',null))b.appendChild(sec('💾 Continuar partida guardada',()=>{closeMenu();loadSaved();}));
  const d1=el('details');d1.appendChild(el('summary','','🛠 Opciones y partidas'));
  d1.appendChild(sec('Exportar partida',()=>{if(!G)return toast('No hay partida');const blob=new Blob([CL.serialize(G)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='downfall_'+G.scenario+'_T'+G.turn+'.json';a.click();}));
  d1.appendChild(sec('Importar partida',()=>{const inp=document.createElement('input');inp.type='file';inp.accept='.json';inp.onchange=async()=>{const t=await inp.files[0].text();try{G=CL.deserialize(t);closeMenu();afterLoad();}catch(e){toast('Archivo no válido');}};inp.click();}));
  d1.appendChild(sec('Reiniciar aprendizaje de la IA',()=>{LS.set('df_weights',null);loadWeights();toast('Pesos de la IA restaurados');}));
  b.appendChild(d1);
  const d2=el('details');d2.appendChild(el('summary','','📦 Uso sin conexión y reglas'));
  d2.appendChild(sec('Descargar para jugar sin conexión',downloadOffline));d2.appendChild(sec('Reglas',showRules));b.appendChild(d2);
  for(const d of [d1,d2])d.addEventListener('toggle',()=>{if(d.open)setTimeout(()=>{try{d.scrollIntoView({block:'nearest',behavior:'smooth'});}catch(e){}},30);});}
function closeMenu(){$('menu').classList.remove('open');}
function newGame(){G=createGame(cfg.scenario,(Math.random()*1e9)>>>0);TRAJ={P1:[],P2:[]};LOG.length=0;afterLoad();}
function loadSaved(){try{G=CL.deserialize(LS.get('df_save'));TRAJ={P1:[],P2:[]};afterLoad();}catch(e){toast('No se pudo cargar');menu();}}
function afterLoad(){thinking=false;busy=false;clearPick();closeSheet();fit();updateHud();setTimeout(tick,50);}
const _step=En.step;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&cfg.auto)LS.set('df_save',CL.serialize(G));});
window.addEventListener('resize',resize);
window.__G=()=>G;window.__test={hexScreen:h=>{const p=hexXY(h);return p?toScreen(p[0],p[1]):null;},focusOn:hs=>focusOn(hs),hlHexes:()=>[...hl.hexes].map(String),toastText:()=>{const t=document.getElementById('toast');return t?t.textContent:'';},piecesAt:h=>piecesAt(h),stackPick:(t,i,cb,o)=>stackPick(t,i,cb,o),inspectHex:h=>inspectHex(h),pieceItems:ps=>pieceItems(ps),beginAnnounce:(F,cb,ai)=>beginAnnounce(F,cb,ai),aiPreModal:(F,a,go)=>aiPreModal(F,a,go),fateTableFirst:(p,go)=>fateTableFirst(p,go),diceEl:(d,cb)=>diceEl(d,cb),stepG:(a,s)=>stepG(a,s),previewAuto:a=>previewAuto(a),afterStep:()=>afterStep(),mapTap:()=>{const hs=[...hl.hexes];if(hs.length&&tapHandler)tapHandler(hs[Math.floor(Math.random()*hs.length)]);},setG:g=>{G=g;},pendingUI:(p,F)=>pendingUI(p,F),humanTurn:F=>humanTurn(F),actingFaction,H,cfg,clearPick,closeSheet,closeModal,get fallbackCount(){return fallbackCount;}};
let fallbackCount=0;
if('serviceWorker' in navigator){const hadCtl=!!navigator.serviceWorker.controller;let reg=null;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadCtl)return;if($('updBar'))return;
    const bar=el('div','');bar.id='updBar';bar.innerHTML='<span>Hay una versión nueva</span>';
    const up=el('button','','Actualizar');up.onclick=()=>{try{if(G&&cfg.auto!==false)LS.set('df_save',CL.serialize(G));}catch(e){}location.reload();};
    const x=el('button','x','✕');x.onclick=()=>bar.remove();bar.appendChild(up);bar.appendChild(x);document.body.appendChild(bar);});
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r;}).catch(()=>{}));
  const chk=()=>{if(reg)reg.update().catch(()=>{});};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk();});window.addEventListener('pageshow',chk);setInterval(chk,30*60*1000);}
async function downloadOffline(){const urls=[];const R0=await fetch('assets.json').then(r=>r.json()).catch(()=>[]);const c=await caches.open('downfall-offline');let n=0;toast('Descargando para uso sin conexión…',60000);
  for(const u of R0){try{if(!(await c.match(u)))await c.add(u);}catch(e){}n++;if(n%40===0)toast('Descargado '+n+'/'+R0.length,60000);}toast('Listo: ya puedes jugar sin conexión',4000);}
(async function init(){cfg=Object.assign(cfg,LS.get('df_cfg',{}));await loadWeights();resize();fit();
  if(LS.get('df_save',null)){menu();}else menu();})();
})();
