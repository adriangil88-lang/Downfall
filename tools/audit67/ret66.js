// audit66 T1 — rama «unidad sin camino de retirada» (rb 8 Paso 6; 1.A.1 apilamiento; 2.1.6 ZOC).
// Estados FORZADOS: un hex T interior (país soviético, sin playa/ME) con 1-2 defensores SOV y vecinos amigos llenos de forma desigual
// para que A (pocos pasos) quepa donde B (muchos) no. Modelo ESPERADO propio, escrito desde el texto:
//  - camino legal: cada hex del camino está un hex más lejos de T (distancia de rejilla), tierra, lado no impasable, sin ocupante enemigo, sin ZOC enemiga (aquí no hay enemigos),
//    el hex final cumple apilamiento (≤2 unidades de la misma ideología y ≤6 pasos).
//  - «puede retirarse un hex adicional si todos los caminos legales acabarían en violación de apilamiento» (no satisface impacto).
//  - «two units retreating may end in different hexes».
// Lecturas del libro para una unidad sin camino:  R1 (motor): se ofrece retirada si ALGUNA tiene camino; la que no, se elimina.
//                                                 R2 (estricta): sólo hay retirada si TODAS las supervivientes tienen camino (el libro: «retreat of ALL surviving defending units, if a legal retreat path is available»).
//                                                 R3: la unidad sin camino se queda donde está.
const {loadDF,mkrng}=require('./lib');const F=require('./forced');const fs=require('fs');
const DF=loadDF();const NS=+process.argv[2]||300,S0=+process.argv[3]||66000;
const map0=JSON.parse(fs.readFileSync(__dirname+'/mapdata66.json','utf8'));
const NB=new Map(),IMP=new Set();for(const s of map0.S){for(const [p,q] of [[s.a,s.b],[s.b,s.a]]){if(!NB.has(p))NB.set(p,[]);NB.get(p).push(q);}if(s.impassable||s.beach)IMP.add(s.a+'|'+s.b),IMP.add(s.b+'|'+s.a);}
const H=map0.H;const isLand=h=>H[h]&&H[h].kind==='land';
function dist(T){const D=new Map([[T,0]]);let fr=[T];for(let d=1;d<=5;d++){const nx=[];for(const h of fr)for(const n of NB.get(h)||[])if(!D.has(n)){D.set(n,d);nx.push(n);}fr=nx;}return D;}
function placeMax(g,hex,steps){const dd=DF.geo.unitDefs;for(const u of Object.values(g.units)){if(u.hex||u.removed||u.used63||u.faction!=='OKH'&&u.faction!=='OKW')continue;const d=dd[u.gpid];if(!d||d.maxSteps<steps)continue;if(u.back?d.supplyBack:d.supplyFront)continue;const t=u.back&&d.typeBack?d.typeBack:d.typeFront;if(/fort|airdrop|garrison/.test(t))continue;u.used63=true;u.hex=hex;u.box=null;u.steps=steps;return u;}throw new Error('sin unidad '+steps);}
function syncBeach(g){const m=DF.En.getMap(g);m.setBeach(((g.beach&&g.beach.markers)||[]).filter(x=>x.status==='map').map(x=>String(x.hex)));return m;}
const ends=(T,D,from,k,occ)=>{const out=new Set();const rec=(h,c)=>{if(c===k){out.add(h);return;}for(const n of NB.get(h)||[]){if(!isLand(n)||IMP.has(h+'|'+n)||D.get(n)!==D.get(h)+1)continue;
  if(H[n].beachDir||n==='1234')continue; // playa/ME: no en este banco (no hay marcadores de playa en el mapa)
  if((occ.get(n)||[]).some(u=>u.enemy))continue;rec(n,c+1);}};rec(from,0);return out;};
let SV=null;const stackOK=(h,ids,units,occ)=>{const there=(occ.get(h)||[]).filter(u=>!ids.includes(u.id)&&!SV.defIds.includes(u.id));const all=[...there.map(u=>u.steps),...ids.map(i=>SV.steps[i])];return all.length<=2&&all.reduce((a,b)=>a+b,0)<=6;};
const st={states:0,pend:0,stuckLone:0,stuckInGroup:0,groupStuck:0,r1r2diff:0,exec:0,elimStuck:0,canRetOnlyOne:0};const diffs=[];const ex={lone:null,grp:null,r1r2:null};
for(let k=(+process.env.K0||0);k<(process.env.K0?+process.env.K0+1:NS);k++){
  const rng=mkrng(S0+k);const g=DF.createGame('Campaign',S0+k);F.clearBoard(DF,g);g.weather='fair';
  for(const mk of g.beach.markers){mk.status='pending';mk.hex=null;}
  const m0=DF.En.getMap(g);
  // T: hex terrestre soviético interior con ≥5 vecinos de tierra del mismo país sin playa
  const land=Object.keys(H).filter(h=>isLand(h)&&!H[h].beachDir&&h!=='1234'&&(NB.get(h)||[]).filter(n=>isLand(n)&&!IMP.has(h+'|'+n)).length>=1);
  const smallRing=h=>{const D0=dist(h);const n1=(NB.get(h)||[]).filter(n=>isLand(n)&&!IMP.has(h+'|'+n)&&!H[n].beachDir&&n!=='1234');const n2=new Set();for(const n of n1)for(const q of NB.get(n)||[])if(isLand(q)&&D0.get(q)===2&&!IMP.has(n+'|'+q))n2.add(q);return n1.length>=1&&n1.length<=2&&n2.size<=4;};
  const T=rng.pick(rng()<0.8?land.filter(smallRing):land);const D=dist(T);
  const nbs=(NB.get(T)||[]).filter(n=>isLand(n)&&!IMP.has(T+'|'+n));
  // defensores
  const dsp=[{steps:rng()<0.5?1:2},{steps:4}];if(rng()<0.15)dsp.pop();if(rng()<0.1)dsp.reverse();
  const defs=[];try{for(const d of dsp)defs.push(placeMax(g,T,d.steps));}catch(e){continue;}defs.forEach(u=>{});
  // vecinos y hexes a distancia 2: ocupación amiga aleatoria para presionar el apilamiento
  const pressure=[...nbs];for(const n of nbs)for(const q of NB.get(n)||[])if(isLand(q)&&D.get(q)===2&&!pressure.includes(q))pressure.push(q);
  for(const h of pressure){if(H[h].beachDir||h==='1234')continue;const r=rng();const nU=r<0.1?0:r<0.9?1:2;for(let i=0;i<nU;i++){try{placeMax(g,h,nU===1?(rng()<0.8?4:3):1+rng.int(2));}catch(e){}}}
  F.finish(g);
  const mm=syncBeach(g);
  // ocupación por hex (modelo propio)
  const units=g.units;const occ=new Map();for(const u of Object.values(units)){if(!u.hex||u.removed)continue;if(!occ.has(u.hex))occ.set(u.hex,[]);occ.get(u.hex).push({id:u.id,steps:u.steps,enemy:false});}
  const defIds=defs.map(u=>u.id);
  // fortalezas entre los defensores: el modelo las excluye; evitamos colocarlas (tipo)
  const dd=DF.geo.unitDefs;const curType=u=>{const d=dd[u.gpid];return u.back?d.typeBack:d.typeFront;};
  if(defs.some(u=>/fortress|airdrop/.test(curType(u)||'')))continue;
  
  for(let hits=1;hits<=4;hits++){
    const g3=DF.CL.deserialize(DF.CL.serialize(g));const m3=syncBeach(g3);
    g3.perf=g3.perf||{};for(const f of Object.keys(g3.hands||{}))g3.hands[f]=[];
    g3.combat={target:T,defIds,retreat:null,stackedPartisans:[],defPartisans:[],decider:defs[0].faction,F:'SOV',primary:null,flankers:[],ranged:[],roll:{dice:[3,4],total:7,modified:7},result:{aHits:0,dHits:hits}};g3.pending=null;
    let res;try{res=DF.AT.afterRoll(g3,m3);}catch(e){diffs.push({k,T,hits,kind:'exc',msg:e.message});continue;}
    const P=res&&res.pending;if(!P||P.type!=='apply_hits'){diffs.push({k,T,hits,kind:'nopend'});continue;}
    st.pend++;
    // ESPERADO a nivel de pérdidas elegibles: para cada reparto de pérdidas (cada unidad pierde pasos), supervivientes y retirada r
    const cap=Math.ceil(hits/2);
    // Enumerar: nº de pasos perdidos por A y B (a,b), con a+b=hits-r (r=1..cap) (no se pierde más de los pasos de la unidad)
    for(let r=1;r<=cap;r++){const need=hits-r;
      const comb=[];if(defs.length===1){if(need<=defs[0].steps)comb.push([need]);}else{for(let a=0;a<=Math.min(need,defs[0].steps);a++){const b=need-a;if(b>=0&&b<=defs[1].steps)comb.push([a,b]);}}
      for(const loss of comb){
        const sv=defs.map((u,i)=>u.steps-loss[i]);const surv=defs.filter((u,i)=>sv[i]>0);if(!surv.length)continue;
        // lo que el libro permite: retirada sólo de supervivientes; sus caminos con el apilamiento de cada una por separado
        const opt={};let ext=false;
        for(const u of surv){const idx=defs.indexOf(u);const stk=(h)=>{const there=(occ.get(h)||[]).filter(x=>!defIds.includes(x.id));return there.length+1<=2&&there.reduce((s,x)=>s+x.steps,0)+sv[idx]<=6;};
          let w=[...ends(T,D,T,r,occ)].filter(stk);if(!w.length){w=[...ends(T,D,T,r+1,occ)].filter(stk);if(w.length)ext=true;}opt[u.id]=w;}
        SV={defIds,steps:Object.fromEntries(defs.map((u,i)=>[u.id,sv[i]]))};
        let gStuck=false;
        const feas=(om)=>{const rec=(i,asg)=>{if(i===surv.length){const by={};for(const [id,h] of Object.entries(asg))(by[h]=by[h]||[]).push(id);return Object.entries(by).every(([h,ids])=>stackOK(h,ids,g3.units,occ)&&true);}
          for(const h of om[surv[i].id]){asg[surv[i].id]=h;if(rec(i+1,asg))return true;}delete asg[surv[i].id];return false;};return rec(0,{});};
        if(surv.length>1&&surv.every(u=>opt[u.id].length)&&!feas(opt)){
          for(const u of surv){const idx=defs.indexOf(u);const stk=(h)=>{const there=(occ.get(h)||[]).filter(x=>!defIds.includes(x.id));return there.length+1<=2&&there.reduce((s,x)=>s+x.steps,0)+sv[idx]<=6;};
            const w2=[...ends(T,D,T,r+1,occ)].filter(stk);opt[u.id]=[...new Set([...opt[u.id],...w2])];}
          if(!feas(opt))gStuck=true;}
        const noPath=surv.filter(u=>!opt[u.id].length);
        // engine: construir el estado tras las pérdidas y mirar el pending retreat
        const losses=[];defs.forEach((u,i)=>{for(let j=0;j<loss[i];j++)losses.push({id:u.id,kind:'step'});});
        const need2=Math.min(hits-r,P.options.reduce((a,o)=>a+g3.units[o.id].steps+(o.canFlip?1:0),0));
        const g4=DF.CL.deserialize(DF.CL.serialize(g3));const m4=syncBeach(g4);g4.pending=JSON.parse(JSON.stringify(P));
        const canR=P.canRetreat&&r<=P.retreatMax;
        // R1: motor ofrece si canRetreat (alguna unidad previa con camino a 1 o 2). Esperado R1 = alguna defensora ORIGINAL con camino (r=1 ó 2)
        const orig=defs.map((u,i)=>{const stk=(h)=>{const there=(occ.get(h)||[]).filter(x=>!defIds.includes(x.id));return there.length+1<=2&&there.reduce((s,x)=>s+x.steps,0)+u.steps<=6;};return [1,2].some(x=>[...ends(T,D,T,x,occ)].some(stk));});
        const expCanR1=orig.some(Boolean);
        if(r===1&&loss.reduce((a,b)=>a+b,0)===hits-1&&!!P.canRetreat!==expCanR1)diffs.push({k,T,hits,kind:'canRetreat',eng:!!P.canRetreat,mine:expCanR1,orig});
        if(P.canRetreat&&r===P.retreatMax){const gx=DF.CL.deserialize(DF.CL.serialize(g3));const mx=syncBeach(gx);gx.pending=JSON.parse(JSON.stringify(P));
          const lossesX=[];const ne=Math.min(hits-(r+1),P.options.reduce((a,o)=>a+g3.units[o.id].steps+(o.canFlip?1:0),0));let okx=false;
          try{DF.AT.decideHits(gx,mx,{losses:lossesX,retreatHexes:r+1});okx=true;}catch(e){}
          st.over=(st.over||0)+1;if(okx)diffs.push({k,T,hits,r,kind:'retreat-over-max-accepted'});}
        if(!canR)continue;
        let res2;try{res2=DF.AT.decideHits(g4,m4,{losses,retreatHexes:r});}catch(e){continue;}
        const Q=res2&&res2.pending;if(!Q||Q.type!=='retreat')continue;st.states++;
        // opciones por unidad
        for(const u of surv){const got=new Set((Q.options[u.id]||[]).map(String));const w=new Set(opt[u.id]);
          const ge=Q.options[u.id]||[];
          // Nota: el motor, si no hay camino de r hexes, calcula r+1; mi modelo igual. Comparar conjuntos.
          for(const h of got)if(!w.has(h)&&!(Q.groupStuck))diffs.push({k,T,hits,r,u:u.id,kind:'eng-only',h});
          for(const h of w)if(!got.has(h)&&!(Q.groupStuck))diffs.push({k,T,hits,r,u:u.id,kind:'mine-only',h});}
        if(process.env.DBG&&hits===1){console.log('DBG',T,'defs',defs.map(u=>u.id+':'+u.steps).join(','),'r',r,'opt',JSON.stringify(opt),'eng',JSON.stringify(Q.options),'nbs',[...(NB.get(T)||[])].map(n=>n+':'+(isLand(n)?'L':'-')+':'+(occ.get(n)||[]).map(x=>x.steps+(x.enemy?'e':'')).join('+')+(IMP.has(T+'|'+n)?'!':'')).join(' '));}
        const myStuck=noPath.map(u=>u.id).sort().join(',');const enStuck=(Q.stuck||[]).slice().sort().join(',');
        if(myStuck!==enStuck)diffs.push({k,T,hits,r,kind:'stuck',eng:enStuck,mine:myStuck});
        if(noPath.length){ if(surv.length===1){st.stuckLone++;} else st.stuckInGroup++;
          if(!ex.lone&&surv.length===1)ex.lone={k,T,hits,r,loss,steps:defs.map(u=>u.steps),opt:JSON.stringify(opt)};
          // ejecutar: ¿se elimina la unidad sin camino? (R1)
          const asg={};for(const u of surv)if(opt[u.id].length)asg[u.id]=opt[u.id][0];
          const g5=DF.CL.deserialize(DF.CL.serialize(g4));const m5=syncBeach(g5);g5.pending=JSON.parse(JSON.stringify(Q));g5.perf={F:'SOV',mp:0,movable:new Set(),usedUnits:new Set(),attackedHexes:new Set(),free:{done:0},p2p:0,naval:false};
          try{DF.AT.decideRetreat(g5,m5,{moves:asg});st.exec++;for(const u of noPath){const uu=g5.units[u.id];if(uu.removed)st.elimStuck++;else diffs.push({k,T,hits,r,kind:'stuck-no-elim',u:u.id});}}catch(e){diffs.push({k,T,hits,r,kind:'exc-exec',msg:e.message});}
        }
        if(!noPath.length&&!gStuck&&surv.length>=1){ // «retreat of ALL surviving defending units»: omitir el destino de una unidad con camino debe rechazarse
          const asg2={};surv.forEach((u,i)=>{if(i>0)asg2[u.id]=opt[u.id][0];});
          const g6=DF.CL.deserialize(DF.CL.serialize(g4));const m6=syncBeach(g6);g6.pending=JSON.parse(JSON.stringify(Q));g6.perf={F:'SOV',mp:0,movable:new Set(),usedUnits:new Set(),attackedHexes:new Set(),free:{done:0},p2p:0,naval:false};
          let threw=false;try{DF.AT.decideRetreat(g6,m6,{moves:asg2});}catch(e){threw=true;}
          st.omit=(st.omit||0)+1;if(!threw)diffs.push({k,T,hits,r,kind:'omitir-destino-aceptado',u:surv[0].id});
          // y un destino que no está entre las opciones debe rechazarse
          const bad={};surv.forEach(u=>{bad[u.id]=opt[u.id][0];});bad[surv[0].id]='9999';
          let thr2=false;try{DF.AT.decideRetreat(DF.__x=g6,m6,{moves:bad});}catch(e){thr2=true;}if(!thr2)diffs.push({k,T,hits,r,kind:'destino-invalido-aceptado'});
        }
        if(!!Q.groupStuck!==gStuck)diffs.push({k,T,hits,r,kind:'groupStuck',eng:!!Q.groupStuck,mine:gStuck});if(Q.groupStuck)st.groupStuck++;
        // R1 vs R2: motor ofrece retirada (canR) pero una superviviente sin camino => R2 prohibiría
        if(noPath.length&&surv.some(u=>opt[u.id].length)){st.r1r2diff++;if(!ex.r1r2)ex.r1r2={k,T,hits,r,loss,steps:defs.map(u=>u.steps),opt:JSON.stringify(opt)};}
      }
    }
  }
}
console.log('RET66 NS',NS,JSON.stringify(st),'DIFFS',diffs.length);const by={};for(const d of diffs)by[d.kind]=(by[d.kind]||0)+1;console.log(JSON.stringify(by));console.log(diffs.slice(0,8).map(d=>JSON.stringify(d)).join('\n'));console.log('EX',JSON.stringify(ex));
