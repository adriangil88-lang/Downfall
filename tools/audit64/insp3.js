const {loadDF}=require('./lib');const DF=loadDF();
const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);
const S=m.sides;console.log(S.size);const e=[...S.entries()];console.log(JSON.stringify(e.slice(0,4)));
const cnt={};for(const [k,v] of e)for(const f in v)if(v[f])cnt[f]=(cnt[f]||0)+1;console.log(cnt);
console.log(JSON.stringify(m.hexes['3719']),JSON.stringify([...Object.entries(m.hexes)].filter(([k,h])=>h.beachDir).slice(0,3)));
console.log(JSON.stringify(Object.values(m.hexes).filter(h=>h.kind==='land').map(h=>h.terrain).reduce((a,t)=>(a[t]=(a[t]||0)+1,a),{})));
console.log(Object.keys(Object.values(m.hexes).find(h=>h.beachDir)));
