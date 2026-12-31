// audit63 — Reserva blindada occidental (7.7.3): «assign one or both gained armored steps to the WAR. For each step so assigned, advance the WAR marker one space
// away from “0” ... but not beyond the “10” space. ... spend available armored steps from the WAR as if gained in the Mechanize order. For each step spent from the reserve,
// move the WAR marker one space toward “0”... When the marker is on “0”, the WAR holds no steps.» Sólo el Occidente.
const {loadDF}=require('./lib');const {syncBeach}=require('./supcmp');const RM=require('./rec63');const DF=loadDF();
let fails=0,total=0;const chk=(n,g,w,x)=>{total++;if(g!==w){fails++;console.log('FALLO',n,'obtenido',g,'esperado',w,x||'');}};
function mk(fac,war){const g=DF.createGame('Campaign',7);g.war=war;g.cityControl['1234']='WEST';for(const f of Object.values(g.fleets))if(f.faction!=='WEST')f.area='Unused';const map=syncBeach(DF,g);
  g.phase='perform';g.active=fac;g.current={order:'mechanize',box:null,faction:fac};
  const cands=DF.R.addCandidates(g,map,fac,'arm');g.pending={type:'mechanize',faction:fac,kind:'arm',n:2,war:fac==='WEST'?g.war:0,addCandidates:cands,info:''};return {g,map,cands};}
function dec(fac,war,d,expectOK){const {g,cands}=mk(fac,war);const g2=DF.CL.deserialize(DF.CL.serialize(g));
  if(d.assignIdx!==undefined)d.assign=cands.slice(0,d.assignIdx).map(id=>({id,kind:'add'}));
  try{DF.En.step(g2,{t:'decide',d});return {ok:true,g:g2};}catch(e){return {ok:false,msg:e.message};}}
for(const [war,toWar,fromWar,assignN,okWant,warAfter] of [
  [1,2,0,0,true,3],[1,1,0,1,true,2],[9,2,0,0,true,10],[10,2,0,0,true,10],[0,0,1,0,false,null],[3,0,2,3,true,1],[3,0,3,5,true,0],[3,0,4,0,false,null],[0,1,1,0,false,null],[5,3,0,0,false,null],[5,0,0,2,true,5],[5,1,1,2,true,5]]){
  const r=dec('WEST',war,{toWar,fromWar,assign:[],assignIdx:assignN},okWant);
  chk(`WAR war=${war} toWar=${toWar} fromWar=${fromWar} asig=${assignN}: aceptada`,r.ok,okWant,r.msg);
  if(r.ok&&warAfter!==null)chk(`WAR war=${war} toWar=${toWar} fromWar=${fromWar}: marcador final`,r.g.war,warAfter);}
// los demás no usan la reserva
for(const f of ['SOV','OKH','OKW']){const r=dec(f,3,{toWar:1,fromWar:0,assign:[]},false);chk('WAR '+f+' no puede usar la reserva',r.ok,false,r.msg);}
console.log('WAR: comprobaciones',total,'fallos',fails);
