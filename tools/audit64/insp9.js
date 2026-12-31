const {loadDF}=require('./lib');const DF=loadDF();const g=DF.createGame('Campaign',1);const T=DF.geo.unitDefs;
const c={};for(const u of Object.values(g.units)){const d=T[u.gpid];if(u.faction==='WEST')c[u.nation+' '+d.typeFront+'/'+d.typeBack+' max'+d.maxSteps+(d.supplyFront?' badge':'')]=(c[u.nation+' '+d.typeFront+'/'+d.typeBack+' max'+d.maxSteps+(d.supplyFront?' badge':'')]||0)+1;}
console.log(c);
const s={};for(const u of Object.values(g.units)){const d=T[u.gpid];if(u.faction==='SOV'){const k=d.typeFront+'/'+d.typeBack+' max'+d.maxSteps;s[k]=(s[k]||0)+1;}}console.log(s);
