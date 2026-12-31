// audit62 — modelo independiente de retirada (rb 8 paso 6, 2.1.6, A.1, A.4) y avance (paso 7)
const pipsOf=u=>u.steps;
function make(G){
  const H=G.H;
  const unitsAt=(g,h)=>G.combatUnits(g).filter(u=>u.hex===h);
  // A.4 fronteras: ¿puede una unidad de ideología id cruzar a la hex q (de otro país)?  (se usa para retirada, NO para avance)
  function borderOk(g,id,from,to){
    if(id==='A')return true;
    const cf=H[from].country,ct=H[to].country;if(cf===ct)return true;
    // unidades en el país destino
    const here=[];for(const u of G.combatUnits(g))if(H[u.hex].country===ct)here.push(G.ideo(u.faction));
    for(const p of Object.values(g.partisans||{}))if(p.hex&&H[p.hex]&&H[p.hex].country===ct)here.push(G.ideo(p.faction));
    const hasOwn=here.includes(id),hasAxis=here.includes('A'),hasOpp=here.some(x=>x!=='A'&&x!==id);
    if(hasOwn||hasAxis||here.length===0)return true;
    // solo hay unidades de la otra ideología no-Axis: prohibido salvo que sean solo partisanos
    const nonPart=[];for(const u of G.combatUnits(g))if(H[u.hex].country===ct)nonPart.push(G.ideo(u.faction));
    return nonPart.length===0;     // solo partisanos del otro bando
  }
  // pasos de retirada legales desde a (distancia d al hex atacado) a q (distancia d+1)
  function stepOk(g,id,T,a,q,ez,beach){
    if(!G.walk(a,beach).includes(q))return false;
    if(G.dist(T,q)!==G.dist(T,a)+1)return false;
    if(ez.has(q))return false;
    if((H[a].kind==='sea'||H[q].kind==='sea')&&id!=='W')return false;      // 2.4.2: solo unidades occidentales cruzan el lado de playa
    const sd=G.side(a,q);if(sd&&sd.beach&&!sd.closedOk){/* playa: no se cruza; se detecta abajo */}
    if(!borderOk(g,id,a,q))return false;
    // no puede entrar en hex con unidad de combate de otra ideología
    if(unitsAt(g,q).some(x=>G.ideo(x.faction)!==id))return false;
    return true;}
  function ends(g,u,T,n,beach,ez){
    const id=G.ideo(u.faction);let fr=new Set([T]);
    for(let k=0;k<n;k++){const nx=new Set();for(const a of fr)for(const q of G.walk(a,beach))if(stepOk(g,id,T,a,q,ez,beach))nx.add(q);fr=nx;}
    return fr;}
  function stackOk(g,u,h,group){ // unidad u terminando en h (con otros movidos en group)
    const id=G.ideo(u.faction);const there=unitsAt(g,h).filter(x=>x.id!==u.id&&!(group&&group.has(x.id)));
    if(there.some(x=>G.ideo(x.faction)!==id))return false;
    const n=there.length+1,p=there.reduce((t,x)=>t+pipsOf(x),0)+pipsOf(u);
    if(n>2||p>6)return false;
    // un hex de playa: 4 pasos
    const bm=g.beach&&g.beach.markers.find(b=>b.status==='map'&&b.hex===h);if(bm&&!bm.mulberry&&p>4)return false;
    return true;}
  // conjunto de hexes finales por unidad. Regla: cada unidad elige entre sus caminos de n hexes; si TODOS terminan en violación de
  // apilamiento (dadas las unidades ya colocadas) puede retirarse un hex adicional. Se enumera cualquier orden de colocación (<=3 unidades).
  function options(g,T,units,n){
    const beach=G.beachMap(g);const out={};const placed={};
    const c1={},c2={};
    for(const u of units){const ez=G.ezoc(g,G.ideo(u.faction),beach);c1[u.id]=[...ends(g,u,T,n,beach,ez)];c2[u.id]=[...ends(g,u,T,n+1,beach,ez)];out[u.id]=new Set();}
    const perms=a=>a.length<=1?[a]:a.flatMap((x,i)=>perms(a.filter((_,k)=>k!==i)).map(p=>[x,...p]));
    const place=(order,k,pl)=>{
      if(k===order.length){for(const id in pl)out[id].add(pl[id]);return;}
      const u=order[k];const grp=new Set(Object.keys(pl));
      const fits=(h)=>{ // apilamiento contando los ya colocados en h
        const there=unitsAt(g,h).filter(x=>x.id!==u.id&&!pl[x.id]);const extra=Object.keys(pl).filter(i=>pl[i]===h).map(i=>g.units[i]);
        const all=[...there,...extra];const id=G.ideo(u.faction);
        if(all.some(x=>G.ideo(x.faction)!==id))return false;
        const cnt=all.length+1,pp=all.reduce((t,x)=>t+pipsOf(x),0)+pipsOf(u);if(cnt>2||pp>6)return false;
        const bm=g.beach&&g.beach.markers.find(b=>b.status==='map'&&b.hex===h);if(bm&&!bm.mulberry&&pp>4)return false;return true;};
      let cand=c1[u.id].filter(fits);if(!cand.length)cand=c2[u.id].filter(fits);
      for(const h of cand)place(order,k+1,{...pl,[u.id]:h});};
    if(units.length<=3)for(const ord of perms(units))place(ord,0,{});
    const res={};for(const id in out)res[id]=[...out[id]].sort();return res;}
  // ---- avance tras combate (paso 7): hasta 2 supervivientes atacantes (primario/flanqueantes) avanzan 1 hex al hex vaciado; ZOC/fronteras no cuentan
  function advanceCands(g,c){
    const T=c.target;const beach=G.beachMap(g);
    const occ=G.combatUnits(g).filter(u=>u.hex===T);
    const partsT=Object.values(g.partisans||{}).filter(p=>p.hex===T);
    if(occ.length||partsT.length)return null;           // el hex no está vacío
    const out=[];
    for(const id of [c.primary,...(c.flankers||[])]){const u=g.units[id];if(!u||u.steps<=0||!u.hex||!H[u.hex])continue;
      if(!G.walk(u.hex,beach).includes(T))continue;
      if((H[u.hex].kind==='sea'||H[T].kind==='sea')&&G.ideo(u.faction)!=='W')continue;
      out.push(id);}
    return out;}
  return {advanceCands,options,ends,stackOk,borderOk};
}
module.exports={make};
