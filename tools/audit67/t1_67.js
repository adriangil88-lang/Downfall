// audit67 T1 — sondas dirigidas: retirada de partisanos (rb 2.2 «When a partisan retreats…», 8 «PARTISAN RETREAT EXCEPTION»),
// avance con partisanos (8 Paso 7 «vacated of all units»; unit = combat formation, partisan…), avance a ME (2.1.B/4.x), avance del Eje a través de playa (2.4.2).
// Modelo ESPERADO propio, escrito desde el texto (sin código del motor). La geometría/país se lee de mapdata66.json (datos del mapa ya validados por imagen).
const {loadDF,mkrng}=require('./lib');const F=require('./forced');const fs=require('fs');
const DF=loadDF();const NS=+process.argv[2]||300,S0=+process.argv[3]||67000;const WHICH=(process.argv[4]||'prav').split(',');
const map0=JSON.parse(fs.readFileSync(__dirname+'/mapdata66.json','utf8'));const H=map0.H;
const NB=new Map();for(const s of map0.S){for(const [p,q] of [[s.a,s.b],[s.b,s.a]]){if(!NB.has(p))NB.set(p,[]);NB.get(p).push({q,imp:s.impassable,beach:s.beach});}}
const isLand=h=>H[h]&&H[h].kind==='land';
function syncBeach(g){const m=DF.En.getMap(g);m.setBeach(((g.beach&&g.beach.markers)||[]).filter(x=>x.status==='map').map(x=>String(x.hex)));return m;}
const clone=g=>DF.CL.deserialize(DF.CL.serialize(g));
const IDEO=f=>(f==='OKH'||f==='OKW')?'AXIS':f;
const st={};const bump=k=>st[k]=(st[k]||0)+1;const diffs=[];const D=(o)=>diffs.push(o);
function freePartisan(g,fac){return Object.keys(g.partisans).find(i=>g.partisans[i].faction===fac&&!g.partisans[i].hex&&!g.partisans[i].removed);}
function setPart(g,fac,hex){const i=freePartisan(g,fac);if(!i)throw new Error('no partisan');g.partisans[i].hex=hex;g.partisans[i].box=null;return i;}
const perfOf=(fac)=>({F:fac,mp:0,movable:new Set(),usedUnits:new Set(),attackedHexes:new Set(),free:{done:0},p2p:0,naval:false,active:[],left:1});
function newBoard(seed){const g=DF.createGame('Campaign',seed);F.clearBoard(DF,g);for(const mk of g.beach.markers){mk.status='pending';mk.hex=null;}g.weather='fair';return g;}
function combatOf(T,defIds,parts,decider,att,fl,hits){return {target:T,defIds,retreat:null,stackedPartisans:parts,defPartisans:[],decider,F:att.faction,primary:att.id,flankers:fl.map(u=>u.id),ranged:[],roll:{dice:[3,4],total:7,modified:7},result:{aHits:0,dHits:hits}};}

// ---------- A) retirada de partisanos ----------
function probeRetreat(k){
  const rng=mkrng(S0+k);const g=newBoard(S0+k);
  const lands=Object.keys(H).filter(h=>isLand(h)&&h!=='1234'&&H[h].country&&(NB.get(h)||[]).some(n=>isLand(n.q)&&!n.imp&&H[n.q].country===H[h].country));
  const border=lands.filter(h=>(NB.get(h)||[]).some(n=>isLand(n.q)&&H[n.q].country!==H[h].country&&H[n.q].country));
  const T=rng.pick(rng()<0.6?border:lands);const country=H[T].country;
  const fac=rng()<0.5?'WEST':'SOV';const mixed=rng()<0.4;
  let att,def=null;try{att=F.place(DF,g,(NB.get(T).find(n=>isLand(n.q)&&!n.imp)||{}).q||T,{faction:rng()<0.5?'OKH':'OKW',nation:null,type:null,steps:3});}catch(e){return;}
  // el hex del atacante: un vecino de tierra, no necesariamente del mismo país
  const pid=setPart(g,fac,T);
  if(mixed){try{def=F.place(DF,g,T,{faction:fac,nation:null,type:null,steps:1});}catch(e){def=null;}}
  // vecinos: Axis, partisano, unidad amiga, vacío (vecinos de tierra de T)
  const nbs=NB.get(T).filter(n=>isLand(n.q)&&n.q!==att.hex);
  for(const n of nbs){const r=rng();try{
    if(r<0.2)F.place(DF,g,n.q,{faction:rng()<0.5?'OKH':'OKW',nation:null,type:null,steps:2});
    else if(r<0.35){const o=freePartisan(g,fac);if(o){g.partisans[o].hex=n.q;g.partisans[o].box=null;}}
    else if(r<0.45){const o=freePartisan(g,fac==='WEST'?'SOV':'WEST');if(o){g.partisans[o].hex=n.q;g.partisans[o].box=null;}}
    else if(r<0.55)F.place(DF,g,n.q,{faction:fac,nation:null,type:null,steps:2});}catch(e){}}
  F.finish(g);
  const attU=g.units[att.id];
  // ESPERADO (rb 2.2): destinos = hexes ADYACENTES, del MISMO país, de tierra, lado no impasable, sin partisano y sin unidad del Eje (ignora ZOC del Eje). «PARTISAN RETREAT EXCEPTION»: se permite junto a una unidad del Eje, no en su hex.
  const axisAt=h=>Object.values(g.units).some(u=>u.hex===h&&!u.removed&&IDEO(u.faction)==='AXIS');
  const partAt=h=>Object.entries(g.partisans).some(([i,p])=>p.hex===h&&i!==pid);
  const exp=new Set();for(const n of NB.get(T)){if(!isLand(n.q)||n.imp||n.q==='1234')continue;if(H[n.q].country!==country)continue;if(partAt(n.q)||axisAt(n.q))continue;exp.add(n.q);}
  // ¿qué vecinos NO legales hay? (para rechazos)
  const illegal=NB.get(T).map(n=>n.q).filter(h=>isLand(h)&&!exp.has(h));
  for(let hits=1;hits<=2;hits++){
    const g3=clone(g);const m3=syncBeach(g3);g3.pending=null;g3.perf=perfOf(att.faction);for(const f of Object.keys(g3.hands||{}))g3.hands[f]=[];
    g3.combat=combatOf(T,def?[def.id]:[],[pid],fac,attU,[],hits);
    let res;try{res=DF.AT.afterRoll(g3,m3);}catch(e){D({k,kind:'exc-afterRoll',msg:e.message});continue;}
    const P=res&&res.pending;if(!P||P.type!=='apply_hits'){D({k,kind:'nopend'});continue;}
    bump('pend');
    if(!def){ // partisano solitario: ¿se ofrece retirada?
      const expCan=exp.size>0&&hits>=1; if(!!P.canRetreat!==expCan)D({k,T,hits,kind:'canRetreat-lone',eng:!!P.canRetreat,mine:expCan});
      if(!P.canRetreat){bump('lone-noretreat');continue;}
    }else if(!P.canRetreat){bump('mixed-noretreat');continue;}
    // ejecutar retirada de 1 hex: perdidas = hits-1 (sobre la unidad si existe, si no ninguna posible: hits=2 -> eliminar al partisano)
    const losses=[];let need=hits-1;
    if(need>0){ if(def&&g3.units[def.id].steps>=need){for(let i=0;i<need;i++)losses.push({id:def.id,kind:'step'});} else if(!def){losses.push({partisan:pid});} else continue; }
    const t=P.options.reduce((a,o)=>a+g3.units[o.id].steps+(o.canFlip?1:0),0)+1; if(losses.length!==Math.min(hits-1,t))continue;
    if(def&&losses.some(l=>l.id===def.id)&&g3.units[def.id].steps-losses.length<=0)continue; // la unidad moriría: caso distinto
    const g4=clone(g3);const m4=syncBeach(g4);g4.pending=JSON.parse(JSON.stringify(P));g4.perf=perfOf(att.faction);
    let Q;try{const r2=DF.AT.decideHits(g4,m4,{losses,retreatHexes:1});Q=r2&&r2.pending;}catch(e){D({k,kind:'exc-decideHits',msg:e.message});continue;}
    if(!Q||Q.type!=='retreat'){bump('noretreat-pending');continue;}
    bump('retreat-states');
    const got=new Set((Q.partisanOptions[pid]||[]).map(String));
    for(const h of got)if(!exp.has(h))D({k,T,kind:'popt-eng-only',h,hits,mixed:!!def});
    for(const h of exp)if(!got.has(h))D({k,T,kind:'popt-mine-only',h,hits,mixed:!!def});
    if(exp.size)bump('with-options');else bump('stuck-partisan');
    if(illegal.some(h=>H[h].country!==country))bump('has-foreign-nb');if(illegal.some(h=>partAt(h)))bump('has-partisan-nb');if(illegal.some(h=>axisAt(h)))bump('has-axis-nb');
    // ejecución
    const unitMoves=()=>{const mv={};for(const [id,hs] of Object.entries(Q.options||{}))if(hs.length)mv[id]=hs[0];return mv;};
    const tryRet=(pm,mv)=>{const g5=clone(g4);const m5=syncBeach(g5);g5.pending=JSON.parse(JSON.stringify(Q));g5.perf=perfOf(att.faction);g5.combat=JSON.parse(JSON.stringify(g4.combat));
      try{DF.AT.decideRetreat(g5,m5,{moves:mv,partisanMoves:pm});return {ok:true,g:g5};}catch(e){return {ok:false,msg:e.message};}};
    for(const h of exp){const r=tryRet({[pid]:h},unitMoves());bump('exec-legal');if(!r.ok)D({k,T,kind:'legal-rejected',h,msg:r.msg});else if(r.g.partisans[pid].hex!==h)D({k,T,kind:'legal-not-moved',h});}
    for(const h of illegal.slice(0,3)){const r=tryRet({[pid]:h},unitMoves());bump('exec-illegal');if(r.ok)D({k,T,kind:'ILLEGAL-PARTISAN-DEST-ACCEPTED',h,why:H[h].country!==country?'otro país':partAt(h)?'partisano':axisAt(h)?'unidad Eje':'otro'});}
    {const r=tryRet({[pid]:'9999'},unitMoves());bump('exec-bogus');if(r.ok)D({k,T,kind:'BOGUS-PARTISAN-DEST-ACCEPTED'});}
    if(exp.size){const r=tryRet({},unitMoves());bump('exec-omit');if(r.ok)D({k,T,kind:'PARTISAN-OMITTED-ACCEPTED(lectura)',staysAt:r.g.partisans[pid].hex===T});}
    if(!exp.size&&def){const r=tryRet({},unitMoves());bump('exec-stuck-mixed');if(r.ok)D({k,T,kind:'partisan-stuck-in-mixed',stays:r.g.partisans[pid].hex===T,removed:!!r.g.partisans[pid].removed});}
    // pago de iniciativa: la retirada de una unidad del Eje a un hex con partisano la cobra el motor (mod T1 no aplica: aquí defiende el Oeste/URSS)
  }
}
// ---------- B) avance con partisanos supervivientes ----------
function probeAdvPart(k){
  const rng=mkrng(S0+500000+k);const g=newBoard(S0+500000+k);
  const lands=Object.keys(H).filter(h=>isLand(h)&&h!=='1234'&&H[h].country&&(NB.get(h)||[]).filter(n=>isLand(n.q)&&!n.imp).length>=2);
  const T=rng.pick(lands);const adj=NB.get(T).filter(n=>isLand(n.q)&&!n.imp&&n.q!=='1234').map(n=>n.q);
  const fac=rng()<0.5?'WEST':'SOV';let att;const afac=rng()<0.5?'OKH':'OKW';const flk=[];try{att=F.place(DF,g,adj[0],{faction:afac,nation:null,type:null,steps:3});for(const hx of adj.slice(1,3)){try{flk.push(F.place(DF,g,hx,{faction:afac,nation:null,type:null,steps:2}));}catch(e){}}}catch(e){return;}
  const nP=1+rng.int(1);const pids=[setPart(g,fac,T)];
  let def=null;if(rng()<0.6){try{def=F.place(DF,g,T,{faction:fac,nation:null,type:null,steps:1+rng.int(2)});}catch(e){}}
  F.finish(g);
  const hitsMax=(def?def.steps:0)+1+1;
  for(let hits=0;hits<=hitsMax;hits++){
    // pérdidas que aplica el jugador: unidad primero, o partisano primero, y retirada 0
    const choices=[];
    const unitSteps=def?g.units[def.id].steps:0;
    // A: pasos de la unidad primero; B: partisano primero
    const orders=[[...(def?Array(unitSteps).fill({id:def.id,kind:'step'}):[]),{partisan:pids[0]}],[{partisan:pids[0]},...(def?Array(unitSteps).fill({id:def.id,kind:'step'}):[])]];
    for(const ord of orders){const losses=ord.slice(0,hits);
      const g3=clone(g);const m3=syncBeach(g3);g3.pending=null;g3.perf=perfOf(att.faction);for(const f of Object.keys(g3.hands||{}))g3.hands[f]=[];
      g3.combat=combatOf(T,def?[def.id]:[],pids,fac,g3.units[att.id],flk.map(u=>g3.units[u.id]),hits);
      let res;try{res=DF.AT.afterRoll(g3,m3);}catch(e){D({k,kind:'exc-afterRoll-adv',msg:e.message});continue;}
      let P=res&&res.pending;
      // esperado
      const unitAlive=def?(unitSteps-losses.filter(l=>l.id===def.id).length)>0:false;
      const partAlive=!losses.some(l=>l.partisan);
      const vacated=!unitAlive&&!partAlive;
      if(hits===0){ // sin pérdidas
        const v0=!def&&false; // con partisano presente nunca vacío
        if(P&&P.type==='advance')D({k,kind:'ADV-PARTISAN-HEX-hits0'});else bump('adv-hits0-ok');continue;}
      if(!P||P.type!=='apply_hits'){D({k,kind:'nopend-adv'});continue;}
      const t=P.options.reduce((a,o)=>a+g3.units[o.id].steps+(o.canFlip?1:0),0)+1;
      if(losses.length!==Math.min(hits,t))continue; // reparto incompleto: omitir
      const g4=clone(g3);const m4=syncBeach(g4);g4.pending=JSON.parse(JSON.stringify(P));g4.perf=perfOf(att.faction);
      let r2;try{r2=DF.AT.decideHits(g4,m4,{losses,retreatHexes:0});}catch(e){D({k,kind:'exc-decideHits-adv',msg:e.message});continue;}
      const Q=r2&&r2.pending;const offered=!!(Q&&Q.type==='advance');
      bump('adv-states');if(vacated)bump('adv-vacated');else if(partAlive&&!unitAlive)bump('adv-partisan-only-survives');else bump('adv-unit-survives');
      if(offered!==vacated)D({k,T,hits,kind:'advance-offer',eng:offered,mine:vacated,unitAlive,partAlive,order:orders.indexOf(ord)});
      if(offered&&vacated){ // ejecución: hasta 2 unidades pueden avanzar (rb 8 Paso 7), 3 no
        const ids=[att.id,...flk.map(u=>u.id)];const offIds=Q.options.map(o=>o.id);
        if(offIds.length!==ids.length)D({k,kind:'advance-options-set',eng:offIds,mine:ids});
        const ex=(list)=>{const g5=clone(g4);g5.perf=perfOf(att.faction);g5.combat=JSON.parse(JSON.stringify(g4.combat));g5.pending=JSON.parse(JSON.stringify(Q));const m5=syncBeach(g5);try{DF.AT.decideAdvance(g5,m5,{advance:list});}catch(e){return {err:e.message};}return {ok:list.every(i=>g5.units[i].hex===T)};};
        // r2 ya aplicó los impactos sobre g4: reconstruimos el estado con los pendientes de r2
        const gq=clone(g4);try{DF.AT.decideHits(gq,syncBeach(gq),{losses,retreatHexes:0});}catch(e){}
        const ex2=(list)=>{const g5=clone(gq);g5.perf=perfOf(att.faction);g5.pending=JSON.parse(JSON.stringify(Q));const m5=syncBeach(g5);try{DF.AT.decideAdvance(g5,m5,{advance:list});}catch(e){return {err:e.message};}return {ok:list.every(i=>g5.units[i].hex===T)};};
        void ex;
        if(ids.length>=2){const r2a=ex2(ids.slice(0,2));bump('adv-exec2');if(r2a.err||!r2a.ok)D({k,kind:'advance-2-rejected',r:r2a});}
        if(ids.length>=1){const r1=ex2(ids.slice(0,1));bump('adv-exec1');if(r1.err||!r1.ok)D({k,kind:'advance-1-rejected',r:r1});}
        if(ids.length>=3){const r3=ex2(ids.slice(0,3));bump('adv-exec3');if(!r3.err)D({k,kind:'advance-3-accepted'});}
      }
    }
  }
}
// ---------- C) avance a ME / D) Eje cruzando playa ----------
function probeME(k){
  const rng=mkrng(S0+800000+k);const g=newBoard(S0+800000+k);const nb=NB.get('1234').map(n=>n.q).filter(isLand);
  const at=[];const n=1+rng.int(3);
  try{for(let i=0;i<n;i++){const f=rng()<0.6?'OKH':'OKW';at.push(F.place(DF,g,nb[i%nb.length],{faction:f,nation:null,type:null,steps:1+rng.int(3)}));}}catch(e){return;}
  F.finish(g);const g3=clone(g);const m3=syncBeach(g3);g3.perf=perfOf(at[0].faction);g3.pending=null;
  g3.combat=combatOf('1234',[],[],'WEST',g3.units[at[0].id],at.slice(1).map(u=>g3.units[u.id]),0);
  let res;try{res=DF.AT.afterRoll(g3,m3);}catch(e){D({k,kind:'exc-me',msg:e.message});return;}
  const P=res&&res.pending;bump('me-states');
  // ESPERADO: ningún no-occidental avanza a ME (rb 2.1.B «Units of non-Western factions aren’t allowed in land areas»)
  if(P&&P.type==='advance')D({k,kind:'ME-ADVANCE-OFFERED',opts:P.options.length});else bump('me-ok');
  // control positivo: el mismo atacante hacia un hex normal vacío SÍ puede avanzar
  const T2=nb[0];const adj2=NB.get(T2).map(x=>x.q).find(h=>isLand(h)&&h!=='1234'&&!(NB.get(T2).find(x=>x.q===h)||{}).imp);
  if(adj2){const g=newBoard(S0+810000+k);try{const a2=F.place(DF,g,adj2,{faction:'OKH',nation:null,type:null,steps:2});F.finish(g);
    const g5=clone(g);const m5=syncBeach(g5);g5.perf=perfOf('OKH');g5.pending=null;g5.combat=combatOf(T2,[],[],'WEST',g5.units[a2.id],[],0);
    const r5=DF.AT.afterRoll(g5,m5);const ok=r5&&r5.pending&&r5.pending.type==='advance';bump('me-control');if(!ok)D({k,kind:'ME-control-no-advance',T2});}catch(e){}}
}
function probeBeach(k){
  const rng=mkrng(S0+900000+k);const g=newBoard(S0+900000+k);const m0=DF.En.getMap(g);
  const bh=Object.entries(m0.hexes).filter(([id,h])=>h.beachDir).map(([id,h])=>({id,tgt:h.beachDir.target}));
  const B=rng.pick(bh);const mk=g.beach.markers[0];mk.status='map';mk.hex=B.id;
  const west=rng()<0.5;const fac=rng()<0.5?'OKH':'OKW';
  // Eje en el hex de tierra al otro lado de la playa ataca la cabeza de playa (sin defensor vivo): no puede avanzar a ella
  try{
    const a=F.place(DF,g,B.tgt,{faction:fac,nation:null,type:null,steps:2});
    F.finish(g);const g3=clone(g);const m3=syncBeach(g3);g3.perf=perfOf(fac);g3.pending=null;
    g3.combat=combatOf(B.id,[],[],'WEST',g3.units[a.id],[],0);
    const res=DF.AT.afterRoll(g3,m3);bump('beach-axis');
    if(res&&res.pending&&res.pending.type==='advance')D({k,B:B.id,kind:'AXIS-ADVANCE-ACROSS-BEACH-OFFERED'});else bump('beach-axis-ok');
  }catch(e){D({k,kind:'exc-beach',msg:e.message});}
  // control positivo: occidental desde la playa hacia tierra (defensor Eje eliminado, hex vacío) SÍ puede avanzar
  try{const g=newBoard(S0+910000+k);const mk=g.beach.markers[0];mk.status='map';mk.hex=B.id;
    const w=F.place(DF,g,B.id,{faction:'WEST',nation:null,type:null,steps:2});F.finish(g);
    const g3=clone(g);const m3=syncBeach(g3);g3.perf=perfOf('WEST');g3.pending=null;
    g3.combat=combatOf(B.tgt,[],[],'OKH',g3.units[w.id],[],0);const res=DF.AT.afterRoll(g3,m3);bump('beach-west');
    if(!(res&&res.pending&&res.pending.type==='advance'))D({k,B:B.id,kind:'WEST-ADVANCE-FROM-BEACH-NOT-OFFERED'});else bump('beach-west-ok');
    // y avance real, aceptado
    const g4=clone(g3);const m4=syncBeach(g4);g4.pending=JSON.parse(JSON.stringify(res.pending));g4.perf=perfOf('WEST');g4.combat=JSON.parse(JSON.stringify(g3.combat));
    DF.AT.decideAdvance(g4,m4,{advance:[w.id]});if(g4.units[w.id].hex!==B.tgt)D({k,kind:'west-advance-pos'});
  }catch(e){D({k,kind:'exc-beach-w',msg:e.message});}
}
const t0=Date.now();
for(let k=0;k<NS;k++){
  if(WHICH.includes('pret'))probeRetreat(k);
  if(WHICH.includes('prav'))probeAdvPart(k);
  if(WHICH.includes('me'))probeME(k);
  if(WHICH.includes('beach'))probeBeach(k);
}
console.log('T1_67',WHICH.join(','),'NS',NS,JSON.stringify(st),'DIFFS',diffs.length,'ms',Date.now()-t0);const by={};for(const d of diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(JSON.stringify(by));console.log(diffs.slice(0,8).map(d=>JSON.stringify(d)).join('\n'));
