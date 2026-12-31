const {mkrng}=require('./lib');
function perturb(DF,g0,rng,level){
  const g=DF.CL.clone?DF.CL.clone(g0):DF.CL.deserialize(DF.CL.serialize(g0));
  const map=DF.En.getMap(g);const land=Object.keys(map.hexes).filter(h=>map.hexes[h].kind==='land'&&h!=='1234');
  const units=Object.values(g.units).filter(u=>u.hex&&!u.removed);
  const IDEO=f=>(f==='OKH'||f==='OKW')?'AXIS':f;
  const k=Math.floor(units.length*level*rng());
  for(let i=0;i<k;i++){const u=rng.pick(units);const h=rng.pick(land);
    const others=Object.values(g.units).filter(o=>o.hex===h&&!o.removed&&IDEO(o.faction)!==IDEO(u.faction));if(others.length)continue;u.hex=h;}
  const cities=Object.keys(g.cityControl);const kc=Math.floor(cities.length*level*rng()*0.5);
  for(let i=0;i<kc;i++){const cc=rng.pick(cities);if(cc==='1234')continue;g.cityControl[cc]=rng.pick(['AXIS','WEST','SOV']);}
  if(rng()<0.5)g.weather=rng.pick(['fair','snow','mud']);
  for(const f of (g.scenario==='Overlord'?[]:Object.values(g.fleets))){if(rng()<0.15*level)f.ready=!f.ready;if(rng()<0.05*level)f.sunk=!f.sunk;
    if(rng()<0.1*level&&f.area&&!/Force|Atlantic Box|Battle|Siege|Turn|Pool/.test(f.area)&&DF.geo.sea[f.area]){const a=DF.geo.sea[f.area].adjacent;if(a.length)f.area=rng.pick(a).area;}}
  if(rng()<0.5){const bh=Object.keys(map.hexes).filter(h=>map.hexes[h].beachDir&&map.hexes[h].kind!=='land');
    const mk=g.beach.markers;for(const m of mk){if(rng()<0.6){m.status='map';m.hex=rng.pick(bh);m.mulberry=rng()<0.4;}else{m.status='pool';m.hex=null;m.mulberry=false;}}}
  if(rng()<0.5){for(const p of Object.values(g.partisans)){if(rng()<0.3){p.hex=rng.pick(land);p.box=null;}}}
  return g;}

function snapshots(DF,runGame,sc,seed,n,maxSteps){if(process.env.CORPUS){const a=JSON.parse(require('fs').readFileSync(process.env.CORPUS+'_'+sc+'.json'));return a.slice(0,n).map(x=>DF.CL.deserialize(x));}const snaps=[];let k=0;runGame(DF,{scenario:sc,seed,mode:'normal',maxSteps,twin:false,onStep:(g)=>{k++;if(k%Math.max(1,Math.floor(maxSteps/n))===0)snaps.push(DF.CL.deserialize(DF.CL.serialize(g)));}});return snaps;}
module.exports={perturb,snapshots};
