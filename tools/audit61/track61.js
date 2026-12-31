// audit61 — Pista de Iniciativa leída de la imagen del mapa (espacios de evento y comienzo de periodos de clima): Soviético 7,28,56,77 (estrella roja);
// OKW 14,42,70 (cruz gris oscura); OKH 35,63 (+91 fin; no recortado) (cruz gris clara); Oeste 21,49,84 (estrella verde); Clima 2 en 31, Clima 3 en 61 (rótulos «START Weather»).
const EV={SOV:[7,28,56,77],OKW:[14,42,70],OKH:[35,63,91],WEST:[21,49,84]};
function check(DF,viol){const I=DF.I;
  for(const F in EV){const init=I.makeInit({SOV:0,OKW:0,OKH:0,WEST:0});const got=[];for(let k=1;k<=91;k++){const r=I.advance(init,F,1);if(r.passed.length)got.push(init.markers[F].pos);}
    if(JSON.stringify(got)!==JSON.stringify(EV[F]))viol('TRACK-EVENTS',F+' espacios de evento motor '+got+' imagen '+EV[F]);}
  for(let p=1;p<=91;p++){const e=p>=61?3:p>=31?2:1;if(I.periodOf(p)!==e)viol('TRACK-PERIOD','espacio '+p+' periodo motor '+I.periodOf(p)+' esperado '+e);}
  if(I.SIZE!==91)viol('TRACK-SIZE','tamaño '+I.SIZE);}
module.exports={check};
if(require.main===module){const {loadDF}=require('./lib');const bad=[];check(loadDF(process.argv[2]),(i,m)=>bad.push(i+' '+m));console.log('pista: discrepancias',bad.length,bad.join(' | '));}
