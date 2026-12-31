// A12: «with your defending German unit with a valid retreat route. 1. Eliminate all defending forts (if any) then retreat remaining defenders one hex. 2. Attacking units may advance into the vacated hex. 3. End the combat.»
const ct=require('./cardtest');const {loadDF,mkrng}=require('./lib');const {build}=require('./geom');const {make}=require('./mon62');
const DF=loadDF();const G=build(DF);const {En,CL}=DF;const rng=mkrng(+process.env.SEED||62222);
const out={runs:0,played:0,viol:{},ex:[],types:{}};
const bad=(k,m)=>{out.viol[k]=(out.viol[k]||0)+1;if(out.ex.length<8)out.ex.push(k+': '+m);};
const sn0=ct.snaps.filter(s=>['OKH','OKW'].includes(s.D));
for(let i=0;i<(+process.env.N||600);i++){
  const sn=rng.pick(sn0);const g=CL.deserialize(sn.ser);const mon=make(DF,{G});
  for(const f of ['OKH','OKW','SOV','WEST'])g.hands[f]=['OKH','OKW'].includes(f)?['A12']:[];
  // fuerza escenarios: fortaleza en la defensa a veces (voltea fort_troops→fortress no es posible en general): se deja el estado tal cual
  let a=sn.a;let played=false,before=null;out.runs++;let rolled=false;
  for(let k=0;k<16;k++){
    mon.before(g,a);g.notices=[];try{En.step(g,a);}catch(e){break;}const nots=g.notices;mon.after(g,a,nots,{steps:k});
    if(nots.some(n=>n.type==='combat_roll'))rolled=true;
    const q=g.pending;if(played){out.types[q?q.type:'null']=(out.types[q?q.type:'null']||0)+1;
      if(rolled)bad('A12-ROLLED','hubo tirada tras A12');
      if(q&&q.type==='retreat'){ // modelo propio ya comparado por el monitor (RET-OPT); aquí: fortalezas eliminadas
        const T=g.combat.target;const left=G.combatUnits(g).filter(u=>u.hex===T&&G.type(u)==='fortress');
        if(left.length)bad('A12-FORT','fortalezas siguen tras A12: '+left.length);
        if(q.hexes!==1)bad('A12-HEXES','retirada '+q.hexes+' hexes (texto: uno)');}}
    if(!q)break;
    if(q.type==='combat_cards'){const opt=(q.options||[]).some(x=>x.card==='A12');
      if(q.role==='def'&&q.cardType==='combat'&&['OKH','OKW'].includes(q.faction)&&opt){const T=g.combat.target;before={forts:G.combatUnits(g).filter(u=>u.hex===T&&G.type(u)==='fortress').length,n:G.combatUnits(g).filter(u=>u.hex===T).length};a={t:'decide',d:{play:['A12']}};played=true;out.played++;continue;}
      a={t:'decide',d:{play:[]}};continue;}
    if(q.type==='retreat'){const pick={};for(const id in q.options)if(q.options[id].length)pick[id]=q.options[id][0];a={t:'decide',d:{moves:pick,partisanMoves:{}}};continue;}
    if(q.type==='advance'){a={t:'decide',d:{advance:q.options.map(o=>o.id).slice(0,q.max),flip:[]}};continue;}
    if(q.type==='combat_confirm'||q.type==='combat_fw'){if(q.type==='combat_fw')out.fw=(out.fw||0)+1;a={t:'decide',d:{ok:true}};continue;}
    if(q.type==='react_offer'||q.type==='fate_offer'){a={t:'decide',d:{play:false}};continue;}
    if(q.type==='air_rebase'){a={t:'decide',d:q.options.length?{hex:q.options[0]}:{area:q.areas[0]}};continue;}
    break;}
  for(const k in mon.vc||{})bad('MON-'+k,JSON.stringify(mon.viol.find(v=>v.id===k)).slice(0,300));
}
console.log(JSON.stringify(out));
