const {loadDF}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');const sup=require('./sup61');const mov=require('./mov61');const p2p=require('./p2p61');
const [,,eng,sc,seed,mode,N]=process.argv;const DF=loadDF(eng);const M=m61.build(DF);sup.make(M);mov.make(M);p2p.make(M);const {PM,En}=DF;
let cmp=0,tot=0,diffs={},ex=[];
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+N,twin:false,onStep:(g,a,n,res)=>{
 if(!(g.pending&&g.pending.type==='redeploy'&&g.perf&&g.perf.naval))return;const map=En.getMap();const o=PM.options(g,map,g.pending);
 for(const gr of o.groups||[]){const ids=gr.ids;const us=ids.map(i=>g.units[i]);if(us.some(u=>/fort/.test(M.type(u))))continue;
  const steps=us.reduce((t,u)=>t+u.steps,0);if(g.perf.p2p+steps>6)continue;
  let eng_;try{eng_=new Set(PM.p2pDestinations(g,map,ids).map(x=>x.to));}catch(e){continue;}
  const mine0=M.p2pDests(g,ids,g.perf.F);if(!mine0)continue;const bm=M.beachMap(g);
  const mine=new Set([...mine0].filter(h=>/^area:/.test(h)||M.stackLegal(g,ids,h,g.perf.F)||h==='1234'));
  cmp++;tot+=eng_.size;
  for(const h of mine)if(!eng_.has(h)){const k='miSI-motorNO';diffs[k]=(diffs[k]||0)+1;if(ex.length<20)ex.push({s:res.steps,k,from:gr.hex||us[0].box,to:h,F:g.perf.F,n:ids.length});}
  for(const h of eng_)if(!mine.has(h)){const k='miNO-motorSI';diffs[k]=(diffs[k]||0)+1;if(ex.length<20)ex.push({s:res.steps,k,from:gr.hex||us[0].box,to:h,F:g.perf.F,n:ids.length});}}}});
console.log('grupos p2p',cmp,'destinos',tot,'diffs',JSON.stringify(diffs));for(const e of ex.slice(0,10))console.log(JSON.stringify(e));
