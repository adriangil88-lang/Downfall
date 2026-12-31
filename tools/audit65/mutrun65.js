// audit65 — ejecutor de mutantes sobre copia de engine_pretty.js. Excepción/cuelgue NO cuenta como detectado.
// node mutrun65.js [ids...]   (MUT_PAR paralelo, por defecto 2; MUT_ALL=1 ejecuta todas las sondas aunque ya haya detección)
const fs=require('fs');const cp=require('child_process');const M=require('./mutants65');
const src=fs.readFileSync(__dirname+'/engine_pretty.js','utf8');const OUT=__dirname+'/out/mut65.jsonl';
const PROBES=[ // [nombre, comando, regex del contador de fallos, timeout ms]
 ['pdm','node pdm65.js',/fallos\s+(\d+)/,30000],
 ['wx','node wx65.js',/fallos\s+(\d+)/,30000],
 ['t8tie','node t8tie65.js',/fallos\s+(\d+)/,30000],
 ['stack','node stack65.js 40',/fallos\s+(\d+)/,60000],
 ['aph','node aph65.js 60 65100',/DIFFS\s+(\d+)/,90000],
 ['retreat','DENSE=40 node retreat65.js 100 67600',/DIFFS\s+(\d+)/,400000],
 ['srcflag','node srcflag65.js',/fallos\s+(\d+)/,120000],
 ['areas','node areas65.js',/fallos\s+(\d+)/,30000],
 ['vp','node vpsync65.js',/fallos\s+(\d+)/,90000],
 ['sup61','node sup61_65.js',/motor==LIT\s+(\d+)/,60000,'sup61'],
 ['supfull','node supfull65.js',/DIFFS\s+(\d+)/,90000],
 ['ev','node evend65.js',/fallos\s+(\d+)/,180000],
 ['game','node game_mut65.js',/fallos\s+(\d+)/,240000],
 ['ord','node game_ord65.js Overlord 20001 normal',/viol (\d+)/,240000],
];
const EXC=/TypeError|ReferenceError|RangeError|SyntaxError|Cannot read|is not a function|is not defined|Maximum call stack/;
function run(file,p){return new Promise(res=>{const t0=Date.now();const c=cp.spawn('sh',['-c',p[1]],{cwd:__dirname,env:{...process.env,ENGINE:file}});let o='';
 c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);const to=setTimeout(()=>{c.kill('SIGKILL');res({kind:'HANG',n:null,o:'',ms:Date.now()-t0})},p[3]);
 c.on('close',code=>{clearTimeout(to);const mm=o.match(p[2]);let n=mm?+mm[1]:null;if(p[4]==='sup61'&&n!==null)n=Math.abs(61-n);
  if(code!==0||EXC.test(o)||n===null)return res({kind:'EXC',n,o:o.slice(0,200),ms:Date.now()-t0});res({kind:'OK',n,o:'',ms:Date.now()-t0});});});}
(async()=>{fs.mkdirSync('/tmp/mut65',{recursive:true});fs.mkdirSync(__dirname+'/out',{recursive:true});
 const base={};for(const p of PROBES){const r=await run(__dirname+'/engine_pretty.js',p);base[p[0]]=r;console.log('BASE',p[0],r.kind,r.n,r.ms+'ms');}
 fs.writeFileSync(__dirname+'/out/mut65_base.json',JSON.stringify(base));
 if(Object.values(base).some(b=>b.kind!=='OK'||b.n!==0)){console.log('BASE no limpia: abortar');process.exit(1);}
 const ids=process.argv.slice(2);const todo=M.filter(x=>!ids.length||ids.includes(x.id));
 const done=new Set(fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l).id):[]);
 const q=todo.filter(x=>!done.has(x.id));const PAR=+process.env.MUT_PAR||2;
 async function worker(){while(q.length){const x=q.shift();const f='/tmp/mut65/'+x.id+'.js';
   const c=x.rx?(src.match(new RegExp(x.find.source,'g'))||[]).length:src.split(x.find).length-1;
   if(c!==1){fs.appendFileSync(OUT,JSON.stringify({id:x.id,desc:x.desc,error:'ancla '+c})+'\n');continue;}
   fs.writeFileSync(f,src.replace(x.find,()=>x.repl));const det=[],exc=[],hang=[];const t0=Date.now();
   for(const p of PROBES){const r=await run(f,p);if(r.kind==='OK'&&r.n>0){det.push([p[0],r.n]);if(!process.env.MUT_ALL)break;}else if(r.kind==='EXC')exc.push(p[0]);else if(r.kind==='HANG')hang.push(p[0]);}
   const rec={id:x.id,desc:x.desc,detected:det.length>0,by:det,exc,hang,ms:Date.now()-t0};fs.appendFileSync(OUT,JSON.stringify(rec)+'\n');
   console.log(x.id,rec.detected?'DETECTADO '+JSON.stringify(det):'SUPERVIVIENTE'+(exc.length?' exc:'+exc:'')+(hang.length?' hang:'+hang:''),Math.round(rec.ms/1000)+'s');}}
 await Promise.all(Array.from({length:PAR},worker));console.log('MUTDONE');})();
