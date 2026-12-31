// audit67 T3 — datos de estrechos: los 6 pares fueron localizados POR IMAGEN (arrows67c.py: 12 flechas diagonales = 6 pares, cada par con un único lado tierra|tierra alineado). Esperado: strait ⇔ lado ∈ SET; los demás lados nunca strait.
const {loadDF}=require('./lib');const DF=loadDF();
const SET=new Set(['1820|1821','2216|2316','2734|2735','3515|3516','3718|3719','3918|4018']);
const g=DF.createGame('Campaign',1);const m=DF.En.getMap(g);let n=0,d=0,sw=0;const out=[];
for(const [h,x] of Object.entries(m.hexes)){for(const q of m.walk(h)){if(+h>+q)continue;const s=m.side(h,q);if(!s)continue;n++;const k=h+'|'+q;const exp=SET.has(k);if(!!s.strait!==exp){d++;out.push(k+' strait='+s.strait);}if(exp&&s.strait)sw++;}}
console.log('STRAIT67 sides',n,'found',sw,'DIFFS',d,out.slice(0,5).join(' '));
