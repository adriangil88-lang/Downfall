const {loadDF}=require('./lib');const DF=loadDF('/home/claude/work/app/engine.js');
const g=DF.createGame('Campaign',16001);const m=DF.En.getMap();
const b=DF.geo.boxes;
for(const k of ['United Kingdom','United States','Middle East']) console.log(k,JSON.stringify(b[k]||null).slice(0,700));
console.log(Object.keys(DF.geo.sea));
for(const [k,v] of Object.entries(DF.geo.sea)) console.log(k,JSON.stringify(v.adjacent.map(a=>[a.area,a.restricted,a.blocked,a.restriction])),JSON.stringify(v.ports),JSON.stringify(v.nonHexPorts));
console.log(g.cityControl&&Object.keys(g.cityControl).length, Object.keys(g.areas||{}) );
