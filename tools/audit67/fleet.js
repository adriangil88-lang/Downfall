// audit62 — modelo independiente de movimiento de flotas (rb 7.1.3, C, mapa). Datos: adyacencia entre mares (geo.sea.*.adjacent) y hexes clave (Kiel 3618, Copenhague 3719, Aalborg 3918, Suez 1133, Port Said 1233).
function make(G){
  const SEA=G.geo.sea;const names=Object.keys(SEA);
  const ctl=(g,h)=>g.cityControl&&g.cityControl[h];
  const ideoName=f=>G.ideo(f)==='A'?'AXIS':G.ideo(f)==='W'?'WEST':'SOV';
  function edgeOk(g,f,A,B){
    const e=SEA[A].adjacent.find(x=>x.area===B);if(!e)return false;
    if(e.blocked)return false;
    if(!e.restricted)return true;
    const id=ideoName(f);
    const pair=[A,B].sort().join('|');
    if(pair==='North Atlantic Ocean|Western Mediterranean Sea')return f==='WEST';           // Gibraltar: solo occidentales
    if(pair==='Baltic Sea|North Sea')return (ctl(g,'3918')===id&&ctl(g,'3719')===id)||ctl(g,'3618')===id;   // Kattegat (Aalborg+Copenhague) o Canal de Kiel
    if(pair==='Eastern Mediterranean Sea|Indian Ocean')return ctl(g,'1133')===id&&ctl(g,'1233')===id;          // Suez
    return false;}
  function movable(g,f,byFaction){return Object.values(g.fleets).filter(x=>(byFaction?x.faction===f:G.ideo(x.faction)===G.ideo(f))&&!x.sunk&&!(g.perf&&g.perf.fleetMoved&&g.perf.fleetMoved.has&&g.perf.fleetMoved.has(x.id))&&x.ready&&SEA[x.area]&&!G.geo.fleetDefs[x.gpid].fixedArea);}
  function dests(g,f,A,mp){const d={[A]:0};let fr=[A];
    for(let k=1;k<=mp;k++){const nx=[];for(const a of fr)for(const e of SEA[a].adjacent){if(d[e.area]!==undefined)continue;if(!edgeOk(g,f,a,e.area))continue;d[e.area]=k;nx.push(e.area);}fr=nx;}
    delete d[A];return Object.keys(d).sort();}
  return {movable,dests,edgeOk};}
module.exports={make};
