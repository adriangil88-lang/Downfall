# progress audit63
- [setup] carpeta creada, lib.js propio (respeta ENGINE, default rel2 v069), h61/players61 copiados (arnés neutro).
- [t6] 24 partidas en marcha en bg (jobs.txt → out/g/*.json, out/games.log), semillas 18001-18004.
- [t2] sup63.js (modelo propio de suministro) + supcmp.js + supfuzz.js: Husky 18101 3840 comprobaciones, 0 diffs (primera pasada).
- [t4] Kattegat (Aalborg 3918 + Copenhague 3719 | Kiel 3618) y Suez (1133+Port Said 1233) CONFIRMADOS en imagen = datos del motor.
- [t1] ejemplos: Supply1 (56/56 ok en motor y modelo), Supply2, interceptación 9.1, impasables, Burdeos, ZOC2: ok. HALLAZGO: Cassino 2220|2120 sin ferrocarril en motor (libro, ejemplo «Difficult terrain», dice rail; imagen también) → MAP-RAIL-2220-2120.
- [t4] MAPA rail: confirmado en imagen: FALTA 2120|2220 (libro+imagen), FALTA 3415|3515 (Rotterdam–Ámsterdam), probable FALTA 3109|3010 (Brest–St Nazaire). SOBRAN (sin ferrocarril en imagen): 3016|3116, 3230|3329, 3233|3332, 3422|3521, 3528|3628. Callejones 2127, 2742, 4325 OK (salen a zona fuera de juego/fuente SU). Lago Peipus (3927|4028, 4027|4028) = OPEN-LAKE. Rios: escaneo de 256 lados, 16 débiles meandros = ambiguos.
- [t2] Modelo de suministro propio vs R.supplied: ~200k comprobaciones unidad (Campaign/Husky/Overlord, estados de partida+perturbados, con/sin beach), 0 diferencias tras corregir el MODELO (áreas Oriente Medio, control de playas, 1234 West) y artefactos de fuzz (flotas Overlord, 1234).
- [t3] Guard (E8) propio: 20 casos/78 guardias/457 elegibles, 0 diffs. Recruit/Mechanize candidatos+entrada+flip: Campaign 80 estados 0 diffs.
M39 OK (engine excludes non-West in advance 39743, move 38026, retreat 67449) - me63.js
A11 fate branch forced: a11f63.js 45/45 OK (M59/M60 covered)
dbglib acepta pretty; ovfuzz: Overlord remoción OKH flotas 0 diffs; battery63 pendiente (mutantes sobre engine_pretty.js, hash idéntico a v069)
[reanudado tras reinicio] Partidas 24/24 OK (rej0 twin0 exc0). Hecho: a11f63 45/45, m39f63, ovfuzz 0 diffs, battery63.js, mutants63.js (80 anclas OK), data63.js, corpus out/corpus_*.json.
Pendiente: runmut.js (mutantes, resultados en out/mut.jsonl), parche engine_v070 (mapa), RULESAUDIT_audit63.md, NOVERIF63.md, handback.
mutantes: runmut.js en curso (out/mut.jsonl); extra63.js sonda Mulberry; parche apply_v070.py+engine_v070.js ok (Cassino fixed, ex_supply 56/56); partidas v070 3/3 ok
mutantes 80 listos (mut.jsonl+mut2.jsonl), sondas extra63/extra2/seafuzz/ovfuzz; v070 partidas extreme lanzadas; faltan docs RULESAUDIT_audit63.md y handback
TODO COMPLETO: docs escritos; solo handback
