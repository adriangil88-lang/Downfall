const {loadDF}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');const sup=require('./sup61');const mov=require('./mov61');
const [,,eng,sc,seed,mode,N]=process.argv;const DF=loadDF(eng);const M=m61.build(DF);sup.make(M);mov.make(M);const {PM,En}=DF;
var tot_d=0;let cmp=0,diffs={},ex=[],groups=0;
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+N,twin:false,onStep:(g,a,n,res)=>{
 if(!(g.pending&&g.pending.type==='redeploy'))return;const map=En.getMap();let o;try{o=PM.options(g,map,g.pending);}catch(e){return;}
 const bm=M.beachMap(g);
 for(const gr of o.groups||[]){const set=[gr.ids];if(gr.ids.length>1)for(const i of gr.ids)set.push([i]);
  for(const ids of set){const u0=g.units[ids[0]];if(!u0.hex||u0.box)continue;if(u0.hex==='1234'||bm[u0.hex])continue;
   const F=g.perf.F;let eng_;try{eng_=new Set(PM.destinations(g,map,ids));}catch(e){continue;}
   const reach=M.moveReach(g,ids,g.perf.mp,F);const mine=new Set([...reach].filter(h=>M.stackLegal(g,ids,h,F)));
   const parts=new Set(Object.values(g.partisans).filter(p=>p.hex).map(p=>p.hex));const air=new Set(Object.values(g.air).filter(x=>x.hex).map(x=>x.hex));
   const skip=h=>parts.has(h)||air.has(h)||h==='1234'||bm[h];
   groups++;
   for(const h of mine)if(!eng_.has(h)&&!skip(h)){const k='miSI-motorNO';diffs[k]=(diffs[k]||0)+1;if(ex.length<25)ex.push({s:res.steps,k,u:g.units[ids[0]].name,from:u0.hex,to:h,mp:g.perf.mp,w:g.weather,op:g.perf.op});}
   for(const h of eng_)if(!mine.has(h)&&!skip(h)){const k='miNO-motorSI';diffs[k]=(diffs[k]||0)+1;if(ex.length<25)ex.push({s:res.steps,k,u:g.units[ids[0]].name,from:u0.hex,to:h,mp:g.perf.mp,w:g.weather,op:g.perf.op});}
   cmp++;tot_d=(typeof tot_d==="undefined"?0:tot_d)+eng_.size;}}}});
console.log("destinos totales comparados",typeof tot_d==="undefined"?0:tot_d);
console.log('grupos',groups,'comparaciones',cmp,'diffs',JSON.stringify(diffs));for(const e of ex.slice(0,+process.env.NEX||12))console.log(JSON.stringify(e));
