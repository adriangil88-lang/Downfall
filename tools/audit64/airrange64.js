// audit64 — alcance aéreo 4/5 hexes por cualquier terreno; UK a 1 de los 6 hexes de playa; Oriente Medio a 1 de 1233/1133 (rb 2.3.1, 2.3.3)
const {loadDF,mkrng}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const DF=loadDF();
const g0=DF.createGame('Campaign',1);const H=DF.En.getMap(g0).hexes;const ids=Object.keys(H);
const nb=new Map();for(const a of ids){const l=[];for(const b of ids){if(a===b)continue;const d=Math.hypot(H[a].x-H[b].x,H[a].y-H[b].y);if(d>100&&d<175)l.push(b);}nb.set(a,l);}
const dcache=new Map();function dist(a,b,max){const key=a;let D=dcache.get(key);if(!D){D=new Map([[a,0]]);let fr=[a];for(let d=1;d<=7;d++){const nx=[];for(const h of fr)for(const n of nb.get(h))if(!D.has(n)){D.set(n,d);nx.push(n);}fr=nx;}dcache.set(key,D);}return D.get(b)??99;}
const rng=mkrng(64005);let tot=0,diffs=[];const UKB=['3309','3310','3311','3312','3413','3514'],MEB=['1233','1133'];
const land=ids.filter(h=>H[h].kind==='land');
for(let k=0;k<300;k++){
  const g=DF.createGame('Campaign',k+1);F.clearBoard(DF,g);const m=syncBeach(DF,g);
  const air=Object.values(g.air);for(const a of air){if(a.range!==(a.elite?5:4))diffs.push({k,kind:'dato-alcance',id:a.id,range:a.range,elite:a.elite});if(rng()<0.5)delete a.range;a.hex=null;a.box='Western & OKH Force Pool';}
  for(const a of air){const w=rng.int(6);if(w<3){a.hex=rng.pick(land);a.box=null;}else if(w===3&&a.faction==='WEST'){a.hex=null;a.box='United Kingdom';}else if(w===4&&a.faction==='WEST'){a.hex=null;a.box='Middle East';}}
  for(let t=0;t<10;t++){const target=rng.pick(land);
   for(const facs of [['WEST'],['SOV'],['OKH','OKW'],['WEST','SOV']]){
    const eng=new Set(DF.AT.airInRange(g,m,facs,target).map(a=>a.id));
    const mine=new Set();
    for(const a of air){if(!facs.includes(a.faction))continue;const rg=a.elite?5:4;let d=99;
      if(a.hex)d=dist(a.hex,target);else if(a.box==='United Kingdom')d=1+Math.min(...UKB.map(b=>dist(b,target)));else if(a.box==='Middle East')d=1+Math.min(...MEB.map(b=>dist(b,target)));
      if(d<=rg)mine.add(a.id);}
    tot++;for(const i of eng)if(!mine.has(i))diffs.push({k,target,facs,id:i,kind:'eng-only',a:g.air[i]});for(const i of mine)if(!eng.has(i))diffs.push({k,target,facs,id:i,kind:'mine-only',a:g.air[i]});}}
}
console.log('AIRRANGE64 comps',tot,'DIFFS',diffs.length);console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));
