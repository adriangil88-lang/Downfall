// Tabla de órdenes transcrita por mí de las imágenes «Orders Soviet OKW.jpg» y «Orders West OKH.jpg» (coste de iniciativa,
// PM, ataques, tipos activos). Se compara con geo.orders (t_ord.js) y alimenta el monitor de iniciativa.
const ORD={
 SOV:{sov_r4:{c:5,mp:4,at:0,act:'FORT INF ARM'},sov_r3:{c:4,mp:3,at:0,act:'INF ARM'},sov_r3a:{c:3,mp:3,at:0,act:'FORT ELITE PARTISAN'},sov_ra:{c:10,mp:3,at:2,act:'MOT SHOCK ARM'},
   sov_a3:{c:5,mp:0,at:3,act:'SHOCK ARM'},sov_a4f:{c:7,mp:0,at:4,act:'FORT INF SHOCK ARM'},sov_a4:{c:6,mp:0,at:4,act:'INF ARM'}},
 OKW:{okw_r5:{c:5,mp:5,at:0,act:'FORT INF ARM'},okw_r4:{c:4,mp:4,at:0,act:'FORT INF ARM'},okw_r3:{c:3,mp:3,at:0,act:'INF ARM NAVAL'},okw_ra:{c:10,mp:3,at:2,act:'MOT ARM'},
   okw_ar:{c:10,mp:3,at:2,act:'ARM'},okw_a3f:{c:7,mp:0,at:3,act:'FORT INF ARM'},okw_a3:{c:7,mp:0,at:3,act:'INF ARM'}},
 WEST:{wst_r5:{c:4,mp:5,at:0,act:'INF ARM NAVAL'},wst_r4:{c:3,mp:4,at:0,act:'INF ARM NAVAL'},wst_r3:{c:2,mp:3,at:0,act:'AIRB ARM NAVAL'},wst_ra:{c:9,mp:3,at:2,act:'MOT AIRB ARM'},
   wst_ar:{c:9,mp:3,at:2,act:'AIRB ARM PARTISAN'},wst_a3a:{c:6,mp:0,at:3,act:'INF AIRB ARM'},wst_a3:{c:6,mp:0,at:3,act:'INF ARM'}},
 OKH:{okh_r5:{c:5,mp:5,at:0,act:'FORT INF ARM'},okh_r4:{c:4,mp:4,at:0,act:'FORT INF ARM'},okh_r3:{c:3,mp:3,at:0,act:'INF ARM NAVAL'},okh_ra:{c:10,mp:3,at:2,act:'MOT ARM'},
   okh_ar:{c:10,mp:3,at:2,act:'ARM'},okh_a3f:{c:7,mp:0,at:3,act:'FORT INF ARM'},okh_a3:{c:7,mp:0,at:3,act:'INF ARM'}}};
// órdenes generales: coste por tipo y facción (imágenes)
const GEN={recruit:{SOV:16,WEST:15,OKW:21,OKH:21},mechanize:{SOV:16,WEST:15,OKW:12,OKH:18},sw:{WEST:8,OKW:18},pw:{SOV:7,WEST:7},matshort:2,cmdfail:2,planning:1,reseed:3};
module.exports={ORD,GEN};
