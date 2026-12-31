const {loadDF}=require('./lib');const {runGame}=require('./h61');
const [,,eng,sc,seed,mode,at]=process.argv;const DF=loadDF(eng);
let prev=null;
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+at+1,twin:false,monitors:[{before:(g,a)=>{if(g._s===undefined){} 
  if((global.__n=(global.__n||0)+1)-1===+at){console.log('track',JSON.stringify(g.track),'active',g.active);console.log('orders',JSON.stringify(g.orders[g.active]));console.log('a',JSON.stringify(a));console.log('mk',JSON.stringify(g.init.markers));}}}]});
