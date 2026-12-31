const {loadDF}=require('./lib');const {runGame}=require('./h61');
const DF=loadDF(process.env.ENGINE);const sc=process.argv[2],seed=+process.argv[3],mode=process.argv[4],stop=+process.argv[5];
let prevInit=null;
runGame(DF,{scenario:sc,seed,mode,maxSteps:stop+1,twin:false,monitors:[{before:(g,a)=>{prevInit=JSON.stringify(g.init)+' active='+g.active+' turn='+g.turn+' period='+g.period+' weather='+g.weather;}}],onStep:(g,a,n,res)=>{if(res.steps===stop){console.log('A',JSON.stringify(a));console.log('BEFORE',prevInit);console.log('AFTER',JSON.stringify(g.init),g.turn,g.period,g.weather);console.log('NOTICES',JSON.stringify(n));}}});
