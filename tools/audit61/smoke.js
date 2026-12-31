const {loadDF,mkrng}=require('./lib');const DF=loadDF();const {createGame,En,CL}=DF;
const g=createGame('Campaign',16001);
console.log(Object.keys(g));console.log(g.phase,g.active,g.turn,g.weather,JSON.stringify(g.pending));
const L=En.legalActions(g);console.log(L.length,JSON.stringify(L.slice(0,3)));
console.log(Object.keys(En));console.log(Object.keys(DF.AD),Object.keys(CL),Object.keys(DF.R).slice(0,60));
