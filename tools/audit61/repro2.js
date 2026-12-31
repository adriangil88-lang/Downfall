const {loadDF}=require('./lib');const {runGame}=require('./h61');
const [,,eng,sc,seed,mode,at]=process.argv;const DF=loadDF(eng);
const {En,CL,PM}=DF;
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+at+1,twin:false,onStep:(g,a,n,res)=>{
 if(res.steps===+at){const s=CL.clone(g);console.log('pending',JSON.stringify(g.pending).slice(0,700));
   console.log('beach',JSON.stringify(g.beach.markers.filter(b=>b.status==='map')));
   const mp=En.getMap();console.log('3514',JSON.stringify(mp.hexes['3514']).slice(0,400));
   console.log(Object.values(g.units).filter(u=>['1723580240944','1723580240911'].includes(u.id)).map(u=>u.name+' '+u.steps+' '+u.hex+' '+u.box).join(' ; '));
 }}});
