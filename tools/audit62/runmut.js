const {spawnSync}=require('child_process');const fs=require('fs');const M=require('./mutants');
const only=process.argv[2]?process.argv[2].split(','):null;
const parse=(o)=>{const l=o.trim().split('\n').filter(x=>x.startsWith('{')).pop();return l?JSON.parse(l):null;};
function ct(env,seed){const r=spawnSync('node',['cardtest.js'],{env:{...process.env,...env,N:'300',SEED:String(seed),OUT:'/tmp/mm_'+seed+'.json'},encoding:'utf8',timeout:240000,maxBuffer:1<<26});
  if(r.error||r.status!==0)return {err:(r.error&&r.error.code)||('exit'+r.status),tail:(r.stderr||'').slice(-300)};const j=parse(r.stdout);return j?{viol:j.viol,ok:j.counts['CB-PREV-OK'],n:j.counts['CB-PREV']}:{err:'noparse'};}
function game(env,scen,seed,steps){const r=spawnSync('node',['t_ret.js',scen,String(seed),String(steps)],{env:{...process.env,...env},encoding:'utf8',timeout:420000,maxBuffer:1<<26});
  if(r.error||r.status!==0)return {err:(r.error&&r.error.code)||('exit'+r.status),tail:(r.stderr||'').slice(-300)};
  const lines=r.stdout.trim().split('\n');const m=/^\[\s*\]/.test(lines.slice(-1)[0].trim())||lines.slice(-1)[0].trim()==='[]';return {clean:m,out:lines.slice(-12).join('\n').slice(0,600)};}
const base={};
const sig=x=>JSON.stringify(x.viol)+'|'+x.ok+'/'+x.n;
const res=fs.existsSync('out/mut_res.json')?JSON.parse(fs.readFileSync('out/mut_res.json')):{};
for(const s of [62500,62501])base[s]=ct({},s);
console.log('BASE',JSON.stringify(base));
for(const [id,d] of M){if(only&&!only.includes(id))continue;if(res[id]&&res[id].status!=='retry')continue;
  const env={ENGINE:require('path').resolve('mut/'+id+'.js')};const t0=Date.now();let st=null,how='';
  for(const s of [62500,62501]){const x=ct(env,s);if(x.err){st='INVALID';how='cardtest '+x.err+' '+(x.tail||'');break;}if(sig(x)!==sig(base[s])){st='KILLED';how='cardtest seed '+s+' '+sig(x).slice(0,200);break;}}
  if(!st){for(const [sc,sd,n] of [['Campaign',17002,900],['Overlord',17003,700],['Husky',17004,700]]){const g=game(env,sc,sd,n);if(g.err){st='INVALID';how='game '+sc+' '+g.err+' '+(g.tail||'');break;}if(!g.clean){st='KILLED';how='game '+sc+' '+g.out.split('\n').slice(-4).join(' ').slice(0,250);break;}}}
  if(!st){st='SURVIVED';}
  res[id]={desc:d,status:st,how,s:Math.round((Date.now()-t0)/1000)};fs.writeFileSync('out/mut_res.json',JSON.stringify(res,null,1));console.log(id,st,res[id].s+'s',how.slice(0,160));}
