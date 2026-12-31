const {loadDF}=require('./lib');const {runGame}=require('./h61');const {make}=require('./mon62');
const DF=loadDF();const mon=make(DF);
const r=runGame(DF,{scenario:process.argv[2]||'Campaign',seed:+process.argv[3]||17002,mode:'normal',twin:false,maxSteps:+process.argv[4]||3000,monitors:[mon]});
console.log(r.steps,JSON.stringify(mon.counts),JSON.stringify(mon.vc),'skips',JSON.stringify(mon.skips));console.log(mon.viol.slice(0,8));
