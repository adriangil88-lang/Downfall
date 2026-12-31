// audit64 — rebase aéreo forzado: todas las ciudades en control hostil => ningún hex elegible; Occidente sólo puede ir a las áreas UK/Oriente Medio (la más cercana: 1+dist a playas UK / a 1233|1133), el resto se retira (rb 2.3.2).
// Más: marcador de Airdrop adyacente NO proyecta ZOC (interpretación: no es unidad de combate; OPEN-AIRDROP-ZOC).
const {loadDF,mkrng}=require('./lib');const F=require('../audit63/forced');const MOV=require('./mov64');const {syncBeach}=require('../audit63/supcmp');
const DF=loadDF();{const g0=DF.createGame('Campaign',1);try{const la=DF.En.legalActions(g0);DF.En.step(g0,la[0]);}catch(e){}}
const UKB=['3309','3310','3311','3312','3413','3514'],MEB=['1233','1133'];const IDEO=MOV.IDEO;
const g00=DF.createGame('Campaign',1);const H0=DF.En.getMap(g00).hexes;
function geom(H){const ids=Object.keys(H);const nb=new Map();for(const a of ids){const l=[];for(const b of ids){if(a===b)continue;const d=Math.hypot(H[a].x-H[b].x,H[a].y-H[b].y);if(d>100&&d<175)l.push(b);}nb.set(a,l);}
  const cache=new Map();return (a,b)=>{let D=cache.get(a);if(!D){D=new Map([[a,0]]);let fr=[a];for(let d=1;d<=80;d++){const nx=[];for(const h of fr)for(const n of nb.get(h))if(!D.has(n)){D.set(n,d);nx.push(n);}fr=nx;if(!nx.length)break;}cache.set(a,D);}return D.has(b)?D.get(b):999;};}
const gd=geom(H0);const rng=mkrng(64888);let comps=0,diffs=[],stat={areas:0,removed:0,noRebaseMarker:0};
const land=Object.keys(H0).filter(k=>H0[k].kind==='land'&&k!=='1234'&&!H0[k].beachDir);
for(let k=0;k<160;k++){
  const Fa=['WEST','WEST','WEST','SOV','OKH','OKW'][k%6];const s=IDEO(Fa);
  const g=DF.createGame('Campaign',k+1);F.clearBoard(DF,g);const hostile=s==='AXIS'?'WEST':'AXIS';for(const c in g.cityControl)g.cityControl[c]=hostile;
  for(const a of Object.values(g.air)){a.hex=null;a.land=null;a.box=['SOV','OKW'].includes(a.faction)?'Soviet & OKW Force Pool':'Western & OKH Force Pool';}
  // hex de la unidad: en la mitad de los casos cerca de ME / UK
  let h0;const r=k%3;if(r===0)h0=rng.pick(land.filter(h=>gd(h,'1133')<=4||gd(h,'1233')<=4));else if(r===1)h0=rng.pick(land.filter(h=>gd(h,'3311')<=4));else h0=rng.pick(land);
  const hostFac=s==='AXIS'?'SOV':'OKH';
  const nbs=DF.En.getMap(g).walk(h0).filter(h=>h!=='1234');if(!nbs.length)continue;const eh=rng.pick(nbs);
  try{F.place(DF,g,eh,{faction:hostFac,nation:null,type:null,steps:1});}catch(e){continue;}
  const air=Object.values(g.air).find(a=>a.faction===Fa);if(!air)continue;air.hex=h0;air.box=null;F.finish(g);const m=syncBeach(DF,g);g.pending=null;
  try{DF.__ctx.__REB.interrupt(g,m);}catch(e){diffs.push({k,kind:'exc',msg:e.message});continue;}
  comps++;const p=g.pending&&g.pending.type==='air_rebase'?g.pending:null;
  const cost=new Map();if(Fa==='WEST'){cost.set('United Kingdom',1+Math.min(...UKB.map(b=>gd(h0,b))));cost.set('Middle East',1+Math.min(...MEB.map(b=>gd(h0,b))));}
  // hexes elegibles hostiles-sin-control: ninguno salvo hexes con ciudad/puerto/raíl sin control definido; el motor decide (caja negra) -> aquí sólo si el motor no ofrece hexes
  const got=p?{o:p.options||[],a:p.areas||[]}:null;
  if(Fa!=='WEST'){ if(p&&!p.options.length)diffs.push({k,kind:'pendiente-vacío'});if(!p&&air.hex===h0)diffs.push({k,kind:'sin-rebase',Fa,h0});if(!p)stat.removed++;continue;}
  if(!p){diffs.push({k,kind:'West-sin-pendiente',h0});continue;}
  if(!p.options.length){stat.areas++;const mn=Math.min(...cost.values());const want=[...cost].filter(([a,v])=>v===mn).map(([a])=>a).sort();const ga=[...p.areas].sort();comps++;if(JSON.stringify(want)!==JSON.stringify(ga))diffs.push({k,kind:'áreas',h0,want,got:ga});}
}
// marcador de Airdrop no proyecta ZOC: aéreo Eje solo adyacente a un marcador airdrop occidental no debe rebasar
for(let k=0;k<20;k++){const g=DF.createGame('Campaign',200+k);F.clearBoard(DF,g);const m0=DF.En.getMap(g);const h0=rng.pick(land);const nb=m0.walk(h0).filter(h=>h!=='1234');if(!nb.length)continue;
  const air=Object.values(g.air).find(a=>a.faction==='OKH');for(const a of Object.values(g.air)){a.hex=null;a.box='Western & OKH Force Pool';}air.hex=h0;air.box=null;
  let u;try{u=F.place(DF,g,nb[0],{faction:'WEST',nation:null,type:'airborne',steps:1});}catch(e){continue;}
  if(DF.geo.unitDefs[u.gpid].typeBack!=='airdrop')continue;u.back=true;F.finish(g);const m=syncBeach(DF,g);g.pending=null;
  DF.__ctx.__REB.interrupt(g,m);comps++;stat.noRebaseMarker++;if(g.pending&&g.pending.type==='air_rebase')diffs.push({k,kind:'rebase-por-marcador',h0});}
console.log('REBASEFORCED64 comps',comps,JSON.stringify(stat),'DIFFS',diffs.length);console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));
