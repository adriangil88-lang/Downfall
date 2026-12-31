const {loadDF}=require('./lib');const {runGame}=require('./h61');const m61=require('./m61');const sup=require('./sup61');
const [,,eng,sc,seed,mode,at]=process.argv;const DF=loadDF(eng);const M=m61.build(DF);sup.make(M);const {R,En,CL}=DF;
runGame(DF,{scenario:sc,seed:+seed,mode,maxSteps:+at+1,twin:false,onStep:(g,a,n,res)=>{if(res.steps===+at){
 const ctl=M.controlMap(g);const bm=M.beachMap(g);const me='W';
 // desde cada puerto de NA y Mar del Norte controlado por Occidente: alcance por ferrocarril (hexes controlados W o nadie, sin ZOC enemiga)
 const ez=M.ezoc(g,'W');const occ={};for(const x of M.mapUnits(g))(occ[x.hex]=occ[x.hex]||[]).push(M.ideo(x.faction));
 const starts=[...(DF.geo.sea['North Atlantic Ocean'].ports||[]),...(DF.geo.sea['North Sea'].ports||[])].filter(h=>ctl[h]==='W');
 console.log('puertos W NA/NS',starts.join(','));
 const seen=new Set(starts);const st=[...starts];const blocked={};
 while(st.length){const c=st.pop();for(const o of M.walkAdj(c,bm)){const sd=M.side(c,o);if(!(sd&&sd.rail))continue;if(seen.has(o))continue;const cc=ctl[o];
   if(!(cc==='W'||cc===null)){blocked[o]='ctl '+cc;continue;}if((occ[o]||[]).some(i=>i==='A')){blocked[o]='enemigo';continue;}if(ez.has(o)&&!(occ[o]||[]).includes('W')){blocked[o]='zoc';continue;}seen.add(o);st.push(o);}}
 console.log('alcanza 1234?',seen.has('1234'),'1233',seen.has('1233'),'1133',seen.has('1133'),'n',seen.size);
 console.log('bloqueos relevantes',JSON.stringify(Object.entries(blocked).filter(([h])=>/^(1[0-9]\d\d)$/.test(h)).slice(0,20)));
}}});
