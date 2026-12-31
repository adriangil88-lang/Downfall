// audit65 — suministro terrestre COMPLETO (cualquier fuente de la nacionalidad, ≤3 hexes de cualquier tipo, luego sólo raíl) contra el motor en todo el mapa,
// y recuento de cuántos hexes distinguirían las lecturas alternativas L (el raíl no cuenta para los 3) y T3 (el 3er hex ya sólo raíl)
const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const MOV=require('./mov64');
const DF=loadDF();const NAT={GE:['OKW','GE'],SU:['SOV','SU'],FR:['WEST','FR'],IT:['OKW','IT'],RO:['OKH','RO'],HU:['OKH','HU']};
const g0=DF.createGame('Campaign',1);const m0=DF.En.getMap(g0);const H=m0.hexes;
let comps=0,diffs=[],lDiff=0,t3Diff=0,engL=0,engT3=0;const wset=(process.env.WEATHERS||'fair,snow,mud').split(',');
function reach(M,X,diffH,reading,FLAG,ctrl){const seen=new Set([X+'|0|false']);const q=[{h:X,k:0,p2:false}];
  while(q.length){const c=q.shift();if(H[c.h].flag===FLAG&&ctrl(c.h))return true;
    for(const n of M.adj(c.h)){if(!M.isLand(n)||M.isBeach(n))continue;const sd=M.side(c.h,n);const rail=!!sd.rail;
      if(!ctrl(n)&&!(H[n].flag===FLAG&&ctrl(n)))continue;
      if(!rail&&(diffH(c.h)||diffH(n)))continue;let nk=c.k,p2=c.p2;
      if(reading==='LIT'){if(c.p2&&!rail)continue;nk=Math.min(3,c.k+1);if(nk>=3)p2=true;}
      else if(reading==='T3'){if(c.k>=2&&!rail)continue;nk=Math.min(2,c.k+1);if(nk>=2)p2=true;}
      else{nk=rail?c.k:c.k+1;if(nk>3)continue;}
      const key=n+'|'+nk+'|'+p2;if(seen.has(key))continue;seen.add(key);q.push({h:n,k:nk,p2});}}
  return false;}
for(const w of wset)for(const [nat,[fac,flag]] of Object.entries(NAT)){const ideo=MOV.IDEO(fac);
  const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.weather=w;for(const f of Object.values(g.fleets))f.area='Unused';
  for(const k in g.cityControl)g.cityControl[k]=ideo;
  const map=syncBeach(DF,g);const M=MOV.build(DF,g);
  const ctrl=h=>{const c=g.cityControl[h];return c===undefined||c===ideo;}; // control por hex sin ciudad: nadie (no hay unidades) => permitido
  const diffH=h=>(H[h].terrain==='mountains'&&w==='snow')||(H[h].terrain==='swamp'&&w==='mud');
  const xs=Object.keys(H).filter(k=>H[k].kind==='land'&&!H[k].flag&&!/^(Egypt|Libya)/.test(H[k].country||'')&&k!=='1234');
  let sampled=xs.filter((k,i)=>i%(+process.env.STEP||3)===0);
  for(const X of sampled){
    let u;try{u=F.place(DF,g,X,{faction:fac,nation:flag,type:null,notBadge:true});}catch(e){continue;}
    const eng=!!DF.R.supplied(g,map,u,{});
    F.clearBoard(DF,g);for(const f of Object.values(g.fleets))f.area='Unused';F.finish(g);
    const lit=reach(M,X,diffH,'LIT',flag,ctrl),l=reach(M,X,diffH,'L',flag,ctrl),t3=reach(M,X,diffH,'T3',flag,ctrl);comps++;
    if(eng!==lit)diffs.push({w,nat,X,eng,lit});
    if(l!==lit){lDiff++;if(eng===l)engL++;}if(t3!==lit){t3Diff++;if(eng===t3)engT3++;}
  }}
console.log('SUPFULL comps',comps,'DIFFS',diffs.length,'L≠LIT',lDiff,'(motor=L en',engL,')','T3≠LIT',t3Diff,'(motor=T3 en',engT3,')');console.log(diffs.slice(0,8).map(d=>JSON.stringify(d)).join('\n'));
