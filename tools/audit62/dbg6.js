const {loadDF}=require('./lib');const {runGame}=require('./h61');const {make}=require('./mon62');
const DF=loadDF();const mon=make(DF);const G=mon.G;
runGame(DF,{scenario:'Campaign',seed:17002,mode:'normal',twin:false,maxSteps:337,monitors:[mon],onStep:(g,a,n,res)=>{
 if(res.steps===336){console.log(JSON.stringify(g.perf),g.active,g.pending.type);const fo=DF.PM.fleetOptions(g,DF.En.getMap());console.log(JSON.stringify(fo.map(o=>[o.area,o.ids.length,o.dests.length])));
 const fl=require('./fleet').make(G);console.log(fl.movable(g,'WEST').map(f=>f.name+'|'+f.area+'|'+f.ready+'|'+f.sunk+'|'+f.interdicted+'|'+JSON.stringify(Object.keys(f))));}}});
