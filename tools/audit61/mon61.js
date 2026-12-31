// audit61 — monitores independientes por paso. Cada violación: viol(id,msg). Se agrupan por id en el informe.
const {build,SZ}=require('./m61');
const {lookup}=require('./crt61');
const {ORD,GEN}=require('./ord61');
const CAL={1:['snow','snow','snow'],2:['fair','mud','fair'],3:['fair','fair','mud'],4:['snow','snow','snow'],5:['fair','mud','fair'],6:['fair','fair','mud'],7:['snow','snow','snow'],8:['fair','fair',null]};
const per=p=>p>=61?3:p>=31?2:1;
const A=m=>m.circ*SZ+m.pos;
const label={S:'SOV',W:'WEST',A:'AXIS'};
const AREAS=['United Kingdom','United States','African Colonies','Middle East'];

function makeMonitor(DF,{only=null}={}){
  const M=build(DF);const {geo}=M;const map=M.map;const CL=DF.CL;
  const mon={name:'m61',M,counts:{},viol:[],checks:{}};
  M.elite=u=>!!M.def(u).elite&&!(u.back&&M.def(u).typeBack==='fortress');M.consc=u=>!!M.def(u).conscript&&!(u.back&&M.def(u).typeBack==='fortress');
  const chk=id=>{mon.checks[id]=(mon.checks[id]||0)+1;};
  let ctx=null;
  const viol=(id,msg,extra)=>{const k=id;mon.counts[k]=(mon.counts[k]||0)+1;if(mon.counts[k]<=6)mon.viol.push({id,msg,game:ctx&&ctx.tag,step:ctx&&ctx.step,...(extra||{})});};
  let prev=null;let before=null;
  const objHexes=Object.keys(geo.hexes).filter(h=>geo.hexes[h].objective);
  const owner=(g,h)=>(g.objectives||{})[h]||'AXIS';
  const snap=g=>({vp:g.vp,obj:Object.assign({},g.objectives||{}),weather:g.weather,turn:g.turn,wpos:{...g.init.weather},mk:JSON.parse(JSON.stringify(g.init.markers)),
      units:Object.fromEntries(Object.values(g.units).map(u=>[u.id,{hex:u.hex,box:u.box,steps:u.steps,back:u.back,iso:u.iso}])),track:g.track.slice(),over:g.over,
      cc:Object.assign({},g.cityControl)});

  // ---------- STACK (A.1) ----------
  function stack(g){
    const by={};const adrop=new Set(M.mapUnits(g).filter(u=>M.type(u)==='airdrop').map(u=>u.hex));for(const u of M.mapUnits(g)){(by[u.hex]=by[u.hex]||[]).push(u);}
    const beachHexes=new Set((g.beach&&g.beach.markers||[]).filter(b=>b.status==='map'&&b.hex).map(b=>b.hex));
    chk('STACK');const mulb=new Set((g.beach&&g.beach.markers||[]).filter(b=>b.status==='map'&&b.mulberry).map(b=>b.hex));
    for(const h in by){const us=by[h];const hx=map.hexes[h];
      if(!hx){viol('STACK-HEX','unidad en hex inexistente '+h);continue;}
      if(hx.kind==='oop'||hx.kind==='none'){viol('STACK-OOP','unidad en hex fuera de juego '+h);}
      const ids=new Set(us.map(u=>M.ideo(u.faction)));
      if(ids.size>1&&!adrop.has(h))viol('STACK-MIXED','unidades de ideologías distintas en '+h+': '+us.map(u=>u.faction+':'+u.name).join(','));
      if(h!=='1234'){ // Oriente Medio es un área sin límite
        if(us.length>2&&!adrop.has(h))viol('STACK-COUNT','>2 unidades en '+h+': '+us.map(u=>u.name).join(','));
        const pips=us.reduce((t,u)=>t+u.steps,0);const lim=(beachHexes.has(h)&&!mulb.has(h))?4:6;
        if(pips>lim&&!adrop.has(h))viol('STACK-PIPS',pips+'>'+lim+' pips en '+h+': '+us.map(u=>u.name+'('+u.steps+')').join(','));}
      if(hx.kind==='sea'&&!beachHexes.has(h))viol('STACK-SEA','unidad en hex de mar sin cabeza de playa '+h);
      if(hx.kind==='land'){}
    }
    const pc={};for(const p of Object.values(g.partisans)){if(p.hex){pc[p.hex]=(pc[p.hex]||0)+1;if(!M.isLand(p.hex))viol('STACK-PART-LAND','partisano fuera de tierra '+p.hex);}}
    for(const h in pc)if(pc[h]>1)viol('STACK-PART','>1 partisano en '+h);
    const ac={};for(const a of Object.values(g.air)){if(a.hex){(ac[a.hex]=ac[a.hex]||[]).push(a);}}
    for(const h in ac){const hx=map.hexes[h];if(ac[h].length>1)viol('STACK-AIR','>1 aéreo en '+h);
      const bmk=((g.beach&&g.beach.markers)||[]).find(b=>b.status==='map'&&b.hex===h);
      if(bmk&&!bmk.mulberry)viol('AIR-BEACHHEAD','aéreo en cabeza de playa (2.4.2 prohíbe aéreos) '+h);
      else if(hx&&!bmk&&!(hx.city||hx.port||railHex(h)||h==='1234'))viol('STACK-AIR-SITE','aéreo en hex sin ciudad/ferrocarril '+h);
      // aéreo con ideología distinta solo (ideología amiga) — «alone or with units of the same ideology»
      const us=by[h]||[];const ai=M.ideo(ac[h][0].faction);if(us.some(u=>M.ideo(u.faction)!==ai))viol('STACK-AIR-MIX','aéreo con unidades de otra ideología en '+h);}
  }
  const railCache={};
  function railHex(h){if(railCache[h]!==undefined)return railCache[h];let r=false;for(const o of M.nb[h]||[]){const s=M.side(h,o);if(s&&s.rail){r=true;break;}}railCache[h]=r;return r;}
  // 2.3.2 REBASE: aéreo solo (sin unidad de combate amiga) en ZOC de unidad de combate enemiga
  function airRebase(g,afterStable){
    chk('AIRREBASE');const zc={};
    for(const a of Object.values(g.air)){if(!a.hex||!M.landLike(a.hex,M.beachMap(g)))continue;const me=M.ideo(a.faction);
      const friendly=M.at(g,a.hex).some(u=>M.ideo(u.faction)===me);if(friendly)continue;
      const ez=zc[me]||(zc[me]=new Set([].concat(...M.enemyIdeos(a.faction).map(i=>[...M.zocHexes(g,i)]))));
      if(ez.has(a.hex))viol('AIR-ZOC','aéreo solo en ZOC enemiga sin rebase en '+a.hex+' ('+a.faction+')');}
  }

  // ---------- CTRL / OBJ / VP / END ----------
  function ctrl(g){
    chk('CTRL');
    for(const h of Object.keys(geo.hexes)){const x=geo.hexes[h];if(!(x.city||x.port))continue;if(x.kind!=='land')continue;
      const us=M.at(g,h);if(!us.length)continue;const i=M.ideo(us[0].faction);
      const c=g.cityControl[h];if(c===undefined){continue;}
      if(c!==label[i])viol('CTRL-OCC','ciudad '+h+' con unidades '+label[i]+' pero control '+c);
    }
    for(const h of objHexes){const x=geo.hexes[h];let exp;const us=M.at(g,h);const parts=Object.values(g.partisans).filter(p=>p.hex===h);
      const c=g.cityControl[h]||'AXIS';exp=c;
      if(!us.length&&parts.length===1)exp=label[M.ideo(parts[0].faction)];
      const act=owner(g,h);
      if(exp!==act)viol('OBJ-OWNER','objetivo '+x.objective+' '+h+': esperado '+exp+' motor '+act+' (control '+c+', unidades '+us.length+', partisanos '+parts.length+')');}
    // SW objetivos: Occidente si la casilla está en su zona de ventaja
    for(const t of ['malta','atlantic','bombing']){const s=g.sw[t];const wb=geo.sw[t].westBoxes;const west=s.box>=wb[0]&&s.box<=wb[1]||s.inactive;
      const act=(g.objectives||{})['SW_'+t];if((act==='WEST')!==!!west)viol('OBJ-SW','objetivo SW '+t+' casilla '+s.box+' esperado '+(west?'WEST':'AXIS')+' motor '+act);}
  }
  const owners=(g)=>{const o={};for(const h of objHexes)o[h]=owner(g,h);for(const t of ['malta','atlantic','bombing'])o['SW_'+t]=(g.objectives||{})['SW_'+t]||'AXIS';return o;};
  function vpDelta(prevS,g,nots,a){
    chk('VP');
    const o0=prevS.ownersObj,o1=owners(g);let d=0;const ch=[];
    for(const h in o1){const f=o0[h],t=o1[h];if(f===t)continue;ch.push(h+':'+f+'>'+t);
      if(f==='AXIS'&&t==='SOV')d+=1;else if(f==='AXIS'&&t==='WEST')d-=1;else if(f==='SOV'&&t==='AXIS')d-=1;else if(f==='WEST'&&t==='AXIS')d+=1;else if(f==='SOV'&&t==='WEST')d-=2;else if(f==='WEST'&&t==='SOV')d+=2;}
    for(const n of nots)if(n.type==='vp')d+=(n.side==='SOV'?1:-1)*n.n;
    const act=g.vp-prevS.vp;
    const clip=Math.abs(g.vp)>=10||Math.abs(prevS.vp)>=10;
    const evt=nots.some(n=>/vp|event|card/i.test(n.type))||a.t==='resolveEvent'||(a.t==='decide'&&prevS.pendingType&&/^sit_|react|reinforce/.test(prevS.pendingType));
    if(act!==d&&!clip)viol('VP-DELTA','Δvp motor '+act+' esperado '+d+' (cambios: '+ch.slice(0,6).join(' ')+') acción '+a.t+(a.d?':'+prevS.pendingType:''),{evt});
  }
  function over(g){
    chk('END');
    const o=owners(g);const need=objHexes.filter(h=>geo.hexes[h].objective!=='Oslo');
    const allNon=need.every(h=>o[h]!=='AXIS');
    const w=g.init.weather;const t8p3=g.turn===8&&w.pos>=61&&A(w)>=0;
    let exp=null;
    if(g.vp>=10||g.vp<=-10)exp='vp10';
    else if(allNon)exp='surrender';
    if(!exp&&g.over&&!['turn8_period3'].includes(g.over.reason)&&!['vp10','surrender'].includes(g.over.reason)){mon._reasons=mon._reasons||{};mon._reasons[g.over.reason]=(mon._reasons[g.over.reason]||0)+1;}
    if(exp&&!g.over)viol('END-MISSED','condición de fin '+exp+' (vp '+g.vp+') y la partida sigue');
    if(g.over){const r=g.over.reason;
      if(r==='vp10'&&Math.abs(g.vp)<10)viol('END-VP10-FALSE','vp10 con vp '+g.vp);
      if(r==='vp10'){const win=g.vp>0?'SOV':'WEST';if(g.over.winner!==win)viol('END-WINNER','vp10: ganador '+g.over.winner+' esperado '+win);}
      if(r==='surrender'){ if(!allNon)viol('END-SURR-FALSE','rendición sin todos los objetivos');
        let win=g.vp>0?'SOV':g.vp<0?'WEST':null;if(!win)win=o['3420']==='SOV'?'SOV':o['3420']==='WEST'?'WEST':null;if(win&&g.over.winner!==win)viol('END-WINNER','rendición: ganador '+g.over.winner+' esperado '+win);}
      if(r==='turn8_period3'){if(!(g.turn===8&&w.pos>=61))viol('END-T8-FALSE','fin T8P3 con turno '+g.turn+' pos '+w.pos);
        let win=g.vp>0?'SOV':g.vp<0?'WEST':(o['3420']==='SOV'?'SOV':o['3420']==='WEST'?'WEST':null);
        if(win&&g.over.winner!==win)viol('END-WINNER','T8P3: ganador '+g.over.winner+' esperado '+win+' (vp '+g.vp+', Berlín '+o['3420']+')',{tie:g.vp===0});
      }}
    else if(g.turn===8&&w.pos>=61&&!exp)viol('END-T8-MISSED','turno 8 con clima en periodo 3 (pos '+w.pos+') y la partida sigue');
  }

  // ---------- WEATHER / NEW TURN ----------
  function weatherEval(g,w){
    chk('WX');
    const F=w.F;const wb=w.wb,mk=w.mk[F];
    const wr=w.rolls;
    const ahead=A(wb)>A(mk);
    if(ahead){if(wr.length)viol('WX-ROLL-AHEAD','tirada de clima con el marcador de clima por delante');
      if(A(g.init.weather)!==A(wb))viol('WX-MOVED-AHEAD','el clima se movió estando por delante');return;}
    if(!wr.length){viol('WX-NOROLL','no hubo tirada de clima y el clima no va por delante');return;}
    const last=wr[wr.length-1];const roll=last.roll;
    if(last.dice&&last.dice[0]+last.dice[1]!==roll)viol('WX-DICE','roll != suma de dados');
    if(roll<2||roll>12)viol('WX-RANGE','tirada de clima fuera de 2..12: '+roll);
    const lead=Math.max(...Object.values(w.mk).map(A));
    const start=A(mk);const exp=Math.min(start+roll,lead);
    const got=A(g.init.weather);
    if(got!==exp)viol('WX-POS','posición clima '+got+' esperada '+exp+' (marcador '+F+' '+start+' + '+roll+', tope '+lead+')',{wb:A(wb)});
    const turnUp=g.turn>w.turn;
    const crossedExp=Math.floor((exp-1)/SZ)>Math.floor((A(wb)-1)/SZ);
    if(crossedExp!==turnUp&&!(g.over))viol('WX-NEWTURN','nuevo turno motor '+turnUp+' esperado '+crossedExp+' (clima '+A(wb)+'→'+exp+')');
  }
  function calendar(g){
    chk('WXCAL');
    const w=g.init.weather;const pp=per(w.pos);const e=(CAL[g.turn]||[])[pp-1];
    if(g.over)return;
    if(e&&g.weather!==e){ // los efectos de cartas S12 son por combate, no cambian g.weather
      viol('WX-CAL','clima '+g.weather+' esperado '+e+' (turno '+g.turn+' periodo '+pp+')');}
  }

  // ---------- INICIATIVA (5, 6 pasos 3-4) ----------
  const prefix=(m)=>m.split('_')[0];
  function selectable(g,F,m){ // marcador de la pista seleccionable (jugable) por F (6 paso 4 + 7.12)
    const own=F==='SOV'?'sov':F==='WEST'?'wst':F==='OKW'?'okw':'okh';const o=g.orders[F];const B=o.boxes;
    const free=k=>k in B&&!B[k];
    if(m.startsWith('ax_')){if(F==='SOV'||F==='WEST')return false;
      const kind=m.split('_')[1];if(!free(kind))return false;if(o.planning&&String(o.planning).startsWith('ax_'+kind))return false;return true;}
    if(!m.startsWith(own+'_'))return false;
    const tail=m.slice(4);
    if(/^rm\d$/.test(tail)){return ['recruit','recruit1','recruit2','mech1','mech2','mechanize'].some(free);}
    if(tail==='pw')return free('pw');if(tail==='hq')return free('hq');
    return free(m)||((F==='WEST'||F==='OKW')&&free('sw')&&/^(r\d|ra|ar|a\d.*)$/.test(tail));} // operaciones: su caja vacía, o la caja de Guerra Estratégica vacía (marcador volteado, 7.x «Strategic Warfare»)
  function aheadCount(g,F,list){ // 6 paso 4: solo marcadores que la facción puede jugar realmente; dos del mismo tipo Axis general cuentan una vez
    let n=0;const seenAx=new Set();
    for(const m of list){if(!m||!selectable(g,F,m))continue;if(m.startsWith('ax_')){const k=m.split('_')[1];if(seenAx.has(k))continue;seenAx.add(k);}n++;}
    return n;}

  // ---------- NAVAL (9.1 interceptación, 9.2 ataque marítimo) ----------
  const ideoN=f=>f==='SOV'?'S':f==='WEST'?'W':'A';
  const medAreas=new Set(geo.sw.malta.areas),atlAreas=new Set(geo.sw.atlantic.areas);
  function seaStrength(g,area,side){ // side: 'A','W','S'; fuerzas = suma de fuerzas impresas de flotas LISTAS en el área
    let s=0,air=false;
    for(const f of Object.values(g.fleets)){if(f.area!==area||!f.ready||f.sunk)continue;if(ideoN(f.faction)!==side)continue;const d=geo.fleetDefs[f.gpid];s+=d.strength;if(d.intrinsicAir)air=true;}
    if(side==='W'&&s>0){ if(air&&g.weather==='fair')s+=1; if(medAreas.has(area))s+=geo.sw.malta.mods[g.sw.malta.box]; if(atlAreas.has(area))s+=geo.sw.atlantic.mods[g.sw.atlantic.box]; }
    return s;}
  let lastDiff=null;
  function seaCheck(g,nots,a){
    for(const n of nots){
      if(n.type==='interception'){chk('SEA-INTERCEPT');
        const m=ideoN(n.mover);const enemy=m==='A'?['W','S']:['A'];
        const D=seaStrength(g,n.area,m);const I=enemy.reduce((t,x)=>t+seaStrength(g,n.area,x),0);
        const movedFleet=(a&&a.t==='decide'&&a.d&&a.d.kind==='fleet'); // las flotas que se mueven ya están en el área: se comparan con el estado posterior
        const exp=I-D;lastDiff=exp;
        if(g.scenario==='Overlord')viol('SEA-OVERLORD','interceptación en Overlord (rb 14 la elimina)');
        else if(n.diff!==exp)viol('SEA-DIFF','interceptación '+n.area+' ('+n.mover+'): diferencia motor '+n.diff+' esperada '+exp+' (interceptor '+I+' defensor '+D+')'+(movedFleet?' [movimiento de flota]':''));
        if(n.pays!==Math.max(0,exp))viol('SEA-PAYS','interceptación paga motor '+n.pays+' esperado '+Math.max(0,exp));}
      if(n.type==='sea_attack'){chk('SEA-ATTACK');
        if(n.total!==n.dice[0]+n.dice[1]+n.mod)viol('SEA-TOTAL','ataque naval total '+n.total+' != dados '+n.dice+' + mod '+n.mod);
        const r=n.total;const eh=r<=4?0:r<=9?1:r<=14?2:3,ei=r<=4?1:0;
        if((n.res.hits||0)!==eh||(n.res.interdictInterceptor||0)!==ei)viol('SEA-RES','ataque naval '+r+': motor '+JSON.stringify(n.res)+' esperado hits '+eh+' interdicción '+ei);
        if(lastDiff!==null){const base=lastDiff;const extra=n.mod-base;if(extra<0||extra>2)viol('SEA-MOD','ataque naval mod '+n.mod+' vs diferencia '+base+' (+1 pasos>2, +1 evento): extra '+extra);}}}
  }
  function initiative(prevS,g,nots,a,prevG){
    const F=prevS.active;const d=A(g.init.markers[F])-A(prevS.mk[F]);let exp=null;
    if(a.t==='pick'){const base=a.box==='hq'?0:baseCost(F,a.box,prevG);const ahead=aheadCount(prevG,F,prevS.track.slice(0,a.idx));exp=base+ahead;chk('INIT');
      if(base===undefined)return viol('INIT-BOX','caja desconocida '+a.box);}
    else if(a.t==='toPlanning'){const ahead=aheadCount(prevG,F,prevS.track.slice(0,a.idx));exp=GEN.planning+ahead;chk('INIT');}
    else if(a.t==='pickPlanning'){exp=a.box==='hq'?0:baseCost(F,a.box,prevG);chk('INIT');}
    else if(a.t==='reseed'){exp=GEN.reseed;chk('INIT');}
    else if(a.t==='hqChoose'){exp=baseCost(F,a.box,prevG);chk('INIT');}
    if(exp===null)return;
    if(exp!==undefined&&d!==exp)viol('INIT-COST','coste de iniciativa de '+F+' '+a.t+' '+(a.box||'')+': motor '+d+' esperado '+exp,{a:JSON.stringify(a).slice(0,120)});
    if(a.cost!==undefined&&a.t!=='hqChoose'&&exp!==undefined&&a.cost!==exp)viol('INIT-OFFER','coste ofrecido '+a.cost+' esperado '+exp+' ('+a.t+' '+a.box+')');
  }
  function baseCost(F,box,g){
    const o=ORD[F];if(o&&o[box])return o[box].c;
    if(box==='recruit'||box==='recruit1'||box==='recruit2')return GEN.recruit[F];
    if(box==='mechanize'||box==='mech1'||box==='mech2')return GEN.mechanize[F];
    if(box==='sw'||box==='sw1'||box==='sw2'||box==='sw3')return GEN.sw[F];
    if(box==='pw')return GEN.pw[F];
    if(box==='matshort')return GEN.matshort;if(box==='cmdfail')return GEN.cmdfail;
    return undefined;}

  // ---------- COMBATE (8) ----------
  function evBonus(g,F){ // dado +1 si carta de evento visible da bono al facción atacante
    let n=0;for(const k of ['spent','current','pending']){const e=g.events[k];if(!e)continue;const c=(geo.cards.events||[]).find(x=>x.id===e);if(!c)continue;const pm=c.persistent_die_mod;if(!pm)continue;
      const fs=pm.factions.map(x=>x.toUpperCase().replace('WEST','WEST').replace('SOVIET','SOV'));
      if(fs.includes(F))n+=pm.value;}
    return n;}
  function airInRange(g,fac,target){
    let n=0,e=0,unk=false;for(const a of Object.values(g.air)){if(a.faction!==fac)continue;let h=a.hex;let d;
      if(h)d=M.dist(h,target);else if(a.box==='United Kingdom'){unk=true;continue;}
      else if(a.box==='Middle East')d=1+Math.min(M.dist('1233',target),M.dist('1133',target));else continue;
      if(d<=(a.elite?5:4)){n++;if(a.elite)e++;}}
    return {n,e,unk};}
  const ukBeach=new Set(['1903','1908','1911','1916','2217','1918','2020','2022','2027','2321']); // placeholder, refinado en comb: playas del Reino Unido
  function wxHex(g,h){return /^(Egypt|Libya)/.test((M.hex(h)||{}).country||'')?'fair':g.weather;}
  function combatModel(g,pending){
    const c=g.combat;const F=c.F;const tgt=c.target;const hx=map.hexes[tgt];
    const att=[c.primary,...c.flankers].map(i=>g.units[i]);const prim=g.units[c.primary];
    const def=c.defIds.map(i=>g.units[i]);const stacked=[...new Set([...(c.stackedPartisans||[]),...(c.defPartisans||[])])];const partsDef=stacked.map(i=>g.partisans[i]);
    const wx=c.ctx.weatherOverride||wxHex(g,tgt);
    const out={skip:null};
    if((c.ranged||[]).length)out.skip='ranged';
    const played=[...(c.played||[])];for(const x of (c.rxDone||[])){const cid=x.play&&x.play.card;if(cid&&!played.some(p=>p.card===cid&&p.faction===x.faction))played.push({card:cid,faction:x.faction});}
    // W2 (Cancel that card's effects): una carta jugada y cancelada por una reacción no tiene efecto
    for(const x of (mon._rx||[]))if(!played.some(p=>p.card===x.card&&p.faction===x.faction))played.push({card:x.card,faction:x.faction}); // A16: la carta jugada surte efecto y pasa a la mano del otro Eje
    const canc=new Set([...(mon._canc||[]),...(c.rxDone||[]).filter(x=>x.cancelled&&x.play&&x.play.card).map(x=>x.play.card+'|'+x.faction)]);
    for(let i=played.length-1;i>=0;i--)if(canc.has(played[i].card+'|'+played[i].faction))played.splice(i,1);
    // cartas: solo HQ y combat_drm simples; el resto se omite (NOVERIF)
    let hqA=0,hqD=0,drmA=0,drmD=0;
    for(const pl of played){const cd=[...geo.cards.axis,...geo.cards.soviet,...geo.cards.west].find(x=>x.id===pl.card);if(!cd){out.skip='card?';continue;}
      const atk=pl.faction===F||(M.ideo(pl.faction)===M.ideo(F));
      if(cd.card_type==='hq'){const v=hqVariant(cd,pl,g,c,att,def,atk,tgt);if(v===null){out.skip='hq:'+cd.id;continue;}if(atk){hqA+=v.s;drmA+=v.d;}else{hqD+=v.s;drmD+=v.d;}}
      else if(cd.card_type==='combat'){const v=combatCard(cd,g,c,att,def,atk,wx);if(v===null){out.skip='cc:'+cd.id;continue;}if(atk)drmA+=v;else drmD+=v;}
      else out.skip='card:'+cd.id;}
    // ---- fuerza atacante ----
    const isSovAtt=F==='SOV';
    let a=prim.steps+hqA;
    a+=c.flankers.length;
    const opId=g.perf&&g.perf.op;const act=(g.perf&&g.perf.active)||[];
    let shockOrder=act.includes('SHOCK');let freeDrm=0;
    if(opId&&opId.startsWith('free_')){const cid=opId.slice(5);const fs=wx==='fair'||wx==='snow';
      if(cid==='S3'){shockOrder=true;if(fs)freeDrm=2;}else if(cid==='S25'){shockOrder=true;if(fs)freeDrm=1;}
      else if(cid==='S30'){shockOrder=true;if(fs)out.skip='free:S30-first';}
      else if(cid==='W12'){if(wx==='fair')freeDrm=2;}else if(cid==='W21'){if(wx==='fair')freeDrm=1;}
      else if(cid==='A23'){if(wx==='fair'&&att.some(u=>M.cat(u)==='arm'))freeDrm=2;}
      else out.skip='free:'+cid;}
    for(const u of att){if(M.type(u)==='shock'&&shockOrder&&F==='SOV')a+=1;}
    for(const u of att){if(M.cat(u)==='arm'){if(wx==='snow')a+=1;else if(wx==='fair')a+=M.german(u)?2:1;}}
    const airA=airInRange(g,facOf(F),tgt),airD=airInRange(g,c.defSide,tgt);
    if(airA.unk||airD.unk)out.skip='ukair';
    let eliteA=att.filter(M.elite).length+airA.e+att.filter(u=>M.type(u)==='airdrop').length*0;
    const airdropMarkerAtt=(g.airdrops&&0)||0;
    let eliteD=def.filter(M.elite).length+airD.e;
    // marcador de airdrop de atacante occidental en el hex atacado: no modelado salvo conteo 0
    if(eliteA>eliteD)a+=1;
    const conA=att.filter(M.consc).length,conD=def.filter(M.consc).length;if(conA>conD)a-=1;
    if(att.some(u=>M.german(u)||u.faction==='WEST'))a+=1;
    // ---- fuerza defensor ----
    let d=def.reduce((t,u)=>t+u.steps,0)+hqD;
    if(!def.length&&partsDef.length)d=1+hqD;
    if(eliteD>eliteA)d+=1;
    if(conD>conA)d-=1;
    if(def.some(u=>M.german(u)||u.faction==='WEST'))d+=1;
    const loneP=!def.length&&partsDef.length>0;
    const partStack=def.length>0&&def.some(u=>M.ideo(u.faction)==='A')&&((stacked||[]).length>0||partsDef.length>0);
    const beachHead=(g.beach.markers||[]).find(b=>b.status==='map'&&b.hex===tgt);
    let tmod=0;const city=beachHead?!!beachHead.mulberry:!!(hx.city||hx.port);
    if(city)tmod+=1;
    if(hx.terrain==='hills'||hx.terrain==='forest')tmod+=2;else if(hx.terrain==='mountains'||hx.terrain==='swamp')tmod+=3;
    // hexside: todos los atacantes cruzan agua
    let wmod=0;const sides=att.map(u=>M.side(u.hex,tgt));
    if(sides.every(s=>s&&(s.river||s.beach||s.strait))){wmod=Math.max(...sides.map(s=>s.strait?3:s.beach?2:1));}
    if(partStack){tmod=0;wmod=0;}
    d+=tmod+wmod;
    out.a=a;out.d=d;out.diff=a-d;out.col=Math.max(-4,Math.min(8,a-d));
    // ---- dado ----
    let mod=drmA+freeDrm;
    mod+=evBonus(g,F);
    if(def.some(u=>M.type(u)==='fortress'))mod-=2;
    mod+=wx==='snow'?-2:wx==='mud'?-3:0;
    // superioridad aérea
    let sup=0;if(airA.n>airD.n||(airA.n===airD.n&&airA.e>airD.e))sup=1;else if(airD.n>airA.n||(airA.n===airD.n&&airD.e>airA.e))sup=-1;
    if(wx==='fair')mod+=sup*2;else if(wx==='snow')mod+=sup*1;
    if(loneP&&sup===-1){mod-= (wx==='fair'?-2:wx==='snow'?-1:0);}
    // airdrop
    if(def.some(u=>M.type(u)==='airdrop'))mod+=2;
    // aislamiento
    const iso=(us)=>{const l=us.map(u=>u.iso||0);return l.some(x=>x===3)?3:l.some(x=>x===1)?1:0;};
    const iD=iso(def),iA=iso(att);if(iD===3)mod+=3;else if(iD===1)mod+=1;if(iA===3)mod-=3;else if(iA===1)mod-=1;
    mod-=drmD;
    out.mod=mod;out.sup=sup;out.airA=airA;out.airD=airD;
    out.parts={city,tmod,wmod,partStack,eliteA,eliteD,wx,hexT:hx.terrain,hexC:hx.city,hexP:hx.port,att:att.map(u=>u.name+'/'+u.steps+(u.back?'b':'')+'@'+u.hex),def:def.map(u=>u.name+'/'+u.steps+(u.back?'b':'')),dp:partsDef.length,stk:stacked.length,airA:airA.n+'/'+airA.e,airD:airD.n+'/'+airD.e,hq:[hqA,hqD],drm:[drmA,drmD],played:played.map(p=>p.card),perf:g.perf&&{op:g.perf.op,kind:g.perf.kind,act:g.perf.active},ev:g.events,F};
    return out;
  }
  function facOf(F){return F;}
  function hqVariant(cd,pl,g,c,att,def,atk,tgt){
    const vs=cd.effects[0].args.variants;const units=atk?att:def;const hx=map.hexes[tgt];const turn=g.turn;
    // elige la variante según el texto del dato de la carta; solo variantes sin ambigüedad
    const nat=u=>M.def(u).nation;
    const pick=(v)=>{const s=v.cond.toLowerCase();
      if(s==='always'||s==='otherwise')return true;
      const rng=/turns? (\d)-(\d)/.exec(s);const inT=rng?(turn>=+rng[1]&&turn<=+rng[2]):true;
      if(s.startsWith('participating unit is okw'))return units.some(u=>u.faction==='OKW');
      if(s.startsWith('participating unit is okh'))return units.some(u=>u.faction==='OKH')&&inT;
      if(s.startsWith('participating unit is british or canadian'))return units.some(u=>nat(u)==='UK'||nat(u)==='CA');
      if(s.startsWith('participating unit is american armored'))return units.some(u=>nat(u)==='US'&&M.cat(u)==='arm');
      if(s.startsWith('participating unit is american or french'))return units.some(u=>nat(u)==='US'||nat(u)==='FR');
      if(s.startsWith('defending hex is in italy'))return (hx.country||'').startsWith('Italy');
      if(s.startsWith('game turn'))return inT;
      return undefined;};
    for(const v of vs){const r=pick(v);if(r===undefined)return null;if(r&&v.cond!=='otherwise')return {s:v.strength,d:Math.abs(v.drm)};}
    const o=vs.find(v=>v.cond==='otherwise');if(o)return {s:o.strength,d:o.drm};return null;}
  function combatCard(cd,g,c,att,def,atk,wx){
    const e=cd.effects[0];if(cd.effects.length!==1)return null;
    if(e.op==='combat_drm'){const a=e.args;const cond=(a.condition||'').toLowerCase();
      const units=atk?att:def;const nat=u=>M.def(u).nation;
      // condición simple por texto
      let ok;
      if(cond==='your german unit participates')ok=units.some(M.german);
      else if(cond==='your axis unit participates')ok=units.some(u=>M.ideo(u.faction)==='A');
      else if(cond==='soviet unit participates'||cond==='attacking, soviet unit')ok=units.some(u=>u.faction==='SOV')&&(cond.startsWith('attacking')?atk:true);
      else if(cond==='western unit participates')ok=units.some(u=>u.faction==='WEST');
      else if(cond.startsWith('american or french unit'))ok=units.some(u=>nat(u)==='US'||nat(u)==='FR');
      else if(cond.startsWith('canadian, commonwealth'))ok=units.some(u=>['CA','UK','NZ'].includes(nat(u)));
      else return null;
      if(!ok)return 0;
      const v=a.by_weather?a.by_weather[wx]:a.value;return v;}
    return null;}

  function combatPreview(g,a,prevG,nots){
    const p=g.pending;if(!p||p.type!=='combat_confirm')return;
    const mdl=combatModel(g,p);chk('COMBAT-PREVIEW');
    if(mdl.skip){mon.skipped=mon.skipped||{};mon.skipped[mdl.skip]=(mon.skipped[mdl.skip]||0)+1;return;}
    chk('COMBAT-PREVIEW-OK');
    const pv=p.preview;
    if(pv.a!==mdl.a)viol('CB-A','fuerza atacante motor '+pv.a+' esperada '+mdl.a,{t:p.target,parts:mdl.parts});
    if(pv.d!==mdl.d)viol('CB-D','fuerza defensora motor '+pv.d+' esperada '+mdl.d,{t:p.target,parts:mdl.parts});
    if(pv.column!==mdl.col)viol('CB-COL','columna motor '+pv.column+' esperada '+mdl.col);
    if(pv.mod!==mdl.mod)viol('CB-MOD','modificador motor '+pv.mod+' esperado '+mdl.mod+' (clima '+g.weather+', aire '+mdl.sup+')',{t:p.target,parts:mdl.parts});
    // guardar para el chequeo de la tirada
    mon._pend={mdl,turn:g.turn,defGerman:null};
  }
  function combatRoll(prevG,g,nots,a){
    const cr=nots.find(n=>n.type==='combat_roll');if(!cr)return;
    const pc=prevG.combat;if(!pc)return;
    chk('COMBAT-ROLL');
    const mdlg=combatModelFromPrev(prevG);if(!mdlg||mdlg.skip)return;
    const sum=cr.dice[0]+cr.dice[1];const modified=sum+mdlg.mod;
    if(cr.modified!==modified)viol('CB-ROLL','tirada modificada motor '+cr.modified+' esperada '+modified+' ('+sum+'+'+mdlg.mod+')');
    if(cr.column!==mdlg.col)viol('CB-ROLLCOL','columna de la tirada motor '+cr.column+' esperada '+mdlg.col);
    const r=lookup(mdlg.diff,modified);
    let aH=r.a,dH=r.d;
    if(r.s&&prevG.combat.F==='SOV')aH=1;
    if(r.g&&prevG.combat.allGer&&prevG.turn<=6)dH-=1;
    if(cr.aHits!==aH||cr.dHits!==dH)viol('CB-HITS','impactos motor '+cr.aHits+'/'+cr.dHits+' esperados '+aH+'/'+dH+' (col '+mdlg.diff+', dado '+modified+', '+JSON.stringify(r)+')');
  }
  function combatModelFromPrev(prevG){return mon._pendModel;}

  // ---------- interfaz de arnés ----------
  mon.start=(g,res)=>{ctx={tag:res.scenario+':'+res.seed,step:0};prev=snap(g);prev.ownersObj=owners(g);prev.active=g.active;prev.pendingType=g.pending&&g.pending.type;mon._pendModel=null;};
  mon.before=(g,a)=>{before={orders:JSON.parse(JSON.stringify(g.orders)),turn:g.turn,combat:g.combat?{F:g.combat.F,defIds:g.combat.defIds.slice(),allGer:g.combat.defIds.length>0&&g.combat.defIds.every(i=>M.german(g.units[i]))}:null};prev=snap(g);prev.ownersObj=owners(g);prev.active=g.active;prev.pendingType=g.pending&&g.pending.type;
    // modelo de combate previo a la tirada
    mon._pendModel=null;if(g.pending&&g.pending.type==='combat_confirm'&&g.combat){try{mon._pendModel=combatModel(g,g.pending);}catch(e){viol('MODEL-EXC','combatModel: '+e.message);}}};
  mon.after=(g,a,nots,res)=>{ctx.step=res.steps;
    if(!g.combat){mon._canc=new Set();mon._rx=[];}else{for(const x of (g.combat.rxDone||[]))if(x.take&&x.play&&x.play.card&&!(mon._rx||[]).some(y=>y.card===x.play.card&&y.faction===x.faction))(mon._rx=mon._rx||[]).push({card:x.play.card,faction:x.faction});}
    if(!g.combat);else for(const x of (g.combat.rxDone||[]))if(x.cancelled&&x.play&&x.play.card){(mon._canc=mon._canc||new Set()).add(x.play.card+'|'+x.faction);}
ctx.tag=res.scenario+':'+res.seed;
    try{
      if(a.t==='begin'){mon._wx={F:prev.active,wb:prev.wpos,mk:prev.mk,turn:prev.turn,rolls:[]};}
      if(mon._wx){for(const n of nots)if(n.type==='weather_roll')mon._wx.rolls.push(n);
        if(!(g.pending&&g.pending.type==='roll_fate')){weatherEval(g,mon._wx);mon._wx=null;}}
      initiative(prev,g,nots,a,before);seaCheck(g,nots,a);
      combatPreview(g,a,before,nots);
      combatRoll(before,g,nots,a);
      vpDelta(prev,g,nots,a);
      if(Math.abs(g.vp)>10)viol('VP-RANGE','PV fuera de ±10: '+g.vp);
      over(g);
      if(!g.pending){stack(g);ctrl(g);calendar(g);airRebase(g);}
    }catch(e){viol('MON-EXC',e.stack.split('\n').slice(0,3).join(' | '));}
  };
  return mon;
}
module.exports={makeMonitor};
