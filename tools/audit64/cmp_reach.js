// compara PM.reach / PM.destinations / PM.stackOk del motor con el modelo propio en estados forzados aleatorios
const {loadDF,mkrng}=require('./lib');const MOV=require('./mov64');const F=require('../audit63/forced');
const {syncBeach}=require('../audit63/supcmp');
function randomState(DF,seed,opt={}){
  const rng=mkrng(seed);const g=DF.createGame(rng.pick(['Campaign','Husky','Overlord']),seed);F.clearBoard(DF,g);
  const m=DF.En.getMap(g);const H=m.hexes;
  g.weather=rng.pick(['fair','snow','mud','fair']);
  // playas
  const bh=Object.keys(H).filter(k=>H[k].beachDir);const marks=g.beach.markers;
  for(const mk of marks){if(rng()<0.5){mk.status='map';mk.hex=rng.pick(bh);mk.mulberry=rng()<0.3;}}
  if(marks[0].hex&&marks[0].hex===marks[1].hex)marks[1].status='pending',marks[1].hex=null;
  const land=Object.keys(H).filter(k=>H[k].kind==='land');
  // zona de interés: elegir centro y colocar unidades cerca
  const center=rng.pick(land);const near=land.filter(k=>Math.hypot(H[k].x-H[center].x,H[k].y-H[center].y)<700);
  const facs=['SOV','WEST','OKH','OKW'];
  const nU=2+rng.int(14);
  for(let i=0;i<nU;i++){const f=rng.pick(facs);const hx=rng.pick(near.concat([...marks.filter(x=>x.status==='map').map(x=>String(x.hex))]));
    try{const u=F.place(DF,g,hx,{faction:f,nation:null,type:null,steps:1+rng.int(3)});if(rng()<0.1&&DF.geo.unitDefs[u.gpid].typeBack==='airdrop'){}}catch(e){}}
  // partisanos
  for(const p of Object.values(g.partisans)){if(rng()<0.15){p.hex=rng.pick(near);p.box=null;}}
  F.finish(g);return {g,rng,near,land};
}
function run(DF,N,seed0){
  let comps=0,diffs=[];const stat={reach:0,dest:0,stack:0,diffHex:0,partisan:0};
  for(let k=0;k<N;k++){
    const {g,rng,near}=randomState(DF,seed0+k);const m=syncBeach(DF,g);const M=MOV.build(DF,g);
    const mine=Object.values(g.units).filter(u=>u.hex&&!u.removed);
    for(const u of mine){
      const mp=3+rng.int(3);g.perf={F:u.faction,mp,movable:new Set([u.id]),p2p:0,naval:false};
      let eng;try{eng=DF.PM.reach(g,m,[u.id],mp);}catch(e){diffs.push({k,kind:'exc',u:u.id,msg:e.message});continue;}
      const mo=M.reach(u.faction,u.hex,mp,g.weather);
      comps++;stat.reach++;
      const ek=new Set(eng.keys());
      for(const h of ek){const a=eng.get(h),b=mo.get(h);if(!b){diffs.push({k,seed:seed0+k,kind:'eng-only',u:u.id,from:u.hex,to:h,w:g.weather,mp,F:u.faction});}
        else if(a.pays!==b.pays){diffs.push({k,seed:seed0+k,kind:'pays',u:u.id,from:u.hex,to:h,eng:a.pays,mine:b.pays});}}
      for(const h of mo.keys())if(!ek.has(h))diffs.push({k,seed:seed0+k,kind:'mine-only',u:u.id,from:u.hex,to:h,w:g.weather,mp,F:u.faction});
      // destinos con apilamiento
      const ed=new Set(DF.PM.destinations(g,m,[u.id]));const md=new Set([...mo.keys()].filter(h=>M.stackOk([u.id],h,u.faction)));
      stat.dest++;for(const h of ed)if(!md.has(h))diffs.push({k,seed:seed0+k,kind:'dest-eng-only',u:u.id,to:h});for(const h of md)if(!ed.has(h))diffs.push({k,seed:seed0+k,kind:'dest-mine-only',u:u.id,to:h});
    }
    // stackOk directo con grupos aleatorios
    const land=Object.keys(m.hexes).filter(h=>m.hexes[h].kind==='land');
    for(let t=0;t<30;t++){const grp=[];const cand=mine.filter(x=>x.hex);const u0=rng.pick(cand);if(!u0)break;for(const u of cand)if(u.hex===u0.hex&&grp.length<2&&IDEO(u.faction)===IDEO(u0.faction))grp.push(u.id);
      const to=rng()<0.5?rng.pick(near):rng.pick([...M.beachHexes.keys(),...near]);
      const e=DF.PM.stackOk(g,grp,to,u0.faction),mo=M.stackOk(grp,to,u0.faction);stat.stack++;comps++;
      if(e!==mo)diffs.push({k,seed:seed0+k,kind:'stack',grp,to,eng:e,mine:mo});}
  }
  return {comps,diffs,stat};
}
const IDEO=MOV.IDEO;
module.exports={randomState,run};
if(require.main===module){
  const DF=loadDF();const N=+process.argv[2]||20,s0=+process.argv[3]||64000;
  const r=run(DF,N,s0);console.log('comps',r.comps,JSON.stringify(r.stat),'diffs',r.diffs.length);
  const by={};for(const d of r.diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(by);console.log(r.diffs.slice(0,12).map(d=>JSON.stringify(d)).join('\n'));
}
