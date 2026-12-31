// audit65 — marcador de clima sobre la pista de iniciativa (rb 1.H, 1.I, 5.1, 12 y el ejemplo impreso: «avanza 3 espacios hasta 91 y sigue desde 1… no puede pasar del marcador de iniciativa más adelantado»).
// Modelo propio (posición absoluta = circ*91+pos): el clima sólo se mueve cuando el marcador de la facción que tira no está por detrás; se coloca en el marcador, avanza la tirada,
// tope = marcador de iniciativa más adelantado; pasar de 91 = nuevo turno; periodos 1-30 / 31-60 / 61-91 (imagen Turn Track); newPeriod si cambia de periodo o hay nuevo turno.
const fs=require('fs');const {loadSrc,mkrng,enginePath}=require('./lib');
let src=fs.readFileSync(enginePath(),'utf8');
src=src.replace(/updateWeather:\s*(\w+),/,'updateWeather:globalThis.__UW=$1,').replace(/periodOf:\s*(\w+),/,'periodOf:globalThis.__PO=$1,').replace(/advance:\s*(\w+),/,'advance:globalThis.__AD=$1,').replace(/weatherFor:\s*(\w+),\s*newTurn:\s*(\w+)/,'weatherFor:globalThis.__WF=$1,newTurn:globalThis.__NT=$2');
const DF=loadSrc(src);const UW=DF.__ctx.__UW,PO=DF.__ctx.__PO;const AD=DF.__ctx.__AD,WF=DF.__ctx.__WF,NT=DF.__ctx.__NT;const rng=mkrng(65909);
const per=p=>p>=61?3:p>=31?2:1;const N=91;
let n=0,bad=[];
for(let i=0;i<20000;i++){
  const base=rng.int(91)+1;
  const mk={};for(const F of ['SOV','WEST','OKH','OKW']){const d=rng.int(60);let ab=base+d;mk[F]={pos:((ab-1)%N)+1,circ:Math.floor((ab-1)/N)};}
  const lagging=rng()<0.15;
  let wab=rng()<0.5?base-rng.int(30):base+rng.int(40);if(wab<1)wab=1;
  const w={pos:((wab-1)%N)+1,circ:Math.floor((wab-1)/N)};
  if(lagging&&w.circ>0)w.circ--;
  const F=rng.pick(['SOV','WEST','OKH','OKW']);const roll=1+rng.int(12);
  const init={markers:JSON.parse(JSON.stringify(mk)),weather:{...w}};
  const abs=x=>x.circ*N+x.pos;
  // esperado
  const w0=abs(w),m0=abs(mk[F]);let exp;
  if(w0>m0)exp={moved:false,newPeriod:null,newTurn:false,w:{...w}};
  else{
    const i0=per(w.pos||1);const o=w.circ<mk[F].circ;
    let furthest=Math.max(...Object.values(mk).map(abs));let t=m0+roll;if(t>furthest)t=furthest;
    // nuevo turno si se pasa de la vuelta del marcador de la facción
    const circ0=mk[F].circ;const newTurnWrap=t>(circ0+1)*N;const nc=newTurnWrap?circ0+1:circ0;const np=t-nc*N;
    const nt=newTurnWrap||o;const b=per(np);
    exp={moved:true,newTurn:nt,newPeriod:(b!==i0||nt)?b:null,w:{pos:np,circ:nc}};
  }
  const got=UW(init,F,roll);n++;
  const ok=got.moved===exp.moved&&!!got.newTurn===!!exp.newTurn&&(got.newPeriod||null)===(exp.newPeriod||null)&&init.weather.pos===exp.w.pos&&init.weather.circ===exp.w.circ;
  if(!ok)bad.push({i,F,roll,mk,w,got,exp,now:init.weather});
  if(i<91&&PO(i+1)!==per(i+1))bad.push({k:'periodOf',pos:i+1,got:PO(i+1),want:per(i+1)});
}
// tabla de Turn Track (leída de las imágenes turntrack*.png): turno -> clima de los 3 periodos
const TT={1:['snow','snow','snow'],2:['fair','mud','fair'],3:['fair','fair','mud'],4:['snow','snow','snow'],5:['fair','mud','fair'],6:['fair','fair','mud'],7:['snow','snow','snow'],8:['fair','fair','end']};
for(let t=1;t<=8;t++)for(let p=1;p<=3;p++){n++;if(WF(t,p)!==TT[t][p-1])bad.push({k:'tabla',t,p,got:WF(t,p)});}
for(let t=1;t<=7;t++){const e={turn:t,weather:'x',events:{discardPile:[],draw:[],spent:null},decks:{},units:{},fleets:{},air:{},orders:{},cup:[]};n++;try{NT(e,{shuffle(){}});}catch(x){bad.push({k:'newTurn exc',t,x:String(x)});continue;}if(e.turn!==t+1||e.weather!==TT[t+1][0])bad.push({k:'newTurn',t,got:e.weather,turn:e.turn});}
// avance del marcador de iniciativa: +n espacios; tras el 91 vuelve al 1 (circ+1) y la ficha pending se marca al pasar por un espacio de evento
for(let i=0;i<5000;i++){const pos=1+rng.int(91),circ=rng.int(2),k=1+rng.int(12);const r={pos,circ};const e={markers:{OKH:r},nextSeq:1};n++;
 const abs=circ*91+pos+k;const ep=((abs-1)%91)+1,ec=Math.floor((abs-1)/91);AD(e,'OKH',k);if(r.pos!==ep||r.circ!==ec)bad.push({k:'advance',pos,circ,roll:k,got:{...r},want:{pos:ep,circ:ec}});}
console.log('WX65 casos',n,'fallos',bad.length);console.log(bad.slice(0,4).map(x=>JSON.stringify(x)).join('\n'));
