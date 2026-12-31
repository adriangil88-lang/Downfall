const {loadDF,mkrng}=require('./lib');const {makePlayer}=require('./players61');
const DF=loadDF();const {createGame,En,CL}=DF;
const g=createGame('Campaign',40001);
const players={};for(const f of ['SOV','WEST','OKH','OKW'])players[f]=makePlayer(DF,{seed:5+f.charCodeAt(0),mode:'normal'});
const act=(g)=>{const f=g.pending&&g.pending.faction;return f&&players[f]?f:(g.active&&players[g.active]?g.active:'SOV');};
let n=0;
while(!g.over&&n<3000){const p=g.pending;
 if(p&&p.type==='sit_offer'&&p.faction==='OKW'){console.log('sit_offer OKW at step',n,JSON.stringify(p.options));break;}
 const F=act(g);if(!g.pending)for(const k in players)players[k].resetMenus();const ch=players[F].choose(g);En.step(g,ch.a);n++;}
console.log(JSON.stringify(g.pending).slice(0,300),Object.fromEntries(Object.entries(g.hands).map(([k,v])=>[k,v.length])));
function setHands(g,h){ for(const [f,c] of Object.entries(h)){ for(const x of c){for(const ff in g.hands){const i=g.hands[ff].indexOf(x);if(i>=0)g.hands[ff].splice(i,1);} for(const k of ['AXIS','SOV','WEST']){const d=g.decks[k];for(const pile of ['draw','discard','pending','removed']){const i=(d[pile]||[]).indexOf(x);if(i>=0)d[pile].splice(i,1);}}} g.hands[f].push(...c);} }
for(const mode of ['decline-both','decline-W2','play-W2','decline-W2-play-A16']){
 const g2=CL.deserialize(CL.serialize(g));
 g2.hands.OKW=['A14'];setHands(g2,{WEST:['W2'],OKH:['A16'],OKW:['A14']});
 let r=En.step(g2,{t:'decide',d:{card:'A14'}});
 const seq=[];let guard=0;
 while(g2.pending&&g2.pending.type==='react_offer'&&guard++<5){const p=g2.pending;seq.push(p.faction+':'+p.react);
   const play=mode==='decline-both'?false:mode==='decline-W2'?false:mode==='play-W2'?p.react==='W2':p.react==='A16';
   En.step(g2,{t:'decide',d:{play,choice:'take'}});}
 console.log(mode,'offers:',seq.join(' > '),'| pending now:',g2.pending&&g2.pending.type,'| hands',JSON.stringify(g2.hands));
}
