const {loadDF}=require('./lib');const {runGame}=require('./h61');
const [,,eng,sc,seed,mode,from,to]=process.argv;const DF=loadDF(eng);
const M=require('./m61').build(DF);
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+to+1,twin:false,onStep:(g,a,n,res)=>{
 if(res.steps>=+from&&res.steps<=+to){const u3=Object.values(g.units).filter(u=>u.hex==='3514').map(u=>u.name+':'+u.steps);
  console.log(res.steps,JSON.stringify(a).slice(0,160),'| pend',g.pending&&g.pending.type,'| 3514:',u3.join(','),'|',(n||[]).map(x=>x.type).join(','));}}});
