// audit63 — partidas solo-ofertas con gemelo. uso: node run_games.js scen seed mode out [monitor]
const {loadDF,enginePath}=require('./lib');const {runGame}=require('./h61');const fs=require('fs');
const [,,sc,seed,mode,out,mon]=process.argv;
const DF=loadDF();
let monitors=[];if(mon){const m=require('./'+mon);monitors=m.make?[m.make(DF)]:[];}
const t=Date.now();
const r=runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+process.env.MAXSTEPS||12000,twin:true,monitors});
r.engine=enginePath();r.wall=Date.now()-t;if(monitors[0]){r.mon={counts:monitors[0].counts,vc:monitors[0].vc,viol:(monitors[0].viol||[]).slice(0,30),skips:monitors[0].skips};}
fs.writeFileSync(out,JSON.stringify(r));
console.log(sc,seed,mode,'steps',r.steps,'over',JSON.stringify(r.over),'rej',r.rejects.length,'twin',r.twinDiffs.length,'exc',r.exceptions.length,'maxMs',Math.round(r.maxMs),'wall',r.wall,r.mon?'MON '+JSON.stringify(r.mon.vc||{}):'');
