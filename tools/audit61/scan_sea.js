const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF('/home/claude/work/app/engine.js');const seen={};
const [,,sc,seed,mode,N]=process.argv;
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+N,twin:false,onStep:(g,a,n,res)=>{for(const x of n||[]){if(x.type==='interception'||x.type==='sea_attack'){const k=x.type+':'+(x.why||'');seen[k]=(seen[k]||0)+1;if(seen[k]<=2)console.log(res.steps,JSON.stringify(x),'|',JSON.stringify(a).slice(0,90));}}}});
console.log(seen);
