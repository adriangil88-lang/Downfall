// audit61 — ejemplos IMPRESOS del reglamento reproducidos con funciones puras del motor + CRT propia; tabla de órdenes propia vs motor.
const {loadDF}=require('./lib');const DF=loadDF(process.argv[2]||'/home/claude/work/app/engine.js');const {lookup}=require('./crt61');const {ORD,GEN}=require('./ord61');
let ok=0,bad=0;const T=(id,cond,msg)=>{if(cond)ok++;else{bad++;console.log('FALLO',id,msg);}};
// --- Combate: ejemplos 1-3 (rb pp.38-40). Fuerzas del texto impreso -> columna y resultado en la CRT
const colOf=d=>Math.max(-4,Math.min(8,d));
const cell=(diff,roll)=>{const c=DF.geo.combat;const col=colOf(diff);const idx=c.cols.indexOf(col);const k=roll<=2?'<=2':roll>=12?'>=12':String(roll);return c.rows[k][idx];};
{ // Ej.1 Stalingrado: 6 vs 5 -> +1; dado 5 +1 +1 +2 = 9 -> atacante s0 (Soviético = 1 impacto), defensor 1
  const a=2+1+1+1+1,d=3+1+1;T('EX-COMBAT-1-STR',a===6&&d===5,'6/5');const m=5+1+1+2;T('EX-COMBAT-1-MOD',m===9,'9');
  const c=cell(a-d,m);T('EX-COMBAT-1-CRT',c.a===0&&c.s===true&&c.d===1,JSON.stringify(c));const mine=lookup(a-d,m);T('EX-COMBAT-1-CRT-mio',mine.a===0&&mine.s&&mine.d===1,JSON.stringify(mine));}
{ // Ej.2 OKH vs partisano: 7 vs 4 -> +3; dado 7 -> 1/2
  const a=3+2+1+1-1+1,d=1+3;T('EX-COMBAT-2-STR',a===7&&d===4,'7/4');const c=cell(a-d,7);T('EX-COMBAT-2-CRT',c.a===1&&c.d===2,JSON.stringify(c));const mine=lookup(a-d,7);T('EX-COMBAT-2-CRT-mio',mine.a===1&&mine.d===2,JSON.stringify(mine));}
{ // Ej.3 Francia meridional: 8 vs 4 -> +4; dado 10 (+2 aire -2 fortaleza => 10 ya modificado) -> 0/3
  const a=3+1+2+1+1,d=3+1;T('EX-COMBAT-3-STR',a===8&&d===4,'8/4');const c=cell(a-d,10);T('EX-COMBAT-3-CRT',c.a===0&&c.d===3,JSON.stringify(c));const mine=lookup(a-d,10);T('EX-COMBAT-3-CRT-mio',mine.a===0&&mine.d===3,JSON.stringify(mine));}
{ // CRT completa: la transcripción propia coincide en las 143 celdas
  let diffs=0;for(let d=-4;d<=8;d++)for(let r=2;r<=12;r++){const x=cell(d,r),y=lookup(d,r);if(x.a!==y.a||x.d!==y.d||!!x.s!==!!y.s||!!x.g!==!!y.g)diffs++;}T('CRT-143',diffs===0,diffs+' diferencias');}
// --- Clima (rb 5 paso 1) y Nuevo turno (rb 12, ejemplo 88+8)
const mk=(mks,w)=>{const m={};let s=0;for(const k in mks)m[k]={pos:mks[k][0],circ:mks[k][1]||0,seq:s++,pending:false};return {markers:m,nextSeq:s,weather:w};};
{const I=DF.I;for(const roll of [6,7,12]){const init=mk({WEST:[30],SOV:[36],OKH:[33],OKW:[31]},{pos:20,circ:0});const r=I.updateWeather(init,'WEST',roll);T('EX-WX-ROLL'+roll,init.weather.pos===36&&!r.newTurn,'pos '+init.weather.pos);}
 const init=mk({OKW:[88],SOV:[4,1],OKH:[50],WEST:[60]},{pos:88,circ:0});const r=I.updateWeather(init,'OKW',8);T('EX-NEWTURN-88+8',init.weather.pos===4&&init.weather.circ===1&&r.newTurn,JSON.stringify(init.weather)+JSON.stringify(r));
 const init2=mk({WEST:[40],SOV:[30],OKH:[20],OKW:[10]},{pos:50,circ:0});const r2=I.updateWeather(init2,'WEST',6);T('WX-AHEAD-SKIP',!r2.moved&&init2.weather.pos===50,'no debe tirar si el clima va por delante');}
// --- Interceptación (rb 9.1): Med Central, OCC occidental 7 (6 + 1 aire intrínseco, SW 0) vs OKW 4 -> +3
{const g=DF.createGame('Campaign',16004);for(const f of Object.values(g.fleets)){f.area='Indian Ocean';f.ready=false;}
 const area='Central Mediterranean Sea';const fl=Object.values(g.fleets);const west=fl.filter(f=>f.faction==='WEST'),it=fl.filter(f=>f.faction==='OKW'&&f.nation==='IT');
 // 2 flotas occidentales de fuerza total 6 (una con aire intrínseco) y flotas italianas de fuerza 4
 const wsorted=west.slice().sort((a,b)=>b.strength-a.strength);let tot=0;const chosen=[];for(const f of wsorted){if(tot+f.strength<=6){chosen.push(f);tot+=f.strength;}}
 let ita=0;const ch2=[];for(const f of it){if(ita+f.strength<=4){ch2.push(f);ita+=f.strength;}}
 for(const f of chosen){f.area=area;f.ready=true;f.intrinsicAir=true;}for(const f of ch2){f.area=area;f.ready=true;}
 g.weather='fair';g.sw.malta.box=3; // casilla con modificador 0 (mods [2,1,1,0,0,-1,-1,-2])
 const r=DF.PT.strengthMod(g,'OKW',area);T('EX-INTERCEPT-+3',tot===6&&ita===4&&r.diff===3&&r.pays===3,JSON.stringify({tot,ita,r}));}
// --- Ataque marítimo (rb 9.2): dado 7 + 3 + 1 = 11 -> 2 impactos
{const res=t=>t<=4?'I':t<=9?1:t<=14?2:3;T('EX-SEA-11',res(7+3+1)===2,'11->2 impactos');}
// --- Iniciativa (rb 6 paso 4 y ejemplos de la pág. 21)
{const O=DF.O;
 // Ej.3: OKW sin poder elegir HQ ni Material Shortage por estar ya en su tablero; coste del Ataque = 7 sin extra
 const disp=O.newDisplay('OKW');disp.boxes.hq='ax_hq_1';disp.boxes.matshort='ax_matshort_1';
 const track=['ax_hq_2','ax_matshort_2','okw_a3',null,null,null,null,null,null,null];
 const op=O.options('okw_a3','OKW')[0];T('EX-INIT-3',O.totalCost(track,'OKW',disp,2,op)===7,'coste '+O.totalCost(track,'OKW',disp,2,op));
 // Ej.1 (Oeste): Recruit en caja = 15+1 (otra orden occidental delante); planificación = 1+1
 const dw=O.newDisplay('WEST');const tw=['wst_r4','wst_rm1',null,null,null,null,null,null,null,null];
 const rec=O.options('wst_rm1','WEST')[0];T('EX-INIT-1-recruit16',O.totalCost(tw,'WEST',dw,1,rec)===16,'coste '+O.totalCost(tw,'WEST',dw,1,rec));
 const mech=O.options('wst_rm1','WEST')[1];T('EX-INIT-1-mech16',O.totalCost(tw,'WEST',dw,1,mech)===16,'coste '+O.totalCost(tw,'WEST',dw,1,mech));
 T('EX-INIT-1-planning2',O.aheadCount(tw,'WEST',dw,1)+DF.O.COST.planning===2,'planning');
 // dos Recruit Axis delante: se paga una sola vez
 const dk=O.newDisplay('OKH');const tk=['ax_recruit_1','ax_recruit_2','okh_r4',null,null,null,null,null,null,null];
 T('EX-INIT-AXIS-DEDUP',O.aheadCount(tk,'OKH',dk,2)===1,'adelante '+O.aheadCount(tk,'OKH',dk,2));}
// --- Tabla de órdenes (transcripción propia de las imágenes) vs motor
{const geo=DF.geo.orders;let d=0;for(const F in ORD)for(const id in ORD[F]){const e=(geo.ops[F]||[]).find(x=>x.id===id);const m=ORD[F][id];if(!e){d++;console.log('ORD falta',id);continue;}
   const act=e.active.join(' ');const same=a=>a.split(' ').sort().join(' ');
   if(e.cost!==m.c||e.mp!==m.mp||e.attacks!==m.at||same(act)!==same(m.act)){d++;console.log('ORD distinto',id,JSON.stringify(e),JSON.stringify(m));}}T('ORD-TABLA',d===0,d+' diferencias');
 const C=DF.O.COST;let dc=0;for(const k of ['recruit','mechanize','sw','partisan'])for(const F in GEN[k==='partisan'?'pw':k])if(C[k][F]!==GEN[k==='partisan'?'pw':k][F]){dc++;console.log('COSTE',k,F,C[k][F],GEN[k==='partisan'?'pw':k][F]);}
 if(C.matshort!==GEN.matshort||C.cmdfail!==GEN.cmdfail||C.planning!==GEN.planning||C.reseed!==GEN.reseed)dc++;T('ORD-COSTES-GENERALES',dc===0,dc+' diferencias');}
console.log('ejemplos/tablas OK',ok,'fallos',bad);process.exit(bad?1:0);
