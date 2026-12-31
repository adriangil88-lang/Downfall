const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF();let n=0;
runGame(DF,{scenario:'Campaign',seed:17001,mode:'normal',twin:false,maxSteps:3000,onStep:(g,a)=>{
 if(g.pending&&g.pending.type==='combat_cards'&&n<1){n++;console.log(JSON.stringify(g.pending).slice(0,1500));console.log(JSON.stringify(g.combat).slice(0,2500));console.log(JSON.stringify(g.hands).slice(0,500));}
 if(g.pending&&g.pending.type==='combat_confirm'&&n<2){n++;console.log(JSON.stringify(g.pending).slice(0,1500));}
}});
