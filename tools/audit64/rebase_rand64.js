// audit64 — rebase aéreo (rb 2.3.2) en estados aleatorios: un aéreo solo en ZOC enemiga debe reubicarse en «el hex o área terrestre más cercano apto para colocación» (empate: elige su dueño; sin ninguno: se retira).
// Esperado propio: distancia geométrica por píxeles (hex) y 1+distancia a las playas UK / a 1233|1133 (áreas UK y Oriente Medio, sólo Occidente; rb 2.3.1); elegibles = AIRPLACEMENT del motor (caja negra) con comprobación de condiciones
// necesarias por separado (ciudad/puerto/raíl, sin otro aéreo, sin ZOC enemiga salvo unidad de combate amiga).
const {loadDF,mkrng}=require('./lib');const MOV=require('./mov64');const {randomState}=require('./cmp_reach');const {syncBeach}=require('../audit63/supcmp');
const DF=loadDF();{const g0=DF.createGame('Campaign',1);try{const la=DF.En.legalActions(g0);DF.En.step(g0,la[0]);}catch(e){}if(!DF.__ctx.__REB)console.log('REB no cargado');}const NS=+process.argv[2]||60,S0=+process.argv[3]||64800;const IDEO=MOV.IDEO;
const UKB=['3309','3310','3311','3312','3413','3514'],MEB=['1233','1133'];
let comps=0,diffs=[],stat={pend:0,removed:0,areas:0,tie:0};
function geom(H){const ids=Object.keys(H);const nb=new Map();for(const a of ids){const l=[];for(const b of ids){if(a===b)continue;const d=Math.hypot(H[a].x-H[b].x,H[a].y-H[b].y);if(d>100&&d<175)l.push(b);}nb.set(a,l);}
  const cache=new Map();return (a,b)=>{let D=cache.get(a);if(!D){D=new Map([[a,0]]);let fr=[a];for(let d=1;d<=60;d++){const nx=[];for(const h of fr)for(const n of nb.get(h))if(!D.has(n)){D.set(n,d);nx.push(n);}fr=nx;if(!nx.length)break;}cache.set(a,D);}return D.has(b)?D.get(b):999;};}
for(let k=0;k<NS;k++){
  const {g,rng,near,land}=randomState(DF,S0+k);const m=syncBeach(DF,g);const gd=geom(m.hexes);
  const Fa=rng.pick(['SOV','WEST','OKH','OKW']);const s=IDEO(Fa);
  for(const a of Object.values(g.air)){a.hex=null;a.box=['SOV','OKW'].includes(a.faction)?'Soviet & OKW Force Pool':'Western & OKH Force Pool';a.land=null;}
  const M=MOV.build(DF,g);const ZH=M.inZocHexes(s);
  const cands=near.filter(h=>ZH.has(h)&&M.isLand(h)&&!M.isBeach(h)&&!(M.at.get(h)||[]).some(u=>IDEO(u.faction)===s)&&h!=='1234');if(!cands.length)continue;
  const h0=rng.pick(cands);const air=Object.values(g.air).find(a=>a.faction===Fa);if(!air)continue;air.hex=h0;air.box=null;
  // otros aéreos: sólo en hex seguros (con unidad amiga o fuera de ZOC)
  for(const o of Object.values(g.air)){if(o===air||rng()<0.5)continue;const sO=IDEO(o.faction);const ZO=M.inZocHexes(sO);const ok=near.filter(h=>M.isLand(h)&&!M.isBeach(h)&&h!==h0&&h!=='1234'&&(!ZO.has(h)||(M.at.get(h)||[]).some(u=>IDEO(u.faction)===sO))&&!Object.values(g.air).some(x=>x.hex===h));if(ok.length){o.hex=rng.pick(ok);o.box=null;}}
  g.pending=null;g.over=false;
  let eligible;try{eligible=DF.__APH(g,m,Fa);}catch(e){diffs.push({k,kind:'exc-aph',msg:e.message});continue;}
  const ZE=M.inZocHexes(s);const rails=new Set();for(const sd of m.sides.values())if(sd.rail){rails.add(String(sd.a));rails.add(String(sd.b));}
  for(const h of eligible){const H=m.hexes[h];const ac=(H.city||H.port||rails.has(h));const friendly=(M.at.get(h)||[]).some(u=>IDEO(u.faction)===s);
    if(!ac)diffs.push({k,kind:'elegible-sin-ciudad/raíl',h});if(Object.values(g.air).some(x=>x.hex===h))diffs.push({k,kind:'elegible-con-aéreo',h});if(ZE.has(h)&&!friendly)diffs.push({k,kind:'elegible-en-EZOC',h});}
  const cost=new Map();for(const h of eligible)if(h!==h0)cost.set('hex:'+h,gd(h0,h));
  const areas=[];if(Fa==='WEST'){cost.set('area:United Kingdom',1+Math.min(...UKB.map(b=>gd(h0,b))));cost.set('area:Middle East',1+Math.min(...MEB.map(b=>gd(h0,b))));}
  let want=[],wantAreas=[];if(cost.size){const mn=Math.min(...cost.values());for(const [kk,v] of cost)if(v===mn){kk.startsWith('hex:')?want.push(kk.slice(4)):wantAreas.push(kk.slice(5));}}
  // motor
  try{DF.__ctx.__REB.interrupt(g,m);}catch(e){diffs.push({k,kind:'exc-interrupt',msg:e.message});continue;}
  comps++;
  const p=g.pending&&g.pending.type==='air_rebase'?g.pending:(g.suspended&&g.suspended.type==='air_rebase'?g.suspended:null);
  const removed=air.hex===null&&!air.box?false:(air.hex===null&&String(air.box).includes('Force Pool'));
  if(!want.length&&!wantAreas.length){stat.removed++;if(p||air.hex!==null)diffs.push({k,kind:'debía-retirarse',Fa,h0,pend:p&&p.options});continue;}
  if(!p){diffs.push({k,kind:'sin-pendiente',Fa,h0,want,wantAreas,air:air.hex||air.box});continue;}
  stat.pend++;if(wantAreas.length)stat.areas++;if(want.length+wantAreas.length>1)stat.tie++;
  const go=new Set((p.options||[]).map(String)),ga=new Set((p.areas||[]).map(String));
  for(const h of go)if(!want.includes(h))diffs.push({k,kind:'eng-hex',Fa,h0,h,want});for(const h of want)if(!go.has(h))diffs.push({k,kind:'mine-hex',Fa,h0,h,got:[...go]});
  for(const a of ga)if(!wantAreas.includes(a))diffs.push({k,kind:'eng-area',Fa,h0,a});for(const a of wantAreas)if(!ga.has(a))diffs.push({k,kind:'mine-area',Fa,h0,a,got:[...ga]});
}
console.log('REBASERAND64 comps',comps,JSON.stringify(stat),'DIFFS',diffs.length);const by={};for(const d of diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(JSON.stringify(by));console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));
