// audit64 — núcleo del oráculo de avance: dado un estado g con la declaración 'a' lista para ejecutar, fuerza dados, resuelve y compara.
const MOV=require('./mov64');const {syncBeach}=require('../audit63/supcmp');
function runCase(DF,g,a,vr,PL,diffs,stat){
  const {En,CL}=DF;const q=[];for(let i=0;i<60;i++)q.push(i%2?vr[1]:vr[0]);let qi=0;g.rng.d6=()=>q[(qi++)%q.length];
  let err=null,adv=null,saw=false,tgt=null,atkIds=null,F0=null;
  for(let k=0;k<40;k++){
    g.notices=[];try{En.step(g,a);}catch(e){err=e.message;break;}
    if(g.combat&&!saw){saw=true;tgt=String(g.combat.target);atkIds=[g.combat.primary,...(g.combat.flankers||[])];F0=g.combat.F;}
    if(saw&&!g.combat)break;
    const p=g.pending;if(!p)break;
    if(p.type==='advance'){adv=p;break;}
    try{a=PL.choose(g).a;}catch(e){err='choose '+e.message;break;}
  }
  stat.cases++;if(!saw){stat.noCombat=(stat.noCombat||0)+1;return;}
  const target=tgt;syncBeach(DF,g);const M=MOV.build(DF,g);const F=F0;
  const atk=atkIds.map(i=>g.units[i]).filter(Boolean);
  const empty=!(M.at.get(target)||[]).length&&!((M.partAt.get(target)||[]).length);
  const elig=u=>!u.removed&&u.hex&&M.adj(target).includes(u.hex)&&!(MOV.IDEO(u.faction)==='AXIS'&&M.side(u.hex,target).beach)&&M.stackOk([u.id],target,F)&&!(target===M.ME&&MOV.IDEO(u.faction)!=='WEST');
  const el=new Set(atk.filter(elig).map(u=>u.id));
  if(!adv){ if(empty&&el.size)diffs.push({kind:'sin-aviso',target,el:[...el]});
    if(empty&&!el.size)stat.emptyNoCand=(stat.emptyNoCand||0)+1; return;}
  stat.adv++;
  const axBeach=atk.some(u=>MOV.IDEO(u.faction)==='AXIS'&&M.side(u.hex,target).beach);if(axBeach)stat.axisBeachAdv=(stat.axisBeachAdv||0)+1;
  const opt=new Set(adv.options.map(o=>o.id));
  if(!empty)diffs.push({kind:'aviso-con-hex-ocupado',target});
  for(const i of opt)if(!el.has(i))diffs.push({kind:'opcion-ilegal',id:i,target,from:g.units[i].hex,F,beach:(M.side(g.units[i].hex,target)||{}).beach});
  for(const i of el)if(!opt.has(i))diffs.push({kind:'opcion-faltante',id:i,target});
  if(adv.max!==2)diffs.push({kind:'max',max:adv.max});
  const ids=[...opt];const subs=[[],...ids.map(i=>[i])];for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)subs.push([ids[i],ids[j]]);if(ids.length>=3)subs.push(ids.slice(0,3));
  if(ids.length>=1)subs.push([ids[0],ids[0]]);
  for(const s of subs.slice(0,10)){
    const g2=CL.deserialize(CL.serialize(g));const syn=syncBeach(DF,g2);const exp=s.length<=2&&new Set(s).size===s.length&&MOV.build(DF,g2).stackOk(s,target,F);
    let ok=true;try{En.step(g2,{t:'decide',d:{advance:s}});}catch(e){ok=false;}
    stat.dec++;
    if(ok!==exp)diffs.push({kind:'decision',s,exp,ok,target,steps:s.map(i=>g2.units[i].steps)});
    else if(ok)for(const i of s)if(g2.units[i].hex!==target)diffs.push({kind:'no-avanzó',i});
    else if(ok&&s.length>1)stat.adv2=(stat.adv2||0)+1;
  }
}
module.exports={runCase};
