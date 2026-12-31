// audit65 — monitor independiente (BM): PV/objetivos/fin de partida, clima, New Turn, pasos de Recruit/Mechanize.
// El «esperado» se escribe desde el libro (1.A.2, 2.3.x, 5, 6 paso 1, 12, 13.1) y desde las imágenes (tabla de turnos, marcadores de orden).
const IDE=f=>f==='SOV'?'SOV':f==='WEST'?'WEST':'AXIS';
// Tabla de turnos leída de la imagen del mapa (Turn Track): turno -> clima de los periodos 1..3
const WTAB={1:['snow','snow','snow'],2:['fair','mud','fair'],3:['fair','fair','mud'],4:['snow','snow','snow'],5:['fair','mud','fair'],6:['fair','fair','mud'],7:['snow','snow','snow'],8:['fair','fair','end']};
// pasos impresos en los marcadores de orden (puntos de las imágenes Orders * Recruit/Mechanize)
const REC_STEPS=4, MECH_STEPS={OKH:2,OKW:1,SOV:2,WEST:2};
const LAP=91;
const per=p=>p>=61?3:p>=31?2:1;
const abs=m=>m.circ*LAP+m.pos;
function vpDelta(prev,next){ // 13.1, desde el texto
  if(prev===next)return 0;
  const p=prev||null,n=next||null;
  if(p==='WEST'&&n==='SOV')return 2; if(p==='SOV'&&n==='WEST')return -2;
  let d=0; // ganancia/pérdida de un objetivo
  if(n==='SOV')d+=1; if(n==='WEST')d-=1;          // gana SOV: +1 soviético; gana Oeste: +1 occidental (negativo)
  if(p==='SOV')d-=1; if(p==='WEST')d+=1;          // pierde SOV: a favor del Oeste; pierde Oeste: a favor de SOV
  return d;
}
function make(DF,{verbose=false}={}){
  const M={viol:[],counts:{},cc:null,vpObs:null,lastRoll:{},steps:0,notes:{},pre:null};
  const V=(id,msg,g)=>{M.viol.push({id,msg,step:M.steps,turn:g&&g.turn});if(M.viol.length>200)M.viol.length=200;};
  const C=k=>M.counts[k]=(M.counts[k]||0)+1;
  const OBJ=DF.__VP.OBJ; // hex->nombre (sólo para saber qué hexes son objetivos; el resto del modelo es propio)
  const berlin=Object.keys(OBJ).find(h=>OBJ[h]==='Berlin');
  const oslo=Object.keys(OBJ).find(h=>OBJ[h]==='Oslo');
  const nonSW=Object.keys(OBJ).filter(h=>h!==oslo);
  const snap=g=>({obj:{...g.objectives},vp:g.vp,turn:g.turn,wpos:g.init.weather.pos,wcirc:g.init.weather.circ,
    mk:JSON.parse(JSON.stringify(g.init.markers)),weather:g.weather,
    ev:JSON.stringify({d:g.events.draw,p:g.events.discardPile,s:g.events.spent}),evDraw:g.events.draw.slice(),evDisc:g.events.discardPile.slice(),evSpent:g.events.spent,
    cup:g.cup.length,track:g.track.slice(),orders:JSON.parse(JSON.stringify(g.orders)),
    decks:JSON.parse(JSON.stringify(g.decks)),over:g.over,phase:g.phase,
    unitsTurn:Object.values(g.units).filter(u=>/^Turn \d/.test(u.box||'')).map(u=>[u.id,u.box]),
    pending:g.pending&&g.pending.type, pendingFac:g.pending&&g.pending.faction});
  M.start=(g)=>{M.cc={...g.cityControl};M.vpObs=g.vp;M.pre=snap(g);};
  M.before=(g,a,res)=>{M.pre=snap(g);
    const p=g.pending;
    if(p&&p.type==='reinforce'&&/^Recruit/.test(p.info||'')){C('pend_reinforce');if(p.n!==REC_STEPS)V('REC-STEPS','Recruit n='+p.n+' esperado '+REC_STEPS,g);}
    if(p&&p.type==='mechanize'&&/^Mechanize/.test(p.info||'')){C('pend_mech');const w=MECH_STEPS[p.faction];if(p.n!==w)V('MECH-STEPS','Mechanize '+p.faction+' n='+p.n+' esperado '+w,g);}
  };
  M.after=(g,a,nots,res)=>{
    M.steps++;const pre=M.pre;const types=new Set((nots||[]).map(n=>n.type));
    for(const n of nots||[])if(n.type==='weather_roll'){n.__s=M.steps;M.lastRoll[n.faction]=n;}
    // ---------- (A) modelo de control de ciudades (A.2): unidades de combate de una sola ideología cambian el control
    const byHex={};
    for(const u of Object.values(g.units)){if(!u.hex||u.removed)continue;(byHex[u.hex]=byHex[u.hex]||new Set()).add(IDE(u.faction));}
    for(const h in byHex){if(!(h in M.cc))continue;if(byHex[h].size===1){const i=[...byHex[h]][0];if(M.cc[h]!==i)M.cc[h]=i;}}
    const evStep=['event_resolve','event_done','surrender','event_replaced','sw_objective','new_turn','reinforced','unit_to_pool','fleets_ready'].some(t=>types.has(t));
    for(const h in M.cc){if(g.cityControl[h]!==M.cc[h]){
      if(evStep||g.phase==='newturn'){M.cc[h]=g.cityControl[h];C('cc_event_sync');}
      else{V('CITY-CONTROL','hex '+h+' motor='+g.cityControl[h]+' modelo='+M.cc[h]+' notices='+[...types].join(','),g);M.cc[h]=g.cityControl[h];}}}
    // ---------- (B) propiedad de objetivos: control de la ciudad, salvo hex ocupado SÓLO por un partisano (2.3.6/A.2)
    for(const h of Object.keys(OBJ)){
      let exp;const cu=byHex[h];
      const pf=Object.values(g.partisans).filter(p=>p.hex===h&&!p.removed).map(p=>p.faction);
      if(!cu&&pf.length)exp=IDE(pf[0]);else exp=M.cc[h];
      if(exp==='AXIS')exp=undefined;
      if(g.objectives[h]!==exp){V('OBJ-OWNER','hex '+h+' '+OBJ[h]+' motor='+g.objectives[h]+' modelo='+exp+' notices='+[...types].join(','),g);}
    }
    // ---------- (C) PV: transiciones de objetivos + eventos
    let d=0;const keys=new Set([...Object.keys(pre.obj),...Object.keys(g.objectives)]);
    for(const k of keys){d+=vpDelta(pre.obj[k],g.objectives[k]);}
    let evd=0;for(const n of nots||[])if(n.type==='vp'){evd+=n.side==='SOV'?n.n:-n.n;C('vp_event');
      // sólo UN (T5-8) o VE-Day
      if(!types.has('event_resolve'))V('VP-EVENT','notice vp sin resolución de evento',g);}
    let exp=Math.max(-10,Math.min(10,pre.vp+d+evd));
    // si hay varias transiciones, el recorte intermedio puede diferir: sólo si |pre+d| >10 la partida terminó
    if(g.vp!==exp&&!(Math.abs(pre.vp+d+evd)>=10&&Math.abs(g.vp)===10))V('VP-DELTA','vp '+pre.vp+'->'+g.vp+' esperado '+exp+' (d='+d+',ev='+evd+') notices='+[...types].join(','),g);
    if(d!==0)C('vp_obj_changes');
    // ---------- (D) fin de partida
    let want=null;
    if(g.vp>=10)want={w:'SOV',why:'10'};else if(g.vp<=-10)want={w:'WEST',why:'10'};
    else if(nonSW.every(h=>g.objectives[h])){ // Alemania se rinde
      const w=g.vp>0?'SOV':g.vp<0?'WEST':g.objectives[berlin]; want={w,why:'surrender'};}
    if(g.turn===8&&g.init.weather.circ>=0&&g.weather==='end'&&!want){ // 3er periodo del turno 8
      let w=null;if(g.vp)w=g.vp>0?'SOV':'WEST';else if(g.objectives[berlin])w=g.objectives[berlin];else{const s=g.hands.SOV.length,e=g.hands.WEST.length;w=s>e?'SOV':e>s?'WEST':null;}
      want={w,why:'t8p3'};}
    if(want){C('end_cond_'+want.why);
      if(!g.over){ // puede ser que la condición se cumpla y el motor la compruebe al final de la orden: se tolera si el paso no cierra el aviso; se registra
        V('END-MISSING','condición de fin '+want.why+' (vp='+g.vp+') y g.over nulo',g);}
      else if(want.w!==g.over.winner&&!(g.over.reason==='event'||g.over.reason==='ve_day'))V('END-WINNER','ganador '+g.over.winner+' esperado '+want.w+' ('+want.why+') '+JSON.stringify(g.over),g);}
    else if(g.over&&!pre.over){
      C('end_reason_'+g.over.reason);
      if(g.over.reason==='ve_day'){ // VE-Day: Berlín ocupado por SOV/OESTE; PV tras +1; empate -> partisanos -> Berlín
        const sp=Object.values(g.partisans).filter(p=>p.hex&&p.faction==='SOV').length,wp=Object.values(g.partisans).filter(p=>p.hex&&p.faction==='WEST').length;
        let w=g.vp>0?'SOV':g.vp<0?'WEST':sp!==wp?(sp>wp?'SOV':'WEST'):(g.objectives[berlin]||null);
        if(w!==g.over.winner)V('VEDAY-WINNER','VE-Day ganador '+g.over.winner+' esperado '+w+' vp='+g.vp,g);}
      else if(g.over.reason==='event'){ // Red Tide / UN: ≥6 partisanos propios, ≥10 objetivos propios con Varsovia/París
        const w=g.over.winner;const own=Object.values(g.objectives).filter(x=>x===w).length;
        const pc=Object.values(g.partisans).filter(p=>p.hex&&p.faction===w).length;
        const key=w==='SOV'?OBJ_BY('Warsaw'):OBJ_BY('Paris');
        if(!(pc>=6&&own>=10&&g.objectives[key]===w))V('EVENT-END','fin por evento sin condición: ganador '+w+' partisanos '+pc+' objetivos '+own,g);}
      else if(g.over.reason==='turn8_period3'){V('END-UNEXPECTED','fin t8p3 sin weather end '+JSON.stringify(g.over)+' weather='+g.weather,g);}
      else V('END-UNEXPECTED','fin '+JSON.stringify(g.over),g);}
    function OBJ_BY(n){return Object.keys(OBJ).find(h=>OBJ[h]===n);}
    // ---------- (E) clima / iniciativa (6 paso 1, 5)
    const wpre=pre.wcirc*LAP+pre.wpos,wpost=g.init.weather.circ*LAP+g.init.weather.pos;
    if(wpost!==wpre){
      C('weather_moves');
      const f=pre.pending==='weather_fate'?null:null;
      const roll=lastRollFor(g,a);
      // la fase round_start: facción activa y su marcador
      const fac=roll&&roll.faction;
      if(!fac)V('WEATHER-NOROLL','el clima se movió sin tirada registrada',g);
      else{
        const mk=pre.mk[fac];const m=mk.circ*LAP+mk.pos;
        if(wpre>m)V('WEATHER-AHEAD','el clima se movió estando por delante del marcador de '+fac,g);
        let mx=0;for(const k in pre.mk)mx=Math.max(mx,pre.mk[k].circ*LAP+pre.mk[k].pos);
        const start=Math.max(wpre,m);const want2=Math.min(start+roll.roll,mx);
        if(wpost!==want2)V('WEATHER-MOVE','clima '+wpre+'->'+wpost+' esperado '+want2+' (marcador '+fac+'='+m+', tirada '+roll.roll+', máx '+mx+')',g);
        const nt=Math.floor((want2-1)/LAP)>Math.floor((wpre-1)/LAP);
        if(nt!==(g.turn===pre.turn+1))V('NEWTURN-TRIGGER','nuevo turno motor='+(g.turn===pre.turn+1)+' esperado '+nt+' ('+wpre+'->'+wpost+')',g);
        if(g.turn===pre.turn+1)C('new_turns');
      }
      // carta de clima del periodo
      const p3=per(((wpost-1)%LAP)+1);const wantW=WTAB[g.turn][p3-1];
      if(g.weather!==wantW&&!(g.over))V('WEATHER-CARD','clima '+g.weather+' esperado '+wantW+' (turno '+g.turn+' periodo '+p3+')',g);
    }else if(g.turn!==pre.turn)V('NEWTURN-NOMOVE','turno cambió sin mover el clima',g);
    function lastRollFor(g,a){let best=null;for(const f in M.lastRoll)if(!best||M.lastRoll[f].__s>=best.__s)best=M.lastRoll[f];return best;}
    // ---------- (F) Procedimiento de Nuevo Turno (12)
    if(g.turn===pre.turn+1){M.nt={from:pre,turn:g.turn};
      if(g.turn>8)V('TURN-RANGE','turno '+g.turn,g);
      // pasos 1,2 ya comprobados; 3: cartas con entry_turn == turno nuevo pasan de pending a draw
      for(const [k,dk] of [['AXIS','axis'],['SOV','soviet'],['WEST','west']]){
        const cards=DF.geo.cards[dk];const enter=cards.filter(c=>+c.entry_turn===g.turn).map(c=>c.id);
        for(const c of enter){if(!(g.decks[k].draw.includes(c)||g.hands[k==='AXIS'?'OKH':k].includes(c)||g.decks[k].discard.includes(c)))V('NT3-CARDS','carta '+c+' no entró en el mazo '+k+' en el turno '+g.turn,g);
          if(g.decks[k].pending.includes(c))V('NT3-CARDS','carta '+c+' sigue pendiente en turno '+g.turn,g);}
        const old=pre.decks[k];for(const c of old.draw)if(!g.decks[k].draw.includes(c)&&!g.decks[k].discard.includes(c)&&!g.hands.OKH.includes(c)&&!g.hands.OKW.includes(c)&&!g.hands.SOV.includes(c)&&!g.hands.WEST.includes(c)&&!(g.decks[k].removed||[]).includes(c))V('NT3-CARDS','carta '+c+' desapareció del mazo '+k,g);
      }
      // 4: reinforcement: ninguna unidad queda en la caja «Turn N» del nuevo turno
      for(const u of Object.values(g.units))if(u.box==='Turn '+g.turn)V('NT4-REINF','unidad '+u.id+' sigue en Turn '+g.turn,g);
      for(const u of Object.values(g.fleets))if(u.area==='Turn '+g.turn)V('NT4-REINF','flota '+u.id+' sigue en Turn '+g.turn,g);
      for(const [id,b] of pre.unitsTurn){}
      // 5: descartes + gastada barajados bajo el mazo; descarte vacío; spent nulo
      const ev=g.events;if(ev.discardPile.length)V('NT5-EVENTS','descarte de eventos no vacío',g);if(ev.spent)V('NT5-EVENTS','carta gastada no recolocada',g);
      const olds=pre.evDraw.slice();const need=[...pre.evDisc,...(pre.evSpent?[pre.evSpent]:[])];
      const nd=ev.draw.slice();
      if(JSON.stringify(nd.slice(0,olds.length))!==JSON.stringify(olds))V('NT5-EVENTS','el mazo previo no quedó encima del barajado',g);
      const rest=nd.slice(olds.length).sort().join(),ned=need.slice().sort().join();
      if(rest!==ned)V('NT5-EVENTS','las cartas bajo el mazo no son descartes+gastada: '+rest+' vs '+ned,g);
      C('nt_checked');
      // 7: marcadores de orden jugados vuelven al cup; planning y pista de acción no se tocan
      for(const f in g.orders){const o=g.orders[f];const po=pre.orders[f];
        if(o.planning!==po.planning)V('NT7-ORDERS','planning '+f+' cambió',g);
        for(const b in o.boxes)if(o.boxes[b]){ // sigue habiendo marcador: sólo vale si estaba en la caja de planning/flip? el libro: «played order markers» vuelven
          V('NT7-ORDERS','marcador '+o.boxes[b]+' sigue en '+f+'.'+b,g);} }
      let playedN=0;for(const f in pre.orders)for(const b in pre.orders[f].boxes)if(pre.orders[f].boxes[b])playedN++;
      if(g.cup.length!==pre.cup+playedN)V('NT7-ORDERS','cup '+pre.cup+'+'+playedN+' != '+g.cup.length,g);
      if(JSON.stringify(g.track)!==JSON.stringify(pre.track))V('NT7-ORDERS','la pista de acción cambió',g);
    }
    // 10.3 / paso 6 del nuevo turno: cuando la fase deja 'newturn' (se reanuda la ronda) se comprueba el ajuste de aéreos
    if(pre.phase==='newturn'&&g.phase!=='newturn'){C('nt_resume');M.airCheck(g,V);}
  };
  // aéreos: el número de unidades aéreas de cada facción en juego debe igualar los símbolos (carta de evento actual, pendiente y caja de descarte vacío)
  M.airCheck=(g,V)=>{
    const ev=DF.geo.cards.events;const find=id=>ev.find(e=>e.id===id);
    const exp={SOV:0,WEST:1,OKH:0,OKW:0}; // la caja de descarte vacío imprime un aéreo occidental (10.3)
    for(const id of [g.events.current,g.events.pending]){const c=id&&find(id);if(!c)continue;
      for(const a of c.air_units||[]){if(a==='soviet')exp.SOV++;else if(a==='west')exp.WEST++;else{const o=(g.events.axisOwner||{})[id];if(o)exp[o]++;else exp.__noOwner=(exp.__noOwner||0)+1;}}}
    C('air_adj');
    const LAND=/^(United Kingdom|Middle East|African|United States)/;
    const have={SOV:0,WEST:0,OKH:0,OKW:0};
    for(const u of Object.values(g.air))if(u.hex||LAND.test(u.box||''))have[u.faction]++;
    for(const f of ['SOV','WEST','OKH','OKW']){
      if(have[f]>exp[f])V('NT6-AIR','sobran aéreos '+f+': '+have[f]+' > '+exp[f],g);
      else if(have[f]<exp[f]){C('air_short_'+f);M.airShort=M.airShort||[];M.airShort.push({step:M.steps,f,have:have[f],exp:exp[f],turn:g.turn,pool:Object.values(g.air).filter(u=>u.faction===f&&!u.hex&&/Force Pool/.test(u.box||'')).length,sb:Object.values(g.air).filter(u=>u.faction===f&&u.box==='Strategic Bombing').length});}
    }
  };
  return M;
}
module.exports={make,WTAB,vpDelta,REC_STEPS,MECH_STEPS};
