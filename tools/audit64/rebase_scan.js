const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const DF=loadDF();
const g0=DF.createGame('Campaign',1);const H=DF.En.getMap(g0).hexes;
const cands=Object.keys(H).filter(h=>H[h].kind==='land'&&Math.hypot(H[h].x-H['2837'].x,H[h].y-H['2837'].y)<420);
for(const ah of cands){
 const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);for(const a of Object.values(g.air)){a.hex=null;a.box='Western & OKH Force Pool';}

 F.place(DF,g,'2838',{faction:'SOV',nation:'SU',type:'leg'});F.finish(g);
 const air=Object.values(g.air).find(a=>a.faction==='OKH'&&!a.elite);air.hex=ah;air.box=null;const m=syncBeach(DF,g);
 try{const la=DF.En.legalActions(g);DF.En.step(g,la[0]);}catch(e){}
 const p=g.pending;if(p&&p.type==='air_rebase'&&p.options.length===3)console.log(ah,JSON.stringify(p.options));
}
