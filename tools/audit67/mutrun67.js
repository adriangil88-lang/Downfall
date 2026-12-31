// audit67 — ejecutor de mutantes sobre engine_pretty74.js (v074). Excepción/cuelgue NO cuenta como detección.
const fs=require('fs'),cp=require('child_process');const M=require('./mutants67.json');
const src=fs.readFileSync(__dirname+'/engine_pretty74.js','utf8');const OUT=__dirname+'/out/mut67.jsonl';
const D=__dirname;
const PROBES={
 pret:[['t1_pret','node t1_67.js 150 67000 pret',D,/DIFFS\s+(\d+)/,120000]],
 prav:[['t1_prav','node t1_67.js 150 67000 prav',D,/DIFFS\s+(\d+)/,120000]],
 me:[['t1_me','node t1_67.js 150 67000 me',D,/DIFFS\s+(\d+)/,120000]],
 beach:[['t1_beach','node t1_67.js 150 67000 beach',D,/DIFFS\s+(\d+)/,120000]],
 react:[['react67','node react67.js 2',D,/VIOL\s+(\d+)/,400000]],
 s18:[['s18_67','node s18_67.js 60',D,/DIFFS\s+(\d+)/,200000]],
 vl:[['vl_none','node vlasov67.js 10',D,/DIFFS\s+(\d+)/,200000],['vl_both','KM=1 node vlasov67.js 10',D,/DIFFS\s+(\d+)/,200000],['vl_kiev','KM=3230 node vlasov67.js 10',D,/DIFFS\s+(\d+)/,200000],['vl_minsk','KM=3528 node vlasov67.js 10',D,/DIFFS\s+(\d+)/,200000]],
 cards:[['cardenum66','READ=text node cardenum66.js 1500 66300',D,/DIFFS\s+(\d+)/,200000]],
 fate:[['fate67','node fate67.js 1',D,/VIOL\s+(\d+)/,700000]],
 strait:[['strait67','node strait67.js',D,/DIFFS\s+(\d+)/,60000]],
};
const EXC=/TypeError|ReferenceError|RangeError|SyntaxError|Cannot read|is not a function|is not defined|Maximum call stack/;
const bases={};
function run(file,p){return new Promise(res=>{const t0=Date.now();const env={...process.env,ENGINE:file};
 const c=cp.spawn('sh',['-c',p[1]],{cwd:p[2],env});let o='';c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);
 const to=setTimeout(()=>{c.kill('SIGKILL');res({kind:'HANG',n:null})},p[4]);
 c.on('close',code=>{clearTimeout(to);const mm=o.match(p[3]);const n=mm?+mm[1]:null;
  if(code!==0||EXC.test(o.replace(/REJECT[^\n]*/g,''))||n===null)return res({kind:'EXC',n,o:o.slice(0,200)});res({kind:'OK',n});});});}
async function baseOf(p){if(!(p[0] in bases))bases[p[0]]=(await run(D+'/engine_v074.js',p)).n;return bases[p[0]];}
(async()=>{
 const ids=process.argv.slice(2);const todo=M.filter(x=>!ids.length||ids.includes(x.id));
 const done=new Set(fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l).id):[]);
 const q=todo.filter(x=>!done.has(x.id));const PAR=+process.env.MUT_PAR||2;fs.mkdirSync('/tmp/mut67',{recursive:true});
 async function worker(){while(q.length){const x=q.shift();const f='/tmp/mut67/'+x.id+'.js';
  const rx=new RegExp(x.find.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,'\\s+'));const c=(src.match(new RegExp(rx.source,'g'))||[]).length;
  if(c!==1){fs.appendFileSync(OUT,JSON.stringify({id:x.id,desc:x.desc,error:'ancla '+c})+'\n');continue;}
  let out=src.replace(rx,()=>x.repl);let bad=false;for(const [ef,er] of (x.extra||[])){const r2=new RegExp(ef.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,'\\s+'));if((out.match(new RegExp(r2.source,'g'))||[]).length!==1){bad=true;break;}out=out.replace(r2,()=>er);}if(bad){fs.appendFileSync(OUT,JSON.stringify({id:x.id,desc:x.desc,error:'ancla extra'})+'\n');continue;}fs.writeFileSync(f,out);
  const det=[],exc=[],hang=[];const t0=Date.now();
  for(const p of PROBES[x.probe]){const b=await baseOf(p);const r=await run(f,p);
   if(r.kind==='OK'&&b!==null&&r.n!==b){det.push([p[0],r.n+' vs base '+b]);break;}else if(r.kind==='EXC')exc.push([p[0],r.o]);else if(r.kind==='HANG')hang.push(p[0]);}
  const rec={id:x.id,desc:x.desc,probe:x.probe,detected:det.length>0,by:det,exc,hang,ms:Date.now()-t0};fs.appendFileSync(OUT,JSON.stringify(rec)+'\n');
  console.log(x.id,rec.detected?'DETECTADO '+JSON.stringify(det):'SUPERVIVIENTE'+(exc.length?' exc:'+JSON.stringify(exc).slice(0,150):'')+(hang.length?' hang:'+hang:''),Math.round(rec.ms/1000)+'s');}}
 await Promise.all(Array.from({length:PAR},worker));console.log('MUTDONE');})();
