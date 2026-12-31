// audit64 — Overlord 14: iniciativa extra por puerto a puerto en Báltico/Negro, en jugadas reales de puerto a puerto (no sólo el booleano de suministro).
// Esperado (rb 14): OKH y SOV pueden y pagan +1 por cada p2p mientras ambas flotas están; sin flota OKH, el mar es soviético: SOV sin coste y OKH sin presencia (no puede); OKW nunca; Oeste nunca en esos mares.
const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const DF=loadDF();const {CL,En}=DF;
let total=0,fails=[];const chk=(n,got,want)=>{total++;if(JSON.stringify(got)!==JSON.stringify(want))fails.push({n,got,want});};
const PORTS={'Baltic Sea':{OKH:['3520','3624'],OKW:['3520','3624'],SOV:['4125','4026']},'Black Sea':{OKH:['2529','2329'],OKW:['2529','2329'],SOV:['2538','2633']}};
const NAT={OKH:['OKH','GE'],OKW:['OKW','GE'],SOV:['SOV','SU']};
for(const sea of Object.keys(PORTS))for(const fac of ['OKH','SOV','OKW'])for(const okhFleet of [true,false])for(const sovFleet of [true]){
  const g=DF.createGame('Overlord',5);F.clearBoard(DF,g);
  for(const f of Object.values(g.fleets)){if(f.area===sea&&f.faction==='OKH'&&!okhFleet){f.area='Unused';f.removed=true;}}
  const [a,b]=PORTS[sea][fac];const ideo=fac==='SOV'?'SOV':'AXIS';
  const m0=DF.En.getMap(g);
  g.cityControl[a]=ideo;g.cityControl[b]=ideo;
  const u=F.place(DF,g,a,{faction:NAT[fac][0],nation:NAT[fac][1],type:'leg',steps:1});F.finish(g);const m=syncBeach(DF,g);
  g.perf={F:fac,mp:4,movable:new Set([u.id]),p2p:0,naval:true,p2pStarted:false,flipFort:false};
  const dests=DF.PM.p2pDestinations(g,m,[u.id]);const to=dests.find(d=>d.to===b);
  const allowed=!!to;
  const wantAllowed=fac==='OKW'?false:fac==='OKH'?okhFleet:true;
  chk(`OVL p2p permitido ${fac} ${sea} okhFleet=${okhFleet}`,allowed,wantAllowed);
  if(allowed){g.notices=[];let err=null;try{DF.PM.decide(g,m,{kind:'p2p',ids:[u.id],to:b});}catch(e){err=e.message;}
    const ini=(g.notices||[]).filter(n=>n.type==='initiative'&&/B.ltico\/Negro/.test(n.why||''));const paid=ini.reduce((s,n)=>s+n.amount,0);
    const want=fac==='OKH'?1:(okhFleet?1:0);
    chk(`OVL p2p iniciativa ${fac} ${sea} okhFleet=${okhFleet}`,[err,paid],[null,want]);
    // el estado después del p2p
    chk(`OVL p2p unidad llegó ${fac} ${sea}`,g.units[u.id].hex,b);
  }
}
// Oeste: nunca por Báltico/Negro
for(const sea of Object.keys(PORTS)){const g=DF.createGame('Overlord',5);F.clearBoard(DF,g);const [a,b]=PORTS[sea].OKH;g.cityControl[a]='WEST';g.cityControl[b]='WEST';
  const u=F.place(DF,g,a,{faction:'WEST',nation:'UK',type:'leg',steps:1});F.finish(g);const m=syncBeach(DF,g);g.perf={F:'WEST',mp:4,movable:new Set([u.id]),p2p:0,naval:true,p2pStarted:false};
  chk('OVL Oeste no puede p2p en '+sea,DF.PM.p2pDestinations(g,m,[u.id]).some(d=>d.to===b),false);}
console.log('OVLINIT64 total',total,'fallos',fails.length);console.log(fails.slice(0,10).map(f=>JSON.stringify(f)).join('\n'));
