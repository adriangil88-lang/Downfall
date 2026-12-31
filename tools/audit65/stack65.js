// audit65 — apilamiento A.1 (≤2 combatientes de la misma ideología, ≤6 pips; playa sin Mulberry ≤4 pasos (2.4); Oriente Medio sin límite sólo Oeste) contra PM.stackOk. Modelo propio.
const {loadDF}=require('./lib');const {randomState}=require('./cmp_reach');const {syncBeach}=require('../audit63/supcmp');
const DF=loadDF();const NS=+process.argv[2]||40,S0=+process.argv[3]||65900;const IDEO=f=>f==='OKH'||f==='OKW'?'AXIS':f;
let n=0,bad=[];
for(let k=0;k<NS;k++){
  const {g,rng,near}=randomState(DF,S0+k);const m=syncBeach(DF,g);
  const units=Object.values(g.units).filter(u=>u.hex&&!u.removed);if(!units.length)continue;
  const beach=new Map(g.beach.markers.filter(x=>x.status==='map'&&x.hex).map(x=>[String(x.hex),x]));
  for(let t=0;t<60;t++){
    const u0=rng.pick(units);const grp=[u0.id];const o=units.find(u=>u.id!==u0.id&&u.hex===u0.hex&&IDEO(u.faction)===IDEO(u0.faction));if(o&&rng()<0.5)grp.push(o.id);
    const cand=[...near,...beach.keys(),'1234'];const to=rng.pick(cand);
    const e=DF.PM.stackOk(g,grp,to,u0.faction);
    const s=IDEO(u0.faction);const there=units.filter(u=>u.hex===to&&!grp.includes(u.id));
    let w;if(to==='1234')w=s==='WEST'&&!there.some(u=>IDEO(u.faction)!=='WEST');
    else{const all=[...there,...grp.map(i=>g.units[i])];const lim=(beach.has(to)&&!beach.get(to).mulberry)?4:6;w=!there.some(u=>IDEO(u.faction)!==s)&&all.length<=2&&all.reduce((a,u)=>a+u.steps,0)<=lim;}
    n++;if(!!e!==!!w)bad.push({k,grp,to,eng:e,mine:w});
  }}
// casos dirigidos de pips: pares de la misma facción con pasos 1..4+1..4 en un hex vacío (límite 6 pips, 2.3 A.1)
{const {randomState:RS}=require('./cmp_reach');const {g,near}=RS(DF,65990);const m2=syncBeach(DF,g);
 for(const F of ['SOV','WEST','OKH']){const us=Object.values(g.units).filter(u=>u.faction===F&&!u.removed);
  for(const st of [[1,1],[2,3],[3,3],[3,4],[4,4],[2,4],[4,2],[1,4]]){
   const A=us.find(u=>u.steps>=1),X=us.filter(u=>DF.geo.unitDefs[u.gpid].maxSteps>=Math.max(...st));if(X.length<2)continue;
   for(const hx of near){if(Object.values(g.units).some(u=>u.hex===hx&&!u.removed))continue;if(g.beach.markers.some(b=>b.status==='map'&&String(b.hex)===hx))continue;
    const a=X[0],b=X[1];const sa=a.steps,sb=b.steps;a.steps=st[0];b.steps=st[1];const saveA=[a.hex,a.box],saveB=[b.hex,b.box];
    a.hex=null;b.hex=null;const e=DF.PM.stackOk(g,[a.id,b.id],hx,F);const w=(st[0]+st[1])<=6;n++;if(!!e!==w)bad.push({k:'pips',F,st,hx,eng:e,mine:w});
    a.steps=sa;b.steps=sb;[a.hex,a.box]=saveA;[b.hex,b.box]=saveB;break;}}}}
console.log('STACK65 casos',n,'fallos',bad.length);console.log(bad.slice(0,5).map(x=>JSON.stringify(x)).join('\n'));
