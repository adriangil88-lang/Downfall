const {loadDF}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');const sup=require('./sup61');
const [,,eng,sc,seed,mode,at]=process.argv;const DF=loadDF(eng);const M=m61.build(DF);sup.make(M);const {R,En,CL}=DF;
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+at+1,twin:false,onStep:(g,a,n,res)=>{if(res.steps===+at){
 const u=Object.values(g.units).find(u=>u.name==='OKW 15');const ctl=M.controlMap(g);const ez=M.ezoc(g,'A');
 const r=M.supplyLand(g,u,{ctl});
 for(const st of r.path){const h=st.split('#')[0];console.log(h,M.hex(h).terrain,ctl[h],ez.has(h)?'EZOC':'',M.at(g,h).map(x=>x.faction+':'+x.name).join(','),g.cityControl[h]||'');}
 // probar: eliminar progresivamente? 
 const eg=En.getMap();
 console.log('eng ctl?');
}}});
