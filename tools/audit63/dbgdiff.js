const fs=require('fs');const {loadDF}=require('./lib');const SUP=require('./sup63');const {syncBeach}=require('./supcmp');
const DF=loadDF();const f=process.argv[2];const want=process.argv[3];const idx=+process.argv[4]||0;
const r=JSON.parse(fs.readFileSync(f));const ds=r.diffs.filter(d=>!want||(d.nation===want||d.faction===want));const d=ds[idx];
console.log(ds.length,'diffs;',d.u,d.hex,d.faction,d.nation,'eng',d.eng,'mod',d.mod,'beach',d.beach,d.scenario,d.weather);
const g=DF.CL.deserialize(d.state);g.cityControl['1234']='WEST';const map=syncBeach(DF,g);const M=SUP.build(DF,g,{beach:d.beach});
const u=Object.values(g.units).find(x=>x.name===d.u&&(x.hex||x.box)===d.hex);
console.log(JSON.stringify(u));
const eo=DF.R.supplied(g,map,u,d.beach?{beach:true}:{});console.log('eng',eo,'mod',M.trace(u),SUP.last.p);
// trazado del motor: usar inSupply si se puede
const H=M.H;console.log('ctl1234',M.ctl('1234'),'walk1233',M.walk('1233').join(),'walk1234',M.walk('1234').join(),'kind1234',H['1234'].kind,'flag',H['1234'].flag,'ctl1233',M.ctl('1233'));
const {z,occ}=M.enemyZoc('WEST');console.log('Z1234',z.has('1234'),occ.has('1234'));
console.log('units at 1234',Object.values(g.units).filter(x=>x.hex==='1234'||x.box==='Middle East').map(x=>x.name+x.faction));
console.log('fleets WEST:',Object.values(g.fleets).filter(f=>f.faction==='WEST'&&DF.geo.sea[f.area]).map(f=>f.area.slice(0,12)+(f.ready?'':'(NR)')+(f.sunk?'S':'')).join(' '));
console.log('fleets AXIS:',Object.values(g.fleets).filter(f=>f.faction!=='WEST'&&DF.geo.sea[f.area]).map(f=>f.faction+f.area.slice(0,12)+(f.ready?'':'(NR)')).join(' '));
console.log('beach',JSON.stringify(g.beach.markers),'ctl1809',M.ctl('1809'),'portSea1809',H['1809'].portSeaAreas);
{const {z,occ}=M.enemyZoc('WEST');
for(const h of ['1809','1808','1807','1806','1805','1804','1803','1708','1707','1810','1811','1812'])console.log(h,'ctl',M.ctl(h),'zoc',z.has(h),'occ',occ.has(h),'terr',H[h].terrain,'ctry',H[h].country,'diff',M.isDifficult(h),'units',Object.values(g.units).filter(x=>x.hex===h).map(x=>x.faction).join('/'));
console.log('rail 1809|1808',JSON.stringify(M.map.side('1809','1808')));}
{const {loadDbg}=require('./dbglib');const D2=loadDbg();const g2=D2.CL.deserialize(d.state);g2.cityControl['1234']='WEST';const m2=syncBeach(D2,g2);
 const u2=Object.values(g2.units).find(x=>x.name===d.u&&(x.hex||x.box)===d.hex);
 const r=D2.__ctx.__INS(g2,m2,u2,d.beach?{beach:true}:{});console.log('ENGINE PATH',JSON.stringify(r).slice(0,600));}
