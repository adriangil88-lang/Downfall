// Sonda p2p (7.1.2): un movimiento puerto a puerto admite como máximo 6 pasos en total (7.1.2). Con 7 pasos no debe haber destinos; con ≤6 se cuenta cuántas veces hay destinos (control positivo).
const {loadDF,mkrng}=require('./lib');const DF=loadDF();const {CL,En,PM}=DF;const rng=mkrng(62950);const fs=require('fs');
const snaps=fs.readdirSync('out/snaps').filter(f=>/^[chos]\d+\.json$/.test(f)).flatMap(f=>JSON.parse(fs.readFileSync('out/snaps/'+f)));const map=En.getMap();
let n7=0,bad7=0,pos6=0,n6=0;
for(let t=0;t<300;t++){const g=CL.deserialize(rng.pick(snaps).ser);
  const ports=Object.values(g.units).filter(u=>u.hex&&map.hexes[u.hex].port);if(!ports.length)continue;const u=rng.pick(ports);
  const F=u.faction;g.perf={op:'x',F,mp:3,naval:true,p2p:0,active:['INF','ARM'],fleetMoved:new Set(),p2pStarted:false};
  for(const total of [6,7,8]){const saved=u.steps;u.steps=Math.min(4,total);const ids=[u.id];
    let extra=null;if(total>4){extra=Object.values(g.units).find(x=>x.hex===u.hex&&x.id!==u.id&&x.faction===F);if(!extra)continue;extra.steps=total-4;ids.push(extra.id);}
    let d;try{d=PM.p2pDestinations(g,map,ids);}catch(e){d=['ERR'];}
    if(total>=7){n7++;if(d.length)bad7++;}else{n6++;if(d.length)pos6++;}
    u.steps=saved;}}
console.log(JSON.stringify({sum7or8:{n:n7,withDestinations:bad7},sum6:{n:n6,withDestinations:pos6}}));
