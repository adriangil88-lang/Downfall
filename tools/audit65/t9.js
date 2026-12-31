const {loadDF}=require('./lib');const DF=loadDF();const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);
for(const h of process.argv.slice(2)){for(const n of m.walk(h)){const s=m.side(h,n);console.log(h,n,s&&('river:'+s.river+' rail:'+s.rail+' strait:'+s.strait+' imp:'+s.impassable));}}
