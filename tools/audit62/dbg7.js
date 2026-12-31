const {loadDF}=require('./lib');const {runGame}=require('./h61');const {make}=require('./mon62');
const [,,sc,seed,stp]=process.argv;
const DF=loadDF();const mon=make(DF);const G=mon.G;
runGame(DF,{scenario:sc,seed:+seed,mode:'normal',twin:false,maxSteps:+stp+1,monitors:[mon],onStep:(g,a,n,res)=>{
 if(res.steps===+stp){console.log(JSON.stringify(g.perf),g.active,g.pending.type);const fo=DF.PM.fleetOptions(g,DF.En.getMap());console.log(JSON.stringify(fo.map(o=>[o.area,o.ids.map(i=>g.fleets[i].name+':'+g.fleets[i].faction+':'+g.fleets[i].ready),o.dests.length])));
 console.log(Object.values(g.fleets).filter(f=>f.area==='North Sea'||f.area==='North Atlantic Ocean').map(f=>f.name+'|'+f.area+'|'+f.faction+'|'+f.ready));console.log(mon.viol.slice(-2));}}});
