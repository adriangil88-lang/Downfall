const {loadDF}=require('./lib');const m61=require('./m61');const sup=require('./sup61');const mov=require('./mov61');
const DF=loadDF(process.argv[2]||'./engine_pretty_base.js');const M=m61.build(DF);sup.make(M);mov.make(M);const {PM,En}=DF;
const sc=process.argv[3]||'Overlord';const g=DF.createGame(sc,16001);const map=En.getMap();
const beaches=Object.entries(M.map.hexes).filter(([h,x])=>x.beachDir&&x.beachDir.target).map(([h])=>h);console.log('beach hexes',beaches.length);
let n=0,diff=0,tot=0;
for(const bh of beaches){
  const g2=JSON.parse(JSON.stringify(g));g2.beach=g2.beach||{markers:[]};
  const tgt=M.map.hexes[bh].beachDir.target;
  // marcador en el mapa (como lo deja un desembarco): no tocamos el mapa del motor
  const mk=g2.beach.markers.find(b=>b.hex===bh)||{};
  g2.beach.markers=[{hex:bh,status:'map',mulberry:false}];
  const uid=Object.keys(g2.units).find(i=>g2.units[i].faction==='WEST'&&!g2.units[i].hex&&g2.units[i].steps>=1&&!/fort|air|fleet/i.test(M.type(g2.units[i])));
  g2.units[uid].hex=bh;g2.units[uid].box=null;
  g2.perf={F:'WEST',mp:3,naval:false,p2p:0,...(g2.perf||{})};g2.perf.F='WEST';g2.perf.mp=3;
  map.setBeach([bh]);
  let e;try{e=new Set(PM.destinations(g2,map,[uid]));}catch(x){console.log('ERR',bh,x.message.slice(0,80));break;}
  let m;try{m=new Set([...M.moveReach(g2,[uid],3,'WEST')].filter(h=>M.stackLegal(g2,[uid],h,'WEST')));}catch(x){console.log('ERRm',bh,x.message.slice(0,80));break;}
  map.setBeach([]);tot++;const a=[...m].filter(h=>!e.has(h)),b=[...e].filter(h=>!m.has(h));if(a.length||b.length){diff++;if(diff<6)console.log(bh,'tgt',tgt,'mío no motor',a.join(','),'motor no mío',b.join(','));}
}

// pila de 5-6 pasos (2 unidades) en el hex objetivo -> volver a la playa (límite 4, 2.3.2/2.4.2)
{const W=Object.keys(g.units).filter(i=>g.units[i].faction==='WEST'&&!/fort|air|fleet/i.test(M.type(g.units[i])));let pair=null;
 for(const a of W){if(pair)break;for(const b of W)if(a<b&&g.units[a].steps+g.units[b].steps>=5&&g.units[a].steps+g.units[b].steps<=6){pair=[a,b];break;}}
 const tot5=pair?pair.map(i=>g.units[i].steps):null;let t2=0,d2=0;
 if(pair)for(const bh of beaches){const tgt=M.map.hexes[bh].beachDir.target;const g2=JSON.parse(JSON.stringify(g));g2.beach={markers:[{hex:bh,status:'map',mulberry:false}]};
  for(const i of pair){g2.units[i].hex=tgt;g2.units[i].box=null;}g2.perf={F:'WEST',mp:3,naval:false,p2p:0};map.setBeach([bh]);
  let e,m;try{e=new Set(PM.destinations(g2,map,pair));m=new Set([...M.moveReach(g2,pair,3,'WEST')].filter(h=>M.stackLegal(g2,pair,h,'WEST')));}catch(x){map.setBeach([]);console.log('ERR2',x.message.slice(0,80));break;}
  map.setBeach([]);t2++;const a=[...m].filter(h=>!e.has(h)),b=[...e].filter(h=>!m.has(h));if(a.length||b.length){d2++;if(d2<4)console.log('pila',bh,a.join(','),'|',b.join(','));}}
 console.log('pilas',pair&&pair.map(i=>g.units[i].steps),'casos',t2,'diffs',d2);diff+=d2;}
console.log('casos',tot,'diffs',diff);
