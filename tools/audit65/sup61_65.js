// audit65 — dictamen de los 61 casos de suministro «liberal≠conservadora» (35 supdiff + 26 supsyn): modelo propio completo (literal) + 2 lecturas alternativas
const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const MOV=require('./mov64');const fs=require('fs');
const DF=loadDF();const NAT={GE:['OKW','GE'],IT:['OKW','IT'],SU:['SOV','SU'],FR:['WEST','FR'],NZ:['WEST','NZ'],BG:['OKW','BG'],RO:['OKH','RO'],HU:['OKH','HU'],SK:['OKH','SK'],FI:['OKH','FI']};
const A=[...JSON.parse(fs.readFileSync('out/amb_supdiff65.json')),...JSON.parse(fs.readFileSync('out/amb_supsyn65.json'))];
// modelos: leen sólo datos del mapa (raíl, terreno, adyacencia). reading: 'LIT' (prefijo ≤3 hexes de cualquier tipo, luego sólo raíl), 'L' (raíl no cuenta para los 3), 'T3' (el 3er hex ya sólo raíl)
function model(M,S,X,diffH,reading,FLAG){const isSrc=h=>M.H[h]&&M.H[h].flag===FLAG;const seen=new Set();const q=[{h:X,k:0,p2:false,route:''}];seen.add(X+'|0|false');
  while(q.length){const c=q.shift();if(isSrc(c.h))return c.route||'-';
    for(const n of M.adj(c.h)){if(!M.isLand(n))continue;const sd=M.side(c.h,n);const rail=!!sd.rail;
      if(!rail&&(diffH(c.h)||diffH(n)))continue;
      let nk=c.k,p2=c.p2;
      if(reading==='LIT'){ if(c.p2&&!rail)continue; nk=Math.min(3,c.k+1); if(nk>=3)p2=true; }
      else if(reading==='T3'){ if(c.k>=2&&!rail)continue; nk=Math.min(2,c.k+1); if(nk>=2)p2=true; }
      else { nk=rail?c.k:c.k+1; if(nk>3)continue; }
      const key=n+'|'+nk+'|'+p2;if(seen.has(key))continue;seen.add(key);q.push({h:n,k:nk,p2,route:c.route+(rail?'R':'N')});}}
  return null;}
const rows=[];let FL=null;
for(const c of A){
  let g,map,M,diffH;FL=c.src==='supdiff'?DF.En.getMap(DF.createGame('Campaign',1)).hexes[c.S].flag:'SU';const w=c.w||(c.terr==='mountains'?'snow':'mud');
  if(c.src==='supdiff'){const [fac,nat]=NAT[DF.En.getMap(DF.createGame('Campaign',1)).hexes[c.S].flag];const ideo=MOV.IDEO(fac);g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.weather=w;for(const f of Object.values(g.fleets))f.area='Unused';for(const k in g.cityControl)g.cityControl[k]=ideo;map=syncBeach(DF,g);M=MOV.build(DF,g);const H=map.hexes;diffH=h=>(H[h].terrain==='mountains'&&w==='snow')||(H[h].terrain==='swamp'&&w==='mud');
    const lit=model(M,c.S,c.X,diffH,'LIT',FL),l=model(M,c.S,c.X,diffH,'L',FL),t3=model(M,c.S,c.X,diffH,'T3',FL);
    rows.push({...c,lit,l,t3,w});}
  else{ // supsyn: reconstruir el mapa sintético
    g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.weather=w;for(const f of Object.values(g.fleets))f.area='Unused';for(const k in g.cityControl)g.cityControl[k]='SOV';map=syncBeach(DF,g);const H=map.hexes;
    const s1=map.side(c.X,c.mh),s2=map.side(c.mh,c.S);const sv=[s1.rail,s2.rail,H[c.mh].terrain];H[c.mh].terrain=c.terr;s1.rail=!!c.r1;s2.rail=!!c.r2;
    try{M=MOV.build(DF,g);diffH=h=>(M.terr(h)==='mountains'&&w==='snow')||(M.terr(h)==='swamp'&&w==='mud');
      const lit=model(M,c.S,c.X,diffH,'LIT',FL),l=model(M,c.S,c.X,diffH,'L',FL),t3=model(M,c.S,c.X,diffH,'T3',FL);rows.push({...c,lit,l,t3,w});}
    finally{s1.rail=sv[0];s2.rail=sv[1];H[c.mh].terrain=sv[2];}}
}
let n=0,agreeLit=0,t3diff=0;const out=[];
rows.forEach((r,i)=>{const litB=!!r.lit,lB=!!r.l,t3B=!!r.t3;const ok=litB===r.eng;if(ok)agreeLit++;if(t3B!==litB)t3diff++;
  r.cls=!ok?'VIOLACIÓN?':(litB===lB?'conforme':'conforme (literal); lectura liberal L distinta');
  out.push(r);});
fs.writeFileSync('out/sup61_65.json',JSON.stringify(out));
console.log('casos',rows.length,'motor==LIT',agreeLit,'LIT!=T3',t3diff,'LIT!=L',rows.filter(r=>!!r.lit!==!!r.l).length);
const cnt={};for(const r of rows){const k='eng='+r.eng+' lit='+!!r.lit+' L='+!!r.l+' T3='+!!r.t3;cnt[k]=(cnt[k]||0)+1;}console.log(cnt);
