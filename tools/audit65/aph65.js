// audit65 — elegibilidad COMPLETA del hex de colocación/rebase de un aéreo (10.3, 2.3.2, A.1, 11 Supply): modelo propio, estados aleatorios.
// hex elegible = tierra, no playa/ME, ciudad o puerto o raíl, sin otro aéreo, sin unidad de combate enemiga, no en ZOC enemiga salvo unidad amiga,
// control propio o ninguno (A.2), y suministro trazable (≤3 hexes cualquiera, luego sólo raíl; ZOC/unidades enemigas bloquean; control; terreno difícil sólo por raíl)
// hasta una fuente cuya bandera pertenezca a la facción (sin mar: flotas fuera). Banderas de la facción = naciones de sus unidades (2.1.2 / 11).
const {loadDF,mkrng}=require('./lib');const MOV=require('./mov64');const {randomState}=require('./cmp_reach');const {syncBeach}=require('../audit63/supcmp');
const fs=require('fs'),vm=require('vm');
const SEAD=(()=>{const src=fs.readFileSync(require('./lib').enginePath(),'utf8').replace(/\.exports\s*=\s*\{\s*seaAreas:/,'.exports=globalThis.__SEAD={seaAreas:').replace(/\.exports\s*=\s*\{\s*areas:/,'.exports=globalThis.__AREAD={areas:');const ctx={console,setTimeout,clearTimeout};ctx.globalThis=ctx;vm.createContext(ctx);vm.runInContext(src+';',ctx);return {sea:ctx.__SEAD.seaAreas,areas:ctx.__AREAD.areas};})();
const DF=loadDF();const IDEO=MOV.IDEO;const NS=+process.argv[2]||60,S0=+process.argv[3]||65100;
let nMixed=0,comps=0,diffs=[],nElig=0,nMine=0;const defs=DF.geo.unitDefs;
const flagsOf=F=>{const s=new Set();for(const d of Object.values(defs))if(d.faction===F&&d.nation)s.add(d.nation==='FR_VICHY'?'FR':d.nation);if(F==='WEST')s.add('MULBERRY');return s;};
const FLAGS={};for(const F of ['SOV','WEST','OKH','OKW'])FLAGS[F]=flagsOf(F);
if(process.env.SHOWFLAGS)console.log(JSON.stringify(Object.fromEntries(Object.entries(FLAGS).map(([k,v])=>[k,[...v]]))));
for(let k=(+process.env.K0||0);k<(process.env.K0?+process.env.K0+1:NS);k++){
  const {g,rng,near}=randomState(DF,S0+k);const m=syncBeach(DF,g);const M=MOV.build(DF,g);const H=m.hexes;
  // ciudades: control aleatorio parcial
  for(const c of Object.keys(g.cityControl))if(rng()<0.35)g.cityControl[c]=rng.pick(['AXIS','SOV','WEST']);
  for(const a of Object.values(g.air)){a.hex=null;a.box=['SOV','OKW'].includes(a.faction)?'Soviet & OKW Force Pool':'Western & OKH Force Pool';a.land=null;}
  const Fa=rng.pick(['SOV','WEST','OKH','OKW']);const s=IDEO(Fa);
  // otros aéreos (cualquiera) en hex aleatorios de la zona
  for(const o of Object.values(g.air))if(rng()<0.25){const hx=rng.pick(near);if(M.isLand(hx)&&!M.isBeach(hx)&&!Object.values(g.air).some(x=>x.hex===hx)){o.hex=hx;o.box=null;}}
  for(const f of Object.values(g.fleets))f.area='Unused';
  g.pending=null;
  for(const b of ((g.beach&&g.beach.markers)||[]))if(b.status==='map'&&b.hex)g.cityControl[String(b.hex)]='WEST';
  const mm=syncBeach(DF,g);const M2=MOV.build(DF,g);
  // control A.2 propio: anclas = control de ciudades (cityControl) + unidades de combate; hex no-ciudad = ideología más cercana (BFS) si única
  const cc=g.cityControl;const anchors=[];for(const h of Object.keys(cc))if(M2.isLand(h))anchors.push([h,cc[h]]);
  for(const u of Object.values(g.units))if(u.hex&&!u.removed)anchors.push([u.hex,IDEO(u.faction)]);
  const dist=new Map();const ids=new Map();let fr=[];
  for(const [h,i] of anchors){if(!dist.has(h)){dist.set(h,0);ids.set(h,new Set([i]));fr.push(h);}else if(dist.get(h)===0)ids.get(h).add(i);}
  for(;fr.length;){const nx=[];for(const h of fr)for(const n of M2.adj(h)){if(!M2.isLand(n))continue;if(!dist.has(n)){dist.set(n,dist.get(h)+1);ids.set(n,new Set(ids.get(h)));nx.push(n);}else if(dist.get(n)===dist.get(h)+1)for(const i of ids.get(h))ids.get(n).add(i);}fr=nx;}
  const ctl=h=>{ if(cc[h]!==undefined&&(H[h].city||H[h].port))return cc[h];const hu=(M2.at.get(h)||[]);const set=ids.get(h);return set&&set.size===1?[...set][0]:null;};
  const okc=h=>{const c=ctl(h);return c===null||c===s||(c==='AXIS'&&s==='AXIS');};
  const ownOf=h=>{const c=ctl(h);return c===null?true:c===s;};
  const ZE=M2.inZocHexes(s);const owners=M2.zocOwners(s);
  const rails=new Set();for(const sd of mm.sides.values())if(sd.rail){rails.add(String(sd.a));rails.add(String(sd.b));}
  const airAt=new Set(Object.values(g.air).filter(a=>a.hex).map(a=>String(a.hex)));
  const wOf=h=>/^(Egypt|Libya)/.test(H[h].country||'')?'fair':g.weather;const diffH=h=>(H[h].terrain==='mountains'&&wOf(h)==='snow')||(H[h].terrain==='swamp'&&wOf(h)==='mud');
  const flags=FLAGS[Fa];const isEn=u=>(IDEO(u.faction)==='AXIS')!==(s==='AXIS');const enemyHex=new Set(M2.units.filter(isEn).map(u=>u.hex));
  const friendlyHex=new Set(M2.units.filter(u=>IDEO(u.faction)===s).map(u=>u.hex));
  const MUL=new Set(((g.beach&&g.beach.markers)||[]).filter(b=>b.status==='map'&&b.mulberry).map(b=>String(b.hex)));
  const isSrc=h=>(flags.has('VLASOV')&&(h==='3230'||h==='3528')&&ctl(h)===s)||(MUL.has(h)&&s==='WEST'&&Fa==='WEST')||H[h].flag&&flags.has(H[h].flag)&&ownOf(h)&&ctl(h)===s;
  const OV=g.scenario==='Overlord'&&Fa==='WEST';
  const gibOK=true,suezOK=ctl('1133')===s&&ctl('1233')===s;
  const seaOf=h=>Object.keys(SEAD.sea).filter(a=>(SEAD.sea[a].ports||[]).map(String).includes(String(h)));
  const seaClosure=(a0)=>{const S=new Set([a0]),q=[a0];while(q.length){const a=q.shift();for(const e of SEAD.sea[a].adjacent||[]){if(e.blocked||S.has(e.area))continue;if(/^(Baltic|Black)/.test(e.area))continue;
      if(e.restricted){const r=e.restriction||'';let ok;if(/Gibraltar|Only Western/i.test(r))ok=true;else if(/Kattegat|Kiel/i.test(r))ok=ctl('3618')===s||(ctl('3719')===s&&ctl('3918')===s);else if(/Suez/i.test(r))ok=suezOK;else ok=true;if(!ok)continue;}
      S.add(e.area);q.push(e.area);}}return S;};
  const seaSrc=(areas)=>{for(const [nm,ar] of Object.entries(SEAD.areas))if(ar.flags.some(f=>flags.has(f))&&ar.ports.some(p=>p.seaAreas.some(x=>areas.has(x))))return true;return false;};
  const supplied=(X)=>{const seen=new Set([X+'|0|0']);const q=[{h:X,k:0,p2:0}];const seaDone=new Set();
    while(q.length){const c=q.shift();if(isSrc(c.h))return true;
      if(Fa==='WEST'&&!c.p2&&c.k<=2&&[...M2.beachHexes].some(([bh,bi])=>bi.mulberry&&bi.target===c.h))return true;
      if(OV&&H[c.h].port&&!H[c.h].beachheadPort&&!seaDone.has(c.h)){seaDone.add(c.h);const areas=new Set();for(const a0 of seaOf(c.h)){if(/^(Baltic|Black)/.test(a0))continue;for(const a of seaClosure(a0))areas.add(a);}
        if(areas.size){if(seaSrc(areas))return true;for(const a of areas)for(const p of SEAD.sea[a].ports||[]){const ph=String(p);if(!H[ph]||ph===c.h)continue;if(enemyHex.has(ph))continue;if(ZE.has(ph)&&!friendlyHex.has(ph))continue;if(!(okc(ph)||isSrc(ph)))continue;const key=ph+'|3|1';if(seen.has(key))continue;seen.add(key);q.push({h:ph,k:3,p2:1});}}}
      for(const n of M2.adj(c.h)){if(!M2.isLand(n)||M2.isBeach(n))continue;
        if(enemyHex.has(n))continue;                       // no entra en hex con unidad enemiga
        if(ZE.has(n)&&!friendlyHex.has(n))continue;        // ni en hex en ZOC enemiga salvo ocupado por amiga
        if(M2.spineZoc&&false)continue;
        if(!(okc(n)||isSrc(n)))continue;
        const sd=M2.side(c.h,n);const rail=!!sd.rail;if(!rail&&(diffH(c.h)||diffH(n)))continue;
        if(c.p2&&!rail)continue;const nk=Math.min(3,c.k+1);const p2=nk>=3?1:0;
        const key=n+'|'+nk+'|'+p2;if(seen.has(key))continue;seen.add(key);q.push({h:n,k:nk,p2});}}
    return false;};
  if(process.env.DBG){for(const h of process.env.DBG.split(','))console.log('DBG',h,'ctl',ctl(h),'cc',cc[h],'dist',dist.get(h),[...(ids.get(h)||[])],'enemy',enemyHex.has(h),'ZE',ZE.has(h),'src',isSrc(h),'sup',supplied(h));}
  const mine=[];
  for(const h of Object.keys(H)){const X=H[h];if(X.kind!=='land'&&!MUL.has(h))continue;if(h==='1234')continue;if(MUL.has(h)){if(Fa!=='WEST'||!okc(h)||airAt.has(h)||enemyHex.has(h)||(ZE.has(h)&&!friendlyHex.has(h)))continue;mine.push(h);continue;}if(M2.isBeach(h)||X.beachheadPort)continue;
    if(!(X.city||X.port||rails.has(h)))continue;if(airAt.has(h))continue;if(enemyHex.has(h))continue;
    if(ZE.has(h)&&!friendlyHex.has(h))continue;
    const c=ctl(h);if(c!==null&&c!==s)continue;
    if(supplied(h))mine.push(h);}
  let eng;try{if(process.env.LOGH){DF.__ctx.__LOGON=true;}eng=DF.__APH(g,mm,Fa);DF.__ctx.__LOGON=false;}catch(e){diffs.push({k,kind:'exc',msg:e.message});continue;}
  comps++;nElig+=eng.length;nMine+=mine.length;const E=new Set(eng.map(String)),Mi=new Set(mine);
  const mixed=h=>{if(MUL.has(h)&&Fa!=='WEST')return true;if(true){const u=(M2.at.get(h)||[]);return u.some(isEn)&&u.some(x=>!isEn(x));}const u=(M2.at.get(h)||[]);return u.some(x=>IDEO(x.faction)==='AXIS')&&u.some(x=>IDEO(x.faction)!=='AXIS')||(u.some(x=>IDEO(x.faction)!==s)&&u.some(x=>IDEO(x.faction)===s));};
  for(const h of E)if(!Mi.has(h)&&mixed(h)){nMixed++;continue}else if(!Mi.has(h))diffs.push({k,Fa,kind:"eng-only",h,w:g.weather,sc:g.scenario,pt:!!H[h].port,bh:!!H[h].beachheadPort,b:M2.isBeach(h)});for(const h of Mi)if(!E.has(h))diffs.push({k,Fa,kind:'mine-only',h,w:g.weather});
}
console.log('APH65 mixed-skipped',nMixed,'comps',comps,'elegibles motor',nElig,'mios',nMine,'DIFFS',diffs.length);const by={};for(const d of diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(JSON.stringify(by));const hh={};for(const d of diffs){const kk=d.Fa+" "+d.w;hh[kk]=(hh[kk]||new Set());hh[kk].add(d.h)};for(const k in hh)console.log(k,[...hh[k]].join(","));console.log(diffs.slice(0,40).map(d=>JSON.stringify(d)).join("\n"));console.log(diffs.slice(0,0).map(d=>JSON.stringify(d)).join('\n'));
