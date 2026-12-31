// audit67 T2 — Fate (A1/S1/W1) DIRIGIDO. Texto: A1 «Play after any Soviet or Western roll», S1 «…Soviet or OKH roll», W1 «…Western or OKW roll». «It must be rerolled. Then shuffle all Action discard piles into their respective draw piles.»
// rb Reshuffle: «All three action card draw piles are reshuffled when any faction resolves the Fate action card, before discarding the card.»
// Modelo propio: en cada tirada (pending roll_fate / fate_offer: tirada de la facción R) se ofrecen, en el orden OKH,OKW,SOV,WEST, las cartas Fate de las manos cuyo texto cubre a R; cada poseedor es preguntado una vez por tirada.
// Jugar la carta: nueva tirada, TODOS los descartes a su mazo (barajados), la carta Fate queda sola en su descarte, mano -1, y se vuelve a preguntar a todos (tirada nueva).
const {loadDF,mkrng}=require('./lib');const {makePlayer}=require('./players61');
const DF=loadDF();const {createGame,En,CL}=DF;
const NG=+process.argv[2]||6,S0=+process.argv[3]||67400;
const COVER={A1:['SOV','WEST'],S1:['SOV','OKH'],W1:['WEST','OKW']};const OWN={A1:'AXIS',S1:'SOV',W1:'WEST'};
const ORDER=['OKH','OKW','SOV','WEST'];
const st={};const bump=k=>st[k]=(st[k]||0)+1;const viol=[];const V=(id,msg)=>{viol.push({id,msg});bump('V:'+id);};
function removeEverywhere(g,x){for(const ff in g.hands){const i=g.hands[ff].indexOf(x);if(i>=0)g.hands[ff].splice(i,1);}for(const k of ['AXIS','SOV','WEST']){const d=g.decks[k];for(const pile of ['draw','discard','pending','removed']){const i=(d[pile]||[]).indexOf(x);if(i>=0)d[pile].splice(i,1);}}}
const isFate=g=>g.pending&&(g.pending.type==='roll_fate'||g.pending.type==='fate_offer');
const keyOf=g=>g.pending.type==='fate_offer'?JSON.stringify([g.pending.roll,g.combat.target]):JSON.stringify([g.pending.ctx&&Object.assign({},g.pending.ctx,{asked:0,r:0}),g.pending.ctx&&g.pending.ctx.p]);
const roller=g=>g.pending.type==='fate_offer'?g.combat.F:g.pending.ctx.F;
const kindOf=g=>g.pending.type==='fate_offer'?'combat':g.pending.ctx.kind+(g.pending.ctx.resume?'':'');
function setAsked(g){if(g.pending.type==='fate_offer')g.combat.fateAsked=[];else g.pending.ctx.asked=[];}
function chain(g,play0){ // declina todas las ofertas; devuelve secuencia
  const seq=[];let guard=0;
  while(isFate(g)&&guard++<8){seq.push(g.pending.faction+':'+g.pending.card);try{En.step(g,{t:'decide',d:{play:false}});}catch(e){return {err:e.message};}}
  return {seq,end:g.pending&&g.pending.type};}
function pools(g){return Object.fromEntries(['AXIS','SOV','WEST'].map(k=>[k,{d:g.decks[k].draw.length,x:g.decks[k].discard.length}]));}
function test(g0,cfg){
  const R=roller(g0),kind=kindOf(g0);
  const base=CL.deserialize(CL.serialize(g0));for(const c of ['A1','S1','W1','W3'])removeEverywhere(base,c);
  for(const [c,f] of Object.entries(cfg))if(f)base.hands[f].push(c);
  setAsked(base);
  const exp=[];for(const f of ORDER){const c=Object.keys(cfg).find(c=>cfg[c]===f&&COVER[c].includes(R));if(c)exp.push(f+':'+c);}
  // 1) declinar todo: la secuencia de ofertas = modelo
  const b1=CL.deserialize(CL.serialize(base));
  // forzar re-evaluación: declinamos la oferta «obsoleta» del estado original
  let stale=true;let r;
  try{En.step(b1,{t:'decide',d:{play:false}});}catch(e){V('EXC-first',kind+' '+e.message.slice(0,80));return;}
  const seq=[];let guard=0;let k0=null;while(isFate(b1)&&guard++<8){if(k0===null)k0=keyOf(b1);else if(keyOf(b1)!==k0)break;seq.push(b1.pending.faction+':'+b1.pending.card);try{En.step(b1,{t:'decide',d:{play:false}});}catch(e){V('EXC-chain',e.message.slice(0,80));return;}}
  bump('chains:'+kind+':'+R);
  if(seq.join(',')!==exp.join(','))V('OFFERS',kind+' roller='+R+' cfg='+JSON.stringify(cfg)+' got=['+seq+'] exp=['+exp+']');
  // 2) jugar la primera oferta
  if(!exp.length)return;
  const b2=CL.deserialize(CL.serialize(base));try{En.step(b2,{t:'decide',d:{play:false}});}catch(e){return;}
  if(!isFate(b2))return;
  const first=b2.pending;const own=OWN[first.card];const pre=pools(b2);const handPre=b2.hands[first.faction].length;const prePend=JSON.stringify(b2.pending.roll||b2.pending.ctx&&b2.pending.ctx.r);
  try{En.step(b2,{t:'decide',d:{play:true}});}catch(e){V('EXC-play',kind+' '+e.message.slice(0,100));return;}
  bump('played:'+kind);
  const post=pools(b2);
  // barajado: draw' = draw + discard de cada mazo (inmediatamente tras jugar, antes de cualquier robo posterior)
  if(isFate(b2)||true){
    for(const k of ['AXIS','SOV','WEST']){const wantD=pre[k].d+pre[k].x;const wantX=(k===own)?1:0;
      // permitimos robos posteriores del flujo sólo si ya no estamos en una oferta Fate
      if(isFate(b2)){if(post[k].d!==wantD||post[k].x!==wantX)V('RESHUFFLE',kind+' mazo '+k+' antes d'+pre[k].d+'/x'+pre[k].x+' después d'+post[k].d+'/x'+post[k].x+' (esperado d'+wantD+'/x'+wantX+')');}
      else if(post[k].x>wantX+8)V('RESHUFFLE-late',kind+' '+k);}
    if(isFate(b2)&&b2.hands[first.faction].length!==handPre-1)V('HAND',kind+' mano '+first.faction+' '+handPre+'→'+b2.hands[first.faction].length);
    if(!b2.decks[own].discard.includes(first.card)&&isFate(b2))V('DISCARD',kind+' '+first.card+' no está en su descarte');
  }
  // 3) tras jugar, nueva tirada: se pregunta de nuevo a todos los poseedores restantes
  if(isFate(b2)){const exp2=exp.filter(x=>x!==first.faction+':'+first.card);const seq2=[];let gd=0;let k1=null;while(isFate(b2)&&gd++<8){if(k1===null)k1=keyOf(b2);else if(keyOf(b2)!==k1)break;seq2.push(b2.pending.faction+':'+b2.pending.card);try{En.step(b2,{t:'decide',d:{play:false}});}catch(e){V('EXC-chain2',e.message.slice(0,80));break;}}
    bump('rechain:'+kind);if(seq2.join(',')!==exp2.join(','))V('REOFFER',kind+' roller='+R+' cfg='+JSON.stringify(cfg)+' got=['+seq2+'] exp=['+exp2+']');}
  else bump('no-reoffer:'+kind);
  // 4) gemelo
  const s1=CL.serialize(b2);if(CL.serialize(CL.deserialize(s1))!==s1)V('ROUNDTRIP',kind);
}
const cfgs=[];for(const a of [null,'OKH','OKW'])for(const s of [null,'SOV'])for(const w of [null,'WEST'])cfgs.push({A1:a,S1:s,W1:w});
const t0=Date.now();
for(let k=0;k<NG;k++){
  const sc=['Campaign','Husky','Overlord'][k%3];const seed=S0+k;const g=createGame(sc,seed);
  const pl={};for(const f of ['SOV','WEST','OKH','OKW'])pl[f]=makePlayer(DF,{seed:seed*13+f.charCodeAt(0),mode:'normal'});
  g.hands.OKH.push(...[]);for(const [c,f] of [['A1','OKH'],['S1','SOV'],['W1','WEST']]){removeEverywhere(g,c);g.hands[f].push(c);}
  const seen={};let n=0;
  while(!g.over&&n<(+process.env.MAXN||5000)){
    if(isFate(g)){const key=kindOf(g)+':'+roller(g);seen[key]=(seen[key]||0)+1;
      if(seen[key]<=(+process.env.PERKEY||2)){for(const cfg of cfgs)test(g,cfg);}}
    const F=g.pending&&g.pending.faction&&pl[g.pending.faction]?g.pending.faction:(g.active&&pl[g.active]?g.active:'SOV');if(!g.pending)for(const kk in pl)pl[kk].resetMenus();
    let ch;try{ch=pl[F].choose(g);En.step(g,ch.a);}catch(e){break;}n++;
    // reponer las Fate para que sigan apareciendo
    if(n%40===0)for(const [c,f] of [['A1','OKH'],['S1','SOV'],['W1','WEST']]){if(!Object.values(g.hands).some(h=>h.includes(c))){removeEverywhere(g,c);g.hands[f].push(c);}}
  }
  console.log('game',sc,seed,'steps',n,'keys',JSON.stringify(seen));
}
console.log('FATE67 NG',NG,'ms',Date.now()-t0);console.log(JSON.stringify(st));
const by={};for(const v of viol){(by[v.id]=by[v.id]||[]).push(v.msg);}for(const k in by)console.log('V',k,by[k].length,by[k][0]);console.log('VIOL',viol.length);
