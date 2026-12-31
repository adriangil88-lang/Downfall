const {loadDF,mkrng}=require('./lib');const DF=loadDF();const {createGame,En,CL,AD,Rng,geo}=DF;const map=En.getMap();
const rs=new Rng(3);const rr=mkrng(4);
const seen={};const acts={};
for(const sc of ['Campaign','Overlord']){const g=createGame(sc,16001);let n=0;
while(!g.over&&n++<1500){const L=En.legalActions(g);
 for(const a of L){if(a.t!=='decide'){const k=a.t;acts[k]=acts[k]||JSON.stringify(a).slice(0,200);}
   if(a.t==='pick'||a.t==='pickPlanning'){const key=g.active+'|'+a.t+'|'+a.order+'|'+a.box+'|'+a.cost;if(!seen[key])seen[key]=1;}}
 let a;if(L.length===1&&L[0].t==='decide')a={t:'decide',d:AD.decision(g,map,g.pending,rs)};else a=rr.pick(L);
 En.step(g,a);}}
console.log(acts);
console.log(Object.keys(seen).sort().join('\n'));
