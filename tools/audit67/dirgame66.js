// audit66 T5 — partidas con TODAS las cartas de acción inyectadas en las manos (Fate, situacionales, de libre ataque, de combate, HQ) y el monitor mon62 (BJ) + m65 (BM).
// Así cada carta aparece en flujos reales (Fate tras tiradas, jugadas dirigidas de ataque libre S3/S25/S30/A23/W12/W21, reacciones A16/W2, etc.).
const {loadDF,enginePath}=require('./lib');const {runGame}=require('./h61');const {build}=require('./geom');const {make}=require('./mon62');const fs=require('fs');
const [,,sc,seed,mode,out]=process.argv;const DF=loadDF();const G=build(DF);
const mon62=make(DF,{G});const m65=require('./m65').make(DF);
const inj={start:(g)=>{const ids={AXIS:[],SOV:[],WEST:[]};for(const d of ['axis','soviet','west'])for(const c of DF.geo.cards[d])ids[c.id[0]==='A'?'AXIS':c.id[0]==='S'?'SOV':'WEST'].push(c.id);
  let i=0;for(const [k,list] of Object.entries(ids)){const d=g.decks[k];for(const id of list){if(Object.values(g.hands).some(h=>h.includes(id)))continue;for(const pile of ['draw','discard','pending','removed']){const j=(d[pile]||[]).indexOf(id);if(j>=0)d[pile].splice(j,1);}
    const f=k==='AXIS'?(i++%2?'OKW':'OKH'):k;g.hands[f].push(id);}}}};
const w=(m)=>({start:(g,r)=>m.start&&m.start(g,r),before:(g,a,r)=>m.before&&m.before(g,a,r),after:(g,a,n,r)=>m.after&&m.after(g,a,n,r)});
const t=Date.now();
const r=runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+process.env.MAXSTEPS||14000,twin:true,monitors:[inj,w(mon62),w(m65)]});
r.wall=Date.now()-t;
fs.writeFileSync(out,JSON.stringify({...r,mon62:{counts:mon62.counts,vc:mon62.vc,viol:mon62.viol.slice(0,30),skips:mon62.skips},m65:{counts:m65.counts,viol:m65.viol.slice(0,30)}}));
console.log(sc,seed,mode,'steps',r.steps,'over',JSON.stringify(r.over&&r.over.reason),'rej',r.rejects.length,'twin',r.twinDiffs.length,'exc',r.exceptions.length,'maxMs',Math.round(r.maxMs),'MON62',JSON.stringify(mon62.vc||{}),'viol62',mon62.viol.length,'viol65',m65.viol.length);
console.log('contadores62',JSON.stringify(mon62.counts));
