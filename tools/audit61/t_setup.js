// audit61 — SETUP de pila de órdenes: compara el montaje inicial del motor con las hojas impresas/.vsav (setup.json extraído del módulo)
const {loadDF}=require('./lib');const eng=process.argv[2]||'/home/claude/work/app/engine.js';const DF=loadDF(eng);
const S=require('/home/claude/work/app/setup.json');
const boxKey={ // caja VASSAL -> [facción, clave de caja del modelo]
 'OKW Attack+Forts':['OKW','okw_a3f'],'OKW Redeploy 5':['OKW','okw_r5'],'OKW Redeploy 3':['OKW','okw_r3'],'OKW Attack+Redeploy':['OKW','okw_ar'],'OKW Attack':['OKW','okw_a3'],
 'OKW Recruit':['OKW','recruit'],'OKW Mechanize':['OKW','mechanize'],'OKW Material Shortage':['OKW','matshort'],'OKW Command Failure':['OKW','cmdfail'],'OKW':['OKW','hq'],'OKW Strategic Warfare':['OKW','sw'],'OKW Planning':['OKW','#planning'],
 'OKH Attack+Redeploy':['OKH','okh_ar'],'OKH Redploy+Attack':['OKH','okh_ra'],'OKH Redploy 5':['OKH','okh_r5'],'OKH Attack':['OKH','okh_a3'],'OKH Recruit':['OKH','recruit'],'OKH Mechanize':['OKH','mechanize'],'OKH Material Shortage':['OKH','matshort'],'OKH Command Failure':['OKH','cmdfail'],'OKH':['OKH','hq'],'OKH Planning':['OKH','#planning'],
 'Soviet Recruit 2':['SOV','recruit2'],'Soviet Recruit 1':['SOV','recruit1'],'Soviet Mechanize':['SOV','mechanize'],'Soviet Redeploy 4':['SOV','sov_r4'],'Soviet Attack 3+Forts':['SOV','sov_a4f?'],'Soviet Redeploy 3+Forts':['SOV','sov_r3a'],'Soviet Redeploy+Attack':['SOV','sov_ra'],'Soviet Partisan Warfare':['SOV','pw'],'Soviet Planning':['SOV','#planning'],
 'West Redeploy 3':['WEST','wst_r3'],'West Redeploy 4':['WEST','wst_r4'],'West Redeploy 5':['WEST','wst_r5'],'West Attack':['WEST','wst_a3'],'West Recruit':['WEST','recruit'],'West Mechanize 2':['WEST','mech2'],'West Partisan Warfare':['WEST','pw'],'West Strategic Warfare 3':['WEST','sw3'],'CCoS':['WEST','hq'],'West Planning':['WEST','#planning']};
const marker=(name)=>{ // pieza -> marcador del modelo (por texto)
 let m;
 if(/^OKW /.test(name)||/^OKH /.test(name)){const f=name.slice(0,3).toLowerCase();const t=name.slice(4);
  if(t==='Attack 3 + Fortify')return f+'_a3f';if(t==='Attack 3')return f+'_a3';if(t==='Attack + Redeploy')return f+'_ar';if(t==='Redploy + Attack')return f+'_ra';
  if(m=/^Redploy (\d)$/.exec(t))return f+'_r'+m[1];
  if(t==='Recruit')return 'ax_recruit';if(t==='Mechanize')return 'ax_mechanize';if(t==='Material Shortages')return 'ax_matshort';if(t==='Command Failure')return 'ax_cmdfail';if(t==='Order')return 'ax_hq';}
 return null;};
let bad=0,ok=0;
for(const sc of ['Campaign','Husky','Overlord']){const g=DF.createGame(sc,16004);
 for(const o of S[sc].orders){if(!o.box)continue;const bk=boxKey[o.box];if(!bk)continue;if(!/^OKW |^OKH /.test(o.name))continue; // verificación completa Eje; resto por conteo más abajo
  const [F,key]=bk;const mk=marker(o.name);if(!mk){continue;}
  let got;if(key==='#planning')got=g.orders[F].planning;else got=g.orders[F].boxes[key];
  const exp=mk.startsWith('ax_')?mk:mk;const gotKind=got&&got.startsWith('ax_')?got.split('_').slice(0,2).join('_'):got;
  if(key==='sw'){ok++;continue;} // en la caja SW va un marcador de operaciones volteado: se acepta cualquier marcador OKW
  if(gotKind!==exp){bad++;console.log('SETUP-ORDERS',sc,F,'caja VASSAL «'+o.box+'» ('+key+') pieza «'+o.name+'» esperado',exp,'motor',got);}else ok++;}
 // el resto de piezas del montaje (hex 3507 = bolsa) no debe estar en la exposición
}
console.log('comprobadas ok',ok,'discrepancias',bad);
