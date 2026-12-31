// audit64 — Airdrop (W19) con modelo propio, desde el texto de la carta: condición de juego, destinos (<=2 hexes, ocupado por el Eje) y resolución al final de la orden.
const {loadDF,mkrng}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const DF=loadDF();const {En,CL}=DF;
let total=0,fails=[];const chk=(n,got,want,x)=>{total++;if(JSON.stringify(got)!==JSON.stringify(want)){fails.push({n,got,want,x});}};
const IDEO=f=>(f==='OKH'||f==='OKW')?'AXIS':f;
const T=DF.geo.unitDefs;
function board(seed){const g=DF.createGame('Campaign',seed);F.clearBoard(DF,g);for(const a of Object.values(g.air)){a.hex=null;a.box='Western & OKH Force Pool';}g.pending=null;return g;}
function airborne(g,hex){const u=Object.values(g.units).find(x=>!x.hex&&!x.used63&&x.faction==='WEST'&&T[x.gpid].typeFront==='airborne'&&T[x.gpid].typeBack==='airdrop');u.used63=true;u.hex=hex;u.box=null;u.back=false;u.steps=1;return u;}
// 1) condición de juego: nº de unidades aéreas EN JUEGO (en el mapa: hex o áreas Reino Unido / Oriente Medio) y desempate por élite
{const rng=mkrng(64001);let n=0;
 for(let k=0;k<400;k++){
  const g=board(k+1);const m=syncBeach(DF,g);const land=Object.keys(m.hexes).filter(h=>m.hexes[h].kind==='land'&&(m.hexes[h].city||true));
  const ab=airborne(g,'3030');const ax=F.place(DF,g,'3031',{faction:'OKW',nation:'GE',type:'leg'});F.finish(g);
  const air=Object.values(g.air);const wa=air.filter(a=>a.faction==='WEST'),oa=air.filter(a=>a.faction==='OKW');
  let wn=0,we=0,on=0,oe=0;
  for(const a of wa){const where=rng.pick(['hex','uk','me','pool']);if(where==='hex'){a.hex=rng.pick(land);a.box=null;}else if(where==='uk'){a.hex=null;a.box='United Kingdom';}else if(where==='me'){a.hex=null;a.box='Middle East';}else {a.hex=null;a.box='Western & OKH Force Pool';}
    if(where!=='pool'){wn++;if(a.elite)we++;}}
  for(const a of oa){if(rng()<0.5){a.hex=rng.pick(land);a.box=null;on++;if(a.elite)oe++;}}
  g.hands.WEST=['W19'];g.sitCont={F:'WEST',order:'ops'};
  const exp=wn>on||(wn===on&&we>oe);
  let offered=false;try{offered=DF.__SIT.offers(g,'WEST','ops').includes('W19');}catch(e){offered='exc:'+e.message;}
  chk('W19 condición wn='+wn+'/'+we+' on='+on+'/'+oe,offered,exp,{k});n++;
 }}
// 2) destinos: hexes de tierra con unidad del Eje a <=2 hexes
{const rng=mkrng(64002);
 for(let k=0;k<150;k++){
  const g=board(1000+k);const m=syncBeach(DF,g);const H=m.hexes;const land=Object.keys(H).filter(h=>H[h].kind==='land');
  const c=rng.pick(land);const near=Object.keys(H).filter(h=>H[h].kind!=='none'&&Math.hypot(H[h].x-H[c].x,H[h].y-H[c].y)<460);
  const ab=airborne(g,c);const ab2=rng()<0.5?airborne(g,rng.pick(near.filter(h=>H[h].kind==='land'))):null;
  const xs=[];for(let i=0;i<4;i++){const h=rng.pick(near);if(H[h].kind==='land'&&h!==c&&!(ab2&&h===ab2.hex)){try{F.place(DF,g,h,{faction:rng.pick(['OKH','OKW','SOV']),nation:null,type:null});}catch(e){}}}
  F.finish(g);g.sitCont={F:'WEST',order:'ops'};
  DF.__SIT.begin(g,'WEST','W19',true);const r=DF.__SIT.run(g,m);
  const units=[ab,ab2].filter(Boolean);
  const hasAx=h=>Object.values(g.units).some(u=>u.hex===h&&!u.removed&&(u.faction==='OKH'||u.faction==='OKW'));
  const expo={};for(const u of units){const hs=near.filter(h=>H[h].kind==='land'&&hasAx(h)&&Math.hypot(H[h].x-H[u.hex].x,H[h].y-H[u.hex].y)<305).sort();if(hs.length)expo[u.id]=hs;}
  const got={};if(r&&r.pending&&r.pending.type==='sit_airdrop')for(const o of r.pending.options)got[o.id]=[...o.hexes].sort();
  chk('W19 destinos',got,expo,{k,c});
 }}
// 3) resolución al final de la orden
{const rng=mkrng(64003);
 for(let k=0;k<300;k++){
  const g=board(2000+k);const m=syncBeach(DF,g);
  const hex='3030';const mk=airborne(g,hex);mk.back=true;
  const nAx=rng.int(3)?rng.int(2)+0:0;const nW=rng.int(3);
  const ax=[];for(let i=0;i<nAx;i++)ax.push(F.place(DF,g,hex,{faction:'OKH',nation:'GE',type:'leg'}));
  const ws=[];for(let i=0;i<nW;i++){const w=F.place(DF,g,hex,{faction:'WEST',nation:'UK',type:'leg',steps:1+rng.int(2)});ws.push(w);}
  F.finish(g);g.airdrops=[mk.id];g.sitCont={F:'WEST',order:'ops'};const die=1+rng.int(6);g.rng.d6=()=>die;
  let r=DF.__SIT.airdropEnd(g,m);
  // desenlace esperado
  let exp;
  if(nAx>0){exp=die<=3?'eliminated':'pool';}
  else{const tot=ws.reduce((s,u)=>s+u.steps,0)+1;exp=(ws.length+1>2||tot>6)?'pool':'stay';}
  let got;
  if(r&&r.pending&&r.pending.type==='sit_airdrop_roll'){g.pending=r.pending;g.hands.WEST=[];g.sit=g.sit||{card:'W19',F:'WEST',stack:[]};try{DF.__SIT.decide(g,m,r.pending,{});}catch(e){got='exc:'+e.message}
     if(!got){got=mk.removed?'eliminated':(mk.box&&/Force Pool/.test(mk.box)&&!mk.hex)?'pool':(mk.hex===hex&&!mk.back)?'stay':'?'+JSON.stringify([mk.hex,mk.box,mk.back,mk.removed]);}}
  else{got=mk.removed?'eliminated':(mk.box&&/Force Pool/.test(mk.box)&&!mk.hex)?'pool':(mk.hex===hex&&!mk.back)?'stay':'?'+JSON.stringify([mk.hex,mk.box,mk.back,mk.removed]);}
  chk('W19 fin de orden axis='+nAx+' west='+nW+' d='+die,got,exp,{k});
 }}
console.log('AIRDROP64 total',total,'fallos',fails.length);const by={};for(const f of fails)by[f.n.replace(/ [a-z]+=.*$/,'')]=(by[f.n.replace(/ [a-z]+=.*$/,'')]||0)+1;console.log(by);console.log(fails.filter(f=>!/condición/.test(f.n)).slice(0,10).map(f=>JSON.stringify(f)).join('\n'));
