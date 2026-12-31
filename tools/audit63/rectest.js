// audit63 — compara el modelo de Recruit/Mechanize con el motor sobre estados de partida + perturbados.
// uso: node rectest.js scen seed nsnap nper out
const {loadDF,mkrng}=require('./lib');const {runGame}=require('./h61');const ST=require('./states63');const RM=require('./rec63');const {syncBeach}=require('./supcmp');const fs=require('fs');
const [,,sc,seed,nsnap,nper,out]=process.argv;const DF=loadDF();const rng=mkrng(+seed);
const snaps=ST.snapshots(DF,runGame,sc,+seed,+nsnap,+process.env.MAXSTEPS||1800);
const res={sc,seed,states:0,checks:{add:0,flip:0,pool:0,entry:0,apply:0,rules:0},diffs:[]};
const FAC=['SOV','WEST','OKH','OKW'];
function addDiff(k,info){if(res.diffs.length<80)res.diffs.push({k,...info});res[k]=(res[k]||0)+1;}
function tryApply(g,map,opts,asg){const g2=DF.CL.deserialize(DF.CL.serialize(g));g2.cityControl['1234']=g2.cityControl['1234']||'WEST';try{DF.R.apply(g2,DF.En.getMap(g2),opts,asg);return true;}catch(e){return e.message;}}
for(const s0 of snaps)for(let i=0;i<+nper;i++){
  const g=i===0?s0:ST.perturb(DF,s0,rng,0.02+rng()*0.4);const map=syncBeach(DF,g);const m=RM.model(DF,g,map);res.states++;
  for(const fac of FAC){
    // --- add step (inf, arm)
    for(const kind of ['inf','arm']){const eng=DF.R.addCandidates(g,map,fac,kind).slice().sort();const mod=m.addCand(fac,kind);res.checks.add++;res.cov=res.cov||{};res.cov['cand'+kind]=(res.cov['cand'+kind]||0)+mod.length;
      if(JSON.stringify(eng)!==JSON.stringify(mod)){const ex=eng.filter(x=>!mod.includes(x)),mo=mod.filter(x=>!eng.includes(x));addDiff('ADD-CAND',{fac,kind,engOnly:ex.slice(0,3).map(id=>g.units[id].name+'@'+(g.units[id].hex||g.units[id].box)),modOnly:mo.slice(0,3).map(id=>g.units[id].name+'@'+(g.units[id].hex||g.units[id].box)),scenario:g.scenario,weather:g.weather,state:res.diffs.length<8?DF.CL.serialize(g):undefined});}}
    // --- pool inf + entry hexes
    const eng=DF.R.forcePoolInfantry(g,fac).slice().sort();const mod=m.poolInf(fac);res.checks.pool++;
    if(JSON.stringify(eng)!==JSON.stringify(mod))addDiff('POOL-SET',{fac,eng:eng.length,mod:mod.length});
    for(const id of mod.slice(0,8)){const u=g.units[id];const e=DF.R.entryHexes(g,map,u).map(String).sort();const mm=m.entry(u);res.checks.entry++;res.cov=res.cov||{};res.cov.entryHexes=(res.cov.entryHexes||0)+mm.length;res.cov.entryUnits=(res.cov.entryUnits||0)+1;if(mm.length===0)res.cov.entryEmpty=(res.cov.entryEmpty||0)+1;
      if(JSON.stringify(e)!==JSON.stringify(mm))addDiff('ENTRY',{fac,unit:u.name,nation:u.nation,eng:e.slice(0,8),mod:mm.slice(0,8),scenario:g.scenario,state:res.diffs.length<8?DF.CL.serialize(g):undefined});}
    // --- flip legality: cada unidad candidata o no (aplicar sobre copia)
    const flipOK=new Set(m.flipCand(fac));
    for(const u of Object.values(g.units).filter(u=>u.faction===fac&&(u.hex||AREA(u))&&!u.removed).slice(0,40)){
      const r=tryApply(g,map,{faction:fac,kind:'arm',left:2},[{id:u.id,kind:'flip'}]);const eng=r===true;res.checks.flip++;res.cov=res.cov||{};if(flipOK.has(u.id))res.cov.flipOK=(res.cov.flipOK||0)+1;
      const mo=flipOK.has(u.id);
      if(eng!==mo)addDiff('FLIP',{fac,unit:u.name,hex:u.hex||u.box,eng,mod:mo,msg:r===true?'':r,scenario:g.scenario});}
    // --- reglas del orden: Soviético máx. 1 paso a choque; Axis 1 paso a menor si es posible
    if(fac==='SOV'){const cs=m.addCand('SOV','inf').filter(id=>m.M&&m.cur(g.units[id])==='shock');
      if(cs.length>=2){const r2=tryApply(g,map,{faction:'SOV',kind:'inf',left:4,maxShock:1},[{id:cs[0],kind:'add'},{id:cs[1],kind:'add'}]);res.checks.rules++;
        if(r2===true&&g.units[cs[0]].hex!==g.units[cs[1]].hex)addDiff('SHOCK-MAX',{fac,msg:'acepta 2 pasos a choque (maxShock=1)'});}}
    if(fac==='OKH'||fac==='OKW'){const cands=m.addCand(fac,'inf');const minors=cands.filter(id=>m.minor(g.units[id]));const majors=cands.filter(id=>!m.minor(g.units[id]));
      if(majors.length&&minors.length){const r3=tryApply(g,map,{faction:fac,kind:'inf',left:1,mustMinor:true},[{id:majors[0],kind:'add'}]);res.checks.rules++;
        if(r3===true)addDiff('MINOR-REQ',{fac,msg:'acepta todo el paso a no menor habiendo un menor elegible'});}
      if(minors.length){const r4=tryApply(g,map,{faction:fac,kind:'inf',left:1,mustMinor:true},[{id:minors[0],kind:'add'}]);res.checks.rules++;
        if(r4!==true&&!/apilam|sin pasos/.test(String(r4)))addDiff('MINOR-OK',{fac,msg:String(r4)});}}
  }
}
function AREA(u){return !u.hex&&['United Kingdom','United States','African Colonies'].includes(u.box);}
fs.writeFileSync(out,JSON.stringify(res));
const kinds={};for(const d of res.diffs)kinds[d.k]=(kinds[d.k]||0)+1;
console.log(sc,seed,'cov',JSON.stringify(res.cov),'estados',res.states,'comprobaciones',JSON.stringify(res.checks),'diffs',JSON.stringify(kinds));
