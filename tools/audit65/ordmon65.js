// audit65 — monitor de órdenes generales 7.10 Material Shortages / 7.11 Command Failure / 7.12 Re-Seed (modelo propio del texto).
// 7.10: sólo Axis; el Eje opuesto elige descartar una carta de acción (no disponible sin cartas) o pagar 3 de iniciativa.
// 7.11: sólo Axis; el activo tira un dado; el Eje opuesto paga iniciativa igual al dado (1..6).
// 7.12: sólo si no hay marcadores válidos en la pista (ambas caras) y ≥1 en la copa; obligatoria si además no hay marcador en planificación;
//       al ejecutarse: todos los marcadores de la pista vuelven a la copa y se roba para llenar las casillas 1..10 en orden. Coste 3.
const AX=f=>f==='OKH'||f==='OKW';const other=f=>f==='OKH'?'OKW':'OKH';
function make(DF){
  const M={viol:[],counts:{cmdfail:0,matshort:0,discard:0,pay:0,reseed_offered:0,reseed_done:0,reseed_must:0},steps:0,pre:null};
  const v=(id,msg)=>M.viol.push({id,step:M.steps,msg});
  M.before=(g,a)=>{
    let offers=[];try{offers=DF.En.legalActions(g);}catch(e){}
    M.pre={active:g.active,pending:g.pending?JSON.parse(JSON.stringify(g.pending)):null,hands:Object.fromEntries(Object.entries(g.hands||{}).map(([k,x])=>[k,(x||[]).length])),
      init:Object.fromEntries(Object.entries(g.init.markers).map(([k,x])=>[k,x.pos+91*x.circ])),track:(g.track||[]).slice(),cup:(g.cup||[]).slice(),
      reseedOffered:offers.some(o=>o.t==='reseed'||o.kind==='reseed'),picks:offers.filter(o=>o.t==='pick').length,offers:offers.map(o=>o.t+':'+(o.kind||'')).slice(0,40),
      planning:g.orders&&g.active&&g.orders[g.active]?g.orders[g.active].planning:undefined};
    const valid=offers.filter(o=>o.t==='pick'||o.t==='toPlanning').length;const pl=offers.filter(o=>o.t==='pickPlanning').length;
    if(g.phase==='pick'){
      if(M.pre.reseedOffered&&valid>0)v('RESEED-WITH-VALID','reseed ofrecido con '+valid+' marcadores válidos en la pista');
      if(!M.pre.reseedOffered&&valid===0&&(g.cup||[]).length>0)v('RESEED-MISSING','sin marcadores válidos y copa con '+(g.cup||[]).length+' pero reseed no ofrecido; ofertas '+offers.map(o=>o.t).join(','));
      if(M.pre.reseedOffered&&pl===0){M.counts.reseed_must++;const extra=offers.filter(o=>o.t!=='reseed'&&o.t!=='freeAttack');if(extra.length)v('RESEED-MUST','reseed obligatoria pero hay otras ofertas '+extra.map(o=>o.t).join(','));}
    }
    if(M.pre.reseedOffered){M.counts.reseed_offered++;
      if(!(M.pre.cup.length>0))v('RESEED-EMPTY-CUP','reseed ofrecido con la copa vacía');}
    M.steps++;
  };
  M.after=(g,a,nots)=>{
    const P=M.pre;if(!P)return;
    for(const n of nots||[]){
      if(n.type==='command_failure'){M.counts.cmdfail++;
        if(!AX(P.active))v('CMDFAIL-NONAXIS','Command Failure jugado por '+P.active);
        const faceUp=[g.events.spent,g.events.current,g.events.pending].filter(Boolean);const mod=faceUp.includes('E8')?1:0; /* 'High Command' (Axis +1 a cada tirada, texto de la carta) */
        if(!(n.die>=1+mod&&n.die<=6+mod))v('CMDFAIL-DIE','dado '+n.die+' mod '+mod+' cartas '+faceUp.join(','));
        const ini=(nots||[]).find(x=>x.type==='initiative'&&x.faction===other(P.active));
        if(!ini||ini.amount!==n.die)v('CMDFAIL-PAY','esperado '+n.die+' a '+other(P.active)+' obtenido '+JSON.stringify(ini));}
      if(n.type==='material_shortages'){M.counts.matshort++;
        if(!AX(P.active))v('MATSHORT-NONAXIS','jugado por '+P.active);
        if(n.opponent!==other(P.active))v('MATSHORT-OPP','oponente '+n.opponent);
        const pd=g.pending;if(!pd||pd.type!=='choice'||pd.faction!==other(P.active))v('MATSHORT-PENDING','pendiente '+JSON.stringify(pd).slice(0,120));
        else{const hand=(g.hands[pd.faction]||[]).length;const hasD=pd.options.some(o=>o.id==='discard');const pay=pd.options.find(o=>o.id==='pay');
          if(hasD!==(hand>0))v('MATSHORT-DISCARD-AVAIL','mano '+hand+' discard='+hasD);if(!pay||pay.initiative!==3)v('MATSHORT-PAY3','pay '+JSON.stringify(pay));}}
    }
    // Fate (W1/A1/S1): al jugarla, la carta sale de la mano y va al descarte (conocido FP históricos: orden A1/W1)
    for(const n of nots||[])if(n.type==='card_played'&&n.fate){M.counts.fate=(M.counts.fate||0)+1;const f=n.faction;
      if((g.hands[f]||[]).includes(n.card))v('FATE-IN-HAND','la carta '+n.card+' sigue en la mano de '+f);
      const inDisc=Object.values(g.decks||{}).some(d=>(d.discard||[]).includes(n.card));if(!inDisc)v('FATE-NOT-DISCARDED','la carta '+n.card+' no está en ningún descarte');}
    // A14 Reichswerke: «Draw 2 cards then discard 1 card» (al inicio de una orden del Eje)
    for(const n of nots||[])if(n.type==='card_played'&&n.card==='A14'){const f=n.faction||P.active;M.a14={f,hand0:P.hands[f],seen:false};M.counts.a14=(M.counts.a14||0)+1;
      const dr=(nots||[]).filter(x=>x.type==='action_draw'&&(x.faction===undefined||x.faction===f));if(dr.length!==2)v('A14-DRAW','robos '+dr.length);
      if(!AX(f))v('A14-FACTION','jugada por '+f);
      if(!g.pending||g.pending.type!=='sit_discard')v('A14-DISCARD-PENDING','pendiente '+(g.pending&&g.pending.type));else M.a14.seen=true;}
    if(M.a14&&M.a14.seen&&!(nots||[]).some(x=>x.type==='card_played'&&x.card==='A14')&&(!g.pending||g.pending.type!=='sit_discard')){
      const h=(g.hands[M.a14.f]||[]).length;if(h!==M.a14.hand0)v('A14-HAND','mano '+M.a14.hand0+'→'+h+' (esperado igual: -1 carta jugada +2 robadas -1 descartada)');M.a14=null;}
    // resolución de la elección
    if(P.pending&&P.pending.type==='choice'&&P.pending.options&&P.pending.options.some(o=>o.id==='pay')&&a&&a.t==='decide'&&a.d&&a.d.choice){
      const ch=a.d.choice;const f=P.pending.faction;
      if(ch==='pay'){M.counts.pay++;const ini=(nots||[]).find(x=>x.type==='initiative'&&x.faction===f);if(!ini||ini.amount!==3)v('MATSHORT-PAY-RESULT','esperado 3 a '+f+' obtenido '+JSON.stringify(ini));}
      if(ch==='discard'){M.counts.discard++;const h=(g.hands[f]||[]).length;if(h!==P.hands[f]-1)v('MATSHORT-DISCARD-RESULT','mano '+P.hands[f]+'→'+h);}
    }
    if(a&&(a.t==='reseed'||a.kind==='reseed')){M.counts.reseed_done++;
      const t=g.track||[];const filled=t.filter(Boolean).length;const exp=Math.min(10,P.cup.length+P.track.filter(Boolean).length);
      if(filled!==exp)v('RESEED-FILL','casillas llenas '+filled+' esperadas '+exp);
      for(let i=0;i<exp;i++)if(!t[i])v('RESEED-ORDER','hueco en casilla '+(i+1));
      const all=[...P.cup,...P.track.filter(Boolean)].sort().join();const now=[...g.cup,...t.filter(Boolean)].sort().join();if(all!==now)v('RESEED-CONSERVE','los marcadores no se conservan');
      const ini=(nots||[]).find(x=>x.type==='initiative'&&x.faction===P.active);if(!ini||ini.amount!==3)v('RESEED-COST','coste esperado 3, obtenido '+JSON.stringify(ini));}
  };
  return M;
}
module.exports={make};
