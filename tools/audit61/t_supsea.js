const {loadDF}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');const sup=require('./sup61');
const [,,eng,sc,seed,mode,N,every,fm]=process.argv;const DF=loadDF(eng);const M=m61.build(DF);sup.make(M);sup.addSea(M,fm||'faction');const {En,R}=DF;
let tot=0,diffs={},ex=[];const E=+every||8;
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+N,twin:false,onStep:(g,a,n,res)=>{if(res.steps%E!==0||g.pending)return;const ctl=M.controlMap(g);const bm=M.beachMap(g);
 for(const u of Object.values(g.units)){if(!u.hex||u.box||bm[u.hex]||u.hex==='1234')continue;const d=M.def(u);if(u.back?d.supplyBack:d.supplyFront)continue;if(d.nation==='YU')continue;
  const mine=M.supplySea(g,u,{ctl});let e;try{e=R.supplied(g,En.getMap(),u,{});}catch(x){continue;}tot++;
  if(!!mine.ok!==!!e){const k=u.faction+':'+d.nation+':'+(mine.ok?'miSI':'miNO');diffs[k]=(diffs[k]||0)+1;if(ex.length<30)ex.push({s:res.steps,u:u.name,hex:u.hex,mine:mine.ok+(mine.via?' '+mine.via:''),eng:e,w:g.weather});}}}});
console.log('cmp',tot,'diffs',JSON.stringify(diffs));for(const e of ex.slice(0,+process.env.NEX||8))console.log(JSON.stringify(e));
