// audit63 — Mejoras de Guardias (E8 «Soviet faction upgrades pending Guards units», rb 10.2 + ejemplo p.33) con modelo propio.
// Reglas (texto): «Guards units in the Pending area REPLACE nonguard units on the map. A unit is eligible to be replaced if it has a designation
// that is both unboxed and non-Guard, and is in a hex in supply. Permanently remove the unit and replace it with a pending Guard unit of the same unit type,
// placing it in the same hex, same side face-up and set to the same step level.»
const {loadDF,mkrng}=require('./lib');const {loadDbg}=require('./dbglib');const {runGame}=require('./h61');const ST=require('./states63');const SUP=require('./sup63');const {syncBeach}=require('./supcmp');const fs=require('fs');
const [,,sc,seed,nsnap,nper,out]=process.argv;const DF=loadDbg();const rng=mkrng(+seed);
const defs=DF.geo.unitDefs;
const snaps=ST.snapshots(DF,runGame,sc,+seed,+nsnap,+process.env.MAXSTEPS||1800);
if(!DF.__ctx.__EVOPS)runGame(DF,{scenario:'Campaign',seed:1,maxSteps:400,twin:false});
const EV=()=>DF.__ctx.__EVOPS;
const res={sc,seed,states:0,cases:0,diffs:[],cov:{pend:0,elig:0,maxMatch:0,decOK:0,decRejSub:0,decRejBad:0}};
const D=(k,o)=>{if(res.diffs.length<60)res.diffs.push({k,...o});res[k]=(res[k]||0)+1;};
const typeAt=(u,back)=>{const d=defs[u.gpid];return back&&d.typeBack?d.typeBack:d.typeFront;};
// emparejamiento máximo propio (Kuhn)
function maxMatching(guards,opts){const mt={};let n=0;const tr=(g0,seen)=>{for(const t of opts[g0]||[]){if(seen.has(t))continue;seen.add(t);if(mt[t]===undefined||tr(mt[t],seen)){mt[t]=g0;return true;}}return false;};for(const g0 of guards)if(tr(g0,new Set()))n++;return n;}
for(const s0 of snaps)for(let i=0;i<+nper;i++){
  const g=DF.CL.deserialize(DF.CL.serialize(i===0?s0:ST.perturb(DF,s0,rng,0.02+rng()*0.4)));g.cityControl['1234']='WEST';
  // forzar guardias pendientes: 1-4 unidades Gd soviéticas pasan a Pending Area
  const gds=Object.values(g.units).filter(u=>u.faction==='SOV'&&/Gd/.test(u.name)&&!u.hex);
  const k=1+rng.int(4);for(let j=0;j<k&&j<gds.length;j++){const u=gds[rng.int(gds.length)];u.box='Pending Area';u.hex=null;u.removed=false;}
  const map=syncBeach(DF,g);res.states++;
  const r=EV().soviet_guard_upgrade_pending(g,map);const pend=Object.values(g.units).filter(u=>u.box==='Pending Area'&&u.faction==='SOV'&&/Gd/.test(u.name));
  if(!pend.length){if(r)D('GD-SPURIOUS',{});continue;}
  res.cov.pend+=pend.length;res.cases++;
  const M=SUP.build(DF,g,{beach:false});
  // modelo propio de elegibles
  const mine={};for(const G of pend){mine[G.id]=Object.values(g.units).filter(t=>t.faction==='SOV'&&t.hex&&!t.removed&&!/Gd/.test(t.name)&&!!defs[t.gpid].typeBack&&typeAt(G,t.back)===typeAt(t,t.back)&&(M.badge(t)?true:M.trace(t))).map(t=>t.id).sort();res.cov.elig+=mine[G.id].length;}
  const eng=r.pending.options;
  for(const G of pend){const e=(eng[G.id]||[]).slice().sort();if(JSON.stringify(e)!==JSON.stringify(mine[G.id]))D('GD-OPTIONS',{guard:G.name,engOnly:e.filter(x=>!mine[G.id].includes(x)).map(x=>g.units[x].name+'@'+g.units[x].hex+(g.units[x].back?'B':'F')),modOnly:mine[G.id].filter(x=>!e.includes(x)).map(x=>g.units[x].name+'@'+g.units[x].hex+(g.units[x].back?'B':'F')),scenario:g.scenario,weather:g.weather,state:res.diffs.length<6?DF.CL.serialize(g):undefined});}
  // decisiones: emparejamiento máximo aceptado; submáximo rechazado; inválido rechazado; estado resultante
  const ids=pend.map(p=>p.id);const want=maxMatching(ids,mine);
  const build=(order,limit)=>{const mt={};const out=[];const tr=(g0,seen)=>{for(const t of mine[g0]||[]){if(seen.has(t))continue;seen.add(t);if(mt[t]===undefined||tr(mt[t],seen)){mt[t]=g0;return true;}}return false;};let n=0;for(const g0 of order){if(n>=limit)break;if(tr(g0,new Set()))n++;}return Object.keys(mt).map(t=>({guard:mt[t],target:t}));};
  const full=build(ids,99);
  const tryDec=(pairs)=>{const g2=DF.CL.deserialize(DF.CL.serialize(g));g2.pending=JSON.parse(JSON.stringify(r.pending));g2.ef={faction:'SOV',queue:[],phase:0};g2.phase='events';try{DF.En.step(g2,{t:'decide',d:{pairs}});return {ok:true,g:g2};}catch(e){return {ok:false,msg:e.message};}};
  if(full.length!==want)D('GD-MODEL',{msg:'emparejamiento propio inconsistente'});
  const a=tryDec(full);res.cov.maxMatch+=full.length;
  if(!a.ok){if(full.length||true)D('GD-REJECT-MAX',{pairs:full.length,msg:a.msg,scenario:g.scenario});}
  else{res.cov.decOK++;for(const p of full){const G=a.g.units[p.guard],T=a.g.units[p.target],T0=g.units[p.target];
      if(!(G.hex===T0.hex&&G.steps===T0.steps&&!!G.back===!!T0.back&&T.removed))D('GD-RESULT',{guard:G.name,target:T0.name,got:[G.hex,G.steps,G.back,T.removed],want:[T0.hex,T0.steps,T0.back,true]});}
    if(a.g.pending&&a.g.pending.type==='guard_upgrade')D('GD-PENDING-STUCK',{});}
  if(full.length>=2){const sub=tryDec(full.slice(0,full.length-1));if(sub.ok)D('GD-ACCEPT-SUBMAX',{pairs:full.length-1,of:full.length});else res.cov.decRejSub++;}
  if(full.length>=1){const bad=pend.length&&Object.values(g.units).find(u=>u.faction==='SOV'&&u.hex&&!/Gd/.test(u.name)&&!mine[full[0].guard].includes(u.id));
    if(bad){const b=tryDec([{guard:full[0].guard,target:bad.id}].concat(full.slice(1).filter(p=>p.target!==bad.id&&p.guard!==full[0].guard)));if(b.ok)D('GD-ACCEPT-BADTARGET',{target:bad.name,hex:bad.hex,back:bad.back,guard:g.units[full[0].guard].name});else res.cov.decRejBad++;}
    if(full.length>=2){const common=Object.keys(mine).filter(x=>x!==full[0].guard&&mine[x].includes(full[0].target))[0];if(common){const dt=tryDec([full[0],{guard:common,target:full[0].target}]);if(dt.ok)D('GD-ACCEPT-DUPTARGET',{});}}
    // la misma guardia dos veces → rechazar
    if(full.length>=1&&(mine[full[0].guard]||[]).length>=2){const t2=mine[full[0].guard].filter(t=>t!==full[0].target)[0];const dup=tryDec([full[0],{guard:full[0].guard,target:t2}]);if(dup.ok)D('GD-ACCEPT-DUPGUARD',{});}}
}
fs.writeFileSync(out,JSON.stringify(res));const kinds={};for(const d of res.diffs)kinds[d.k]=(kinds[d.k]||0)+1;
console.log(sc,seed,'estados',res.states,'casos',res.cases,'cov',JSON.stringify(res.cov),'diffs',JSON.stringify(kinds));
