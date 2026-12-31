// A28 Volksgrenadiers: ¿se ofrecen unidades no élite de la reserva? cuenta pendientes noElite con pool no vacío y si la entrada se acepta
const {loadDF}=require('./lib');const {runGame}=require('./h61');const DF=loadDF();const st={noElite:0,poolNonEmpty:0,enterOK:0,rej:0};
for(const [sc,sd] of [['Campaign',+process.argv[2]||17003],['Campaign',+process.argv[3]||17005],['Husky',17006],['Overlord',17007]]){
 const r=runGame(DF,{scenario:sc,seed:sd,mode:'normal',twin:false,maxSteps:2600,onStep:(g,a)=>{const p=g.pending;if(p&&p.type==='reinforce'&&p.noElite&&!p._c){p._c=1;st.noElite++;if(p.pool&&p.pool.length)st.poolNonEmpty++;}
  if(a&&a.t==='decide'&&a.d&&a.d.assign&&a.d.assign.some(x=>x.kind==='enter'))st.enterOK++;}});st.rej+=r.rejects.length;}
console.log(JSON.stringify(st));
