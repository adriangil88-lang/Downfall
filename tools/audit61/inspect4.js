const {loadDF}=require('./lib');const DF=loadDF();const {En,geo}=DF;
const m=En.getMap();const H=Object.keys(m.hexes);
const P=h=>m.hexes[h];
// distance histogram for 2620
const h='2620';const ds=H.map(o=>[o,Math.hypot(P(o).x-P(h).x,P(o).y-P(h).y)]).sort((a,b)=>a[1]-b[1]).slice(0,9);
console.log(ds.map(x=>x[0]+':'+x[1].toFixed(0)).join(' '));
console.log(P(h).x,P(h).y,P('2619').x,P('2619').y,P('2720').x,P('2720').y);
// sides adjacency vs geometric
const sideAdj={};for(const k of m.sides.keys()){const [a,b]=k.split('|');(sideAdj[a]=sideAdj[a]||new Set()).add(b);(sideAdj[b]=sideAdj[b]||new Set()).add(a);}
let bad=0,tot=0;
for(const a of H){const near=H.filter(o=>o!==a&&Math.hypot(P(o).x-P(a).x,P(o).y-P(a).y)<190);const s=sideAdj[a]||new Set();
 for(const o of near){tot++;if(!s.has(o))bad++;}for(const o of s)if(!near.includes(o)){bad++;}}
console.log('geom vs sides mismatches',bad,tot);
const kinds=new Set(H.map(h=>P(h).kind));console.log(kinds);
