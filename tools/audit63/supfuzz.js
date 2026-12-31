// audit63 — fuzz de suministro: estados de partida + perturbaciones aleatorias; modelo propio vs R.supplied
const {loadDF,mkrng}=require('./lib');const {runGame}=require('./h61');const {compare}=require('./supcmp');
const fs=require('fs');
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
function main(){
  const [,,sc,seed,nsnap,nper,out]=process.argv;const DF=loadDF();const rng=mkrng(+seed);
  let snaps=[];let n=0;
  if(process.env.CORPUS)snaps=require('./states63').snapshots(DF,runGame,sc,+seed,+nsnap,0);else runGame(DF,{scenario:sc,seed:+seed,mode:'normal',maxSteps:+process.env.MAXSTEPS||1500,twin:false,onStep:(g)=>{n++;if(n%Math.max(1,Math.floor(1500/(+nsnap)))===0)snaps.push(DF.CL.deserialize(DF.CL.serialize(g)));}});
  const res={sc,seed,states:0,units:0,diffs:[],byKind:{}};
  for(const s of snaps){for(let i=0;i<+nper;i++){
    const g=i===0?s:perturb(DF,s,rng,0.02+rng()*0.5);
    for(const beach of [false,true]){
      const r=compare(DF,g,{beach});res.states++;res.units+=r.length;res.sup=(res.sup||0)+r.filter(x=>x.eo).length;
      for(const x of r){if(x.eo!==x.mo){const key=beach+':'+x.u.faction+':'+x.u.nation+':'+x.eo+'>'+x.mo;res.byKind[key]=(res.byKind[key]||0)+1;
        if(res.diffs.length<60){res.diffs.push({beach,u:x.u.name,hex:x.u.hex||x.u.box,faction:x.u.faction,nation:x.u.nation,eng:x.eo,mod:x.mo,scenario:g.scenario,weather:g.weather,state:DF.CL.serialize(g)});}}}}}}
  fs.writeFileSync(out,JSON.stringify(res));
  console.log(sc,seed,'states',res.states,'unit-checks',res.units,'engSupplied',res.sup,'diffs',Object.values(res.byKind).reduce((a,b)=>a+b,0),JSON.stringify(res.byKind));
}
main();
