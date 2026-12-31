// audit64 — hex virtual Oriente Medio (1234): sólo Occidente entra (A.1/mapa); comparación forzada motor vs modelo propio
const {loadDF}=require('./lib');const MOV=require('./mov64');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');
const DF=loadDF();let comps=0,diffs=[];
for(const fac of ['WEST','OKH','OKW','SOV'])for(const at of ['1233','1133','1232','1132'])for(const mp of [2,4]){
  const g=DF.createGame('Campaign',64500);F.clearBoard(DF,g);const m=DF.En.getMap(g);
  let u;try{u=F.place(DF,g,at,{faction:fac,nation:null,type:null,steps:1});}catch(e){continue;}F.finish(g);syncBeach(DF,g);
  const M=MOV.build(DF,g);g.perf={F:fac,mp,movable:new Set([u.id]),p2p:0,naval:false};
  const eng=DF.PM.reach(g,m,[u.id],mp);const mo=M.reach(fac,at,mp,g.weather);comps++;
  for(const h of eng.keys())if(!mo.has(h))diffs.push({fac,at,mp,kind:'eng-only',h});for(const h of mo.keys())if(!eng.has(h))diffs.push({fac,at,mp,kind:'mine-only',h});
  const ed=new Set(DF.PM.destinations(g,m,[u.id]));const md=new Set([...mo.keys()].filter(h=>M.stackOk([u.id],h,fac)));
  for(const h of ed)if(!md.has(h))diffs.push({fac,at,mp,kind:'dest-eng-only',h});for(const h of md)if(!ed.has(h))diffs.push({fac,at,mp,kind:'dest-mine-only',h});
  if(fac!=='WEST'&&ed.has('1234'))diffs.push({fac,kind:'ME-no-West',at});
}
console.log('ME64 comps',comps,'DIFFS',diffs.length);console.log(JSON.stringify(diffs.slice(0,5)));
