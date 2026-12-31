const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();const m=require('./ordmon65').make(DF);
const sc=process.argv[2]||'Overlord',seed=+process.argv[3]||20001,mode=process.argv[4]||'normal';
const r=runGame(DF,{scenario:sc,seed,mode,maxSteps:14000,twin:false,monitors:[{before:(g,a)=>m.before(g,a),after:(g,a,n)=>m.after(g,a,n)}]});
console.log('ORD65',sc,seed,mode,JSON.stringify(m.counts),'viol',m.viol.length,JSON.stringify(m.viol.slice(0,5)),'rej',r.rejects.length);
