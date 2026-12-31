// audit61 — batería de detección para mutantes: monitores m61 + suministro overland (sup61) + montaje (setup.json) en partidas cortas.
// Un mutante que lanza excepción o se cuelga NO cuenta como detectado (se anota aparte).
const {loadDF}=require('./lib');const {runGame}=require('./h61');const {makeMonitor}=require('./mon61');const m61=require('./m61');const sup=require('./sup61');const mov=require('./mov61');const p2p=require('./p2p61');
const S=require('/home/claude/work/app/setup.json');
const GAMES=[['Campaign',16003,'normal',700],['Husky',16001,'extreme',800],['Overlord',16004,'extreme',700],['Campaign',16002,'extreme',900],['Husky',16009,'normal',900],['Overlord',16001,'normal',700]];
function setupCheck(DF,viol){
  const lab={'OKW Attack+Forts':['OKW','okw_a3f'],'OKW Redeploy 5':['OKW','okw_r5'],'OKW Redeploy 3':['OKW','okw_r3'],'OKW Attack+Redeploy':['OKW','okw_ar'],'OKW Attack':['OKW','okw_a3'],'OKH Attack':['OKH','okh_a3'],'OKH Redploy 5':['OKH','okh_r5'],'OKH Attack+Redeploy':['OKH','okh_ar'],'OKH Redploy+Attack':['OKH','okh_ra']};
  const mk=n=>{let m;if(/^O(KW|KH) /.test(n)){const f=n.slice(0,3).toLowerCase(),t=n.slice(4);if(t==='Attack 3 + Fortify')return f+'_a3f';if(t==='Attack 3')return f+'_a3';if(t==='Attack + Redeploy')return f+'_ar';if(t==='Redploy + Attack')return f+'_ra';if(m=/^Redploy (\d)$/.exec(t))return f+'_r'+m[1];}return null;};
  for(const sc of ['Campaign','Husky','Overlord']){let g;try{g=DF.createGame(sc,16004);}catch(e){return 'EXC '+e.message;}
    for(const o of S[sc].orders){if(!o.box)continue;const b=lab[o.box];const m=mk(o.name);if(!b||!m)continue;if(g.orders[b[0]].boxes[b[1]]!==m)viol('SETUP-ORDERS',sc+' '+o.box+' esperado '+m+' motor '+g.orders[b[0]].boxes[b[1]]);}}
}
function run(enginePath,{games=GAMES,budgetMs=100000,stopAtFirst=true}={}){
  const out={viol:[],exc:[],timeout:false,steps:0};const t0=Date.now();
  let DF;try{DF=loadDF(enginePath);}catch(e){out.exc.push('LOAD '+e.message.slice(0,100));return out;}
  const v=(id,msg)=>out.viol.push({id,msg:String(msg).slice(0,160)});
  try{const r=setupCheck(DF,v);if(typeof r==='string')out.exc.push(r);}catch(e){out.exc.push('setup '+e.message);}
  if(out.viol.length&&stopAtFirst)return out;
  try{require('./track61').check(DF,v);}catch(e){out.exc.push('track '+e.message.slice(0,80));}
  if(out.viol.length&&stopAtFirst)return out;
  try{const cp=require('child_process').spawnSync('node',[require('path').join(__dirname,'t_examples.js'),require('path').resolve(enginePath)],{encoding:'utf8',timeout:60000});const m=(cp.stdout||'').match(/FALLO[^\n]*/);if(m)v('EXAMPLE',m[0]);else if(cp.status!==0)out.exc.push('examples exit '+cp.status);}catch(e){out.exc.push('examples '+e.message.slice(0,60));}
  if(out.viol.length&&stopAtFirst)return out;
  try{const r=require('./vp61').check(DF,v);if(typeof r==='string')out.exc.push(r);}catch(e){out.exc.push('vp '+e.message.slice(0,60));}
  if(out.viol.length&&stopAtFirst)return out;
  try{for(const sc of ['Overlord','Husky']){const r=require('./beach61').check(DF,v,sc);if(typeof r==='string')out.exc.push(r);}}catch(e){out.exc.push('beach '+e.message.slice(0,60));}
  if(out.viol.length&&stopAtFirst)return out;
  try{const r=require('./p2plim61').check(DF,v);if(typeof r==='string')out.exc.push(r);}catch(e){out.exc.push('p2plim '+e.message.slice(0,60));}
  if(out.viol.length&&stopAtFirst)return out;
  try{const fz=require('./fuzz61').run(DF,1500,7);for(const b of fz.bad.slice(0,3))v(b.split(' ')[0],b);}catch(e){out.exc.push('fuzz '+e.message.slice(0,80));}
  if(out.viol.length&&stopAtFirst)return out;
  let M;try{M=m61.build(DF);sup.make(M);mov.make(M);p2p.make(M);}catch(e){out.exc.push('build '+e.message);return out;}
  const {En,R}=DF;
  for(const [sc,seed,mode,max,vpForce] of games){
    if(Date.now()-t0>budgetMs){out.timeout=true;break;}
    const mon=makeMonitor(DF);let supN=0;
    let r;try{r=runGame(DF,{scenario:sc,seed,mode,maxSteps:max,twin:false,monitors:[mon],onStep:(g,a,n,res)=>{
        if(Date.now()-t0>budgetMs*1.5){res.steps=1e9;out.timeout=true;return;}
        if(g.pending&&g.pending.type==='redeploy'&&res.steps%2===0){try{const map=En.getMap();const o=DF.PM.options(g,map,g.pending);const bm0=M.beachMap(g);
          const parts=new Set(Object.values(g.partisans).filter(p=>p.hex).map(p=>p.hex));const air=new Set(Object.values(g.air).filter(x=>x.hex).map(x=>x.hex));
          for(const gr of (o.groups||[]).slice(0,6)){const ids=gr.ids;const u0=g.units[ids[0]];if(!u0.hex||u0.box||u0.hex==='1234'||bm0[u0.hex])continue;const F=g.perf.F;
            const e1=new Set(DF.PM.destinations(g,map,ids));const m1=new Set([...M.moveReach(g,ids,g.perf.mp,F)].filter(h=>M.stackLegal(g,ids,h,F)));
            const sk=h=>parts.has(h)||air.has(h)||h==='1234'||bm0[h];
            for(const h of m1)if(!e1.has(h)&&!sk(h)){v('MOVE-DEST','mío sí motor no '+u0.name+' '+u0.hex+'->'+h);return;}
            for(const h of e1)if(!m1.has(h)&&!sk(h)){v('MOVE-DEST','motor sí mío no '+u0.name+' '+u0.hex+'->'+h);return;}
            if(g.perf.naval&&!ids.some(i=>/fort/.test(M.type(g.units[i])))){const steps=ids.reduce((t,i)=>t+g.units[i].steps,0);if(g.perf.p2p+steps<=6){const pe=new Set(DF.PM.p2pDestinations(g,map,ids).map(x=>x.to));const pm0=M.p2pDests(g,ids,F);if(pm0){const pm=new Set([...pm0].filter(h=>/^area:/.test(h)||M.stackLegal(g,ids,h,F)||h==='1234'));
              for(const h of pm)if(!pe.has(h)){v('P2P-DEST','mío sí motor no '+h);return;}for(const h of pe)if(!pm.has(h)){v('P2P-DEST','motor sí mío no '+h);return;}}}}}}catch(e){}}
        if(res.steps%5!==0||g.pending)return;const ctl=M.controlMap(g);const bm=M.beachMap(g);
        for(const u of Object.values(g.units)){if(!u.hex||u.box||bm[u.hex]||u.hex==='1234')continue;const d=M.def(u);if(u.back?d.supplyBack:d.supplyFront)continue;
          const mine=M.supplyLand(g,u,{ctl});let e;try{e=R.supplied(g,En.getMap(),u,{noSea:true});}catch(x){e='ERR';}
          if(e==='ERR')continue;if(!!mine.ok!==!!e&&!(d.nation==='VLASOV')){v('SUP-OVERLAND',sc+' '+seed+' '+u.name+'@'+u.hex+' mío '+mine.ok+' motor '+e);return;}}}});}catch(e){out.exc.push(sc+' '+e.message.slice(0,100));continue;}
    out.steps+=r.steps;
    if(r.exceptions.length)out.exc.push(sc+':'+r.exceptions[0].msg.slice(0,100));
    for(const x of mon.viol)if(x.id!=='MON-EXC')out.viol.push({id:x.id,msg:x.msg.slice(0,160),game:sc+':'+seed,step:x.step});else out.exc.push('MON-EXC '+x.msg.slice(0,80));
    if(out.viol.length&&stopAtFirst)break;
  }
  out.ms=Date.now()-t0;return out;
}
module.exports={run,GAMES};
if(require.main===module){const r=run(process.argv[2]);console.log(JSON.stringify({...r,viol:r.viol.slice(0,5)},null,1));}
