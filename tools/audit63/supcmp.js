// audit63 — compara el modelo de suministro propio con R.supplied del motor
const {loadDF,mkrng}=require('./lib');const SUP=require('./sup63');
function syncBeach(DF,g){const m=DF.En.getMap(g);m.setBeach(((g.beach&&g.beach.markers)||[]).filter(x=>x.status==='map').map(x=>String(x.hex)));return m;}
function compare(DF,g,opt={}){
  const map=syncBeach(DF,g);const M=SUP.build(DF,g,{beach:!!opt.beach});const out=[];
  for(const u of Object.values(g.units)){
    if(u.removed)continue;if(!u.hex&&!(u.box==='United Kingdom'||u.box==='United States'||u.box==='African Colonies'))continue;
    if(u.hex&&u.hex==='1234'&&false)continue;
    const eo=!!DF.R.supplied(g,map,u,opt.beach?{beach:true}:{});
    const mo=M.badge(u)&&u.hex?true:M.trace(u);
    out.push({u,eo,mo});
  }
  return out;}
module.exports={compare,syncBeach};
if(require.main===module){
  const DF=loadDF();
  for(const sc of ['Campaign','Husky','Overlord']){const g=DF.createGame(sc,5);const r=compare(DF,g);const bad=r.filter(x=>x.eo!==x.mo);console.log(sc,r.length,'diff',bad.length,bad.slice(0,5).map(x=>x.u.name+'@'+(x.u.hex||x.u.box)+' eng='+x.eo+' mod='+x.mo).join('; '));}
}
