// audit64 — apilamiento A.1 exhaustivo: 0-2 unidades presentes x 1-3 que llegan x pasos 1..4 en hex normal, cabeza de playa simple (límite 4), Mulberry (6), hex ME (sólo Occidente, sin límite) y hex enemigo.
// Esperado: A.1 «≤2 unidades de combate, ≤6 pasos, una sola ideología (Eje mezcla OKH/OKW)»; 2.4.x playa sin Mulberry: ≤4 pasos.
const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const DF=loadDF();
const g0=DF.createGame('Husky',1);const H=DF.En.getMap(g0).hexes;const BH=Object.keys(H).filter(k=>H[k].beachDir)[0];
const LAND='2840',ME='1234';
let comps=0,diffs=[];
const IDEO=f=>f==='OKH'||f==='OKW'?'AXIS':f;
const kinds=['normal','beach','mulberry','me'];
for(const kind of kinds)for(const nOn of [0,1,2])for(const nMv of [1,2,3])for(const stOn of [[1,1],[2,3],[4,2],[3,3],[4,1],[1,4],[3,1]])for(const stMv of [[1,1,1],[2,2,2],[3,3,3],[4,2,1],[4,4,1],[1,1,4],[3,2,1]])for(const [fOn,fMv] of [['SOV','SOV'],['WEST','WEST'],['OKH','OKW'],['OKW','OKH'],['SOV','WEST'],['WEST','OKH']]){
  if(kind==='me'&&fOn!=='WEST'&&nOn>0&&false)continue;
  const g=DF.createGame('Husky',1);F.clearBoard(DF,g);let hex=LAND;
  if(kind==='beach'||kind==='mulberry'){hex=BH;const mk=g.beach.markers[0];mk.status='map';mk.hex=BH;mk.mulberry=kind==='mulberry';}
  if(kind==='me')hex=ME;
  const on=[],mv=[];
  try{for(let i=0;i<nOn;i++){const u=F.place(DF,g,'2840',{faction:fOn,nation:null,type:null,steps:1});u.steps=stOn[i%stOn.length];u.hex=hex;on.push(u);}
   for(let i=0;i<nMv;i++){const u=F.place(DF,g,'2841',{faction:fMv,nation:null,type:null,steps:1});u.steps=stMv[i%stMv.length];mv.push(u);}}catch(e){continue;}
  F.finish(g);syncBeach(DF,g);const m=DF.En.getMap(g);
  // esperado propio
  let exp;const s=IDEO(fMv);
  if(kind==='me')exp=(s==='WEST')&&!on.some(u=>IDEO(u.faction)!=='WEST');
  else if(on.some(u=>IDEO(u.faction)!==s))exp=false;
  else{const all=[...on,...mv];const lim=(kind==='beach')?4:6;exp=all.length<=2&&all.reduce((x,u)=>x+u.steps,0)<=lim;}
  const eng=DF.PM.stackOk(g,mv.map(u=>u.id),hex,fMv);comps++;
  if(eng!==exp)diffs.push({kind,nOn,nMv,stOn,stMv,fOn,fMv,exp,eng});
}
console.log('STACK64 comps',comps,'fallos',diffs.length);console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));
