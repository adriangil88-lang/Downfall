const fs=require('fs');const {loadDF}=require('./lib');const {loadDbg}=require('./dbglib');const SUP=require('./sup63');const {syncBeach}=require('./supcmp');
const DF=loadDF(),D2=loadDbg();
const file=process.argv[2],max=+process.argv[3]||6;const r=JSON.parse(fs.readFileSync(file));let shown=0;
for(const d of r.diffs){const g=DF.CL.deserialize(d.state);g.cityControl['1234']='WEST';const map=syncBeach(DF,g);const M=SUP.build(DF,g,{beach:d.beach});
  const u=Object.values(g.units).find(x=>x.name===d.u&&(x.hex||x.box)===d.hex);const eo=!!DF.R.supplied(g,map,u,d.beach?{beach:true}:{});const mo=M.badge(u)&&u.hex?true:M.trace(u);
  if(eo===mo)continue;if(shown++>=max)break;
  const g2=D2.CL.deserialize(d.state);g2.cityControl['1234']='WEST';const m2=syncBeach(D2,g2);const u2=Object.values(g2.units).find(x=>x.name===d.u&&(x.hex||x.box)===d.hex);
  const ep=D2.__ctx.__INS(g2,m2,u2,d.beach?{beach:true}:{});
  console.log('---',d.scenario,d.weather,d.u,d.hex,d.nation,'beach',d.beach,'eng',eo,'mod',mo,'\n   ENGINE:',JSON.stringify(ep).slice(0,400),'\n   MODEL path:',JSON.stringify(SUP.last.p).slice(0,300));
  console.log('   fleets:',Object.values(g.fleets).filter(f=>DF.geo.sea[f.area]).map(f=>f.faction+':'+f.area.slice(0,8)+(f.ready?'':'(NR)')+(f.sunk?'S':'')).join(' '));
}
