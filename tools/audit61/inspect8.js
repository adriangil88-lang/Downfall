const {loadDF,mkrng}=require('./lib');const DF=loadDF();const {createGame,En,CL,AD,Rng,geo}=DF;const map=En.getMap();
const rs=new Rng(3);const rr=mkrng(4);const g=createGame('Campaign',16001);
let n=0,shown=0;
while(!g.over&&n++<4000&&shown<2){const L=En.legalActions(g);let a;
 if(g.pending&&g.pending.type==='attack_menu'&&shown<2){console.log('PERF',JSON.stringify(g.perf),'\nactive',g.active,'phase',g.phase,'order',JSON.stringify(g.order||g.current||null));shown++;}
 if(L.length===1&&L[0].t==='decide')a={t:'decide',d:AD.decision(g,map,g.pending,rs)};else a=rr.pick(L);
 En.step(g,a);}
console.log(Object.keys(g));
console.log(JSON.stringify(g.units[Object.keys(g.units)[3]]));
const iso=Object.values(g.units).filter(u=>u.isolated);console.log(iso.slice(0,2));
