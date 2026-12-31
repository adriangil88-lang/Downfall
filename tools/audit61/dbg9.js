const {loadDF}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');const sup=require('./sup61');
const [,,eng,sc,seed,mode,at,uname]=process.argv;const DF=loadDF(eng);const M=m61.build(DF);sup.make(M);sup.addSea(M,'ideology');const {R,En,CL}=DF;
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+at+1,twin:false,onStep:(g,a,n,res)=>{if(res.steps===+at){
 const u=Object.values(g.units).find(x=>x.name===uname&&x.hex);console.log(u.hex,u.faction,g.weather);
 console.log('mine',JSON.stringify(M.supplySea(g,u,{})),'eng',R.supplied(g,En.getMap(),u,{}));
 const areas=[...new Set(Object.values(g.fleets).filter(f=>f.faction==='WEST'&&f.ready).map(f=>f.area))];console.log('areas con flota oeste',areas.join(' | '));
 for(const a of areas){const c=CL.clone(g);for(const f of Object.values(c.fleets))if(f.area===a&&f.faction==='WEST')f.ready=false;console.log('sin',a,'->',R.supplied(c,En.getMap(),c.units[u.id],{}));}
 const c=CL.clone(g);for(const f of Object.values(c.fleets))if(f.faction==='WEST')f.ready=false;console.log('sin ninguna flota oeste ->',R.supplied(c,En.getMap(),c.units[u.id],{}));

 {const c=CL.clone(g);for(const b of c.beach.markers){if(b.status==='map'){b.status='pool';b.hex=null;}}console.log('sin balizas playa ->',R.supplied(c,En.getMap(),c.units[u.id],{}),JSON.stringify(g.beach.markers.filter(b=>b.status==='map')));}
 {const c=CL.clone(g);const uu=c.units[u.id];console.log('nacion',M.def(u).nation,M.def(u).name);}

 {const byNat={};for(const d of Object.values(DF.geo.unitDefs))if(d.faction==='WEST'&&!byNat[d.nation])byNat[d.nation]=d.gpid;
  for(const [nat,gp] of Object.entries(byNat)){const c=CL.clone(g);c.units[u.id].gpid=gp;console.log('nacion',nat,'en 3212 -> motor',R.supplied(c,En.getMap(),c.units[u.id],{}),'noSea',R.supplied(c,En.getMap(),c.units[u.id],{noSea:true}));}}
 console.log('flotas de otros en NA/NorthSea:',Object.values(g.fleets).filter(f=>/North/.test(f.area)).map(f=>f.faction+':'+f.name+':'+f.area+':'+f.ready).join('; '));
}}});
