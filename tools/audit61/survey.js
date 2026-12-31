const {loadDF,mkrng}=require('./lib');const DF=loadDF();const {createGame,En,CL,AD,Rng}=DF;
const map=En.getMap();
const samp={};const cnt={};
for(const sc of ['Campaign','Husky','Overlord']){
 const g=createGame(sc,16001);const rs=Rng?new Rng(7):null;let n=0;
 const rr=mkrng(5);
 while(!g.over&&n++<4000){
  const L=En.legalActions(g);
  let a;
  if(L.length===1&&L[0].t==='decide'){const p=g.pending;const key=p.type;cnt[key]=(cnt[key]||0)+1;
    const d=AD.decision(g,map,p,rs);
    if(!samp[key])samp[key]={pending:JSON.stringify(p).slice(0,700),decision:JSON.stringify(d).slice(0,400)};
    a={t:'decide',d};}
  else {a=rr.pick(L);}
  try{En.step(g,a);}catch(e){console.log('ERR',e.message,JSON.stringify(a).slice(0,200));break;}
 }
 console.log(sc,'steps',n,'over',g.over,'turn',g.turn);
}
console.log(cnt);
for(const k in samp)console.log('\n##',k,'\n P:',samp[k].pending,'\n D:',samp[k].decision);
