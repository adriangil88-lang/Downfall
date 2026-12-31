// audit66 — ejecutor de mutantes sobre engine_pretty.js (v072). Excepción/cuelgue NO cuenta como detección.
const fs=require('fs'),cp=require('child_process');const M=require('./mutants66.json');
const src=fs.readFileSync(__dirname+'/engine_pretty.js','utf8');const OUT=__dirname+'/out/mut66.jsonl';
const A65='/home/claude/work/audit65';
const PROBES={
 ret:[['ret66','node ret66.js 150 66000',__dirname,/DIFFS\s+(\d+)/,120000],['retreat65','DENSE=40 node retreat65.js 120 67600',A65,/DIFFS\s+(\d+)/,500000]],
 ctl:[['ctl66','node ctl66.js 150 66100',__dirname,/DIFFS\s+(\d+)/,60000]],
 sit:[['sitdir66','PER=2 node sitdir66.js Campaign 30001 normal 900',__dirname,/viol\s+(\d+)/,170000]],
 adv:[['adv66','node adv66.js 200 66200',__dirname,/DIFFS\s+(\d+)/,120000]],
 cards:[['cardenum66','node cardenum66.js 1500 66300',__dirname,/DIFFS\s+(\d+)/,120000],['cardsys66','node cardsys66.js',__dirname,null,300000]],
};
const EXC=/TypeError|ReferenceError|RangeError|SyntaxError|Cannot read|is not a function|is not defined|Maximum call stack/;
function run(file,p,cards){return new Promise(res=>{const t0=Date.now();const env={...process.env,ENGINE:file};if(cards){env.CARDS=cards;env.OUT='/tmp/mut66_cs_'+Date.now()+Math.random()+'.json';}
 const c=cp.spawn('sh',['-c',p[1]],{cwd:p[2],env});let o='';c.stdout.on('data',d=>o+=d);c.stderr.on('data',d=>o+=d);
 const to=setTimeout(()=>{c.kill('SIGKILL');res({kind:'HANG',n:null})},p[4]);
 c.on('close',code=>{clearTimeout(to);let n=null;
  if(cards&&p[3]===null){const mm=o.match(/"viol":(\{[^}]*\})/);if(mm){const v=JSON.parse(mm[1]);delete v.REJECT;n=Object.values(v).reduce((a,b)=>a+b,0);}}
  else{const mm=o.match(p[3]);n=mm?+mm[1]:null;}
  if(code!==0||EXC.test(o.replace(/REJECT[^\n]*/g,''))||n===null)return res({kind:'EXC',n,o:o.slice(0,160)});res({kind:'OK',n});});});}
(async()=>{fs.mkdirSync('/tmp/mut66',{recursive:true});
 // referencias: base por sonda (las de cartas dependen del conjunto de cartas)
 const base={};
 async function baseOf(key,p,cards){const k=key+'|'+(cards||'');if(base[k]===undefined){const r=await run(__dirname+'/engine_pretty.js',p,cards);base[k]=r.kind==='OK'?r.n:null;console.log('BASE',k,r.kind,r.n);}return base[k];}
 const ids=process.argv.slice(2);const todo=M.filter(x=>!ids.length||ids.includes(x.id));
 const done=new Set(fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l).id):[]);
 const q=todo.filter(x=>!done.has(x.id));const PAR=+process.env.MUT_PAR||2;
 async function worker(){while(q.length){const x=q.shift();const f='/tmp/mut66/'+x.id+'.js';
  const rx=new RegExp(x.find.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/ /g,'\\s+'));const c=(src.match(new RegExp(rx.source,'g'))||[]).length;
  if(c!==1){fs.appendFileSync(OUT,JSON.stringify({id:x.id,desc:x.desc,error:'ancla '+c})+'\n');continue;}
  fs.writeFileSync(f,src.replace(rx,()=>x.repl));
  const kind=Object.keys(x.probes).find(k=>k!=='cards')||'cards';const list=PROBES[kind];const cards=x.probes.cards;
  const det=[],exc=[],hang=[];const t0=Date.now();
  for(const p of list){const b=await baseOf(p[0],p,cards);const r=await run(f,p,cards);
   if(r.kind==='OK'&&b!==null&&r.n!==b){det.push([p[0],r.n+' vs base '+b]);break;}else if(r.kind==='EXC')exc.push(p[0]);else if(r.kind==='HANG')hang.push(p[0]);}
  const rec={id:x.id,desc:x.desc,detected:det.length>0,by:det,exc,hang,ms:Date.now()-t0};fs.appendFileSync(OUT,JSON.stringify(rec)+'\n');
  console.log(x.id,rec.detected?'DETECTADO '+JSON.stringify(det):'SUPERVIVIENTE'+(exc.length?' exc:'+exc:'')+(hang.length?' hang:'+hang:''),Math.round(rec.ms/1000)+'s');}}
 await Promise.all(Array.from({length:PAR},worker));console.log('MUTDONE');})();
