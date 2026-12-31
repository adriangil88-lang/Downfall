// audit63 — M39 (BJ): no occidentales no pueden entrar en áreas terrestres (rb B, Oriente Medio = 1234); ataque, avance y movimiento.
const {loadDF}=require('./lib');const F=require('./forced');const {syncBeach}=require('./supcmp');const DF=loadDF();
const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.cityControl['1234']='WEST';
const ax=F.place(DF,g,'1233',{faction:'OKH',nation:'GE',type:'leg'});const sv=F.place(DF,g,'1133',{faction:'SOV',nation:'SU',type:'leg'});
const w=F.place(DF,g,'1234',{faction:'WEST',nation:'NZ',type:'leg'});F.finish(g);const map=syncBeach(DF,g);
console.log('attackOk Axis 1233→1234:',DF.AT.attackOk(g,map,ax,'1233','1234'),' Sov 1133→1234:',DF.AT.attackOk(g,map,sv,'1133','1234'));
console.log('walk 1233',map.walk('1233').join());
try{const targets=DF.AT.targetAt?DF.AT.targetAt(g,map,ax,'1234'):null;console.log('targetAt',JSON.stringify(targets).slice(0,200));}catch(e){console.log('targetAt err',e.message)}
