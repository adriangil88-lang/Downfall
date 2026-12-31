const {loadDF}=require('./lib');const SUP=require('./sup63');const F=require('./forced');const {syncBeach}=require('./supcmp');
const DF=loadDF();const g=DF.createGame('Campaign',1);F.clearBoard(DF,g);g.weather='fair';
g.cityControl['3528']='SOV';g.cityControl['3433']='SOV';
const ax=(h,t)=>F.place(DF,g,h,{faction:'OKH',nation:'GE',type:t});
const so=(h,t)=>F.place(DF,g,h,{faction:'SOV',nation:'SU',type:t});
const U={};U.A=ax('3729','motorized');U.B=ax('3728','leg');U.C=ax('3628','leg');U.D=ax('3529','leg');U.E=ax('3430','leg');
so('3528','motorized');so('3630','shock');so('3631','leg');so('3530','leg');so('3431','motorized');so('3330','leg');so('3432','leg');
F.finish(g);syncBeach(DF,g);const M=SUP.build(DF,g);
const {z,occ}=M.enemyZoc('AXIS');
console.log('walk 3529',M.walk('3529').map(h=>h+(z.has(h)?'Z':'')+(occ.has(h)?'O':'')+':'+M.ctl(h)+':'+M.H[h].terrain).join(' '));
console.log('walk 3430',M.walk('3430').map(h=>h+(z.has(h)?'Z':'')+(occ.has(h)?'O':'')+':'+M.ctl(h)).join(' '));
for(const h of ['3628','3629','3729','3730','3627','3727','3728','3429','3329','3330','3428'])console.log(h,'ctl',M.ctl(h),'Z',z.has(h),'occ',occ.has(h),'walk',M.walk(h).join(','));
const opt={};
// repetir con F,G
const g2=DF.createGame('Campaign',1);F.clearBoard(DF,g2);g2.weather='fair';g2.cityControl['3528']='SOV';g2.cityControl['3433']='SOV';
const ax2=(h,t)=>F.place(DF,g2,h,{faction:'OKH',nation:'GE',type:t});const so2=(h,t)=>F.place(DF,g2,h,{faction:'SOV',nation:'SU',type:t});
const V={};V.A=ax2('3729','motorized');V.B=ax2('3728','leg');V.C=ax2('3628','leg');V.D=ax2('3529','leg');V.E=ax2('3430','leg');V.F=ax2('3329','leg');V.G=ax2('3328','motorized');
so2('3528','motorized');so2('3630','shock');so2('3631','leg');so2('3530','leg');so2('3431','motorized');so2('3330','leg');so2('3432','leg');F.finish(g2);syncBeach(DF,g2);
const o2={};const M2=SUP.build(DF,g2,o2);console.log('D',M2.trace(V.D),SUP.last.p);const o3={};const M3=SUP.build(DF,g2,o3);console.log('G',M3.trace(V.G),SUP.last.p);
