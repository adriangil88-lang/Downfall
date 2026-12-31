// audit63 — M39: un no occidental que gana en 1234 NO puede avanzar a 1234 (rb B). Forzado con dados.
const {loadDF}=require('./lib');const {runGame}=require('./h61');const {makePlayer}=require('./players61');const DF=loadDF();const {En,CL}=DF;
const pre=[];
const PF='/home/claude/work/audit63/out/pre63.json';if(require('fs').existsSync(PF))pre.push(...JSON.parse(require('fs').readFileSync(PF)).slice(0,60));else{runGame(DF,{scenario:'Campaign',seed:18101,mode:'normal',maxSteps:2600,twin:false,monitors:[{before(g,a){if(a.t==='decide'&&a.d&&a.d.primary&&a.d.target&&pre.length<60)pre.push({ser:CL.serialize(g),a:JSON.parse(JSON.stringify(a))});}}]});}
var emptied=0;let tried=0,adv=0,advAx=0,westAdv=0,errs=[];
for(const sn of pre){for(const fac of ['axis']){
  const g=CL.deserialize(sn.ser);const d=JSON.parse(JSON.stringify(sn.a.d));const pu=g.units[d.primary];
  const isAx=pu.faction==='OKH'||pu.faction==='OKW';if((fac==='axis')!==isAx)continue;
  const tgtUnits=Object.values(g.units).filter(u=>u.hex===d.target&&!u.removed);
  // quitar partisanos del objetivo y mover aire; poner atacante adyacente
  for(const p of Object.values(g.partisans))if(p.hex===d.target)p.hex=null;
  for(const k of (d.flankers||[]))g.units[k].hex=null;d.flankers=[];
  pu.hex=pu.faction==='SOV'?'1133':'1233';d.target='1234';
  g.cityControl['1234']='WEST';
  g.rng.d6=()=>6;
  // defensores: unidades occidentales (ficticias) en 1234
  const W=Object.values(g.units).filter(u=>u.faction==='WEST'&&!u.removed&&u.hex!==null&&u.hex!==undefined&&!u.box||false);
  const pool=Object.values(g.units).filter(u=>u.faction==='WEST'&&!u.removed&&u.hex);
  if(!pool.length){continue;}
  for(const u of tgtUnits)u.hex=null;
  const str=u=>{const d=DF.geo.unitDefs[u.gpid];return (u.back?d.strengthBack:d.strengthFront)||d.strength||0;};
  pool.sort((x,y)=>str(x)-str(y));const wu=pool[0];wu.hex='1234';
  const ax=Object.values(g.units).filter(u=>(u.faction==='OKH'||u.faction==='OKW')&&u.hex&&!u.removed&&u.faction===pu.faction).sort((x,y)=>str(y)-str(x));
  wu.steps=1;ax.sort((x,y)=>y.steps-x.steps);if(ax.length>=3){for(const u of ax.slice(0,3)){u.hex='1233';u.steps=DF.geo.unitDefs[u.gpid].maxSteps;}d.primary=ax[0].id;d.flankers=[ax[1].id,ax[2].id];}
  const players={};for(const f of ['SOV','WEST','OKH','OKW'])players[f]=makePlayer(DF,{seed:7+f.charCodeAt(0),mode:'normal'});
  let a={t:'decide',d};let seen=null;tried++;
  for(let k=0;k<40;k++){g.notices=[];try{En.step(g,a);}catch(e){errs.push(fac+':'+k+':'+e.message.slice(0,60));break;}
    const p=g.pending;if(!p)break;
    if(process.env.DBG)console.log(k,p.type,JSON.stringify(p).slice(0,200));
    if(p.type==='advance'){seen=p;break;}
    if(p.type==='retreat'&&process.env.DBG)console.log('retreat');
    let ch;try{ch=players[p.faction].choose(g);}catch(e){errs.push('choose:'+e.message.slice(0,50));break;}a=ch.a;}
  if(!Object.values(g.units).some(u=>u.hex==='1234'&&!u.removed))emptied=(typeof emptied==='undefined'?0:emptied)+1;
  if(seen){adv++;if(seen.options.some(o=>g.units[o.id].faction===pu.faction&&(pu.faction==='OKH'||pu.faction==='OKW'||pu.faction==='SOV')))advAx++;}
}}
console.log('vaciado',emptied,'intentos',tried,'con avance',adv,'avance ofrece a no occidental',advAx,'errs',[...new Set(errs)].slice(0,3).join(';'));
console.log('fallos '+advAx);
