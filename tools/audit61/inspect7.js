const {loadDF,mkrng}=require('./lib');const DF=loadDF();const {createGame,En,CL,AD,Rng,geo}=DF;const map=En.getMap();
const rs=new Rng(3);const rr=mkrng(4);const g=createGame('Campaign',16001);
let n=0,shown=0;
while(!g.over&&n++<4000&&shown<3){const L=En.legalActions(g);let a;
 if(g.pending&&g.pending.type==='combat_confirm'){console.log(JSON.stringify(g.pending));console.log(JSON.stringify(g.combat).slice(0,1800));shown++;}
 if(L.length===1&&L[0].t==='decide')a={t:'decide',d:AD.decision(g,map,g.pending,rs)};else a=rr.pick(L);
 g.notices=[];En.step(g,a);
 if(a.t==='decide'&&a.d.ok&&shown<=3&&g.notices.length)console.log('NOTICES',JSON.stringify(g.notices).slice(0,800));
}
