// audit67 T2 — A16 (Oberbefehlshaber) y W2 (OSS Espionage): enumeración DIRIGIDA de estados × tres flujos del motor (situacional, combate, ataque libre A23).
// Modelo ESPERADO propio desde el TEXTO de las cartas y rb p.4 (jugadores: Soviético = SOV+OKW, Occidental = WEST+OKH):
//  W2 «Play when OKW plays a card. Cancel that card's effects.»  -> se ofrece al poseedor (WEST) si juega OKW una carta del Eje.
//  A16 «Play when your opponent plays an Axis card. Choose one: put that card into your hand instead of the discard pile OR eliminate 1 partisan not currently involved in a combat.»
//      -> se ofrece al poseedor Y∈{OKH,OKW} si el jugador de Y ≠ jugador de quien juega.
//  Cada poseedor decide por separado: rechazar una reacción NO suprime la otra (ambas se activan por la MISMA jugada); W2 cancelado + A16 «recoger»: la carta no hace efecto y va a la mano.
const {loadDF,mkrng}=require('./lib');const {makePlayer}=require('./players61');
const DF=loadDF();const {createGame,En,CL}=DF;
const NG=+process.argv[2]||6,S0=+process.argv[3]||67100;const KINDS=(process.argv[4]||'sit,combat,free').split(',');
const PL=f=>(f==='SOV'||f==='OKW')?1:2;
const st={};const bump=k=>st[k]=(st[k]||0)+1;const viol=[];const V=(id,msg)=>{viol.push({id,msg});bump('V:'+id);};
const sizes=g=>Object.fromEntries(Object.entries(g.hands).map(([k,v])=>[k,v.length]));
function removeEverywhere(g,x){for(const ff in g.hands){const i=g.hands[ff].indexOf(x);if(i>=0)g.hands[ff].splice(i,1);}for(const k of ['AXIS','SOV','WEST']){const d=g.decks[k];for(const pile of ['draw','discard','pending','removed']){const i=(d[pile]||[]).indexOf(x);if(i>=0)d[pile].splice(i,1);}}}
function give(g,f,x){removeEverywhere(g,x);g.hands[f].push(x);}
function where(g,x){for(const ff in g.hands)if(g.hands[ff].includes(x))return 'hand:'+ff;for(const k of ['AXIS','SOV','WEST']){const d=g.decks[k];for(const pile of ['draw','discard','pending','removed'])if((d[pile]||[]).includes(x))return k+':'+pile;}return 'nowhere';}
const players=(seed)=>{const p={};for(const f of ['SOV','WEST','OKH','OKW'])p[f]=makePlayer(DF,{seed:seed*13+f.charCodeAt(0),mode:'normal'});return p;};
function settle(g,pl,max=40){let n=0;while(g.pending&&n++<max&&!g.over){const f=g.pending.faction&&pl[g.pending.faction]?g.pending.faction:(g.active||'SOV');pl[f].resetMenus&&0;let ch;try{ch=pl[f].choose(g);}catch(e){return 'choose-exc';}try{En.step(g,ch.a);}catch(e){return 'step-exc:'+e.message.slice(0,60);}}return g.pending?'pending:'+g.pending.type:'settled';}
const isReact=g=>g.pending&&g.pending.type==='react_offer';
// árbol de respuestas: cada oferta -> [decline, play(take), play(partisan id)…]
function responses(g){const p=g.pending;const out=[{play:false}];if(p.react==='W2')out.push({play:true});else{out.push({play:true,choice:'take'});for(const x of (p.partisans||[]).slice(0,2))out.push({play:true,choice:'partisan',id:x.id});}return out;}
function runScript(g0,startAct,script){ // script: lista de respuestas índice; devuelve {g,offers:[{f,react}],resp}
  const g=CL.deserialize(CL.serialize(g0));const offers=[];const used=[];let r;
  try{En.step(g,startAct);}catch(e){return {err:'start:'+e.message};}
  let guard=0;while(isReact(g)&&guard++<6){const rs=responses(g);const idx=script[offers.length]||0;const c=rs[Math.min(idx,rs.length-1)];offers.push({f:g.pending.faction,react:g.pending.react,by:g.pending.by,n:rs.length,parts:(g.pending.partisans||[]).map(x=>String(x.id)).sort()});used.push(c);
    try{En.step(g,{t:'decide',d:c});}catch(e){return {err:'resp:'+e.message.slice(0,80),offers};}}
  return {g,offers,used};
}
function scenario(g0,startAct,F,card,cfg,kind){
  // cfg: {w2:bool, a16:'OKH'|'OKW'|null}; F=jugador de la carta (OKH/OKW); card = carta jugada
  const base=CL.deserialize(CL.serialize(g0));
  removeEverywhere(base,'W2');removeEverywhere(base,'A16');
  if(cfg.w2)give(base,'WEST','W2');if(cfg.a16)give(base,cfg.a16,'A16');
  // modelo
  const E=[];if(cfg.w2&&F==='OKW')E.push({f:'WEST',react:'W2'});if(cfg.a16&&PL(cfg.a16)!==PL(F))E.push({f:cfg.a16,react:'A16'});
  bump('cfg:'+kind+':'+F+':'+(cfg.w2?'W2':'-')+(cfg.a16?'+A16@'+cfg.a16:'')+':E'+E.length);
  // baseline sin reacciones (destino normal de la carta y efecto)
  const b0=CL.deserialize(CL.serialize(g0));removeEverywhere(b0,'W2');removeEverywhere(b0,'A16');
  const pl0=players(7);const rb=runScript(b0,startAct,[]);
  // enumerar guiones (hasta 3 ofertas; 3 opciones cada una)
  const scripts=[];const gen=(pre,depth)=>{scripts.push(pre);if(depth>=E.length+1)return;};
  const combos=[[]];
  if(E.length>=1)for(let a=0;a<3;a++){combos.push([a]);if(E.length>=2)for(let b=0;b<3;b++)combos.push([a,b]);}
  for(const sc of combos){
    const r=runScript(base,startAct,sc);if(r.err){V('ERR',kind+' '+card+' '+JSON.stringify(cfg)+' '+r.err);continue;}
    bump('runs:'+kind);
    // 1) ofertas: todas las elegibles y cada una exactamente una vez, en el orden W2 -> A16
    const got=r.offers.map(o=>o.f+':'+o.react).join(',');const exp=E.map(o=>o.f+':'+o.react).join(',');
    // las ofertas posteriores dependen de las respuestas: W2 jugada (cancela) NO suprime A16; A16 «recoger» tras W2…
    if(got!==exp)V('OFFERS-'+kind,card+' F='+F+' cfg='+JSON.stringify(cfg)+' script='+JSON.stringify(sc)+' resp='+JSON.stringify(r.used)+' got=['+got+'] exp=['+exp+']');
    const g=r.g;
    // 2) destino de las cartas de reacción: las jugadas van al descarte de su mazo; las no jugadas se quedan
    const played={};r.offers.forEach((o,i)=>{played[o.react]=r.used[i]&&r.used[i].play;});
    for(const e of E){const w=where(g,e.react);const idx=r.offers.findIndex(o=>o.react===e.react);
      if(idx>=0){const pl=r.used[idx].play;const hold=e.react==='W2'?'hand:WEST':'hand:'+e.f;if(pl&&w!==(e.react==='W2'?'WEST':'AXIS')+':discard')V('REACT-DEST',card+' '+e.react+' jugada acaba en '+w);if(!pl&&w!==hold)V('REACT-KEPT',card+' '+e.react+' rechazada acaba en '+w);}}
    // 3) carta jugada: cancelada (W2 jugada) o no; destino: mano de A16 si se jugó «recoger»; si no, igual que sin reacciones (descarte/retirada)
    const w2p=!!(played.W2);const takeIdx=r.offers.findIndex((o,i)=>o.react==='A16'&&r.used[i].play&&r.used[i].choice==='take');
    const wc=where(g,card);
    if(takeIdx>=0){const holder=r.offers[takeIdx].f;if(wc!=='hand:'+holder)V('TAKE-DEST',card+' F='+F+' tomada por '+holder+' pero está en '+wc+' (script '+JSON.stringify(sc)+', W2 '+(w2p?'jugada':'no')+')');}
    else if(rb.g&&!w2p){const w0=where(rb.g,card);if(wc!==w0)V('DEST-NOREACT',card+' sin reacción '+w0+' / con '+wc);}
    // 4) partisano eliminado
    const pe=r.offers.findIndex((o,i)=>o.react==='A16'&&r.used[i].play&&r.used[i].choice==='partisan');
    if(pe>=0){const id=r.used[pe].id;const p=g.partisans[id];if(!p||!p.removed||p.hex)V('PARTISAN-ELIM',card+' el partisano '+id+' no quedó eliminado');if(kind==='combat'&&g0.combat&&String(g0.partisans[id].hex)===String(g0.combat.target))V('PARTISAN-IN-COMBAT','ofrecido partisano en el hex del combate');}
    // 5) con W2 jugada, efectos cancelados: sólo comprobamos que la mano del jugador no ganó cartas por la carta (A14/A15 roban) y que no hay pendientes específicos
    if(w2p&&kind==='sit'){const s=sizes(g);const s0=sizes(base);
      // tras W2 la mano de F = antes -1 (la carta) [+ la tomada de A16 no afecta a F]; sin robo de la carta
      if(s[F]!==s0[F]-1)V('W2-CANCEL-EFFECT',card+' F='+F+' mano antes '+s0[F]+' después '+s[F]+' (W2 jugada, sin robo esperado) script '+JSON.stringify(sc));}
    if(w2p&&r.g.pending&&/^(sit_discard|reinforce)/.test(r.g.pending.type)&&kind==='sit')V('W2-CANCEL-PENDING',card+' tras cancelar aparece '+r.g.pending.type);
    // 5b) registro: «card_cancelled» exactamente 1 vez si W2 jugada (sit/libre); en sit, «card_played» de la carta sólo si NO se canceló
    if(kind!=='combat'){const nl=(r.g.log||[]).slice((base.log||[]).length);const cc=nl.filter(x=>x.type==='card_cancelled'&&x.card===card).length;
      if(cc!==(w2p?1:0))V('LOG-CANCELLED',card+' '+kind+' F='+F+' cancelaciones registradas '+cc+' esperadas '+(w2p?1:0)+' script '+JSON.stringify(sc));
      if(kind==='sit'){const pl=nl.filter(x=>x.type==='card_played'&&x.card===card).length;if(pl!==(w2p?0:1))V('LOG-PLAYED',card+' sit F='+F+' card_played '+pl+' esperado '+(w2p?0:1)+' script '+JSON.stringify(sc));}}
    // 5c) combate: con W2 jugada (sin A16-recoger no importa) el efecto de la carta NO se aplica: ctx == ctx previo a la carta; sin W2: ctx == el de la ejecución sin reacciones
    if(kind==='combat'&&rb.g&&rb.g.combat&&g.combat&&g0.combat){const cx=o=>JSON.stringify(o&&o.ctx);const eff=cx(rb.g.combat)!==cx(g0.combat);
      if(eff){bump('ctx-effectful');if(w2p&&cx(g.combat)!==cx(g0.combat))V('W2-CANCEL-CTX',card+' F='+F+' ctx cambió pese a W2 jugada (script '+JSON.stringify(sc)+')');
        if(!w2p&&cx(g.combat)!==cx(rb.g.combat))V('CTX-NOREACT',card+' F='+F+' ctx distinto al de la ejecución sin reacciones (script '+JSON.stringify(sc)+')');}}
    // 5d) partisanos elegibles de A16 = todos los partisanos en mapa salvo los del hex del combate en curso (rb: «not currently involved in a combat»)
    for(const o of r.offers)if(o.react==='A16'){const tgt=(kind==='combat'&&base.combat)?String(base.combat.target):null;
      const expP=Object.entries(base.partisans).filter(([id,p])=>p.hex&&!p.removed&&String(p.hex)!==tgt).map(([id])=>String(id)).sort();bump('a16-parts');
      if(JSON.stringify(expP)!==JSON.stringify(o.parts))V('A16-PARTS',card+' '+kind+' ofrecidos '+o.parts.length+' esperados '+expP.length);}
    // 6) gemelo: guardar/cargar en la mitad de la cadena
    const s1=CL.serialize(g);if(CL.serialize(CL.deserialize(s1))!==s1)V('ROUNDTRIP','');
  }
}
function collect(seed,sc){const g=createGame(sc,seed);const pl=players(seed);const found={sit:[],combat:[],free:[]};let n=0;const need=+process.env.PERKIND||4;
  while(!g.over&&n<4000&&(found.sit.length<need||found.combat.length<need||found.free.length<need)){
    const p=g.pending;
    if(KINDS.includes('sit')&&p&&p.type==='sit_offer'&&(p.faction==='OKH'||p.faction==='OKW')&&p.options.length&&found.sit.length<need&&n%3===0)found.sit.push({g:CL.deserialize(CL.serialize(g)),F:p.faction,card:p.options[n%p.options.length],act:null});
    if(KINDS.includes('combat')&&p&&p.type==='combat_cards'&&(p.faction==='OKH'||p.faction==='OKW')&&p.options.length&&found.combat.length<need&&n%2===0){const c=p.options[0].card;found.combat.push({g:CL.deserialize(CL.serialize(g)),F:p.faction,card:c});}
    if(KINDS.includes('free')&&!p&&(g.active==='OKH'||g.active==='OKW')&&found.free.length<need){const gg=CL.deserialize(CL.serialize(g));removeEverywhere(gg,'A23');gg.hands[g.active].push('A23');const L=En.legalActions(gg).filter(x=>x.t==='freeAttack');if(L.length&&n%5===0)found.free.push({g:gg,F:g.active,card:'A23',act:L[0]});}
    const F=g.pending&&g.pending.faction&&pl[g.pending.faction]?g.pending.faction:(g.active&&pl[g.active]?g.active:'SOV');
    if(!g.pending)for(const k in pl)pl[k].resetMenus();
    let ch;try{ch=pl[F].choose(g);En.step(g,ch.a);}catch(e){break;}n++;}
  return found;}
const t0=Date.now();
for(let k=0;k<NG;k++){
  const sc=['Campaign','Husky','Overlord'][k%3];const f=collect(S0+k,sc);
  for(const kind of KINDS)for(const s of f[kind]){
    const cfgs=[];for(const w2 of [false,true])for(const a16 of [null,'OKH','OKW'])cfgs.push({w2,a16});
    for(const cfg of cfgs){
      let act;
      if(kind==='sit')act={t:'decide',d:{card:s.card}};
      else if(kind==='combat')act={t:'decide',d:{play:[s.card]}};
      else act=s.act;
      scenario(s.g,act,s.F,s.card,cfg,kind);
    }
  }
}
console.log('REACT67 NG',NG,'ms',Date.now()-t0);console.log(JSON.stringify(Object.fromEntries(Object.entries(st).filter(([k])=>!k.startsWith('cfg:')))));
console.log('cfgs',Object.keys(st).filter(k=>k.startsWith('cfg:')).length);
const by={};for(const v of viol){const k=v.id;(by[k]=by[k]||[]).push(v.msg);}for(const k in by)console.log('V',k,by[k].length,by[k][0]);
console.log('VIOL',viol.length);
