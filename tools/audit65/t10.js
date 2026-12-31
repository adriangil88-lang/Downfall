const {loadDF}=require('./lib');const DF=loadDF();const g=DF.createGame('Campaign',5);
g.cityControl['3420']='SOV';g.cityControl['3833']='AXIS';
console.log(g.objectives['3420'],g.objectives['3833'],g.vp);
const la=DF.En.legalActions(g);console.log(la.length,JSON.stringify(la[0]));
DF.En.step(g,la[0]);console.log(g.objectives['3420'],g.objectives['3833'],g.vp,g.cityControl['3420'],g.phase);
DF.En.step(g,DF.En.legalActions(g)[0]);console.log(g.objectives['3420'],g.objectives['3833'],g.vp,g.cityControl['3420'],g.phase);
