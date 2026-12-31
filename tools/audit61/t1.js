const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();
const t=Date.now();
const r=runGame(DF,{scenario:'Campaign',seed:16001,mode:'normal',maxSteps:+process.argv[2]||300,twin:process.argv[3]!=='0',onStep:(g,a,n,res)=>{if(res.steps%100===0)console.log(res.steps,Date.now()-t,g.phase,g.pending&&g.pending.type);}});
console.log(JSON.stringify({steps:r.steps,ms:r.ms,maxMs:r.maxMs,exc:r.exceptions,fb:r.fallbacks,orej:r.offerRejected,rm:r.rejMsgs,tw:r.twinDiffs.slice(0,3)}).slice(0,2500));
