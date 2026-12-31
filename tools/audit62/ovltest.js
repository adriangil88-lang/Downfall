// Overlord rb 14: «Baltic Sea and Black Sea. The Soviet and OKH factions may conduct port-to-port moves and trace supply to ports on these sea areas, spending one extra initiative for each such instance.»
// «Soviet Control. Upon removal of an OKH fleet ... only the Soviet player may conduct p2p ... and does not spend extra initiative.»
const {loadDF,mkrng}=require('./lib');const {runGame}=require('./h61');const {build}=require('./geom');
const DF=loadDF();const G=build(DF);const {En,CL,PM}=DF;const map=En.getMap();const rng=mkrng(+process.argv[3]||62333);
const out={checked:0,byKey:{},viol:{},ex:[]};
const bad=(k,m)=>{out.viol[k]=(out.viol[k]||0)+1;if(out.ex.length<8)out.ex.push(k+': '+m);};
const pos=(g,f)=>g.init.markers[f].pos+91*g.init.markers[f].circ;
const BS=new Set(['Baltic Sea','Black Sea']);
const seed=+process.argv[2]||17021;
runGame(DF,{scenario:'Overlord',seed,mode:process.argv[4]||'normal',twin:false,maxSteps:+process.argv[5]||2500,onStep:(g,a)=>{
  const p=g.pending;if(!p||p.type!=='redeploy'||!g.perf||!g.perf.naval)return;
  const F=g.perf.F;const o=PM.options(g,map);
  for(const grp of o.groups){const ds=PM.p2pDestinations(g,map,grp.ids)||[];
    for(const d of ds){if(out.checked>400)return;if(rng()>0.4)continue;
      const dh=d.to;if(Object.values(g.partisans||{}).some(q=>q.hex===dh))continue;
      const seas=d.path.filter(s=>BS.has(s));
      const c=CL.deserialize(CL.serialize(g));const before=pos(c,F);const ok=(()=>{try{c.notices=[];En.step(c,{t:'decide',d:{kind:'p2p',ids:grp.ids,to:dh}});return true;}catch(e){bad('REJECT-OFFERED',F+' '+dh+' '+e.message);return false;}})();
      if(!ok)continue;const delta=pos(c,F)-before;out.checked++;
      let exp=0;
      if(seas.length){if(F==='OKH')exp=1;else if(F==='SOV'){const okhFleet=Object.values(g.fleets).some(x=>x.faction==='OKH'&&seas.includes(x.area)&&x.ready&&!x.removed);exp=okhFleet?1:0;}
        else if(F==='OKW')bad('OKW-ALLOWED','OKW p2p por '+seas+' ofrecido (rb 14: solo SOV/OKH)');}
      const key=F+':'+(seas.length?seas.join('+'):'otro')+':exp'+exp+':got'+delta;out.byKey[key]=(out.byKey[key]||0)+1;
      if(delta!==exp)bad('OVL-INIT',key+' to '+dh+' path '+d.path);}
    }}});
console.log(JSON.stringify(out).slice(0,2500));
