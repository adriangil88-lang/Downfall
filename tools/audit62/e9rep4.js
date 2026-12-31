const {loadDF,mkrng}=require('./lib');const {makePlayer}=require('./players61');const {make}=require('./mon62');const {build}=require('./geom');
const DF=loadDF(process.env.ENGINE);const G=build(DF);const {CL,En}=DF;const pre=require('fs').readFileSync('out/e9/e9_fail_pre.json','utf8');
let hits=0;
for(let t=0;t<60&&hits<2;t++){const g=CL.deserialize(pre);const mon=make(DF,{G});const rng=mkrng(900+t);
 const pl={};for(const f of ['SOV','WEST','OKH','OKW'])pl[f]=makePlayer(DF,{seed:rng.int(1e9),mode:'normal'});const trace=[];
 const u=()=>Object.values(g.units).find(x=>x.name==='OKH 9');
 for(let k=0;k<80&&!g.over;k++){const f=(g.pending&&g.pending.faction&&pl[g.pending.faction])?g.pending.faction:(g.active||'SOV');if(!g.pending)for(const x in pl)pl[x].resetMenus();let ch;try{ch=pl[f].choose(g);}catch(e){break;}
  mon.before(g,ch.a);g.notices=[];const i0=u().iso||0,ph=g.phase,pt=g.pending&&g.pending.type,cur=g.events.current;
  try{En.step(g,ch.a);}catch(e){break;}mon.after(g,ch.a,g.notices,{steps:k});
  trace.push([k,ch.a.t,pt,ph,cur,i0,u().iso||0,(g.log.slice(-3).map(x=>x.type)).join('/')].join(' '));
  if(mon.viol.some(v=>v.id==='E9-ISO')){hits++;console.log('HIT t',t);console.log(trace.slice(-14).join('\n'));break;}
  if(g.events.current!=='E9'&&k>3&&mon.counts['E9']>0)break;}}
console.log('hits',hits);
