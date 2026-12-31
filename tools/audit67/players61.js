// audit61 — jugadores «solo-ofertas» (aleatorio normal / extremo). Usan SOLO lo que el motor ofrece
// (pending.options, PM.options, AT.options, legalActions) y su propio rng (mkrng). Nunca la IA entrenada.
// Si ninguna de K candidatas es aceptada por el motor (probe en clon) se cuenta como «offer_rejected»
// y se recurre a AD.decision (autodecide) con rng propio: queda registrado en stats.fallback[type].
const {mkrng}=require('./lib');
const SIZE=(a)=>Array.isArray(a)?a.length:0;
function sub(rng,arr,min,max){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=rng.int(i+1);[a[i],a[j]]=[a[j],a[i]];}const n=Math.min(a.length,min+rng.int(Math.max(0,max-min)+1));return a.slice(0,n);}

function makePlayer(DF,{seed,mode='normal'}){
  const {En,AD,CL,PM,AT,Rng}=DF;const map=En.getMap();const rng=mkrng(seed);const adRng=new Rng(seed>>>0);
  const stats={decide:0,accepted:0,offer_rejected:{},fallback:{},types:{},rejectMsgs:{}};
  const ext=()=>mode==='extreme';
  const coin=(p)=>rng()<p;
  const pickExt=(arr)=>ext()?(coin(0.5)?arr[0]:arr[arr.length-1]):rng.pick(arr);
  // contadores para no entrar en bucles de menú infinitos
  const menu={redeploy:0,attack:0};
  function cands(g,p){
    const t=p.type;const out=[];const R=rng;
    switch(t){
      case 'redeploy':{
        const o=PM.options(g,map);const kinds=[];
        if(menu.redeploy>40||coin(0.12)||(!o.groups.length&&!(o.flips||[]).length)){out.push({kind:'end'});}
        for(let k=0;k<6;k++){
          const r=R();
          if(r<0.62&&o.groups.length){const grp=R.pick?rng.pick(o.groups):o.groups[0];
            const ids=ext()?(coin(0.5)?grp.ids.slice():[grp.ids[0]]):sub(rng,grp.ids,1,grp.ids.length);
            const d=PM.destinations(g,map,ids)||[];const p2=PM.p2pDestinations(g,map,ids)||[];
            const all=[...d.map(h=>({kind:'move',ids,to:h})),...p2.map(x=>({kind:'p2p',ids,to:x.to}))];
            if(all.length)out.push(ext()?(coin(0.5)?all[0]:all[all.length-1]):rng.pick(all));
          }else if(r<0.72&&(o.flips||[]).length){out.push({kind:'flip',id:rng.pick(o.flips)});}
          else if(r<0.82){const fo=PM.fleetOptions(g,map);if(fo.length){const f=rng.pick(fo);if(f.dests.length)out.push({kind:'fleet',ids:f.ids,to:rng.pick(f.dests).to});}}
          else if(r<0.90){const po=PM.partisanOptions(g,map);if(po.length){const f=rng.pick(po);if(f.dests.length)out.push({kind:'pmove',id:f.id,to:rng.pick(f.dests)});}}
          else{const bo=PM.beachOptions(g,map);if(bo.length){const b=bo[0];if(b.markers.length&&b.hexes.length)out.push({kind:'beach',marker:rng.pick(b.markers),hex:rng.pick(b.hexes).hex});}}
        }
        out.push({kind:'end'});break;}
      case 'attack_menu':{
        const o=AT.options(g,map);
        if(menu.attack>12||!o.length||coin(0.1))out.push({kind:'end'});
        for(let k=0;k<5&&o.length;k++){const tg=rng.pick(o);
          const prim=ext()?tg.primary[0]:rng.pick(tg.primary);const fl=tg.flankers.filter(i=>i!==prim);
          const fs=ext()?(coin(0.5)?fl:[]):sub(rng,fl,0,fl.length);
          out.push({kind:'declare',target:tg.target,primary:prim,flankers:fs});}
        out.push({kind:'end'});break;}
      case 'combat_cards':{const opts=p.options.map(o=>o.card);const uniq=[...new Set(opts)];
        for(let k=0;k<4;k++)out.push({play:ext()?(coin(0.5)?opts.slice():[]):sub(rng,opts,0,opts.length)});out.push({play:[]});break;}
      case 'combat_confirm':out.push({ok:true});break;
      case 'combat_fw':out.push({ok:true});break;
      case 'sit_airdrop_roll':case 'a11_flip':out.push({});break;
      case 'react_offer':case 'w11_offer':case 'fate_offer':case 'roll_fate':
        for(let k=0;k<2;k++)out.push(coin(0.5)?{play:false}:(p.type==='react_offer'?{play:true,choice:'take'}:{play:true}));
        if(p.type==='react_offer'&&(p.partisans||[]).length)out.push({play:true,choice:'partisan',id:rng.pick(p.partisans).id});
        out.push({play:false});break;
      case 'apply_hits':{
        for(let k=0;k<12;k++){
          const losses=[];const st={};for(const o of p.options)st[o.id]={steps:g.units[o.id].steps,flip:o.canFlip};
          const rmax=p.canRetreat?(p.retreatMax||0):0;const ret=ext()?(coin(0.5)?rmax:0):(rmax?rng.int(rmax+1):0);
          const parts=(p.partisans||[]).filter(i=>g.partisans[i]&&g.partisans[i].hex);
          let need=Math.min(p.hits-ret,p.options.reduce((t,o)=>t+g.units[o.id].steps+(o.canFlip?1:0),0)+parts.length);
          let guard=0;
          while(losses.length<need&&guard++<40){
            const ch=[];
            for(const o of p.options){const s=st[o.id];
              if(s.flip&&s.steps>0)ch.push({id:o.id,kind:'flip'});
              if(s.steps>0)ch.push({id:o.id,kind:'step'});}
            for(const pid of parts)if(!losses.some(l=>l.partisan===pid))ch.push({partisan:pid});
            if(!ch.length)break;
            // las ofertas del motor declaran mustFlipFirst/mustReduceFortress: la mitad de los intentos las ignora (se cuenta el rechazo)
            let c=rng.pick(ch);
            if(losses.length===0&&k>=2&&p.mustFlipFirst){const f=ch.filter(x=>x.kind==='flip');if(f.length)c=rng.pick(f);}
            if(losses.length===0&&k>=2&&p.mustReduceFortress){const f=ch.filter(x=>x.kind==='step'&&(p.options.find(o=>o.id===x.id)||{}).fortress);if(f.length)c=rng.pick(f);}
            losses.push(c);if(c.kind==='flip')st[c.id].flip=false;else if(c.kind==='step')st[c.id].steps--;
          }
          out.push({losses,retreatHexes:ret});}
        break;}
      case 'retreat':{
        for(let k=0;k<6;k++){const moves={};const tos={};
          for(const [id,hs] of Object.entries(p.options))if(hs.length){const ok=hs.filter(h=>PM.stackOk(g,[...(tos[h]||[]),id],h,g.units[id].faction));const pool=ok.length?ok:hs;const h=pickExt(pool);moves[id]=h;(tos[h]=tos[h]||[]).push(id);}
          const pm={};for(const [id,hs] of Object.entries(p.partisanOptions||{}))if(hs.length)pm[id]=pickExt(hs);
          out.push({moves,partisanMoves:pm});}
        break;}
      case 'advance':{const ids=p.options.map(o=>o.id);
        for(let k=0;k<6;k++){const s=ext()?(coin(0.5)?ids.slice(0,2):[]):sub(rng,ids,0,2);
          const fl=p.options.filter(o=>o.canFlipFort&&!s.includes(o.id)&&coin(0.5)).map(o=>o.id);out.push({advance:s,flip:fl});}
        out.push({advance:[],flip:[]});break;}
      case 'sit_offer':out.push(coin(0.6)?{card:rng.pick(p.options)}:{card:null});out.push({card:null});break;
      case 'choice':for(const o of p.options){if(o.id==='discard'){for(const c of (g.hands[p.faction]||[]))out.push({choice:'discard',card:c});}else out.push({choice:o.id});}break;
      case 'reinforce_choice':for(let i=0;i<p.choice.length;i++)out.push({index:i});break;
      case 'isolated_choice':out.push({choice:coin(0.5)?'pay':'eliminate'});out.push({choice:'pay'});break;
      case 'sw_track':for(const t of p.tracks)out.push({track:t});break;
      case 'sw_dir':out.push({dir:-1},{dir:1});break;
      case 'sea_attack_offer':out.push({attack:coin(0.5)},{attack:false});break;
      case 'air_remove':for(let k=0;k<4;k++)out.push({ids:sub(rng,p.options,p.n,p.n)});break;
      case 'air_place':{
        for(let k=0;k<8;k++){let pool=sub(rng,p.pool.map(x=>x.id),p.n,p.n);if(k>=2)pool.sort((x,y)=>(p.pool.find(q=>q.id===x).elite?1:0)-(p.pool.find(q=>q.id===y).elite?1:0));const used=new Set();const pl=[];
          for(const id of pool){const hs=[...p.hexes,...(p.areas||[])].filter(h=>!used.has(h));if(!hs.length)break;const h=rng.pick(hs);used.add(h);pl.push({id,hex:h});}
          out.push({placements:pl});}
        break;}
      case 'partisan_place':for(let k=0;k<3;k++)out.push({hex:rng.pick(p.hexes)});break;
      case 'air_rebase':for(const h of [...p.options,...(p.areas||[])])out.push({hex:h});break;
      case 'flip_fortress':for(let k=0;k<3;k++)out.push({ids:sub(rng,p.options.map(o=>o.id),0,p.options.length)});out.push({ids:[]});break;
      case 'sit_discard':case 'sit_opp_discard':for(const c of p.options)out.push({card:c});break;
      case 'sit_axis_discard':for(const c of p.cards)out.push({card:c});break;
      case 'sit_choose':for(const o of p.options)out.push({index:o.index});break;
      case 'sit_unit':for(const o of p.options)out.push({id:o.id});if(!p.mandatory)out.push({id:null});break;
      case 'sit_breakout':for(let k=0;k<4;k++){const o=rng.pick(p.options);out.push({hex:o.hex,dest:rng.pick(o.dests)});}break;
      case 'sit_strat':case 'sit_portreloc':for(let k=0;k<4;k++){const o=rng.pick(p.options);if(o.dests.length)out.push({id:o.id,to:rng.pick(o.dests)});}if(p.optional)out.push({id:null});break;
      case 'sit_mulberry':for(const o of p.options)out.push({id:o.id});out.push({skip:true});break;
      case 'sit_beach':{const g0=p.options[0];if(g0&&g0.hexes.length)for(let k=0;k<3;k++)out.push({marker:rng.pick(g0.markers),hex:rng.pick(g0.hexes).hex});out.push({skip:true});break;}
      case 'sea_hits':{for(let k=0;k<8;k++){const losses=[];const fl=sub(rng,p.fleets,0,p.fleets.length);const st=p.units.map(u=>({id:u.id,steps:u.steps,canFlip:u.canFlip}));let n=p.hits;
          const items=[...fl.map(id=>({kind:'fleet',id})),...st.flatMap(u=>[...(u.canFlip?[{kind:'flip',id:u.id}]:[]),...Array.from({length:u.steps},()=>({kind:'step',id:u.id}))])];
          const ch=sub(rng,items,Math.min(n,items.length),Math.min(n,items.length));out.push({losses:ch});}break;}
      case 'guard_upgrade':{
        const maxMatch=(order)=>{const mt={};const aug=(g0,seen)=>{for(const t of (p.options[g0]||[])){if(seen.has(t))continue;seen.add(t);if(mt[t]===undefined||aug(mt[t],seen)){mt[t]=g0;return true;}}return false;};
          for(const g0 of order)aug(g0,new Set());return Object.keys(mt).map(t=>({guard:mt[t],target:t}));};
        for(let k=0;k<4;k++){const ord=sub(rng,p.guards,p.guards.length,p.guards.length);out.push({pairs:maxMatch(ord)});}
        out.push({pairs:[]});break;}
      case 'reinforce':case 'mechanize':{
        const mech=t==='mechanize';
        for(let k=0;k<10;k++){
          let left=p.n;const assign=[];const added={};let toWar=0,fromWar=0;
          const cand=p.addCandidates.slice();const pool=(p.pool||[]).slice();
          let guard=0;
          // lista de movimientos posibles aleatoria
          while(left>0&&guard++<12){
            const r=rng();
            if(r<0.55&&cand.length){const id=rng.pick(cand);const u=g.units[id];const cur=u.steps+(added[id]||0);if(cur<DF.R.def(u).maxSteps){assign.push({kind:'add',id});added[id]=(added[id]||0)+1;left--;}}
            else if(r<0.7&&mech&&cand.length){const id=rng.pick(cand);const u=g.units[id];if(!u.back&&DF.R.def(u).typeBack&&!assign.some(x=>x.id===id)){assign.push({kind:'flip',id});left--;}}
            else if(pool.length){const id=pool.splice(rng.int(pool.length),1)[0];const u=g.units[id];const mx=Math.min(DF.R.def(u).maxSteps,left);const steps=ext()?(coin(0.5)?mx:1):1+rng.int(mx);
              const hx=DF.R.entryHexes?DF.R.entryHexes(g,map,u):[];if(hx.length){assign.push({kind:'enter',id,steps,hex:rng.pick(hx)});left-=steps;}}
            else if(coin(0.3))break;
          }
          if(mech&&p.war!==undefined){if(coin(0.3)){toWar=Math.min(left,rng.int(3));}else if(coin(0.2)&&p.war>0){fromWar=Math.min(p.war,rng.int(3));}}
          out.push(mech?{assign,toWar,fromWar}:{assign});
        }
        out.push(mech?{assign:[],toWar:0,fromWar:0}:{assign:[]});break;}
      case 'sw_adjust':{
        if(p.mode==='remove')out.push({ids:sub(rng,p.options,p.n,p.n)});
        else if(p.mode==='place'){out.push({placements:p.options.map(id=>({id,sea:rng.pick(p.seas)}))});}
        else if(p.mode==='air_swap'){for(const o of p.outs)for(const i of p.ins)out.push({out:o,in:i});}
        break;}
      case 'sit_yugo':case 'sit_partisan':case 'sit_reloc':case 'sit_airdrop':case 'sit_markers':case 'air_relocate':case 'sit_airdrop_roll':break;
      default:break;
    }
    return out;
  }
  function probe(g,a){const c=CL.clone(g);c.notices=[];try{En.step(c,a);return null;}catch(e){return e.message||String(e);}}
  function choose(g){
    const L=En.legalActions(g);
    if(!(L.length===1&&L[0].t==='decide')){
      // acciones normales: elegir entre las legales
      let a;
      if(ext()){const nonEnd=L.filter(x=>x.t==='pick'||x.t==='pickPlanning'||x.t==='freeAttack');a=nonEnd.length&&coin(0.5)?rng.pick(nonEnd):L[ext()&&coin(0.5)?0:rng.int(L.length)];}
      else a=rng.pick(L);
      return {a,kind:'legal'};
    }
    const p=g.pending;stats.types[p.type]=(stats.types[p.type]||0)+1;
    if(p.type==='redeploy')menu.redeploy++;else if(p.type==='attack_menu')menu.attack++;
    if(p.type!=='redeploy'&&p.type!=='attack_menu'){}
    const cs=cands(g,p);
    for(const c of cs){const err=probe(g,{t:'decide',d:c});
      if(!err)return {a:{t:'decide',d:c},kind:'offer'};
      stats.offer_rejected[p.type]=(stats.offer_rejected[p.type]||0)+1;
      const m=p.type+': '+String(err).slice(0,90);stats.rejectMsgs[m]=(stats.rejectMsgs[m]||0)+1;}
    stats.fallback[p.type]=(stats.fallback[p.type]||0)+1;
    return {a:{t:'decide',d:AD.decision(g,map,p,adRng)},kind:'fallback'};
  }
  function resetMenus(){menu.redeploy=0;menu.attack=0;}
  return {choose,stats,rng,resetMenus,menu};
}
module.exports={makePlayer};
