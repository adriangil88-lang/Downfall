// audit64 — monitor de partidas Overlord: cobro de iniciativa por p2p en Báltico/Negro (rb 14) y retirada de flotas OKH.
const SEAS=['Baltic Sea','Black Sea'];
module.exports.make=function(DF){
  const M={viol:[],counts:{p2p:0,paidOKH:0,paidSOV:0,freeSOV:0,removalsBalt:0,removalsBlack:0},pre:null,baltGone:false,blackGone:false,mism:{}};
  const okhFleet=(g,sea)=>Object.values(g.fleets).some(f=>f.faction==='OKH'&&f.area===sea&&!f.removed&&!f.sunk);
  M.before=(g,a)=>{M.pre={Baltic:okhFleet(g,'Baltic Sea'),Black:okhFleet(g,'Black Sea')};};
  M.after=(g,a,nots,res)=>{
    for(const n of nots){
      if(n.type==='p2p_move'){const u=g.units[n.ids[0]];const sea=(n.path||[]).filter(p=>SEAS.includes(String(p).replace('sea:','')));
        const F=u&&u.faction;if(!sea.length)continue;M.counts.p2p++;
        // expected
        let want=0;if(F==='OKH')want=1;else if(F==='SOV')want=sea.some(s=>M.pre[s==='Baltic Sea'?'Baltic':'Black'])?1:0;else if(F==='OKW')M.viol.push({r:'OVL-OKW-P2P',F,path:n.path});else if(F==='WEST')M.viol.push({r:'OVL-WEST-P2P',path:n.path});
        const paid=nots.filter(x=>x.type==='initiative'&&/B.ltico\/Negro/.test(x.why||'')&&x.faction===F).reduce((s,x)=>s+x.amount,0);
        if(paid!==want)M.viol.push({r:'OVL-P2P-INI',F,want,paid,path:n.path,step:res.steps});
        if(F==='OKH')M.counts.paidOKH++;else if(want)M.counts.paidSOV++;else M.counts.freeSOV++;}}
    // retirada de flotas OKH
    if(g.scenario==='Overlord'){
      if(!M.baltGone&&g.cityControl['3624']!=='AXIS')M.baltGone=true;
      const ro=Object.values(g.units).some(u=>!u.removed&&u.nation==='RO'&&(u.hex||/Force Pool/.test(u.box||'')));
      if(!M.blackGone&&!ro)M.blackGone=true;
      if(!g.pending){const bp=okhFleet(g,'Baltic Sea'),kp=okhFleet(g,'Black Sea');
        if(bp===M.baltGone)M.mism.baltic=(M.mism.baltic||0)+1;if(kp===M.blackGone)M.mism.black=(M.mism.black||0)+1;}}
  };
  return M;};
