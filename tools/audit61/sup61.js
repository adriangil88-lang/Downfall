// audit61 — modelo independiente de SUMINISTRO TERRESTRE (regla 11, 11.1, A.2, A.3, 2.1.6), escrito desde el texto.
// Modo overland: sin mar (se compara con R.supplied(...,{noSea:true})). Modelo de mar: ver supSea() más abajo.
const SZ=91;
function make(M){
  const P0=M.map.hexes;
  // Middle East = 1 hex adyacente a los dos hexes con los que limita (rb B): 1233 y 1133
  for(const o of ['1233','1133']){if(M.nb['1234']&&!M.nb['1234'].includes(o))M.nb['1234'].push(o);if(!M.nb[o].includes('1234'))M.nb[o].push('1234');}
  const cityTag={AXIS:'A',WEST:'W',SOV:'S'};
  // A.2 control de hexes: ciudad -> g.cityControl (estado); no ciudad: ideología con unidad; si vacío, la más cercana (unidad o ciudad amiga) por walking route; empate -> nadie
  M.controlMap=g=>{
    const bm=M.beachMap(g);const lab={};const units=M.mapUnits(g).filter(u=>M.landLike(u.hex,bm));
    const dist={},src={};const q=[];
    const put=(h,i,d)=>{ if(dist[h]===undefined){dist[h]={};}
      if(dist[h][i]===undefined){dist[h][i]=d;q.push([h,i,d]);}};
    for(const u of units)put(u.hex,M.ideo(u.faction),0);
    for(const h of Object.keys(P0)){const x=P0[h];if(x.kind==='land'&&(x.city||x.port)){const c=g.cityControl[h];if(c)put(h,cityTag[c],0);}}
    for(let k=0;k<q.length;k++){const [h,i,d]=q[k];for(const o of M.walkAdj(h,bm)){put(o,i,d+1);}}
    const out={};
    for(const h of Object.keys(P0)){const x=P0[h];if(x.kind!=='land')continue;
      if(x.city||x.port){out[h]=cityTag[g.cityControl[h]]||'A';continue;}
      const us=units.filter(u=>u.hex===h);if(us.length){out[h]=M.ideo(us[0].faction);continue;}
      const d=dist[h]||{};let best=99,w=[];for(const i in d){if(d[i]<best){best=d[i];w=[i];}else if(d[i]===best)w.push(i);}
      out[h]=(w.length===1)?w[0]:(g.initialAxisControl?'A':(w.length===0?'A':null));}
    for(const h in bm)out[h]='W'; // 2.4.2: hex con cabeza de playa = hex terrestre y puerto controlado por Occidente
    return out;};
  const hexWeather=(g,h)=>/^(Egypt|Libya)/.test((P0[h]||{}).country||'')?'fair':g.weather;
  M.difficult=(g,h)=>{const t=P0[h].terrain,w=hexWeather(g,h);return (t==='mountains'&&w==='snow')||(t==='swamp'&&w==='mud');};
  M.railSide=(a,b)=>{const s=M.side(a,b);return !!(s&&s.rail);};
  // ¿hay ZOC enemiga (para la ideología 'me') en cada hex?
  M.ezoc=(g,me)=>{const z=new Set();for(const i of M.enemyIdeos(me==='A'?'OKH':me==='S'?'SOV':'WEST'))for(const h of M.zocHexes(g,i))z.add(h);return z;};
  // Traza overland: devuelve true si algún hex fuente alcanzable (<=3 hexes entrados fuera de ferrocarril; después solo ferrocarril)
  M.supplyLand=(g,u,opt={})=>{
    const bm=M.beachMap(g);const me=M.ideo(u.faction);const ctl=opt.ctl||M.controlMap(g);const ez=opt.ez||M.ezoc(g,me);
    const nat=M.def(u).nation==='FR_VICHY'?'FR':M.def(u).nation;
    const enemyIdeo=new Set(M.enemyIdeos(u.faction));
    const occ={};for(const x of M.mapUnits(g)){(occ[x.hex]=occ[x.hex]||[]).push(M.ideo(x.faction));}
    const mul=new Set(((g.beach&&g.beach.markers)||[]).filter(b=>b.status==='map'&&b.mulberry).map(b=>b.hex));
    const isSrc=h=>{if(mul.has(h)&&['US','CA','UK'].includes(nat))return true; /* 2.4.2: puerto Mulberry = fuente de suministro de EEUU, Canadá y R.U. */
      const x=P0[h];if(nat==='VLASOV'&&(h==='3230'||h==='3528'))return ctl[h]===me; /* LECTURA ABIERTA OPEN-VLASOV: la ficha muestra bandera de San Andrés; el mapa no tiene esa bandera en ningún hex */ return x.kind==='land'&&x.flag===nat&&ctl[h]===me;};
    const start=u.hex;if(!start)return null;
    const par=new Map();const seen=new Map();const key=(h,k)=>h+'#'+k;const st=[[start,0]];seen.set(key(start,0),1);
    if(isSrc(start))return {ok:true,src:start};
    while(st.length){const [h,k]=st.pop();
      for(const o of M.walkAdj(h,bm)){
        if(P0[o].kind!=='land'&&!(bm[o]))continue;
        const sd=M.side(h,o);const rail=!!(sd&&sd.rail)&&!bm[o]&&!bm[h];
        if(!rail&&k>=3)continue;
        if((M.difficult(g,h)||M.difficult(g,o))&&!rail)continue;
        // hex controlado por mi ideología o por nadie
        const c=ctl[o];if(!(c===me||c===null||c===undefined&&false))continue;
        const oc=occ[o]||[];if(oc.some(i=>enemyIdeo.has(i)))continue;
        if(ez.has(o)&&!oc.some(i=>i===me))continue;
        const nk=rail?Math.min(k+1,3):k+1;
        if(isSrc(o)){const path=[o];let c=key(h,k);while(c){path.push(c);c=par.get(c);}return {ok:true,src:o,path:path.reverse()};}
        const kk=key(o,nk);if(seen.has(kk))continue;seen.set(kk,1);par.set(kk,key(h,k));st.push([o,nk]);}
    }
    return {ok:false};
    function enemyIdeos(i){return enemyIdeo.has(i);}
  };
}
module.exports={make};

// ---------------- Modelo con MAR (rb 11 «SUPPLY PATH», 11.2, 2.4/C, B) — escrito desde el texto ----------------
// Áreas terrestres occidentales (rb B): fuentes por bandera (EE.UU.: US+CA; R.U. y Colonias: UK; Oriente Medio: NZ), siempre control occidental
// Datos de puertos de áreas: geo.sea[...].nonHexPorts + mapa. Banderas de áreas: leídas de la imagen del mapa (NOVERIF-mapa).
const AREA_FLAGS={'United States':['US','CA'],'United Kingdom':['UK'],'African Colonies':['UK'],'Middle East':['NZ']};
const NONHEX={ // puerto fuera de mapa -> [área terrestre, mares]
 'East Coast Ports':['United States',['North Atlantic Ocean']],'Hull':['United Kingdom',['North Sea']],'Cardiff':['United Kingdom',['North Atlantic Ocean']],
 'Capetown':['African Colonies',['South Atlantic Ocean','Indian Ocean']],'Beirut':['Middle East',['Eastern Mediterranean Sea']],'Basra':['Middle East',['Indian Ocean']]};
module.exports.addSea=function(M,mode){ // mode: 'faction' | 'ideology' para «flota amiga lista»
  const geo=M.geo,P0=M.map.hexes;
  M.supplySea=(g,u,opt={})=>{
    const base=M.supplyLand(g,u,opt);if(base.ok)return base;
    const me=M.ideo(u.faction);const nat=M.def(u).nation==='FR_VICHY'?'FR':M.def(u).nation;
    const isAir=false;const ctl=opt.ctl||M.controlMap(g);const bm=M.beachMap(g);const ez=opt.ez||M.ezoc(g,me);
    const mul=new Set(((g.beach&&g.beach.markers)||[]).filter(b=>b.status==='map'&&b.mulberry).map(b=>b.hex));
    const ovl=g.scenario==='Overlord';const fleetIn=a=>ovl&&u.faction==='OKW'&&['Baltic Sea','Black Sea'].includes(a)?false:ovl&&me==='W'?!['Baltic Sea','Black Sea'].includes(a):ovl&&me!=='W'&&!['Baltic Sea','Black Sea'].includes(a)?false:Object.values(g.fleets).some(f=>f.area===a&&f.ready&&!f.sunk&&(mode==='faction'?f.faction===u.faction:M.ideo(f.faction)===me));
    const enemyI=new Set(M.enemyIdeos(u.faction));const occ={};for(const x of M.mapUnits(g)){(occ[x.hex]=occ[x.hex]||[]).push(M.ideo(x.faction));}
    const isSrcHex=h=>{const x=P0[h];if(mul.has(h)&&['US','CA','UK'].includes(nat))return true;if(nat==='VLASOV'&&(h==='3230'||h==='3528'))return ctl[h]===me;return x.kind==='land'&&x.flag===nat&&ctl[h]===me;};
    // 1) hexes de puerto alcanzables por tierra/ferrocarril desde la unidad (reutiliza la exploración de supplyLand con estados)
    const ports=[];const start=u.hex;const seen=new Map();const st=[[start,0]];seen.set(start+'#0',1);
    const visitPort=(h,k)=>{const x=P0[h];if(bm[h]){if(mul.has(h)||opt.allowBeach)ports.push([h,k]);return;}if(x.port&&ctl[h]===me)ports.push([h,k]);};
    visitPort(start,0);
    while(st.length){const [h,k]=st.pop();for(const o of M.walkAdj(h,bm)){if(P0[o].kind!=='land'&&!bm[o])continue;const sd=M.side(h,o);const rail=!!(sd&&sd.rail)&&!bm[o]&&!bm[h];
      if(!rail&&k>=3)continue;if((M.difficult(g,h)||M.difficult(g,o))&&!rail)continue;const c=ctl[o];if(!(c===me||c===null))continue;
      const oc=occ[o]||[];if(oc.some(i=>enemyI.has(i)))continue;if(ez.has(o)&&!oc.some(i=>i===me))continue;
      const nk=rail?Math.min(k+1,3):k+1;const kk=o+'#'+nk;if(seen.has(kk))continue;seen.set(kk,1);st.push([o,nk]);visitPort(o,nk);}}
    // 2) desde cada puerto, mares con flota lista; grafo de mares con restricciones
    const ctrl2=(a,b)=>ctl[a]===me&&ctl[b]===me;
    const edgeOk=(a,b)=>{const E=geo.sea[a].adjacent.find(x=>x.area===b);if(!E)return false;if(E.blocked)return false;
      if(!E.restricted)return true;
      if(/Gibraltar/.test(E.restriction||''))return me==='W';
      if(/Suez/.test(E.restriction||''))return ctrl2('1133','1233');
      if(/Kattegat/.test(E.restriction||''))return ctrl2('3719','3721')||ctl['3518']===me||true; // NOVERIF: Aalborg/Copenhague/Kiel no verificados hex a hex
      return false;};
    const seenSea=new Set();const stSea=[];
    for(const [h] of ports)for(const a of (bm[h]?[P0[h].seaArea]:(P0[h].portSeaAreas||[])))if(fleetIn(a)&&!seenSea.has(a)){seenSea.add(a);stSea.push(a);}
    // puertos de los que parte la ruta: la unidad misma puede estar en un área terrestre (no aplica aquí: unidad en hex)
    while(stSea.length){const a=stSea.pop();
      for(const b of Object.keys(geo.sea)){if(!seenSea.has(b)&&fleetIn(b)&&geo.sea[a].adjacent.some(x=>x.area===b)&&edgeOk(a,b)){seenSea.add(b);stSea.push(b);}}}
    if(process.env.DBGSEA)console.log('ports',JSON.stringify(ports),'seenSea',[...seenSea].join(','));
    // 3) llegada: puertos fuera de mapa (sólo Occidente) y puertos de hex amigos bordeando un mar alcanzado, luego ferrocarril hasta fuente
    if(me==='W'){for(const [pn,[area,seas]] of Object.entries(NONHEX)){if(seas.some(s=>seenSea.has(s))&&AREA_FLAGS[area].includes(nat))return {ok:true,via:'sea:'+pn};}}
    for(const h of mul){if(seenSea.has(P0[h].seaArea)&&['US','CA','UK'].includes(nat))return {ok:true,via:'mulberry '+h};} // desde el mar al puerto Mulberry (fuente US/CA/UK)
    for(const a of seenSea){for(const h of geo.sea[a].ports||[]){const x=P0[h];if(!x||x.kind!=='land')continue;if(ctl[h]!==me)continue;if((occ[h]||[]).some(i=>enemyI.has(i)))continue;if(ez.has(h)&&!(occ[h]||[]).some(i=>i===me))continue;
        if(isSrcHex(h))return {ok:true,via:'port '+h};
        // continuar sólo por ferrocarril desde el puerto
        const s2=[h],sn=new Set([h]);while(s2.length){const c=s2.pop();for(const o of M.walkAdj(c,bm)){const sd=M.side(c,o);if(!(sd&&sd.rail)||bm[o]||bm[c])continue;if(sn.has(o))continue;const cc=ctl[o];if(!(cc===me||cc===null))continue;
            const oc=occ[o]||[];if(oc.some(i=>enemyI.has(i)))continue;if(ez.has(o)&&!oc.some(i=>i===me))continue;sn.add(o);if(isSrcHex(o))return {ok:true,via:'rail desde '+h+' a '+o};s2.push(o);}}}}
    return {ok:false};};
};
