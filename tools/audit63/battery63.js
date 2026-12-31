// audit63 — batería de detección para mutantes: ejecuta los oráculos propios con ENGINE=<archivo> y devuelve una firma por componente.
const {spawn}=require('child_process');const path=require('path');
const COMP=[
 ['ex_supply','node ex_supply.js',60],['ex_misc','node ex_misc.js',60],['war63','node war63.js',60],['a11f63','node a11f63.js',150],['m39','node m39f63.js',90],['data','node data63.js',30],['extra','node extra63.js',60],
 ['guard','node guard63.js Campaign 1 6 2 /tmp/_g_$$.json',120],['guardH','node guard63.js Husky 1 5 2 /tmp/_gh_$$.json',120],
 ['rec','node rectest.js Campaign 1 6 2 /tmp/_r_$$.json',150],['recO','node rectest.js Overlord 1 5 2 /tmp/_ro_$$.json',150],['recH','node rectest.js Husky 1 5 2 /tmp/_rh_$$.json',150],
 ['supC','node supfuzz.js Campaign 1 8 3 /tmp/_sc_$$.json',150],['supH','node supfuzz.js Husky 1 6 3 /tmp/_sh_$$.json',150],['supO','node supfuzz.js Overlord 1 6 3 /tmp/_so_$$.json',150],
];
function sig(out){const m=[];let x;
 if(x=out.match(/fallos (\d+)/))m.push('fallos'+x[1]);
 if(x=out.match(/"bad":(\d+)/))m.push('bad'+x[1]);
 if(x=out.match(/diffs (\{[^\n]*\}|\d+)/))m.push('diffs'+x[1].replace(/\s/g,'').slice(0,200));
 return m.join('|');}
function runOne(name,cmd,tmo,engine){return new Promise(res=>{const env={...process.env,ENGINE:engine,CORPUS:path.resolve(__dirname,'out/corpus')};
  const p=spawn('bash',['-c',cmd],{cwd:__dirname,env});let o='';p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>o+=d.toString().slice(0,2000));
  const t=setTimeout(()=>{p.kill('SIGKILL');res({name,kind:'HANG',sig:'HANG'});},tmo*1000);
  p.on('close',code=>{clearTimeout(t);const s=sig(o);if(!s||/^Error|\bError:/m.test(o)&&!s)res({name,kind:'EXC',sig:'EXC:'+(o.match(/Error: [^\n]{0,100}/)||[''])[0]});else res({name,kind:'OK',sig:s});});});}
async function battery(engine,only){const rs=await Promise.all(COMP.filter(c=>!only||only.includes(c[0])).map(c=>runOne(c[0],c[1],c[2],engine)));const o={};for(const r of rs)o[r.name]=r;return o;}
module.exports={battery,COMP};
if(require.main===module){battery(process.argv[2]||path.resolve(__dirname,'engine_pretty.js')).then(o=>{console.log(JSON.stringify(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.sig])),null,1));});}
