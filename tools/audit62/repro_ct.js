// reproduce un caso guardado: node repro_ct.js file
const fs=require('fs');const {loadDF}=require('./lib');const {build}=require('./geom');const {make}=require('./mon62');
const DF=loadDF();const G=build(DF);const {En,CL}=DF;
const f=JSON.parse(fs.readFileSync(process.argv[2]));const g=CL.deserialize(f.pre);const mon=make(DF,{G});
let a=f.a;const id=f.id,role=f.role;
for(let k=0;k<14;k++){mon.before(g,a);g.notices=[];En.step(g,a);const nots=g.notices;mon.after(g,a,nots,{steps:k});const q=g.pending;if(!q)break;
 if(q.type==='combat_cards'){const opt=(q.options||[]).some(x=>x.card===id);console.log('stage',q.role,q.cardType,q.faction,'opt',opt,'hand',JSON.stringify(g.hands));const want=q.role===role&&q.cardType===(mon.cm.CARD[id].card_type==='hq'?'hq':'combat');a={t:'decide',d:{play:want&&opt?[id]:[]}};continue;}
 if(q.type==='air_rebase'){a={t:'decide',d:q.options.length?{hex:q.options[0]}:{area:q.areas[0]}};continue;}
 if(q.type==='combat_confirm'){const ct=mon.ctxOf(g);const m=mon.cm.model(g,ct,mon.playedOf(g));console.log('PREVIEW',JSON.stringify(q.preview),'ctx',JSON.stringify(g.combat.ctx));console.log('MODEL',JSON.stringify(m));
  console.log('att',ct.att.map(u=>u.faction+' '+u.name+'@'+u.hex+' '+u.steps+(u.back?'b':'')+' '+G.type(u)+' '+G.def(u).nation+(G.elite(u)?' E':'')+(G.consc(u)?' C':'')+' iso'+(u.iso||0)));
  console.log('def',ct.def.map(u=>u.faction+' '+u.name+'@'+u.hex+' '+u.steps+' '+G.type(u)+' '+G.def(u).nation+(G.elite(u)?' E':'')+(G.consc(u)?' C':'')),'partsDef',ct.partsDef.length,'tgt',ct.tgt,JSON.stringify(G.H[ct.tgt]).slice(0,200),'wx',g.weather,'T',g.turn,'played',JSON.stringify(mon.playedOf(g)));
  console.log('defSide',g.combat.defSide,'decider',g.combat.decider,JSON.stringify(g.combat.airInfo));console.log('air',JSON.stringify(Object.values(g.air).filter(x=>x.hex).map(x=>x.faction+x.hex+(x.elite?'E':'')+'d'+G.dist(x.hex,ct.tgt))));
  a={t:'decide',d:{ok:true}};continue;}
 if(q.type==='react_offer'||q.type==='fate_offer'){a={t:'decide',d:{play:false}};continue;}
 if(q.type==='a11_flip'){a={t:'decide',d:{}};continue;}
 break;}
console.log(JSON.stringify(mon.vc),JSON.stringify(mon.viol.slice(0,3)).slice(0,600));
