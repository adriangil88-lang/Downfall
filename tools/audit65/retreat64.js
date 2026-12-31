// audit64 — retirada de UN defensor 1-2 hexes (rb 8 Step 6: «cada hex del camino a un hex más lejos del hex atacado, cumple las restricciones de ZOC (2.1.6: no cruzar espina en EZOC ni entrar en hex EZOC),
// y acaba dentro del apilamiento; +1 hex si todos los caminos acaban violando el apilamiento»), A.4 (fronteras limitan la retirada), playa sólo Occidente, hex con unidad de otra ideología prohibido.
// Estados aleatorios de cmp_reach; la decisión se fuerza con AT.decideHits({losses:[],retreatHexes:r}). Esperado: modelo propio (mov64) + distancia geométrica por píxeles.
const {loadDF,mkrng}=require('./lib');const MOV=require('./mov64');const {randomState}=require('./cmp_reach');const {syncBeach}=require('../audit63/supcmp');
const DF=loadDF();const NS=+process.argv[2]||40,S0=+process.argv[3]||64700;const IDEO=MOV.IDEO,hostile=MOV.hostile;
let comps=0,diffs=[],withOpts=0;
function geomDist(H){const ids=Object.keys(H);const nb=new Map();for(const a of ids){const l=[];for(const b of ids){if(a===b)continue;const d=Math.hypot(H[a].x-H[b].x,H[a].y-H[b].y);if(d>100&&d<175)l.push(b);}nb.set(a,l);}
  const cache=new Map();return (a,b)=>{let D=cache.get(a);if(!D){D=new Map([[a,0]]);let fr=[a];for(let d=1;d<=4;d++){const nx=[];for(const h of fr)for(const n of nb.get(h))if(!D.has(n)){D.set(n,d);nx.push(n);}fr=nx;}cache.set(a,D);}return D.has(b)?D.get(b):99;};}
for(let k=0;k<NS;k++){
  const {g,rng}=randomState(DF,S0+k);const m=syncBeach(DF,g);const gd=geomDist(m.hexes);
  const units=Object.values(g.units).filter(u=>u.hex&&!u.removed);
  for(const u of units.slice(0,12)){
    const T=u.hex;if(String(T)==='1234')continue;
    for(const r of [1,2]){
      const M=MOV.build(DF,g);const s=IDEO(u.faction);const owners=M.zocOwners(s);const ZH=M.inZocHexes(s);
      // esperado
      const ends=(rr)=>{const out=new Set();const rec=(h,c)=>{if(c===rr){out.add(h);return;}for(const n of M.adj(h)){if(gd(T,n)!==gd(T,h)+1)continue;
          const occ=M.at.get(n)||[];if(occ.some(x=>IDEO(x.faction)!==s))continue;
          if(M.spineZoc(h,n,s,owners))continue;if(s!=='WEST'&&M.side(h,n).beach)continue;if(!M.borderOk(u.faction,h,n))continue;
          if(ZH.has(n))continue; if(n===M.ME&&s!=='WEST')continue;
          rec(n,c+1);}};rec(T,0);return out;};
      const stk=h=>M.stackOk([u.id],h,u.faction);
      let want=[...ends(r)].filter(stk);let ext=false;if(!want.length&&ends(r).size===0){want=[];}else if(!want.length){want=[...ends(r+1)].filter(stk);ext=true;}
      if(!want.length&&ends(r).size>0)want=[...ends(r+1)].filter(stk);
      // motor: estado forzado
      const g2=DF.CL.deserialize(DF.CL.serialize(g));const m2=syncBeach(DF,g2);
      const uu=g2.units[u.id];const F2=['SOV','WEST','OKH','OKW'].find(f=>hostile(IDEO(f),s)&&f)||'SOV';
      g2.perf=g2.perf||{};g2.combat={target:T,defIds:[u.id],retreat:null,stackedPartisans:[],defPartisans:[],decider:u.faction,F:F2,primary:u.id,flankers:[],ranged:[]};
      g2.pending={type:'hits',side:'def',hits:r,options:[{id:u.id,canFlip:false}],canRetreat:true,retreatMax:2,partisans:[],fortSteps:0,faction:u.faction};
      let res;try{res=DF.AT.decideHits(g2,m2,{losses:[],retreatHexes:r});}catch(e){diffs.push({k,u:u.id,r,kind:'exc',msg:e.message});continue;}
      const pend=res&&res.pending;if(!pend||pend.type!=='retreat'){diffs.push({k,u:u.id,r,kind:'sin-retirada',res:JSON.stringify(res).slice(0,100)});continue;}
      const got=new Set((pend.options[u.id]||[]).map(String));comps++;if(got.size)withOpts++;
      const w=new Set(want.map(String));
      for(const h of got)if(!w.has(h))diffs.push({k,u:u.id,r,T,kind:'eng-only',h,fac:u.faction});for(const h of w)if(!got.has(h))diffs.push({k,u:u.id,r,T,kind:'mine-only',h,fac:u.faction});
    }}
}
console.log('RETREAT64 comps',comps,'conOpciones',withOpts,'DIFFS',diffs.length);const by={};for(const d of diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(JSON.stringify(by));console.log(diffs.slice(0,8).map(d=>JSON.stringify(d)).join('\n'));
