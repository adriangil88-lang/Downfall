// audit62 — monitor Recruit/Mechanize/eventos de refuerzo (7.6, 7.7, 10.2): conjuntos de candidatos «añadir paso» y «entrar de la reserva».
// Elegibilidad (texto): infantería = unidad de categoría infantería (leg, motorizada, shock, aerotransportada, tropas de fortín), blindada = tank/mecanizada;
// «no está a plena fuerza» (steps < maxSteps de la cara actual) y «puede trazar suministro a una fuente de su nacionalidad» (entrada R.supplied del motor: dato compartido, ver NOVERIF62).
const {build}=require('./geom');
function make(DF,{G}={}){
  const map=DF.En.getMap();const mon={viol:[],counts:{},skips:{}};const geo=DF.geo;
  const viol=(id,msg,x)=>{mon.viol.push({id,msg,step:mon.step,...x});mon.counts[id]=(mon.counts[id]||0)+1;};const chk=k=>mon.counts[k]=(mon.counts[k]||0)+1;
  const def=u=>geo.unitDefs[u.gpid];const type=u=>{const d=def(u);return u.back?d.typeBack:d.typeFront;};
  const cat=u=>{const t=type(u);return t==='tank'||t==='mechanized'?'arm':t==='fortress'?'fort':'inf';};
  const isPool=u=>/Force Pool/.test(u.box||'');
  const onMap=u=>!u.removed&&(u.hex||(u.box&&!/Force Pool|Pending|Eliminated|Turn \d|Unused/.test(u.box)));
  mon.step=0;let lastKey=null;
  mon.before=(g,a)=>{mon.step++;const p=g.pending;if(!p||(p.type!=='reinforce'&&p.type!=='mechanize'))return;
    const key=p.type+'|'+g.turn+'|'+p.faction+'|'+p.kind+'|'+p.n+'|'+(p.addCandidates||[]).join(',');if(key===lastKey)return;lastKey=key;
    const F=p.unitFaction||p.faction,want=p.kind==='inf'?'inf':'arm';
    const exp=new Set(),poolExp=new Set();
    for(const u of Object.values(g.units)){if(u.faction!==F||u.removed)continue;
      if(p.nation&&u.nation!==p.nation&&p.nation!=='*')continue;
      if(p.minorOnly&&u.nation==='GE')continue;
      if(p.noElite&&def(u).elite)continue;   // A28: «no pueden usarse en una unidad de élite»
      if(onMap(u)){const d=def(u);if(cat(u)!==want)continue;if(u.steps>=d.maxSteps)continue;
        let sup;try{sup=DF.R.supplied(g,map,u,{});}catch(e){sup=null;}
        if(sup&&(sup===true||sup.ok!==false))exp.add(u.id);}
      else if(isPool(u)&&p.kind==='inf'&&cat(u)==='inf'&&type(u)!=='fortress')poolExp.add(u.id);}
    const have=new Set(p.addCandidates||[]);
    const miss=[...exp].filter(x=>!have.has(x)),extra=[...have].filter(x=>!exp.has(x));
    if(miss.length||extra.length)viol('REC-CAND-'+p.type+'-'+p.kind,'candidatos distintos: faltan '+miss.map(i=>g.units[i].name)+' sobran '+extra.map(i=>g.units[i].name),{faction:p.faction,turn:g.turn,nation:p.nation});else chk('REC-CAND-OK');
    if(p.type==='reinforce'&&p.kind==='inf'&&p.pool){const hp=new Set(p.pool);const m2=[...poolExp].filter(x=>!hp.has(x)),e2=[...hp].filter(x=>!poolExp.has(x));
      if(!p.nation&&!p.minorOnly){if(m2.length||e2.length)viol('REC-POOL','reserva distinta: faltan '+m2.map(i=>g.units[i].name)+' sobran '+e2.map(i=>g.units[i].name),{faction:p.faction,turn:g.turn});else chk('REC-POOL-OK');}else chk('REC-POOL-SKIP');}
  };
  return mon;}
module.exports={make};
