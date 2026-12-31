// audit62 — modelo independiente de combate terrestre (rb 8, 8.1, cartas 3.1-3.2) escrito por BJ desde el TEXTO.
// Entrada: estado g con g.combat (declaración) y lista de cartas jugadas. Salida: {a,d,diff,col,mod,...} y soporte para tirada.
const {lookup}=require('./crt');
function make(G){
  const H=G.H,geo=G.geo;
  const CARD={};for(const d of ['axis','soviet','west'])for(const c of geo.cards[d])CARD[c.id]=c;
  const UKB=['3309','3310','3311','3312','3413','3514'],MEB=['1233','1133'];
  const isEL=h=>/^(Egypt|Libya)/.test((H[h]||{}).country||'');
  const nat=u=>G.def(u).nation;
  const mag=wx=>wx==='fair'?2:wx==='snow'?1:0;                    // «F ±2, S ±1, M sin efecto»
  const airDist=(a,h)=>{if(a.hex)return G.dist(a.hex,h);
    const src=a.box==='United Kingdom'?UKB:a.box==='Middle East'?MEB:null;if(!src)return 99;
    return 1+Math.min(...src.map(x=>G.dist(x,h)));};
  function airIn(g,fac,h,extra){let n=0,e=0;
    for(const a of Object.values(g.air)){if(a.faction!==fac)continue;if(!a.hex&&!a.box)continue;
      const rng=a.elite?5:4;if(airDist(a,h)<=rng){n++;if(a.elite)e++;}}
    if(extra&&extra.faction===fac)n+=extra.n;return {n,e};}
  const evBonus=(g,F)=>{let n=0;for(const k of['spent','current','pending']){const id=g.events[k];if(!id)continue;const c=(geo.cards.events||[]).find(x=>x.id===id);const pm=c&&c.persistent_die_mod;if(!pm)continue;if(pm.factions.map(x=>x==='soviet'?'SOV':x.toUpperCase()).includes(F))n+=pm.value;}return n;};

  // ---------- Cartas: HQ ----------
  // devuelve {s: pips, d: DRM (+ a favor del que juega)} o null si la carta no es modelada
  function hq(id,side,own,turn,tgt,att){
    const T=turn,ok=(a,b)=>T>=a&&T<=b;const okw=own.some(u=>u.faction==='OKW'),okh=own.some(u=>u.faction==='OKH');
    switch(id){
      case 'A17':return {s:okw?1:0,d:1};
      case 'A19':return {s:okh&&ok(1,7)?2:1,d:1};
      case 'A20':return {s:okh&&ok(1,7)?3:1,d:1};
      case 'A21':case 'A22':return {s:okh&&ok(1,5)?2:1,d:1};
      case 'A24':return {s:okw?2:1,d:1};
      case 'A26':return {s:okw?1:0,d:1};
      case 'A29':case 'A30':return {s:okw?1:0,d:1};
      case 'S13':return att?{s:0,d:G.row(tgt)>=37?1:0}:{s:1,d:1};
      case 'S14':return {s:1,d:1};
      case 'S15':case 'S16':case 'S19':case 'S20':case 'S21':case 'S22':case 'S26':return {s:ok(1,3)?1:2,d:1};
      case 'S17':return {s:ok(1,5)?1:2,d:1};
      case 'S23':return att&&G.row(tgt)<=29?{s:1,d:1}:{s:0,d:0};
      case 'S29':case 'S31':return {s:2,d:1};
      case 'W18':return {s:1,d:1};
      case 'W20':return {s:own.some(u=>['UK','CA'].includes(nat(u)))?3:2,d:1};
      case 'W22':return {s:own.some(u=>nat(u)==='US'&&G.cat(u)==='arm')?3:2,d:1};
      case 'W23':return {s:own.some(u=>['US','FR'].includes(nat(u)))?3:2,d:1};
      case 'W24':return {s:(H[tgt].country||'').startsWith('Italy')?2:1,d:1};
    }return null;}
  const SKIP_COMBAT=new Set(['A12']);
  // ---------- modelo completo ----------
  // c: {F, att:[units], def:[units], partsDef:[partisans stacked/def], tgt, turn, perf, freeFirst:boolean}
  // played: [{card,faction}] ya filtradas (canceladas fuera)
  function model(g,c,played,o={}){
    const F=c.F,tgt=c.tgt,hx=H[tgt],att=c.att,def=c.def;const attFac=F;const defFac=c.defSide;
    const out={skip:null,notes:[]};
    const attIdeo=G.ideo(F);
    const loneP=def.length===0&&c.partsDef.length>0;
    // clima base
    let wx=isEL(tgt)?'fair':g.weather;
    // roles de las cartas
    const who=pl=>{ // true si juega el atacante
      return pl.faction===F||(G.ideo(pl.faction)===attIdeo&&G.ideo(pl.faction)!==G.ideo(defFac||'x')&&pl.faction!==defFac);};
    const info=played.map(p=>({...p,att:who(p),card:CARD[p.card]}));
    // S12 (cambia clima de ESTE combate)
    for(const p of info)if(p.card&&p.card.id==='S12'&&g.weather==='snow'&&!isEL(tgt)){wx=(F==='SOV')?'fair':(defFac==='SOV'?'mud':wx);}
    let aExtra=0,dExtra=0,drmA=0,drmD=0,tdisc=false,negArm=false,jets=null,carpet=false;
    const ownSide=p=>p.att?att:def;
    for(const p of info){const cd=p.card;if(!cd){out.skip='card?'+p.card;continue;}
      const id=cd.id,own=ownSide(p);const mine=own.filter(u=>u.faction===p.faction),minei=mine.length?mine:own;
      let v=null;                                                  // DRM a favor del jugador
      if(cd.card_type==='hq'){const r=hq(id,p.att?'att':'def',own,g.turn,tgt,p.att);if(!r){out.skip='hq:'+id;continue;}
        if(p.att){aExtra+=r.s;drmA+=r.d;}else{dExtra+=r.s;drmD+=r.d;}continue;}
      const weatherCard=(cond)=>{if(!cond){return 0;}return mag(wx);};
      switch(id){
        case 'A2':v=own.some(G.german)?mag(wx):0;break;
        case 'A3':v=own.some(u=>G.ideo(u.faction)==='A')?mag(wx):0;break;
        case 'A7':v=own.some(u=>(G.ideo(u.faction)==='A'&&nat(u)!=='GE')||G.type(u)==='fortress')?1:0;break;
        case 'A8':if(!p.att&&def.some(u=>G.ideo(u.faction)==='A')&&['hills','forest','mountains','swamp'].includes(hx.terrain)){negArm=true;}v=0;break;
        case 'A9':v=p.att&&att.some(G.german)?2:0;if(!p.att)v=0;break;
        case 'A11':v=0;out.a11=true;break;
        case 'A27':jets={faction:p.faction};v=0;break;
        case 'S2':case 'S27':case 'S28':v=p.att&&att.some(u=>u.faction==='SOV')?2:0;break;
        case 'S5':case 'S6':case 'W7':{const cty=hx.country;const anyP=Object.values(g.partisans||{}).some(q=>q.hex&&H[q.hex]&&H[q.hex].country===cty);
          const fac=id==='W7'?'WEST':'SOV';v=own.some(u=>u.faction===fac)&&anyP?2:0;break;}
        case 'S7':case 'S8':case 'S9':v=own.some(u=>u.faction==='SOV')?mag(wx):0;break;
        case 'S11':if(p.att&&att.some(u=>u.faction==='SOV')&&['hills','forest','mountains','swamp'].includes(hx.terrain))tdisc=true;v=0;break;
        case 'S12':v=0;break;
        case 'W4':v=own.some(u=>u.faction==='WEST')?mag(wx):0;break;
        case 'W5':v=own.some(u=>['US','FR'].includes(nat(u)))?mag(wx):0;break;
        case 'W6':v=own.some(u=>['CA','UK','NZ'].includes(nat(u)))?mag(wx):0;break;
        case 'W9':case 'W16':v=own.some(u=>u.faction==='WEST')?1:0;break;
        case 'W15':carpet=true;v=0;break;
        case 'W17':v=p.att&&att.some(u=>nat(u)==='US'&&G.cat(u)==='arm')?mag(wx):0;break;
        default:out.skip='cc:'+id;continue;}
      if(p.att)drmA+=v;else drmD+=v;}
    // ---- fuerza del atacante ----
    const opId=g.perf&&g.perf.op;const act=(g.perf&&g.perf.active)||[];
    let shockOrder=act.includes('SHOCK');let freeDrm=0;
    if(opId&&opId.startsWith('free_')){const cid=opId.slice(5);const fs=wx==='fair'||wx==='snow';
      if(cid==='S3'){shockOrder=true;if(g.weather==='fair'||g.weather==='snow')freeDrm=2;}
      else if(cid==='S25'){shockOrder=true;if(g.weather==='fair'||g.weather==='snow')freeDrm=1;}
      else if(cid==='S30'){shockOrder=true;if(o.freeFirst&&(g.weather==='fair'||g.weather==='snow'))freeDrm=1;}
      else if(cid==='W12'){if(g.weather==='fair')freeDrm=2;}
      else if(cid==='W21'){if(g.weather==='fair')freeDrm=1;}
      else if(cid==='A23'){if(wx==='fair'&&att.some(u=>G.cat(u)==='arm'))freeDrm=2;}
      else out.skip='free:'+cid;}
    let a=att[0]?c.primary.steps:0;a+=aExtra;a+=c.flankers.length;
    if(F==='SOV')for(const u of att)if(G.type(u)==='shock'&&shockOrder)a+=1;
    if(!negArm)for(const u of att)if(G.cat(u)==='arm'){if(wx==='snow')a+=1;else if(wx==='fair')a+=G.german(u)?2:1;}
    // aire
    const jA=jets&&jets.faction===F?{faction:F,n:1}:null,jD=jets&&jets.faction===defFac?{faction:defFac,n:1}:null;
    const jetsAtt=info.some(p=>p.card&&p.card.id==='A27'&&p.att),jetsDef=info.some(p=>p.card&&p.card.id==='A27'&&!p.att);
    let airA=airIn(g,F,tgt,jetsAtt?{faction:F,n:1}:null),airD=airIn(g,defFac,tgt,jetsDef?{faction:defFac,n:1}:null);
    // élites
    let eA=att.filter(G.elite).length+airA.e,eD=def.filter(G.elite).length+airD.e;
    if(att.length&&F==='WEST'&&c.airdropMarker)eA+=0;
    if(eA>eD)a+=1;
    const cA=att.filter(G.consc).length,cD=def.filter(G.consc).length;if(cA>cD)a-=1;
    if(att.some(u=>G.german(u)||G.ideo(u.faction)==='W'))a+=1;
    // ---- fuerza del defensor ----
    let d=loneP?1:def.reduce((t,u)=>t+u.steps,0);d+=dExtra;
    if(eD>eA)d+=1;
    if(cD>cA)d-=1;
    if(def.some(u=>G.german(u)||G.ideo(u.faction)==='W'))d+=1;
    const partStack=def.some(u=>G.ideo(u.faction)==='A')&&c.partsStack>0;
    const bh=(g.beach.markers||[]).find(b=>b.status==='map'&&b.hex===tgt);
    let tmod=0;const cityOk=bh?!!bh.mulberry:!!(hx.city||hx.port);
    if(cityOk)tmod+=1;
    if(!tdisc){if(hx.terrain==='hills'||hx.terrain==='forest')tmod+=2;else if(hx.terrain==='mountains'||hx.terrain==='swamp')tmod+=3;}
    let wmod=0;const sds=att.map(u=>G.side(u.hex,tgt));
    if(sds.length&&sds.every(s=>s&&(s.river||s.beach||s.strait)))wmod=Math.max(...sds.map(s=>s.strait?3:s.beach?2:1));
    if(partStack){tmod=0;wmod=0;}
    d+=tmod+wmod;
    out.a=a;out.d=d;out.diff=a-d;out.col=Math.max(-4,Math.min(8,a-d));
    // ---- dado ----
    let mod=drmA+freeDrm+evBonus(g,F);
    if(def.some(u=>G.type(u)==='fortress'))mod-=2;
    mod+=wx==='snow'?-2:wx==='mud'?-3:0;
    let sup=airA.n>airD.n||(airA.n===airD.n&&airA.e>airD.e)?1:(airD.n>airA.n||(airD.n===airA.n&&airD.e>airA.e)?-1:0);
    if(carpet&&sup===0){const westAtt=info.find(p=>p.card&&p.card.id==='W15');sup=(westAtt&&westAtt.att)?1:-1;}
    if(wx==='fair')mod+=2*sup;else if(wx==='snow')mod+=sup;
    if(loneP&&sup===-1)mod-=(wx==='fair'?-2:wx==='snow'?-1:0);   // el defensor aéreo no aplica a un partisano solo
    if(def.some(u=>G.type(u)==='airdrop'))mod+=2;
    const iso=us=>{const l=us.map(u=>u.iso||0);return l.includes(3)?3:l.includes(1)?1:0;};
    const iD=iso(def),iA=iso(att);mod+=iD===3?3:iD===1?1:0;mod-=iA===3?3:iA===1?1:0;
    mod-=drmD;
    out.mod=mod;out.parts={drmA,drmD,freeDrm,ev:evBonus(g,F),sup,wx,fort:def.some(u=>G.type(u)==='fortress')};out.sup=sup;out.wx=wx;out.airA=airA;out.airD=airD;out.tdisc=tdisc;out.negArm=negArm;
    return out;}
  return {model,CARD,lookup,airIn,airDist,hq,isEL};
}
module.exports={make};
