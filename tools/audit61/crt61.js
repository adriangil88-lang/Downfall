// Tabla de combate transcrita por mí desde «PAC 1.jpg» (Land Combat Table). Formato "A/D" con prefijos S (s0) y sufijo G.
// columnas -4..+8; filas ≤2,3,...,11,≥12
const RAW={
 2:'5/0 5/0 4/0 3/0 3/0 2/0 2/0 1/0 1/1 1/1 1/1 1/1 1/2',
 3:'4/0 4/0 3/0 2/0 2/1 1/0 1/0 1/1 0/1 1/2 0/2G 1/2 0/3',
 4:'3/0 3/0 3/0 2/1 1/0 1/0 1/1 0/1 1/2 0/2G 1/3 0/3 0/3',
 5:'3/0 3/0 2/0 1/0 1/0 1/1 1/1 0/1 1/2G 0/2 0/3 0/3 0/3',
 6:'3/0 2/0 2/1 1/0 1/0 1/1 1/1 1/2G 0/2 1/3 0/3 1/4 1/4G',
 7:'3/0 2/0 1/0 1/0 1/1 1/1 0/1 1/2 1/3 S0/3 S0/3 S0/4 S0/4',
 8:'2/0 2/0 1/0 1/1 0/1 0/1 1/2G S0/2 S0/3 0/3 1/4 0/4G 0/4',
 9:'2/0 1/0 1/0 1/1 0/1 S0/1 S0/2 1/3 0/3 0/3 0/4G 0/4 0/5',
 10:'1/0 1/1 1/1 0/1 S0/1 1/2G 0/2 0/3 0/3 1/4G 0/4 0/4 0/5',
 11:'1/1 0/1 0/1 S0/1 1/2 0/2 0/2 0/3 0/3G 0/4 0/4 0/4 0/5',
 12:'0/1 0/2 0/2 0/2 0/2 0/3 0/3 0/4G 0/4 0/5 0/5 0/5 0/6G'};
const TAB={};
for(const r in RAW){TAB[r]=RAW[r].split(' ').map(c=>{const m=/^(S?)(\d)\/(\d)(G?)$/.exec(c);if(!m)throw new Error('crt '+r+' '+c);return {a:+m[2],d:+m[3],s:!!m[1],g:!!m[4]};});}
// resultado para (diff, dado modificado)
function lookup(diff,roll){const col=Math.max(-4,Math.min(8,diff))+4;const row=Math.max(2,Math.min(12,roll));return TAB[row][col];}
module.exports={TAB,lookup};
