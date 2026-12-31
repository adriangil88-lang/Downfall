const {loadDF,mkrng}=require('./lib');const DF=loadDF();const {createGame,En,CL,AD,Rng,PM,AT}=DF;
const map=En.getMap();const J=(x,n=1500)=>JSON.stringify(x).slice(0,n);
const g=createGame('Campaign',16001);const rs=new Rng(3);const rr=mkrng(9);
let seen={};let n=0;
while(!g.over&&n++<3000){
 const L=En.legalActions(g);
 if(g.pending&&(g.pending.type==='redeploy'||g.pending.type==='attack_menu')&&!seen[g.pending.type]){
   seen[g.pending.type]=1;const o=g.pending.type==='redeploy'?PM.options(g,map):AT.options(g,map);
   console.log(g.pending.type,J(g.pending),'\nOPTIONS keys',Object.keys(o),'\n',J(o,2500));
   console.log('legal',J(L,300));
 }
 let a;if(L.length===1&&L[0].t==='decide'){a={t:'decide',d:AD.decision(g,map,g.pending,rs)};}else a=rr.pick(L);
 En.step(g,a);
 if(Object.keys(seen).length==2)break;
}
console.log('PM keys',Object.keys(PM),'AT keys',Object.keys(AT));
// legal actions at pick phase
const g2=createGame('Campaign',16002);En.step(g2,{t:'begin'});console.log(J(En.legalActions(g2),1500));
