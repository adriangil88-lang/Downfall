const fs=require('fs');const {loadDF}=require('./lib');const {loadDbg}=require('./dbglib');const SUP=require('./sup63');const {syncBeach}=require('./supcmp');const RM=require('./rec63');
const f=process.argv[2];const r=JSON.parse(fs.readFileSync(f));const d=r.diffs.find(x=>x.state);const DF=loadDF(),D2=loadDbg();
const g=DF.CL.deserialize(d.state);const map=syncBeach(DF,g);const m=RM.model(DF,g,map);
const u=Object.values(g.units).find(x=>x.name==='West 10 Br'&&x.hex==='1233');
console.log(JSON.stringify(u),'sup(model)',m.supplied(u),'eng',DF.R.supplied(g,map,u),'stackPips',m.stackPips(u),'cat',m.cat(u),'max',DF.geo.unitDefs[u.gpid].maxSteps);
const g2=D2.CL.deserialize(d.state);const m2=syncBeach(D2,g2);const u2=Object.values(g2.units).find(x=>x.name==='West 10 Br'&&x.hex==='1233');
console.log(JSON.stringify(D2.__ctx.__INS(g2,m2,u2,{})).slice(0,300));
console.log('units at 1233:',Object.values(g.units).filter(x=>x.hex==='1233').map(x=>x.name+':'+x.steps+':'+x.faction));
