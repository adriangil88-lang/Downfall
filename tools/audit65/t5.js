const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();
const r=runGame(DF,{scenario:'Overlord',seed:20001,mode:'normal',maxSteps:700,twin:false});
console.log(r.steps,JSON.stringify(r.notices));
console.log(JSON.stringify(r.over),r.ms);
