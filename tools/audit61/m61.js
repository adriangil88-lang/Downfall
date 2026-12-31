// audit61 — modelo independiente de reglas (escrito desde el TEXTO del reglamento) y monitores por paso.
// Datos usados (NO lógica): geometría del mapa (hexes x/y, terreno, ciudad/puerto/objetivo, lados), definiciones de unidades
// (pips/tipos/insignias) y de cartas, extraídas del módulo. La lógica (adyacencia, ZOC, apilamiento, control, fuerza,
// DRM, columna, tirada, PV, fin, clima, iniciativa) es propia. CRT y órdenes: transcritas por mí de las imágenes (crt61.js, ord61.js).
const {lookup}=require('./crt61');
const SZ=91;
function build(DF){
  const {En,geo}=DF;const map0=En.getMap();const map=map0;
  // copia PRISTINA de los datos del mapa (el motor muta hexes/lados de playa durante la partida)
  const P0=JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(map.hexes).map(([k,v])=>[k,v]))));
  const S0=new Map([...map.sides.entries()].map(([k,v])=>[k,JSON.parse(JSON.stringify(v))]));
  const pmap={hexes:P0,sides:S0};
  const M={DF,map:pmap,engineMap:map,geo};
  M.hex=h=>pmap.hexes[h];
  // adyacencia geométrica (distancia entre centros < 190; vecinos reales a ~149-150)
  const ids=Object.keys(pmap.hexes);const buckets={};
  for(const h of ids){const p=pmap.hexes[h];const k=Math.floor(p.x/200)+','+Math.floor(p.y/200);(buckets[k]=buckets[k]||[]).push(h);}
  M.nb={};
  for(const h of ids){const p=pmap.hexes[h];M.nb[h]=[];const bx=Math.floor(p.x/200),by=Math.floor(p.y/200);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const o of (buckets[(bx+dx)+','+(by+dy)]||[])){if(o===h)continue;const q=pmap.hexes[o];if(Math.hypot(q.x-p.x,q.y-p.y)<190)M.nb[h].push(o);}}
  M.side=(a,b)=>S0.get(a<b?a+'|'+b:b+'|'+a)||null;
  M.isLand=h=>{const x=P0[h];return x&&x.kind==='land';};
  // distancia (aire: a través de tierra, mar, impasables) = BFS en todo el grafo
  const dcache={};
  M.dist=(a,b,max=9)=>{if(a===b)return 0;let d=dcache[a];if(!d){d={};let fr=[a];d[a]=0;for(let k=1;k<=7;k++){const nx=[];for(const h of fr)for(const o of M.nb[h]||[])if(d[o]===undefined){d[o]=k;nx.push(o);}fr=nx;}dcache[a]=d;}return d[b]===undefined?99:d[b];};
  // adyacencia por «walking route» entre hexes de tierra: vecinos terrestres y lado no impasable
  // beachheads colocados: hex de playa -> hex objetivo (solo adyacente por walking route a ese hex, 2.4.2)
  M.beachMap=g=>{const m={};for(const b of ((g.beach&&g.beach.markers)||[]))if(b.status==='map'&&b.hex){m[b.hex]=P0[b.hex].beachDir.target;}return m;};
  M.walkAdj=(h,bm)=>{bm=bm||{};const x=P0[h];if(!x)return [];
    if(x.kind==='sea'){return bm[h]?[bm[h]]:[];}
    if(x.kind!=='land')return [];
    const out=M.nb[h].filter(o=>{const y=P0[o];if(!y||y.kind!=='land')return false;const sd=M.side(h,o);return !(sd&&sd.impassable);});
    for(const b in bm)if(bm[b]===h)out.push(b);
    return out;};
  M.ideo=f=>f==='SOV'?'S':f==='WEST'?'W':'A';
  M.def=u=>geo.unitDefs[u.gpid];
  M.type=u=>{const d=M.def(u);return u.back?d.typeBack:d.typeFront;};
  M.cat=u=>{const t=M.type(u);return (t==='tank'||t==='mechanized')?'arm':t==='fortress'?'fort':'inf';};
  M.german=u=>M.def(u).nation==='GE';
  M.elite=u=>!!M.def(u).elite;M.consc=u=>!!M.def(u).conscript;
  M.mapUnits=g=>Object.values(g.units).filter(u=>u.hex&&!u.box);
  M.landLike=(h,bm)=>{const x=P0[h];return x&&(x.kind==='land'||(x.kind==='sea'&&bm&&bm[h]));};
  M.at=(g,h)=>M.mapUnits(g).filter(u=>u.hex===h);
  // ZOC: cada unidad de combate proyecta ZOC a su hex y vecinos terrestres por walking route (y hexspines con ambos hexes en ZOC)
  M.zocHexes=(g,ideo)=>{ // hexes en ZOC de unidades de ideología 'ideo' (enemigas del que mira)
    const bm=M.beachMap(g);const z=new Set();for(const u of M.mapUnits(g)){if(M.ideo(u.faction)!==ideo)continue;if(!M.landLike(u.hex,bm))continue;z.add(u.hex);for(const o of M.walkAdj(u.hex,bm))z.add(o);}return z;};
  M.enemyIdeos=(f)=>f==='SOV'||f==='WEST'?['A']:['S','W'];
  return M;
}
module.exports={build,SZ};
