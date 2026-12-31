const {loadDF}=require('./lib');const DF=loadDF();const {createGame,En,geo,R}=DF;
const J=(x,n=1500)=>JSON.stringify(x).slice(0,n);
const m=En.getMap();
console.log(m.sides.size,J([...m.sides.entries()].slice(0,6)));
const cnt={};for(const [k,v] of m.sides){const key=J(v).replace(/[0-9]+/g,'#');cnt[key]=(cnt[key]||0)+1;}
console.log(cnt);
console.log(m._adj.constructor.name,m._adj.size);
console.log(Object.keys(m.hexes).filter(h=>m.hexes[h].flag).slice(0,10).map(h=>h+':'+m.hexes[h].flag).join(' '));
console.log(J(Object.keys(m.hexes).slice(0,30)));
