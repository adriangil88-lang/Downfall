const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF('/home/claude/work/app/engine.js');const {PM,En}=DF;let shown=0;
runGame(DF,{scenario:'Campaign',seed:16003,mode:'normal',maxSteps:400,twin:false,onStep:(g,a,n,res)=>{
 if(g.pending&&g.pending.type==='redeploy'&&shown<2){shown++;const map=En.getMap();const o=PM.options(g,map,g.pending);
  console.log(JSON.stringify(g.pending).slice(0,300));console.log(JSON.stringify(g.perf,(k,v)=>v instanceof Set?[...v]:v).slice(0,500));
  console.log(JSON.stringify(o).slice(0,800));}}});
