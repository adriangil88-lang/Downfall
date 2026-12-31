// audit65 — desempates de fin de partida (rb 13): final turno 8 periodo 3 y VE-Day. Modelo propio:
// final T8p3: gana el lado con más PV; empate → quien controla Berlín (3420); empate → más cartas en mano (SOV vs WEST); empate → sin ganador.
// VE-Day: gana el lado con más PV; empate → más partisanos en juego; empate → quien controla Berlín.
const {loadDF,mkrng}=require('./lib');const DF=loadDF();const V=DF.__VP;const rng=mkrng(65777);
let n=0,bad=[];
for(let i=0;i<4000;i++){
  const vp=rng()<0.5?0:rng.int(21)-10;const ber=rng.pick([undefined,'SOV','WEST','SOV','WEST']);
  const a=rng.int(4),b=rng()<0.4?a:rng.int(4);
  const e={vp,objectives:ber?{3420:ber}:{}};
  // final T8p3 (modelo propio)
  let want;if(vp!==0)want={winner:vp>0?'SOV':'WEST'};else if(ber)want={winner:ber};else if(a!==b)want={winner:a>b?'SOV':'WEST'};else want={winner:null};
  const got=V.turn8(e,'3420',{SOV:a,WEST:b});n++;if((got.winner||null)!==want.winner)bad.push({k:'T8',vp,ber,a,b,got:got.winner,want:want.winner});
  // VE-Day
  let w2;if(vp!==0)w2=vp>0?'SOV':'WEST';else if(a!==b)w2=a>b?'SOV':'WEST';else w2=ber||null;
  const g2=V.veDay(e,'3420',{SOV:a,WEST:b});n++;if((g2.winner||null)!==w2)bad.push({k:'VE',vp,ber,a,b,got:g2.winner,want:w2});
}
console.log('T8TIE65 casos',n,'fallos',bad.length);console.log(bad.slice(0,5).map(x=>JSON.stringify(x)).join('\n'));
