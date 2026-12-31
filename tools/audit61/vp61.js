// audit61 — PV (13.1) y fin por 10 PV / rendición, sondeo directo con estados fabricados (los juegos casi nunca llegan a ±10)
// Esperado desde el texto: ganar control de un objetivo +1 para ese bando (+2 si se lo quitas al enemigo); perderlo sin que lo tome el enemigo -1; PV acotado a ±10;
// 10 PV (o -10) gana al instante; si Alemania se rinde (todos los objetivos salvo Oslo) gana quien tenga más PV.
function check(DF,viol){const V=DF.__VP;if(!V)return 'sin gancho __VP';const val=x=>x==='SOV'?1:x==='WEST'?-1:0;let n=0;
  const key=Object.keys(V.OBJ)[0];
  for(const prev of [null,'SOV','WEST'])for(const next of [null,'SOV','WEST'])for(let vp=-10;vp<=10;vp++){
    const e={objectives:prev?{[key]:prev}:{},vp};const r=V.setControl(e,key,next);n++;
    if(prev===next){if(r!==null||e.vp!==vp)viol('VP-NOCHANGE','sin cambio prev '+prev+' vp '+vp+' -> '+e.vp);continue;}
    const exp=Math.max(-10,Math.min(10,vp+val(next)-val(prev)));
    if(e.vp!==exp)viol('VP-DELTA-UNIT','prev '+prev+' next '+next+' vp '+vp+' esperado '+exp+' motor '+e.vp);
    if((e.objectives[key]||null)!==next)viol('VP-OBJ-UNIT','objetivo '+key+' esperado '+next+' motor '+e.objectives[key]);}
  for(let vp=-11;vp<=11;vp++){const r=V.check({objectives:{},vp,turn:1,partisans:{}},{});
    const exp=vp>=10?'SOV':vp<=-10?'WEST':null;const got=r?r.winner:null;
    if(got!==exp)viol('END-VP10-UNIT','vp '+vp+' ganador esperado '+exp+' motor '+got);}
  return n;}
module.exports={check};
