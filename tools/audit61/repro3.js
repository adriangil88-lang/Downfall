const {loadDF}=require('./lib');const {runGame}=require('./h61');
const [,,eng,sc,seed,mode,from,to,hex]=process.argv;const DF=loadDF(eng);
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+to+1,twin:false,onStep:(g,a,n,res)=>{
 if(res.steps>=+from&&res.steps<=+to){const u3=Object.values(g.units).filter(u=>u.hex===hex).map(u=>u.name+':'+u.steps);const ar=Object.values(g.air).filter(x=>x.hex===hex).map(x=>x.name);
  console.log(res.steps,JSON.stringify(a).slice(0,200),'| pend',g.pending&&g.pending.type,'|',hex,u3.join(','),ar.join(','),'|',(n||[]).map(x=>x.type+(x.msg?':'+x.msg:'')).join(','));}}});
