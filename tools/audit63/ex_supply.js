// audit63 — Ejemplos impresos de Suministro 1 y 2 (rb p.35) como estados forzados. Esperado = texto impreso.
const {loadDF}=require('./lib');const SUP=require('./sup63');const F=require('./forced');const {syncBeach}=require('./supcmp');
const DF=loadDF();let fails=0,total=0;
function chk(name,got,want,extra){total++;if(got!==want){fails++;console.log('FALLO',name,'obtenido',got,'esperado',want,extra||'');}}
// ---------- Ejemplo 1
for(const weather of ['fair','snow']){
  const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.weather=weather;
  // control: Minsk y Kursk soviéticos (banderas rojas en la figura); el resto de ciudades como en el arranque de Campaña, excepto Smolensk/Bryansk/Orel (detrás de la línea roja): soviéticas
  g.cityControl['3528']='SOV';g.cityControl['3433']='SOV';
  const ax=(h,t)=>F.place(DF,g,h,{faction:'OKH',nation:'GE',type:t});
  const so=(h,t)=>F.place(DF,g,h,{faction:'SOV',nation:'SU',type:t});
  const U={};
  U.A=ax('3729','motorized');U.B=ax('3728','leg');U.C=ax('3628','leg');U.D=ax('3529','leg');U.E=ax('3430','leg');U.F=ax('3329','leg');U.G=ax('3328','motorized');
  U.T=so('3528','motorized');U.U=so('3630','shock');U.V=so('3631','leg');U.W=so('3530','leg');U.X=so('3431','motorized');U.Y=so('3330','leg');U.Z=so('3432','leg');
  U.Hx=ax('3228','leg');U.Sx=so('3229','leg');U.Sk=so('3230','leg');g.cityControl['3230']='SOV';
  F.finish(g);const map=syncBeach(DF,g);const M=SUP.build(DF,g);
  const want={A:1,B:1,C:1,D:0,E:0,F:1,G:1,T:1,U:1,V:1,W:1,X:1,Y:1,Z:1};
  for(const k in want){chk('EX1['+weather+'] '+k+' motor',!!DF.R.supplied(g,map,U[k],{beach:true})?1:0,want[k]);chk('EX1['+weather+'] '+k+' modelo',M.trace(U[k])?1:0,want[k]);}
}
console.log('Ejemplo 1: comprobaciones',total,'fallos',fails);
