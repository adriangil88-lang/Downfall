const {loadDF}=require('./lib');const DF=loadDF();
const g=DF.createGame('Campaign',1);
const s=k=>console.log(k,JSON.stringify(g[k]).slice(0,700));
for(const k of ['decks','hands','events','orders','track','cup','markers','war','tp','sw','beach','beachClosed','flipped','cards'])s(k);
console.log(Object.values(g.air).slice(0,3),Object.values(g.fleets).slice(0,2));
console.log(g.phase,g.pending&&g.pending.type);
console.log(DF.En.legalActions(g).slice(0,3));
