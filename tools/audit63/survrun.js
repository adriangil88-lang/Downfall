// reejecuta supervivientes con sondas adicionales (extra, seafuzz, extra2)
const fs=require('fs');const {spawn}=require('child_process');const M=require('./mutants63');const src=fs.readFileSync('engine_pretty.js','utf8');
const probes=process.argv.slice(3);const ids=process.argv[2].split(',');
const run=(cmd,eng)=>new Promise(r=>{const p=spawn('bash',['-c',cmd],{env:{...process.env,ENGINE:eng,CORPUS:process.cwd()+'/out/corpus'}});let o='';p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>o+=d);const t=setTimeout(()=>p.kill('SIGKILL'),100000);p.on('close',()=>{clearTimeout(t);r(o)});});
(async()=>{for(const id of ids){const x=M.find(y=>y.id===id);const f='/tmp/mut/'+id+'.js';fs.mkdirSync('/tmp/mut',{recursive:true});fs.writeFileSync(f,src.replace(x.find,()=>x.repl));
 for(const pr of probes){const o=await run(pr,f);const m=o.match(/(fallos \d+|diffs \d+|diffs\{[^\n]*\})/);const sig=m?m[0]:'EXC '+(o.match(/Error: [^\n]{0,80}/)||[''])[0];
  fs.appendFileSync('out/mut2.jsonl',JSON.stringify({id,probe:pr,sig})+'\n');console.log(id,pr,sig);}fs.unlinkSync(f);}})();
