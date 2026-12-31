// audit64 — fronteras nacionales A.4 (movimiento): pares de hexes adyacentes de distinto país; ocupantes del país destino: vacío, propio (comb./partisano), Eje, otra ideología no-Eje (comb. / sólo partisano) y mezclas.
// Esperado: modelo propio mov64 (A.4: «Eje cruza todo; SOV/Oeste cruzan a país con unidad amiga (incl. partisano), con Eje o vacío; no a país sólo con la otra ideología salvo que sean sólo partisanos»).
const {loadDF,mkrng}=require('./lib');const F=require('../audit63/forced');const MOV=require('./mov64');const {syncBeach}=require('../audit63/supcmp');
const DF=loadDF();const rng=mkrng(64999);const g0=DF.createGame('Campaign',1);const m0=DF.En.getMap(g0);const H=m0.hexes;
const ids=Object.keys(H).filter(k=>H[k].kind==='land'&&k!=='1234');
const pairs=[];for(const a of ids){for(const b of m0.walk(a)){if(a<b&&H[a].country!==H[b].country&&H[a].country&&H[b].country&&!(m0.side(a,b)||{}).beach&&!/Egypt|Libya/.test(H[b].country+H[a].country))pairs.push([a,b]);}}
const NP=+process.argv[2]||60;const sample=[];for(let i=0;i<NP;i++)sample.push(pairs[Math.floor(rng()*pairs.length)]);
const configs=['vacio','propio','propioPart','eje','otro','otroPart','otro+propioPart','otro+eje','otroPart+propio'];
let comps=0,diffs=[];
for(const [a,b0] of sample)for(const mover of ['SOV','WEST'])for(const cfg of configs){
  for(const [A,B] of [[a,b0],[b0,a]]){
    const other=mover==='SOV'?'WEST':'SOV';const C=H[B].country;
    const g=DF.createGame('Campaign',2);F.clearBoard(DF,g);const hexesC=ids.filter(h=>H[h].country===C&&h!==B&&h!==A&&!m0.walk(B).includes(h)&&!m0.walk(A).includes(h));
    const X=hexesC.length?hexesC[Math.floor(rng()*hexesC.length)]:null;if(!X)continue;
    const place=(fac,part)=>{if(part){const p=Object.values(g.partisans).find(q=>q.faction===fac&&!q.hex);if(!p)return false;p.hex=X;p.box=null;return true;}
      try{F.place(DF,g,X,{faction:fac,nation:null,type:null,steps:1});return true;}catch(e){return false;}};
    let ok=true;
    if(cfg==='propio')ok=place(mover,false);else if(cfg==='propioPart')ok=place(mover,true);else if(cfg==='eje')ok=place('OKH',false);else if(cfg==='otro')ok=place(other,false);
    else if(cfg==='otroPart')ok=place(other,true);else if(cfg==='otro+propioPart')ok=place(other,false)&&place(mover,true);else if(cfg==='otro+eje')ok=place(other,false)&&place('OKW',false);else if(cfg==='otroPart+propio')ok=place(other,true)&&place(mover,false);
    if(!ok)continue;
    let u;try{u=F.place(DF,g,A,{faction:mover,nation:null,type:null,steps:1});}catch(e){continue;}F.finish(g);const m=syncBeach(DF,g);const M=MOV.build(DF,g);
    g.perf={F:mover,mp:6,movable:new Set([u.id]),p2p:0,naval:false};
    const eng=DF.PM.reach(g,m,[u.id],6);const mo=M.reach(mover,A,6,g.weather);comps++;
    for(const h of eng.keys())if(!mo.has(h))diffs.push({A,B,mover,cfg,kind:'eng-only',h});for(const h of mo.keys())if(!eng.has(h))diffs.push({A,B,mover,cfg,kind:'mine-only',h});
  }}
console.log('BORDER64 comps',comps,'fallos',diffs.length);console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));
