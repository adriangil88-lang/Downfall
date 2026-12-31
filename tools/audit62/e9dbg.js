// E9 Supply forzado: instantánea cuando E9 es el evento pendiente; se aleatoriza el marcador Isolated (0/1/3) de cada unidad y se deja resolver con jugadores de ofertas.
const {loadDF,mkrng}=require('./lib');const {runGame}=require('./h61');const {makePlayer}=require('./players61');const {make}=require('./mon62');const {build}=require('./geom');
const DF=loadDF();const G=build(DF);const {En,CL}=DF;const rng=mkrng(+process.argv[2]||62444);
const snaps=[];
for(const [sc,seed] of [['Campaign',17031],['Husky',17032],['Overlord',17033],['Campaign',17034]]){
  runGame(DF,{scenario:sc,seed,mode:'normal',twin:false,maxSteps:2500,monitors:[{before:(g,a)=>{if(g.phase==='events'&&g.events.pending==='E9'&&!snaps.some(s=>s.k===sc+seed))snaps.push({k:sc+seed,ser:CL.serialize(g)});}}]});}
const out={runs:0,viol:{},counts:{},ex:[]};
for(let i=0;i<+process.argv[3]||i<120;i++){
  const sn=rng.pick(snaps);const g=CL.deserialize(sn.ser);const mon=make(DF,{G});let PRE=null;
  for(const u of Object.values(g.units))if(u.hex){const r=rng();u.iso=r<0.4?0:r<0.7?1:3;}
  PRE=CL.serialize(g);const pl={};for(const f of ['SOV','WEST','OKH','OKW'])pl[f]=makePlayer(DF,{seed:rng.int(1e9),mode:'normal'});
  let k=0;const e9seen=()=>mon.counts['E9']>0;
  while(k++<80&&!g.over){
    const f=(g.pending&&g.pending.faction&&pl[g.pending.faction])?g.pending.faction:(g.active||'SOV');
    if(!g.pending)for(const x in pl)pl[x].resetMenus();
    let ch;try{ch=pl[f].choose(g);}catch(e){break;}
    mon.before(g,ch.a);g.notices=[];try{En.step(g,ch.a);}catch(e){out.viol.REJECT=(out.viol.REJECT||0)+1;break;}
    mon.after(g,ch.a,g.notices,{steps:k});
    if(mon.viol.length&&!global.shown){global.shown=1;require('fs').writeFileSync('out/e9/e9_fail_pre.json',PRE);const v=mon.viol[0];const u=Object.values(g.units).find(x=>x.name==='OKH 9');console.log('VIOL',v.msg,JSON.stringify(u),'phase',g.phase,'cur',g.events.current,'pend',JSON.stringify(g.pending).slice(0,200));console.log(JSON.stringify(g.log.slice(-6)).slice(0,1500));console.log(JSON.stringify(sn.k));}
    if(g.events.current!=='E9'&&k>3&&e9seen())break;
  }
  out.runs++;for(const c in mon.counts)out.counts[c]=(out.counts[c]||0)+mon.counts[c];
  for(const c in mon.vc||{}){out.viol[c]=(out.viol[c]||0)+mon.vc[c];if(out.ex.length<6)out.ex.push(mon.viol.find(v=>v.id===c).msg);}
}
console.log(JSON.stringify({snaps:snaps.length,...out}));
