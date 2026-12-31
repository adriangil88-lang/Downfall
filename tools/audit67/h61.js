// audit61 — arnés de partidas: jugadores de ofertas (normal/extremo), gemelo guardar/cargar+paso en CADA paso,
// recuento de rechazos del motor, rendimiento, monitores opcionales (m61).
const {loadDF,mkrng}=require('./lib');
const {makePlayer}=require('./players61');
const {createHash}=require('crypto');
const md5=s=>createHash('md5').update(s).digest('hex');

function runGame(DF,{scenario,seed,mode='normal',maxSteps=9000,twin=true,monitors=[],verbose=false,aiLevel=null,onStep=null}){
  const {createGame,En,CL,AD,Rng,AI}=DF;
  const g=createGame(scenario,seed);
  const players={};
  for(const f of ['SOV','WEST','OKH','OKW'])players[f]=makePlayer(DF,{seed:seed*13+f.charCodeAt(0),mode:(mode==='mixed'?(f==='SOV'||f==='OKW'?'extreme':'normal'):mode)});
  const res={scenario,seed,mode,steps:0,over:null,rejects:[],twinDiffs:[],exceptions:[],slow:[],viol:[],maxMs:0,fallbacks:{},offerRejected:{},types:{},notices:{}};
  const actingFaction=(g)=>{ // el que decide: pending.faction o activo; para sit/ciclos usa pending.faction
    const f=g.pending&&g.pending.faction;if(f&&players[f])return f;return g.active&&players[g.active]?g.active:'SOV';};
  let t0=Date.now();
  for(const m of monitors)m.start&&m.start(g,res);
  while(!g.over&&res.steps<maxSteps){
    const F=actingFaction(g);const pl=players[F];
    if(!g.pending)for(const k in players)players[k].resetMenus();
    let ch;try{ch=pl.choose(g);}catch(e){res.exceptions.push({step:res.steps,where:'choose',msg:e.stack.split('\n').slice(0,3).join(' | ')});break;}
    const a=ch.a;
    let tw=null;
    if(twin){try{tw=CL.deserialize(CL.serialize(g));}catch(e){res.exceptions.push({step:res.steps,where:'twin-deser',msg:e.message});break;}}
    for(const m of monitors)m.before&&m.before(g,a,res);
    g.notices=[];const t1=process.hrtime.bigint();
    try{En.step(g,a);}catch(e){res.rejects.push({step:res.steps,type:g.pending&&g.pending.type,a:JSON.stringify(a).slice(0,200),msg:e.message});res.exceptions.push({step:res.steps,where:'step',msg:e.message.slice(0,200)});break;}
    const ms=Number(process.hrtime.bigint()-t1)/1e6;(res.msArr=res.msArr||[]).push(ms);if(ms>res.maxMs)res.maxMs=ms;if(ms>1000)res.slow.push({step:res.steps,ms:Math.round(ms),a:a.t+':'+(a.kind||'')});
    const nots=g.notices||[];for(const n of nots)res.notices[n.type]=(res.notices[n.type]||0)+1;
    if(twin){tw.notices=[];try{En.step(tw,a);}catch(e){res.twinDiffs.push({step:res.steps,msg:'twin threw '+e.message});}
      const s1=CL.serialize(g),s2=CL.serialize(tw);if(s1!==s2)res.twinDiffs.push({step:res.steps,msg:'serialize differs',a:JSON.stringify(a).slice(0,150)});
      // y la carga del estado POSTERIOR debe reproducir el mismo estado
      const back=CL.serialize(CL.deserialize(s1));if(back!==s1)res.twinDiffs.push({step:res.steps,msg:'roundtrip differs'});}
    for(const m of monitors)m.after&&m.after(g,a,nots,res);
    if(onStep)onStep(g,a,nots,res);
    res.steps++;
  }
  for(const m of monitors)m.end&&m.end(g,res);
  res.over=g.over||null;res.turn=g.turn;res.vp=g.vp;res.ms=Date.now()-t0;
  for(const f in players){const s=players[f].stats;for(const k in s.fallback)res.fallbacks[k]=(res.fallbacks[k]||0)+s.fallback[k];for(const k in s.offer_rejected)res.offerRejected[k]=(res.offerRejected[k]||0)+s.offer_rejected[k];for(const k in s.types)res.types[k]=(res.types[k]||0)+s.types[k];
    for(const k in s.rejectMsgs){res.rejMsgs=res.rejMsgs||{};res.rejMsgs[k]=(res.rejMsgs[k]||0)+s.rejectMsgs[k];}}
  if(res.msArr){const a=res.msArr.slice().sort((x,y)=>x-y);res.msMean=a.reduce((x,y)=>x+y,0)/a.length;res.msP95=a[Math.floor(a.length*0.95)];res.msP99=a[Math.floor(a.length*0.99)];delete res.msArr;}
  res.hash=md5(DF.CL.serialize(g));
  return res;
}
module.exports={runGame,md5};
if(require.main===module){
  const [,, enginePath, sc, seed, mode]=process.argv;
  const DF=loadDF(enginePath);
  const r=runGame(DF,{scenario:sc||'Campaign',seed:+seed||16001,mode:mode||'normal'});
  console.log(JSON.stringify({...r,rejects:r.rejects.slice(0,5),twinDiffs:r.twinDiffs.slice(0,5)},null,1).slice(0,3500));
}
