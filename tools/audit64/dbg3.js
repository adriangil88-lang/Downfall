const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const DF=loadDF();
const T=DF.geo.unitDefs;const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);
const u=Object.values(g.units).find(x=>!x.hex&&x.faction==='WEST'&&T[x.gpid].typeFront==='airborne');console.log(u&&u.name,u&&JSON.stringify(T[u.gpid]));
u.hex='3030';u.box=null;u.back=false;
F.place(DF,g,'3031',{faction:'OKW',nation:'GE',type:'leg'});
const air=Object.values(g.air).filter(a=>a.faction==='WEST');air[0].hex='3333';air[0].box=null;
g.hands.WEST=['W19'];g.sitCont={F:'WEST',order:'ops'};
console.log(DF.__SIT.offers(g,'WEST','ops'));
