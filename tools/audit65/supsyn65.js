// audit64 — S08 reforzado con terreno SINTÉTICO (se modifica temporalmente el mapa en memoria): un hex m difícil (montaña+nieve / pantano+barro) entre X (unidad) y la fuente S.
// rb Supply: «The path can be traced into or out of a difficult hex only through rail hexsides» (entrar Y salir). Esperado = DFS propio; sólo se cuentan casos donde lectura liberal==conservadora.
const {loadDF,mkrng}=require('./lib');const F=require('../audit63/forced');const {syncBeach}=require('../audit63/supcmp');const MOV=require('./mov64');
const DF=loadDF();const g0=DF.createGame('Campaign',1);const m0=DF.En.getMap(g0);const H=m0.hexes;
const rng=mkrng(64909);const AMB=[];let comps=0,diffs=[],certT=0,certF=0,amb=0;const NS=+process.env.NSRC||25;
const flags=Object.keys(H).filter(k=>H[k].flag==='SU'&&H[k].kind==='land'&&!/^(Egypt|Libya)/.test(H[k].country||''));
const pickSrc=[];for(let i=0;i<NS;i++)pickSrc.push(flags[Math.floor(rng()*flags.length)]);
const variants=[['mountains','snow'],['swamp','mud']];
for(const S of pickSrc)for(const [terr,w] of variants){
  const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.weather=w;for(const f of Object.values(g.fleets))f.area='Unused';for(const k in g.cityControl)g.cityControl[k]='SOV';
  const map=syncBeach(DF,g);const M0=MOV.build(DF,g);
  const nb=M0.adj(S).filter(n=>M0.isLand(n)&&!M0.isBeach(n)&&H[n].kind==='land'&&!H[n].port&&g.cityControl[n]===undefined);
  for(const mh of nb.slice(0,3)){
    const xs=M0.adj(mh).filter(x=>x!==S&&!H[x].flag&&M0.isLand(x)&&!M0.isBeach(x)&&H[x].kind==='land'&&!M0.adj(S).includes(x)&&!/^(Egypt|Libya)/.test(H[x].country||''));
    for(const X of xs.slice(0,3))for(const r1 of [0,1])for(const r2 of [0,1]){
      const saveT=H[mh].terrain;const s1=map.side(X,mh),s2=map.side(mh,S);if(!s1||!s2)continue;const sv=[s1.rail,s2.rail];
      H[mh].terrain=terr;s1.rail=!!r1;s2.rail=!!r2;
      try{
        const M=MOV.build(DF,g);const diffH=h=>(M.terr(h)==='mountains'&&w==='snow')||(M.terr(h)==='swamp'&&w==='mud');
        const best=(lib)=>{let ok=false;const seen=new Set();const rec=(h,k)=>{if(H[h].flag==='SU'&&g.cityControl[h]==='SOV'){ok=true;return;}for(const n of M.adj(h)){if(!M.isLand(n)||M.isBeach(n))continue;const sd=M.side(h,n);const rail=!!sd.rail;if(!rail&&(diffH(h)||diffH(n)))continue;const nk=lib?(rail?k:k+1):k+1;if(nk>3)continue;const key=n+'|'+nk;if(seen.has(key))continue;seen.add(key);rec(n,nk);if(ok)return;}};rec(X,0);return ok;};
        const lib=best(true),con=best(false);
        const g2=DF.createGame('Campaign',1);F.clearBoard(DF,g2);g2.weather=w;for(const f of Object.values(g2.fleets))f.area='Unused';for(const k in g2.cityControl)g2.cityControl[k]='SOV';
        let u;try{u=F.place(DF,g2,X,{faction:'SOV',nation:'SU',type:null,notBadge:true});}catch(e){continue;}
        const map2=syncBeach(DF,g2);const eng=!!DF.R.supplied(g2,map2,u,{});comps++;
        if(con&&!eng)diffs.push({S,mh,X,terr,r1,r2,exp:'true',eng});else if(!lib&&eng)diffs.push({S,mh,X,terr,r1,r2,exp:'false',eng});
        else if(lib!==con){amb++;AMB.push({src:'supsyn',S,mh,X,terr,r1,r2,lib,con,eng});}else if(lib)certT++;else certF++;
      }finally{H[mh].terrain=saveT;s1.rail=sv[0];s2.rail=sv[1];}
    }}
}
console.log('SUPSYN comps',comps,'certT',certT,'certF',certF,'ambig',amb,'DIFFS',diffs.length);console.log(diffs.slice(0,6).map(d=>JSON.stringify(d)).join('\n'));

require('fs').writeFileSync('out/amb_supsyn65.json',JSON.stringify(AMB));console.log('AMB',AMB.length);
