// audit63 — constructor de estados forzados
const IDEO=f=>(f==='OKH'||f==='OKW')?'AXIS':f;
function clearBoard(DF,g,{keepFleets=true}={}){
  for(const u of Object.values(g.units)){if(u.hex){u.hex=null;u.box='Unused';}
    else if(u.box&&!/Force Pool|Unused/.test(u.box)){u.box='Unused';}}
  for(const p of Object.values(g.partisans||{})){p.hex=null;p.box='Western & OKH Force Pool';}
  g.pending=null;return g;}
// elige una unidad terrestre libre (en Unused/pool) por facción y nación, sin insignia de suministro, de tipo opcional
function pick(DF,g,sp){try{return pick0(DF,g,sp)}catch(e){if(sp.type){return pick0(DF,g,{...sp,type:null});}throw e;}}
function pick0(DF,g,{faction,nation,type,steps,notBadge=true,name}){
  const defs=DF.geo.unitDefs;
  for(const u of Object.values(g.units)){
    if(u.hex||u.removed||u.used63)continue;
    if(u.faction!==faction)continue;if(nation&&u.nation!==nation)continue;
    const d=defs[u.gpid];if(!d)continue;
    if(notBadge&&(u.back?d.supplyBack:d.supplyFront))continue;
    const t=u.back&&d.typeBack?d.typeBack:d.typeFront;
    if(type&&t!==type)continue;if(name&&!new RegExp(name).test(u.name))continue;
    u.used63=true;return u;}
  throw new Error('no unit '+JSON.stringify({faction,nation,type}));}
function place(DF,g,hex,spec){const u=pick(DF,g,spec);u.hex=hex;u.box=null;if(spec.steps)u.steps=Math.min(spec.steps,DF.geo.unitDefs[u.gpid].maxSteps);return u;}
function finish(g){for(const u of Object.values(g.units))delete u.used63;return g;}
module.exports={clearBoard,pick,place,finish,IDEO};
