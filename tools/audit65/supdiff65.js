// audit64 — sonda de suministro terrestre con terreno difícil (mata S08): tablero vacío salvo 1 unidad, ciudades amigas, 3 climas.
// Esperado = DFS propio (<=3 pasos terrestres; raíl libre; paso no-raíl desde/hacia hex difícil prohibido).
const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const MOV=require('./mov64');
const DF=loadDF();
const NAT={GE:['OKW','GE'],IT:['OKW','IT'],SU:['SOV','SU'],FR:['WEST','FR'],NZ:['WEST','NZ'],BG:['OKW','BG'],RO:['OKH','RO'],HU:['OKH','HU'],SK:['OKH','SK'],FI:['OKH','FI']};
const AMB=[];let comps=0,diffs=[],amb=0,certT=0,certF=0,withDiffTrue=0;
const wset=(process.env.WEATHERS||'fair,snow,mud').split(',');
for(const w of wset){
  const g0=DF.createGame('Campaign',1);const m0=DF.En.getMap(g0);const H=m0.hexes;
  const flags=Object.keys(H).filter(k=>H[k].flag&&NAT[H[k].flag]&&H[k].kind==='land');
  for(const S of flags){
    const [fac,nat]=NAT[H[S].flag];const ideo=MOV.IDEO(fac);
    // hexes a <=3 pasos (adyacencia del modelo)
    const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.weather=w;for(const f of Object.values(g.fleets))f.area='Unused';
    for(const k in g.cityControl)g.cityControl[k]=ideo;
    const map=syncBeach(DF,g);const M=MOV.build(DF,g);
    const dist=new Map([[S,0]]);let fr=[S];for(let d=1;d<=3;d++){const nx=[];for(const h of fr)for(const n of M.adj(h))if(!dist.has(n)&&M.isLand(n)&&!M.isBeach(n)){dist.set(n,d);nx.push(n);}fr=nx;}
    for(const [X,dX] of dist){ if(X===S||dX>3)continue; if(H[X].kind!=='land')continue; const ctry=H[X].country||'';if(/^(Egypt|Libya)/.test(ctry))continue;
      // esperado
      const diffH=h=>(H[h].terrain==='mountains'&&w==='snow')||(H[h].terrain==='swamp'&&w==='mud');
      // liberal: <=3 pasos no-raíl, raíl libre. conservador: <=3 pasos totales
      const best=(lib)=>{const st=new Map();const q=[[X,0]];st.set(X,0);let ok=false;const seen=new Set();
        const rec=(h,k)=>{if(h===S){ok=true;return;}
          for(const n of M.adj(h)){if(!M.isLand(n)||M.isBeach(n)&&false)continue;const sd=M.side(h,n);const rail=!!sd.rail;
            if(!rail&&(diffH(h)||diffH(n)))continue; if(!rail&&(H[n].kind!=='land'))continue;
            const nk=lib?(rail?k:k+1):k+1; if(!lib&&false)continue;
            if(nk>3)continue; const key=n+'|'+nk;if(seen.has(key))continue;seen.add(key);rec(n,nk);if(ok)return;}};
        rec(X,0);return ok;};
      const lib=best(true),con=best(false);
      // unidad
      let u;try{u=F.place(DF,g,X,{faction:fac,nation:nat,type:null,notBadge:true});}catch(e){continue;}
      const eng=!!DF.R.supplied(g,map,u,{});
      F.clearBoard(DF,g);for(const f of Object.values(g.fleets))f.area='Unused';F.finish(g);
      comps++;
      if(con&&!eng){diffs.push({w,S,X,exp:'true',eng});}
      else if(!lib&&eng){diffs.push({w,S,X,exp:'false',eng});}
      else if(lib!==con){amb++;AMB.push({src:'supdiff',w,S,X,lib,con,eng,diffX:diffH(X),diffS:diffH(S)});}else {if(lib)certT++;else certF++; if(lib&&(diffH(X)||diffH(S)))withDiffTrue++;}
    }
  }
}
console.log('SUPDIFF comps',comps,'certT',certT,'certF',certF,'ambig',amb,'rail-en-difícil verdadero',withDiffTrue,'DIFFS',diffs.length);
console.log(diffs.slice(0,10).map(d=>JSON.stringify(d)).join('\n'));

require('fs').writeFileSync('out/amb_supdiff65.json',JSON.stringify(AMB));console.log('AMB',AMB.length);
