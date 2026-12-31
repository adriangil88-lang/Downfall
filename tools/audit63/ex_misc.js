// audit63 — ejemplos impresos: Suministro 2, interceptación (9.1), hexes impasables, control de hexes (Burdeos), terreno difícil (Cassino), ZOC ej.2
const {loadDF}=require('./lib');const SUP=require('./sup63');const F=require('./forced');const {syncBeach}=require('./supcmp');
const DF=loadDF();let fails=0,total=0;
function chk(name,got,want,extra){total++;if(got!==want){fails++;console.log('FALLO',name,'obtenido',got,'esperado',want,extra||'');}}
// ---- Suministro ejemplo 2: 5 US en 1708, ferrocarril a Casablanca, Atlántico Norte. Flotas: Oeste 3,3,3,2,2 = 13; OKW 3 submarinos de 2 = 6
function ex2(weather,mut){
  const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.weather=weather;
  for(const f of Object.values(g.fleets)){f.area='Unused';}
  const fl=(fac,area,str,n)=>{const k=Object.values(g.fleets).filter(f=>f.area==='Unused'&&f.faction===fac);const f=k[0];if(!f)throw new Error('no fleet '+fac);f.area=area;f.ready=true;f.sunk=false;f.strength=str;f.intrinsicAir=false;return f;};
  for(const s of [3,3,3,2,2])fl('WEST','North Atlantic Ocean',s);
  for(let i=0;i<3;i++)fl('OKW','North Atlantic Ocean',2);
  const us=F.place(DF,g,'1708',{faction:'WEST',nation:'US',type:'leg',name:'5 US'});
  F.finish(g);return {g,us};
}
for(const weather of ['fair','mud']){
  const {g,us}=ex2(weather);const map=syncBeach(DF,g);const M=SUP.build(DF,g);
  chk('EX2['+weather+'] motor',DF.R.supplied(g,map,us,{beach:true})?1:0,1);chk('EX2['+weather+'] modelo',M.trace(us)?1:0,1);
  // variante negativa: sin flota occidental en el Atlántico Norte → sin suministro (el ferrocarril llega a un puerto pero no hay mar)
  for(const f of Object.values(g.fleets))if(f.faction==='WEST'&&f.area==='North Atlantic Ocean')f.area='Unused';
  const M2=SUP.build(DF,g);chk('EX2neg['+weather+'] motor',DF.R.supplied(g,map,us,{beach:true})?1:0,0);chk('EX2neg['+weather+'] modelo',M2.trace(us)?1:0,0);
}
// interceptación: ejemplo del libro 9.1 (OKW traza suministro en el Mediterráneo Occidental: italianas 4; occidentales 7 modificada → paga 3)
{ const I=DF.__NAV.interception;
  const fleets=[{faction:'WEST',ready:true,strength:3,intrinsicAir:true},{faction:'WEST',ready:true,strength:3},{faction:'OKW',ready:true,strength:2},{faction:'OKW',ready:true,strength:2}];
  const r=I({mover:'OKW',fleets,area:'Western Mediterranean Sea',weather:'fair',sw:null});chk('INT-9.1 paga 3',r.pays,3);chk('INT-9.1 interceptor',r.interceptorStr,7);chk('INT-9.1 defensor',r.defenderStr,4);
  const fl2=[{faction:'WEST',ready:true,strength:3},{faction:'WEST',ready:true,strength:3},{faction:'WEST',ready:true,strength:3},{faction:'WEST',ready:true,strength:2},{faction:'WEST',ready:true,strength:2},{faction:'OKW',ready:true,strength:2},{faction:'OKW',ready:true,strength:2},{faction:'OKW',ready:true,strength:2}];
  // Ejemplo 2 de suministro: el Oeste TRAZA (defensor 13) contra OKW interceptor 6 → 0
  const r2=I({mover:'WEST',fleets:fl2,area:'North Atlantic Ocean',weather:'fair',sw:null});chk('INT-SUP2 paga 0',r2.pays,0);chk('INT-SUP2 defensor',r2.defenderStr,13);chk('INT-SUP2 interceptor',r2.interceptorStr,6);
  // fuerza intrínseca aérea sólo en buen tiempo
  const r3=I({mover:'OKW',fleets,area:'Western Mediterranean Sea',weather:'snow',sw:null});chk('INT-snow',r3.interceptorStr,6);
}
// ---- hexes/lados impasables (A.3 imagen)
{const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);
 chk('IMP 2619/2620',!!(m.side('2619','2620')||{}).impassable,true);chk('IMP 2620/2520',!!(m.side('2620','2520')||{}).impassable,false);chk('IMP 2420/2520',!!(m.side('2420','2520')||{}).impassable,true);
 const M=SUP.build(DF,g);chk('IMP walk 2620 no incluye 2619',M.walk('2620').includes('2619'),false);chk('IMP walk 2620 incluye 2520',M.walk('2620').includes('2520'),true);chk('IMP walk 2520 no incluye 2420',M.walk('2520').includes('2420'),false);
}
// ---- control de hexes: ejemplo Burdeos. Un británico entra en Burdeos (ciudad); 2610 y 2811 → Oeste; 2611, 2711, 2812 → nadie; Toulouse y resto Axis
{const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);const cities=Object.keys(g.cityControl).filter(h=>m.hexes[h].country&&/France/.test(m.hexes[h].country));
 const hits=[];
 for(const c of cities){F.clearBoard(DF,g);for(const k in g.cityControl)g.cityControl[k]='AXIS';g.cityControl[c]='WEST';F.place(DF,g,c,{faction:'WEST',nation:'UK',type:'leg'});F.finish(g);
  const M=SUP.build(DF,g);const ok=M.ctl('2610')==='WEST'&&M.ctl('2811')==='WEST'&&M.ctl('2611')===null&&M.ctl('2711')===null&&M.ctl('2812')===null;if(ok)hits.push(c);
  for(const u of Object.values(g.units))if(u.hex===c){u.hex=null;u.box='Unused';}}
 console.log('Burdeos candidatos (ciudad francesa con la figura):',hits.join(','),'(Burdeos debe ser uno de ellos; en el mapa Bordeaux =',cities.filter(h=>/Bordeaux/i.test(JSON.stringify(m.hexes[h]))).join(',')||'?',')');
 chk('CTRL Burdeos: existe una ciudad que reproduce la figura',hits.length>=1,true);
}
// ---- terreno difícil (Cassino 2220, Nápoles 2120, hex 2221): nieve
{const arm=(g,hex,fac,nat)=>{const us=Object.values(g.units).filter(u=>u.faction===fac&&!u.hex&&!u.used63);for(const u of us){const sv=u.back;for(const b of [false,true]){u.back=b;if(DF.R.category(u)==='arm'){u.used63=true;u.hex=hex;u.box=null;return u;}}u.back=sv;}throw new Error('no arm');};
 const leg=(g,hex,fac,nat)=>F.place(DF,g,hex,{faction:fac,nation:nat,type:'leg'});
 for(const w of ['snow','fair']){
  const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.weather=w;const m=syncBeach(DF,g);
  const k=leg(g,'2220','OKW','GE');const t=arm(g,'2120','WEST');const t2=arm(g,'2221','WEST');
  const A=DF.AT.attackOk;
  chk('CASSINO['+w+'] leg 2220→Nápoles(2120,rail)',A(g,m,k,'2220','2120'),true);
  chk('CASSINO['+w+'] leg 2220→2221',A(g,m,k,'2220','2221'),true);
  chk('CASSINO['+w+'] tanque 2120→2220 (rail)',A(g,m,t,'2120','2220'),true);
  chk('CASSINO['+w+'] tanque 2221→2220 (no rail)',A(g,m,t2,'2221','2220'),w==='fair');
  chk('CASSINO['+w+'] tanque 2220→2221 salida',A(g,m,(()=>{t2.hex='2220';return t2;})(),'2220','2221'),w==='fair');
 }}
// ---- ZOC ejemplo 2 (estrecho 2735): un OKH proyecta ZOC en 2735 a través del lado de estrecho, no en 2835 ni en la espina 2735/2835
{const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);const M=SUP.build(DF,g);
 const nb=M.walk('2735');const stFrom=nb.filter(h=>(m.side(h,'2735')||{}).strait);
 console.log('ZOC-ej2: vecinos de 2735 por estrecho:',stFrom.join(',')||'(ninguno)');
 chk('ZOC-ej2 hay un lado de estrecho junto a 2735',stFrom.length>=1,true);
 for(const f of stFrom){const z=m.zocHexes(f);chk('ZOC-ej2 unidad en '+f+' proyecta ZOC en 2735',z.has('2735'),true);chk('ZOC-ej2 no proyecta en 2835',z.has('2835'),false);chk('ZOC-ej2 lado 2735/2835 no en ZOC',m.sideInZoc('2735','2835',[f]),false);chk('ZOC-ej2 2835 no es de tierra o no vecino',M.walk(f).includes('2835'),false);}
}
console.log('ejemplos varios: comprobaciones',total,'fallos',fails);
