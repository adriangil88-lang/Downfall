const {loadDF}=require('./lib');const {runGame}=require('./h61');const fs=require('fs');
const [,,seed,mode,out]=process.argv;const DF=loadDF();const mon=require('./ovlmon64').make(DF);
const r=runGame(DF,{scenario:'Overlord',seed:+seed,mode,maxSteps:+process.env.MAXSTEPS||14000,twin:false,monitors:[mon]});
fs.writeFileSync(out,JSON.stringify({steps:r.steps,over:r.over,rej:r.rejects.length,exc:r.exceptions.length,counts:mon.counts,viol:mon.viol.slice(0,20),mism:mon.mism}));
console.log('OVL',seed,mode,'steps',r.steps,'rej',r.rejects.length,JSON.stringify(mon.counts),'viol',mon.viol.length,JSON.stringify(mon.mism));
