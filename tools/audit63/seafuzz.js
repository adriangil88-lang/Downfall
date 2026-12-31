// audit63 — fuzz marítimo dirigido: flotas en cualquier mar, control de Kiel/Aalborg/Copenhague/Suez/Port Said/Gibraltar aleatorio, unidades en puertos.
const {loadDF,mkrng}=require('./lib');const {compare}=require('./supcmp');const fs=require('fs');const DF=loadDF();const rng=mkrng(+process.argv[2]||77);
const NS=+process.argv[3]||6,NP=+process.argv[4]||6;let units=0,states=0,diffs=[];
const IDEO=f=>(f==='OKH'||f==='OKW')?'AXIS':f;
for(const sc of ['Campaign','Husky']){const arr=JSON.parse(fs.readFileSync('out/corpus_'+sc+'.json'));
 for(let k=0;k<NS;k++)for(let i=0;i<NP;i++){
  const g=DF.CL.deserialize(arr[(k*2+1)%arr.length]);const map=DF.En.getMap(g);
  const seas=Object.keys(DF.geo.sea);const ports=Object.keys(map.hexes).filter(h=>map.hexes[h].kind==='land'&&!map.hexes[h].beachDir&&map.hexes[h].port&&h!=='1234');
  for(const f of Object.values(g.fleets)){if(!f.area||/Force|Box|Battle|Siege|Turn|Pool/.test(f.area))continue;if(rng()<0.8)f.area=rng.pick(['Baltic Sea','North Sea','Eastern Mediterranean Sea','Indian Ocean','North Atlantic Ocean','Western Mediterranean Sea','Central Mediterranean Sea','South Atlantic Ocean']);f.ready=rng()<0.75;f.sunk=rng()<0.05;}
  for(const h of ['3618','3719','3918','1133','1233','3010','2433']){if(g.cityControl[h]!==undefined&&map.hexes[h]&&map.hexes[h].kind==='land'&&rng()<0.9)g.cityControl[h]=rng.pick(['AXIS','WEST','SOV']);}
  if(rng()<0.6){for(const c of Object.keys(g.cityControl))if(c!=='1234'&&map.hexes[c]&&map.hexes[c].kind==='land'&&rng()<0.7)g.cityControl[c]=rng.pick(['AXIS','WEST','SOV']);}
  const us=Object.values(g.units).filter(u=>u.hex&&!u.removed);
  const kk=Math.floor(us.length*(0.1+rng()*0.4));
  for(let j=0;j<kk;j++){const u=rng.pick(us);const h=rng()<0.7?rng.pick(ports):rng.pick(Object.keys(map.hexes).filter(x=>map.hexes[x].kind==='land'&&!map.hexes[x].beachDir&&x!=='1234'));
    if(Object.values(g.units).some(o=>o.hex===h&&!o.removed&&IDEO(o.faction)!==IDEO(u.faction)))continue;u.hex=h;}
  for(const beach of [false,true]){const r=compare(DF,g,{beach});states++;units+=r.length;
   for(const x of r)if(x.eo!==x.mo&&diffs.length<30)diffs.push({st:diffs.length<1&&!fs.existsSync('out/sea_diff.json')?(fs.writeFileSync('out/sea_diff.json',DF.CL.serialize(g)),'saved'):undefined,beach,u:x.u.name,f:x.u.faction,n:x.u.nation,hex:x.u.hex||x.u.box,eng:x.eo,mod:x.mo,sc});}}}
console.log(JSON.stringify(diffs.slice(0,8)));console.log('seafuzz: estados',states,'unidades',units,'diffs',diffs.length);
