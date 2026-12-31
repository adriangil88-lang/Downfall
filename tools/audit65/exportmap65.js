const {loadDF}=require('./lib');const DF=loadDF();const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);
const H={},S=[];for(const [id,h] of Object.entries(m.hexes))H[id]={x:h.x,y:h.y,kind:h.kind,terrain:h.terrain,city:h.city,port:h.port,flag:h.flag,country:h.country,objective:h.objective,seaArea:h.seaArea};
for(const [k,s] of m.sides)S.push(s);
require('fs').writeFileSync('mapdata65.json',JSON.stringify({H,S}));console.log(Object.keys(H).length,S.length);
