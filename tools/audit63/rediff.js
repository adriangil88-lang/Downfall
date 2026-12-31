const fs=require('fs');const {loadDF}=require('./lib');const SUP=require('./sup63');const {syncBeach}=require('./supcmp');
const DF=loadDF();
for(const f of process.argv.slice(2)){const r=JSON.parse(fs.readFileSync(f));let still=0,gone=0;const kinds={};
 for(const d of r.diffs){const g=DF.CL.deserialize(d.state);g.cityControl['1234']='WEST';const map=syncBeach(DF,g);const M=SUP.build(DF,g,{beach:d.beach});
  const u=Object.values(g.units).find(x=>x.name===d.u&&(x.hex||x.box)===d.hex);const eo=!!DF.R.supplied(g,map,u,d.beach?{beach:true}:{});const mo=M.badge(u)&&u.hex?true:M.trace(u);
  if(eo!==mo){still++;const k=d.scenario+':'+d.faction+':'+d.nation+':eng='+eo;(kinds[k]=kinds[k]||[]).push(d.u+'@'+d.hex);}else gone++;}
 console.log(f,'persisten',still,'resueltos',gone,JSON.stringify(Object.fromEntries(Object.entries(kinds).map(([k,v])=>[k,v.slice(0,3)]))));}
