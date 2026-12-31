const {loadDF}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');const sup=require('./sup61');
const [,,eng,sc,seed,mode,at,uname,hx]=process.argv;const DF=loadDF(eng);const M=m61.build(DF);sup.make(M);
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+at+1,twin:false,onStep:(g,a,n,res)=>{if(res.steps===+at){
 const u=Object.values(g.units).find(u=>u.name===uname&&u.hex===hx);console.log(u.hex,M.hex(u.hex).country,JSON.stringify(g.beach.markers),g.weather);
 const ctl=M.controlMap(g);const bm=M.beachMap(g);console.log('bm',JSON.stringify(bm));
 for(const h of [u.hex,...M.walkAdj(u.hex,bm)])console.log(h,M.hex(h).terrain,M.hex(h).kind,M.hex(h).flag,M.hex(h).port,ctl[h],M.at(g,h).map(x=>x.faction+x.name).join(','),g.cityControl[h]);
 console.log(Object.values(g.units).filter(x=>x.hex&&x.faction==='WEST').map(x=>x.name+'@'+x.hex).join(' '));
}}});
