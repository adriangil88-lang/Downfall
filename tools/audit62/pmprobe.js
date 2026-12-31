// Sonda unitaria de fronteras (A.4) y apilamiento (A.1 / 7.1.1): PM.borderOk y PM.stackOk del motor frente a una fórmula escrita desde el texto del libro.
const {loadDF,mkrng}=require('./lib');const DF=loadDF();const {CL,En,PM}=DF;const rng=mkrng(+process.env.SEED||62900);
const fs=require('fs');const snaps=fs.readdirSync('out/snaps').filter(f=>/^[chos]\d+\.json$/.test(f)).flatMap(f=>JSON.parse(fs.readFileSync('out/snaps/'+f)));
const map=En.getMap();const ideo=f=>f==='OKH'||f==='OKW'?'A':f==='SOV'?'S':'W';
let nb=0,bb=0,ns=0,bs=0;const ex=[];
for(let t=0;t<400;t++){const g=CL.deserialize(rng.pick(snaps).ser);
  const on=Object.values(g.units).filter(u=>u.hex);
  for(const u of on)if(rng()<0.35){u.hex=null;u.removed=true;}
  const land=Object.keys(map.hexes).filter(h=>map.hexes[h].kind==='land');
  for(let k=0;k<25;k++){const a=rng.pick(land),b=rng.pick(land);if(map.hexes[a].country===map.hexes[b].country)continue;const F=rng.pick(['OKH','OKW','SOV','WEST']);
    const got=PM.borderOk(g,map,F,a,b);const id=ideo(F);let want;
    if(id==='A')want=true;else{const C=map.hexes[b].country;const units=Object.values(g.units).filter(u=>u.hex&&!u.removed&&map.hexes[u.hex].country===C);const parts=Object.values(g.partisans||{}).filter(p=>p.hex&&map.hexes[p.hex].country===C);
      want=units.some(u=>ideo(u.faction)===id)||parts.some(p=>ideo(p.faction)===id)||units.some(u=>ideo(u.faction)==='A')||!units.length;}
    nb++;if(!!got!==want){bb++;if(ex.length<4)ex.push({F,a,b,got,want});}}
  // apilamiento
  g.beach=g.beach||{markers:[]};
  for(let k=0;k<25;k++){const F=rng.pick(['OKH','OKW','SOV','WEST']);const mine=Object.values(g.units).filter(u=>u.hex&&!u.removed&&ideo(u.faction)===ideo(F));if(!mine.length)continue;
    const ids=[];const m=1+rng.int(2);for(let i=0;i<m;i++){const u=rng.pick(mine);if(!ids.includes(u.id))ids.push(u.id);}
    const same=ids.every(i=>g.units[i].hex===g.units[ids[0]].hex);if(!same)continue;
    const hex=rng()<0.15?'1234':rng.pick(Object.keys(map.hexes).filter(h=>map.hexes[h].kind==='land'));const LAND=String(hex)==='1234';
    const bm=rng()<0.3&&map.hexes[hex];const saved=g.beach.markers.slice();if(bm)g.beach.markers.push({status:'map',mulberry:false,hex:String(hex)});
    let got;try{got=PM.stackOk(g,ids,hex,F);}catch(e){got='ERR';}
    const there=Object.values(g.units).filter(u=>u.hex===hex&&!u.removed);let want;
    if(LAND)want=ideo(F)==='W'&&!there.some(u=>ideo(u.faction)!=='W'&&!ids.includes(u.id));else if(there.some(u=>ideo(u.faction)!==ideo(F)&&!ids.includes(u.id)))want=false;else{const own=there.filter(u=>ideo(u.faction)===ideo(F)&&!ids.includes(u.id));const all=[...own,...ids.map(i=>g.units[i])];want=all.length<=2&&all.reduce((s,u)=>s+u.steps,0)<=(bm?4:6);}
    g.beach.markers=saved;ns++;if(got!==want){bs++;if(ex.length<8)ex.push({stack:1,F,hex,ids:ids.length,bm:!!bm,got,want});}}}
console.log(JSON.stringify({border:{n:nb,bad:bb},stack:{n:ns,bad:bs},ex}));
