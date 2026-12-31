// audit65 — sonda de PV/objetivos/fin (13.1, 1.A.2, 2.3.6): estados aleatorios forzados; «esperado» propio (m65.vpDelta + reglas del libro)
const {loadDF,mkrng}=require('./lib');const DF=loadDF();const M65=require('./m65');
const OBJ=DF.__VP.OBJ;const H=Object.keys(OBJ);const BER=H.find(h=>OBJ[h]==='Berlin'),OSLO=H.find(h=>OBJ[h]==='Oslo');
const NONSW=H.filter(h=>h!==OSLO);
const IDE=f=>f==='SOV'?'SOV':f==='WEST'?'WEST':'AXIS';
const rng=mkrng(65001);const N=+process.argv[2]||3000;
let fails=0,cases=0,ends={};const fl=[];
const bad=(m,c)=>{fails++;if(fl.length<15)fl.push(m+' '+JSON.stringify(c));};
for(let k=0;k<N;k++){
  const sc=['Campaign','Husky','Overlord'][k%3];const g=DF.createGame(sc,1000+k);
  for(const u of Object.values(g.units)){if(u.hex){u.hex=null;u.box='Western & OKH Force Pool';}}
  for(const p of Object.values(g.partisans)){if(p.hex){p.hex=null;p.box='Western & OKH Force Pool';}}
  const mode=rng.int(6); // distribución de control
  const pA=[0.8,0.5,0.2,0.05,0.5,0.0][mode];
  const prevObj={};const cc0={};
  for(const h of H){const r=rng();const own=r<pA?'AXIS':(rng()<0.5?'SOV':'WEST');cc0[h]=own;}
  if(mode===5){ // casi todos no-Axis, 0-2 en manos del Eje (o ninguno => rendición)
    const nax=rng.int(3);const idx=NONSW.slice().sort(()=>rng()-.5).slice(0,nax);for(const h of H)cc0[h]=rng()<.5?'SOV':'WEST';for(const h of idx)cc0[h]='AXIS';if(rng()<.5)cc0[OSLO]='AXIS';}
  const same=rng()<.5;const wasObj={};for(const h of H){wasObj[h]=same?(cc0[h]==='AXIS'?undefined:cc0[h]):(rng()<.4?(rng()<.5?'SOV':'WEST'):undefined);}
  // estado previo coherente: objetivos antes de sync
  g.objectives={};for(const h of H)if(wasObj[h])g.objectives[h]=wasObj[h];
  for(const k2 of Object.keys(g.objectives||{}))if(k2.startsWith('SW_'))delete g.objectives[k2];
  const sw={};for(const k2 of ['SW_malta','SW_atlantic','SW_bombing'])if(rng()<.5){g.objectives[k2]='WEST';}
  for(const h of H)g.cityControl[h]=cc0[h];
  g.vp=same?rng.int(7)-3:rng.int(15)-7;if(same&&rng()<.3)g.vp=0;
  // partisanos y unidades de combate en objetivos
  const pool=Object.values(g.partisans);let pi=0;
  const placed={};const cu={};
  for(const h of H){if(rng()<.15){const p=pool.find(p=>!p.hex&&!p.__u);if(p){p.hex=h;p.box=null;p.__u=1;placed[h]=p.faction;}}}
  const units=Object.values(g.units).filter(u=>!u.hex&&u.box&&!/Eliminated/.test(u.box));
  for(const h of H){if(rng()<.25){const u=units.find(u=>!u.__u&&(mode!==5||IDE(u.faction)!=='AXIS'||rng()<.1));if(u){u.hex=h;u.box=null;u.__u=1;(cu[h]=cu[h]||new Set()).add(IDE(u.faction));}}}
  // eliminar flags auxiliares tras clonar
  const pre={vp:g.vp,obj:{...g.objectives},cc:{...g.cityControl}};
  // modelo propio
  const cc={...pre.cc};for(const h in cu)if(cu[h].size===1){const i=[...cu[h]][0];if(cc[h]!==i)cc[h]=i;}
  const exp={};for(const h of H){let e;if(!cu[h]&&placed[h])e=IDE(placed[h]);else e=cc[h];if(e==='AXIS')e=undefined;exp[h]=e;}
  let vp=pre.vp;const keys=new Set([...Object.keys(pre.obj),...H]);
  // aplicar transiciones objetivo a objetivo, con recorte a ±10 tras cada una (orden del libro: una a una)
  let order=[...H];
  for(const h of order){vp=Math.max(-10,Math.min(10,vp+M65.vpDelta(pre.obj[h],exp[h])));}
  // SW: sin cambio (no cambian aquí)
  for(const k2 of ['SW_malta','SW_atlantic','SW_bombing']){}
  try{DF.En.step(g,DF.En.legalActions(g)[0]);}catch(e){bad('EXC',e.message);continue;}
  cases++;
  // objetivos
  for(const h of H)if(g.objectives[h]!==exp[h])bad('OBJ',{sc,h,got:g.objectives[h],exp:exp[h]});
  // PV: sólo comparable si el orden de recorte no importa (|vp| no llega a 10 en el camino) -> comparar tal cual y registrar
  const finalVp=g.vp;
  // fin
  let want=null;
  const vpRaw=pre.vp;
  if(finalVp>=10)want='SOV';else if(finalVp<=-10)want='WEST';
  else if(NONSW.every(h=>exp[h])){want=finalVp>0?'SOV':finalVp<0?'WEST':(exp[BER]||null);} // el motor no cuenta SW en la rendición
  const got=g.over&&g.over.winner;
  if(want&&!g.over)bad('END-MISSING',{sc,vp:finalVp,want});
  else if(!want&&g.over)bad('END-SPURIOUS',{sc,over:g.over,vp:finalVp});
  else if(want&&got!==want)bad('END-WINNER',{sc,over:g.over,want,vp:finalVp});
  if(g.over)ends[g.over.reason]=(ends[g.over.reason]||0)+1;
  // vp esperado (sin recorte intermedio problemático): si no hay fin y |vp|<10, debe coincidir
  if(!g.over&&finalVp!==vp)bad('VP',{sc,got:finalVp,exp:vp,pre:pre.vp});
}
console.log('casos',cases,'fallos',fails,JSON.stringify(ends));fl.forEach(x=>console.log(x));
