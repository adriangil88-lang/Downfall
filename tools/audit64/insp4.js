const {loadDF}=require('./lib');const DF=loadDF();
const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);
const H=m.hexes;console.log(JSON.stringify(H['1234']),m.walk('1234'),m.walk('1233'));
const land=Object.keys(H).filter(k=>H[k].kind==='land');
let diff=0;const ex=[];
for(const a of land){const mine=new Set();for(const b of land){if(a===b)continue;const d=Math.hypot(H[a].x-H[b].x,H[a].y-H[b].y);if(d<175){const s=m.side(a,b);if(s&&s.impassable)continue;mine.add(b);}}
 const eng=new Set(m.walk(a));for(const x of mine)if(!eng.has(x)){diff++;ex.push(a+'>'+x+' mine only');}for(const x of eng)if(!mine.has(x)){diff++;ex.push(a+'>'+x+' eng only');}}
console.log(diff,ex.slice(0,30));
console.log(m.setBeach.toString().slice(0,600));
