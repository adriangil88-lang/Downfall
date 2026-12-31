// audit61 — fuzz de funciones PURAS de combate y naval contra fórmulas propias escritas desde el texto (rb 8 Pasos 3-5, 9.1, 9.2).
const {mkrng}=require('./lib');const {lookup}=require('./crt61');
function expectedStrengths(att,def,hex,side,partStack,c){ // c: weather, hqAtt,hqDef,eliteAirAtt,eliteAirDef
  const wx=c.weatherOverride||c.weather;const all=[...att.primary,...att.flankers];
  let A=att.primary.reduce((t,u)=>t+u.pips,0)+(c.hqBonusAtt||0)+att.flankers.length;
  A+=all.filter(u=>u.shock&&u.active).length;
  const arm=all.filter(u=>u.category==='armored');
  if(wx==='snow')A+=arm.length;if(wx==='fair')A+=arm.reduce((t,u)=>t+(u.german?2:1),0);
  let D=def.reduce((t,u)=>t+u.pips,0)+(c.hqBonusDef||0);
  const eA=all.filter(u=>u.elite).length+(c.eliteAirAtt||0),eD=def.filter(u=>u.elite).length+(c.eliteAirDef||0);
  if(eA>eD)A+=1;else if(eD>eA)D+=1;
  const cA=all.filter(u=>u.conscript).length,cD=def.filter(u=>u.conscript).length;
  if(cA>cD)A-=1;else if(cD>cA)D-=1;
  if(all.some(u=>u.german))A+=1;if(def.some(u=>u.german))D+=1;
  if(all.some(u=>u.western))A+=1;if(def.some(u=>u.western))D+=1;
  const negate=partStack&&def.some(u=>u.ideology==='axis'); // «Un defensor Axis apilado con un partisano no gana modificadores de terreno»
  if(!negate){
    if(hex.city||(hex.port&&(!hex.beachheadPort||hex.mulberry)))D+=1;
    if(hex.terrain==='hills'||hex.terrain==='forest')D+=2;if(hex.terrain==='mountains'||hex.terrain==='swamp')D+=3;
    if(side.river)D+=1;if(side.beach)D+=2;if(side.strait)D+=3;}
  return {A,D};}
function expectedMod(hex,c){const wx=c.weatherOverride||c.weather;let n=(c.hqCombatDrm||0)+(c.eventBonus||0);
  const per={fair:2,snow:1,mud:0}[wx]||0;for(const t of c.wxCards||[])n+=t*per;
  if(hex.fortress)n-=2;if(wx==='snow')n-=2;if(wx==='mud')n-=3;n+=c.airSuperiority||0;if(c.airdropInDefHex)n+=2;n+=c.isolation||0;return n;}
function run(DF,N=4000,seed=1){
  const IT=DF.__IT,NAV=DF.__NAV;const r=mkrng(seed);const bad=[];let n=0;
  const unit=(id,ideo)=>({id,pips:1+r.int(4),shock:r()<0.3,active:r()<0.7,category:r()<0.4?'armored':'inf',german:ideo==='axis'&&r()<0.6,western:ideo==='western',elite:r()<0.15,conscript:r()<0.15,ideology:ideo});
  for(let i=0;i<N;i++){n++;
    const aI=r.pick(['axis','soviet','western']);const dI=aI==='axis'?r.pick(['soviet','western']):'axis';
    const att={primary:[unit(1,aI)],flankers:Array.from({length:r.int(3)},(_,k)=>unit(2+k,aI))};
    const def=Array.from({length:1+r.int(2)},(_,k)=>unit(10+k,dI));
    const hex={city:r()<0.25,port:r()<0.2,beachheadPort:r()<0.3,mulberry:r()<0.2,terrain:r.pick(['clear','hills','forest','mountains','swamp']),fortress:r()<0.15};
    const sideT=r.pick([null,'river','beach','strait']);const side={};if(sideT)side[sideT]=true;
    const partStack=r()<0.2;
    const c={weather:r.pick(['fair','snow','mud']),weatherOverride:r()<0.15?r.pick(['fair','snow','mud']):undefined,hqBonusAtt:r.int(3),hqBonusDef:r.int(3),eliteAirAtt:r.int(2),eliteAirDef:r.int(2),
      hqCombatDrm:r.int(5)-2,eventBonus:r.int(2),wxCards:r()<0.3?[r.pick([1,-1])]:[],airSuperiority:r.pick([-2,-1,0,0,1,2]),airdropInDefHex:r()<0.1,isolation:r.pick([-3,-1,0,0,1,3]),turn:1+r.int(8)};
    const L={units:def,hex,acrossSide:side,partisanStacked:partStack};
    let s;try{s=IT.strengths(att,L,c);}catch(e){bad.push('EXC strengths '+e.message);continue;}
    const ex=expectedStrengths(att,def,hex,side,partStack,c);
    if(s.a!==ex.A||s.d!==ex.D)bad.push('FZ-STR esperado '+ex.A+'/'+ex.D+' motor '+s.a+'/'+s.d+' '+JSON.stringify({hex,side,partStack,w:c.weather,wo:c.weatherOverride}));
    const dm=IT.dieMods(att,L,c);const em=expectedMod(hex,c);if(dm!==em)bad.push('FZ-MOD esperado '+em+' motor '+dm);
    const roll=2+r.int(11);const res=IT.resolve(DF.geo.combat,att,L,c,roll);
    const mod=em;const modified=Math.max(2,Math.min(12,roll+mod));const diff=ex.A-ex.D;const cell=lookup(diff,modified);
    let ah=cell.a,dh=cell.d;if(cell.s&&att.primary.some(u=>u.ideology==='soviet'))ah+=1;if(cell.g&&c.turn<=6&&def.every(u=>u.german))dh=Math.max(0,dh-1);
    if(res.aHits!==ah||res.dHits!==dh)bad.push('FZ-HITS esperado '+ah+'/'+dh+' motor '+res.aHits+'/'+res.dHits+' (diff '+diff+', dado '+modified+', celda '+JSON.stringify(cell)+')');
  }
  // naval puro: tabla del ataque marítimo y modificador por pasos
  for(let t=-8;t<=24;t++){const e=NAV.seaAttackResult(t);const eh=t<=4?0:t<=9?1:t<=14?2:3,ei=t<=4?1:0;if((e.hits||0)!==eh||(e.interdictInterceptor||0)!==ei)bad.push('FZ-SEA tabla '+t);}
  for(let st=0;st<6;st++)for(let ev=0;ev<2;ev++){const m=NAV.seaAttackModifier(3,{stepsMoving:st,eventBonus:ev});if(m!==3+(st>2?1:0)+ev)bad.push('FZ-SEAMOD '+st+' '+ev);}
  for(let i=0;i<300;i++){n++;const fl=Array.from({length:1+r.int(4)},()=>({faction:r.pick(['WEST','OKW']),strength:1+r.int(3),ready:r()<0.85,intrinsicAir:r()<0.3}));const sw={malta:{box:r.int(8)},atlantic:{box:r.int(8)}};
    const area=r.pick(['Central Mediterranean Sea','North Atlantic Ocean','North Sea','Indian Ocean','Baltic Sea']);const wx=r.pick(['fair','snow','mud']);
    const W=NAV.navalStrength('WEST',fl,{area,weather:wx,sw});const base=fl.filter(f=>f.faction==='WEST'&&f.ready);let e=base.reduce((t,f)=>t+f.strength,0);const air=base.some(f=>f.intrinsicAir);
    if(air&&wx==='fair')e+=1;if(e>0){const G=require('./sup61.js');const med=['Western Mediterranean Sea','Central Mediterranean Sea','Eastern Mediterranean Sea'].includes(area),atl=['North Sea','North Atlantic Ocean','South Atlantic Ocean'].includes(area);
      if(med)e+=DF.geo.sw.malta.mods[sw.malta.box];if(atl)e+=DF.geo.sw.atlantic.mods[sw.atlantic.box];}
    if(W!==e)bad.push('FZ-NAV esperado '+e+' motor '+W+' '+area+' '+wx);}
  return {n,bad};}
module.exports={run};
if(require.main===module){const {loadDF}=require('./lib');const r=run(loadDF(process.argv[2]),+process.argv[3]||4000,+process.argv[4]||1);console.log('casos',r.n,'discrepancias',r.bad.length);console.log(r.bad.slice(0,8).join('\n'));}
