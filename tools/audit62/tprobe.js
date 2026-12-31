// Sonda unitaria de las tablas de modificadores (rb 8, pasos 3-4): se llama a strengths/dieMods del motor con entradas construidas y se compara con la fórmula del libro escrita aquí.
const {loadDF}=require('./lib');const DF=loadDF();const IT=DF.__IT;let n=0,bad=0;const ex=[];
const U=(o)=>({pips:1,shock:false,active:false,elite:false,conscript:false,german:false,western:false,category:'infantry',ideology:'axis',...o});
function expStr(defHex,side,defs,clear,partStack){let b=0;
  const noTer=partStack&&defs.some(d=>d.ideology==='axis');
  if(!noTer){if(defHex.city||(defHex.port&&(!defHex.beachheadPort||defHex.mulberry)))b+=1;
    if(!clear){if(defHex.terrain==='hills'||defHex.terrain==='forest')b+=2;if(defHex.terrain==='mountains'||defHex.terrain==='swamp')b+=3;}
    if(side.river)b+=1;if(side.beach)b+=2;if(side.strait)b+=3;}return b;}
for(const terrain of ['clear','hills','forest','mountains','swamp'])for(const city of [0,1])for(const port of [0,1])for(const bp of [0,1])for(const mul of [0,1])
for(const river of [0,1])for(const beach of [0,1])for(const strait of [0,1])for(const clear of [0,1])for(const ps of [0,1]){
  const defs=[U({ideology:'axis',pips:2})];const hex={terrain,city:!!city,port:!!port,beachheadPort:!!bp,mulberry:!!mul};
  const e={primary:[U({ideology:'soviet',pips:3})],flankers:[]};const l={units:defs,hex,acrossSide:{river:!!river,beach:!!beach,strait:!!strait},partisanStacked:!!ps};
  const r=IT.strengths(e,l,{weather:'mud',clearTerrain:!!clear});const want=2+expStr(hex,l.acrossSide,defs,clear,ps);n++;
  if(r.d!==want){bad++;if(ex.length<4)ex.push(JSON.stringify({terrain,city,port,bp,mul,river,beach,strait,clear,ps,got:r.d,want}));}}
// dieMods
for(const wx of ['fair','snow','mud'])for(const fort of [0,1])for(const air of [-2,0,2])for(const dr of [0,1])for(const iso of [0,-1,-3])for(const ev of [0,1])for(const hq of [0,1,-1])for(const cards of [[],[1],[1,-1],[2]]){
  const a={weather:wx,airSuperiority:air,airdropInDefHex:!!dr,isolation:iso,eventBonus:ev,hqCombatDrm:hq,wxCards:cards};
  let want=hq+ev+cards.reduce((s,t)=>s+t*({fair:2,snow:1,mud:0}[wx]),0)-(fort?2:0)-(wx==='snow'?2:0)-(wx==='mud'?3:0)+air+(dr?2:0)+iso;
  const got=IT.dieMods({primary:[],flankers:[]},{hex:{fortress:!!fort}},a);n++;if(got!==want){bad++;if(ex.length<8)ex.push(JSON.stringify({a,fort,got,want}));}
  const a2={...a,weatherOverride:'fair'};const w2=hq+ev+cards.reduce((s,t)=>s+t*2,0)-(fort?2:0)+air+(dr?2:0)+iso;const g2=IT.dieMods({primary:[],flankers:[]},{hex:{fortress:!!fort}},a2);n++;if(g2!==w2){bad++;if(ex.length<8)ex.push('OVR '+JSON.stringify({a2,g2,w2}));}}
// armados / aire / élite / conscripto / alemán / occidental / flanco / shock
for(const wx of ['fair','snow','mud'])for(const neg of [0,1])for(const ger of [0,1])for(const nf of [0,1,2])for(const shock of [0,1])for(const eA of [0,1])for(const eD of [0,1])for(const cA of [0,1])for(const cD of [0,1])for(const wA of [0,1])for(const gD of [0,1]){
  const att=[U({ideology:'soviet',pips:3,category:'armored',german:!!ger,shock:!!shock,active:true,elite:!!eA,conscript:!!cA,western:!!wA})];
  const fl=[];for(let i=0;i<nf;i++)fl.push(U({ideology:'soviet',pips:1,category:'armored',german:!!ger}));
  const def=[U({ideology:'axis',pips:2,elite:!!eD,conscript:!!cD,german:!!gD})];
  const r=IT.strengths({primary:att,flankers:fl},{units:def,hex:{terrain:'clear'},acrossSide:{}},{weather:wx,negateArmored:!!neg,hqBonusAtt:1,hqBonusDef:2,eliteAirAtt:1,eliteAirDef:0});
  const all=[...att,...fl];let A=3+1+nf;A+=nf;/*flankers cuentan 1 c/u (+ armado)*/ A-=nf;
  A=3+1/*hq*/+nf/*flanqueo*/+(shock?1:0);
  const armN=all.length;if(!neg){if(wx==='snow')A+=armN;if(wx==='fair')A+=all.reduce((s,u)=>s+(u.german?2:1),0);}
  let D=2+2;const eAt=all.filter(u=>u.elite).length+1,eDf=(eD?1:0)+0;if(eAt>eDf)A+=1;else if(eDf>eAt)D+=1;
  const cAt=all.filter(u=>u.conscript).length,cDf=cD?1:0;if(cAt>cDf)A-=1;else if(cDf>cAt)D-=1;
  if(all.some(u=>u.german))A+=1;if(gD)D+=1;if(all.some(u=>u.western))A+=1;
  n++;if(r.a!==A||r.d!==D){bad++;if(ex.length<10)ex.push(JSON.stringify({wx,neg,ger,nf,shock,eA,eD,cA,cD,wA,gD,got:[r.a,r.d],want:[A,D]}));}}
console.log(JSON.stringify({n,bad,ex}));
