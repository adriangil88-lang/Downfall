// Segunda pasada para supervivientes: pruebas dirigidas por categoría + partidas largas monitorizadas.
const {spawnSync}=require('child_process');const fs=require('fs');const path=require('path');
const res=JSON.parse(fs.readFileSync('out/mut_res.json'));const only=process.argv[2]?process.argv[2].split(','):null;
const run=(cmd,args,env,to)=>{const r=spawnSync('node',[cmd,...args],{env:{...process.env,...env},encoding:'utf8',timeout:to||600000,maxBuffer:1<<26});return {st:r.status,err:r.error&&r.error.code,out:(r.stdout||'')+(r.stderr||'')};};
const out=fs.existsSync('out/deep_res.json')?JSON.parse(fs.readFileSync('out/deep_res.json')):{};
const cat={M36:'a11',M37:'a11',M59:'a11',M60:'a11',M46:'e9',M47:'e9',M49:'ev',M50:'ev'};
for(const id of Object.keys(res)){if(res[id].status!=='SURVIVED')continue;if(only&&!only.includes(id))continue;if(out[id]&&out[id].status)continue;
  const env={ENGINE:path.resolve('mut/'+id+'.js')};let st='SURVIVED',how='';const t0=Date.now();
  const tests=[];
  if(cat[id]==='a11')tests.push(['a11test.js',[],{N:'500',SEED:'62113'},x=>/"viol":\{\}/.test(x)&&/"ex":\[\]/.test(x)]);
  if(cat[id]==='e9')tests.push(['e9quick.js',['62444','25'],{},x=>/"viol":\{\}/.test(x)]);
  if(cat[id]==='ev')tests.push(['evforce.js',[],{},x=>/malos 0/.test(x)]);
  for(const [sc,sd,n] of [['Overlord',17003,2500],['Husky',17004,2500],['Campaign',17002,2400]])tests.push(['t_ret.js',[sc,String(sd),String(n)],{},x=>/\n\[\]\s*$/.test(x)||/^\[\]\s*$/.test(x.trim().split('\n').slice(-1)[0])]);
  for(const [f,a,e,okf] of tests){const r=run(f,a,{...env,...e});if(r.err||(r.st!==0)){st='INVALID';how=f+' '+(r.err||'exit'+r.st)+' '+r.out.slice(-200);break;}if(!okf(r.out)){st='KILLED';how=f+' '+a.join(' ')+' :: '+r.out.trim().split('\n').slice(-3).join(' ').slice(0,260);break;}}
  out[id]={status:st,how,s:Math.round((Date.now()-t0)/1000)};fs.writeFileSync('out/deep_res.json',JSON.stringify(out,null,1));console.log(id,st,out[id].s+'s',how.slice(0,150));}
