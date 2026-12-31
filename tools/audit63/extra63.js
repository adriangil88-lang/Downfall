// audit63 — sondas dirigidas: Mulberry como fuente (US/CA/UK sí; resto no) y cabeza de playa simple (no sirve para suministro de refuerzo, sí con beach:true).
const {loadDF}=require('./lib');const {syncBeach}=require('./supcmp');const F=require('./forced');const fs=require('fs');const DF=loadDF();
const RES={};let bad=0,n=0;const chk=(k,a,b)=>{n++;if(a!==b){bad++;console.log('DIF',k,a,b);}};
const g0=DF.CL.deserialize(JSON.parse(fs.readFileSync('out/corpus_Husky.json'))[0]);
for(const nat of ['US','CA','UK','FR','NZ','PL']){for(const mul of [true,false]){
  const g=DF.CL.deserialize(DF.CL.serialize(g0));F.clearBoard(DF,g);for(const f of Object.values(g.fleets))f.ready=false;g.cityControl['1234']='WEST';
  const map0=DF.En.getMap(g);const bh=Object.keys(map0.hexes).filter(h=>map0.hexes[h].beachDir&&map0.hexes[h].kind!=='land'&&map0.hexes[h].beachDir.target&&String(map0.hexes[h].beachDir.target).startsWith('3'));
  if(!bh.length){console.log('sin beachheadPort');process.exit(1);}
  const h=bh[+process.env.BH||0];const mk=g.beach.markers[0];mk.status='map';mk.hex=h;mk.mulberry=mul;for(const o of g.beach.markers.slice(1)){o.status='pool';o.hex=null;o.mulberry=false;}
  let u;try{u=F.place(DF,g,h,{faction:'WEST',nation:nat,notBadge:true});}catch(e){continue;}
  F.finish(g);const map=syncBeach(DF,g);
  RES[nat+'|'+mul]=[!!DF.R.supplied(g,map,u,{}),!!DF.R.supplied(g,map,u,{beach:true})];
}}
for(const nat of ['US','CA','UK','FR','NZ','PL']){if(!RES[nat+'|true'])continue;const a=RES[nat+'|true'],b=RES[nat+'|false'];console.log(nat,JSON.stringify(a),JSON.stringify(b));
  chk('mulberry cambia suministro normal '+nat,a[0]!==b[0],['US','CA','UK'].includes(nat));chk('beach:true no suministra sin flota '+nat,a[1]&&b[1],false);chk('sin mulberry normal no suministra '+nat,b[0],false);}
// variante con flotas listas: motor = modelo propio (puerto de playa simple sólo con beach:true; Mulberry siempre)
{const SUP=require('./sup63');for(const BH of [0,1])for(const nat of ['US','UK','FR']){for(const mul of [true,false]){
  const g=DF.CL.deserialize(DF.CL.serialize(g0));F.clearBoard(DF,g);g.cityControl['1234']='WEST';
  const map0=DF.En.getMap(g);const bh=Object.keys(map0.hexes).filter(h=>map0.hexes[h].beachDir&&map0.hexes[h].kind!=='land'&&map0.hexes[h].beachDir.target&&String(map0.hexes[h].beachDir.target).startsWith('3'));
  const h=bh[BH];const mk=g.beach.markers[0];mk.status='map';mk.hex=h;mk.mulberry=mul;for(const o of g.beach.markers.slice(1)){o.status='pool';o.hex=null;o.mulberry=false;}
  let u;try{u=F.place(DF,g,h,{faction:'WEST',nation:nat,notBadge:true});}catch(e){continue;}F.finish(g);const map=syncBeach(DF,g);
  for(const beach of [false,true]){const e=!!DF.R.supplied(g,map,u,beach?{beach:true}:{});const m=!!SUP.build(DF,g,{beach}).trace(u);chk('playa-flota '+nat+' mul='+mul+' beach='+beach+' bh='+BH,e,m);
   if(!mul&&!beach)chk('playa simple sin beach no es fuente '+nat,e,false);}}}}
console.log('extra: comprobaciones '+n+' fallos '+bad);
