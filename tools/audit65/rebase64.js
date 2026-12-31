// audit64 — figura de rebase aéreo (p.14): OKH aéreo solo en ZOC soviética => opciones {Novorossisk, Krasnodar, 2936}; no 2837 (ZOC) ni 2736 (sin ciudad/raíl)
const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const DF=loadDF();
let tot=0,fl=0;const chk=(n,a,b)=>{tot++;if(a!==b){fl++;console.log('FALLO',n,a,b);}};
const g0=DF.createGame('Campaign',1);try{DF.En.legalActions(g0);}catch(e){}try{DF.En.step(g0,{t:'x'});}catch(e){}const REB=()=>DF.__ctx.__REB;const H=DF.En.getMap(g0).hexes;
for(const ah of ['2737','2738','2637']){
 const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);for(const a of Object.values(g.air)){a.hex=null;a.box='Western & OKH Force Pool';}
 // control por defecto del escenario (línea de inicio)
 F.place(DF,g,'2838',{faction:'SOV',nation:'SU',type:'leg'});F.finish(g);
 const air=Object.values(g.air).find(a=>a.faction==='OKH'&&!a.elite);air.hex=ah;air.box=null;
 const m=syncBeach(DF,g);g.perf=g.perf||null;
 let la=[];try{la=DF.En.legalActions(g);}catch(e){console.log('la err',e.message)}try{DF.En.step(g,la[0]);}catch(e){console.log('err',e.message);}
 const p=g.pending||g.suspended;if(ah==='2737'){const o=(p&&p.options)||[];chk('REBASE opciones = {Novorossisk 2735, Krasnodar 2836, 2936}',JSON.stringify([...o].sort()),JSON.stringify(['2735','2836','2936']));chk('REBASE no 2837 (ZOC)',o.includes('2837'),false);chk('REBASE no 2736 (sin ciudad/raíl)',o.includes('2736'),false);}console.log(ah,'pending',p&&p.type,p&&JSON.stringify(p.options),p&&JSON.stringify(p.areas),'hex now',air.hex);
}
console.log('ciudad/rail 2736',H['2736'].city,'2936',H['2936'].city,H['2936'].terrain,'2836',H['2836'].city,'2735',H['2735'].city,H['2735'].port);
console.log('REBASE64 total',tot,'fallos',fl);
