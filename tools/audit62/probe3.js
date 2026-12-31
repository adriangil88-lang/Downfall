const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF();const seen={};
runGame(DF,{scenario:'Campaign',seed:17002,mode:'normal',twin:false,maxSteps:1500,onStep:(g,a)=>{
 const p=g.pending;if(!p)return;if(['apply_hits','retreat','advance','react_offer','fate_offer','roll_fate','combat_fw'].includes(p.type)&&!seen[p.type]){seen[p.type]=1;console.log(p.type,JSON.stringify(p).slice(0,1400));}
}});
