const fs=require('fs');const path=require('path');const {battery}=require('./battery63');const M=require('./mutants63');
const src=fs.readFileSync(__dirname+'/engine_pretty.js','utf8');const OUT=__dirname+'/out/mut.jsonl';
const done=new Set(fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l).id):[]);
const base=JSON.parse(fs.readFileSync(__dirname+'/out/baseline_stage.json'));
const STAGES=[['data','ex_supply','ex_misc','war63','m39'],['guard','a11f63','rec'],['supC','supH','supO','recO','recH','guardH']];
(async()=>{fs.mkdirSync('/tmp/mut',{recursive:true});
 for(const x of M){if(done.has(x.id))continue;const f='/tmp/mut/'+x.id+'.js';fs.writeFileSync(f,src.replace(x.find,()=>x.repl));
  let det=null,exc=[],t=Date.now();
  for(const st of STAGES){const o=await battery(f,st);
   for(const k of st){const r=o[k];if(r.kind==='OK'&&r.sig!==base[k]){det=k+':'+r.sig.slice(0,80);break;}if(r.kind!=='OK')exc.push(k+':'+r.sig.slice(0,60));}
   if(det)break;}
  fs.appendFileSync(OUT,JSON.stringify({id:x.id,desc:x.desc,detected:det,exc,ms:Date.now()-t})+'\n');fs.unlinkSync(f);}
 fs.appendFileSync(OUT,JSON.stringify({id:'END'})+'\n');})();
