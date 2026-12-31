const {loadDF}=require('./lib');const DF=loadDF();const g=DF.createGame('Campaign',1);
const m=DF.En.getMap(g);
const areasSrc=require('fs').readFileSync('engine_pretty.js','utf8');
// area data via move.options? use DF.geo? 
console.log(Object.keys(DF.geo));console.log(JSON.stringify(DF.geo.sea).slice(0,600));
console.log(Object.values(g.units).filter(u=>u.box&&!/Pool|Unused/.test(u.box)).map(u=>u.box+':'+u.nation+':'+u.faction).slice(0,40).join(' '));
