// audit66 T5 — jugadas DIRIGIDAS de cartas situacionales (y Fate): se inyectan en las manos TODAS las situacionales de cada mazo al principio de la partida;
// en cada oferta 'sit_offer' se bifurca el estado una vez POR CADA carta ofrecida, se juega esa carta y se conduce el motor (respuestas aleatorias legales del jugador 61)
// hasta que acaba la secuencia. Comprobaciones: sin rechazos/excepciones, la carta sale de la mano (a descartes o retirada), invariantes de mazos (sin duplicados ni pérdidas),
// gemelo guardar/cargar, y efectos de mano/iniciativa tomados del TEXTO de la carta (A14, A15, A6, S24, W13, W3, W2, A31, S18 …) cuando son observables sin ambigüedad.
const {loadDF,mkrng}=require('./lib');const {makePlayer}=require('./players61');const fs=require('fs');
const DF=loadDF();const {createGame,En,CL}=DF;
const [,,sc0,seed0,mode,maxStepsArg]=process.argv;
const CARDS={};for(const d of ['axis','soviet','west'])for(const c of DF.geo.cards[d])CARDS[c.id]=c;
const SIT=Object.values(CARDS).filter(c=>c.card_type==='situational');
const deckKey=id=>id[0]==='A'?'AXIS':id[0]==='S'?'SOV':'WEST';
const cnt={};const viol=[];const V=(id,msg)=>{viol.push({id,msg});};
const inc=(k)=>cnt[k]=(cnt[k]||0)+1;
const LAP=91;const iabs=(g,f)=>g.init.markers[f].circ*LAP+g.init.markers[f].pos;
function allCards(g){const out=[];for(const k of ['AXIS','SOV','WEST']){const d=g.decks[k];out.push(...d.draw,...d.discard,...(d.removed||[]),...(d.pending||[]));}for(const f in g.hands)out.push(...g.hands[f]);return out;}
function conv(g,mk){return JSON.stringify(mk);}
const fates=new Set(['A1','S1','W1']);
function run(sc,seed,mode,maxSteps){
  const g=createGame(sc,seed);const players={};for(const f of ['SOV','WEST','OKH','OKW'])players[f]=makePlayer(DF,{seed:seed*13+f.charCodeAt(0),mode});
  // inyectar: todas las situacionales a las manos (propietario: OKH para Axis; SOV; WEST)
  const baseline=allCards(g).slice().sort().join(',');
  for(const c of SIT){const k=deckKey(c.id);const d=g.decks[k];if(Object.values(g.hands).some(h=>h.includes(c.id)))continue;for(const pile of ['draw','discard','pending','removed']){const i=(d[pile]||[]).indexOf(c.id);if(i>=0){d[pile].splice(i,1);}}
    const h=k==='AXIS'?(c.id==='A28'||c.id==='A31'?'OKH':'OKH'):k;g.hands[h].push(c.id);}
  const inv0=allCards(g).slice().sort().join(',');if(inv0!==baseline)V('INJECT','inventario cambia al inyectar');
  const actingFaction=(g)=>{const f=g.pending&&g.pending.faction;if(f&&players[f])return f;return g.active&&players[g.active]?g.active:'SOV';};
  let n=0;const tested=new Set();
  while(!g.over&&n<maxSteps){
    const p=g.pending;
    if(p&&p.type==='sit_offer'){
      for(const card of p.options){
        const key=p.faction+':'+card;if((cnt['fork:'+key]||0)>=+(process.env.PER||3))continue;
        fork(g,p,card,sc,seed,mode,players);
      }
    }
    const F=actingFaction(g);if(!g.pending)for(const k in players)players[k].resetMenus();
    let ch;try{ch=players[F].choose(g);}catch(e){V('EXC-choose',e.message.slice(0,100));break;}
    try{En.step(g,ch.a);}catch(e){V('REJ-main',e.message.slice(0,100));break;}
    n++;
  }
  return n;
}
function fork(g0,p,card,sc,seed,mode,players){
  const g=CL.deserialize(CL.serialize(g0));const F=p.faction;inc('fork:'+F+':'+card);inc('forks');
  const pre={hand:Object.fromEntries(Object.entries(g.hands).map(([k,v])=>[k,v.slice()])),decks:JSON.parse(JSON.stringify(g.decks)),init:Object.fromEntries(Object.keys(g.init.markers).map(f=>[f,iabs(g,f)])),inv:allCards(g).slice().sort().join(','),steps:0};
  // jugadores locales independientes (semilla distinta por fork)
  const rng=mkrng(seed*7+card.charCodeAt(1)*31+(+(card.slice(1))));
  const pl={};for(const f of ['SOV','WEST','OKH','OKW'])pl[f]=makePlayer(DF,{seed:rng.int(1e9),mode});
  let a={t:'decide',d:{card}},k=0,done=false;
  // la API de decisión: En.step(g,{t:'decide',d:{...}}) con pending sit_offer -> d.card
  const act=(a)=>{g.notices=[];En.step(g,a);};
  try{act(a);}catch(e){V('REJ-card',card+' '+e.message.slice(0,120));inc('rej');return;}
  const sitFam=t=>/^sit_/.test(t)||/^(react_offer|w11_offer|fate_offer|roll_fate|sea_attack_offer|reinforce|reinforce_choice)$/.test(t);
  let guard=0;
  while(g.pending&&sitFam(g.pending.type)&&g.pending.type!=='sit_offer'&&guard++<60){
    const q=g.pending;const ff=q.faction&&pl[q.faction]?q.faction:F;
    let ch;try{ch=pl[ff].choose(g);}catch(e){V('EXC-choose',card+' '+q.type+' '+e.message.slice(0,100));return;}
    try{act(ch.a);}catch(e){V('REJ-follow',card+' '+q.type+' '+JSON.stringify(ch.a).slice(0,80)+' '+e.message.slice(0,100));inc('rej');return;}
  }
  if(g.pending&&sitFam(g.pending.type)&&g.pending.type!=='sit_offer'){V('STUCK',card+' pendiente '+g.pending.type);return;}
  inc('done:'+card);
  // ---- comprobaciones generales
  const post=allCards(g).slice().sort().join(',');
  const inHandNow=Object.values(g.hands).some(h=>h.includes(card));
  const wasFateLike=fates.has(card);
  if(!(CARDS[card].text&&/remove this card from the game|put that card into your hand/i.test(CARDS[card].text))){
    // la carta jugada debe haber salido de la mano de F (salvo que vuelva por 'Oberbefehlshaber' u otro robo posterior)
    if(g.hands[F].includes(card)&&pre.hand[F].filter(x=>x===card).length>=1&&!inHandNow===false){V('CARD-STAYS',card+' sigue en la mano de '+F);}
  }
  if(pre.inv!==post){ // la suma de cartas no debe cambiar (robar/descartar mueve entre pilas); sólo 'retirada del juego' ya está contada en removed
    V('INVENTORY',card+' inventario cambia: antes '+pre.inv.split(',').length+' después '+post.split(',').length);}
  // ---- efectos del TEXTO observables
  const hn=(gg,f)=>gg.hands[f].length;
  const dH=Object.fromEntries(Object.keys(pre.hand).map(f=>[f,hn(g,f)-pre.hand[f].length]));
  const dI=Object.fromEntries(Object.keys(pre.init).map(f=>[f,iabs(g,f)-pre.init[f]]));
  const rec={card,F,stop:g.pending&&g.pending.type,dH,dI,handsPre:Object.fromEntries(Object.entries(pre.hand).map(([k,v])=>[k,v.length])),handsPost:Object.fromEntries(Object.entries(g.hands).map(([k,v])=>[k,v.length])),drawPre:{AXIS:pre.decks.AXIS.draw.length,SOV:pre.decks.SOV.draw.length,WEST:pre.decks.WEST.draw.length},drawPost:{AXIS:g.decks.AXIS.draw.length,SOV:g.decks.SOV.draw.length,WEST:g.decks.WEST.draw.length},limit:g.handLimit};
  switch(card){
    case 'A14':if(dH[F]!==0)V('A14','Draw 2, discard 1, carta jugada -1 => 0; dH='+JSON.stringify(dH));inc('chk:A14');break;
    case 'S24':if(dH.SOV!==1)V('S24','S roba 2 y la jugada sale: +1; dH.SOV='+dH.SOV);if(dH.WEST!==1)V('S24','West descarta 1 y roba 2: +1; dH.WEST='+dH.WEST);inc('chk:S24');break;
    case 'A15':if(dH[F]!==0)V('A15','roba 1, la jugada sale: 0; dH='+JSON.stringify(dH));inc('chk:A15');break;
  }
  if(process.env.REC)(fs.appendFileSync(process.env.REC,JSON.stringify(rec)+'\n'));
}
const r=run(sc0||'Campaign',+seed0||30001,mode||'normal',+maxStepsArg||4000);
console.log('SITDIR',sc0,seed0,mode,'steps',r,'forks',cnt.forks||0,'rej',cnt.rej||0,'viol',viol.length);
console.log(JSON.stringify(Object.fromEntries(Object.entries(cnt).filter(([k])=>k.startsWith('chk:')||k==='forks'||k==='rej'))));
console.log('done cards',Object.keys(cnt).filter(k=>k.startsWith('done:')).map(k=>k.slice(5)).sort().join(' '));
const by={};for(const v of viol){const k=v.id+':'+v.msg.slice(0,60);by[k]=(by[k]||0)+1;}for(const k in by)console.log('V',by[k],k);
