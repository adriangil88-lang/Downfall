// audit64 — partidas solo-ofertas con gemelo (guardar/cargar en cada paso) y captura de declaraciones de ataque para sondas de avance.
const {loadDF,enginePath}=require('./lib');const {runGame}=require('./h61');const fs=require('fs');
const [,,sc,seed,mode,out]=process.argv;const DF=loadDF();const {CL}=DF;
const pre=[];const mon={before(g,a){if(a.t==='decide'&&a.d&&a.d.kind==='declare'&&a.d.primary&&a.d.target&&pre.length<60&&Math.random()<1)pre.push({ser:CL.serialize(g),a:JSON.parse(JSON.stringify(a))});}};
const t=Date.now();
const r=runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+process.env.MAXSTEPS||14000,twin:true,monitors:[mon]});
r.engine=enginePath();r.wall=Date.now()-t;
fs.writeFileSync(out,JSON.stringify(r));fs.writeFileSync(out.replace(/\.json$/,'.pre.json'),JSON.stringify(pre));
console.log(sc,seed,mode,'steps',r.steps,'over',JSON.stringify(r.over),'rej',r.rejects.length,'twin',r.twinDiffs.length,'exc',r.exceptions.length,'maxMs',Math.round(r.maxMs),'wall',r.wall,'slow',r.slow.length,'pre',pre.length);
