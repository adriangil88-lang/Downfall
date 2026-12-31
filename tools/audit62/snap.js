// audit62 — recoge instantáneas en el momento de declarar un ataque (para estados forzados de cartas)
const {loadDF}=require('./lib');const {runGame}=require('./h61');const fs=require('fs');
const [,,sc,seed,mode,out,max]=process.argv;
const DF=loadDF();const snaps=[];
const mon={before:(g,a)=>{if(g.pending&&g.pending.type==='attack_menu'&&a.t==='decide'&&a.d&&a.d.kind==='declare'&&snaps.length<(+max||80)&&Math.random()<0.5)snaps.push({ser:DF.CL.serialize(g),a});}};
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:4000,twin:false,monitors:[mon]});
fs.writeFileSync(out,JSON.stringify(snaps));console.log(out,snaps.length);
