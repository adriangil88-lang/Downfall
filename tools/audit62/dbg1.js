const {loadDF}=require('./lib');const {runGame}=require('./h61');const {make}=require('./mon62');
const DF=loadDF();const mon=make(DF);const G=mon.G;
runGame(DF,{scenario:'Campaign',seed:17002,mode:'normal',twin:false,maxSteps:394,monitors:[mon],onStep:(g,a,n,res)=>{
 if(res.steps===393){const T='3632';console.log('nb',G.nb[T]);
 for(const h of ['3732','3733','3832']){console.log(h,G.dist(T,h),G.walk(T).includes(h),'units',G.combatUnits(g).filter(u=>u.hex===h).map(u=>u.faction+u.name),'ez',G.ezoc(g,'S').has(h),JSON.stringify(G.H[h].country),JSON.stringify(G.side(T,h)))}
 console.log('att',g.combat.primary,g.combat.flankers, g.combat.F, g.units[g.combat.primary].hex, g.units[g.combat.primary].faction);
 const ez=G.ezoc(g,'S');console.log(G.combatUnits(g).filter(u=>[...G.zocOf(u)].some(q=>['3732','3733','3832'].includes(q))).map(u=>u.faction+u.name+u.hex+'/'+u.steps));
 }}});
