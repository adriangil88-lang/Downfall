// audit66 T5 — decisión de AVANCE (rb 8 Paso 7): «si el hex defensor quedó vacío de unidades, hasta dos unidades atacantes supervivientes (primaria o de flanco)
// pueden avanzar un hex al hex defensor, sin tener en cuenta ZOC enemigas. Se aplican los límites de apilamiento.» (+ 2.4: el Eje no avanza a través de una playa; ME sólo Oeste; las fronteras no limitan el avance)
// Estados forzados: 1-3 atacantes (primario + flancos) adyacentes a T con pasos 1-4, T vacío (y variantes con defensor vivo, atacante eliminado, ZOC enemigas alrededor, frontera cruzada).
// Modelo propio: opciones = atacantes vivos; decisión legal = ≤2 unidades distintas, ≤2 unidades en T y ≤6 pasos (si la otra ideología no está en T). Se prueban TODOS los subconjuntos.
const {loadDF,mkrng}=require('./lib');const F=require('./forced');const fs=require('fs');
const DF=loadDF();const NS=+process.argv[2]||300,S0=+process.argv[3]||66200;
const map0=JSON.parse(fs.readFileSync(__dirname+'/mapdata66.json','utf8'));const H=map0.H;
const NB=new Map();for(const s of map0.S){for(const [p,q] of [[s.a,s.b],[s.b,s.a]]){if(!NB.has(p))NB.set(p,[]);NB.get(p).push({q,imp:s.impassable,beach:s.beach});}}
const isLand=h=>H[h]&&H[h].kind==='land';
function placeMax(g,hex,steps,facs){const dd=DF.geo.unitDefs;for(const u of Object.values(g.units)){if(u.hex||u.removed||u.used63||!facs.includes(u.faction))continue;const d=dd[u.gpid];if(!d||d.maxSteps<steps)continue;if(u.back?d.supplyBack:d.supplyFront)continue;const t=u.back&&d.typeBack?d.typeBack:d.typeFront;if(/fort|airdrop|garrison/.test(t))continue;u.used63=true;u.hex=hex;u.box=null;u.steps=steps;return u;}throw new Error('sin unidad');}
function syncBeach(g){const m=DF.En.getMap(g);m.setBeach(((g.beach&&g.beach.markers)||[]).filter(x=>x.status==='map').map(x=>String(x.hex)));return m;}
const st={states:0,pend:0,subsets:0,accepted:0,rejected:0,noPend:0,pairsOverStack:0,threeRejected:0};const diffs=[];
for(let k=0;k<NS;k++){
  const rng=mkrng(S0+k);const g=DF.createGame('Campaign',S0+k);F.clearBoard(DF,g);for(const mk of g.beach.markers){mk.status='pending';mk.hex=null;}
  const land=Object.keys(H).filter(h=>isLand(h)&&h!=='1234'&&!H[h].beachDir&&(NB.get(h)||[]).filter(n=>isLand(n.q)&&!n.imp&&!n.beach&&!H[n.q].beachDir).length>=3);
  const T=rng.pick(land);const adj=NB.get(T).filter(n=>isLand(n.q)&&!n.imp&&!n.beach&&!H[n.q].beachDir&&n.q!=='1234').map(n=>n.q);
  const nA=1+rng.int(3);const att=[];
  try{for(let i=0;i<nA;i++){const hx=adj[i%adj.length];const f=rng()<0.5?'OKH':'OKW';const u=rng()<0.6?placeMax(g,hx,3+rng.int(2),['OKH','OKW']):F.place(DF,g,hx,{faction:f,nation:null,type:null,steps:1+rng.int(4)});att.push(u);}}catch(e){continue;}
  // defensor muerto: sin unidades en T; variantes
  const variant=rng.int(6);let def=null;
  if(variant===1){try{def=F.place(DF,g,T,{faction:'SOV',nation:null,type:null,steps:1});}catch(e){}}   // defensor vivo
  if(variant===2){const e2=adj.find(h=>!att.some(a=>a.hex===h));if(e2){try{F.place(DF,g,e2,{faction:'SOV',nation:null,type:null,steps:2});}catch(e){}}} // ZOC enemiga alrededor
  F.finish(g);
  if(variant===3&&att.length>1){att[att.length-1].removed=true;att[att.length-1].steps=0;att[att.length-1].hex=null;} // atacante eliminado
  const m=syncBeach(g);const g3=DF.CL.deserialize(DF.CL.serialize(g));const m3=syncBeach(g3);
  g3.perf={F:'OKH',mp:0,movable:new Set(),usedUnits:new Set(),attackedHexes:new Set(),free:{done:0},p2p:0,naval:false,active:[],left:1};g3.perf.active=[];
  const alive=att.filter(u=>!u.removed&&u.steps>0);
  g3.combat={target:T,defIds:def?[def.id]:[],retreat:null,stackedPartisans:[],defPartisans:[],decider:'SOV',F:att[0].faction,primary:att[0].id,flankers:att.slice(1).map(u=>u.id),ranged:[],roll:{dice:[3,4],total:7,modified:7},result:{aHits:0,dHits:0}};g3.pending=null;
  st.states++;
  let res;try{res=DF.AT.afterRoll(g3,m3);}catch(e){diffs.push({k,kind:'exc',msg:e.message});continue;}
  const P=res&&res.pending;
  const vacated=!def;
  if(variant===3)att[0]; // sin cambios
  const survivors=alive.filter(u=>true);
  if(!vacated||!survivors.length){ if(P&&P.type==='advance')diffs.push({k,T,variant,kind:'advance-con-defensor',}); else st.noPend++; continue;}
  if(!P||P.type!=='advance'){diffs.push({k,T,variant,kind:'sin-pendiente-avance',res:JSON.stringify(res).slice(0,100)});continue;}
  st.pend++;
  const got=new Set(P.options.map(o=>o.id));const exp=new Set(survivors.map(u=>u.id));
  for(const i of got)if(!exp.has(i))diffs.push({k,T,variant,kind:'opt-eng-only',u:i});for(const i of exp)if(!got.has(i))diffs.push({k,T,variant,kind:'opt-mine-only',u:i});
  // subconjuntos
  const ids=survivors.map(u=>u.id);const subs=[[]];for(const i of ids){const n=subs.length;for(let j=0;j<n;j++)subs.push([...subs[j],i]);}
  for(const sub of subs){
    const legal=sub.length<=2&&sub.reduce((a,i)=>a+g.units[i].steps,0)<=6;
    const g4=DF.CL.deserialize(DF.CL.serialize(g3));g4.pending=JSON.parse(JSON.stringify(P));const m4=syncBeach(g4);
    g4.perf=Object.assign({},g3.perf,{movable:new Set(),usedUnits:new Set(),attackedHexes:new Set()});g4.combat=JSON.parse(JSON.stringify(g3.combat));
    let ok=true,msg='';try{DF.AT.decideAdvance(g4,m4,{advance:sub});}catch(e){ok=false;msg=e.message;}
    st.subsets++;ok?st.accepted++:st.rejected++;if(sub.length===2&&!legal)st.pairsOverStack++;if(ids.length===3&&sub.length===3&&!ok)st.threeRejected++;
    if(ok!==legal)diffs.push({k,T,variant,kind:'decision',sub:sub.map(i=>g.units[i].steps),eng:ok,mine:legal,msg});
    if(ok)for(const i of sub)if(g4.units[i].hex!==T)diffs.push({k,T,variant,kind:'pos',u:i});
    if(ok)for(const i of ids.filter(x=>!sub.includes(x)))if(g4.units[i].hex!==g.units[i].hex)diffs.push({k,T,variant,kind:'no-avanza-movida',u:i});
  }
  // entradas inválidas: duplicada y no ofrecida deben rechazarse
  const other=Object.keys(g.units).filter(i=>!ids.includes(i)&&g.units[i].hex&&g.units[i].hex!==T)[0];
  const bad=[[ids[0],ids[0]],other?[other]:null,other?[ids[0],other]:null].filter(Boolean);
  for(const sub of bad){const g4=DF.CL.deserialize(DF.CL.serialize(g3));g4.pending=JSON.parse(JSON.stringify(P));const m4=syncBeach(g4);
    g4.perf=Object.assign({},g3.perf,{movable:new Set(),usedUnits:new Set(),attackedHexes:new Set()});g4.combat=JSON.parse(JSON.stringify(g3.combat));
    let ok=true;try{DF.AT.decideAdvance(g4,m4,{advance:sub});}catch(e){ok=false;}st.badTried=(st.badTried||0)+1;if(ok)diffs.push({k,T,variant,kind:'invalid-accepted',sub});}
}
console.log('ADV66 NS',NS,JSON.stringify(st),'DIFFS',diffs.length);const by={};for(const d of diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(JSON.stringify(by));console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));
