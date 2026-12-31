// audit65 — sonda de partida corta para mutantes: Overlord, sin gemelo, monitor m65. Imprime 'fallos N' (viol65 + rechazos + resultado distinto del base).
const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF();const m=require('./m65').make(DF);
const mon={start:(g)=>m.start(g),before:(g,a,r)=>m.before(g,a,r),after:(g,a,n,r)=>m.after(g,a,n,r)};
const sc=process.argv[2]||'Overlord',seed=+process.argv[3]||20001,mode=process.argv[4]||'normal';
const r=runGame(DF,{scenario:sc,seed,mode,maxSteps:+process.env.MAXSTEPS||14000,twin:false,monitors:[mon]});
const viol=Array.isArray(m.viol)?m.viol.length:Object.keys(m.viol||{}).length;
const base=process.env.BASE_OVER||'turn8_period3';
const odd=(r.over&&r.over.reason===base)?0:1;
console.log('GAME65',sc,seed,mode,'steps',r.steps,'over',JSON.stringify(r.over),'viol',viol,'rej',r.rejects.length,'exc',r.exceptions.length,'fallos',viol+r.rejects.length+odd);
