// audit65 — fuentes de suministro especiales (11, 10.5 Mulberry; Vlasov): modelo propio.
// Mulberry (marcador en mapa con Mulberry): fuente de suministro para unidades US, CA y UK (no FR/NZ) que lo alcanzan desde su hex de playa; VLASOV: fuentes 3230 y 3528 (bajo control Eje) sólo para su nacionalidad.
const {loadDF}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const MOV=require('./mov64');
const DF=loadDF();let comps=0,diffs=[];
const base=DF.createGame('Overlord',1);const H=DF.En.getMap(base).hexes;
function trial(sc,fac,nation,X,setup){const g=DF.createGame(sc,1);F.clearBoard(DF,g);for(const f of Object.values(g.fleets))f.area='Unused';g.weather='fair';
  const ideo=MOV.IDEO(fac);for(const k in g.cityControl)g.cityControl[k]=ideo;setup&&setup(g);const map=syncBeach(DF,g);
  let u;try{u=F.place(DF,g,X,{faction:fac,nation,type:null,notBadge:true});}catch(e){return null;}
  const r=!!DF.R.supplied(g,map,u,{});return r;}
// --- Mulberry
const BHX=DF.En.getMap(base).hexes;const BH=Object.keys(BHX).filter(h=>BHX[h].beachDir);
console.log('beach hexes con flecha',BH.map(h=>h+'->'+BHX[h].beachDir.target).join(' '));
for(const B of BH){const T=String(BHX[B].beachDir.target);
 for(const nat of ['US','CA','UK','NZ','FR'])for(const [where,X] of [['en playa',B],['en destino',T]]){
  const mk=mul=>g=>{g.beach.markers[0].status='map';g.beach.markers[0].hex=B;g.beach.markers[0].mulberry=mul;g.cityControl[B]='WEST';};
  const wm=trial(process.env.SC||'Campaign','WEST',nat,X,mk(true)),wn=trial(process.env.SC||'Campaign','WEST',nat,X,mk(false));
  if(wm===null)continue;comps++;
  // con Mulberry: US/CA/UK abastecidos (fuente a ≤1 hex del destino / en la playa); FR/NZ: igual que sin Mulberry (no es su fuente)
  const expect=['US','CA','UK'].includes(nat)?true:wn;
  if(wm!==expect)diffs.push({k:'mulberry',B,X,where,nat,wm,wn,expect});
  // la playa sin Mulberry no es fuente para nadie: US/CA/UK sin Mulberry no mejora lo que tiene FR/NZ (otras fuentes iguales para todos? no) -> sólo se registra
 }}
// --- VLASOV (OKH): fuentes 3230 y 3528 mientras las controle el Eje; otras unidades GE/otras naciones no la usan
const nb=(S)=>{const o=[S];const R=+S.slice(0,2),C=+S.slice(2);for(const [h,x] of Object.entries(H)){if(x.kind==='land'&&h!==S&&Math.abs(+h.slice(0,2)-R)<=1&&Math.abs(+h.slice(2)-C)<=1&&o.length<4)o.push(h);}return o;};
for(const S of ['3230','3528'])for(const X of nb(S))for(const ctl of ['AXIS','SOV','WEST']){
  const r=trial('Campaign','OKH','VLASOV',X,g=>{for(const q of ['3230','3528'])g.cityControl[q]=(q===S?ctl:'SOV');if(H[X].city||H[X].port)g.cityControl[X]=ctl;});if(r===null)continue;comps++;
  // si el hex X o S controlados por no-Eje el suministro Vlasov desaparece; sin otra fuente VLASOV en el mapa
  if(r!==(ctl==='AXIS'))diffs.push({k:'vlasov',S,X,ctl,r});
}
console.log('SRCFLAG65 comps',comps,'fallos',diffs.length);console.log(diffs.slice(0,8).map(d=>JSON.stringify(d)).join('\n'));
if(process.env.DBGV){for(const S of ['3230','3528'])for(const X of nb(S))console.log(S,X,trial('Campaign','OKH','VLASOV',X,g=>{g.cityControl['3230']='AXIS';g.cityControl['3528']='AXIS';}),trial('Campaign','OKH','VLASOV',X,g=>{g.cityControl['3230']='AXIS';g.cityControl['3528']='SOV';}),trial('Campaign','OKH','VLASOV',X,g=>{g.cityControl['3230']='SOV';g.cityControl['3528']='AXIS';}));}
