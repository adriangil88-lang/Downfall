const {loadDF}=require('./lib');const {runGame}=require('./h61');const {make}=require('./mon62');
const [,,sc,seed,stp]=process.argv;
const DF=loadDF();const mon=make(DF);const G=mon.G;
runGame(DF,{scenario:sc,seed:+seed,mode:'normal',twin:false,maxSteps:+stp+1,monitors:[mon],onStep:(g,a,n,res)=>{
 if(res.steps===+stp&&g.pending&&g.pending.type==='combat_confirm'){const ct=mon.ctxOf(g);
  console.log('att',ct.att.map(u=>u.name+' '+u.hex+' st'+u.steps+(u.back?'b':'')+' '+G.type(u)+' '+G.def(u).nation+(G.elite(u)?' E':'')+(G.consc(u)?' C':'')));
  console.log('def',ct.def.map(u=>u.name+' '+u.hex+' st'+u.steps+' '+G.type(u)+' '+G.def(u).nation),'parts',ct.partsDef.length);
  console.log('preview',JSON.stringify(g.pending.preview),'ctx',JSON.stringify(g.combat.ctx),'model',JSON.stringify(mon.cm.model(g,ct,mon.playedOf(g))).slice(0,500),'hex',JSON.stringify(G.H[ct.tgt]),'weather',g.weather,'perf',JSON.stringify(g.perf));
  console.log(JSON.stringify(mon.playedOf(g)),[...mon.canc]);
 }}});
