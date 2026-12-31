const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();const {CL}=DF;let done=false;
runGame(DF,{scenario:'Husky',seed:17032,mode:'normal',twin:false,maxSteps:2500,monitors:[{before:(g,a)=>{if(!done&&g.phase==='events'&&g.events.pending==='E9'){done=true;require('fs').writeFileSync('out/e9/e9_husky.json',CL.serialize(g));}}}]});
console.log('saved',done);
