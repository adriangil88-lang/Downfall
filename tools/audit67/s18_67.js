// audit67 T2 — S18 «National Liberation Army»: enumeración dirigida. Texto: «Play at the start of any Soviet order. Gain 1 Yugoslavian step, regardless of supply.
// If a new Yugoslavian unit is being created, place it into a hex in Croatia or Serbia within 2 hexes of a Soviet combat unit. The hex must be empty and not in an Axis ZOC, or must be friendly.»
// Modelo propio: «combat unit» incluye fortalezas (rb 2.1.1: «Combat units come in three categories: Infantry, armored and fortress»; rb 8: «any non-fortress combat unit» distingue explícitamente),
// «friendly» = todas las unidades (incluidos partisanos, rb Glosario «Unit») de la ideología soviética; «empty» = sin unidades NI partisanos.
const {loadDF,mkrng}=require('./lib');const F=require('./forced');const {makePlayer}=require('./players61');const fs=require('fs');
const DF=loadDF();const {createGame,En,CL}=DF;const NS=+process.argv[2]||200,S0=+process.argv[3]||67200;
const map0=JSON.parse(fs.readFileSync(__dirname+'/mapdata66.json','utf8'));const H=map0.H;
const NB=new Map();for(const s of map0.S){for(const [p,q] of [[s.a,s.b],[s.b,s.a]]){if(!NB.has(p))NB.set(p,[]);NB.get(p).push({q,imp:s.impassable,strait:s.strait});}}
const IDEO=f=>(f==='OKH'||f==='OKW')?'AXIS':f;const isLand=h=>H[h]&&H[h].kind==='land';
function dist2(from){const D=new Map([[from,0]]);let fr=[from];for(let d=1;d<=2;d++){const nx=[];for(const h of fr)for(const n of NB.get(h)||[])if(!D.has(n.q)){D.set(n.q,d);nx.push(n.q);}fr=nx;}return D;}
const st={};const bump=k=>st[k]=(st[k]||0)+1;const diffs=[];
const yug=/Croatia|Serbia/;
let base=null;function getBase(seed){const g=createGame('Campaign',seed);const pl={};for(const f of ['SOV','WEST','OKH','OKW'])pl[f]=makePlayer(DF,{seed:seed*3+f.charCodeAt(0),mode:'normal'});let n=0;
  while(!g.over&&n<3000){const p=g.pending;if(p&&p.type==='sit_offer'&&p.faction==='SOV')return g;const F=g.pending&&g.pending.faction&&pl[g.pending.faction]?g.pending.faction:(g.active&&pl[g.active]?g.active:'SOV');if(!g.pending)for(const k in pl)pl[k].resetMenus();const ch=pl[F].choose(g);En.step(g,ch.a);n++;}return null;}
const yugoRegion=Object.keys(H).filter(h=>isLand(h)&&yug.test(H[h].country||''));
for(let k=0;k<NS;k++){
  const rng=mkrng(S0+k);
  if(!base||k%25===0)base=getBase(S0+(k%7));if(!base)continue;
  const g=CL.deserialize(CL.serialize(base));const pend0=g.pending;F.clearBoard(DF,g);g.pending=pend0;g.weather='fair';
  for(const x of ['S18'])for(const ff in g.hands){const i=g.hands[ff].indexOf(x);if(i>=0)g.hands[ff].splice(i,1);}
  g.hands.SOV.push('S18');g.pending.options=['S18'];
  // unidad yugoslava: en la reserva o en el mapa (con 1 ó 2 pasos) o eliminada
  const yus=Object.values(g.units).filter(u=>DF.geo.unitDefs[u.gpid].nation==='YU');const yu=yus[0];yus.forEach(u=>{u.used63=true;});
  const mode=rng.int(4);const rg=rng.pick(yugoRegion);
  if(mode===1){yu.hex=rng.pick(yugoRegion);yu.box=null;yu.steps=1;}else if(mode===2){yu.hex=rng.pick(yugoRegion);yu.box=null;yu.steps=2;}else if(mode===3){yu.removed=true;yu.hex=null;yu.steps=0;yu.box='Eliminated';}else{yu.hex=null;yu.box='Soviet & OKW Force Pool';}
  const around=[rg,...(NB.get(rg)||[]).map(n=>n.q)];const around2=[...new Set(around.flatMap(h=>[h,...(NB.get(h)||[]).map(n=>n.q)]))].filter(isLand);
  const placed=[];
  const put=(hex,fac,steps,wantFort)=>{try{const u=F.place(DF,g,hex,{faction:fac,nation:null,type:wantFort?'fort_troops':null,steps});if(wantFort&&DF.geo.unitDefs[u.gpid].typeFront==='fort_troops'&&DF.geo.unitDefs[u.gpid].typeBack==='fortress')u.back=true;placed.push(u);return u;}catch(e){return null;}};
  // fuerzas: soviéticas (incluida fortaleza ~15%), Eje, partisanos soviéticos y occidentales
  const nS=rng.int(3),nA=1+rng.int(4);
  for(let i=0;i<nS;i++)put(rng.pick(around2),'SOV',1+rng.int(3),rng()<0.45);
  for(let i=0;i<nA;i++)put(rng.pick(around2),rng()<0.5?'OKH':'OKW',1+rng.int(3),rng()<0.15);
  const part=(fac,hex)=>{const i=Object.keys(g.partisans).find(x=>g.partisans[x].faction===fac&&!g.partisans[x].hex&&!g.partisans[x].removed);if(i){g.partisans[i].hex=hex;g.partisans[i].box=null;}};
  for(let i=0;i<rng.int(3);i++)part('SOV',rng.pick(around2));for(let i=0;i<rng.int(3);i++)part('WEST',rng.pick(around2));
  F.finish(g);
  const m=DF.En.getMap(g);m.setBeach([]);
  const sovCombat=Object.values(g.units).filter(u=>u.faction==='SOV'&&u.hex&&!u.removed&&u.id!==yu.id).map(u=>u.hex);
  // incluye la propia unidad yugoslava si está en el mapa (es unidad combatiente soviética)
  const sovAll=Object.values(g.units).filter(u=>u.faction==='SOV'&&u.hex&&!u.removed).map(u=>u.hex);
  const axisUnits=Object.values(g.units).filter(u=>IDEO(u.faction)==='AXIS'&&u.hex&&!u.removed);
  const axisHexes=axisUnits.map(u=>u.hex);
  const inAxisZoc=h=>axisHexes.includes(h)||axisHexes.some(a=>(NB.get(a)||[]).some(n=>n.q===h&&!n.imp&&isLand(h)&&isLand(a)));
  // ESPERADO
  const expAdd=yus.some(u=>!u.removed&&u.hex&&u.steps<DF.geo.unitDefs[u.gpid].maxSteps);const anyOff=yus.some(u=>!u.removed&&!u.hex);
  const near=new Set();for(const sh of sovAll)for(const [h] of dist2(sh))near.add(h);
  const unitsAt=h=>Object.values(g.units).filter(u=>u.hex===h&&!u.removed);
  const partAt=h=>Object.values(g.partisans).filter(p=>p.hex===h);
  const expNew=[];
  if(anyOff){for(const h of yugoRegion){if(!near.has(h))continue;const us=unitsAt(h),ps=partAt(h);
    if(us.some(u=>IDEO(u.faction)==='AXIS'))continue;
    const empty=!us.length&&!ps.length;const friendly=(us.length||ps.length)&&us.every(u=>u.faction==='SOV')&&ps.every(p=>p.faction==='SOV')||( (us.some(u=>u.faction==='SOV')||ps.some(p=>p.faction==='SOV'))&&us.every(u=>u.faction==='SOV'));
    // friendly: contiene unidades/partisanos soviéticos y ninguna unidad no soviética (los partisanos occidentales no impiden apilar con una unidad soviética)
    const frDef=(us.some(u=>u.faction==='SOV')||ps.some(p=>p.faction==='SOV'))&&us.every(u=>u.faction==='SOV');
    if(!(empty&&!inAxisZoc(h))&&!frDef)continue;
    const there=us.filter(u=>u.faction==='SOV');if(there.length+1>2||there.reduce((a,u)=>a+u.steps,0)+1>6)continue;
    expNew.push(h);}}
  // MOTOR vía flujo real
  let r1;try{En.step(g,{t:'decide',d:{card:'S18'}});}catch(e){diffs.push({k,kind:'exc-play',msg:e.message});continue;}
  const P=g.pending;if(process.env.DBG)console.log('DBG k',k,'yu',yu.id,yu.hex,yu.box,yu.steps,'mode',mode,'opts',JSON.stringify(P&&P.options).slice(0,300));
  const wantAny=expAdd||expNew.length>0;
  if(!P||P.type!=='sit_yugo'){if(wantAny)diffs.push({k,kind:'no-offer',expAdd,expNew});else bump('no-options-ok');continue;}
  bump('offers');
  if(!wantAny){diffs.push({k,kind:'offer-without-options'});continue;}
  const oa=P.options.find(o=>o.kind==='add'),on=P.options.find(o=>o.kind==='new');const allNew=P.options.filter(o=>o.kind==='new');for(const o of allNew)if(JSON.stringify(o.hexes)!==JSON.stringify(on.hexes))diffs.push({k,kind:'new-hexes-differ-per-unit'});
  if(!!oa!==!!expAdd)diffs.push({k,kind:'add-mismatch',eng:!!oa,mine:!!expAdd});
  const eh=new Set(on?on.hexes:[]);for(const h of eh)if(!expNew.includes(h))diffs.push({k,kind:'new-eng-only',near:near.has(h),sov:sovAll.join(','),h,us:unitsAt(h).map(u=>u.faction+(DF.geo.unitDefs[u.gpid].typeFront)),ps:partAt(h).map(p=>p.faction),zoc:inAxisZoc(h),rg:rg});
  for(const h of expNew)if(!eh.has(h))diffs.push({k,kind:'new-mine-only',h,us:unitsAt(h).map(u=>u.faction),ps:partAt(h).map(p=>p.faction),near:[...near].includes(h)});
  if(on)bump('new-offered');if(oa)bump('add-offered');if(expNew.length)bump('new-expected');
  // ejecución: cada opción
  const opts=[];if(oa)opts.push({id:oa.id});if(on)for(const h of on.hexes.slice(0,3))opts.push({id:on.id,hex:h});
  for(const d of opts){const g2=CL.deserialize(CL.serialize(g));try{En.step(g2,{t:'decide',d});}catch(e){diffs.push({k,kind:'exec-rej',d:JSON.stringify(d),msg:e.message});continue;}
    const u2=g2.units[d.id];const stepsBefore=g.units[d.id].steps;bump('exec');
    if(d.hex){if(u2.hex!==d.hex||u2.steps!==1)diffs.push({k,kind:'new-effect',hex:u2.hex,steps:u2.steps});}else if(u2.steps!==stepsBefore+1)diffs.push({k,kind:'add-effect',steps:u2.steps});
    if(g2.hands.SOV.includes('S18'))diffs.push({k,kind:'card-stays'});}
  // opción no ofrecida debe rechazarse (hex fuera de la lista)
  if(on){const bad=yugoRegion.find(h=>!eh.has(h));const g3=CL.deserialize(CL.serialize(g));let ok=false;try{En.step(g3,{t:'decide',d:{id:on.id,hex:bad}});ok=true;}catch(e){}bump('bad');if(ok)diffs.push({k,kind:'bad-hex-accepted'});}
}
console.log('S18_67 NS',NS,JSON.stringify(st),'DIFFS',diffs.length);const by={};for(const d of diffs){const kk=d.kind+((d.ps&&d.ps.length)?':partisano-'+d.ps.join('+'):d.kind.startsWith('new')?':sin-partisano':'');by[kk]=(by[kk]||0)+1;}console.log(JSON.stringify(by));console.log(diffs.slice(0,10).map(d=>JSON.stringify(d)).join('\n'));
