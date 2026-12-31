const {loadDF}=require('./lib');const {runGame}=require('./h61');const {makeMonitor}=require('./mon61');
const DF=loadDF(process.env.ENGINE);const sc=process.argv[2],seed=+process.argv[3],mode=process.argv[4],stop=+process.argv[5],hex=process.argv[6];
const mon=makeMonitor(DF);const M=mon.M;
runGame(DF,{scenario:sc,seed,mode,maxSteps:stop+1,twin:false,onStep:(g,a,n,res)=>{if(res.steps===stop){
 console.log('hex',hex,JSON.stringify(M.hex(hex)));
 console.log('air',JSON.stringify(Object.values(g.air).filter(x=>x.hex===hex)));
 const nbs=M.nb[hex];console.log('nbs',nbs.map(h=>h+':'+M.hex(h).kind+':'+M.at(g,h).map(u=>u.faction+'/'+u.name).join(',')).join(' | '));
 console.log('pending',JSON.stringify(g.pending),'phase',g.phase,'a',JSON.stringify(a));}}});
