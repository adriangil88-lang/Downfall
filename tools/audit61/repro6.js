const {loadDF}=require('./lib');const {runGame}=require('./h61');
const [,,eng,sc,seed,mode,from,to]=process.argv;const DF=loadDF(eng);
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+to+1,twin:false,onStep:(g,a,n,res)=>{
 if(res.steps>=+from&&res.steps<=+to){console.log(res.steps,JSON.stringify(a).slice(0,200),'| pend',g.pending&&g.pending.type);
  if(g.combat){const c=g.combat;console.log(' combat',JSON.stringify({target:c.target,F:c.F,primary:c.primary,flankers:c.flankers,defIds:c.defIds,played:c.played,rxDone:c.rxDone,preview:c.preview,ctx:c.ctx}).slice(0,1500));}
  if(g.pending&&g.pending.type==='combat_confirm')console.log(' pend',JSON.stringify(g.pending).slice(0,1200));}}});
