const {loadDF}=require('./lib');const F=require('./forced');const fs=require('fs');const {randomState}=require('./cmp_reach');
const DF=loadDF();const H=JSON.parse(fs.readFileSync('mapdata66.json')).H;
const K=+process.argv[2],S0=66100,HX=process.argv[3];
const {g}=randomState(DF,S0+K);for(const mk of g.beach.markers){mk.status='pending';mk.hex=null;}
const m=DF.En.getMap(g);
console.log('walk',HX,m.walk(HX));
const q=[HX],seen=new Map([[HX,0]]);while(q.length){const h=q.shift();const d=seen.get(h);if(d>=3)continue;for(const n of m.walk(h))if(!seen.has(n)){seen.set(n,d+1);q.push(n);}}
const units=Object.values(g.units).filter(u=>u.hex&&seen.has(u.hex)).map(u=>u.hex+':'+u.faction+':'+seen.get(u.hex));
const cities=[...seen.keys()].filter(h=>g.cityControl[h]).map(h=>h+':'+g.cityControl[h]+':'+seen.get(h));
console.log('units',units.join(' '));console.log('cities',cities.join(' '));
