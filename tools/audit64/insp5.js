const {loadDF}=require('./lib');const DF=loadDF();
const g=DF.createGame('Campaign',1);
console.log(JSON.stringify(Object.values(g.partisans).slice(0,3)),Object.keys(g.partisans).length);
console.log(JSON.stringify(g.beach).slice(0,700));
console.log(JSON.stringify(DF.geo.unitDefs[Object.values(g.units)[0].gpid]));
console.log(Object.keys(DF.PM));
const ex=DF.PM.reach.toString();console.log(ex.slice(0,200));
console.log(JSON.stringify(g.weather),g.cityControl&&Object.keys(g.cityControl).length);
