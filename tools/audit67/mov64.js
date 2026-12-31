// audit64 (oráculo BL) — modelo PROPIO de movimiento terrestre y apilamiento, escrito desde el texto del libro
// (A.1, A.3, A.4, 2.1.6, 2.2, 7.1.1, clave del mapa). Geometría por distancia en píxeles; alcance por DFS exhaustivo de caminos
// (algoritmo distinto al del motor, que usa Dijkstra parcial). Sólo se leen DATOS del mapa (terreno, raíl, río, lados) y de unidades.
const IDEO=f=>(f==='OKH'||f==='OKW')?'AXIS':f;
const hostile=(a,b)=>(a==='AXIS')!==(b==='AXIS');
const COST={clear:1,forest:2,hills:2,swamp:2,mountains:2};
function build(DF,g,opt={}){
  const m=DF.En.getMap(g);const H=m.hexes;
  const ME=String(DF.__ctx.__ME||'1234');
  const beachHexes=new Map(); // hex -> {target,mulberry}
  for(const mk of ((g.beach&&g.beach.markers)||[]))if(mk.status==='map'&&mk.hex){const d=H[String(mk.hex)].beachDir;beachHexes.set(String(mk.hex),{target:String(d.target),mulberry:!!mk.mulberry});}
  const base=(h)=>{ // hex 'de tierra' con datos originales (la copia del motor muta al colocar playas, la reconstruimos)
    return H[h];};
  const isBeach=h=>beachHexes.has(h);
  const isLand=h=>isBeach(h)||(H[h]&&H[h].kind==='land');
  const terr=h=>isBeach(h)?'clear':H[h].terrain;
  const country=h=>isBeach(h)?(H[beachHexes.get(h).target].country):H[h].country;
  const landIds=Object.keys(H).filter(k=>H[k].kind==='land'||isBeach(k));
  const side=(a,b)=>m.side(a,b)||{};
  const adjCache=new Map();
  function adj(h){
    if(adjCache.has(h))return adjCache.get(h);let out=[];
    if(isBeach(h)){out=[beachHexes.get(h).target];}
    else if(h===ME){out=['1233','1133'];}
    else if(isLand(h)){
      const P=H[h];
      for(const k of landIds){if(k===h||isBeach(k)||k===ME)continue;const Q=H[k];if(Math.hypot(P.x-Q.x,P.y-Q.y)<175&&Math.hypot(P.x-Q.x,P.y-Q.y)>100){const s=side(h,k);if(!s.impassable)out.push(k);}}
      for(const [bh,b] of beachHexes)if(b.target===h)out.push(bh);
      if(h==='1233'||h==='1133')out.push(ME);
    }
    adjCache.set(h,out);return out;}
  const units=Object.values(g.units).filter(u=>u.hex&&!u.removed);
  const defs=DF.geo.unitDefs;
  const zocUnit=u=>!(u.back&&defs[u.gpid].typeBack==='airdrop');
  const at=new Map();for(const u of units){if(!at.has(u.hex))at.set(u.hex,[]);at.get(u.hex).push(u);}
  const partAt=new Map();for(const p of Object.values(g.partisans||{}))if(p.hex){partAt.set(String(p.hex),(partAt.get(String(p.hex))||[]).concat(p));}
  const M={H,adj,side,isBeach,isLand,beachHexes,units,at,partAt,ME,terr,country,zocUnit,IDEO,
   // ZOC: casillas y espinas
   zocOwners(s){return units.filter(u=>zocUnit(u)&&hostile(IDEO(u.faction),s)).map(u=>u.hex);},
   inZocHexes(s){const S=new Set();for(const h of M.zocOwners(s)){S.add(h);for(const n of adj(h))S.add(n);}return S;},
   spineZoc(a,b,s,owners){ // espina a|b dentro de la ZOC enemiga
     if(side(a,b).impassable)return false;
     for(const h of owners){const Z=new Set([h,...adj(h)]);if(Z.has(a)&&Z.has(b))return true;}return false;},
   borderOk(F,from,to){const s=IDEO(F);if(s==='AXIS')return true;const t=country(from),i=country(to);if(t===i)return true;
     const inC=Object.values(g.units).filter(u=>u.hex&&!u.removed&&country(u.hex)===i);
     const parts=Object.values(g.partisans||{}).filter(p=>p.hex&&country(String(p.hex))===i);
     if(inC.some(u=>IDEO(u.faction)===s)||parts.some(p=>IDEO(p.faction)===s))return true;
     if(inC.some(u=>IDEO(u.faction)==='AXIS'))return true;
     // sólo ideologías ajenas no-Axis (unidades de combate) -> prohibido; vacío (o sólo partisanos ajenos) -> permitido
     return inC.length===0;},
   stepInfo(from,to,weather,F){const sd=side(from,to);const rail=!!sd.rail;
     if(rail)return {cost:1,diff:false};
     let c=COST[terr(to)]??1;if(sd.river||sd.beach||sd.strait)c+=1;
     const dif=h=>(terr(h)==='mountains'&&weather==='snow')||(terr(h)==='swamp'&&weather==='mud');
     return {cost:c,diff:dif(to)||dif(from)};},
   // alcance: Map hex -> {pays, mpLeft} con pays mínimo (y, a igualdad, más MP restantes)
   reach(F,startHex,mp,weather){
     const s=IDEO(F);const owners=M.zocOwners(s);const ZH=M.inZocHexes(s);
     const res=new Map();
     const hostilePart=new Set();for(const [h,ps] of partAt)if(ps.some(p=>p.faction&&hostile(IDEO(p.faction),s)))hostilePart.add(h);
     const seen=new Set([startHex]);
     const dfs=(h,left,moved,pays)=>{
       for(const n of adj(h)){
         if(seen.has(n))continue;
         const occ=at.get(n)||[];
         if(occ.some(u=>IDEO(u.faction)!==s))continue;           // hex con unidad de combate de otra ideología
         if(n===ME&&s!=='WEST')continue;
         if(s!=='WEST'&&side(h,n).beach)continue;                 // el Eje no cruza lados de playa
         if(M.spineZoc(h,n,s,owners))continue;
         if(!M.borderOk(F,h,n))continue;
         const w=/^(Egypt|Libya)/.test(country(n)||'')?'fair':weather;
         const {cost,diff}=M.stepInfo(h,n,w,F);
         if(diff&&moved>0)continue;
         if(left<cost)continue;
         const np=pays+((s==='AXIS'&&hostilePart.has(n))?1:0);
         const nl=diff?0:left-cost;
         const cur=res.get(n);
         if(!cur||np<cur.pays||(np===cur.pays&&nl>cur.mp))res.set(n,{pays:np,mp:nl});
         if(ZH.has(n))continue; // debe detenerse al entrar en ZOC enemiga
         if(diff)continue;
         seen.add(n);dfs(n,nl,moved+1,np);seen.delete(n);
       }};
     dfs(startHex,mp,0,0);return res;},
   // apilamiento tras mover 'ids' (ya en otro hex o en cola) a 'hex': modelo del libro A.1 (+ playa 4 pasos, ME sin límite)
   stackOk(ids,hex,F){
     const s=IDEO(F);const mv=new Set(ids);
     if(hex===ME){return s==='WEST'&&!(at.get(hex)||[]).some(u=>IDEO(u.faction)!=='WEST');}
     const there=(at.get(hex)||[]).filter(u=>!mv.has(u.id));
     if(there.some(u=>IDEO(u.faction)!==s))return false;
     const all=[...there,...ids.map(i=>g.units[i])];
     const lim=(isBeach(hex)&&!beachHexes.get(hex).mulberry)?4:6;
     return all.length<=2&&all.reduce((x,u)=>x+u.steps,0)<=lim;}
  };
  return M;
}
module.exports={build,IDEO,hostile};
