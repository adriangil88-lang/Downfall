// batch61.js <engine.js> <outdir> <spec...>  spec = Scenario:seed:mode
const fs=require('fs');const {loadDF}=require('./lib');const {runGame}=require('./h61');const {makeMonitor}=require('./mon61');
const [,, enginePath,outdir,...specs]=process.argv;fs.mkdirSync(outdir,{recursive:true});
const DF=loadDF(enginePath);
for(const sp of specs){const [sc,seed,mode,twin]=sp.split(':');
  const file=outdir+'/'+sc+'_'+seed+'_'+mode+'.json';if(fs.existsSync(file))continue;
  const mon=makeMonitor(DF);const t=Date.now();
  const r=runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:12000,twin:twin!=='0',monitors:[mon]});
  r.mon={checks:mon.checks,counts:mon.counts,viol:mon.viol.slice(0,60),skipped:mon.skipped,reasons:mon._reasons};
  r.rejects=r.rejects.slice(0,10);r.twinDiffs=r.twinDiffs.slice(0,10);
  fs.writeFileSync(file,JSON.stringify(r));
  console.log(sp,'steps',r.steps,'ms',Date.now()-t,'over',r.over&&r.over.reason,'twin',r.twinDiffs.length,'exc',r.exceptions.length,'viol',Object.keys(mon.counts).length);
}
