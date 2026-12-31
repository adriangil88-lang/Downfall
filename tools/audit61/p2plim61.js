// audit61 — tope de 6 pasos de port-to-port por orden (7.1.2): destinos vacíos si p2p usados + pasos del grupo > 6, y no vacíos si ≤ 6 (estados fabricados)
const m61=require('./m61');const sup=require('./sup61');const mov=require('./mov61');const p2p=require('./p2p61');
function check(DF,viol){const M=m61.build(DF);sup.make(M);mov.make(M);p2p.make(M);const {PM,En}=DF;const map=En.getMap();let n=0;
 for(const sc of ['Husky','Campaign']){const g=DF.createGame(sc,16001);
  const cands=Object.keys(g.units).filter(i=>{const u=g.units[i];return M.ideo(u.faction)==='W'&&!/fort|air|fleet/i.test(M.type(u))&&!u.removed;});
  for(const i of cands){const u=g.units[i];g.perf={F:u.faction,naval:true,mp:3,p2p:0};let base;try{base=M.p2pDests(g,[i],u.faction);}catch(e){continue;}
    if(!base||!base.size)continue;
    for(let used=0;used<=6;used++){g.perf.p2p=used;const e=PM.p2pDestinations(g,map,[i]);n++;const lim=used+u.steps<=6;
      if(!lim&&e.length)viol('P2P-LIMIT',sc+' '+u.name+' usados '+used+' pasos '+u.steps+' destinos '+e.length+' (debería ser 0)');
      if(lim&&!e.length)viol('P2P-LIMIT2',sc+' '+u.name+' usados '+used+' pasos '+u.steps+' sin destinos (debería haber)');}
    if(n>60)break;}
 }
 return n;}
module.exports={check};
