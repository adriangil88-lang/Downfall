// audit67 T5 — OPEN-FLEET-IDEOLOGY, 2.ª lectura. rb 2.4.1: «Naval units are active during their faction's Ops order if depicted on the order marker.» + 7.1 «The active faction can … move active naval units through sea areas».
// OKH y OKW son FACCIONES distintas (Introducción: «the Axis ideology includes the OKH and OKW factions»; 2.5: 7 órdenes Ops por facción). Esperado: los movedores de la orden de F son SOLO las flotas con faction===F
// (listas, no hundidas, en un área de mar, sin ubicación fija, aún no movidas). Probe: PT.fleetMovers(g,F) en 75 instantáneas reales de partidas × F∈{OKH,OKW,WEST,SOV}.
const {loadDF}=require('./lib');const fs=require('fs');
const DF=loadDF();const {CL,PT}=DF;
const files=fs.readdirSync('out/snaps').filter(f=>/^[cho]\d+\.json$/.test(f));const snaps=files.flatMap(f=>JSON.parse(fs.readFileSync('out/snaps/'+f)));
const SEA=new Set(Object.values(DF.geo.hexes||{}).map(h=>h.seaArea).filter(Boolean));
const st={states:0,pairs:0,eng:0,cross:0,missing:0};const ex=[];
for(const sn of snaps){const g=CL.deserialize(sn.ser);st.states++;
  const areas=new Set();const m=DF.En.getMap(g);for(const h of Object.values(m.hexes))if(h.seaArea)areas.add(h.seaArea);
  for(const F of ['OKH','OKW','WEST','SOV']){
    g.perf=g.perf||{};const gp=CL.deserialize(sn.ser);gp.perf={F,fleetMoved:new Set()};
    const eng=new Set(PT.fleetMovers(gp,F).map(f=>f.id));
    const exp=new Set(Object.values(gp.fleets).filter(f=>f.faction===F&&f.area&&(areas.has(f.area)||/Sea|Ocean/.test(f.area))&&f.ready&&!f.sunk&&!DF.geo.fleetDefs[f.gpid]?.fixedArea).map(f=>f.id));
    st.pairs++;st.eng+=eng.size;
    for(const i of eng)if(!exp.has(i)){st.cross++;if(ex.length<5)ex.push({F,fleet:i,name:gp.fleets[i].name,faction:gp.fleets[i].faction,area:gp.fleets[i].area});}
    for(const i of exp)if(!eng.has(i))st.missing++;}}
console.log('FLEET67',JSON.stringify(st));console.log(ex.map(e=>JSON.stringify(e)).join('\n'));
