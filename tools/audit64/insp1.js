const {loadDF}=require('./lib');const DF=loadDF();
const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);
console.log(Object.keys(m),Object.keys(m.hexes).length);
const ks=Object.keys(m.hexes);console.log(ks.slice(0,5),JSON.stringify(m.hexes['2220']),JSON.stringify(m.hexes['3010']));
console.log(typeof m.side,m.walk('2220'),m.walk('2221'));
console.log(Object.keys(m.sides||{}).length, JSON.stringify(Object.entries(m.sides||{}).slice(0,3)));
console.log(Object.keys(g.units).length,JSON.stringify(Object.values(g.units)[0]));
console.log(Object.keys(g));
