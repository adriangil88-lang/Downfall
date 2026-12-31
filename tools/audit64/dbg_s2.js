const {loadDF,mkrng}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');
const DF=loadDF();const g0=DF.createGame('Campaign',1);const H=DF.En.getMap(g0).hexes;const cities=Object.keys(g0.cityControl);
const rng=mkrng(64777);
// reproducir secuencia: casos en orden
const cases=[['United Kingdom','FR','FR'],['African Colonies','FR','FR'],['African Colonies','NZ','NZ'],['United Kingdom','NZ','NZ'],['United Kingdom','US','US'],['United Kingdom','UK','UK'],['African Colonies','UK','UK']];
const BS={'United Kingdom':['North Sea','North Atlantic Ocean'],'African Colonies':['South Atlantic Ocean','Indian Ocean']};
let found=null;
outer:for(const [box,nat,flag] of cases)for(const A of BS[box]){const srcsAll=Object.keys(H).filter(h=>H[h].flag===flag&&H[h].kind==='land');if(!srcsAll.length)continue;
 for(let t=0;t<40;t++){const ctl={};for(const k of cities)ctl[k]=rng()<(t%2?0.5:0.2)?'AXIS':'WEST';if(box==='African Colonies'&&nat==='FR'&&A==='Indian Ocean'&&t===9){found=ctl;break outer;}}}



const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);for(const f of Object.values(g.fleets))f.area='Unused';for(const k of cities)g.cityControl[k]='WEST';
const fl=Object.values(g.fleets).find(f=>f.faction==='WEST');fl.area='Indian Ocean';fl.ready=true;fl.sunk=false;fl.strength=3;
const u=F.pick(DF,g,{faction:'WEST',nation:'FR',type:null,notBadge:true});u.hex=null;u.box='African Colonies';F.finish(g);const map=syncBeach(DF,g);
console.log(!!DF.R.supplied(g,map,u,{}));
