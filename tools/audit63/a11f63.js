// audit63 — A11 (Heavy Tanks) tras Fate: M59/M60 como estados forzados. Dados forzados sobre g.rng.d6.
const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();const {En,CL}=DF;
const pre=[];
const PF='/home/claude/work/audit63/out/pre63.json';if(require('fs').existsSync(PF))pre.push(...JSON.parse(require('fs').readFileSync(PF)).slice(0,400));else{runGame(DF,{scenario:'Campaign',seed:18101,mode:'normal',maxSteps:2600,twin:false,monitors:[{before(g,a){if(a.t==='decide'&&a.d&&a.d.primary&&a.d.target&&pre.length<400)pre.push({ser:CL.serialize(g),a:JSON.parse(JSON.stringify(a))});}}]});}
console.log('declaraciones',pre.length);
const isArm=(DF)=>u=>{const d=DF.geo.unitDefs[u.gpid];return d&&/tank|mech/.test(JSON.stringify([u.back?d.typeFront:d.typeBack,d.typeFront,d.typeBack]));};
let cases=0,bad=[],ok=0,skipped=0;
function force(g,q){g.rng.d6=()=>{if(!q.length)throw new Error('dados agotados');return q.shift();};}
for(const sn of pre){
  const g0=CL.deserialize(sn.ser);const d=sn.a.d;const ids=[d.primary,...(d.flankers||[])];
  const ge=ids.map(i=>g0.units[i]).filter(u=>u&&u.faction==='OKH'||u&&u.faction==='OKW');
  if(!ge.length){skipped++;continue;}
  const F=g0.units[d.primary].faction;
  // variantes: first = [a,b] ; second = [c,d]
  const variants=[[[1,1],[6,6]],[[3,3],[6,4]],[[3,3],[4,5]],[[6,6],[1,1]],[[2,2],[2,3]],[[3,3],[2,2]],[[6,3],[6,4]],[[5,5],[1,3]],[[1,2],[3,6]]];
  for(const [r1,r2] of variants){
    const g=CL.deserialize(sn.ser);
    for(const f of ['OKH','OKW','SOV','WEST'])g.hands[f]=[];
    g.hands[F]=['A11'];g.hands[F==='OKH'?'SOV':'WEST']=F==='OKH'?['S1']:['W1'];
    const holder=F==='OKH'?'SOV':'WEST';
    const q=[r1[0],r1[1],r2[0],r2[1],1,1,1,1,1,1,1,1,1,1];force(g,q);
    let a=sn.a,got=null,fateSeen=false,mod=null,flipN=null,err=null,play=true;
    for(let k=0;k<30&&!err;k++){
      g.notices=[];try{En.step(g,a);}catch(e){err=e.message;break;}
      const r=(g.notices||[]).find(n=>n.type==='a11_roll');if(r)got=r;
      const p=g.pending;if(!p)break;
      if(p.type==='combat_cards'){const opt=(p.options||[]).some(x=>x.card==='A11');
        if(opt&&p.faction===F&&!g.__played&&p.cardType==='combat'){g.__played=1;a={t:'decide',d:{play:['A11']}};continue;}
        a={t:'decide',d:{play:[]}};continue;}
      if(p.type==='roll_fate'&&p.ctx&&p.ctx.kind==='a11'){fateSeen=true;mod=p.total-(p.roll[0]+p.roll[1]);a={t:'decide',d:{play:true}};continue;}
      if(p.type==='a11_flip'){flipN=p.n;break;}
      if(p.type==='fate_offer'||p.type==='roll_fate'){a={t:'decide',d:{play:false}};continue;}
      if(p.type==='react_offer'){a={t:'decide',d:{play:false}};continue;}
      if(p.type==='air_rebase'){a={t:'decide',d:p.options&&p.options.length?{hex:p.options[0]}:{area:p.areas[0]}};continue;}
      break;
    }
    if(!g.__played){skipped++;break;} // A11 no jugable en este ataque
    cases++;
    if(err){bad.push({why:'exc',err});continue;}
    if(!fateSeen){bad.push({why:'sin fate',r1,r2});continue;}
    // tirada final esperada = r2 + mod si el jugador del Fate la usó; la nueva tirada pasa por la misma rama (segunda oferta de fate descartada)
    const tot=r2[0]+r2[1]+mod;const want=tot>=10?2:tot>=5?1:0;
    if(!got){bad.push({why:'sin a11_roll',r1,r2});continue;}
    if(got.roll!==tot){bad.push({why:'roll',got:got.roll,tot,r1,r2});continue;}
    const eff=flipN==null?0:flipN;
    // si no hay blindados oponentes elegibles no hay pending: solo se comprueba got.flips
    if(got.flips!==want)bad.push({why:'flips',got:got.flips,want,tot});else if(flipN!=null&&flipN!==want)bad.push({why:'n',flipN,want});else ok++;
  }
  if(cases>=160)break;
}
console.log(JSON.stringify({cases,ok,skipped,bad:bad.length,ex:bad.slice(0,6)}));
