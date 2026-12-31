// audit64 — avance Eje vs cabeza de playa/Mulberry (A06): estados forzados sobre capturas de declaración de ataque del Eje.
const {loadDF}=require('./lib');const fs=require('fs');const F=require('../audit63/forced');const {makePlayer}=require('./players61');const {runCase}=require('./advlib');
const DF=loadDF();const {CL}=DF;const PL=makePlayer(DF,{seed:9,mode:'normal'});
const pre=[];for(const f of process.argv.slice(2))try{pre.push(...JSON.parse(fs.readFileSync(f)));}catch(e){}
const ax=pre.filter(sn=>{const g=CL.deserialize(sn.ser);const u=g.units[sn.a.d.primary];return u&&(u.faction==='OKH'||u.faction==='OKW');}).slice(0,+process.env.NS||6);
const stat={cases:0,adv:0,dec:0};const diffs=[];const g0=DF.createGame('Campaign',1);const H=DF.En.getMap(g0).hexes;
const bhs=Object.keys(H).filter(k=>H[k].beachDir);
for(const sn of ax){
  for(const bh of bhs){
    for(const mul of [false,true]){
      const g=CL.deserialize(sn.ser);const prim=g.units[sn.a.d.primary];
      for(const u of Object.values(g.units))if(u.id!==prim.id&&u.hex){u.hex=null;u.box='Unused';}
      for(const p of Object.values(g.partisans||{})){p.hex=null;}
      const t=String(H[bh].beachDir.target);const mk=g.beach.markers[0];mk.status='map';mk.hex=bh;mk.mulberry=mul;
      prim.hex=t;prim.box=null;prim.steps=Math.min(prim.steps,2);if(prim.faction==='OKH'){prim.faction='OKW';g.perf.F='OKW';g.active='OKW';}
      // defensor occidental 1 paso
      let d;try{d=F.place(DF,g,bh,{faction:'WEST',nation:'UK',type:'leg',steps:1});}catch(e){continue;}F.finish(g);
      for(const vr of [[6,6],[5,6]])runCase(DF,CL.deserialize(CL.serialize(g)),{t:'decide',d:{kind:'declare',target:bh,primary:prim.id,flankers:[]}},vr,PL,diffs,stat);
    }
  }
}
console.log('BEACHADV',JSON.stringify(stat),'DIFFS',diffs.length);const by={};for(const d of diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(JSON.stringify(by));console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));
