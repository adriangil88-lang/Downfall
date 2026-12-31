const {loadDF}=require('./lib');const {randomState}=require('./cmp_reach');const {syncBeach}=require('../audit63/supcmp');
const DF=loadDF();const {g}=randomState(DF,65508);const m=syncBeach(DF,g);
const u=Object.values(g.units).find(x=>x.hex==='1819');u.steps=6;console.log(u.faction,u.steps);
for(const r of [2,3,4]){
const g4=DF.CL.deserialize(DF.CL.serialize(g));const m4=syncBeach(DF,g4);
g4.combat={target:'1819',defIds:[u.id],retreat:null,stackedPartisans:[],defPartisans:[],decider:u.faction,F:'OKH',primary:null,flankers:[],ranged:[]};
g4.perf={F:'OKH',mp:0,movable:new Set(),usedUnits:new Set(),attackedHexes:new Set(),free:{done:0},p2p:0,naval:false};g4.pending={type:'apply_hits',side:'def',faction:u.faction,hits:7,options:[{id:u.id,canFlip:false,fortress:false}],partisans:[],retreatMax:9,fortSteps:0,canRetreat:true};
try{const res=DF.AT.decideHits(g4,m4,{losses:Array(Math.min(7-r,u.steps)).fill({id:u.id,kind:'step'}),retreatHexes:r});console.log(r,JSON.stringify(res.pending.options));}catch(e){console.log(r,'exc',e.message)}}
const near=[...new Set(Object.values(g.units).filter(x=>x.hex).map(x=>x.hex+':'+x.faction))];console.log(near.join(' '));
const en=Object.values(g.units).filter(x=>x.hex&&(x.faction==='OKH'||x.faction==='OKW')).map(x=>x.hex);console.log('enemy',en.join());
for(const h of ['1819','1820','1821','1921','2021','2120']){console.log(h,'inZoc',m.hexInZoc(h,en),'walk',m.walk(h).join('/'))}
for(const [a,b] of [['1819','1820'],['1820','1821'],['1821','1921'],['1921','2021']])console.log(a,b,m.sideInZoc(a,b,en),JSON.stringify(m.side(a,b)))
