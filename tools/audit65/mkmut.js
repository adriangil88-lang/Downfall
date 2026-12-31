const M=require('./mutants64');const fs=require('fs');const s=fs.readFileSync(__dirname+'/engine_pretty.js','utf8');
for(const id of process.argv.slice(2)){const x=M.find(y=>y.id===id);if(!x){console.log('?',id);continue;}fs.writeFileSync('/tmp/'+id+'.js',s.replace(x.find,()=>x.repl));}
