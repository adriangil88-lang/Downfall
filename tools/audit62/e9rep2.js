const {loadDF,mkrng}=require('./lib');const {makePlayer}=require('./players61');const DF=loadDF(process.env.ENGINE);const {CL,En,R}=DF;
const g0=CL.deserialize(require('fs').readFileSync('out/e9/e9_husky.json','utf8'));const map=En.getMap();const rng=mkrng(5);
let found=0;
for(let t=0;t<40&&found<2;t++){const g=CL.deserialize(CL.serialize(g0));
 for(const u of Object.values(g.units))if(u.hex){const r=rng();u.iso=r<0.4?0:r<0.7?1:3;}
 const u=Object.values(g.units).find(x=>x.name==='OKH 9');u.iso=1;
 const pre=Object.fromEntries(Object.values(g.units).filter(x=>x.hex).map(x=>[x.id,x.iso]));
 const sup0=R.supplied(g,map,u,{});
 const pl={};for(const f of ['SOV','WEST','OKH','OKW'])pl[f]=makePlayer(DF,{seed:t*7+f.charCodeAt(0),mode:'normal'});
 for(let k=0;k<12&&!g.over;k++){const f=(g.pending&&g.pending.faction&&pl[g.pending.faction])?g.pending.faction:(g.active||'SOV');if(!g.pending)for(const x in pl)pl[x].resetMenus();const ch=pl[f].choose(g);
  try{En.step(g,ch.a);}catch(e){break;}
  if(g.pending&&g.pending.type==='isolated_choice'){
   if(u.iso!==3&&sup0===false){found++;const post=R.supplied(g,map,u,{});
     const changed=Object.values(g.units).filter(x=>x.hex&&(x.iso||0)!==pre[x.id]);
     console.log('t',t,'OKH9 iso',u.iso,'sup pre',sup0,'sup post',JSON.stringify(post).slice(0,60),'others changed',changed.length);
     // supplied si se restaura el iso previo de los demás
     for(const x of Object.values(g.units))if(x.hex&&x.id!==u.id)x.iso=pre[x.id];console.log(' with pre-iso of others',JSON.stringify(R.supplied(g,map,u,{})).slice(0,60));
   }
   break;}}}
console.log('done',found);
