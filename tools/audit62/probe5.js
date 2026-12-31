const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();let n=0,prev=null;
runGame(DF,{scenario:'Campaign',seed:17002,mode:'normal',twin:false,maxSteps:3000,onStep:(g,a,nots)=>{
 const p=g.pending;
 if(g.events.current==='E9'&&p&&p.type==='isolated_choice'&&n<3){n++;console.log(JSON.stringify(p).slice(0,500));console.log(JSON.stringify(nots).slice(0,500));}
 if(prev&&prev!==g.events.current&&g.events.current==='E9')console.log('E9 current at step',g.turn);prev=g.events.current;}});
