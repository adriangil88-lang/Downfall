// audit64 — suministro de unidad en caja de área terrestre (UK/África/Oriente Medio) vía mar -> puerto de llegada -> SOLO raíl (rb 11: tras los 3 hexes terrestres sólo raíl). Mata S25.
const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const MOV=require('./mov64');
const DF=loadDF();
const g0=DF.createGame('Campaign',1);const m0=DF.En.getMap(g0);const H=m0.hexes;
const seas=Object.keys(DF.geo.sea);
const cases=[['United Kingdom','FR','FR'],['African Colonies','FR','FR'],['African Colonies','NZ','NZ'],['United Kingdom','NZ','NZ']];
let comps=0,diffs=[],T=0,Fc=0;
for(const [box,nat,flag] of cases){
  const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);for(const k in g.cityControl)g.cityControl[k]='WEST';
  const map=syncBeach(DF,g);const M=MOV.build(DF,g);
  const srcs=Object.keys(H).filter(h=>H[h].flag===flag&&H[h].kind==='land');
  // componentes de raíl
  const comp=new Map();let cid=0;for(const h of Object.keys(H)){if(H[h].kind!=='land'||comp.has(h))continue;const q=[h];comp.set(h,cid);while(q.length){const x=q.pop();for(const n of M.adj(x)){if(comp.has(n)||!M.side(x,n).rail)continue;comp.set(n,cid);q.push(n);}}cid++;}
  const BS={'United Kingdom':['North Sea','North Atlantic Ocean'],'African Colonies':['South Atlantic Ocean','Indian Ocean']};
  for(const A of BS[box]){
    const g2=DF.createGame('Campaign',1);F.clearBoard(DF,g2);for(const k in g2.cityControl)g2.cityControl[k]='WEST';
    for(const f of Object.values(g2.fleets))f.area='Unused';
    const fl=Object.values(g2.fleets).find(f=>f.faction==='WEST'&&f.area==='Unused');fl.area=A;fl.ready=true;fl.sunk=false;fl.strength=3;
    let u;try{u=F.pick(DF,g2,{faction:'WEST',nation:nat,type:null,notBadge:true});}catch(e){continue;}u.hex=null;u.box=box;F.finish(g2);
    const map2=syncBeach(DF,g2);
    // esperado: puerto P (de tierra, no playa) con A en portSeaAreas y componente de raíl con la bandera (o P es la fuente)
    const ports=Object.keys(H).filter(h=>H[h].kind==='land'&&H[h].port&&(H[h].portSeaAreas||[]).includes(A));
    const srcComp=new Set(srcs.map(h=>comp.get(h)));
    const areaPorts=null;
    const exp=ports.some(p=>srcs.includes(p)||(srcComp.has(comp.get(p))&&comp.get(p)!==undefined&&[...comp.keys()].filter(h=>comp.get(h)===comp.get(p)).length>1));
    // el área debe tener un puerto en el mar A: si no, el mar A no conecta con la caja => esperado false salvo que A sea contigua... (sólo comparamos si el motor dice true o el esperado es true y A pertenece a los mares del área)
    const eng=!!DF.R.supplied(g2,map2,u,{});
    comps++;
    if(exp&&!eng)diffs.push({box,nat,A,exp,eng,why:'esperado true (mar A->puerto->raíl->fuente) pero motor false'});
    if(!exp&&eng)diffs.push({box,nat,A,exp,eng,why:'motor true sin ruta de solo raíl'});
    if(exp)T++;else Fc++;
  }
}
console.log('SUPPORT64 comps',comps,'esp.true',T,'esp.false',Fc,'DIFFS',diffs.length);console.log(diffs.slice(0,12).map(d=>JSON.stringify(d)).join('\n'));
