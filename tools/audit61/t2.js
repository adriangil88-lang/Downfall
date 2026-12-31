const {loadDF}=require('./lib');const {runGame}=require('./h61');const {makeMonitor}=require('./mon61');
const DF=loadDF();const sc=process.argv[2]||'Campaign',seed=+process.argv[3]||16001,mode=process.argv[4]||'normal',max=+process.argv[5]||2500,twin=process.argv[6]==='1';
const mon=makeMonitor(DF);const t=Date.now();
const r=runGame(DF,{scenario:sc,seed,mode,maxSteps:max,twin,monitors:[mon]});
console.log(sc,seed,mode,'steps',r.steps,'ms',Date.now()-t,'over',JSON.stringify(r.over),'exc',JSON.stringify(r.exceptions).slice(0,300),'twin',r.twinDiffs.length);
console.log('checks',JSON.stringify(mon.checks));console.log('counts',JSON.stringify(mon.counts));console.log('skipped',JSON.stringify(mon.skipped));
for(const v of mon.viol)console.log(JSON.stringify(v).slice(0,+process.env.W||400));
