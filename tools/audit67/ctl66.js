// audit66 T3 — control de hexes sin ciudad (A.2) con modelo propio desde el texto (rb A.2, p.5-6):
//  «Non-city hexes are controlled by the ideology that has a combat unit in the hex. If a non-city hex is empty, the ideology with the closest combat unit or friendly city
//   (measured through land hexes by walking route) controls the hex. If equidistant from opposing units or cities, no ideology.»
// + ejemplo «Land Hex Control» (Burdeos/Toulouse): 2610 y 2811 West; 2611, 2711, 2812 nadie.
const {loadDF,mkrng}=require('./lib');const F=require('./forced');const fs=require('fs');const {randomState}=require('./cmp_reach');
const DF=loadDF();const map0=JSON.parse(fs.readFileSync(__dirname+'/mapdata66.json','utf8'));const H=map0.H;
const NB=new Map(),IMP=new Set();for(const s of map0.S){for(const [p,q] of [[s.a,s.b],[s.b,s.a]]){if(!NB.has(p))NB.set(p,[]);NB.get(p).push(q);}if(s.impassable||s.beach)IMP.add(s.a+'|'+s.b),IMP.add(s.b+'|'+s.a);}
const isLand=h=>H[h]&&H[h].kind==='land';const IDEO=f=>f==='OKH'||f==='OKW'?'AXIS':f;
function oracle(g,srcExtra){
  // fuentes: unidades de combate (no partisano, no aéreo) y ciudades controladas (cityControl)
  const src=new Map();const add=(h,i)=>{if(!src.has(h))src.set(h,new Set());src.get(h).add(i);};
  const defs=DF.geo.unitDefs;
  for(const u of Object.values(g.units)){if(!u.hex||u.removed)continue;const d=defs[u.gpid];const t=u.back&&d.typeBack?d.typeBack:d.typeFront;if(t==='airdrop'&&false)continue;if(isLand(u.hex)&&!(u.back&&d.typeBack==='airdrop'))add(u.hex,IDEO(u.faction));}
  for(const [h,i] of Object.entries(g.cityControl))if(i)add(h,i);
  const D=new Map();let fr=[];for(const [h,s] of src){D.set(h,{d:0,ids:new Set(s)});fr.push(h);}
  while(fr.length){const nx=[];for(const h of fr){const x=D.get(h);for(const n of NB.get(h)||[]){if(!isLand(n)||IMP.has(h+'|'+n))continue;const y=D.get(n);if(!y){D.set(n,{d:x.d+1,ids:new Set(x.ids)});nx.push(n);}else if(y.d===x.d+1)for(const i of x.ids)y.ids.add(i);}}fr=nx;}
  return D;}
let n=0,diffs=[],cmpd=0;
const NS=+process.argv[2]||300,S0=+process.argv[3]||66100;
for(let k=0;k<NS;k++){
  const {g}=randomState(DF,S0+k);for(const mk of g.beach.markers){mk.status='pending';mk.hex=null;}
  for(const u of Object.values(g.units))if(u.hex&&DF.geo.unitDefs[u.gpid].typeBack==='airdrop'&&k%2===0)u.back=true;
  const m=DF.En.getMap(g);const units=Object.values(g.units).filter(u=>u.hex);
  const eng=DF.__CM(m,units,g.cityControl||{},g);const D=oracle(g);
  for(const h of Object.keys(H)){if(!isLand(h)||h==='1234'||H[h].beachDir||H[h].city||H[h].port)continue;
    const x=D.get(h);const mine=x&&x.ids.size===1?[...x.ids][0]:null;const e=eng[h]===undefined?null:eng[h];cmpd++;
    if(e!==mine)diffs.push({k,h,eng:e,mine,d:x&&x.d});}
}
console.log('CTL66 hexes comparados',cmpd,'DIFFS',diffs.length);console.log(diffs.slice(0,8).map(d=>JSON.stringify(d)).join('\n'));
// ejemplo del libro: Burdeos + unidad británica; ciudades: Burdeos, Toulouse, Marsella, ...: usar el motor con estado forzado
{const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);for(const mk of g.beach.markers){mk.status='pending';mk.hex=null;}
 const cities=Object.keys(H).filter(h=>H[h].city&&isLand(h)&&/France/.test(H[h].country||''));
 const near=(a)=>cities.filter(c=>Math.hypot(H[c].x-H[a].x,H[c].y-H[a].y)<500);
 console.log('ciudades Francia cerca de 2610:',near('2610').map(c=>c+':'+(H[c].port?'P':'')+g.cityControl[c]).join(' '));
 const bord=near('2610').find(c=>c==='2509'||true);
 // Burdeos = ciudad más cercana a 2610
 const bx='2710';
 g.cityControl[bx]='WEST';F.place(DF,g,bx,{faction:'WEST',nation:null,type:null,steps:2});F.finish(g);
 const m=DF.En.getMap(g);const eng=DF.__CM(m,Object.values(g.units).filter(u=>u.hex),g.cityControl,g);const D=oracle(g);
 for(const h of ['2610','2811','2611','2711','2812'])console.log('ej',h,'motor',eng[h],'modelo',D.get(h)&&D.get(h).ids.size===1?[...D.get(h).ids][0]:null,'d',D.get(h)&&D.get(h).d);}
