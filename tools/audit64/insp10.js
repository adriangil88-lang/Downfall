const {loadDF}=require('./lib');const DF=loadDF();const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);const H=m.hexes;
for(const h of ['3636','3637','3736','3735','3737','3638','3639']){console.log(h,H[h].x,H[h].y,H[h].kind,H[h].terrain,H[h].city,H[h].flag,m.walk(h).join(','));}
console.log(JSON.stringify(m.side('3636','3637')),JSON.stringify(m.side('3637','3638')));
