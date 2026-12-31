const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF(process.env.ENGINE);const sc=process.argv[2],seed=+process.argv[3],mode=process.argv[4],stop=+process.argv[5];
let pv=null;
runGame(DF,{scenario:sc,seed,mode,maxSteps:stop+1,twin:false,monitors:[{before:(g,a)=>{pv={ev:JSON.stringify(g.events).slice(0,140),vp:g.vp,track:g.track.slice(),orders:JSON.stringify(g.orders[g.active]),active:g.active,pending:g.pending&&g.pending.type,mk:JSON.stringify(g.init.markers[g.active])};}}],onStep:(g,a,n,res)=>{if(res.steps===stop){console.log('A',JSON.stringify(a));console.log('BEFORE',JSON.stringify(pv));console.log('vp after',g.vp,'NOTICES',JSON.stringify(n).slice(0,800));}}});
