// audit67 T5 — OPEN-VLASOV, 2.ª lectura. Evidencia: (1) la ficha «OKH Vlasov» lleva DOS banderas (alemana + San Andrés) — ninguna otra ficha lleva dos (img/OKH Vlasov.png);
// (2) rb 11 «A supply source for a given combat unit is any friendly-controlled land hex … containing a flag symbol matching the flag on the unit»; (3) el mapa SÍ tiene la bandera de San Andrés: 3230 Kiev y 3528 Minsk (plantilla, 2 coincidencias exactas).
// Lectura: Vlasov traza suministro a cualquier hex con bandera alemana (GE) O de San Andrés. Esperado = OR(suministro de una unidad alemana en ese hex, suministro de Vlasov del motor v073 [sólo San Andrés]).
const {loadDF,mkrng}=require('./lib');const fs=require('fs');
const NEW=loadDF(process.env.ENGINE||'/home/claude/work/audit67/engine_v074.js'),OLD=loadDF('/home/claude/work/rel6/Downfall_digital/engine.js');
const files=fs.readdirSync('out/snaps').filter(f=>/^[cho]\d+\.json$/.test(f));const snaps=files.flatMap(f=>JSON.parse(fs.readFileSync('out/snaps/'+f)));
const rng=mkrng(67600);let n=0,diffs=[],st={states:0,hexes:0,vOldOnly:0,geOnly:0,both:0,none:0,vNewMismatch:0};
const KMSET=()=>{const k=process.env.KM;const o={};if(k==='1'||/3230/.test(k))o['3230']='SOV';if(k==='1'||/3528/.test(k))o['3528']='SOV';return o;};
const IDEO=f=>(f==='OKH'||f==='OKW')?'AXIS':f;
for(const sn of snaps.slice(0,+process.argv[2]||40)){
  const g0=NEW.CL.deserialize(sn.ser);const m=NEW.En.getMap(g0);
  const vl=Object.values(g0.units).find(u=>/Vlasov/.test(u.name));const ge=Object.values(g0.units).find(u=>u.faction==='OKH'&&NEW.geo.unitDefs[u.gpid].nation==='GE'&&!u.hex&&!u.removed&&!NEW.geo.unitDefs[u.gpid].supplyFront&&NEW.geo.unitDefs[u.gpid].typeFront==='leg');
  if(!vl||!ge)continue;st.states++;
  const lands=Object.keys(m.hexes).filter(h=>m.hexes[h].kind==='land'&&h!=='1234');
  for(let k=0;k<60;k++){const h=k<2?['3230','3528'][k]:rng.pick(lands);
    if(Object.values(g0.units).some(u=>u.hex===h&&!u.removed&&IDEO(u.faction)!=='AXIS'))continue;
    const ev=(D,gSer,id)=>{const g=D.CL.deserialize(gSer);if(process.env.KM)g.cityControl=Object.assign({},g.cityControl||{},KMSET());const mm=D.En.getMap(g);const u=g.units[id];u.hex=h;u.box=null;u.steps=1;u.back=false;u.removed=false;
      for(const o of Object.values(g.units))if(o.id!==id&&(o.id===vl.id||o.id===ge.id)){o.hex=null;}
      return D.R.supplied(g,mm,u);};
    const ser=NEW.CL.serialize(g0);
    let vNew,vOld,geNew;try{vNew=ev(NEW,ser,vl.id);vOld=ev(OLD,ser,vl.id);geNew=ev(NEW,ser,ge.id);}catch(e){diffs.push({kind:'exc',msg:e.message.slice(0,80)});continue;}
    st.hexes++;const exp=vOld||geNew;
    if(vOld&&!geNew)st.vOldOnly++;else if(!vOld&&geNew)st.geOnly++;else if(vOld&&geNew)st.both++;else st.none++;
    if(!!vNew!==!!exp){st.vNewMismatch++;if(diffs.length<8)diffs.push({kind:'vlasov',h,vNew,vOld,geNew});}
  }
}
// entryHexes: esperado = entradas de Vlasov del motor v073 (sólo Kiev/Minsk) ∪ entradas de una unidad alemana (hexes GE) — sólo hexes (sin «area:»)
for(const sn of snaps.slice(0,+process.argv[2]||40)){
  const mk=D=>{const g=D.CL.deserialize(sn.ser);if(process.env.KM)g.cityControl=Object.assign({},g.cityControl||{},KMSET());return g;};
  const gN=mk(NEW),gO=mk(OLD);const vl=Object.values(gN.units).find(u=>/Vlasov/.test(u.name));const ge=Object.values(gN.units).find(u=>u.faction==='OKH'&&NEW.geo.unitDefs[u.gpid].nation==='GE'&&!u.hex&&!u.removed&&!NEW.geo.unitDefs[u.gpid].isHQ);
  if(!vl||!ge||vl.hex||ge.hex)continue;const mN=NEW.En.getMap(gN),mO=OLD.En.getMap(gO);
  const hx=a=>a.filter(x=>!/^area:/.test(x));const eN=new Set(hx(NEW.R.entryHexes(gN,mN,gN.units[vl.id])));
  const exp=new Set([...hx(OLD.R.entryHexes(gO,mO,gO.units[vl.id])),...hx(NEW.R.entryHexes(gN,mN,gN.units[ge.id]))]);
  st.entry=(st.entry||0)+1;if(exp.size)st.entryNonEmpty=(st.entryNonEmpty||0)+1;
  const a=[...exp].filter(x=>!eN.has(x)),b=[...eN].filter(x=>!exp.has(x));if(a.length||b.length)diffs.push({kind:'entry',missing:a.slice(0,4),extra:b.slice(0,4)});}
console.log('VLASOV67',JSON.stringify(st),'DIFFS',diffs.length);console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));
