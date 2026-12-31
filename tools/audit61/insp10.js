const {loadDF}=require('./lib');const DF=loadDF(process.argv[2]||'/home/claude/work/app/engine.js');
const g=DF.createGame('Campaign',16001);const m=DF.En.getMap();
console.log(Object.keys(DF.geo));
console.log(JSON.stringify(DF.geo.sea).slice(0,1500));
console.log(JSON.stringify(DF.geo.boxes).slice(0,1500));
console.log(JSON.stringify(g.fleets).slice(0,800));
console.log(JSON.stringify(DF.geo.fleetDefs).slice(0,600));
const p=Object.entries(m.hexes).filter(([h,x])=>x.port).slice(0,3);console.log(JSON.stringify(p));
console.log(Object.keys(m));
