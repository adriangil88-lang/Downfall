const {loadDF}=require('./lib');const fs=require('fs');const DF=loadDF();const {En,CL}=DF;
const pre=JSON.parse(fs.readFileSync('/home/claude/work/audit63/out/pre63.json'));
const sn=pre[3];const g=CL.deserialize(sn.ser);g.rng.d6=()=>6;let a=sn.a;
for(let k=0;k<20;k++){try{En.step(g,a);}catch(e){console.log('err',e.message);break;}const p=g.pending;console.log(k,p&&p.type,p&&JSON.stringify(p).slice(0,200));if(!p)break;
 if(p.type==='combat_cards')a={t:'decide',d:{play:[]}};else break;}
console.log(JSON.stringify(g.combat).slice(0,600));
