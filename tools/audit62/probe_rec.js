const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();
const seen={};
runGame(DF,{scenario:process.argv[2]||'Campaign',seed:+process.argv[3]||17002,mode:'normal',twin:false,maxSteps:1200,onStep:(g,a)=>{const p=g.pending;const op=g.perf&&g.perf.op;
 if(op&&/recruit|mech/i.test(op)){const k=op+'|'+(p&&p.type);if(!seen[k]){seen[k]=1;console.log(k,JSON.stringify(p).slice(0,700));console.log(' perf',JSON.stringify(g.perf).slice(0,500));console.log(' act',JSON.stringify(a).slice(0,300));}}}});
