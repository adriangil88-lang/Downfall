const {loadDF}=require('./lib');const DF=loadDF();
const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);
const H=m.hexes;const ids=Object.keys(H);
const kinds={};for(const k of ids){kinds[H[k].kind]=(kinds[H[k].kind]||0)+1;}console.log(kinds);
const a=H['2220'];const d=[];for(const k of ids){if(k==='2220')continue;const h=H[k];d.push([Math.hypot(h.x-a.x,h.y-a.y),k]);}d.sort((p,q)=>p[0]-q[0]);console.log(d.slice(0,9));
console.log(Object.keys(m.sides).length);
// sides storage
console.log(m.side.toString().slice(0,300));console.log(m._ver);
