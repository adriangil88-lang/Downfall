// Procedimiento de eventos forzado (10.1 paso 5): se coloca una carta arriba del mazo en el turno T y se mira qué queda como pendiente.
// Texto: E15 (Continuation War) «si se revela en el turno 5 o posterior» -> E18; E14 en turnos 7-8 -> E19; E4/E7/E13 se retiran al revelarse en el turno 8 y se revela otra.
const {loadDF}=require('./lib');const {makePlayer}=require('./players61');const DF=loadDF();const {CL,En}=DF;
const snap=require('fs').readFileSync('out/e9/e9_husky.json','utf8');
const exp=(c,T)=>c==='E15'&&T>=5?'E18':c==='E14'&&T>=7?'E19':(['E4','E7','E13'].includes(c)&&T===8)?'SKIP':c;
let n=0,bad=0;const out=[];
for(const [c,T] of [['E15',3],['E15',4],['E15',5],['E15',6],['E15',8],['E14',5],['E14',6],['E14',7],['E14',8],['E4',7],['E4',8],['E7',8],['E13',8],['E13',7],['E2',8]]){
  const g=CL.deserialize(snap);g.turn=T;g.events.draw=g.events.draw.filter(x=>x!==c);g.events.draw.unshift(c);g.events.draw.splice(1,0,'E10');
  const second=g.events.draw[1];const pl={};for(const f of ['SOV','WEST','OKH','OKW'])pl[f]=makePlayer(DF,{seed:5+f.charCodeAt(0),mode:'normal'});
  const before=g.events.pending;let ok=false;
  for(let k=0;k<60;k++){const f=(g.pending&&g.pending.faction&&pl[g.pending.faction])?g.pending.faction:(g.active||'SOV');if(!g.pending)for(const x in pl)pl[x].resetMenus();let ch;try{ch=pl[f].choose(g);En.step(g,ch.a);}catch(e){out.push("ERR "+e.message.slice(0,100));break;}
    if(g.events.pending&&g.events.pending!==before){ok=true;break;}}
  const want=exp(c,T);const w=want==='SKIP'?(g.events.draw[0]===c?'?':null):want;n++;
  const got=g.events.pending;let verdict;
  if(!ok)verdict='NOEVT';else if(want==='SKIP')verdict=(got!==c&&(g.events.removed||[]).includes(c))?'OK':'BAD';else verdict=got===want?'OK':'BAD';
  if(verdict!=='OK')bad++;out.push(c+' T'+T+' -> pendiente '+got+' esperado '+want+' '+verdict);}
console.log(out.join('\n'));console.log('casos',n,'malos',bad);
