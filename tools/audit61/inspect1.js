const {loadDF}=require('./lib');const DF=loadDF();const {createGame,En,geo,R}=DF;
const g=createGame('Campaign',16001);
const J=(x,n=1500)=>JSON.stringify(x).slice(0,n);
console.log('units sample',J(Object.values(g.units).slice(0,3)));
console.log('n units',Object.keys(g.units).length);
console.log('air',J(g.air,600));console.log('fleets',J(g.fleets,500));console.log('partisans',J(g.partisans,300));
console.log('initiative',J(g.initiative),'init',J(g.init,800));
console.log('orders',J(g.orders,800));console.log('markers',J(g.markers,400));console.log('track',J(g.track),'cup',J(g.cup,200));
console.log('cards',J(g.cards,300),'hands',J(g.hands,300),'events',J(g.events,500));
console.log('sw',J(g.sw),'objectives',J(g.objectives,500),'cityControl',J(g.cityControl,300));
console.log('beach',J(g.beach,300),'vp',g.vp,g.war,g.tp,'flipped',J(g.flipped,100));
console.log('geo keys',Object.keys(geo));
for(const k of Object.keys(geo)){const v=geo[k];console.log(k,typeof v,Array.isArray(v)?v.length:(v&&typeof v==='object'?Object.keys(v).length:''),J(v,300));}
console.log('R keys',Object.keys(R).join(' '));
const m=En.getMap();console.log('map keys',Object.keys(m));
