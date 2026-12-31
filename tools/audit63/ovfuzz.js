const {loadDF,mkrng}=require('./lib');const {runGame}=require('./h61');const {compare}=require('./supcmp');
const DF=loadDF();const rng=mkrng(+process.argv[2]||18301);let n=0;const snaps=[];
runGame(DF,{scenario:'Overlord',seed:+process.argv[2]||18301,mode:'normal',maxSteps:900,twin:false,onStep:(g)=>{n++;if(n%30===0)snaps.push(DF.CL.deserialize(DF.CL.serialize(g)));}});
let units=0,diffs=[],states=0;
const IDEO=f=>(f==='OKH'||f==='OKW')?'AXIS':f;
for(const s of snaps)for(let i=0;i<12;i++){
  const g=DF.CL.deserialize(DF.CL.serialize(s));const map=DF.En.getMap(g);
  const land=Object.keys(map.hexes).filter(h=>map.hexes[h].kind==='land'&&h!=='1234');
  const fl=Object.values(g.fleets).filter(f=>['Baltic Sea','Black Sea'].includes(f.area)&&f.faction==='OKH');
  for(const f of fl)if(rng()<0.5){f.removed=true;if(f.faction==="OKH"){f.area=null;f.ready=false;}}
  const us=Object.values(g.units).filter(u=>u.hex&&!u.removed);
  const k=Math.floor(us.length*rng()*0.3);
  for(let j=0;j<k;j++){const u=rng.pick(us);const ports=land.filter(x=>map.hexes[x].port&&!map.hexes[x].beachDir);const h=rng()<0.7?rng.pick(ports):rng.pick(land);if(Object.values(g.units).some(o=>o.hex===h&&!o.removed&&IDEO(o.faction)!==IDEO(u.faction)))continue;u.hex=h;}
  for(const c of Object.keys(g.cityControl))if(c!=='1234'&&rng()<0.2)g.cityControl[c]=rng.pick(['AXIS','WEST','SOV']);
  const r=compare(DF,g,{beach:false});states++;units+=r.length;
  for(const x of r)if(x.eo!==x.mo&&diffs.length<10)diffs.push({u:x.u.name,f:x.u.faction,hex:x.u.hex,eng:x.eo,mod:x.mo,fleets:fl.map(f=>f.area+':'+f.removed)});
}
console.log('ovfuzz: diffs '+diffs.length);console.log(JSON.stringify({snaps:snaps.length,states,units,diffs:diffs.length,ex:diffs.slice(0,6)}));
