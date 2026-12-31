const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF(process.argv[2]||'./engine_pretty_base.js');const {En,CL}=DF;let found=0,res2=[];
runGame(DF,{scenario:'Campaign',seed:16003,mode:'normal',maxSteps:2500,twin:false,monitors:[],onStep:(g,a,n,res)=>{
 const p=g.pending;if(found>=3||!p||p.type!=='reinforce'||p.kind!=='inf'||!(p.pool&&p.pool.length))return;
 const map=En.getMap();const ide=f=>f==='AXIS'||f==='OKH'||f==='OKW'?'A':f==='WEST'?'W':'S';
 // hexes con exactamente 1 unidad amiga de >=2 pasos
 const byHex={};for(const u of Object.values(g.units))if(u.hex&&!u.removed&&u.faction===(p.unitFaction||p.faction))(byHex[u.hex]=byHex[u.hex]||[]).push(u);
 for(const pu of p.pool.slice(0,3)){const pid=typeof pu==='string'?pu:pu.id;const ms=DF.geo.unitDefs.find?null:null;
  for(const [h,us] of Object.entries(byHex)){if(us.length!==1||us[0].steps<2)continue;const s0=us[0].steps;
   for(let st=1;st<=4;st++){const tot=s0+st;const gg=CL.clone(g);let err=null;try{DF.__REINF(gg,map,{faction:(p.unitFaction||p.faction),kind:'inf',left:p.n,maxShock:p.maxShock,mustMinor:false,minorOnly:p.minorOnly,nation:p.nation},[{kind:'enter',id:pid,hex:h,steps:st}]);}catch(e){err=e.message;}
    res2.push([tot,/apilamiento/.test(err||''),err&&err.slice(0,40)]);}
   break;}}
 found++;}});
const dist={};for(const r of res2){const k=r[0]+':'+(r[2]||'ok').slice(0,22);dist[k]=(dist[k]||0)+1;}console.log(JSON.stringify(dist));
