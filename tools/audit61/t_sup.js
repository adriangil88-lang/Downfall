const {loadDF}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');const sup=require('./sup61');
const [,,eng,sc,seed,mode,N,every]=process.argv;
const DF=loadDF(eng);const M=m61.build(DF);sup.make(M);const {En,R}=DF;
let diffs={},tot=0;const ex=[];const E=+every||12;let cnt=0;
const r=runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+N,twin:false,onStep:(g,a,nots,res)=>{
  if(res.steps%E!==0||g.pending)return;
  const ctl=M.controlMap(g);const bm=M.beachMap(g);
  for(const u of Object.values(g.units)){if(!u.hex||u.box||bm[u.hex]||u.hex==='1234')continue;const d=M.def(u);
    const badge=u.back?d.supplyBack:d.supplyFront;if(badge)continue;const mine=M.supplyLand(g,u,{ctl});let e;try{e=R.supplied(g,En.getMap(),u,{noSea:true});}catch(x){e='ERR '+x.message;}
    tot++;if(!!mine.ok!==!!e){const k=u.faction+':'+d.nation+':'+(mine.ok?'miSI':'miNO');diffs[k]=(diffs[k]||0)+1;if(ex.length<40)ex.push({s:res.steps,u:u.id,name:u.name,hex:u.hex,mine:mine.ok,eng:e,w:g.weather});}}}});
console.log('steps',r.steps,'cmp',tot,'diffs',JSON.stringify(diffs));console.log(JSON.stringify(ex.slice(0,10)));
