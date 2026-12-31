// audit63 — sondas dirigidas de Recruit/Mechanize: menores del Eje, YU, NZ en Oriente Medio, topes de apilamiento y suministro al aplicar.
const {loadDF}=require('./lib');const {syncBeach}=require('./supcmp');const SUP=require('./sup63');const fs=require('fs');const DF=loadDF();const defs=DF.geo.unitDefs;
let n=0,bad=0;const chk=(k,a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b)){bad++;console.log('DIF',k,JSON.stringify(a),JSON.stringify(b));}};
const thr=(f)=>{try{f();return 'ok';}catch(e){return 'throw';}};
const ld=(sc,i)=>DF.CL.deserialize(JSON.parse(fs.readFileSync('out/corpus_'+sc+'.json'))[i]);
// 1) menores del Eje (rb 2.1.2): toda nación OKH/OKW distinta de Alemania
{const g=ld('Campaign',3);for(const u of Object.values(g.units)){if(u.faction!=='OKH'&&u.faction!=='OKW')continue;chk('minor '+u.name+' '+defs[u.gpid].nation,!!DF.R.isMinor(u),defs[u.gpid].nation!=='GE');}}
// 2) YU nunca recibe pasos ni entra
{const g=ld('Campaign',4);g.cityControl['1234']='WEST';const map=syncBeach(DF,g);const M=SUP.build(DF,g,{beach:false});
 const yu=Object.values(g.units).filter(u=>defs[u.gpid].nation==='YU');
 const sov=Object.values(g.units).find(u=>u.faction==='SOV'&&u.hex&&!u.removed&&M.trace(u)&&u.steps<defs[u.gpid].maxSteps);
 for(const y of yu){y.hex=sov.hex;y.box=null;y.steps=1;y.removed=false;}
 const map2=syncBeach(DF,g);chk('YU en addCandidates',DF.R.addCandidates(g,map2,'SOV','inf').some(id=>defs[g.units[id].gpid].nation==='YU'),false);
 const y0=yu[0];y0.hex=null;y0.box='Soviet Force Pool';chk('YU entryHexes',DF.R.entryHexes(g,map2,y0),[]);}
// 3) NZ: entrada en 1234 (hex) y no duplicada como área; UK: áreas UK y Colonias
{const g=ld('Husky',3);g.cityControl['1234']='WEST';const nz=Object.values(g.units).find(u=>defs[u.gpid].nation==='NZ');nz.hex=null;nz.box='Western & OKH Force Pool';nz.removed=false;nz.steps=1;
 const map=syncBeach(DF,g);const e=DF.R.entryHexes(g,map,nz).map(String);chk('NZ entrada 1234',e.includes('1234'),true);chk('NZ sin area:Middle East',e.includes('area:Middle East'),false);
 const uk=Object.values(g.units).find(u=>defs[u.gpid].nation==='UK');uk.hex=null;uk.box='Western & OKH Force Pool';uk.removed=false;uk.steps=1;const e2=DF.R.entryHexes(g,map,uk).map(String);
 chk('UK areas',[e2.includes('area:United Kingdom'),e2.includes('area:African Colonies'),e2.includes('area:United States')],[true,true,false]);}
const done={};
// 4) apply: suministro, pila 6, entrada >maxSteps, entrada con pila de 6 pips
for(const IDX of [2,3,4,5,6,7,8,9,10,11]){const g=ld('Campaign',IDX);g.cityControl['1234']='WEST';const map=syncBeach(DF,g);const M=SUP.build(DF,g,{beach:false});
 const att=(gg,fac,id)=>thr(()=>DF.R.apply(gg,DF.En.getMap(gg),{faction:fac,kind:'inf',left:4},[{id,kind:'add'}]));
 const cp=()=>DF.CL.deserialize(DF.CL.serialize(g));
 // 4a sin suministro
 const nos=Object.values(g.units).find(u=>u.faction==='SOV'&&u.hex&&!u.removed&&!M.badge(u)&&!M.trace(u)&&u.steps<defs[u.gpid].maxSteps&&/^(leg|motorized|shock|garrison|fort_troops|airborne)$/.test(u.back&&defs[u.gpid].typeBack?defs[u.gpid].typeBack:defs[u.gpid].typeFront));
 if(nos&&!done.a){done.a=1;chk('add sin suministro',att(cp(),'SOV',nos.id),'throw');}
 // 4b pila de 6 pasos: dos unidades amigas con 3+3 en hex suministrado
 const FB=['OKH','OKW','WEST','SOV'].find(f=>Object.values(g.units).filter(u=>u.faction===f&&u.hex&&!u.removed&&(M.badge(u)||M.trace(u))&&defs[u.gpid].maxSteps>=4&&/^(leg|motorized|shock|garrison|fort_troops|airborne)$/.test(u.back&&defs[u.gpid].typeBack?defs[u.gpid].typeBack:defs[u.gpid].typeFront)).length>=2)||'SOV';
 const sup=Object.values(g.units).filter(u=>u.faction===FB&&u.hex&&!u.removed&&(M.badge(u)||M.trace(u))&&defs[u.gpid].maxSteps>=4&&/^(leg|motorized|shock|garrison|fort_troops|airborne)$/.test(u.back&&defs[u.gpid].typeBack?defs[u.gpid].typeBack:defs[u.gpid].typeFront));
 if(sup.length>=2&&!done.b){done.b=1;const g2=cp();const a=g2.units[sup[0].id],b=g2.units[sup[1].id];b.hex=a.hex;a.steps=3;b.steps=3;
  for(const o of Object.values(g2.units))if(o.id!==a.id&&o.id!==b.id&&o.hex===a.hex&&!o.removed)o.hex=null;
  chk('add con pila de 6',thr(()=>DF.R.apply(g2,DF.En.getMap(g2),{faction:FB,kind:'inf',left:4},[{id:a.id,kind:'add'}])),'throw');}
 // 4c entrada con más pasos que maxSteps / en hex con 6 pips
 const pool=Object.values(g.units).find(u=>u.faction==='SOV'&&!u.hex&&!u.removed&&/Force Pool/i.test(u.box||'')&&defs[u.gpid].nation==='SU'&&/^(leg|motorized|shock|garrison|fort_troops|airborne)$/.test(defs[u.gpid].typeFront));
 if(pool){const eh=DF.R.entryHexes(g,map,pool).filter(h=>!String(h).startsWith('area:'));
  if(eh.length&&!done.d){done.d=1;const g3=cp();const p3=g3.units[pool.id];chk('entrada > maxSteps',thr(()=>DF.R.apply(g3,DF.En.getMap(g3),{faction:'SOV',kind:'inf',left:9},[{id:p3.id,kind:'enter',hex:eh[0],steps:defs[p3.gpid].maxSteps+1}])),'throw');
   const g4=cp();const p4=g4.units[pool.id];const here=Object.values(g4.units).filter(o=>o.hex===eh[0]&&!o.removed&&o.faction==='SOV');for(const o of here)o.hex=null;
   const fr=Object.values(g4.units).filter(o=>o.faction==='SOV'&&!o.hex&&!o.removed&&o.id!==p4.id&&defs[o.gpid].maxSteps>=3).slice(0,2);if(fr.length===2&&!done.c){done.c=1;fr[0].hex=eh[0];fr[0].box=null;fr[0].steps=3;fr[1].hex=eh[0];fr[1].box=null;fr[1].steps=3;
    chk('entrada en hex con 6 pips',thr(()=>DF.R.apply(g4,DF.En.getMap(g4),{faction:'SOV',kind:'inf',left:9},[{id:p4.id,kind:'enter',hex:eh[0],steps:1}])),'throw');}}}
}
console.log('cobertura 4:',JSON.stringify(done));
// 5) interceptación: flotas no listas del Eje no cuentan (9.1) y modificadores de SW sólo en sus mares (7.9.3)
{const NAV=DF.__NAV;const f=(faction,strength,ready=true)=>({faction,strength,ready});
 const r=NAV.interception({mover:'WEST',fleets:[f('OKW',3),f('OKW',5,false),f('WEST',2)],area:'North Sea',weather:'mud',sw:{malta:{box:0},atlantic:{box:0}}});
 chk('interceptor ignora flota no lista',[r.interceptorStr,r.pays],[3,Math.max(0,3-r.defenderStr)]);
 const sw=DF.geo.sw;
 for(const box of [0,3,5,7]){
  const base=NAV.interception({mover:'OKW',fleets:[f('WEST',4)],area:'North Sea',weather:'mud',sw:{malta:{box},atlantic:{box:3}}});
  chk('Malta no afecta North Sea box'+box,base.interceptorStr,4+sw.atlantic.mods[3]);
  const cm=NAV.interception({mover:'OKW',fleets:[f('WEST',4)],area:'Central Mediterranean Sea',weather:'mud',sw:{malta:{box},atlantic:{box:99}}});
  chk('Malta en Central Med box'+box,cm.interceptorStr,4+sw.malta.mods[box]);
  const at=NAV.interception({mover:'OKW',fleets:[f('WEST',4)],area:'North Atlantic Ocean',weather:'mud',sw:{malta:{box:99},atlantic:{box}}});
  chk('Atlantico en N.Atlantic box'+box,at.interceptorStr,4+sw.atlantic.mods[box]);
  const bl=NAV.interception({mover:'OKW',fleets:[f('WEST',4)],area:'Baltic Sea',weather:'mud',sw:{malta:{box},atlantic:{box}}});chk('Baltico sin mod',bl.interceptorStr,4);}
}
console.log('extra2: comprobaciones '+n+' fallos '+bad);
