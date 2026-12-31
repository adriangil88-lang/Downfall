const {loadDF}=require('./lib');const DF=loadDF();const {TAB}=require('./crt61');const geo=DF.geo.combat;
let bad=0;console.log(Object.keys(geo.rows));
for(const r of Object.keys(TAB)){const e=geo.rows[r==2?'<=2':r==12?'>=12':r];if(!e){console.log('row missing in engine',r);continue;}
 for(let c=0;c<13;c++){const x=TAB[r][c],y=e[c];if(x.a!==y.a||x.d!==y.d||x.s!==y.s||x.g!==y.g){bad++;console.log('DIFF row',r,'col',c-4,JSON.stringify(x),JSON.stringify(y));}}}
console.log('crt diffs',bad);
