const {loadDF}=require('./lib');const fs=require('fs');const F=require('../audit63/forced');const DF=loadDF();const {CL,En}=DF;
const pre=JSON.parse(fs.readFileSync('/home/claude/work/audit63/out/pre63.json'));
const sn=pre.find(sn=>{const g=CL.deserialize(sn.ser);const u=g.units[sn.a.d.primary];return u&&(u.faction==='OKH'||u.faction==='OKW')});
const g=CL.deserialize(sn.ser);const prim=g.units[sn.a.d.primary];console.log(prim.faction,prim.hex,JSON.stringify(sn.a),g.pending&&g.pending.type,JSON.stringify(g.perf&&{F:g.perf.F}));
const g0=DF.createGame('Campaign',1);const H=DF.En.getMap(g0).hexes;const bh=Object.keys(H).find(k=>H[k].beachDir);const t=String(H[bh].beachDir.target);console.log(bh,t);
for(const u of Object.values(g.units))if(u.id!==prim.id&&u.hex){u.hex=null;u.box='Unused';}
const mk=g.beach.markers[0];mk.status='map';mk.hex=bh;prim.hex=t;prim.box=null;F.place(DF,g,bh,{faction:'WEST',nation:'UK',type:'leg',steps:1});F.finish(g);
try{En.step(g,{t:'decide',d:{kind:'declare',target:bh,primary:prim.id,flankers:[]}});console.log(g.pending&&g.pending.type)}catch(e){console.log('ERR',e.message)}
const {syncBeach}=require('../audit63/supcmp');const map=syncBeach(DF,g);
console.log('attackOk',DF.AT.attackOk(g,map,prim,t,bh),'walk',map.walk(t).join(),map.hexes[bh].kind, JSON.stringify(g.units[prim.id]).slice(0,200), JSON.stringify(map.side(t,bh)));
console.log(DF.AT.attackOk.toString().slice(0,900));
