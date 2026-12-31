const {loadDF}=require('./lib');const {runGame}=require('./h61');
const [,,sc,seed,s0,s1]=process.argv;
const DF=loadDF();
runGame(DF,{scenario:sc,seed:+seed,mode:'normal',twin:false,maxSteps:+s1+1,onStep:(g,a,n,res)=>{
 if(res.steps>=+s0&&res.steps<=+s1){console.log(res.steps,JSON.stringify(a).slice(0,160),'=>',g.pending&&g.pending.type,g.pending&&g.pending.role,g.pending&&g.pending.cardType,JSON.stringify((g.combat&&g.combat.played)||null),JSON.stringify(n.map(x=>x.type)),JSON.stringify(g.combat&&g.combat.ctx&&{hq:g.combat.ctx.hqBonusAtt,hd:g.combat.ctx.hqBonusDef,dr:g.combat.ctx.hqCombatDrm}));}}});
