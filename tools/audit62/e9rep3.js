const {loadDF}=require('./lib');const {makePlayer}=require('./players61');const DF=loadDF(process.env.ENGINE);const {CL,En,R}=DF;
const g=CL.deserialize(require('fs').readFileSync('out/e9/e9_fail_pre.json','utf8'));const map=En.getMap();
const u=Object.values(g.units).find(x=>x.name==='OKH 9');console.log('pre iso',u.iso,'sup',JSON.stringify(R.supplied(g,map,u,{})).slice(0,100));
const isoCount={};for(const x of Object.values(g.units))if(x.hex)isoCount[x.iso||0]=(isoCount[x.iso||0]||0)+1;console.log(isoCount);
// quita marcadores del resto: ¿cambia el suministro?
const g2=CL.deserialize(CL.serialize(g));for(const x of Object.values(g2.units))if(x.id!==u.id)x.iso=0;const u2=g2.units[u.id];console.log('others iso0 -> sup',JSON.stringify(R.supplied(g2,map,u2,{})).slice(0,100));
const g3=CL.deserialize(CL.serialize(g));for(const x of Object.values(g3.units))if(x.id!==u.id)x.iso=3;console.log('others iso3 -> sup',JSON.stringify(R.supplied(g3,map,g3.units[u.id],{})).slice(0,100));
