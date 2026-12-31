## v070 — audit63 (oráculo BK independiente)

Motor auditado: `Downfall_digital/engine.js` v069 (no modificado). Parche propuesto: `engine_v070.js` (copia) generado por `apply_v070.py`.
Oráculo nuevo, escrito desde el TEXTO del libro y la imagen del mapa; sólo se reutiliza el arnés neutro (`h61.js`, `players61.js`; `lib.js` propio respeta `ENGINE`).

### 1. Tabla de tareas
| # | Tarea | Resultado | Código |
|---|-------|-----------|--------|
| 1 | Ejemplos impresos como estados forzados | Suministro 1 (56/56, buen tiempo y nieve), Suministro 2 (+ variantes negativas), interceptación 9.1 (7 vs 4 → paga 3; ej. 13 vs 6 → 0), lados impasables 2619/2620, control de Burdeos, ZOC ej. 2 (estrecho 2734/2735): OK. **Terreno difícil de Cassino: FALLA en v069** (dato de mapa, §2) y pasa en v070. Rebase/alcance aéreo, Avance, Recruit y Mechanize, Guardias p.33, Airdrop: ver NOVERIF63 | `ex_supply.js`, `ex_misc.js` |
| 2 | Modelo de suministro independiente (tierra, mar, puertos, Mulberry/playas, raíl, ZOC, fortalezas) | ~330 000 comparaciones unidad×estado (Campaign/Husky/Overlord, con/sin `beach`, estados de partida + perturbados, fuzz marítimo con flotas en cualquier mar y control aleatorio de Kiel/Aalborg/Copenhague/Suez/Port Said, Overlord con retirada real de flotas OKH): 0 diferencias persistentes tras corregir 3 falsos positivos del MODELO y 3 artefactos del fuzz (§4) | `sup63.js`, `supfuzz.js`, `seafuzz.js`, `ovfuzz.js`, `sg*`/`sf*` |
| 3 | Mechanize/Recruit (volteo a blindado, reserva blindada occidental), Guardias E8, Overlord SOV/OKH Báltico-Negro | Recruit/Mechanize: modelo propio de conjuntos (candidatos, reserva, hex de entrada, volteo, choque soviético ≤1, menor aliado del Eje): 0 diferencias en 4 corridas (~1 100 estados/ ~9 000 comprobaciones de volteo). Guardias: máximo emparejamiento aceptado, submáximo/objetivo ilegal/duplicados rechazados, estado resultante correcto, 0 diferencias. Reserva blindada 7.7.3: 23/23. Overlord: suministro por Báltico/Negro con flotas OKH retiradas (mar pasa a soviético; Oeste nunca) 0 diferencias. Airdrop: sin modelo (NOVERIF) | `rec63.js`, `rectest.js`, `guard63.js`, `war63.js`, `ovfuzz.js` |
| 4 | Mapa por imagen | Kattegat (3918+3719 / Kiel 3618), Suez (1133+Port Said 1233), Gibraltar sólo Oeste, Estrechos turcos bloqueados, costes/pasos de los marcadores de orden: CONFIRMADOS contra imagen. Raíles: 3 faltantes, 5 sin dibujo, 9 callejones revisados (3 con hallazgo/6 OK). Ríos 256 lados (16 dudosos). Playas UK, áreas y bandera: sin discrepancias | `railscan*.py`, `riverscan.py`, `out/*.json` |
| 5 | A11 con tirada ≥10 y M39/M59/M60 | A11 tras Fate: 45/45 (umbrales 2–4/5–9/10+ sobre la tirada final, dados forzados; mod persistente incluido). M39: Oriente Medio (1234) — el motor impide el avance de no occidentales (3 defensas independientes: filtro de avance, `stackOk`, movimiento); sin violación | `a11f63.js`, `m39f63.js` |
| 6 | 24 partidas 18001–18004 × 3 escenarios × normal/extremo | **24/24: 0 rechazos, 0 diferencias gemelas (guardar/cargar en cada paso), 0 excepciones**; paso máximo 1 512 ms (Campaign 18003 normal), resto ≤ 730 ms. v070: las 6 partidas 18001 (3 escenarios × normal/extremo): 0 rechazos, 0 gemelas, 0 excepciones | `run_games.js`, `out/games.log` |
| 7 | ≥50 mutantes | **80 mutantes**: 61 matados, 12 equivalentes documentados, 7 supervivientes reales (§5) | `mutants63.js`, `runmut.js`, `survrun.js`, `battery63.js` |

### 2. Violaciones reales (todas datos de mapa; parche v070)
Regla: ferrocarril y terreno difícil (rb 11 «Supply», ej. de dificultad con carro Nápoles→Cassino), mapa `Downfall Map.jpg`.

| ID | Lado | v069 | Evidencia | Confianza | Parche |
|----|------|------|-----------|-----------|--------|
| MAP-RAIL-2220-2120 | Cassino–Nápoles | sin raíl | Ejemplo impreso del libro (carro en nieve entra en Cassino por raíl) + imagen | alta | rail=true |
| MAP-RAIL-3415-3515 | Rotterdam–Ámsterdam | sin raíl | Raíl dibujado entre ambos puertos (zoom 4×) | ~80 % | rail=true |
| MAP-RAIL-3109 | Brest/St Nazaire (hex 3109 era callejón sin salida) | sin raíl | Trazo costero continúa por el vértice 3109/3110/3010; lado exacto ambiguo | baja-media | `3010|3109` rail=true (revisar) |
| MAP-RAIL-FALSE | 3016\|3116, 3230\|3329, 3233\|3332, 3422\|3521, 3528\|3628 | rail | Sin raíl dibujado en el punto medio del lado | media | rail=false |
Reproducción: `node ex_misc.js` (línea Cassino) con `ENGINE=engine.js` (1 fallo) y con `ENGINE=engine_v070.js` (0 fallos); `ex_supply.js` 56/56 en ambos. Sin cambios de comportamiento en 24+3 partidas v070.

### 3. Lecturas abiertas
OPEN-LAKE-PEIPUS: lados de lago 3927\|4028 y 4027\|4028 (dato = borde; el libro no dice si el lago cuenta como río). Registradas y NO reportadas como nuevas: OPEN-VLASOV, OPEN-MULBERRY-LIMIT, OPEN-INTERCEPT-IDEOLOGY, OPEN-SW-MOD-EMPTY, OPEN-A16, OPEN-SW-BOX-SELECTABLE, OPEN-FLEET-IDEOLOGY, OPEN-S23-S13-PLAYABLE, OPEN-W15-MUD. INFO-END, W23-SIT-OPS, AIR-HEX-EXTRA, SOVBEACH, Fate W1/A1, M31-RF-LOSS: sin hallazgo nuevo (no reabiertos).

### 4. Falsos positivos (oráculo/modelo/fuzz) — corregidos en el oráculo
- Modelo: hex con `cityControl` sin `city` (Tripoli…) es ciudad; Oriente Medio 1234 como área (adyacente a 1233/1133, NZ, puertos EMed/Indian); control de hex de cabeza de playa/Mulberry = OESTE.
- Fuzz: `cityControl['1234']` aleatorio; unidades del Eje en 1234; flotas movidas/desactivadas en Overlord (irreal); unidades del Eje colocadas sobre hex de cabeza de playa (control Axis irreal); `cityControl` aleatorio sobre claves de hex de playa; flota «removed» sin vaciar `area/ready` (el motor usa `area`).
- Escenas parciales del Ejemplo 1 (faltaban unidades soviéticas visibles en 3229/3230): 56/56 al añadirlas.
- Guardia y WAR: llamadas sin `g.ef/phase` y contestación de mar (`sea_attack_offer`) en el banco: ajuste del banco.

### 5. Mutantes (80 sobre `engine_pretty.js`; el prettier de v069 da el mismo hash de partida que el bundle)
Batería: `battery63.js` (ex_supply, ex_misc, war63, a11, m39, datos dorados, guardias, rec Campaign/Overlord/Husky, supfuzz ×3) + sondas `extra63`, `extra2`, `seafuzz`, `ovfuzz` y guardias reforzadas. Una excepción o cuelgue NO cuenta como detección (0 ocurrieron).
- **Detectados en la batería base (40):** S01 S02 S04 S05 S06 S07 S13 S15 S16 S19 S23 I01 I02 I03 R01 R02 R04 R06 R07 R12 R13 R14 R16 R17 R19 R20 R22 R23 W01 W03 W04 W05 G01 G02 G03 G04 G06 G07 G08 G09.
- **Detectados sólo con sondas dirigidas añadidas (21):** S11 S12 (extra63 Mulberry), S14 (playa simple/Mulberry con flotas), S17 S20 S24 S26 S27 S28 S29 S18 (seafuzz marítimo), S21 S22 (ovfuzz Overlord), I04 I05 (interceptación), R03 R10 R11 R18 R21 (extra2), G05 (guardias, objetivo duplicado).
- **Equivalentes (12):** S03 (un hex enemigo ya está en su propia ZOC), S09/S10 (Egipto/Libia no tienen montaña/pantano: regla sin efecto), S30 (toda restricción de mar conocida cae en una rama previa), R05 (no existe bandera YU), R08 (el hex lleno ya lo filtra `entryHexes`), R09 (control de área constante), R15 (FR_VICHY≠FR: ya cuenta como menor), W02 (`fromWar≤war` impide negativo), G10 (`Xa` ya marca removed), A01/A05 (defensa triple del 1234: avance + stackOk + movimiento; el test M39 forzado confirma 0 ofertas de avance al no occidental).
- **Supervivientes reales (7):** S08 (terreno difícil sólo en origen: ningún estado de la batería entra en difícil sin raíl), S25 (puerto de llegada desde área con `startN` 0), A02/A03/A04 (límites de apilamiento 2 unidades/6 pasos/4 en playa en `stackOk`), A06 (Eje avanza por lado de playa), A07 (máx. 2 en el avance) — falta un oráculo de movimiento/avance; listado en NOVERIF63.
Cifra: 61 matados / (80−12 equivalentes = 68 no equivalentes) = 90 %.

### 6. Límites que quedan
Ver `NOVERIF63.md`. Principales: movimiento/avance/apilamiento sin oráculo propio (A02–A07), Airdrop, iniciativa extra Báltico/Negro de Overlord (sólo el booleano de suministro), ríos/raíles por píxeles sólo parcial, ejemplo de Guardias p.33 y de Recruit/Mechanize contra figura.

### 7. Cómo reproducir
`cd /home/claude/work/audit63`; `node ex_supply.js; node ex_misc.js; node a11f63.js; node m39f63.js; node war63.js; node extra63.js; node extra2.js; node seafuzz.js 83 6 8; node ovfuzz.js 18301; CORPUS=$PWD/out/corpus node guard63.js Campaign 1 8 3 /tmp/g.json; CORPUS=$PWD/out/corpus node rectest.js Campaign 1 6 2 /tmp/r.json`. Partidas: `node run_games.js Campaign 18001 normal out/x.json` (con `ENGINE=` para otro motor). Mutantes: `node runmut.js` (resultados `out/mut.jsonl`), `node survrun.js S11,S12 "node extra63.js"` (`out/mut2.jsonl`). Parche: `python3 apply_v070.py [engine.js] [engine_v070.js]`.
