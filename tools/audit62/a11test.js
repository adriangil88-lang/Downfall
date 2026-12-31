// A11 Heavy Tanks (texto de la carta): «Roll 2d6: 2-4 no effect; 5-9 opponent immediately flips one participating armored unit; 10+ flips two».
const ct=require('./cardtest');const {loadDF,mkrng}=require('./lib');const {build}=require('./geom');const {make}=require('./mon62');
const DF=loadDF();const G=build(DF);const {En,CL}=DF;const rng=mkrng(+process.env.SEED||62111);
const out={runs:0,played:0,rollDist:{},viol:{},ex:[],pend:0};
const bad=(k,m)=>{out.viol[k]=(out.viol[k]||0)+1;if(out.ex.length<8)out.ex.push(k+': '+m);};
for(let i=0;i<+process.env.N||i<500;i++){
  const sn=rng.pick(ct.snaps);const role=rng.pick(['att','def']);
  const g=CL.deserialize(sn.ser);const mon=make(DF,{G});
  for(const f of ['OKH','OKW','SOV','WEST'])g.hands[f]=['OKH','OKW'].includes(f)?['A11']:[];
  let a=sn.a,ctx=null,exp=null;out.runs++;
  for(let k=0;k<14;k++){
    mon.before(g,a);g.notices=[];try{En.step(g,a);}catch(e){break;}const nots=g.notices;
    const r=nots.find(n=>n.type==='a11_roll');
    if(r){out.played++;out.rollDist[r.roll]=(out.rollDist[r.roll]||0)+1;
      const want=r.roll>=10?2:r.roll>=5?1:0;if(r.flips!==want)bad('A11-FLIPS','tirada '+r.roll+' flips motor '+r.flips+' texto '+want);
      const c=g.combat;const opp=ctx.role==='att'?c.defIds.map(i=>g.units[i]):[c.primary,...(c.flankers||[])].map(i=>g.units[i]);
      const arm=opp.filter(u=>G.cat(u)==='arm');ctx.arm=arm.map(u=>u.id);ctx.back=Object.fromEntries(arm.map(u=>[u.id,u.back]));ctx.want=want;
      const q=g.pending;
      if(want>0&&arm.length>0){if(!q||q.type!=='a11_flip')bad('A11-NOPEND','esperaba selección de voltear (roll '+r.roll+', blindados '+arm.length+')');
        else{out.pend++;if(q.n!==want)bad('A11-N','n motor '+q.n+' texto '+want);if(JSON.stringify(q.options.slice().sort())!==JSON.stringify(ctx.arm.slice().sort()))bad('A11-OPTS','opciones '+q.options+' vs blindados oponentes '+ctx.arm);
          const oppF=ctx.role==='att'?(c.decider):c.F;if(q.faction!==oppF)bad('A11-DECIDER','decide '+q.faction+' esperado '+oppF+' (el oponente)');}}
      else if(q&&q.type==='a11_flip')bad('A11-SPURIOUS','selección con roll '+r.roll+' blindados '+arm.length);}
    const q=g.pending;if(!q)break;
    if(q.type==='combat_cards'){const opt=(q.options||[]).some(x=>x.card==='A11');
      if(q.role===role&&q.cardType==='combat'&&['OKH','OKW'].includes(q.faction)&&opt){ctx={role};a={t:'decide',d:{play:['A11']}};continue;}
      a={t:'decide',d:{play:[]}};continue;}
    if(q.type==='a11_flip'){const n=Math.min(q.n,q.options.length);const ids=q.options.slice(0,n);a={t:'decide',d:{ids}};
      mon.before(g,a);g.notices=[];try{En.step(g,a);}catch(e){bad('A11-REJECT',e.message);break;}
      for(const id of ids){if(g.units[id].back===ctx.back[id])bad('A11-NOFLIP','unidad '+id+' no volteada');}
      for(const id of ctx.arm.filter(x=>!ids.includes(x)))if(g.units[id].back!==ctx.back[id])bad('A11-EXTRAFLIP','unidad no elegida volteada');
      const q2=g.pending;if(!q2||q2.type==='combat_confirm'||true){/*continúa*/}
      if(!g.pending)break;
      const q3=g.pending;a=q3.type==='combat_cards'?{t:'decide',d:{play:[]}}:{t:'decide',d:{ok:true}};continue;}
    if(q.type==='combat_confirm')break;
    if(q.type==='react_offer'||q.type==='fate_offer'){a={t:'decide',d:{play:false}};continue;}
    if(q.type==='air_rebase'){a={t:'decide',d:q.options.length?{hex:q.options[0]}:{area:q.areas[0]}};continue;}
    break;}
}
console.log(JSON.stringify(out));
