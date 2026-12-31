// audit65 — modelo COMPLETO de retirada del defensor (rb 8 Paso 6, 2.1.6, A.1, A.4, 2.4 partisanos, fortalezas).
// Lógica «esperada» propia (no usa AT/PM del motor para calcular): geometría de la imagen (distancia por píxeles), ZOC enemiga (Eje vs no-Eje), espinas,
// ocupación por otra ideología, playa sólo Occidente, fronteras A.4, apilamiento A.1, hex adicional por apilamiento, grupo de 2 unidades, fortalezas (se eliminan antes), mitad redondeada hacia arriba.
// Compara: pending 'apply_hits' (retreatMax, canRetreat, fortSteps), opciones del pending 'retreat' (hexes por unidad, stuck, groupStuck) y el resultado de ejecutar la retirada.
// Uso: node retreat65.js [NS] [seed0]
const {loadDF}=require('./lib');const {randomState}=require('./cmp_reach');const {syncBeach}=require('../audit63/supcmp');
const DF=loadDF();const DENSE=+process.env.DENSE||0;const NS=+process.argv[2]||40,S0=+process.argv[3]||65500;
const defs=DF.geo.unitDefs;
const IDEO=f=>f==='OKH'||f==='OKW'?'AXIS':f;
let comps={A:0,B:0,C:0},withRet=0,diffs=[],stats={hitsPend:0,retPend:0,stuck:0,groupStuck:0,ext:0,fort:0,two:0,r3:0,r4:0};
let GEO=null;
function build(g,m){
  const H=m.hexes;const ids=Object.keys(H);
  const land=ids.filter(h=>H[h].kind==='land');
  // vecinos geométricos (para distancia «más lejos»): incluye lados impasables (la regla mide distancia, no camino)
  if(!GEO){const geo=new Map();const geoAll=new Map();for(const a of ids){const l=[];for(const b of ids){if(a===b||H[a].x===undefined||H[b].x===undefined)continue;const d=Math.hypot(H[a].x-H[b].x,H[a].y-H[b].y);if(d>100&&d<175)l.push(b);}geoAll.set(a,l);}
  for(const a of land){const l=[];for(const b of land){if(a===b)continue;const d=Math.hypot(H[a].x-H[b].x,H[a].y-H[b].y);if(d>100&&d<175)l.push(b);}geo.set(a,l);}
  for(const [a,b] of [['1234','1133'],['1234','1233']]){if(!geoAll.has(a))geoAll.set(a,[]);if(!geoAll.get(a).includes(b))geoAll.get(a).push(b);if(!geoAll.get(b).includes(a))geoAll.get(b).push(a);}
  GEO={geo,geoAll};}
  const geoAll=GEO.geoAll;const isL=new Set(land);const geo={get:h=>isL.has(h)?(geoAll.get(h)||[]).filter(n=>isL.has(n)):[]};
  const beach=new Map();for(const mk of g.beach.markers)if(mk.status==='map'&&mk.hex)beach.set(String(mk.hex),{t:String(H[String(mk.hex)].beachDir.target),mul:!!mk.mulberry});
  const units=Object.values(g.units).filter(u=>u.hex&&!u.removed);
  const at=new Map();for(const u of units){(at.get(u.hex)||at.set(u.hex,[]).get(u.hex)).push(u);}
  const cache=new Map();
  const dist=(a,b)=>{let D=cache.get(a);if(!D){D=new Map([[a,0]]);let fr=[a];for(let d=1;d<=6;d++){const nx=[];for(const h of fr)for(const n of geoAll.get(h)||[])if(!D.has(n)){D.set(n,d);nx.push(n);}fr=nx;}cache.set(a,D);}return D.has(b)?D.get(b):99;};
  const imp=(a,b)=>{const s=m.side(a,b);return !!(s&&s.impassable);};
  // vecindad por ruta andable (para ZOC y movimiento): geométrica sin lados impasables + playa(sólo con su hex-flecha) + ME
  const ME='1234';
  const walk=h=>{if(beach.has(h))return [beach.get(h).t];if(h===ME)return ['1233','1133'];const out=(geo.get(h)||[]).filter(n=>!imp(h,n)&&!beach.has(n)&&n!==ME);for(const [bh,b] of beach)if(b.t===h)out.push(bh);if(h==='1233'||h==='1133')out.push(ME);return out;};
  const country=h=>beach.has(h)?H[beach.get(h).t].country:H[h].country;
  const spine=(ring,a,b)=>ring.has(a)&&ring.has(b)&&!imp(a,b)&&(geo.get(a)||[]).includes(b);
  return {H,geo,beach,units,at,dist,walk,country,imp,ME,spine};
}
const curType=u=>{const d=defs[u.gpid];return u.back?d.typeBack:d.typeFront;};
const isFort=u=>{const t=curType(u);return t==='fortress'||t==='airdrop';};
function model(g,B,defIds,r0){
  // devuelve funciones de retirada para el grupo defensor
  const D=defIds.map(i=>g.units[i]);const T=D[0].hex;const s=IDEO(D[0].faction);
  const enemy=u=>(IDEO(u.faction)==='AXIS')!==(s==='AXIS');
  const zu=B.units.filter(u=>enemy(u)&&curType(u)!=='airdrop');
  const rings=zu.map(u=>({hex:u.hex,ring:new Set([u.hex,...B.walk(u.hex)])}));
  const zoc=new Set();for(const r of rings)for(const h of r.ring)zoc.add(h);
  const occOther=h=>(B.at.get(h)||[]).some(u=>IDEO(u.faction)!==s);
  const borderOk=(from,to)=>{if(s==='AXIS')return true;const c1=B.country(from),c2=B.country(to);if(c1===c2)return true;
    const cu=B.units.filter(u=>B.country(u.hex)===c2);const cp=Object.values(g.partisans||{}).filter(p=>p.hex&&B.country(String(p.hex))===c2);
    if(cu.some(u=>IDEO(u.faction)===s)||cp.some(p=>p.faction&&IDEO(p.faction)===s))return true;if(cu.some(u=>IDEO(u.faction)==='AXIS'))return true;if(!cu.length)return true;
    return false;};
  // caminos de exactamente k hexes cada uno un hex más lejos de T
  const ends=(unit,k)=>{const out=new Set();const rec=(h,c)=>{if(c===k){out.add(h);return;}for(const n of B.walk(h)){if(B.dist(T,n)!==B.dist(T,h)+1)continue;
      if(occOther(n))continue;if(zoc.has(n))continue;
      if(rings.some(r=>B.spine(r.ring,h,n)))continue;
      if(s!=='WEST'&&B.beach.has(n))continue;if(s!=='WEST'&&B.beach.has(h))continue;
      if(n===B.ME&&s!=='WEST')continue;
      if(!borderOk(h,n))continue;
      rec(n,c+1);}};rec(unit.hex,0);return out;};
  const stackOK=(ids,h)=>{if(h===B.ME)return s==='WEST'&&!(B.at.get(h)||[]).some(u=>IDEO(u.faction)!=='WEST');
    const there=(B.at.get(h)||[]).filter(u=>!ids.includes(u.id));if(there.some(u=>IDEO(u.faction)!==s))return false;const all=[...there,...ids.map(i=>g.units[i])];
    const lim=(B.beach.has(h)&&!B.beach.get(h).mul)?4:6;return all.length<=2&&all.reduce((x,u)=>x+u.steps,0)<=lim;};
  const legal=(unit,k)=>[...ends(unit,k)].filter(h=>stackOK([unit.id],h));
  const opt=(unit,k)=>{let w=legal(unit,k);let ext=false;if(!w.length){w=legal(unit,k+1);ext=true;}return {w,ext};};
  return {D,T,s,ends,legal,opt,stackOK,zoc};
}
function run(){
for(let k=(+process.env.K0||0);k<(process.env.K0?+process.env.K0+1:NS);k++){
  const {g,rng,near}=randomState(DF,S0+k);
  if(DENSE){const Fz=require('../audit63/forced');const facs=['SOV','WEST','OKH','OKW'];for(let i=0;i<DENSE;i++){try{Fz.place(DF,g,rng.pick(near),{faction:rng.pick(facs),nation:null,type:null,steps:1+rng.int(3)});}catch(e){}}
    for(const p of Object.values(g.partisans))if(rng()<0.3){p.hex=rng.pick(near);p.box=null;}Fz.finish(g);}
  const m=syncBeach(DF,g);const B=build(g,m);
  // hexes candidatos con 1-2 unidades de la misma ideología
  const byHex=new Map();for(const u of B.units){if(!byHex.has(u.hex))byHex.set(u.hex,[]);byHex.get(u.hex).push(u);}
  let tries=0;
  for(const [T,us] of byHex){
    if(tries>=10)break;if(T==='1234'||B.beach.has(T))continue;
    const I=new Set(us.map(u=>IDEO(u.faction)));if(I.size!==1||us.length>2)continue;tries++;
    // modificaciones: fortaleza y segundo defensor
    const g2=DF.CL.deserialize(DF.CL.serialize(g));const m2=syncBeach(DF,g2);
    for(const u of us){const d=defs[u.gpid];const uu=g2.units[u.id];if(d.typeBack==='fortress'&&rng()<0.5){uu.back=true;}}
    const fortHere=us.filter(u=>g2.units[u.id]&&defs[u.gpid].typeBack==='fortress'&&g2.units[u.id].back).length;
    const Bm=build(g2,m2);
    for(let H=1;H<=8;H++){
      const g3=DF.CL.deserialize(DF.CL.serialize(g2));const m3=syncBeach(DF,g3);
      const defIds=us.map(u=>u.id);const Mo=model(g3,Bm,defIds,0);
      const NF=Mo.D.filter(u=>!isFort(u)),FU=Mo.D.filter(isFort);const fortSteps=FU.reduce((a,u)=>a+u.steps,0);
      const F2=['SOV','WEST','OKH','OKW'].find(f=>(IDEO(f)==='AXIS')!==(Mo.s==='AXIS'));
      g3.perf=g3.perf||{};for(const f of Object.keys(g3.hands||{}))g3.hands[f]=[];
      g3.combat={target:Mo.T,defIds,retreat:null,stackedPartisans:[],defPartisans:[],decider:Mo.D[0].faction,F:F2,primary:null,flankers:[],ranged:[],
        roll:{dice:[3,4],total:7,modified:7},result:{aHits:0,dHits:H}};
      g3.pending=null;
      let res;try{res=DF.AT.afterRoll(g3,m3);}catch(e){diffs.push({k,T,H,kind:'exc-A',msg:e.message});continue;}
      const P=res&&res.pending;if(!P||P.type!=='apply_hits'||P.side!=='def'){diffs.push({k,T,H,kind:'A-sin-pending',res:JSON.stringify(res).slice(0,120)});continue;}
      comps.A++;stats.hitsPend++;
      // esperado A
      if(process.env.DBGT===T&&H===1){const nb=[...new Set([T,...Bm.walk(T),...Bm.walk(T).flatMap(x=>Bm.walk(x))])];console.log('DBGSTATE T',T,'def',Mo.D.map(u=>u.id+':'+u.faction+':'+u.steps+':'+u.back).join(' '),'markers',JSON.stringify(g3.beach.markers.filter(x=>x.status==='map')));for(const h of nb)console.log(' ',h,'dist',Bm.dist(T,h),'zoc',Mo.zoc.has(h),'units',(Bm.at.get(h)||[]).map(u=>u.faction+':'+u.steps).join(','),'country',Bm.country(h),'legal1',NF.map(u=>[...Mo.ends(u,1)].join('/')),'legal2',NF.map(u=>[...Mo.ends(u,2)].join('/')));}
      const cap=Math.ceil(H/2);
      let av1=false;if(NF.length)av1=NF.some(u=>Mo.legal(u,1).length||Mo.legal(u,2).length);
      const availX=x=>NF.some(u=>Mo.legal(u,x).length||Mo.legal(u,x+1).length);
      let rm=cap;while(rm>1&&NF.length&&!availX(rm))rm--;
      if(FU.length&&rm>H-fortSteps)rm=Math.max(0,H-fortSteps);
      const canR=(NF.length>0&&av1&&(!FU.length||H-1>=fortSteps));
      if(process.env.DBGT&&process.env.DBGT===T&&+process.env.DBGH===H){console.log('DBG',T,H,'eng',P.retreatMax,'mine rm',rm,'cap',cap,'NF',NF.map(u=>u.id+':'+u.hex+':'+u.faction),[3,4,5].map(x=>NF.map(u=>[...Mo.ends(u,x)].join('/'))));}
      if(P.fortSteps!==fortSteps)diffs.push({k,T,H,kind:'A-fortSteps',eng:P.fortSteps,mine:fortSteps});
      if(!!P.canRetreat!==canR)diffs.push({k,T,H,kind:'A-canRetreat',eng:!!P.canRetreat,mine:canR,fort:FU.length});
      if(canR&&P.retreatMax!==rm)diffs.push({k,T,H,kind:'A-retreatMax',eng:P.retreatMax,mine:rm,fort:FU.length});
      if(FU.length)stats.fort++;if(us.length===2)stats.two++;
      if(!canR||!P.canRetreat)continue;
      // B: para cada r 1..retreatMax (el del motor, ya comparado)
      for(let r=1;r<=Math.min(P.retreatMax,4);r++){
        if(r>=3)stats.r3++;if(r>=4)stats.r4++;
        // pérdidas: primero fortaleza(s) completas, después el resto sin eliminar no-fortalezas si es posible
        const need=Math.min(H-r,P.options.reduce((a,o)=>a+g3.units[o.id].steps+(o.canFlip?1:0),0));
        const losses=[];const st={};const fl={};for(const o of P.options){st[o.id]=g3.units[o.id].steps;fl[o.id]=!!o.canFlip;}
        for(const o of P.options)if(o.fortress)while(st[o.id]>0&&losses.length<need){losses.push({id:o.id,kind:'step'});st[o.id]--;}
        // el primer impacto debe ser fortaleza si la hay (ya cumplido). Resto: flips y pasos sin eliminar
        for(const o of P.options)if(!o.fortress&&fl[o.id]&&losses.length<need){losses.push({id:o.id,kind:'flip'});fl[o.id]=false;}
        for(const o of P.options)if(!o.fortress)while(st[o.id]>1&&losses.length<need){losses.push({id:o.id,kind:'step'});st[o.id]--;}
        for(const o of P.options)if(!o.fortress)while(st[o.id]>0&&losses.length<need){losses.push({id:o.id,kind:'step'});st[o.id]--;}
        const surv=NF.filter(u=>st[u.id]>0);
        if(!surv.length)continue;
        const g4=DF.CL.deserialize(DF.CL.serialize(g3));const m4=syncBeach(DF,g4);g4.pending=JSON.parse(JSON.stringify(P));
        let res2;try{res2=DF.AT.decideHits(g4,m4,{losses,retreatHexes:r});}catch(e){diffs.push({k,T,H,r,kind:'exc-B',msg:e.message});continue;}
        const Q=res2&&res2.pending;if(!Q||Q.type!=='retreat'){diffs.push({k,T,H,r,kind:'B-sin-retirada',res:JSON.stringify(res2).slice(0,140)});continue;}
        comps.B++;stats.retPend++;
        // esperado B: sobre el estado tras pérdidas (unidades con pasos>0); recomputar el modelo en g4
        const Bm4=build(g4,m4);const Mo4=model(g4,Bm4,defIds.filter(i=>g4.units[i].hex),r);
        const S4=Mo4.D.filter(u=>!isFort(u));
        const opts={};let anyExt=false;for(const u of S4){const o=Mo4.opt(u,r);opts[u.id]=o.w;if(o.ext)anyExt=true;}
        // grupo
        let groupStuck=false;
        const feasible=(optsMap)=>{const us2=S4;const rec=(i,asg)=>{if(i===us2.length){const by={};for(const [id,h] of Object.entries(asg))(by[h]=by[h]||[]).push(id);return Object.entries(by).every(([h,ids])=>Mo4.stackOK(ids,h));}
            for(const h of optsMap[us2[i].id]){asg[us2[i].id]=h;if(rec(i+1,asg))return true;}delete asg[us2[i].id];return false;};return rec(0,{});};
        if(S4.length>1&&S4.every(u=>opts[u.id].length)&&!feasible(opts)){
          for(const u of S4){const b=Mo4.legal(u,r+1);opts[u.id]=[...new Set([...opts[u.id],...b])];}
          if(!feasible(opts))groupStuck=true;anyExt=true;
        }
        const stuck=S4.filter(u=>!opts[u.id].length).map(u=>u.id);
        if(anyExt)stats.ext++;if(stuck.length)stats.stuck++;if(groupStuck)stats.groupStuck++;
        for(const u of S4){const got=new Set((Q.options[u.id]||[]).map(String)),w=new Set(opts[u.id]);
          for(const h of got)if(!w.has(h))diffs.push({k,T,H,r,u:u.id,kind:'B-eng-only',h,fac:u.faction,two:S4.length,fort:FU.length});
          for(const h of w)if(!got.has(h))diffs.push({k,T,H,r,u:u.id,kind:'B-mine-only',h,fac:u.faction,two:S4.length,fort:FU.length});}
        if(!!Q.groupStuck!==groupStuck)diffs.push({k,T,H,r,kind:'B-groupStuck',eng:!!Q.groupStuck,mine:groupStuck});
        if(JSON.stringify([...(Q.stuck||[])].sort())!==JSON.stringify([...stuck].sort()))diffs.push({k,T,H,r,kind:'B-stuck',eng:Q.stuck,mine:stuck});
        withRet++;
        // C: ejecutar una asignación factible (la primera hallada) y comprobar posiciones/eliminaciones
        if(!groupStuck&&!stuck.length&&S4.length){
          let asg=null;const us2=S4;const rec=(i,a)=>{if(i===us2.length){const by={};for(const [id,h] of Object.entries(a))(by[h]=by[h]||[]).push(id);if(Object.entries(by).every(([h,ids])=>Mo4.stackOK(ids,h))){asg={...a};return true;}return false;}
            const o=opts[us2[i].id].slice();if(rng()<0.5)o.reverse();for(const h of o){a[us2[i].id]=h;if(rec(i+1,a))return true;}delete a[us2[i].id];return false;};rec(0,{});
          if(asg){const g5=DF.CL.deserialize(DF.CL.serialize(g4));const m5=syncBeach(DF,g5);g5.pending=JSON.parse(JSON.stringify(Q));g5.perf={F:F2,mp:0,movable:new Set(),usedUnits:new Set(),attackedHexes:new Set(),free:{done:0},p2p:0,naval:false};
            let r5;try{r5=DF.AT.decideRetreat(g5,m5,{moves:asg});}catch(e){diffs.push({k,T,H,r,kind:'exc-C',msg:e.message,asg:JSON.stringify(asg)});continue;}
            comps.C++;
            for(const [id,h] of Object.entries(asg))if(g5.units[id].hex!==h)diffs.push({k,T,H,r,kind:'C-pos',u:id,exp:h,eng:g5.units[id].hex});
            // fortalezas eliminadas, no-fortaleza no movidas por error
            for(const u of FU)if(!g5.units[u.id].removed&&g5.units[u.id].steps>0&&g5.units[u.id].hex!==T)diffs.push({k,T,H,r,kind:'C-fort-movida',u:u.id});
          }
        }
      }
    }
  }
}
}
run();
console.log('RETREAT65 comps',JSON.stringify(comps),'stats',JSON.stringify(stats),'DIFFS',diffs.length);const by={};for(const d of diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(JSON.stringify(by));console.log(diffs.slice(0,10).map(d=>JSON.stringify(d)).join('\n'));
