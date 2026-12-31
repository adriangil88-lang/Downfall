const {loadDF}=require('./lib');const {makePlayer}=require('./players61');
const DF=loadDF();const {createGame,En,CL}=DF;
for(const seed of [67100,67101,67102]){
const g=createGame('Campaign',seed);const players={};for(const f of ['SOV','WEST','OKH','OKW'])players[f]=makePlayer(DF,{seed:seed*13+f.charCodeAt(0),mode:'normal'});
let n=0,done=false;
while(!g.over&&n<4000&&!done){const p=g.pending;
 if(p&&p.type==='sit_offer'&&p.faction==='OKW'&&p.options.length){
   const card=p.options[0];const g2=CL.deserialize(CL.serialize(g));
   for(const ff in g2.hands){let i;while((i=g2.hands[ff].indexOf('W2'))>=0)g2.hands[ff].splice(i,1);} for(const k of ['AXIS','SOV','WEST'])for(const pile of ['draw','discard','pending','removed']){const d=g2.decks[k];const i=(d[pile]||[]).indexOf('W2');if(i>=0)d[pile].splice(i,1);}
   g2.hands.WEST.push('W2');
   const before=JSON.stringify(Object.fromEntries(Object.entries(g2.hands).map(([k,v])=>[k,v.slice()])));
   const dr0=Object.fromEntries(['AXIS','SOV','WEST'].map(k=>[k,g2.decks[k].draw.length]));
   En.step(g2,{t:'decide',d:{card}});
   const r=En.step(g2,{t:'decide',d:{play:true}});
   console.log(seed,card,'pending',g2.pending&&g2.pending.type,'\nbefore',before,'\nafter ',JSON.stringify(g2.hands),'\ndraw',JSON.stringify(dr0),JSON.stringify(Object.fromEntries(['AXIS','SOV','WEST'].map(k=>[k,g2.decks[k].draw.length]))),'last log',JSON.stringify(g2.log.slice(-4)).slice(0,500));
   done=true;break;}
 const F=g.pending&&g.pending.faction&&players[g.pending.faction]?g.pending.faction:(g.active&&players[g.active]?g.active:'SOV');if(!g.pending)for(const k in players)players[k].resetMenus();
 const ch=players[F].choose(g);En.step(g,ch.a);n++;}
}
