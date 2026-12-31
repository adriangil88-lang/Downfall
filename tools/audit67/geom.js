// audit62 — capa de datos/geometría PROPIA (BJ). Solo DATOS del motor: hexes (x,y,kind,terreno,ciudad,puerto,país), lados (río/estrecho/playa/impasable/ferrocarril),
// definiciones de unidades y cartas. Adyacencia, distancia, ZOC, ideología y apilamiento: lógica propia escrita desde el reglamento.
const {loadDF}=require('./lib');
function build(DF){
  const m=DF.En.getMap();
  const H=JSON.parse(JSON.stringify(m.hexes));                     // copia pristina (el motor muta playas)
  const S=new Map([...m.sides.entries()].map(([k,v])=>[k,JSON.parse(JSON.stringify(v))]));
  const G={DF,H,S,geo:DF.geo};
  // vecinos geométricos: centros a ~149 px (la rejilla es regular); umbral 190
  const ids=Object.keys(H),bk={};
  for(const h of ids){const p=H[h];(bk[Math.floor(p.x/200)+','+Math.floor(p.y/200)]??=[]).push(h);}
  G.nb={};
  for(const h of ids){const p=H[h];G.nb[h]=[];const bx=Math.floor(p.x/200),by=Math.floor(p.y/200);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const o of bk[(bx+dx)+','+(by+dy)]||[]){if(o!==h&&Math.hypot(H[o].x-p.x,H[o].y-p.y)<190)G.nb[h].push(o);}}
  G.side=(a,b)=>S.get(a<b?a+'|'+b:b+'|'+a)||null;
  G.row=h=>+String(h).slice(0,2);                                    // fila de hexes = 2 primeras cifras (norte = número mayor)
  const dc={};G.dist=(a,b)=>{if(a===b)return 0;let d=dc[a];if(!d){d={[a]:0};let fr=[a];for(let k=1;k<=9;k++){const nx=[];for(const h of fr)for(const o of G.nb[h])if(d[o]===undefined){d[o]=k;nx.push(o);}fr=nx;}dc[a]=d;}return d[b]===undefined?99:d[b];};
  G.land=h=>H[h]&&H[h].kind==='land';
  G.ideo=f=>f==='SOV'?'S':f==='WEST'?'W':'A';
  G.def=u=>G.geo.unitDefs[u.gpid];
  G.type=u=>{const d=G.def(u);return u.back?d.typeBack:d.typeFront;};
  G.cat=u=>{const t=G.type(u);return t==='tank'||t==='mechanized'?'arm':t==='fortress'||t==='fort_troops'?(t==='fortress'?'fort':'inf'):'inf';};
  G.german=u=>G.def(u).nation==='GE';
  G.elite=u=>!!G.def(u).elite&&G.type(u)!=='fortress';
  G.consc=u=>!!G.def(u).conscript&&G.type(u)!=='fortress';
  // adyacencia por camino a pie: vecinos terrestres sin lado impasable (+ playa<->objetivo si hay cabeza de playa colocada)
  G.walk=(h,beach)=>{const x=H[h];if(!x)return[];
    if(x.kind==='sea')return beach&&beach[h]?[beach[h]]:[];
    if(x.kind!=='land')return[];
    const o=G.nb[h].filter(q=>H[q].kind==='land'&&!(G.side(h,q)||{}).impassable);
    for(const b in beach||{})if(beach[b]===h)o.push(b);return o;};
  G.beachMap=g=>{const o={};for(const b of(g.beach&&g.beach.markers)||[])if(b.status==='map'&&b.hex&&H[b.hex].beachDir)o[b.hex]=H[b.hex].beachDir.target;return o;};
  // ¿es enemigo el unit de ideología i de la ideología j? (Axis vs no-Axis)
  G.enemyIdeo=(i,j)=>(i==='A')!==(j==='A');
  G.combatUnits=g=>Object.values(g.units).filter(u=>u.hex&&G.H[u.hex]);
  // ZOC de una unidad de combate (no aérea ni partisana): su hex + hexes adyacentes a pie
  G.zocOf=(u,beach)=>{const s=new Set([u.hex]);for(const q of G.walk(u.hex,beach))s.add(q);return s;};
  // hexes en ZOC enemiga para una unidad de ideología id
  G.ezoc=(g,id,beach)=>{const z=new Set();for(const u of G.combatUnits(g)){if(!G.enemyIdeo(G.ideo(u.faction),id))continue;if(u.steps<=0)continue;for(const q of G.zocOf(u,beach))z.add(q);}return z;};
  return G;
}
module.exports={build};
