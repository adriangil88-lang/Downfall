const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF(process.env.ENGINE);const sc=process.argv[2],seed=+process.argv[3],mode=process.argv[4],stop=+process.argv[5];
const r=runGame(DF,{scenario:sc,seed,mode,maxSteps:stop+1,twin:false,onStep:(g,a,n,res)=>{if(res.steps===stop){console.log('PENDING',JSON.stringify(g.pending).slice(0,600));console.log('COMBAT',JSON.stringify(g.combat,null,0).slice(0,2500));console.log('perf',JSON.stringify(g.perf));
  const t=g.combat&&g.combat.target;console.log('units at target',JSON.stringify(Object.values(g.units).filter(u=>u.hex===t)),JSON.stringify(Object.entries(g.partisans).filter(([i,p])=>p.hex===t)));}}});
