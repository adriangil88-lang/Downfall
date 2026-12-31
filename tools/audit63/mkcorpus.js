const {loadDF}=require('./lib');const {runGame}=require('./h61');const fs=require('fs');const DF=loadDF();
for(const [sc,seed] of [['Campaign',18401],['Husky',18402],['Overlord',18403]]){const out=[];let k=0;const N=14,M=sc==='Campaign'?2600:1900;
 runGame(DF,{scenario:sc,seed,mode:'normal',maxSteps:M,twin:false,onStep:(g)=>{k++;if(k%Math.floor(M/N)===0)out.push(DF.CL.serialize(g));}});
 fs.writeFileSync('out/corpus_'+sc+'.json',JSON.stringify(out));console.log(sc,out.length);}
