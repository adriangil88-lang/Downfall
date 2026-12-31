// audit61 — enumerador PROPIO de movimiento puerto a puerto (rb 7.1.2, B, C, 2.4.2, 14) escrito desde el texto
const NONHEX={'East Coast Ports':['United States',['North Atlantic Ocean']],'Hull':['United Kingdom',['North Sea']],'Cardiff':['United Kingdom',['North Atlantic Ocean']],'Capetown':['African Colonies',['South Atlantic Ocean','Indian Ocean']],'Beirut':['Middle East',['Eastern Mediterranean Sea']],'Basra':['Middle East',['Indian Ocean']]};
function make(M){const geo=M.geo,P0=M.map.hexes;
  M.p2pDests=(g,ids,F)=>{
    const me=M.ideo(F);const ctl=M.controlMap(g);const bm=M.beachMap(g);const u0=g.units[ids[0]];const ovl=g.scenario==='Overlord';
    const fleetIn=a=>ovl?(me==='W'?!['Baltic Sea','Black Sea'].includes(a):(['Baltic Sea','Black Sea'].includes(a)&&F!=='OKW'&&Object.values(g.fleets).some(f=>f.area===a&&f.ready&&!f.sunk&&M.ideo(f.faction)===me))):Object.values(g.fleets).some(f=>f.area===a&&f.ready&&!f.sunk&&M.ideo(f.faction)===me);
    const ctl2=(a,b)=>ctl[a]===me&&ctl[b]===me;
    const edgeOk=(a,b)=>{const E=geo.sea[a].adjacent.find(x=>x.area===b);if(!E||E.blocked)return false;if(!E.restricted)return true;
      if(/Gibraltar/.test(E.restriction||''))return me==='W';if(/Suez/.test(E.restriction||''))return ctl2('1133','1233');return true;/* Kattegat: NOVERIF */};
    // mares de inicio
    let starts=[];const fromArea=!u0.hex&&u0.box;
    if(fromArea){const A={'United States':['North Atlantic Ocean'],'United Kingdom':['North Atlantic Ocean','North Sea'],'African Colonies':['South Atlantic Ocean','Indian Ocean'],'Middle East':['Eastern Mediterranean Sea','Indian Ocean']}[u0.box]||[];starts=A;}
    else if(bm[u0.hex])starts=[P0[u0.hex].seaArea];else starts=(P0[u0.hex].portSeaAreas||[]);
    if(!starts.length)return null;
    const dist=new Map();const q=[];for(const a of starts)if(fleetIn(a)){dist.set(a,1);q.push(a);}
    while(q.length){const a=q.shift();for(const E of geo.sea[a].adjacent){const b=E.area;if(dist.has(b)||!fleetIn(b)||!edgeOk(a,b))continue;dist.set(b,dist.get(a)+1);q.push(b);}}
    const out=new Set();
    const originBeach=!fromArea&&bm[u0.hex];
    for(const [a,d] of dist){
      for(const h of geo.sea[a].ports||[]){if(h===u0.hex)continue;if(ctl[h]!==me)continue;out.add(h);}
      const mul=new Set(((g.beach&&g.beach.markers)||[]).filter(b=>b.status==='map'&&b.mulberry).map(b=>b.hex));
      if(me==='W'){for(const [h,mb] of Object.entries(bm)){if(P0[h].seaArea===a&&h!==u0.hex&&(mul.has(h)||d===1)&&ctl[h]==='W')out.add(h);}
        for(const [pn,[area,seas]] of Object.entries(NONHEX)){if(seas.includes(a)&&u0.box!==area){if(area==='Middle East'){if(u0.hex!=='1234')out.add('1234');}else out.add('area:'+area);}}}}
    if(originBeach){for(const h of [...out])if(!bm[h]&&!/^area:|^1234$/.test(h)){/* a o desde playa no se cruza frontera de mar: sólo mares de inicio */}}
    return out;};
}
module.exports={make};
