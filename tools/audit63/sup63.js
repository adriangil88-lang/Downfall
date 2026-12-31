// audit63 — MODELO INDEPENDIENTE DE SUMINISTRO (rb §11, A.2, A.3, 2.1.6, 2.4.2, 14), escrito desde el TEXTO.
// Datos usados (no lógica): geo de hexes (x,y,terreno,ciudad,puerto,bandera), lados (rail, impasable), mares (adyacencia),
// áreas fuera de mapa (banderas/puertos). La geometría de vecinos se deriva de x,y de los hexes (no de la función de vecinos del motor).
const IDEO=f=>(f==='OKH'||f==='OKW')?'AXIS':f;
const cache=new WeakMap();
function geom(DF,map){
  let c=cache.get(map);if(c)return c;
  const ids=Object.keys(map.hexes);const H=map.hexes;
  // distancia mínima entre centros
  const ref=H['3528'];let d0=1e9;for(const k of ids){if(k==='3528')continue;const d=Math.hypot(H[k].x-ref.x,H[k].y-ref.y);if(d<d0)d0=d;}
  const grid=new Map();const cs=d0*1.5;
  for(const k of ids){const kk=Math.floor(H[k].x/cs)+','+Math.floor(H[k].y/cs);(grid.get(kk)||grid.set(kk,[]).get(kk)).push(k);}
  const adj={};
  for(const k of ids){const gx=Math.floor(H[k].x/cs),gy=Math.floor(H[k].y/cs);const out=[];
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const o of grid.get((gx+i)+','+(gy+j))||[]){if(o===k)continue;if(Math.hypot(H[o].x-H[k].x,H[o].y-H[k].y)<=d0*1.2)out.push(o);}
    adj[k]=out;}
  c={adj,d0};cache.set(map,c);return c;
}
// Pistas de balizas del modelo: mares restringidos (leídos del TEXTO del mapa, imagen Downfall Map.jpg)
function seaEdgeOk(a,b,ide,ctl){
  const p=[a,b].sort().join('|');
  if(p==='Aegean Sea|Black Sea')return false;                                            // Turkish Straits
  if(p==='North Atlantic Ocean|Western Mediterranean Sea')return ide==='WEST';          // Gibraltar
  if(p==='Baltic Sea|North Sea')return ctl('3618')===ide||(ctl('3719')===ide&&ctl('3918')===ide); // Kiel / Kattegat
  if(p==='Eastern Mediterranean Sea|Indian Ocean')return ctl('1133')===ide&&ctl('1233')===ide;     // Suez + Port Said
  return true;
}
const M_last={p:null};
const AREAS={ // leído del mapa (banderas de las áreas fuera de mapa)
  'United States':{flags:['US','CA'],ports:[{seaAreas:['North Atlantic Ocean']}]},
  'United Kingdom':{flags:['UK'],ports:[{seaAreas:['North Sea']},{seaAreas:['North Atlantic Ocean']}]},
  'African Colonies':{flags:['UK'],ports:[{seaAreas:['South Atlantic Ocean','Indian Ocean']}]},
  'Middle East':{flags:['NZ'],ports:[{seaAreas:['Eastern Mediterranean Sea']},{seaAreas:['Indian Ocean']}]}, // Beirut / Basra: área terrestre occidental
};
function build(DF,g,opt={}){opt=Object.assign({areas:AREAS},opt);
  const map=DF.En.getMap(g);const H=map.hexes;const {adj}=geom(DF,map);
  const SEA=DF.geo.sea;
  const ovl=g.scenario==='Overlord';
  // ---- unidades
  const defs=DF.geo.unitDefs;
  const ground=Object.values(g.units).filter(u=>u.hex&&!u.removed);
  const side=(a,b)=>map.side(a,b)||{};
  // beachheads colocados
  const bm=((g.beach&&g.beach.markers)||[]).filter(m=>m.status==='map');
  const bhHex=new Set(bm.map(m=>String(m.hex)));
  const mulb=new Set(bm.filter(m=>m.mulberry).map(m=>String(m.hex)));
  const isLandHex=h=>H[h]&&(H[h].kind==='land'||bhHex.has(h));
  const bhTarget=h=>H[h]&&H[h].beachDir?String(H[h].beachDir.target):null;
  function walk(h){ // vecinos por ruta andando
    const out=[];if(!isLandHex(h))return out;
    const extra=h==='1234'?['1233','1133']:(h==='1233'||h==='1133')?['1234']:[]; // Oriente Medio: área adyacente a Port Said y Suez (leído del mapa)
    for(const o of adj[h].concat(extra)){if(!isLandHex(o))continue;
      if(bhHex.has(h)&&bhTarget(h)!==o)continue;if(bhHex.has(o)&&bhTarget(o)!==h)continue;
      const s=side(h,o);if(s.impassable)continue;out.push(o);}
    return out;}
  // ---- control de hexes (A.2)
  const cityCtl=Object.assign({},g.cityControl||{});if(cityCtl['1234']===undefined)cityCtl['1234']='WEST'; // Oriente Medio: área occidental
  const isCity=h=>!!(H[h]&&(H[h].city||cityCtl[h]!==undefined));
  const units=ground.filter(u=>!(u.back&&defs[u.gpid]&&defs[u.gpid].typeBack==='airdrop')); // marcador airdrop no es unidad de combate
  const unitIde=u=>IDEO(u.faction);
  const byHex={};for(const u of units)(byHex[u.hex]=byHex[u.hex]||[]).push(u);
  const ctlCache={};
  // BFS multi-fuente por ideología
  let dist=null;
  function buildDist(){
    dist={};
    for(const ide of ['AXIS','WEST','SOV']){
      const d={};const q=[];
      for(const h in byHex){if(byHex[h].some(u=>unitIde(u)===ide)){d[h]=0;q.push(h);}}
      for(const h of Object.keys(H)){if(isCity(h)&&H[h].kind==='land'&&cityCtl[h]===ide&&d[h]===undefined){d[h]=0;q.push(h);}}
      for(let i=0;i<q.length;i++){const h=q[i];for(const o of walk(h))if(d[o]===undefined){d[o]=d[h]+1;q.push(o);}}
      dist[ide]=d;}
  }
  function ctl(h){
    h=String(h);if(h in ctlCache)return ctlCache[h];let r;
    if(bhHex.has(h)){return ctlCache[h]='WEST';} // cabeza de playa/mulberry: hex terrestre de control occidental (2.4.2)
    if(isCity(h)&&H[h].kind==='land'){ // ciudad: cambia si contiene unidades de otra ideología
      const us=(byHex[h]||[]);const base=cityCtl[h]===undefined?null:cityCtl[h];
      r=base; // el estado ya refleja cambios; el monitor de invariante se hace aparte
    }else if(byHex[h]&&byHex[h].length){r=unitIde(byHex[h][0]);}
    else{
      if(!dist)buildDist();
      let best=1e9,who=null,tie=false;
      for(const ide of ['AXIS','WEST','SOV']){const d=dist[ide][h];if(d===undefined)continue;if(d<best){best=d;who=ide;tie=false;}else if(d===best)tie=true;}
      r=(who===null||tie)?null:who;}
    ctlCache[h]=r;return r;}
  // ---- ZOC enemiga para una ideología trazando
  const enemyOf=(ide,u)=>ide==='AXIS'?(unitIde(u)==='SOV'||unitIde(u)==='WEST'):(unitIde(u)==='AXIS');
  const zocCache={};
  function enemyZoc(ide){
    if(zocCache[ide])return zocCache[ide];
    const z=new Set(),occ=new Set();
    for(const h in byHex){if(!byHex[h].some(u=>enemyOf(ide,u)))continue;occ.add(h);z.add(h);for(const o of walk(h))z.add(o);}
    return zocCache[ide]={z,occ};}
  // ---- clima / terreno difícil
  const weather=g.weather;
  const isDifficult=h=>{const x=H[h];if(!x)return false;const w=/^(Egypt|Libya)/.test(x.country||'')?'fair':weather;return (x.terrain==='mountains'&&w==='snow')||(x.terrain==='swamp'&&w==='mud');};
  // ---- flotas
  function seaUsable(area,fac,ide){
    const fl=Object.values(g.fleets||{}).filter(f=>f.area===area&&!f.removed);
    if(ovl){
      if(area==='Baltic Sea'||area==='Black Sea'){ // sólo Soviético y OKH con presencia
        if(fac==='SOV')return fl.some(f=>f.faction==='SOV');
        if(fac==='OKH')return fl.some(f=>f.faction==='OKH');
        return false;}
      return fac==='WEST';}
    return fl.some(f=>f.ready&&!f.sunk&&IDEO(f.faction)===ide);}
  function seaEnemyReady(area,ide){ return Object.values(g.fleets||{}).some(f=>f.area===area&&f.ready&&!f.sunk&&!f.removed&&(IDEO(f.faction)==='AXIS')!==(ide==='AXIS'));}
  const flagOf=h=>mulb.has(h)?'MULBERRY':(H[h]&&H[h].flag)||null;
    // ---- trazado
  function trace(u){
    const fac=u.faction,ide=IDEO(fac),nat=u.nation;
    const {z,occ}=enemyZoc(ide);
    const friendlyOcc=new Set(Object.keys(byHex).filter(h=>byHex[h].some(x=>unitIde(x)===ide)));
    const okCtl=h=>{const c=ctl(h);return c===null||c===ide;};
    const isSrc=h=>{const f=flagOf(h);if(!f)return false;
      const m=(f===nat)||(f==='MULBERRY'&&['US','CA','UK'].includes(nat))||(nat==='VLASOV'&&(h==='3230'||h==='3528'));
      return m&&ctl(h)===ide;};
    const partHex=ide==='AXIS'?Object.values(g.partisans||{}).filter(p=>p.hex).map(p=>String(p.hex)):[];
    const seen=new Set();
    const portOK=h=>{const x=H[h];return x&&x.port&&x.portSeaAreas&&(!bhHex.has(h)||opt.beach||mulb.has(h));};
    const stack=[];
    const enterable=h=>{ // hex en el que se puede entrar (control, enemigos, EZOC)
      if(occ.has(h))return false; if(z.has(h)&&!friendlyOcc.has(h))return false; return okCtl(h)||isSrc(h);};
    let startArea=null;
    function pushState(h,n,rail,arr,par){const k=h+'#'+n+'#'+(arr||'');if(seen.has(k))return;seen.add(k);stack.push({h,n,arr,par});}
    if(u.hex){
      if(isSrc(u.hex))return true;
      pushState(String(u.hex),0,false,null);
    }else{
      // unidad en área fuera de mapa
      const A=opt.areas[u.box];if(!A)return false;
      if(A.flags.includes(nat))return true;
      // sólo Occidente
      if(ide!=='WEST')return false;
      if(seaFrom(A.ports.flatMap(p=>p.seaAreas),null,u.box))return true;
    }
    function seaFrom(startAreas,arr,srcBox,par){
      // inundación de mares utilizables
      const reach=new Set();const q=[];
      for(const a of startAreas){ if(!seaUsable(a,fac,ide))continue; if(arr&&!seaEdgeOk(arr,a,ide,ctl))continue; if(!reach.has(a)){reach.add(a);q.push(a);} }
      for(let i=0;i<q.length;i++){const a=q[i];for(const e of SEA[a].adjacent){if(e.blocked)continue;if(!seaEdgeOk(a,e.area,ide,ctl))continue;if(!seaUsable(e.area,fac,ide))continue;if(!reach.has(e.area)){reach.add(e.area);q.push(e.area);}}}
      let found=false;
      for(const a of reach){
        // áreas fuera de mapa (sólo Occidente)
        if(ide==='WEST'){for(const [name,A] of Object.entries(opt.areas)){if(name===srcBox)continue;if(A.ports.some(p=>p.seaAreas.includes(a))&&A.flags.includes(nat))return true;}
          if(['US','CA','UK'].includes(nat))for(const h of mulb){if(H[h].portSeaAreas&&H[h].portSeaAreas.includes(a)&&ctl(h)===ide)return true;}}
        for(const h of (SEA[a].ports||[])){
          const hh=String(h);
          if(ctl(hh)!==ide)continue; // puerto amigo
          if(occ.has(hh)||(z.has(hh)&&!friendlyOcc.has(hh)))continue;
          if(isSrc(hh))return true;
          const x=H[hh];const multi=(x.portSeaAreas||[]).length>1?a:null;
          pushState(hh,3,true,multi,{h:'~sea~'+a,par});found=true;
        }
      }
      return false;
    }
    const pathOf=s=>{const p=[];for(let x=s;x;x=x.par)p.unshift(x.h);return p;};
    while(stack.length){
      const s=stack.pop();const h=s.h;
      // salto por mar desde puerto
      if(portOK(h)){
        for(const a of H[h].portSeaAreas){
          if(s.arr&&!seaEdgeOk(s.arr,a,ide,ctl))continue;
          if(!seaUsable(a,fac,ide))continue;
          if(seaFrom([a],null,null,s))return true;
        }
      }
      for(const m of walk(h)){
        if(occ.has(m))continue;
        if(z.has(m)&&!friendlyOcc.has(m))continue;
        if(!okCtl(m)&&!isSrc(m))continue;
        const sd=side(h,m);
        if((isDifficult(m)||isDifficult(h))&&!sd.rail)continue;
        if(s.n>=3&&!sd.rail)continue;
        // un hex de cabeza de playa/mulberry no tiene ferrocarril
        if(sd.rail&&(bhHex.has(h)||bhHex.has(m)))continue;
        const n2=Math.min(3,s.n+1);
        if(isSrc(m)){M_last.p=pathOf(s).concat([m]);return true;}
        pushState(m,n2,!!sd.rail,null,s);
      }
    }
    return false;
  }
  function badge(u){const d=defs[u.gpid];return !!d&&!!(u.back?d.supplyBack:d.supplyFront);}
  return {ctl,trace,badge,walk,enemyZoc,H,map,isDifficult};
}
module.exports={last:M_last,build,geom,IDEO,seaEdgeOk};
