const {loadDF}=require('./lib');const DF=loadDF();const {createGame,En,geo,R}=DF;
const J=(x,n=1500)=>JSON.stringify(x).slice(0,n);
const m=En.getMap();
console.log('sides',Array.isArray(m.sides)?m.sides.length:Object.keys(m.sides).length,J(Array.isArray(m.sides)?m.sides.slice(0,4):Object.entries(m.sides).slice(0,4),900));
const kinds={},terr={};for(const [h,v] of Object.entries(geo.hexes)){kinds[v.kind]=(kinds[v.kind]||0)+1;terr[v.terrain]=(terr[v.terrain]||0)+1;}
console.log(kinds,terr);
console.log(J(Object.entries(geo.hexes).filter(([h,v])=>v.objective).slice(0,5),600));
console.log('hexkeys',J(Object.entries(geo.hexes).filter(([h,v])=>v.kind!=='land').slice(0,3),500));
console.log('combat',J(geo.combat,3000));
console.log('orders ops',J(geo.orders,3500));
console.log('adj sample',J(Object.entries(m._adj).slice(0,2),400));
console.log('_zoc',J(m._zoc,200),'_bh',J(m._bh,200));
