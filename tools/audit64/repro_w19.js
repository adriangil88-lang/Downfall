// audit64 — reproducción V1 (W19-AIR-COUNT): Oeste con 1 unidad aérea en el área «United Kingdom» y OKW sin ninguna en el mapa; hay una aerotransportada con enemigo a ≤2 hexes.
// rb 2.3.2: las unidades aéreas del Oeste pueden estar en las áreas UK/Oriente Medio (forman parte del mapa). W19: «más unidades aéreas en juego que el OKW» (1 > 0) => debe poder jugarse.
const {loadDF}=require('./lib');const F=require('../audit63/forced');const DF=loadDF();
const T=DF.geo.unitDefs;const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);
for(const a of Object.values(g.air)){a.hex=null;a.box='Western & OKH Force Pool';}
const ab=Object.values(g.units).find(x=>!x.hex&&x.faction==='WEST'&&T[x.gpid].typeFront==='airborne');ab.hex='3030';ab.box=null;ab.back=false;
F.place(DF,g,'3031',{faction:'OKW',nation:'GE',type:'leg'});
const w=Object.values(g.air).find(a=>a.faction==='WEST');w.hex=null;w.box='United Kingdom';
g.hands.WEST=['W19'];g.sitCont={F:'WEST',order:'ops'};
const ok=DF.__SIT.offers(g,'WEST','ops').includes('W19');
console.log('W19 ofrecida con 1 aéreo en UK vs 0 OKW:',ok,ok?'(correcto)':'<-- VIOLACIÓN (debería ser true)');
process.exit(ok?0:1);
