// audit66 T4 — enumeración sistemática por carta: contexto (rol × bando × composición de unidades × terreno/país/fila del hex × clima × turno × partisanos × aire × retirada)
// contra un modelo ESPERADO escrito desde el TEXTO de cada carta (out/cards.txt). Llama directamente a Cards.playable (expuesto por lib.js) con contextos sintéticos.
// Resultado esperado por carta: null (no ofrecida) o {effect normalizado} / {pips,drm}. Lecturas abiertas: S13/S23 (jugable aunque su condición no aplique) y W15 (clima).
const {loadDF,mkrng}=require('./lib');const fs=require('fs');
const DF=loadDF();const P=DF.__PLAYABLE;const geo=DF.geo;const defs=geo.unitDefs;
const g0=DF.createGame('Campaign',1);const map=DF.En.getMap(g0);const H=map.hexes;
const CARDS={};for(const d of ['axis','soviet','west'])for(const c of geo.cards[d])CARDS[c.id]=c;
const N=+process.argv[2]||4000,S0=+process.argv[3]||66300;const READ=process.env.READ||'engine'; // 'engine' = lectura de condición como el motor para S13/S23
// --- hechos de unidad leídos de los datos de unidad (nación, tipo por lado) — el criterio «blindada» sale del reglamento (tanques y mecanizadas, p.1327)
const side=u=>{const d=defs[u.gpid];return u.back&&d.typeBack?d.typeBack:d.typeFront;};
const German=u=>defs[u.gpid].nation==='GE';
const armored=u=>['tank','mechanized'].includes(side(u));
const nat=u=>defs[u.gpid].nation;
const rough=h=>['hills','forest','mountains','swamp'].includes(H[h].terrain);
const row=h=>Math.floor(Number(h)/100);
const inItaly=h=>/Italy/.test(H[h].country||'')&&!/^Libya/.test(H[h].country||'');
const WX={fair:true,snow:true,mud:true};
function expected(id,c){ // c: {role,faction,units,hex,weatherEff,airSup,retreatPossible,enemyAirInRange,turn,partisansHere}
  const U=f=>c.units.some(f),att=c.role==='att',T=c.turn;
  const dec=(pip,drm)=>({pips:pip,drm});const byWx={byWx:true};
  switch(id){
    case 'A2':return U(u=>German(u)&&['OKH','OKW'].includes(u.faction))?byWx:null;
    case 'A3':return c.units.length?byWx:null;
    case 'A7':return U(u=>nat(u)!=='GE'||side(u)==='fortress')?{drm:1}:null;
    case 'A8':return c.role==='def'&&rough(c.hex)&&c.units.length?{negateArmored:true}:null;
    case 'A9':return att&&U(German)?{drm:2}:null;
    case 'A11':return U(u=>German(u)&&armored(u))?{roll:'heavy_tanks'}:null;
    case 'A12':return c.role==='def'&&U(German)&&c.retreatPossible?{special:'fighting_withdrawal'}:null;
    case 'A27':return c.enemyAirInRange?{jets:true}:null;
    case 'S2':case 'S27':case 'S28':return att&&U(u=>u.faction==='SOV')?{drm:2}:null;
    case 'S5':case 'S6':return U(u=>u.faction==='SOV')&&c.partisansHere?{drm:2}:null;
    case 'S7':case 'S8':case 'S9':return U(u=>u.faction==='SOV')?byWx:null;
    case 'S11':return att&&U(u=>u.faction==='SOV')&&rough(c.hex)?{clearTerrain:true}:null;
    case 'S12':return c.weatherEff==='snow'?{weatherOverride:att?'fair':'mud'}:null;
    case 'W4':return U(u=>u.faction==='WEST')?byWx:null;
    case 'W5':return U(u=>['US','FR'].includes(nat(u)))?byWx:null;
    case 'W6':return U(u=>['UK','CA','NZ'].includes(nat(u)))?byWx:null;
    case 'W7':return U(u=>u.faction==='WEST')&&c.partisansHere?{drm:2}:null;
    case 'W9':case 'W16':return U(u=>u.faction==='WEST')?{drm:1}:null;
    case 'W15':return c.airSup===0&&c.faction==='WEST'?{airSup:true}:null;
    case 'W17':return att&&U(u=>nat(u)==='US'&&armored(u))?byWx:null;
    case 'A17':return dec(U(u=>u.faction==='OKW')?1:0,1);
    case 'A19':return dec(U(u=>u.faction==='OKH')&&T<=7?2:1,1);
    case 'A20':return dec(U(u=>u.faction==='OKH')&&T<=7?3:1,1);
    case 'A21':case 'A22':return dec(U(u=>u.faction==='OKH')&&T<=5?2:1,1);
    case 'A24':return dec(U(u=>u.faction==='OKW')?2:1,1);
    case 'A26':case 'A29':case 'A30':return dec(U(u=>u.faction==='OKW')?1:0,1);
    case 'S13':return !att?dec(1,1):row(c.hex)>=37?dec(0,1):(READ==='text'?dec(0,0):null);
    case 'S14':return dec(1,1);
    case 'S15':case 'S16':case 'S19':case 'S20':case 'S21':case 'S22':case 'S26':return dec(T<=3?1:2,1);
    case 'S17':return dec(T<=5?1:2,1);
    case 'S23':return att&&row(c.hex)<=29?dec(1,1):(READ==='text'?dec(0,0):null);
    case 'S29':case 'S31':return dec(2,1);
    case 'W18':return dec(1,1);
    case 'W20':return dec(U(u=>['UK','CA'].includes(nat(u)))?3:2,1);
    case 'W22':return dec(U(u=>nat(u)==='US'&&armored(u))?3:2,1);
    case 'W23':return dec(U(u=>['US','FR'].includes(nat(u)))?3:2,1);
    case 'W24':return dec(inItaly(c.hex)?2:1,1);
  }
  return undefined;}
const norm=(r)=>{ if(!r)return null; if(r.pips!==undefined)return {pips:r.pips,drm:r.drm};const e=r.effect||{};const o={};for(const k of Object.keys(e)){if(k==='drm'&&e.byWx)continue;o[k]=e[k];}return o;};
const ids=Object.keys(CARDS).filter(id=>['combat','hq'].includes(CARDS[id].card_type));
const hexes=Object.keys(H).filter(h=>H[h].kind==='land');
const bucket={};for(const h of hexes){const k=H[h].terrain+'|'+(inItaly(h)?'IT':'x')+'|'+(row(h)>=37?'N':row(h)<=29?'S':'M');(bucket[k]=bucket[k]||[]).push(h);}
const bkeys=Object.keys(bucket);
const unitsOf=f=>Object.values(g0.units).filter(u=>f.includes(u.faction));
const POOL={A:unitsOf(['OKH','OKW']),S:unitsOf(['SOV']),W:unitsOf(['WEST'])};
const res={};let total=0,diffs=[];const rng=mkrng(S0);
for(const id of ids){
  const type=CARDS[id].card_type==='hq'?'hq':'combat';const pool=POOL[id[0]];res[id]={n:0,offered:0,diff:0};
  for(let i=0;i<N;i++){
    const nU=1+rng.int(2);const units=[];for(let j=0;j<nU;j++){const u=JSON.parse(JSON.stringify(rng.pick(pool)));u.back=rng()<0.4&&!!defs[u.gpid].typeBack;units.push(u);}
    const faction=id[0]==='A'?units[0].faction:units[0].faction;
    const hex=rng.pick(bucket[rng.pick(bkeys)]);const role=rng.pick(['att','def']);const wx=rng.pick(['fair','snow','mud']);const turn=1+rng.int(8);
    const g={...g0,turn,weather:wx,hands:{},partisans:{}};const ph=rng()<0.5;if(ph){const cty=H[hex].country;const other=hexes.find(h=>H[h].country===cty&&h!==hex);if(other)g.partisans={p1:{hex:other,faction:'SOV'}};}
    const airSup=rng.pick([0,1,-1]);const rp=rng()<0.5,eair=rng()<0.5;
    const ctx={st:g,map,role,faction,units,hex,weatherEff:wx,airSup,retreatPossible:rp,enemyAirInRange:eair};
    let got;try{got=P(g,map,[id],type,ctx);}catch(e){diffs.push({id,kind:'exc',msg:e.message});continue;}
    const partisansHere=Object.values(g.partisans).some(p=>p.hex&&H[p.hex].country===H[hex].country);
    const exp=expected(id,{role,faction,units,hex,weatherEff:wx,airSup,retreatPossible:rp,enemyAirInRange:eair,turn,partisansHere});
    const eng=norm(got[0]);total++;res[id].n++;if(eng)res[id].offered++;
    if(JSON.stringify(eng)!==JSON.stringify(exp)){res[id].diff++;if(diffs.length<30)diffs.push({id,role,wx,turn,hex,terr:H[hex].terrain,units:units.map(u=>defs[u.gpid].name+(u.back?'b':'')),airSup,eng,exp});}
  }
}
const tot=Object.values(res).reduce((a,b)=>a+b.diff,0);
console.log('CARDENUM66 cartas',ids.length,'comprobaciones',total,'DIFFS',tot);
console.log(JSON.stringify(Object.fromEntries(Object.entries(res).filter(([k,v])=>v.diff))));
console.log('ofrecidas (n/ofrecida) por carta mínimo/máx:',Math.min(...Object.values(res).map(v=>v.offered)),Math.max(...Object.values(res).map(v=>v.offered)));
console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));
fs.writeFileSync('out/cardenum66.json',JSON.stringify(res));
