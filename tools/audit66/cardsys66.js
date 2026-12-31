// audit62 — estados forzados para las cartas de combate (tarea 1). Método: instantánea justo antes de declarar un ataque;
// variantes (clima, turno, partisanos, aire); se coloca UNA carta en la mano del bando; se conduce el motor hasta la vista previa
// y la tirada; el monitor (mon62) compara con el modelo propio. Además se compara LEGALIDAD (¿ofrece la carta?) con el predicado de texto.
const {loadDF,mkrng}=require('./lib');const {build}=require('./geom');const {make}=require('./mon62');const fs=require('fs');
const DF=loadDF(process.env.ENGINE);const G=build(DF);const {En,CL}=DF;
const rt=require('./retreat').make(G);
const files=fs.readdirSync('out/snaps').filter(f=>/^[chos]\d+\.json$/.test(f)).map(f=>'out/snaps/'+f);
const snaps=files.flatMap(f=>JSON.parse(fs.readFileSync(f)));
for(const sn of snaps){const g=CL.deserialize(sn.ser);const d=sn.a.d;const pu=g.units[d.primary];sn.F=pu.faction;const dh=d.target;const du=G.combatUnits(g).find(u=>u.hex===dh);const dp=Object.values(g.partisans).find(p=>p.hex===dh);sn.D=du?du.faction:(dp?dp.faction:null);}
const cm=require('./combat').make(G);const CARD=cm.CARD;
const DECK={A:['OKH','OKW'],S:['SOV'],W:['WEST']};
const deckOf=id=>DECK[id[0]];
const TEST=(process.env.CARDS||'A2,A3,A7,A8,A9,A11,A12,A27,S2,S5,S6,S7,S8,S11,S12,S13,S23,W4,W5,W6,W7,W9,W15,W16,W17,A17,A19,A20,A22,A24,A26,A29,S14,S15,S17,S22,S29,S31,W18,W20,W22,W23,W24').split(',');
const N=+process.env.N||200;const rng=mkrng(+process.env.SEED||62001);
const res={runs:0,offer:{},viol:{},counts:{},open:{},skips:{},examples:{}};
let nf=0;const note=(k,msg,rec)=>{if(rec&&(res.examples[k]||[]).length<4){fs.mkdirSync('out/fail',{recursive:true});const fn='out/fail/'+k+'_'+(nf++)+'.json';fs.writeFileSync(fn,JSON.stringify({pre:rec.pre,a:rec.a0,id:rec.id,role:rec.role}));msg+=' ['+fn+']';}res.viol[k]=(res.viol[k]||0)+1;(res.examples[k]=res.examples[k]||[]).length<6&&res.examples[k].push(msg);};
let SPEC=null;
function variant(g,tgt){
  const o={};const S=SPEC;
  g.weather=S.wx;o.wx=S.wx;g.turn=S.turn;o.turn=S.turn;
  // partisanos en el país del objetivo (determinista: S.parts = 0 ninguno / 1 uno en el país)
  const cty=G.H[tgt].country;
  for(const p of Object.values(g.partisans)){if(p.hex&&G.H[p.hex]&&G.H[p.hex].country===cty&&S.parts===0){p.hex=null;p.box='Western & OKH Force Pool';}}
  if(S.parts===1){const hs=Object.keys(G.H).filter(h=>G.H[h].kind==='land'&&G.H[h].country===cty&&!G.combatUnits(g).some(u=>u.hex===h)&&h!==tgt&&!Object.values(g.partisans).some(q=>q.hex===h));
    const ps=Object.values(g.partisans).filter(p=>!p.hex);if(hs.length&&ps.length){ps[0].hex=hs[0];ps[0].box=null;o.parts=1;}}
  if(S.air!==undefined){ // aire: S.air=0 quita todo el aire enemigo/propio cercano; 1 deja el estado; 2 añade aéreos propios de ambos lados (si es posible)
    if(S.air===0){for(const a of Object.values(g.air)){a.hex=null;a.box='Unused';}o.air=0;}
  }
  return o;}
function legalPred(id,role,g,c,holder){
  const own=(role==='att'?c.att:c.def).filter(u=>u.faction===holder);const nat=u=>G.def(u).nation;
  const hx=G.H[c.tgt];const rough=['hills','forest','mountains','swamp'].includes(hx.terrain);
  const partsIn=Object.values(g.partisans).some(q=>q.hex&&G.H[q.hex]&&G.H[q.hex].country===hx.country);
  const enemyAir=cm.airIn(g,role==='att'?c.defSide:c.F,c.tgt);
  if(role==='def'&&c.def.length===0)return false;   // rb 2.2: no se juegan HQ/combate en nombre de un partisano solo
  switch(id){
    case 'A2':return own.some(G.german);case 'A3':return own.some(u=>G.ideo(u.faction)==='A');
    case 'A7':return own.some(u=>nat(u)!=='GE'||G.type(u)==='fortress');
    case 'A8':return role==='def'&&own.length>0&&rough;case 'A9':return role==='att'&&own.some(G.german);
    case 'A11':return own.some(u=>G.german(u)&&G.cat(u)==='arm');
    case 'A12':{if(role!=='def'||!own.some(G.german))return false;const us=c.def;const o=rt.options(g,c.tgt,us.filter(u=>G.type(u)!=='fortress'),1);return us.some(u=>G.type(u)!=='fortress')?us.filter(u=>G.type(u)!=='fortress').every(u=>(o[u.id]||[]).length>0):true;}
    case 'A27':return enemyAir.n>0;
    case 'S2':case 'S27':case 'S28':return role==='att'&&own.length>0;
    case 'S5':case 'S6':return own.length>0&&partsIn;
    case 'S7':case 'S8':case 'S9':return own.length>0;
    case 'S11':return role==='att'&&own.length>0&&rough;
    case 'S12':return g.weather==='snow';
    case 'W4':case 'W9':case 'W16':return own.length>0;
    case 'W5':return own.some(u=>['US','FR'].includes(nat(u)));case 'W6':return own.some(u=>['CA','UK','NZ'].includes(nat(u)));
    case 'W7':return own.length>0&&partsIn;
    case 'W15':{const a=cm.airIn(g,c.F,c.tgt),d=cm.airIn(g,c.defSide,c.tgt);return a.n===d.n&&a.e===d.e;}
    case 'W17':return role==='att'&&own.some(u=>nat(u)==='US'&&G.cat(u)==='arm');
    default:return true;}}      // HQ: sin condición de juego (los efectos condicionales no impiden jugarlas)
function run(snap,id,role,vo){
  const g=CL.deserialize(snap.ser);const tgt=snap.a.d.target;const o=variant(g,tgt);
  const deck=deckOf(id);for(const f of ['OKH','OKW','SOV','WEST'])g.hands[f]=deck.includes(f)?[id]:[];
  const mon=make(DF,{G});mon.step=0;const pre=CL.serialize(g);
  const rec={id,role,o,offered:null,faction:null,pre,a0:snap.a};
  let a=snap.a;let guard=0;let preDone=false;
  while(guard++<14){
    const p=g.pending;
    mon.before(g,a);g.notices=[];
    try{En.step(g,a);}catch(e){note('REJECT',id+' '+role+' '+e.message.slice(0,100)+' '+JSON.stringify(a).slice(0,100));return rec;}
    const nots=g.notices||[];mon.after(g,a,nots,{steps:guard});
    const q=g.pending;rec.last=q?q.type+':'+q.role+':'+q.faction+':'+q.cardType:'null';if(!q)break;
    if(nots.some(n=>n.type==='combat_roll'))break;
    if(q.type==='combat_cards'){
      const want=q.role===role&&(deck.includes(q.faction));
      const opt=(q.options||[]).some(x=>x.card===id);
      if(want&&(q.cardType===(CARD[id].card_type==='hq'?'hq':'combat'))){rec.offered=opt;rec.faction=q.faction;rec.pred=null;
        try{const ct=mon.ctxOf(g);rec.pred=legalPred(id,role,g,ct,q.faction);}catch(e){rec.pred='EXC '+e.message;}
        a={t:'decide',d:{play:opt?[id]:[]}};continue;}
      a={t:'decide',d:{play:[]}};continue;}
    if(q.type==='air_rebase'){a={t:'decide',d:q.options.length?{hex:q.options[0]}:{area:q.areas[0]}};continue;}
    if(q.type==='combat_confirm'){if(rec.offered===null){const ct=mon.ctxOf(g);const holder=role==='att'?ct.F:ct.defSide;if(deck.includes(holder)){rec.offered=false;rec.faction=holder;try{rec.pred=legalPred(id,role,g,ct,holder);}catch(e){rec.pred='EXC '+e.message;}}}
      a={t:'decide',d:{ok:true}};continue;}
    if(q.type==='react_offer'||q.type==='fate_offer'||q.type==='w11_offer'){a={t:'decide',d:{play:false}};continue;}
    if(q.type==='a11_flip'||q.type==='sit_airdrop_roll'){a={t:'decide',d:{}};continue;}
    break;}
  rec.mon=mon;return rec;}
module.exports={run,snaps,CARD,mkrng,legalPred};
const t0=Date.now();
const ALL=['A2','A3','A7','A8','A9','A11','A12','A27','A17','A19','A20','A21','A22','A24','A26','A29','A30','S2','S5','S6','S7','S8','S9','S11','S12','S27','S28','S13','S14','S15','S16','S17','S19','S20','S21','S22','S23','S26','S29','S31','W4','W5','W6','W7','W9','W15','W16','W17','W18','W20','W22','W23','W24'];
const HQ=new Set(ALL.filter(id=>CARD[id].card_type==='hq'));
const WXC=new Set(['A2','A3','S7','S8','S9','W4','W5','W6','W17','S12','A11','A12']);
const PARTC=new Set(['S5','S6','W7']),AIRC=new Set(['A27','W15']);
const ONLY=(process.env.CARDS||'').split(',').filter(Boolean);
if(require.main===module){
 let n=0;const perCard={};
 for(const id of (ONLY.length?ONLY:ALL)){
  const pc=perCard[id]={runs:0,offYes:0,offNo:0,mism:0,viol:0};
  const wxs=WXC.has(id)?['fair','snow','mud']:['fair'];const turns=HQ.has(id)?[1,3,4,5,6,7,8]:[1];
  for(const role of ['att','def'])for(const sn of snaps){
    if(!deckOf(id).includes(role==='att'?sn.F:sn.D))continue;
    for(const wx of wxs)for(const turn of turns)for(const parts of (PARTC.has(id)?[0,1]:[undefined]))for(const air of (AIRC.has(id)?[0,1]:[undefined])){
      SPEC={wx,turn,parts,air};
      const rec=run(sn,id,role);res.runs++;pc.runs++;if(!rec.mon)continue;
      const k=id+':'+role;res.offer[k]=res.offer[k]||{yes:0,no:0,predYes:0,mismatch:0};
      if(rec.offered===null){res.nulls=res.nulls||{};res.nulls[id+':'+role+' '+rec.last]=(res.nulls[id+':'+role+' '+rec.last]||0)+1;continue;}
      const O=res.offer[k];rec.offered?(O.yes++,pc.offYes++):(O.no++,pc.offNo++);if(rec.pred===true)O.predYes++;
      if(typeof rec.pred==='boolean'&&rec.pred!==rec.offered){O.mismatch++;pc.mism++;note('OFFER-'+id,k+' motor='+rec.offered+' texto='+rec.pred+' '+JSON.stringify(rec.o),rec);}
      for(const kk in rec.mon.vc||{})for(const v of rec.mon.viol.filter(v=>v.id===kk).slice(0,1)){pc.viol++;note(kk+'-'+id,k+' '+v.msg+' '+JSON.stringify(rec.o),rec);}
      for(const kk in rec.mon.counts)res.counts[kk]=(res.counts[kk]||0)+rec.mon.counts[kk];
      for(const kk in rec.mon.skips)res.skips[kk]=(res.skips[kk]||0)+rec.mon.skips[kk];
    }
  }
 }
 res.perCard=perCard;res.ms=Date.now()-t0;
 fs.writeFileSync(process.env.OUT||'out/cardsys66.json',JSON.stringify(res,null,1));
 console.log(JSON.stringify({runs:res.runs,counts:res.counts,skips:res.skips,viol:res.viol,ms:res.ms,nulls:res.nulls}));
}
