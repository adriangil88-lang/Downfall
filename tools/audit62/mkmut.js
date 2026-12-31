const fs=require('fs');const src=fs.readFileSync('/home/claude/work/rel/Downfall_digital/engine.js','utf8');
const M=require('./mutants');let bad=0;
for(const [id,d,f,r] of M){const n=src.split(f).length-1;if(n<1){console.log('NO MATCH',id,d);bad++;continue;}
 fs.writeFileSync('mut/'+id+'.js',src.replace(f,()=>r));if(n>1)console.log('multi',id,n);}
console.log(M.length,'mutantes, sin coincidencia',bad);
