const {loadDF,mkrng}=require('./lib');const DF=loadDF();const {createGame,En,CL,AD,Rng,geo}=DF;const map=En.getMap();
const rs=new Rng(3);const rr=mkrng(4);const g=createGame('Campaign',16001);
const vals={};let n=0;
while(!g.over&&n++<2500){const L=En.legalActions(g);let a;if(L.length===1&&L[0].t==='decide')a={t:'decide',d:AD.decision(g,map,g.pending,rs)};else a=rr.pick(L);En.step(g,a);
 for(const u of Object.values(g.units)){const h=u.hex;if(h&&!/^\d{4}$/.test(h))vals['u:'+h]=1; if(!h)vals['ubox:'+u.box]=1;}
 for(const u of Object.values(g.air)){const h=u.hex;if(h&&!/^\d{4}$/.test(h))vals['a:'+h]=1;if(!h)vals['abox:'+u.box]=1;}
 for(const u of Object.values(g.partisans)){const h=u.hex;if(h&&!/^\d{4}$/.test(h))vals['p:'+h]=1;if(!h)vals['pbox:'+u.box]=1;}
}
console.log(Object.keys(vals).join('\n'));
console.log(JSON.stringify(g.beach), JSON.stringify(g.initiative), JSON.stringify(Object.values(g.partisans)[0]), g.over);
const u=Object.values(g.units).find(u=>u.hex==='1234');console.log(u,geo.hexes['1234']);
console.log(JSON.stringify(g.fleets[Object.keys(g.fleets)[0]]),JSON.stringify(g.cup.length),g.phase,JSON.stringify(g.perf),JSON.stringify(g.combat));
