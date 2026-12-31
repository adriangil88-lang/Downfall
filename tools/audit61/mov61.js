// audit61 — enumerador PROPIO de movimiento terrestre (rb 7.1.1, 2.1.6, A.1, A.3, A.4, Map Key p.44), escrito desde el texto.
const COST={clear:1,forest:2,hills:2,swamp:2,mountains:2};
function make(M){
  const P0=M.map.hexes;
  M.moveReach=(g,ids,mp,F)=>{
    const us=ids.map(i=>g.units[i]);const h0=us[0].hex;const bm=M.beachMap(g);const me=M.ideo(F);const west=F==='WEST';
    const enemyI=new Set(M.enemyIdeos(F));
    const ez=M.ezoc(g,me);
    // ZOC por unidad enemiga: un "hexspine" (lado) está en ZOC si ambos hexes del lado están en la ZOC de la MISMA unidad enemiga
    const spine=new Set();for(const e of M.mapUnits(g)){if(!enemyI.has(M.ideo(e.faction)))continue;if(!M.landLike(e.hex,bm))continue;
      const z=new Set([e.hex,...M.walkAdj(e.hex,bm)]);for(const a of z)for(const b of M.walkAdj(a,bm)){if(z.has(b)){spine.add(a<b?a+'|'+b:b+'|'+a);}}}
    const occ={};for(const u of M.mapUnits(g))(occ[u.hex]=occ[u.hex]||[]).push(M.ideo(u.faction));
    // país: unidades por país (A.4) para soviéticos/occidentales
    const countryUnits={};for(const u of M.mapUnits(g)){const c=(P0[u.hex]||{}).country;if(!c)continue;(countryUnits[c]=countryUnits[c]||[]).push(M.ideo(u.faction));}
    for(const p of Object.values(g.partisans)){if(!p.hex)continue;const c=(P0[p.hex]||{}).country;(countryUnits[c]=countryUnits[c]||[]).push('P'+M.ideo(p.faction));}
    const borderOk=(from,to)=>{if(me==='A')return true;const cf=P0[from].country,ct=P0[to].country;if(cf===ct)return true;
      const L=countryUnits[ct]||[];if(!L.length)return true;const mine=L.some(x=>x===me||x==='P'+me);if(mine)return true;if(L.some(x=>x==='A'))return true;
      if(me==='S'){const onlyW=L.every(x=>x==='W'||x==='PW');return !onlyW||L.every(x=>x==='PW');}
      if(me==='W'){const onlyS=L.every(x=>x==='S'||x==='PS');return !onlyS||L.every(x=>x==='PS');}
      return true;};
    const best=new Map();const out=new Set();
    // estado: hex, mp restante, nHex movidos, parado
    const q=[{h:h0,mp,n:0,stop:false}];best.set(h0+'#0',mp);
    const startInZoc=ez.has(h0);
    while(q.length){const s=q.shift();if(s.stop)continue;
      for(const o of M.walkAdj(s.h,bm)){
        const ox=P0[o];if(ox.kind!=='land'&&!(bm[o]))continue;
        if(bm[o]&&!west)continue;if(bm[s.h]&&!west)continue; // sólo occidentales cruzan el lado de playa
        const sd=M.side(s.h,o)||{};if(sd.impassable&&!bm[o]&&!bm[s.h])continue;
        if((occ[o]||[]).some(i=>enemyI.has(i)))continue;
        if(!borderOk(s.h,o))continue;
        const rail=!!sd.rail&&!bm[o]&&!bm[s.h];
        // ZOC: no cruzar un hexspine en ZOC enemiga
        const key=s.h<o?s.h+'|'+o:o+'|'+s.h;if(spine.has(key))continue;
        let cost,diffStop=false;
        if(rail)cost=1;else{
          const diff=M.difficult(g,s.h)||M.difficult(g,o);
          if(diff){if(s.n>0)continue;diffStop=true;}
          if(bm[o]||bm[s.h])cost=1+1; /* 1 MP entrar desde tierra + 1 por cruzar lado de playa */
          else{cost=COST[ox.terrain]||1;if(sd.river||sd.strait)cost+=1;if(sd.beach)cost+=1;}}
        if(s.mp<cost)continue;
        const nmp=s.mp-cost;const stop=diffStop||ez.has(o);
        const k2=o+'#'+(stop?1:0);const nn={h:o,mp:nmp,n:s.n+1,stop:stop||diffStop};
        // un hex alcanzado con más MP restantes y mismo estado domina
        const bk=o+'#'+(nn.stop?1:0)+'#'+Math.min(s.n+1,2);
        if((best.get(bk)||-1)>=nmp)continue;best.set(bk,nmp);out.add(o);q.push(nn);}}
    out.delete(h0);return out;};
  M.stackLegal=(g,ids,dest,F)=>{
    const us=ids.map(i=>g.units[i]);const here=M.at(g,dest).filter(u=>!ids.includes(u.id));
    const bmk=((g.beach&&g.beach.markers)||[]).find(b=>b.status==='map'&&b.hex===dest);const lim=(bmk&&!bmk.mulberry)?4:6;
    const all=[...here,...us];if(all.some(u=>M.ideo(u.faction)!==M.ideo(F)))return false;
    if(all.length>2)return false;return all.reduce((t,u)=>t+u.steps,0)<=lim;};
}
module.exports={make};
