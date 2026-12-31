// audit65 — 10.3/A.1: «Western air units can be placed in the United Kingdom or Middle East land areas» (sólo el Oeste). Modelo propio: oferta de áreas por facción en air_place.
const fs=require('fs');const {loadSrc,enginePath}=require('./lib');
let src=fs.readFileSync(enginePath(),'utf8');
src=src.replace(/function (\w+)\(\w+\)\s*\{\s*return \w+\s*===\s*"WEST"\s*\?\s*\[[^\]]*\]\s*:\s*\[\]\s*;?\s*\}/,m=>m+'globalThis.__GR=$1;'.replace('$1',m.match(/function (\w+)/)[1]));
const DF=loadSrc(src);
// la función se registra al llamarse; forzamos una llamada vía __GR tras cargar un juego y colocar aéreos
const g=DF.createGame('Campaign',1);let got=null;
try{DF.En.legalActions(g);}catch(e){}
const GR=DF.__ctx.__GR;let fails=0,n=0;
if(!GR){console.log('AREAS65 no se pudo exportar Gr');process.exit(0);}
const W=GR('WEST');n++;if(JSON.stringify([...W].sort())!==JSON.stringify(['Middle East','United Kingdom']))fails++;
for(const F of ['SOV','OKH','OKW']){n++;if((GR(F)||[]).length)fails++;}
console.log('AREAS65 casos',n,'fallos',fails);
