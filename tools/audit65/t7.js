const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();const m=require('./m65').make(DF);
const sc=process.argv[2]||'Overlord',seed=+process.argv[3]||20001,N=+process.argv[4]||2000;
const g0=null;
const mon={start:(g)=>m.start(g),before:(g,a,r)=>m.before(g,a,r),after:(g,a,n,r)=>m.after(g,a,n,r)};
const r=runGame(DF,{scenario:sc,seed,mode:'normal',maxSteps:N,twin:false,monitors:[mon]});
console.log(r.steps,JSON.stringify(r.over),JSON.stringify(m.counts));
const by={};for(const v of m.viol){(by[v.id]=by[v.id]||[]).push(v);}
for(const k in by)console.log(k,by[k].length,JSON.stringify(by[k].slice(0,4)));
