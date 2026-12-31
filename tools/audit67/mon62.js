// audit62 — monitores BJ por paso (sobre la API pública del motor: state + pending + notices)
const {build}=require('./geom');const R=require('./retreat');const C=require('./combat');const {lookup}=require('./crt');
function make(DF,opts={}){
  const G=opts.G||build(DF);const rt=R.make(G);
  const mon={G,viol:[],counts:{},skips:{}};const cm=C.make(G);const fl=require('./fleet').make(G);mon.cm=cm;mon.freeN=0;mon.freeKey=null;
  const chk=k=>mon.counts[k]=(mon.counts[k]||0)+1;
  const viol=(id,msg,extra)=>{if(mon.viol.length<400)mon.viol.push({id,msg,step:mon.step,...extra});mon.vc=mon.vc||{};mon.vc[id]=(mon.vc[id]||0)+1;};
  mon.step=0;
  function ctxOf(g){const c=g.combat;const tgt=c.target;
    const att=[c.primary,...(c.flankers||[])].map(i=>g.units[i]);const def=c.defIds.map(i=>g.units[i]).filter(Boolean);
    const partsAt=Object.values(g.partisans||{}).filter(p=>p.hex===tgt);
    const defFac=def.length?def[0].faction:(partsAt[0]?partsAt[0].faction:c.defSide);
    return {F:c.F,tgt,att,def,primary:g.units[c.primary],flankers:(c.flankers||[]).map(i=>g.units[i]),partsDef:partsAt,partsStack:def.length?partsAt.length:0,defSide:defFac};}
  function playedOf(g){const c=g.combat;const out=[];const seen=new Set();
    for(const p of c.played||[]){const k=p.card+'|'+p.faction;if(!seen.has(k)){seen.add(k);out.push({card:p.card,faction:p.faction});}}
    for(const x of c.rxDone||[]){const id=x.play&&x.play.card;if(!id)continue;const k=id+'|'+x.faction;if(!seen.has(k)){seen.add(k);out.push({card:id,faction:x.faction});}}
    for(const t of mon.taken||[]){const k=t.card+'|'+t.faction;if(!seen.has(k)){seen.add(k);out.push({card:t.card,faction:t.faction});}}
    // W2: carta cancelada
    const canc=new Set((c.rxDone||[]).filter(x=>x.cancelled&&x.play&&x.play.card).map(x=>x.play.card));
    mon.canc=mon.canc||new Set();for(const k of canc)mon.canc.add(k);
    return out.filter(p=>!mon.canc.has(p.card));}
  mon.ctxOf=ctxOf;mon.playedOf=playedOf;
  // ---- procedimiento de eventos (10.1) y ajuste de aviones (10.3)
  const EV={};for(const e of G.geo.cards.events)EV[e.id]=e;
  const airCnt=(g,f)=>Object.values(g.air).filter(a=>a.faction===f&&(a.hex||['United Kingdom','Middle East'].includes(a.box))).length;
  const iconCount=(g,f,ids)=>{let n=0;for(const id of ids){if(!id)continue;const e=EV[id];for(const x of e.air_units||[]){if(f==='SOV'&&x==='soviet')n++;if(f==='WEST'&&x==='west')n++;if((f==='OKH'||f==='OKW')&&x==='axis_okh_okw'&&(g.events.axisOwner||{})[id]===f)n++;}}return n;};
  mon.evCheck=(g)=>{ // se llama al volver a la fase normal tras 'events'
    const ev=mon.evPre;if(!ev)return;chk('EVT');const E=g.events;
    const exp=[E.spent,E.current,E.pending];
    // air: 3 cajas
    for(const f of ['SOV','WEST','OKH','OKW']){const n=airCnt(g,f);let want=iconCount(g,f,exp);
      if(g.phase==='round_start'||g.phase==='pick'){if(n!==want&&!(f==='WEST'&&n===want-1&&E.discardPile.length===0))viol('EVT-AIR',f+' aviones en mapa '+n+' != iconos en 3 cajas '+want+' ['+exp+']',{turn:g.turn});else chk('EVT-AIR-OK');}}
    // iniciativa: ningún marcador pendiente al terminar
    for(const f in g.init.markers)if(g.init.markers[f].pending&&(g.phase==='round_start'||g.phase==='pick'))viol('EVT-FLIP',f+' sigue en cara de evento pendiente al acabar el procedimiento');
    mon.evPre=null;};
  mon.before=(g,a)=>{
    if(g.pending&&g.pending.type==='isolated_choice'&&a.t==='decide'&&a.d&&a.d.choice){const x=g.pending.list[g.pending.i];const pos=f=>g.init.markers[f].pos+91*g.init.markers[f].circ;mon.isoPre={id:x.id,faction:x.faction,cost:g.units[x.id].steps*(g.units[x.id].iso||0),choice:a.d.choice,pos:pos(x.faction)};}
    if(g.phase==='events'&&g.events.pending==='E9'){const map=DF.En.getMap();const snap={};   // 10.1/E9: foto ANTES de la acción en la que E9 pasa a evento actual (el motor lo resuelve en ese mismo paso)
      for(const u of Object.values(g.units)){if(!u.hex)continue;let sup;try{sup=DF.R.supplied(g,map,u,{});}catch(e){sup='ERR';}snap[u.id]={iso:u.iso||0,sup,badge:!!(G.def(u)&&(u.back?G.def(u).supplyBack:G.def(u).supplyFront))};}
      mon.e9pre=snap;}
    mon.evPrev={spent:g.events.spent,current:g.events.current,pending:g.events.pending,draw:g.events.draw.slice(0,4),turn:g.turn,discard:g.events.discardPile.length};
    if(g.phase==='events'&&!mon.evPre){mon.evPre={current:g.events.current,pending:g.events.pending,spent:g.events.spent,draw:g.events.draw.slice(0,3),turn:g.turn,replaced:new Set(),hands:Object.fromEntries(Object.entries(g.hands).map(([k,v])=>[k,v.length]))};}
    if(g.pending&&g.pending.type==='react_offer'&&a.t==='decide'&&a.d&&a.d.play===true){const p=g.pending;
      if(p.react==='A16'&&a.d.choice==='take'){(mon.taken=mon.taken||[]).push({card:p.played,faction:p.by});}
      else if(p.react==='A16'){}
      else if(p.react==='W2'){mon.canc=mon.canc||new Set();mon.canc.add(p.played);}}
    if(g.pending&&g.pending.type==='combat_confirm'&&g.combat){try{const ct=ctxOf(g);mon.pm=cm.model(g,ct,playedOf(g),{freeFirst:!!(g.perf&&g.perf.left===3)});mon.pm.allGer=ct.def.length>0&&ct.def.every(G.german);mon.pm.turn=g.turn;mon.pm.F=g.combat.F;}catch(e){mon.pm=null;viol('MODEL-EXC',e.stack.split('\n').slice(0,3).join('|'));}}
    if(!g.combat){mon.canc=new Set();mon.taken=[];}
mon.pb={type:g.pending&&g.pending.type,combat:g.combat?{target:g.combat.target,primary:g.combat.primary,flankers:(g.combat.flankers||[]).slice(),F:g.combat.F}:null};};
  mon.after=(g,a,nots,res)=>{mon.step=res.steps;
    // contador de ataques del orden libre (S30 «primer ataque»)
    const pk=g.perf&&g.perf.op&&g.perf.op.startsWith('free_')?g.perf.op+'|'+g.turn+'|'+g.perf.F:null;if(pk!==mon.freeKey){mon.freeKey=pk;mon.freeN=0;}
    const cr=nots.find(n=>n.type==='combat_roll');
    if(cr&&mon.pm){chk('CB-ROLL');const m=mon.pm;
      if(m.skip){mon.skips[m.skip]=(mon.skips[m.skip]||0)+1;}
      else{const sum=cr.dice[0]+cr.dice[1],mod=sum+m.mod;if(cr.modified!==mod)viol('CB-ROLL','dado modificado motor '+cr.modified+' modelo '+mod);
        const r=lookup(m.diff,mod);let aH=r.a,dH=r.d;if(r.s&&m.F==='SOV')aH=1;if(r.g&&m.allGer&&m.turn<=6)dH=Math.max(0,dH-1);
        if(cr.aHits!==aH||cr.dHits!==dH)viol('CB-HITS','impactos motor '+cr.aHits+'/'+cr.dHits+' modelo '+aH+'/'+dH+' col '+m.diff+' dado '+mod);else chk('CB-HITS-OK');}
      if(pk)mon.freeN++;}
    {const pv=mon.evPrev,E=g.events;
      if(pv&&E.current!==pv.current&&pv.current!==undefined){
        const INPLACE={E11:'E16',E12:'E17'};
        if(pv.pending===null&&INPLACE[pv.current]===E.current&&E.spent===pv.spent){chk('EVT-INPLACE');}   // 10.2: E11/E12 se sustituyen a sí mismas (cartas E16/E17)
        else{chk('EVT-T');
          if(E.spent!==pv.current)viol('EVT-SPENT','spent '+E.spent+' esperado '+pv.current,{pv});
          if(E.current!==pv.pending&&!({E11:'E16',E12:'E17'}[pv.pending]===E.current))viol('EVT-CURRENT','current '+E.current+' esperado '+pv.pending,{pv});
          mon.evPend={prevDraw:pv.draw,turn:pv.turn,discard:pv.discard};}}
      if(mon.evPend&&E.pending&&E.pending!==pv.pending){const ep=mon.evPend;chk('EVT-P');
        // 10.1 paso 5: se revela la carta superior; si trae condición de retirada aplicable en este turno se retira y se revela otra (E4/E7/E13 turno 8). E14 (T7-8) y E15 (T>=5) se sustituyen por E19/E18.
        let seq=ep.prevDraw.slice(),want=null;
        for(const id of seq){if(ep.turn===8&&['E4','E7','E13'].includes(id))continue;want=id;break;}
        if(want==='E14'&&ep.turn>=7)want='E19';if(want==='E15'&&ep.turn>=5)want='E18';
        for(const id of seq){if(id===want||(want==='E19'&&id==='E14')||(want==='E18'&&id==='E15'))break;if(!E.removed.includes(id))viol('EVT-REMOVED','carta '+id+' (retirada en turno 8) no figura en removed',{});}
        if(!ep.prevDraw.length||want===null)chk('EVT-P-EMPTYDRAW');
        else if(E.pending!==want)viol('EVT-PENDING','pendiente '+E.pending+' esperado '+want+' (mazo '+ep.prevDraw+', turno '+ep.turn+')',{});
        mon.evPend=null;}}
    // ---- E9 Suministro (10.2/11): resolución completa ----
    {const E=g.events;
      
      if(mon.e9pre&&(p0=>p0&&p0.type==='isolated_choice'&&p0.i===0)(g.pending)){const p=g.pending;chk('E9');const exp=[];
        for(const id in mon.e9pre){const s=mon.e9pre[id];const u=g.units[id];if(!u)continue;let want;
          if(s.badge||s.sup===true)want=0;else want=s.iso===0?1:3;
          if((u.iso||0)!==want)viol('E9-ISO','unidad '+u.name+' iso '+(u.iso||0)+' esperado '+want+' (antes '+s.iso+', suministro '+s.sup+')',{});else chk('E9-ISO-OK');
          if(want)exp.push(u);}
        const ord={OKH:0,OKW:1,SOV:2,WEST:3};exp.sort((a,b)=>ord[a.faction]-ord[b.faction]);
        const got=p.list.map(x=>x.id);const mine=exp.map(u=>u.id);
        if(JSON.stringify(got.slice().sort())!==JSON.stringify(mine.slice().sort()))viol('E9-LIST','lista motor '+got.length+' modelo '+mine.length,{});
        else{chk('E9-LIST-OK');const fo=p.list.map(x=>ord[x.faction]);if(fo.some((v,i)=>i&&v<fo[i-1]))viol('E9-ORDER','orden de resolución no es OKH,OKW,SOV,WEST',{});}
        for(const x of p.list){const u=g.units[x.id];const lvl=u.iso||0;if(x.steps!==u.steps||x.level!==lvl||x.cost!==u.steps*lvl)viol('E9-COST','coste '+x.cost+' nivel '+x.level+' pasos '+x.steps+' (esperado '+u.steps*lvl+')',{});}
        mon.e9pre=null;}
      if(mon.e9pre&&g.phase!=='events'){ // no hubo ningún aislado
        for(const id in mon.e9pre){const u=g.units[id];if(u&&(mon.e9pre[id].badge||mon.e9pre[id].sup===true)&&(u.iso||0)!==0)viol('E9-ISO','sin aislados pero '+u.name+' iso '+u.iso,{});}mon.e9pre=null;}}
    // elección eliminar/pagar: coste en iniciativa = pasos × nivel
    if(mon.isoPre&&nots){const x=mon.isoPre;const pos=f=>g.init.markers[f].pos+91*g.init.markers[f].circ;
      if(x.choice==='pay'){const d=pos(x.faction)-x.pos;if(d!==x.cost&&!x.cap)viol('E9-PAY','pago '+d+' esperado '+x.cost,{});else chk('E9-PAY-OK');if(!g.units[x.id]||g.units[x.id].steps<=0)viol('E9-PAY-KEPT','unidad eliminada tras pagar',{});}
      if(x.choice==='eliminate'){const u=g.units[x.id];if(u&&u.hex)viol('E9-ELIM','unidad no eliminada',{});else chk('E9-ELIM-OK');}
      mon.isoPre=null;}
    if(mon.evPre&&g.phase!=='events'&&!g.pending)mon.evCheck(g);
    const p=g.pending;if(!p)return;
    if(p.type==='combat_confirm'&&g.combat&&p.preview){chk('CB-PREV');const pm=mon.pmNext=(()=>{try{const ct=ctxOf(g);const r=cm.model(g,ct,playedOf(g),{freeFirst:!!(g.perf&&g.perf.left===3)});return r;}catch(e){viol('MODEL-EXC',e.stack.split('\n').slice(0,3).join('|'));return null;}})();
      if(pm){if(pm.skip){mon.skips[pm.skip]=(mon.skips[pm.skip]||0)+1;}
        else{const pv=p.preview;const bad=[];if(pv.a!==pm.a)bad.push('a '+pv.a+'/'+pm.a);if(pv.d!==pm.d)bad.push('d '+pv.d+'/'+pm.d);if(pv.column!==pm.col)bad.push('col '+pv.column+'/'+pm.col);if(pv.mod!==pm.mod)bad.push('mod '+pv.mod+'/'+pm.mod);
          if(bad.length)viol('CB-PREV','motor/modelo: '+bad.join(' ')+' | played '+JSON.stringify(playedOf(g))+JSON.stringify(pm.parts)+' wx '+g.weather+'->'+pm.wx+' T'+g.turn,{T:g.combat.target,F:g.combat.F});else chk('CB-PREV-OK');}}}
    if(p.type==='advance'&&g.combat){chk('ADV');const c=rt.advanceCands(g,g.combat);const eng=p.options.map(o=>o.id).sort();
      if(c===null)viol('ADV-NOTEMPTY','motor ofrece avance con hex no vacío',{T:g.combat.target});
      else{const my=c.slice().sort();if(JSON.stringify(my)!==JSON.stringify(eng))viol('ADV-OPT','motor '+eng.map(i=>g.units[i].name)+' modelo '+my.map(i=>g.units[i].name),{T:g.combat.target});else chk('ADV-OK');
        if(p.max!==2)viol('ADV-MAX','max '+p.max);}}
    if(mon.pb&&mon.pb.combat&&['retreat','apply_hits'].includes(mon.pb.type)&&(!p||!['advance','retreat','apply_hits','fate_offer','roll_fate','react_offer','air_rebase'].includes(p.type))){
      const pc=mon.pb.combat;const c=rt.advanceCands(g,{target:pc.target,primary:pc.primary,flankers:pc.flankers});chk('ADV-END');
      if(c&&c.length)viol('ADV-MISSING','hex vacío con atacantes que podían avanzar y el motor no ofreció avance: '+c.map(i=>g.units[i].name),{T:pc.target});}
    if(a&&a.d&&a.d.kind==='p2p'&&g.perf){chk('P2P-FLAG');if(!g.perf.p2pStarted)viol('P2P-FLAG','p2p aceptado sin marcar p2pStarted');}
    if(p.type==='redeploy'&&g.perf&&g.perf.active&&g.perf.active.includes('NAVAL')&&g.scenario!=='Overlord'){
      const F=g.perf.F||g.active;const mp=(G.geo.orders.ops[F]||[]).find(o=>o.id===g.perf.op);
      if(mp){chk('FLEET');const p2p=!!g.perf.p2pStarted;const fo=DF.PM.fleetOptions(g,DF.En.getMap());const mine={};
        for(const x of fl.movable(g,F))(mine[x.area]=mine[x.area]||[]).push(x.id);
        const engAreas=fo.map(o=>o.area).sort();
        for(const o of fo){if(o.ids.some(i=>g.fleets[i].faction!==F))chk('OPEN-FLEET-IDEOLOGY');const my=fl.dests(g,F,o.area,mp.mp);const eng=o.dests.map(x=>x.to).sort();
          if(JSON.stringify(my)!==JSON.stringify(eng))viol('FLEET-DESTS','área '+o.area+' MP'+mp.mp+' '+F+' motor '+eng+' modelo '+my,{op:g.perf.op});else chk('FLEET-OK');
          const ids=(mine[o.area]||[]).slice().sort(),eids=o.ids.slice().sort();if(JSON.stringify(ids)!==JSON.stringify(eids))viol('FLEET-IDS','área '+o.area+' flotas motor '+eids.length+' modelo '+ids.length);}
        if(p2p&&fo.length)viol('FLEET-AFTER-P2P','flotas ofrecidas tras iniciar un p2p (7.1: el movimiento naval debe completarse antes)');
        if(!p2p)for(const a in mine)if(!engAreas.includes(a)&&fl.dests(g,F,a,mp.mp).length)viol('FLEET-MISSING','área '+a+' tiene flotas móviles y destinos '+fl.dests(g,F,a,mp.mp)+' pero el motor no la ofrece');}}
    if(p.type==='retreat'&&g.combat&&p.partisanOptions&&Object.keys(p.partisanOptions).length){const T=g.combat.target;
      for(const pid in p.partisanOptions){chk('PRET');const pa=g.partisans[pid];const cty=G.H[T].country;
        // 2.2: cualquier hex adyacente (a pie) del mismo país sin partisano ni unidad Axis; ignora ZOC. Para n>1: se repite el paso alejándose (no se exige alejarse: lectura abierta)
        let fr=new Set([T]);
        for(let k=0;k<p.hexes;k++){const nx=new Set();for(const a of fr)for(const q of G.walk(a,G.beachMap(g))){if(G.H[q].country!==cty)continue;if(Object.values(g.partisans).some(x=>x.hex===q&&x.id!==pid&&x!==pa))continue;if(G.combatUnits(g).some(u=>u.hex===q&&G.ideo(u.faction)==='A'))continue;nx.add(q);}fr=nx;}
        const mine=[...fr].sort(),eng=(p.partisanOptions[pid]||[]).slice().sort();
        if(p.hexes===1&&JSON.stringify(mine)!==JSON.stringify(eng))viol('PRET-OPT','partisano '+pid+' hex '+p.hexes+' motor '+eng+' modelo '+mine,{T});
        else if(p.hexes===1)chk('PRET-OK');else chk('PRET-N'+p.hexes);}}
    if(p.type==='retreat'&&g.combat){chk('RET');
      const T=g.combat.target;const us=G.combatUnits(g).filter(u=>u.hex===T&&G.ideo(u.faction)===G.ideo(p.faction));
      const mine=rt.options(g,T,us,p.hexes);
      for(const u of us){const eng=(p.options[u.id]||[]).slice().sort();const my=mine[u.id]||[];
        if(JSON.stringify(eng)!==JSON.stringify(my)&&!(p.stuck||[]).includes(u.id))viol('RET-OPT','unidad '+u.name+' hex '+p.hexes+' motor '+eng+' modelo '+my+(''),{T,fac:p.faction});
        else chk('RET-OPT-OK');}
    }
  };
  return mon;}
module.exports={make};
