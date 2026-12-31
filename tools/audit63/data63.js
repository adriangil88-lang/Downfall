// audit63 — datos verificados contra imagen (marcadores de orden, costes, pasos de Recruit/Mechanize, áreas de mar y restricciones): huella dorada de v069 tras la verificación visual.
const {loadDF}=require('./lib');const crypto=require('crypto');const fs=require('fs');const DF=loadDF();
const h=o=>crypto.createHash('md5').update(JSON.stringify(o)).digest('hex');
const cur={orders:h(DF.geo.orders),sea:h(DF.geo.sea),fleetDefs:h(DF.geo.fleetDefs)};
const gf='out/golden.json';if(!fs.existsSync(gf))fs.writeFileSync(gf,JSON.stringify(cur));
const gold=JSON.parse(fs.readFileSync(gf));let bad=0;for(const k in cur)if(cur[k]!==gold[k]){bad++;console.log('DIF',k);}
const m=DF.geo.orders.general.mechSteps;const ok=m.OKW===1&&m.OKH===2&&m.SOV===2&&m.WEST===2&&DF.geo.orders.general.recruitSteps===4;if(!ok){bad++;console.log('DIF mech/recruit');}
console.log('datos: fallos '+bad);
