const {loadDF}=require('./lib');const DF=loadDF();const VP=DF.__VP;
console.log(Object.keys(VP.OBJ).length,JSON.stringify(VP.OBJ));
const g=DF.createGame('Campaign',1);console.log(JSON.stringify(g.objectives),g.vp);
console.log(Object.keys(g));
