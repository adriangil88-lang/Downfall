const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF();let n=0;
runGame(DF,{scenario:'Campaign',seed:17002,mode:'normal',twin:false,maxSteps:600,onStep:(g,a)=>{
 const p=g.pending;if(p&&p.type==='combat_confirm'&&n++<3){console.log(JSON.stringify(g.perf));console.log(JSON.stringify(g.combat.played),JSON.stringify(g.combat.ctx),JSON.stringify(g.combat.rxDone), Object.keys(g.combat));}
}});
