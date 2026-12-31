// audit64 — figuras impresas del libro como estados forzados: Recruit (p.25), Mechanize (p.25)
const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const DF=loadDF();
let fails=0,total=0;const chk=(n,got,want)=>{total++;if(got!==want){fails++;console.log('FALLO',n,'obtenido',got,'esperado',want);}};
const types=(DF.geo.unitDefs);
function base(){const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);for(const f of Object.values(g.fleets))f.area='Unused';for(const k in g.cityControl)if(g.cityControl[k]==='AXIS')g.cityControl[k]='AXIS';return g;}
function fleet(g,fac,area){const f=Object.values(g.fleets).find(x=>x.faction===fac&&x.area==='Unused');f.area=area;f.ready=true;f.sunk=false;f.strength=3;return f;}
function pickArm(g,fac,nat,steps){ // unidad blindada (categoría arm) por nación, cara actual blindada
  for(const u of Object.values(g.units)){if(u.hex||u.removed||u.used63||u.faction!==fac||u.nation!==nat)continue;const d=types[u.gpid];
    for(const back of [false,true]){const t=back?d.typeBack:d.typeFront;if(t==='tank'||t==='mechanized'){u.used63=true;u.back=back;u.steps=Math.min(steps,d.maxSteps);return u;}}}
  throw new Error('no arm '+nat);}
// ---- Recruit (Oeste): A = 1 Br leg 2 pasos en 1714; B = 7 US blindada en 1715; motorizada UK en el UK; infantería US 1 paso en reserva
{const g=base();const m0=DF.En.getMap(g);
 fleet(g,'WEST','North Atlantic Ocean');
 const A=Object.values(g.units).find(u=>!u.hex&&!u.used63&&u.faction==='WEST'&&u.nation==='UK'&&/1 Br/.test(u.name));A.used63=true;A.back=false;A.hex='1714';A.box=null;A.steps=2;
 const B=pickArm(g,'WEST','US',3);B.hex='1715';B.box=null;
 const mot=F.pick(DF,g,{faction:'WEST',nation:'UK',type:'motorized',notBadge:true});mot.hex=null;mot.box='United Kingdom';mot.steps=2;
 const us=F.pick(DF,g,{faction:'WEST',nation:'US',type:'leg',notBadge:true});us.hex=null;us.box='Western & OKH Force Pool';us.steps=1;
 F.finish(g);const map=syncBeach(DF,g);
 console.log('A steps/max',A.steps,types[A.gpid].maxSteps,'B',B.steps,types[B.gpid].maxSteps,'mot',mot.steps,types[mot.gpid].maxSteps,types[mot.gpid].typeFront);
 const cand=DF.R.addCandidates(g,map,'WEST','inf',{});
 chk('REC A (leg 1714) elegible',cand.includes(A.id),true);
 chk('REC UK motorizada 2->4 elegible',cand.includes(mot.id),true);
 chk('REC B (blindada) NO elegible',cand.includes(B.id),false);
 const pool=DF.R.forcePoolInfantry(g,'WEST');chk('REC US leg en reserva',pool.includes(us.id),true);
 const ent=DF.R.entryHexes(g,map,us);console.log('entryHexes US',ent.join());chk('REC US entra en área United States',ent.includes('area:United States'),true);
 // sin flota occidental en el Atlántico Norte no puede trazarse el suministro de A
 for(const f of Object.values(g.fleets))if(f.faction==='WEST')f.area='Unused';
 chk('REC A sin flota: no suministrada',DF.R.supplied(g,map,A,{})?1:0,0);
}

// ---- Recruit: aplicar las asignaciones del ejemplo con R.apply (1 + 2 + 1 = 4 pasos)
{const g=base();fleet(g,'WEST','North Atlantic Ocean');
 const A=Object.values(g.units).find(u=>!u.hex&&u.faction==='WEST'&&u.nation==='UK'&&/1 Br/.test(u.name));A.hex='1714';A.box=null;A.back=false;A.steps=2;
 const B=pickArm(g,'WEST','US',3);B.hex='1715';B.box=null;
 const mot=F.pick(DF,g,{faction:'WEST',nation:'UK',type:'motorized',notBadge:true});mot.hex=null;mot.box='United Kingdom';mot.steps=2;
 const us=F.pick(DF,g,{faction:'WEST',nation:'US',type:'leg',notBadge:true});us.hex=null;us.box='Western & OKH Force Pool';us.steps=1;
 F.finish(g);const map=syncBeach(DF,g);
 const cl=()=>{const g2=DF.CL.deserialize(DF.CL.serialize(g));return [g2,syncBeach(DF,g2)];};
 const OK=(asg,left)=>{const [g2,m2]=cl();try{const r=DF.R.apply(g2,m2,{faction:'WEST',kind:'inf',left:left||4,mustMinor:false},asg);return {r,g2};}catch(e){return {err:e.message};}};
 let r=OK([{kind:'enter',id:us.id,hex:'area:United States',steps:1},{kind:'add',id:mot.id},{kind:'add',id:mot.id},{kind:'add',id:A.id}]);
 chk('REC aplicar 1+2+1 sin error',!!r.r,true);if(r.r){chk('REC pasos sobrantes 0',r.r.left,0);chk('REC mot 2->4',r.g2.units[mot.id].steps,4);chk('REC A 2->3',r.g2.units[A.id].steps,3);chk('REC US entra con 1 paso en el área',r.g2.units[us.id].box,'United States');}
 r=OK([{kind:'add',id:B.id}]);chk('REC B blindada rechazada',!!r.err,true);
 r=OK([{kind:'add',id:mot.id},{kind:'add',id:mot.id},{kind:'add',id:mot.id}]);chk('REC mot no pasa de 4 (3er paso rechazado)',!!r.err,true);
 r=OK([{kind:'add',id:A.id},{kind:'add',id:A.id}]);chk('REC A no pasa de 3 (2º paso rechazado)',!!r.err,true);
 r=OK([{kind:'enter',id:us.id,hex:'area:United States',steps:1},{kind:'add',id:mot.id}],1);chk('REC más pasos de los ganados rechazado',!!r.err,true);
}
// ---- Mechanize (Soviet) con ambas unidades en ZOC del Eje: 6/12/63 (3636, leg->mecanizada) y 5 Tk (3637, +1 paso); Eje en 3535 y 3536
{const g=base();for(const k of ['3737','3638'])g.cityControl[k]='SOV';
 const T=DF.geo.unitDefs;
 const inf=Object.values(g.units).find(u=>!u.hex&&u.faction==='SOV'&&u.nation==='SU'&&T[u.gpid].typeFront==='leg'&&T[u.gpid].typeBack==='mechanized'&&!T[u.gpid].supplyFront&&!T[u.gpid].supplyBack&&u.name!==undefined);inf.used63=true;inf.hex='3636';inf.box=null;inf.back=false;inf.steps=Math.min(2,T[inf.gpid].maxSteps);
 const tk=Object.values(g.units).find(u=>!u.hex&&!u.used63&&u.faction==='SOV'&&u.nation==='SU'&&T[u.gpid].typeFront==='motorized'&&!T[u.gpid].supplyFront);tk.used63=true;tk.hex='3637';tk.box=null;tk.back=true;tk.steps=1;
 const x1=F.place(DF,g,'3535',{faction:'OKH',nation:'GE',type:'leg'}),x2=F.place(DF,g,'3536',{faction:'OKH',nation:'GE',type:'leg'});F.finish(g);const map=syncBeach(DF,g);
 console.log('mech infantería',inf.name,'tanque',tk.name,T[tk.gpid].typeFront,T[tk.gpid].maxSteps);
 chk('MECH 3636 en ZOC enemiga',map.hexInZoc('3636',['3535','3536']),true);chk('MECH 3637 en ZOC enemiga',map.hexInZoc('3637',['3535','3536']),true);
 chk('MECH 6/12/63 suministrada pese a ZOC',DF.R.supplied(g,map,inf,{})?1:0,1);chk('MECH 5 Tk suministrada pese a ZOC',DF.R.supplied(g,map,tk,{})?1:0,1);
 const g2=DF.CL.deserialize(DF.CL.serialize(g));const m2=syncBeach(DF,g2);
 let r;try{r=DF.R.apply(g2,m2,{faction:'SOV',kind:'arm',left:2},[{kind:'flip',id:inf.id},{kind:'add',id:tk.id}]);}catch(e){r={err:e.message};}
 chk('MECH aplicar flip+add sin error',!!r.err,false);if(!r.err){chk('MECH 6/12/63 volteada',g2.units[inf.id].back,true);chk('MECH 5 Tk 1->2',g2.units[tk.id].steps,2);chk('MECH pasos sobrantes',r.left,0);}else console.log(r.err);
 // sin tercer paso
 const g3=DF.CL.deserialize(DF.CL.serialize(g));const m3=syncBeach(DF,g3);
 let r3;try{r3=DF.R.apply(g3,m3,{faction:'SOV',kind:'arm',left:2},[{kind:'flip',id:inf.id},{kind:'add',id:tk.id},{kind:'add',id:tk.id}]);}catch(e){r3={err:e.message};}chk('MECH 3 asignaciones con 2 pasos rechazado',!!r3.err,true);
 // la infantería (leg->mecanizada) NO se puede 'añadir paso' con kind arm mientras sea leg
 const g4=DF.CL.deserialize(DF.CL.serialize(g));const m4=syncBeach(DF,g4);let r4;try{r4=DF.R.apply(g4,m4,{faction:'SOV',kind:'arm',left:2},[{kind:'add',id:inf.id}]);}catch(e){r4={err:e.message};}chk('MECH añadir paso blindado a unidad leg rechazado',!!r4.err,true);
}
console.log('FIG64 total',total,'fallos',fails);
