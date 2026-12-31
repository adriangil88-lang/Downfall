const {loadDF}=require('./lib');const DF=loadDF();
const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);const H=m.hexes;
const fl={};for(const k in H)if(H[k].flag)(fl[H[k].flag]=fl[H[k].flag]||[]).push(k);console.log(JSON.stringify(fl));
const nat={};for(const u of Object.values(g.units)){nat[u.faction+':'+u.nation]=1}console.log(Object.keys(nat).join(' '));
console.log(DF.R.supplied.toString().slice(0,300));
