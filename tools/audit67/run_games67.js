// audit66 — partidas completas con gemelo + m65 (monitor BM reutilizado como oráculo de PV/clima/NT/pasos, escrito en audit65 desde el texto)
const {loadDF,enginePath}=require('./lib');const {runGame}=require('./h61');const fs=require('fs');
const [,,sc,seed,mode,out]=process.argv;const DF=loadDF();
const m=require('./m65').make(DF);
const mon={start:(g)=>m.start(g),before:(g,a,r)=>m.before(g,a,r),after:(g,a,n,r)=>m.after(g,a,n,r)};
const t=Date.now();
const r=runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+process.env.MAXSTEPS||14000,twin:true,monitors:[mon]});
r.engine=enginePath();r.wall=Date.now()-t;r.m65={counts:m.counts,viol:m.viol,airShort:m.airShort||[]};
fs.writeFileSync(out,JSON.stringify(r));
console.log(sc,seed,mode,'steps',r.steps,'over',JSON.stringify(r.over),'rej',r.rejects.length,'twin',r.twinDiffs.length,'exc',r.exceptions.length,'maxMs',Math.round(r.maxMs),'wall',r.wall,'slow',r.slow.length,'msMean',r.msMean.toFixed(1),'p95',Math.round(r.msP95),'p99',Math.round(r.msP99),'viol66',m.viol.length);
