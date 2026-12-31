const {loadDF}=require('./lib');const {randomState}=require('./cmp_reach');const {syncBeach}=require('../audit63/supcmp');
const DF=loadDF();const {g}=randomState(DF,65513);const m=syncBeach(DF,g);
console.log(JSON.stringify(g.beach.markers));console.log('walk3211',m.walk('3211').join(),'walk3310',m.walk('3310').join());
console.log(JSON.stringify(m.hexes['3310']).slice(0,300));console.log(JSON.stringify(m.side('3211','3310')));
console.log(Object.values(g.units).filter(u=>u.hex).map(u=>u.hex+':'+u.faction+':'+u.steps).join(' '));
