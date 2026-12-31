const {loadDF}=require('./lib');const m61=require('./m61');const sup=require('./sup61');
const DF=loadDF('/home/claude/work/app/engine.js');const M=m61.build(DF);sup.make(M);
const g=DF.createGame('Campaign',16003);
const u=Object.values(g.units).find(u=>u.name==='West 9 Br');console.log(u.hex,M.def(u).nation,u.box);
const ctl=M.controlMap(g);console.log(ctl['1234'],ctl['1132'],M.hex('1234').flag,M.nb['1132'],M.nb['1234']);
console.log(M.side('1132','1233'),M.hex('1132').terrain,M.hex('1132').country);
console.log(JSON.stringify(M.supplyLand(g,u,{ctl})));
