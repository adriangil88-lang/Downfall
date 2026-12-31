const {loadDF}=require('./lib');const {runGame}=require('./h61');
const [,,eng,sc,seed,mode,at]=process.argv;const DF=loadDF(eng);const {En}=DF;
let n=0;
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+at+1,twin:false,monitors:[{before:(g,a)=>{if(n++===+at){
  const la=En.legalActions(g);console.log(JSON.stringify(la.filter(x=>x.t==='pick'||x.t==='toPlanning'||x.t==='pickPlanning').map(x=>[x.t,x.idx,x.opt,x.box,x.cost,x.order])));}}}]});
