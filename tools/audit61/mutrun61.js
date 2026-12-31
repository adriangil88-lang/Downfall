const fs=require('fs');const path=require('path');const {M,make}=require('./mut61');const {run}=require('./battery61');
const [,,from,to,tag]=process.argv;const outF=path.join(__dirname,'out/mutres_'+tag+'.json');
const res=fs.existsSync(outF)?JSON.parse(fs.readFileSync(outF)):{};
fs.mkdirSync(path.join(__dirname,'out/mut'),{recursive:true});
for(let i=+from;i<+to&&i<M.length;i++){const id=M[i][0];if(res[id])continue;
  const mk=make(i,path.join(__dirname,'out/mut'));if(mk.error){res[id]={error:mk.error};continue;}
  const t=Date.now();let r;try{r=run(mk.file,{budgetMs:150000});}catch(e){r={viol:[],exc:['THROW '+e.message.slice(0,100)]};}
  res[id]={rule:M[i][1],detected:r.viol.length>0,viol:r.viol.slice(0,3),exc:r.exc.slice(0,3),timeout:r.timeout,steps:r.steps,ms:Date.now()-t};
  fs.writeFileSync(outF,JSON.stringify(res,null,1));console.log(id,res[id].detected?'DETECTADO '+res[id].viol[0].id:'sobrevive'+(r.exc.length?' (exc '+r.exc[0]+')':''),r.steps,Date.now()-t,'ms');}
