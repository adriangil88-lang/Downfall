// audit64 — extensión Overlord/p2p: (a) fuera de Overlord el p2p Báltico/Negro NO cuesta iniciativa (rb 14 es sólo Overlord); (b) límite de 6 pasos de p2p por orden (rb 7.1.2, «PORT-TO-PORT 6-STEP LIMIT»).
const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const DF=loadDF();
let total=0,fails=[];const chk=(n,got,want)=>{total++;if(JSON.stringify(got)!==JSON.stringify(want))fails.push({n,got,want});};
// (a) fuera de Overlord
for(const sc of ['Campaign','Husky'])for(const [sea,a,b,fac,nat] of [['Baltic Sea','4125','4026','SOV','SU'],['Black Sea','2538','2633','SOV','SU'],['Baltic Sea','3520','3624','OKH','GE'],['Black Sea','2529','2329','OKH','RO']]){
  const g=DF.createGame(sc,5);F.clearBoard(DF,g);const ideo=fac==='SOV'?'SOV':'AXIS';g.cityControl[a]=ideo;g.cityControl[b]=ideo;
  for(const f of Object.values(g.fleets)){if(f.faction===fac&&f.name&&f.area===sea){f.ready=true;}}
  const u=F.place(DF,g,a,{faction:fac,nation:nat,type:'leg',steps:1});F.finish(g);const m=syncBeach(DF,g);
  g.perf={F:fac,mp:4,movable:new Set([u.id]),p2p:0,naval:true,p2pStarted:false};
  const to=DF.PM.p2pDestinations(g,m,[u.id]).find(d=>d.to===b);if(!to){continue;}
  g.notices=[];let err=null;try{DF.PM.decide(g,m,{kind:'p2p',ids:[u.id],to:b});}catch(e){err=e.message;}
  const paid=(g.notices||[]).filter(n=>n.type==='initiative'&&/B.ltico\/Negro/.test(n.why||'')).reduce((s,n)=>s+n.amount,0);
  chk(`${sc} p2p ${sea} ${fac} no paga`,[err,paid],[null,0]);
}
// (b) límite 6 pasos acumulados
for(const [sea,a,b] of [['Black Sea','2538','2633'],['Baltic Sea','4125','4026']])for(const used of [0,1,2,3,4,5,6])for(const st of [1,2,3,4]){
  const g=DF.createGame('Overlord',5);F.clearBoard(DF,g);g.cityControl[a]='SOV';g.cityControl[b]='SOV';
  const u=F.place(DF,g,a,{faction:'SOV',nation:'SU',type:'leg',steps:1});u.steps=st;F.finish(g);const m=syncBeach(DF,g);
  g.perf={F:'SOV',mp:4,movable:new Set([u.id]),p2p:used,naval:true,p2pStarted:false};
  const allowed=DF.PM.p2pDestinations(g,m,[u.id]).some(d=>d.to===b);chk(`p2p límite ${sea} usado=${used} pasos=${st}`,allowed,used+st<=6);
  if(allowed===false&&used+st>6){let err=null;try{DF.PM.decide(g,m,{kind:'p2p',ids:[u.id],to:b});}catch(e){err=e.message;}chk(`p2p rechazo ${sea} usado=${used} pasos=${st}`,!!err,true);}
}
console.log('OVLEXT64 total',total,'fallos',fails.length);console.log(fails.slice(0,10).map(f=>JSON.stringify(f)).join('\n'));
