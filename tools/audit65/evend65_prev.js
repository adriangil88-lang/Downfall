// audit65 — sonda de eventos E2 (Red Tide), E5 (United Nations), E19 (VE-Day) y su fin de partida (13.1), con modelo propio.
const {loadDF,mkrng}=require('./lib');const DF=loadDF();const M65=require('./m65');
const OBJ=DF.__VP.OBJ;const H=Object.keys(OBJ);const key=n=>H.find(h=>OBJ[h]===n);
const BER=key('Berlin'),WAR=key('Warsaw'),PAR=key('Paris');
const IDE=f=>f==='SOV'?'SOV':f==='WEST'?'WEST':'AXIS';
const rng=mkrng(65002);const N=+process.argv[2]||1500;
let fails=0,cases=0,stats={};const fl=[];const bad=(m,c)=>{fails++;if(fl.length<20)fl.push(m+' '+JSON.stringify(c));};
const abs=m=>m.circ*91+m.pos;
for(let k=0;k<N;k++){
  const sc=['Campaign','Husky','Overlord'][k%3];const g=DF.createGame(sc,2000+k);
  for(const u of Object.values(g.units))if(u.hex){u.hex=null;u.box='Western & OKH Force Pool';}
  for(const p of Object.values(g.partisans))if(p.hex){p.hex=null;p.box='Western & OKH Force Pool';}
  const card=['E2','E5','E19'][rng.int(3)];const turn=1+rng.int(8);g.turn=turn;
  const fac=['SOV','WEST','OKH','OKW'][rng.int(4)];
  // control de ciudades
  const pOwn=rng();const cc={};for(const h of H){const r=rng();cc[h]=r<pOwn*0.5?'SOV':r<pOwn?'WEST':'AXIS';g.cityControl[h]=cc[h];}
  // caso «condición cumplida»: forzar ≥10 objetivos y Varsovia/París
  const force=rng()<.45;
  if(force){const who=card==='E2'?'SOV':card==='E5'?'WEST':(rng()<.5?'SOV':'WEST');let n=0;for(const h of H)if(cc[h]===who)n++;
    const need=10-n;if(need>0){for(const h of H.sort(()=>rng()-.5)){if(cc[h]!==who&&n<10){cc[h]=who;g.cityControl[h]=who;n++;}}}
    if(rng()<.8){cc[WAR]=who==='SOV'?'SOV':cc[WAR];cc[PAR]=who==='WEST'?'WEST':cc[PAR];g.cityControl[WAR]=cc[WAR];g.cityControl[PAR]=cc[PAR];}}
  // objetivos previos = control actual (sin transiciones), vp coherente pequeño
  g.objectives={};for(const h of H)if(cc[h]!=='AXIS')g.objectives[h]=cc[h];
  for(const k2 of Object.keys(DF.createGame(sc,2000+k).objectives))if(k2.startsWith('SW_'))g.objectives[k2]='WEST';
  // la sync recalcula vp por transiciones; partimos de vp que dejamos tal cual (sin transiciones)
  g.vp=rng.int(9)-4;
  // partisanos
  const pool=Object.values(g.partisans);const cnt={SOV:0,WEST:0};
  const want={SOV:force&&rng()<.85?6+rng.int(3):rng.int(8),WEST:force&&rng()<.85?6+rng.int(3):rng.int(8)};
  const landHexes=Object.keys(DF.En.getMap(g).hexes).filter(h=>DF.En.getMap(g).hexes[h].kind==='land'&&!OBJ[h]).sort(()=>rng()-.5);let li=0;
  for(const f of ['SOV','WEST']){let n=0;for(const p of pool){if(n>=want[f])break;if(p.faction===f&&!p.hex){p.hex=landHexes[li++];p.box=null;n++;}}cnt[f]=n;}
  // Berlín: ocupado por SOV/OESTE/EJE/nadie
  const occ=['SOV','WEST','AXIS',null][rng.int(4)];
  if(occ){const u=Object.values(g.units).find(u=>!u.hex&&IDE(u.faction)===occ);if(u){u.hex=BER;u.box=null;}}
  // control de Berlín actual coherente con ocupante
  const berOwn=occ&&occ!=='AXIS'?occ:(occ==='AXIS'?'AXIS':cc[BER]);
  if(occ){cc[BER]=occ;g.cityControl[BER]=occ;if(occ==='AXIS')delete g.objectives[BER];else g.objectives[BER]=occ;}
  // mano/mazos
  const handsBefore={SOV:g.hands.SOV.length,WEST:g.hands.WEST.length};
  g.events.current='E3';g.events.pending=card;g.events.spent=null;
  // modelo propio: PV de partida (tras sync sin cambios: el vp del estado, sin transiciones)
  const m0={vp:g.vp,obj:{...g.objectives}};
  g.phase='events';g.eventQueue=[fac];g.pending=null;g.ef=null;g.init.markers[fac].pending=true;
  const ini0={SOV:abs(g.init.markers.SOV),WEST:abs(g.init.markers.WEST)};
  let steps=0;
  try{while(g.phase==='events'&&!g.over&&steps<40&&!g.log.some(x=>x.type==='event_done')){const la=DF.En.legalActions(g);if(!la.length)break;let a=la[0];
      if(a.t==='decide'){const d=DF.AD.decision(g,DF.En.getMap(g),g.pending,new DF.Rng(5+steps));a={t:'decide',d};}
      DF.En.step(g,a);steps++;}}catch(e){if(process.env.DBG)console.log(e.stack);bad('EXC',e.message.slice(0,120)+' card='+card);continue;}
  cases++;
  // sync pudo mover vp si Berlín etc.: tomar vp tras la primera sync = m0 (no hay transiciones porque objetivos==control, salvo SW)
  const own=w=>Object.values(g.objectives).filter(x=>x===w).length;
  const pcs=w=>cnt[w];
  // esperado
  let exp={over:null,vpd:0,draw:null,init:null};
  const sov=Object.values(g.objectives).filter(x=>x==='SOV').length,wst=Object.values(g.objectives).filter(x=>x==='WEST').length;
  if(card==='E2'){
    if(pcs('SOV')>=6&&sov>=10&&g.objectives[WAR]==='SOV')exp.over='SOV';
    else if(pcs('SOV')!==pcs('WEST')){exp.init={f:pcs('SOV')<pcs('WEST')?'SOV':'WEST',n:Math.abs(pcs('SOV')-pcs('WEST'))};}
  }else if(card==='E5'){
    if(pcs('WEST')>=6&&wst>=10&&g.objectives[PAR]==='WEST')exp.over='WEST';
    else if(sov!==wst){const w=sov>wst?'SOV':'WEST';if(turn<=4)exp.draw=w;else exp.vpd=w==='SOV'?1:-1;}
  }else{
    if(occ==='SOV'||occ==='WEST'){let vp=m0.vp+(occ==='SOV'?1:-1);vp=Math.max(-10,Math.min(10,vp));
      let w=vp>0?'SOV':vp<0?'WEST':(pcs('SOV')!==pcs('WEST')?(pcs('SOV')>pcs('WEST')?'SOV':'WEST'):(g.objectives[BER]||null));exp.over=w;exp.vpAfter=vp;}
  }
  const nonSW=H.filter(h=>OBJ[h]!=='Oslo');const surr=nonSW.every(h=>g.objectives[h]);
  const vp0=m0.vp;
  // vp esperado final
  let evp=vp0+exp.vpd;if(exp.vpAfter!==undefined)evp=exp.vpAfter;evp=Math.max(-10,Math.min(10,evp));
  // E5 puede llevar a 10 VP
  let wantOver=exp.over;if(!wantOver&&Math.abs(evp)>=10)wantOver=evp>0?'SOV':'WEST';
  if(surr){wantOver=m0.vp>0?'SOV':m0.vp<0?'WEST':(g.objectives[BER]||null);evp=m0.vp;exp={over:wantOver,vpd:0};}
  const tag=card+(force?'F':'');stats[tag]=(stats[tag]||0)+1;
  if(wantOver){if(!g.over)bad('END-MISSING',{card,turn,vp:g.vp,evp,want:wantOver,sov,wst,pc:cnt,occ});else if(g.over.winner!==wantOver)bad('END-WINNER',{card,over:g.over,want:wantOver,evp,pc:cnt,occ,vp:g.vp});}
  else{if(g.over)bad('END-SPURIOUS',{card,over:g.over,turn,vp:g.vp,pc:cnt,sov,wst,occ});}
  if(g.vp!==evp&&!(wantOver&&Math.abs(g.vp)===10))bad('VP',{card,turn,got:g.vp,exp:evp,sov,wst});
  {const nx=g.events.pending?DF.geo.cards.events.find(e=>e.id===g.events.pending):null;
    for(const F of ['SOV','WEST']){const d=g.hands[F].length-handsBefore[F];if(g.over)continue;
      let e=(exp.draw===F?1:0)+(nx?(nx.action_draws||[]).filter(x=>x===(F==='SOV'?'soviet':'west')).length:0);
      const lo=e,hi=e+(F==='WEST'&&fac==='WEST'?1:0);
      if(d<lo||d>hi)bad('DRAW',{card,turn,F,delta:d,exp:e,next:g.events.pending,fac,logs:g.log.filter(x=>/draw|event_/.test(x.type)).map(x=>x.type+':'+(x.faction||'')+(x.card||''))});}}
  if(exp.init){/* pérdida de iniciativa: marcador avanza n espacios (puede disparar fin de ronda) */
    const f=exp.init.f;const ent=g.log.filter(x=>x.type==='initiative'&&x.faction===f&&!x.why);const d=ent.length?ent[0].amount:0;if(d!==exp.init.n){bad('INIT',{card,f,delta:d,exp:exp.init.n,pc:cnt,ini0,now:{SOV:g.init.markers.SOV,WEST:g.init.markers.WEST},logs:g.log.filter(x=>/init|vp/.test(x.type)).slice(-4)});}}
  if(g.over)stats['over_'+g.over.reason]=(stats['over_'+g.over.reason]||0)+1;
}
console.log('casos',cases,'fallos',fails,JSON.stringify(stats));fl.forEach(x=>console.log(x));
