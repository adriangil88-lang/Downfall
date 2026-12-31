// audit61 — sondas NEGATIVAS de movimiento: decisiones fuera de la oferta deben ser rechazadas por el motor.
const {loadDF,mkrng}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');
const [,,eng,sc,seed,mode,N]=process.argv;const DF=loadDF(eng);const M=m61.build(DF);const {PM,En,CL}=DF;const rng=mkrng(+seed*7+1);
let probes=0,accepted=0;const bad=[];
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+N,twin:false,onStep:(g,a,n,res)=>{
 if(!(g.pending&&g.pending.type==='redeploy')||res.steps%3)return;const map=En.getMap();let o;try{o=PM.options(g,map,g.pending);}catch(e){return;}
 const gr=o.groups&&o.groups[0];if(!gr)return;const ids=[gr.ids[0]];const u=g.units[ids[0]];if(!u.hex)return;
 const dests=new Set(PM.destinations(g,map,ids));
 // candidatos: hexes cercanos (distancia <= mp+3) que no están en la oferta + el propio hex + hexes de mar
 const cand=Object.keys(M.map.hexes).filter(h=>!dests.has(h)&&M.dist(u.hex,h)<=g.perf.mp+3);
 for(let k=0;k<6&&cand.length;k++){const to=rng.pick(cand);const c=CL.clone(g);probes++;let ok=false;
   try{const r=En.step(c,{t:'decide',d:{kind:'move',ids,to}});ok=!(r&&r.error);if(c.pending&&c.pending.type==='redeploy'&&c.units[ids[0]].hex===to)ok=true;else ok=false;}catch(e){ok=false;}
   if(ok){accepted++;if(bad.length<10)bad.push({s:res.steps,u:u.name,from:u.hex,to,mp:g.perf.mp});}}}});
console.log('sondas negativas',probes,'aceptadas ilegalmente',accepted);for(const b of bad)console.log(JSON.stringify(b));
