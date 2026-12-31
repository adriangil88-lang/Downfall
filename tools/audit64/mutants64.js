// audit64 — mutantes NUEVOS sobre engine_pretty.js (prettier de v070). Formato m(id,desc,find,repl). Prefijo K = superviviente de BK reevaluado.
const M=[];const m=(id,desc,find,repl)=>M.push({id,desc,find,repl});
// ---- BK supervivientes (se reevalúan con sondas propias)
m('K-S08','suministro: terreno difícil sólo mira origen','(ss(e.hexes[m], A(m)) || ss(e.hexes[h.h], A(h.h))) && !j.rail','ss(e.hexes[h.h], A(h.h)) && !j.rail');
m('K-S25','suministro Oeste: ruta inicial por tierra 0 (área)','startN: 3,\n                startArr:','startN: 0,\n                startArr:');
m('K-A02','apilamiento: 3 unidades','return t.length <= 2 &&','return t.length <= 3 &&');
m('K-A03','apilamiento: 7 pasos','<= (i ? 4 : 6)','<= (i ? 4 : 7)');
m('K-A04','apilamiento: playa simple 6','<= (i ? 4 : 6)','<= (i ? 6 : 6)');
m('K-A06','avance: Eje avanza por lado de playa','!(V(o.faction) === "AXIS" && (l.side(o.hex, r.target) || {}).beach) &&','');
m('K-A07','avance: hasta 3 unidades','max: 2,\n            info: "El hex qued','max: 3,\n            info: "El hex qued');
// ---- coste de movimiento / terreno
m('N01','coste: colinas 1','ls = { clear: 1, hills: 2,','ls = { clear: 1, hills: 1,');
m('N02','coste: bosque 1','forest: 2, mountains: 2, swamp: 2 }','forest: 1, mountains: 2, swamp: 2 }');
m('N03','coste: montaña 3','mountains: 2, swamp: 2 }','mountains: 3, swamp: 2 }');
m('N04','coste: pantano 1','mountains: 2, swamp: 2 }','mountains: 2, swamp: 1 }');
m('N05','río sin coste extra','(n.river || n.beach || n.strait) && (i += 1);','(n.beach || n.strait) && (i += 1);');
m('N06','playa sin coste extra','(n.river || n.beach || n.strait) && (i += 1);','(n.river || n.strait) && (i += 1);');
m('N07','estrecho sin coste extra','(n.river || n.beach || n.strait) && (i += 1);','(n.river || n.beach) && (i += 1);');
m('N08','ferrocarril cuesta 0','if (n.rail) return { cost: 1, rail: !0, diffNonRail: !1 };','if (n.rail) return { cost: 0, rail: !0, diffNonRail: !1 };');
m('N09','ferrocarril cuesta 2','if (n.rail) return { cost: 1, rail: !0, diffNonRail: !1 };','if (n.rail) return { cost: 2, rail: !0, diffNonRail: !1 };');
m('N10','terreno difícil: sólo destino','let o = xr(s, r) || xr(t, r);','let o = xr(s, r);');
m('N11','terreno difícil: sólo origen','let o = xr(s, r) || xr(t, r);','let o = xr(t, r);');
m('N12','montaña siempre difícil','return (\n        (e.terrain === "mountains" && l === "snow") ||','return (\n        (e.terrain === "mountains") ||');
m('N13','pantano difícil con nieve (no barro)','(e.terrain === "swamp" && l === "mud")','(e.terrain === "swamp" && l === "snow")');
m('N14','difícil: permite 2º hex del camino','if ((A && v.path.length > 1) || v.mp < j) continue;','if ((A && v.path.length > 2) || v.mp < j) continue;');
m('N15','difícil: no consume hasta 0 (conserva PM)','let _ = A ? 0 : v.mp - j,','let _ = v.mp - j,');
m('N16','alcance: PM<coste permitido','if ((A && v.path.length > 1) || v.mp < j) continue;','if ((A && v.path.length > 1) || v.mp + 1 < j) continue;');
// ---- ZOC / unidades enemigas / fronteras
m('N17','ZOC: no detiene al entrar','l.hexInZoc(m, o) && x.add(m),','false,');
m('N18','ZOC: lados con espina ignorados','l.sideInZoc(d, m, o) ||\n              !at(e, l, n, d, m)','!at(e, l, n, d, m)');
m('N19','hex enemigo atravesable','c.has(m) ||\n              f.has(m) ||','f.has(m) ||');
m('N20','hex de otra ideología atravesable','c.has(m) ||\n              f.has(m) ||','c.has(m) ||');
m('N21','hex ME sin restricción de bando','(m === Zs && s !== "WEST") ||','');
m('N22','Eje puede cruzar playa','(n !== "WEST" && (l.side(d, m) || {}).beach) ||','(false) ||');
m('N23','Soviético también no cruza playa','(n !== "WEST" && (l.side(d, m) || {}).beach) ||','(n === "OKH" && (l.side(d, m) || {}).beach) ||');
m('N24','partisano no cuesta iniciativa','s === "AXIS" && u.has(m) ? 1 : 0','0');
m('N25','partisano cuesta a todos','s === "AXIS" && u.has(m) ? 1 : 0','u.has(m) ? 1 : 0');
m('N26','ZOC: cualquier unidad enemiga proyecta (fortaleza/aérea)','.filter((d) => fa.zocUnit(d) && Kl(le(d.faction), s))','.filter((d) => Kl(le(d.faction), s))');
m('N27','walk: cabeza de playa sin restricción de lado','(o.beachheadPort && String(o.beachDir.target) !== i) ||','false ||');
m('N28','walk: hexside impasable ignorado','(u && u.impassable) || n.push(i);','n.push(i);');
m('N29','sideInZoc: impasable proyecta ZOC','if (n && n.impassable) return !1;','');
m('N30','ZOC sin el propio hex','r || ((r = new Set([a, ...this.walk(a)])), this._zoc.set(a, r)),','r || ((r = new Set([...this.walk(a)])), this._zoc.set(a, r)),');
m('N31','fronteras: Eje sujeto a A.4','let s = le(a);\n      if (s === "AXIS") return !0;','let s = le(a);');
m('N31b','fronteras (combate bc): Eje sujeto a A.4','let s = V(a.faction);\n      if (s === "AXIS") return !0;','let s = V(a.faction);');
m('N32','fronteras: sin unidades propias en el país no bloquea','o.some((c) => le(c.faction) === s) ||','false ||');
m('N33','fronteras: Eje en el país abre paso','o.some((c) => le(c.faction) === "AXIS") ||','false ||');
m('N34','fronteras: país vacío no abre','o.some((c) => le(c.faction) === "AXIS") ||\n        !o.length','o.some((c) => le(c.faction) === "AXIS") ||\n        false');
m('N35','fronteras: partisano propio no abre','f.some((c) => c.faction === s) ||','false ||');
// ---- apilamiento
m('N36','ME: no-Oeste puede entrar','return le(r) !== "WEST"\n          ? !1','return false\n          ? !1');
m('N37','ME: mezcla de ideologías permitida','          : !Nr(e, a).some((o) => le(o.faction) !== "WEST");','          : true;');
m('N38','apilamiento: mezcla de ideologías','if (Nr(e, a).some((o) => le(o.faction) !== le(r) && !l.includes(o.id)))','if (false)');
m('N39','apilamiento: Mulberry cuenta como playa simple','(o) => o.status === "map" && !o.mulberry && o.hex === String(a),','(o) => o.status === "map" && o.hex === String(a),');
m('N40','apilamiento: marcador de playa sin estado','(o) => o.status === "map" && !o.mulberry && o.hex === String(a),','(o) => !o.mulberry && o.hex === String(a),');
m('N41','apilamiento: pasos cuentan 1 por unidad','t.length <= 2 && t.reduce((o, f) => o + f.steps, 0)','t.length <= 2 && t.reduce((o, f) => o + 1, 0)');
// ---- avance
m('N42','avance decide: acepta 3','if (s.length > 2) throw','if (s.length > 3) throw');
m('N43','avance opciones: sin apilamiento','Qa.stackOk(e, [o.id], r.target, r.F) &&\n          !(r.target === me().ME_HEX','true &&\n          !(r.target === me().ME_HEX');
m('N44','avance decide: sin comprobar apilamiento','if (!Qa.stackOk(e, s, r.target, r.F))\n        throw new Error("l\\xEDmite de apilamiento");\n      for (let t of s) e.units[t].hex = r.target;','for (let t of s) e.units[t].hex = r.target;');
m('N45','avance decide: repetidos aceptados','if (new Set(s).size !== s.length)\n        throw new Error("unidad repetida en el avance");','');
m('N46','avance: aunque haya partisanos en el hex','!Hl(e, r.target).length &&\n          !gt(e, r.target).filter((o) => !o.removed).length,','!Hl(e, r.target).length,');
m('N47','avance: fortaleza voltear siempre','let o = n.active.includes("FORT");','let o = true;');
// ---- alcance aéreo
m('N48','alcance aéreo élite 4','(t.range || (t.elite ? 5 : 4))','(t.range || (t.elite ? 4 : 4))');
m('N49','alcance aéreo normal 5','(t.range || (t.elite ? 5 : 4))','(t.range || (t.elite ? 5 : 5))');
m('N50','alcance aéreo estricto','i <= (t.range ||','i < (t.range ||');
m('N51','caja aérea: distancia +0','i =\n            1 +\n            Math.min(','i =\n            0 +\n            Math.min(');
m('N52','caja aérea: distancia +2','i =\n            1 +\n            Math.min(','i =\n            2 +\n            Math.min(');
// ---- W19 lanzamiento aéreo
m('N53','W19 condición: empate basta','a.length > r.length ||\n        (a.length === r.length','a.length >= r.length ||\n        (a.length === r.length');
m('N54','W19 condición: élite >=','a.filter((n) => n.elite).length > r.filter((n) => n.elite).length)','a.filter((n) => n.elite).length >= r.filter((n) => n.elite).length)');
m('N55','W19: unidad ya volteada sirve','!r.removed &&\n            !r.back &&\n            pe.curType(r) === "airborne"','!r.removed &&\n            pe.curType(r) === "airborne"');
m('N56','W19: distancia 3','Lt.dist(l, r.hex, n) <= 2,','Lt.dist(l, r.hex, n) <= 3,');
m('N57','W19: distancia 1','Lt.dist(l, r.hex, n) <= 2,','Lt.dist(l, r.hex, n) <= 1,');
m('N58','W19: objetivos en cualquier hex','l.hexes[n].kind === "land" &&\n              Lt.dist','Lt.dist');
m('N59','W19 condición: compara con OKH','r = l.filter((n) => n.faction === "OKW");','r = l.filter((n) => n.faction === "OKH");');
// ---- Overlord 14 iniciativa
m('N60','Overlord p2p: Oeste también paga','xe(e) &&\n        N(n) !== "WEST" &&','xe(e) &&\n        true &&');
m('N61','Overlord p2p: SOV paga siempre','(n !== "SOV" ||','(true ||');
m('N62','Overlord p2p: SOV paga con flota de cualquiera','(u) => u.area === f && !u.removed && N(u.faction) === "AXIS",','(u) => u.area === f && !u.removed,');
m('N63','Overlord p2p: flota hundida cuenta','(u) => u.area === f && !u.removed && N(u.faction) === "AXIS",','(u) => u.area === f && N(u.faction) === "AXIS",');
m('N64','Overlord p2p: cuesta 2','let f = Bi.advance(e.init, n, 1);\n        Ae(e, "initiative", {\n          faction: n,\n          amount: 1,','let f = Bi.advance(e.init, n, 2);\n        Ae(e, "initiative", {\n          faction: n,\n          amount: 2,');
m('N65','Overlord p2p: cualquier ruta paga','Yl.includes(f) &&','true &&');
m('N66','p2p límite 7 pasos (Zc)','if (s.perf.p2p + o > 6)','if (s.perf.p2p + o > 7)');
m('N67','p2p límite 7 pasos (destinos)','e.perf.p2p + a.reduce((n, s) => n + e.units[s].steps, 0) > 6','e.perf.p2p + a.reduce((n, s) => n + e.units[s].steps, 0) > 7');
// ---- rebase aéreo
m('N68','rebase área UK: +0','s[c] = 1 + Math.min(...b.map((p) => sn(l, a.hex, p)))','s[c] = 0 + Math.min(...b.map((p) => sn(l, a.hex, p)))');
m('N69','rebase: ignora áreas en el mínimo','...n.map((f) => sn(l, a.hex, f)),\n              ...Object.values(s),','...n.map((f) => sn(l, a.hex, f)),');
m('N70','rebase ME: sólo 1233','"Middle East": ["1233", "1133"],','"Middle East": ["1233"],');
m('N71','rebase: sin área alcanzable no se retira sólo si faltan hexes','!n.length && !Object.keys(s).length','!n.length');
m('N72','rebase: ZOC sin zocUnit','(t) => $().zocUnit(t) && (nn(t.faction) === "AXIS") != (r === "AXIS"),','(t) => (nn(t.faction) === "AXIS") != (r === "AXIS"),');
m('N73','rebase: apilada con amigo también se mueve','if (n.some((t) => String(t.hex) === String(a.hex) && nn(t.faction) === r))\n        return !1;','');
m('N74','rebase: puede quedarse en el mismo hex','.filter((f) => String(f) !== String(a.hex)),','.filter((f) => true),');
// ---- Recruit / Mechanize
m('N75','Recruit: 5 pasos','n: 4,\n                maxShock: r === "SOV" ? 1 : null,','n: 5,\n                maxShock: r === "SOV" ? 1 : null,');
m('N76','Recruit: SOV sin límite de choque','maxShock: r === "SOV" ? 1 : null,\n                mustMinor: n,','maxShock: null,\n                mustMinor: n,');
m('N77','Recruit: Eje sin obligación de minor','mustMinor: n,\n                addCandidates: Sa.addCandidates(e, l, r, "inf"),','mustMinor: false,\n                addCandidates: Sa.addCandidates(e, l, r, "inf"),');
m('N78','Mechanize: OKW 2 pasos','mechSteps: { OKW: 1, OKH: 2,','mechSteps: { OKW: 2, OKH: 2,');
m('N79','Mechanize: WEST 1 paso','SOV: 2, WEST: 2 },','SOV: 2, WEST: 1 },');
m('N80','Mechanize aplicar: añade 2','i.steps += 1;\n        } else if (t.kind === "flip")','i.steps += 2;\n        } else if (t.kind === "flip")');
m('N81','Mechanize aplicar: voltear sin lado blindado','if (!t.hasArmoredBack) throw new Error("sin lado blindado");','');
m('N82','Mechanize aplicar: no exige suministro','if (!i || !r(i)) throw new Error("unidad no elegible " + t.id);','if (!i) throw new Error("unidad no elegible " + t.id);');
m('N83','Recruit aplicar: no exige suministro','if (!f || f.steps >= o.max || !n(f))','if (!f || f.steps >= o.max)');
m('N84','Recruit aplicar: añade a plena fuerza','if (!f || f.steps >= o.max || !n(f))','if (!f || f.steps > o.max || !n(f))');
m('N85','Recruit aplicar: entrada sin fuente de suministro','if (!s(o.id, o.hex))\n            throw new Error("hex sin fuente de suministro v\\xE1lida");','');
// ---- suministro adicional
m('N86','suministro: ferrocarril por difícil permitido','(ss(e.hexes[m], A(m)) || ss(e.hexes[h.h], A(h.h))) && !j.rail','(ss(e.hexes[m], A(m)) || ss(e.hexes[h.h], A(h.h))) && false');
m('N87','suministro: tras 3 hexes sin raíl permitido','if (h.n >= 3 && !g) continue;','');
m('N88','suministro: clima Egipto/Libia no se fuerza','/^(Egypt|Libya)/.test((e.hexes[F] || {}).country || "")\n                ? "fair"\n                : r.weather;','false\n                ? "fair"\n                : r.weather;');
module.exports=M;
if(require.main===module){const s=require('fs').readFileSync(__dirname+'/engine_pretty.js','utf8');let bad=0;for(const x of M){const c=s.split(x.find).length-1;if(c!==1){bad++;console.log('ANCLA',x.id,c);}}console.log('mutantes',M.length,'anclas malas',bad);}
