const {loadDF}=require('./lib');const DF=loadDF();
console.log(Object.keys(DF));for(const k of Object.keys(DF))console.log(k,typeof DF[k]==='object'?Object.keys(DF[k]).join(','):typeof DF[k]);
const g=DF.createGame('Campaign',1);
console.log(JSON.stringify(Object.values(g.units).slice(0,2)),JSON.stringify(Object.values(g.partisans).slice(0,2)),JSON.stringify(g.cityControl).slice(0,300),JSON.stringify(g.sw),g.turn,g.period,JSON.stringify(g.init).slice(0,300));
