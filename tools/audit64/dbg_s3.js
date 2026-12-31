const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const DF=loadDF();
const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.weather='snow';for(const f of Object.values(g.fleets))f.area='Unused';for(const k in g.cityControl)g.cityControl[k]='SOV';
const map=syncBeach(DF,g);const s1=map.side('2540','2640'),s2=map.side('2640','2740');s1.rail=false;s2.rail=false;
const u=F.place(DF,g,'2540',{faction:'SOV',nation:'SU',type:null,notBadge:true});F.finish(g);
console.log(!!DF.R.supplied(g,map,u,{}));
