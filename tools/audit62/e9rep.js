const {loadDF}=require('./lib');const {makePlayer}=require('./players61');const DF=loadDF(process.env.ENGINE);const {CL,En,R}=DF;
const g0=CL.deserialize(require('fs').readFileSync('out/e9/e9_husky.json','utf8'));
const map=En.getMap();const u0=Object.values(g0.units).find(x=>x.name==='OKH 9');
console.log(u0.hex,u0.back,u0.steps,'iso0',u0.iso);
const s=[];for(let i=0;i<6;i++)s.push(JSON.stringify(R.supplied(g0,map,u0,{})).slice(0,80));console.log(s.join('\n'));
let bad=0,tot=0;
for(let t=0;t<12;t++){const g=CL.deserialize(CL.serialize(g0));g.rng&&0;const u=Object.values(g.units).find(x=>x.name==='OKH 9');u.iso=1;
 const pl={};for(const f of ['SOV','WEST','OKH','OKW'])pl[f]=makePlayer(DF,{seed:t*7+f.charCodeAt(0),mode:'normal'});
 for(let k=0;k<12&&!g.over;k++){const f=(g.pending&&g.pending.faction&&pl[g.pending.faction])?g.pending.faction:(g.active||'SOV');if(!g.pending)for(const x in pl)pl[x].resetMenus();const ch=pl[f].choose(g);
  const wasE9=g.pending&&g.pending.type==='isolated_choice';try{En.step(g,ch.a);}catch(e){break;}
  if(g.pending&&g.pending.type==='isolated_choice'){tot++;console.log('t',t,'iso after',u.iso,'list',g.pending.list.map(x=>x.id===u.id?'OKH9':x.id.slice(-3)+'/'+x.level).join(','));break;}}}
