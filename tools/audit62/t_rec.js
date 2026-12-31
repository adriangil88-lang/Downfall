const {loadDF}=require('./lib');const {runGame}=require('./h61');const {make}=require('./monrec');const DF=loadDF();const mon=make(DF);
const r=runGame(DF,{scenario:process.argv[2],seed:+process.argv[3],mode:process.argv[4]||'normal',twin:false,maxSteps:+process.argv[5]||3000,monitors:[mon]});
console.log(process.argv[2],process.argv[3],r.steps,JSON.stringify(mon.counts));for(const v of mon.viol.slice(0,6))console.log(JSON.stringify(v));
