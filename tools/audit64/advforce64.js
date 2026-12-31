// audit64 — avance (rb 8 Step 8, A.1) con estados FORZADOS (sin dados): hex objetivo vacío tras el combate, 1-3 atacantes adyacentes con 1..4 pasos, orden con/sin icono FORT,
// unidades FORT-troops del Eje. Esperado propio: opciones = atacantes adyacentes (el Eje no cruza lado de playa); máx. 2; sin repetidos; apilamiento ≤2 unidades/≤6 pasos (≤4 playa simple);
// voltear a fortaleza en lugar de avanzar sólo con FORT activo, sólo fort-troops y sin avanzar esa unidad (l.1758-1759).
const {loadDF,mkrng}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const MOV=require('./mov64');const DF=loadDF();const {CL}=DF;
const rng=mkrng(64321);let comps=0,diffs=[],stat={adv:0,decOk:0,decRej:0,flip:0};const NC=+process.env.NCASES||120;
const g0=DF.createGame('Campaign',1);const H0=DF.En.getMap(g0).hexes;
const lands=Object.keys(H0).filter(k=>H0[k].kind==='land'&&H0[k].terrain==='clear'&&!H0[k].beachDir);

function build(P){
  const g=DF.createGame('Campaign',100+P.c);F.clearBoard(DF,g);const us=[];
  for(const sp of P.specs){let u=null;if(sp.fort){try{u=F.place(DF,g,sp.hex,{faction:'OKW',nation:'GE',type:'fort_troops',steps:1});}catch(e){u=null;}}
    if(!u)u=F.place(DF,g,sp.hex,{faction:P.fac,nation:null,type:null,steps:1});u.steps=sp.steps;us.push(u);}
  if(P.part){const p=Object.values(g.partisans).find(x=>x.faction===P.part);if(p){p.hex=String(P.T);p.box=null;}}
  F.finish(g);const m=syncBeach(DF,g);
  g.perf={F:P.fac,active:P.fortOn?['FORT','INF','ARM']:['INF','ARM'],usedUnits:new Set(),attackedHexes:new Set(),left:1,free:null,mp:0};
  g.combat={target:P.T,primary:us[0].id,flankers:us.slice(1).map(u=>u.id),defIds:[],F:P.fac,ranged:[],stackedPartisans:[],defPartisans:[],retreat:null};
  g.pending={type:'retreat',options:{}};
  const res=DF.AT.decideRetreat(g,m,{moves:{}});const adv=res&&res.pending&&res.pending.type==='advance'?res.pending:null;
  if(adv)g.pending=adv;return {g,m,us,adv};}
for(let c=0;c<NC;c++){
  const fac=rng.pick(['WEST','SOV','OKW','OKH']);const fortOn=rng()<0.5;
  const g=DF.createGame('Campaign',100+c);F.clearBoard(DF,g);const T=rng.pick(lands);const M0=MOV.build(DF,g);
  const nb=M0.adj(T).filter(h=>M0.isLand(h)&&!M0.isBeach(h)&&!(h===M0.ME));if(nb.length<3)continue;
  const n=1+rng.int(3);const specs=[];for(let i=0;i<n;i++)specs.push({hex:rng.pick(nb),steps:1+rng.int(4),fort:fac.startsWith('OK')&&rng()<0.6});
  const P={c,fac,fortOn,T,specs,part:rng()<0.25?rng.pick(['SOV','WEST']):null};let B;try{B=build(P);}catch(e){continue;}
  const {us,adv}=B;const M=MOV.build(DF,B.g);const I=MOV.IDEO(fac);
  const elig=us.filter(u=>!u.removed&&u.hex&&M.adj(T).includes(u.hex)&&!(I==='AXIS'&&M.side(u.hex,T).beach));
  comps++;
  if(P.part){if(adv)diffs.push({c,kind:'avance-con-partisano'});continue;}
  if(!adv){if(elig.length)diffs.push({c,kind:'sin-aviso',elig:elig.map(u=>u.id)});continue;}
  stat.adv++;
  const opt=new Set(adv.options.map(o=>o.id));
  for(const u of us)if(elig.includes(u)!==opt.has(u.id))diffs.push({c,kind:'opciones',id:u.id,exp:elig.includes(u),got:opt.has(u.id)});
  if(adv.max!==2)diffs.push({c,kind:'max',got:adv.max});
  const isFortU=u=>DF.geo.unitDefs[u.gpid].typeFront==='fort_troops'&&!u.back;
  for(const o of adv.options){const u=B.g.units[o.id];if(!!o.canFlipFort!==(fortOn&&isFortU(u)))diffs.push({c,kind:'canFlipFort',id:o.id,fortOn,got:o.canFlipFort});}
  const ids=adv.options.map(o=>o.id);const subs=[[],...ids.map(i=>[i])];for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)subs.push([ids[i],ids[j]]);if(ids.length>=3)subs.push(ids.slice(0,3));if(ids.length)subs.push([ids[0],ids[0]]);
  for(const s of subs){
    const B2=build(P);const Mm=MOV.build(DF,B2.g);const exp=s.length<=2&&new Set(s).size===s.length&&Mm.stackOk(s,T,fac);
    let ok=true;try{DF.AT.decideAdvance(B2.g,B2.m,{advance:s});}catch(e){ok=false;}
    comps++;ok?stat.decOk++:stat.decRej++;
    if(ok!==exp)diffs.push({c,kind:'decision',s,steps:s.map(i=>B.g.units[i].steps),exp,ok,fac});
    else if(ok)for(const i of s)if(B2.g.units[i].hex!==T)diffs.push({c,kind:'no-avanzó',i});
  }
  for(const o of adv.options){const B2=build(P);const u=B2.g.units[o.id];const expFlip=fortOn&&isFortU(u);
    let ok=true;try{DF.AT.decideAdvance(B2.g,B2.m,{advance:[],flip:[o.id]});}catch(e){ok=false;}comps++;stat.flip++;
    if(ok!==expFlip)diffs.push({c,kind:'flip',id:o.id,fortOn,exp:expFlip,ok});
    if(ok&&!B2.g.units[o.id].back)diffs.push({c,kind:'flip-sin-efecto',id:o.id});}
}
console.log('ADVFORCE64 comps',comps,JSON.stringify(stat),'DIFFS',diffs.length);const by={};for(const d of diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(JSON.stringify(by));console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));
