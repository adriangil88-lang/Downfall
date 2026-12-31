const {loadDF}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');const sup=require('./sup61');
const [,,eng,sc,seed,mode,at]=process.argv;const DF=loadDF(eng);const M=m61.build(DF);sup.make(M);
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+at+1,twin:false,onStep:(g,a,n,res)=>{if(res.steps===+at){
 const u=Object.values(g.units).find(u=>u.name==='OKW 15');console.log(u.hex,u.faction,g.weather);
 const ctl=M.controlMap(g);console.log(JSON.stringify(M.supplyLand(g,u,{ctl})));
 const bm=M.beachMap(g);
 for(const h of [u.hex,...M.walkAdj(u.hex,bm)])console.log(h,M.hex(h).terrain,M.hex(h).flag,M.hex(h).country,ctl[h],M.at(g,h).map(x=>x.faction+x.name).join(','));
 // BFS tree
}}});
