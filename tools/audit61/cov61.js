// audit61 — cobertura de órdenes y pendientes por (escenario, facción, orden) en partidas de ofertas (modo normal/extremo)
const {loadDF}=require('./lib');const {runGame}=require('./h61');const fs=require('fs');
const DF=loadDF(process.argv[2]||'/home/claude/work/app/engine.js');const cov={};const pend={};
const games=[['Campaign',16031,'extreme'],['Campaign',16032,'normal'],['Husky',16033,'extreme'],['Husky',16034,'normal'],['Overlord',16035,'extreme'],['Overlord',16036,'normal']];
for(const [sc,seed,mode] of games){
 runGame(DF,{scenario:sc,seed,mode,maxSteps:2600,twin:false,monitors:[{before:(g,a)=>{
   if(a.t==='pick'||a.t==='pickPlanning'||a.t==='toPlanning'||a.t==='hqChoose'||a.t==='reseed'){const k=sc+'|'+g.active+'|'+(a.t==='pick'?a.order:a.t==='pickPlanning'?'planning>'+a.order:a.t);cov[k]=(cov[k]||0)+1;}
   if(a.t==='freeAttack'){const k=sc+'|'+g.active+'|free:'+a.card;cov[k]=(cov[k]||0)+1;}
   if(a.t==='decide'&&g.pending){const k=sc+'|'+g.pending.type;pend[k]=(pend[k]||0)+1;}}}]});}
fs.writeFileSync(__dirname+'/out/cov.json',JSON.stringify({cov,pend},null,1));
const byF={};for(const k in cov){const [sc,F,o]=k.split('|');(byF[sc+'|'+F]=byF[sc+'|'+F]||[]).push(o+'×'+cov[k]);}
for(const k of Object.keys(byF).sort())console.log(k,byF[k].join(' '));
console.log('pendientes distintos',new Set(Object.keys(pend).map(k=>k.split('|')[1])).size);
