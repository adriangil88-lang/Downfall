// audit64 — monitor de pendientes Recruit/Mechanize en partidas IA (rb 7.6/7.7, p.25): Recruit = 4 pasos de infantería; Soviético ≤1 paso a Shock; Eje ≥1 paso a menor si es posible; Mechanize: pasos del marcador y reserva (WAR) sólo Oeste.
// Los pasos concretos por marcador (OKW 1, resto 2; Recruit 4) NO son verificables en el texto del libro (sólo figuras p.25: 4 y 2) -> NOVERIF64.
const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();
const seen={rec:0,mech:0};const bad=[];
const mon={after(g){const p=g.pending;if(!p)return;
  if(p.type==='reinforce'&&!p.post&&p.kind==='inf'&&p.n===4){seen.rec++;const ax=p.faction==='OKH'||p.faction==='OKW';
    if((p.maxShock||null)!==(p.faction==='SOV'?1:null))bad.push({k:'maxShock',f:p.faction,v:p.maxShock});if(!!p.mustMinor!==ax)bad.push({k:'mustMinor',f:p.faction,v:p.mustMinor});}
  if(p.type==='mechanize'){seen.mech++;if(p.kind!=='arm')bad.push({k:'mech-kind'});if(p.faction!=='WEST'&&p.war)bad.push({k:'war-no-oeste',f:p.faction});}}};
for(const [sc,seed] of [['Campaign',19201],['Husky',19202],['Campaign',19203]]){runGame(DF,{scenario:sc,seed,mode:'normal',maxSteps:+process.env.MAXSTEPS||1500,twin:false,monitors:[mon]});}
console.log('RECMON64',JSON.stringify(seen),'fallos',bad.length);console.log(JSON.stringify(bad.slice(0,5)));
