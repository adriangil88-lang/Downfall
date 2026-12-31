const {loadDF}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');const sup=require('./sup61');
const [,,eng,sc,seed,mode,at,uname]=process.argv;const DF=loadDF(eng);const M=m61.build(DF);sup.make(M);
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+at+1,twin:false,onStep:(g,a,n,res)=>{if(res.steps===+at){
 const u=Object.values(g.units).find(x=>x.name===uname&&x.hex);const ctl=M.controlMap(g);require('./sup61').addSea(M,'ideology');console.log(JSON.stringify(M.supplySea(g,u,{ctl})));
 console.log(u.hex,JSON.stringify(M.hex(u.hex).portSeaAreas),M.hex(u.hex).port,ctl[u.hex]);
 const bm=M.beachMap(g);console.log('bm',JSON.stringify(bm),'mul',JSON.stringify(g.beach.markers));
 console.log('adj',M.walkAdj(u.hex,bm).map(h=>h+':'+M.hex(h).kind+':'+(M.hex(h).port?'P':'')+':'+ctl[h]).join(' '));
}}});
