// audit64 — S25 reforzado: unidad en caja (UK/África) -> mar -> puerto P (controlado) -> SOLO raíl por hexes de control amigo/ninguno -> fuente con bandera (rb Supply).
// Control de ciudades aleatorio (semilla fija); esperado por BFS propio sobre lados de raíl.
const {loadDF,mkrng}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const MOV=require('./mov64');
const DF=loadDF();const g0=DF.createGame('Campaign',1);const H=DF.En.getMap(g0).hexes;
const cases=[['United Kingdom','FR','FR'],['African Colonies','FR','FR'],['African Colonies','NZ','NZ'],['United Kingdom','NZ','NZ'],['United Kingdom','US','US'],['United Kingdom','UK','UK'],['African Colonies','UK','UK']];
const BS={'United Kingdom':['North Sea','North Atlantic Ocean'],'African Colonies':['South Atlantic Ocean','Indian Ocean']};
let comps=0,diffs=[],T=0,Fc=0;const N=+process.env.NTRIAL||40;const rng=mkrng(64777);
const cities=Object.keys(g0.cityControl);
for(const [box,nat,flag] of cases)for(const A of BS[box]){
  const srcsAll=Object.keys(H).filter(h=>H[h].flag===flag&&H[h].kind==='land');if(!srcsAll.length)continue;
  for(let t=0;t<N;t++){
    const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);for(const f of Object.values(g.fleets))f.area='Unused';
    for(const k of cities)g.cityControl[k]=rng()<(t%2?0.5:0.2)?'AXIS':'WEST';
    const fl=Object.values(g.fleets).find(f=>f.faction==='WEST');fl.area=A;fl.ready=true;fl.sunk=false;fl.strength=3;
    let u;try{u=F.pick(DF,g,{faction:'WEST',nation:nat,type:null,notBadge:true});}catch(e){break;}u.hex=null;u.box=box;F.finish(g);const map=syncBeach(DF,g);const M=MOV.build(DF,g);
    // A.2: hex no-ciudad = ideología de la ciudad más cercana (camino de marcha); empate = ninguna
    const dW=new Map(),dA=new Map();const bfs=(srcs,D)=>{let fr=srcs.slice();for(const x of fr)D.set(x,0);let k=0;while(fr.length){k++;const nx=[];for(const x of fr)for(const n of M.adj(x)){if(D.has(n)||!M.isLand(n)||M.isBeach(n))continue;D.set(n,k);nx.push(n);}fr=nx;}};
    bfs(cities.filter(c=>g.cityControl[c]==='WEST'),dW);bfs(cities.filter(c=>g.cityControl[c]==='AXIS'),dA);
    const ctl=h=>{if(g.cityControl[h]!==undefined)return g.cityControl[h];const a=dW.has(h)?dW.get(h):1e9,b=dA.has(h)?dA.get(h):1e9;return a<b?'WEST':b<a?'AXIS':null;};const okh=h=>{const c=ctl(h);return c===null||c==='WEST';};
    const ports=Object.keys(H).filter(h=>H[h].kind==='land'&&H[h].port&&!H[h].beachheadPort&&(H[h].portSeaAreas||[]).includes(A)&&ctl(h)==='WEST');
    const isSrc=h=>H[h].flag===flag&&ctl(h)==='WEST';
    let exp=false,via=null;const seen=new Set();let fr=ports.slice();for(const p of fr)seen.add(p);const par=new Map();
    while(fr.length&&!exp){const x=fr.pop();if(isSrc(x)){exp=true;via=x;break;}for(const n of M.adj(x)){if(seen.has(n)||!M.side(x,n).rail||!okh(n))continue;seen.add(n);par.set(n,x);fr.push(n);}}
    if(flag==='NZ'&&A==='Indian Ocean')exp=true; // área Oriente Medio (bandera NZ) alcanzable por Basra desde el Índico
    const eng=!!DF.R.supplied(g,map,u,{});comps++;if(exp!==eng){const pth=[];let c=via;while(c){pth.push(c);c=par.get(c);}diffs.push({box,nat,A,t,exp,eng,pth,ports:ports.length})};exp?T++:Fc++;
  }
}
console.log('SUPPORT2 comps',comps,'esp.true',T,'esp.false',Fc,'DIFFS',diffs.length);console.log(diffs.slice(0,40).map(d=>JSON.stringify(d)).join('\n'));
