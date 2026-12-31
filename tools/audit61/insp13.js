const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF('/home/claude/work/app/engine.js');const {PM,En}=DF;let shown=0;
runGame(DF,{scenario:'Husky',seed:16001,mode:'extreme',maxSteps:700,twin:false,onStep:(g,a,n,res)=>{
 if(g.pending&&g.pending.type==='redeploy'&&g.perf&&g.perf.naval&&shown<3){const map=En.getMap();const o=PM.options(g,map,g.pending);
  for(const gr of o.groups){const r=PM.p2pDestinations(g,map,gr.ids);if(r.length&&shown<3){shown++;console.log(g.perf.F,g.perf.op,gr.hex,gr.ids.length,JSON.stringify(r).slice(0,400));}}}}});
