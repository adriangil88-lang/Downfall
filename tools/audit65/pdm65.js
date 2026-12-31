// audit65 — modificador persistente de tirada de las cartas de evento boca arriba (texto de E3/E6/E8: «as long as this card is face-up, the <faction(s)> add(s) 1 to each of its rolls»).
// Modelo propio: sólo E3 (SOV +1), E6 (WEST +1), E8 (OKH y OKW +1); acumulan si hay varias boca arriba (spent/current/pending); resto 0.
const fs=require('fs');const {loadSrc,enginePath}=require('./lib');
let src=fs.readFileSync(enginePath(),'utf8').replace(/persistentMod:\s*(\w+)/,'persistentMod:globalThis.__PMOD=$1');
const DF=loadSrc(src);const T=DF.__ctx.__PMOD;let n=0,bad=[];
if(!T){console.log('PDM65 sin export');process.exit(0);}
const EXP={E3:{SOV:1},E6:{WEST:1},E8:{OKH:1,OKW:1}};
const ids=[];for(let i=1;i<=40;i++)ids.push('E'+i);
const ev=(s,c,p)=>({events:{spent:s||null,current:c||null,pending:p||null}});
for(const F of ['SOV','WEST','OKH','OKW']){
  for(const id of ids){n++;const w=(EXP[id]||{})[F]||0;const got=T(F,ev(id,null,null));if(got!==w)bad.push({F,id,got,w});}
  for(const [a,b] of [['E3','E6'],['E3','E8'],['E6','E8'],['E3','E3']]){n++;const w=((EXP[a]||{})[F]||0)+((EXP[b]||{})[F]||0);
    const got=T(F,ev(a,b,null));if(got!==w)bad.push({F,a,b,got,w});}
}
console.log('PDM65 casos',n,'fallos',bad.length);console.log(bad.slice(0,5).map(x=>JSON.stringify(x)).join('\n'));
