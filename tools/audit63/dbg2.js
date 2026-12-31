const fs=require('fs');const {loadDF}=require('./lib');const SUP=require('/tmp/sup63dbg.js');const {syncBeach}=require('./supcmp');
const DF=loadDF();const r=JSON.parse(fs.readFileSync('out/sf_Campaign_18102.json'));const d=r.diffs.find(x=>x.u==='West 10 Br'&&x.hex==='1226');
const g=DF.CL.deserialize(d.state);g.cityControl['1234']='WEST';const map=syncBeach(DF,g);const M=SUP.build(DF,g,{});
const u=Object.values(g.units).find(x=>x.name===d.u&&x.hex==='1226');
for(const h of ['1226','1227','1234']){console.log(h,'ctl',M.ctl(h),'port',M.H[h].port,M.H[h].portSeaAreas,'flag',M.H[h].flag);}
console.log('walk1226',M.walk('1226').join(),'zoc',[...M.enemyZoc('WEST').z].filter(h=>['1226','1227','1228'].includes(h)));
console.log(Object.values(g.units).filter(x=>x.hex&&['1226','1227','1225','1228'].includes(x.hex)).map(x=>x.name+'@'+x.hex));
console.log('trace',M.trace(u));
const f=Object.values(g.fleets).filter(f=>f.area==='Eastern Mediterranean Sea');console.log(JSON.stringify(f.map(x=>[x.faction,x.ready,x.sunk,x.removed])));
console.log('side',JSON.stringify(M.map.side('1226','1227')),M.isDifficult('1227'),M.isDifficult('1226'),M.H['1227'].terrain,M.H['1226'].terrain,M.H['1226'].country);
for(const h of ['1227','1234','1233','1232']){u.hex=h;const M2=SUP.build(DF,g,{});console.log('from',h,M2.trace(u),SUP.last.p&&SUP.last.p.join('>'));}
