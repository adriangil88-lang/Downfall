// audit64 — ejecutor de mutantes: node mutrun64.js [ids...]  (paralelo MUT_PAR, por defecto 3). Excepción/cuelgue NO cuenta como detectado.
const fs=require('fs');const cp=require('child_process');const M=require('./mutants64');
const src=fs.readFileSync(__dirname+'/engine_pretty.js','utf8');const OUT=__dirname+(process.env.MUT_OUT||'/out/mut64.jsonl');
const PROBES=[ // [nombre, comando, regex del contador de fallos, timeout ms]
 ['cmp','node cmp_reach.js 60',/diffs\s+(\d+)/i,120000],
 ['sup','node supdiff64.js',/DIFFS\s+(\d+)/,120000],
 ['supp','node support64.js',/DIFFS\s+(\d+)/,60000],
 ['fig','node fig64.js',/fallos\s+(\d+)/,60000],
 ['rebase','node rebase64.js',/fallos\s+(\d+)/,60000],
 ['airrange','node airrange64.js',/DIFFS\s+(\d+)/,60000],
 ['ovl','node ovlinit64.js',/fallos\s+(\d+)/,60000],
 ['airdrop','node airdrop64.js',/fallos\s+(\d+)/,60000],
 ['stack','node stack64.js',/fallos\s+(\d+)/,120000],
 ['me','node me64.js',/DIFFS\s+(\d+)/,60000],
 ['advforce','node advforce64.js',/DIFFS\s+(\d+)/,120000],
 ['ovlext','node ovlext64.js',/fallos\s+(\d+)/,60000],
 ['supsyn','node supsyn64.js',/DIFFS\s+(\d+)/,120000],
 ['supp2','node support2_64.js',/DIFFS\s+(\d+)/,120000],
 ['retreat','node retreat64.js 40',/DIFFS\s+(\d+)/,200000],
 ['rebrand','node rebase_rand64.js 60',/DIFFS\s+(\d+)/,200000],
 ['rebforced','node rebase_forced64.js',/DIFFS\s+(\d+)/,120000],
 ['border','node border64.js',/fallos\s+(\d+)/,120000],

].filter(p=>fs.existsSync(p[1].split(' ')[1]));
const EXC=/TypeError|ReferenceError|RangeError|SyntaxError|Cannot read|is not a function|is not defined/;
function run(file,p){return new Promise(res=>{const t0=Date.now();const c=cp.spawn('sh',['-c',p[1]],{cwd:__dirname,env:{...process.env,ENGINE:file}});let o='';
 c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);const to=setTimeout(()=>{c.kill('SIGKILL');res({kind:'HANG',n:null,o:''})},p[3]);
 c.on('close',code=>{clearTimeout(to);const mm=o.match(p[2]);const n=mm?+mm[1]:null;
  if(code!==0||EXC.test(o)||n===null)return res({kind:'EXC',n,o:o.slice(0,200),ms:Date.now()-t0});res({kind:'OK',n,o:'',ms:Date.now()-t0});});});}
(async()=>{fs.mkdirSync('/tmp/mut64',{recursive:true});
 // base
 const base={};for(const p of PROBES){const r=await run(process.env.BASE_ENGINE||__dirname+'/engine_pretty.js',p);base[p[0]]=r;if(r.kind!=='OK')console.log('BASE problema',p[0],r);}
 fs.writeFileSync(__dirname+'/out/mut64_base.json',JSON.stringify(base));
 const ids=process.argv.slice(2);const todo=M.filter(x=>!ids.length||ids.includes(x.id));
 const done=new Set(fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l).id):[]);
 const q=todo.filter(x=>!done.has(x.id));const PAR=+process.env.MUT_PAR||3;
 async function worker(){while(q.length){const x=q.shift();const f='/tmp/mut64/'+x.id+'.js';const c=src.split(x.find).length-1;
   if(c!==1){fs.appendFileSync(OUT,JSON.stringify({id:x.id,desc:x.desc,error:'ancla '+c})+'\n');continue;}
   fs.writeFileSync(f,src.replace(x.find,()=>x.repl));let det=null;const exc=[];const t0=Date.now();
   for(const p of PROBES){const r=await run(f,p);
     if(r.kind==='OK'&&r.n!==base[p[0]].n){det=p[0]+':'+base[p[0]].n+'->'+r.n;break;}
     if(r.kind!=='OK')exc.push(p[0]+':'+r.kind+':'+(r.o||'').replace(/\s+/g,' ').slice(0,80));}
   fs.appendFileSync(OUT,JSON.stringify({id:x.id,desc:x.desc,detected:det,exc,ms:Date.now()-t0})+'\n');fs.unlinkSync(f);}}
 await Promise.all(Array.from({length:PAR},worker));fs.appendFileSync(OUT,JSON.stringify({id:'END'})+'\n');})();
