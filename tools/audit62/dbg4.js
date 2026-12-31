const {loadDF}=require('./lib');const {runGame}=require('./h61');const {make}=require('./mon62');
const DF=loadDF();const mon=make(DF);const G=mon.G;
runGame(DF,{scenario:'Overlord',seed:17003,mode:'normal',twin:false,maxSteps:893,monitors:[mon],onStep:(g,a,n,res)=>{
 if(res.steps===891){const T='3926';console.log(JSON.stringify(g.combat&&{t:g.combat.target,p:g.combat.primary,f:g.combat.flankers}));
  console.log(G.combatUnits(g).filter(u=>G.dist(u.hex,T)<=1).map(u=>u.faction+u.name+u.hex+'/'+u.steps));
  console.log(Object.values(g.partisans).filter(p=>p.hex&&G.dist(p.hex,T)<=1).map(p=>p.faction+p.hex),G.H[T].country,G.walk(T));
  console.log(JSON.stringify(g.pending).slice(0,300));}}});
