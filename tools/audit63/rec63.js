// audit63 — MODELO PROPIO de Recruit (7.6), Mechanize (7.7), reserva blindada occidental (7.7.3) — sólo conjuntos de legalidad.
// Escrito desde el TEXTO: categorías (rb p.10), AXIS MINOR (2.1.2), suministro (11, sup63.js), apilamiento (A.1), entrada desde la reserva (7.6.2).
const SUP=require('./sup63');
const IDEO=SUP.IDEO;
const INF=new Set(['leg','motorized','fort_troops','garrison','airborne','shock']);
const ARM=new Set(['tank','mechanized']);
const AREAS=['United Kingdom','United States','African Colonies']; // áreas occidentales fuera de mapa sin límite de apilamiento
function model(DF,g,map){
  const defs=DF.geo.unitDefs;const M=SUP.build(DF,g,{beach:false});
  const cur=u=>{const d=defs[u.gpid];return u.back&&d.typeBack?d.typeBack:d.typeFront;};
  const other=u=>{const d=defs[u.gpid];return u.back?d.typeFront:d.typeBack;};
  const cat=u=>{const t=cur(u);return INF.has(t)?'inf':ARM.has(t)?'arm':'fort';};
  const onMap=u=>u.hex&&!u.removed;
  const inArea=u=>!u.hex&&!u.removed&&AREAS.includes(u.box);
  const stackPips=(u)=>u.hex&&u.hex!=='1234'?Object.values(g.units).filter(o=>o.hex===u.hex&&!o.removed&&IDEO(o.faction)===IDEO(u.faction)).reduce((a,o)=>a+o.steps,0):0;
  const supplied=u=>M.trace(u);
  const addCand=(fac,kind)=>Object.values(g.units).filter(u=>u.faction===fac&&(onMap(u)||inArea(u))&&cat(u)===kind&&u.steps<defs[u.gpid].maxSteps&&stackPips(u)<6&&defs[u.gpid].nation!=='YU'&&(M.badge(u)&&u.hex?true:supplied(u))).map(u=>u.id).sort();
  const flipCand=(fac)=>Object.values(g.units).filter(u=>u.faction===fac&&(onMap(u)||inArea(u))&&!u.back&&INF.has(cur(u))&&['leg','motorized'].includes(cur(u))&&ARM.has(other(u)||'')&&(M.badge(u)&&u.hex?true:supplied(u))).map(u=>u.id).sort();
  const isPool=u=>!u.hex&&!u.removed&&/Force Pool/i.test(u.box||'');
  const poolInf=fac=>Object.values(g.units).filter(u=>u.faction===fac&&isPool(u)&&cat(u)==='inf'&&defs[u.gpid].nation!=='YU').map(u=>u.id).sort();
  const entry=(u)=>{const d=defs[u.gpid];let nat=d.nation;if(nat==='YU')return[];if(nat==='FR_VICHY')nat='FR';const ide=IDEO(u.faction);const out=[];
    for(const h in M.H){const x=M.H[h];if(x.kind!=='land'||x.flag!==nat)continue;if(M.ctl(h)!==ide)continue;
      const here=Object.values(g.units).filter(o=>o.hex===h&&!o.removed&&IDEO(o.faction)===ide);if(h!=='1234'&&(here.length>=2||here.reduce((a,o)=>a+o.steps,0)+1>6))continue;out.push(h);}
    if(nat==='VLASOV')for(const h of ['3230','3528']){const here=Object.values(g.units).filter(o=>o.hex===h&&!o.removed&&IDEO(o.faction)===ide);if(M.ctl(h)===ide&&here.length<2&&here.reduce((a,o)=>a+o.steps,0)+1<=6)out.push(h);}
    // áreas occidentales fuera de mapa
    const A={'United States':['US','CA'],'United Kingdom':['UK'],'African Colonies':['UK']};
    if(ide==='WEST')for(const [k,fl] of Object.entries(A))if(fl.includes(nat))out.push('area:'+k);
    return [...new Set(out)].sort();};
  const minor=u=>{const n=defs[u.gpid].nation;return (u.faction==='OKH'||u.faction==='OKW')&&n!=='GE';};
  return {M,cur,cat,addCand,flipCand,poolInf,entry,minor,supplied,stackPips};
}
module.exports={model,INF,ARM};
