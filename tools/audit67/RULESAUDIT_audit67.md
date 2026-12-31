## v074 — audit67 (oráculo BO independiente)

Motor auditado: bundle v073 (`rel6/Downfall_digital/engine.js`, 978 198 B). El código fuente original está perdido: todo cambio va sobre el bundle minificado con un script reproducible, `apply_v074.py` → `engine_v074.js` (978 945 B; `cmp` con la reaplicación sobre `rel6/engine.js` = idéntico; 14 exports: PM AT PT I O V createGame En AD AI CL Rng R geo). Sin publicar, sin push, sin tocar `rel*/` ni `/home/claude/downfall`. Sin procesos en segundo plano al terminar.

Método (skill `rules-oracle-audit`): el modelo ESPERADO se escribe desde el texto del reglamento y las imágenes de cartas/mapa, nunca desde el código del motor; un mutante que lanza excepción o se cuelga NO cuenta como detectado.

### Tareas
| # | Tarea | Método | Resultado |
|---|---|---|---|
| 1 | Retirada de partisanos (T25/T26), avance a hex con partisanos (V05), avance a ME por no occidentales (V07), Eje cruzando playa (V08) | `t1_67.js` (`pret`, `prav`, `me`, `beach`): modelo propio de rb 2.2 «PARTISAN RETREAT EXCEPTION», 8 Paso 6/7, 2.1.B, 2.4.2; estados forzados con `forced.js`, ejecución real de `decideRetreat/decideAdvance` | Opciones de retirada de partisano: 0 diferencias (115 estados, 217 ejecuciones legales aceptadas). **Hallazgo real P1:** `decideRetreat` aceptaba `partisanMoves` ilegales (321 destinos ilegales, 115 inexistentes, 109 omisiones). Avance con partisano superviviente: 786 estados, 0 dif. (ahora también ejecuta 1, 2 y 3 unidades: 2 aceptadas, 3 rechazadas). ME: 150, 0 dif. con control positivo. Playa: 150 + control occidental, 0 dif. **P7** (texto «Only Western units…»: el avance sólo excluía al Eje) |
| 2 | Cartas A16, W2, S18; Fate dirigido | `react67.js` (A16/W2 × flujos situacional/combate/ataque libre × 36 configuraciones × guiones de respuesta, 351+ ejecuciones), `s18_67.js` (800 estados, 2 010 ejecuciones), `fate67.js` (12 configuraciones de manos × cada tipo de tirada × declinar/jugar/re-oferta; reshuffle de 3 mazos, descarte solo, mano −1; 9 partidas) | **Hallazgo real P2 (v073: 180 violaciones):** rechazar W2 suprimía la oferta de A16 (situacional y ataque libre) y jugar W2 la suprimía en los 3 flujos. **Hallazgo real P3:** S18 excluía la fortaleza como «Soviet combat unit» (rb 2.1.1) y trataba mal el hex con sólo un partisano (soviético = amigo; occidental = ni vacío ni amigo). Fate: 0 violaciones (1 + 9 partidas). v074: react67 0, s18_67 0 |
| 3 | Flechas de estrecho en TODO el mapa + 6 estrechos del motor | `arrows67c.py`: barrido global de componentes oscuros con firma de flecha (distinto de `arrows66.py`/hoja de contacto); `strait67.js` (1 427 lados) | Exactamente 12 flechas = 6 pares; cada par tiene un único lado tierra\|tierra alineado = 1820\|1821, 2216\|2316, 2734\|2735, 3515\|3516, 3718\|3719, 3918\|4018. Los 8 componentes sueltos eran texto/UI. Cierra B3 de NOVERIF66. 0 dif. |
| 4 | Releer el reglamento: frases sin comprobación ejecutable | `out/sentences67.tsv` (1 538 filas; base `sentences66.tsv` + columna «audit67»): las 1 388 frases REGLA tienen ya una comprobación ejecutable asignada (ninguna sin check); 47 se reasignan además a sondas nuevas (t1_67, react67, s18_67, fate67, vlasov67, strait67+arrows67c, cardenum66 READ=text) | Las frases de partisanos (rb 2.2, 64 filas), avance, A16/W2, Fate, Vlasov y estrechos tienen ahora sonda dirigida. Los casos no verificables van a NOVERIF67.md |
| 5 | Segunda lectura de 7 OPEN | ver NOVERIF67.md | **VLASOV cerrada (P5)**; **S23/S13 cerrada (P4)**; MULBERRY-LIMIT y SUP-3RD-HEX confirmadas (sin parche); RETREAT-STUCK, INTERCEPT-IDEOLOGY abiertas (sin parche); FLEET-IDEOLOGY: parche opcional fuera de v074 |
| 6 | Rendimiento y consistencia save/load + gemelo | 24 partidas v073 (seeds 40001-40004 × 3 escenarios × normal/extreme) + 9 partidas y 6 `dirgame66` + 3 `sitdir66` en v074, gemelo y roundtrip en cada paso | Ver «Partidas» |
| 7 | ≥24 partidas, ≥70 mutantes | ver «Mutantes» | |

### Parches v074 (`apply_v074.py`)
- **P1** — `decideRetreat` valida `a.partisanMoves` contra `pending.partisanOptions` (destino ∈ opciones; todo partisano con opciones debe llevar destino). rb 2.2: «When a partisan retreats, any adjacent hex in the same country and not containing a partisan or Axis unit is a valid retreat hex».
- **P2** — Cadena de reacciones A16/W2 en los 3 flujos (situacional, combate, ataque libre A23): rechazar W2 no suprime A16, jugar W2 cancela los efectos pero A16 sigue ofreciéndose (cada poseedor decide por separado, ambas se activan por la MISMA jugada); W2 + A16 «recoger»: la carta no tiene efecto y va a la mano. El texto de ambas cartas («Play when OKW plays a card» / «Play when your opponent plays an Axis card») no condiciona una a la otra.
- **P3** — S18: la fortaleza cuenta como unidad de combate soviética (rb 2.1.1); hex sólo con partisano soviético = amigo, sólo con partisano occidental = ni vacío ni amigo.
- **P4** — S13/S23 jugables sin efecto (`{p:0,d:0}`) cuando su condición no aplica; el párrafo de efecto lateral de S23 es independiente de «attacking».
- **P5** — Vlasov: suministro y entrada por hexes con bandera alemana **o** de San Andrés (3230 Kiev, 3528 Minsk). Evidencia: la ficha lleva 2 banderas; el mapa tiene bandera de San Andrés en exactamente esos 2 hexes (plantilla).
- **P7** — Avance tras combate: la playa bloquea a toda unidad no occidental (rb 2.4.2 «Only Western units can move, retreat or advance across that beach hexside»); antes sólo al Eje. Inalcanzable en la práctica para el soviético.
- **Opcional, NO incluido (P6)** — `apply_v074_optfleet.py` → `engine_v074_optfleet.js`: los movedores de flota son los de la FACCIÓN de la orden (rb 2.4.1). Reservado al usuario desde v045.

### Violaciones reales
1. **ADV-PARTISAN / RET-PARTISAN-MOVES (P1).** 2. **REACT-CHAIN (P2).** 3. **S18-FORTRESS / S18-PARTISAN-HEX (P3).** 4. **HQ-S13/S23-NOT-PLAYABLE (P4).** 5. **VLASOV-SUPPLY/ENTRY (P5).** 6. **BEACH-ADVANCE-NONWEST (P7, literal).**

### Falsos positivos / artefactos
- `viol65 NT3-CARDS` en `dirgame66` = artefacto de inyectar cartas en mano (no pertenecen al mazo); en v074 todas las violaciones m65 de las 6 partidas dirigidas son de ese tipo.
- Con P1 quedan 6 de 115 estados de la sonda `pret` con diferencia = «partisano atascado en grupo mixto»: se queda en su hex mientras la unidad atascada se elimina (OPEN-PARTISAN-STUCK-IN-MIXED, depende de OPEN-RETREAT-STUCK); la línea base del mutante es 6, no 0.
- Dos pasos de partidas v073 > 1 000 ms (1 042 y 1 072 ms, Campaign 40004): SLOW sin acción, un solo paso cada uno.

### Lecturas abiertas
Ver `NOVERIF67.md`: OPEN-RETREAT-STUCK, OPEN-PARTISAN-STUCK-IN-MIXED, OPEN-INTERCEPT-IDEOLOGY, OPEN-FLEET-IDEOLOGY (parche opcional), OPEN-W15-MUD, OPEN-LAKE-*, A16 «involucrado en un combate». Cerradas: OPEN-VLASOV, OPEN-S23-S13-PLAYABLE, B3 (flechas), MULBERRY-LIMIT y SUP-3RD-HEX (confirmadas).

### Partidas (gemelo + save/load en CADA paso)
- **24 partidas en v073** (seeds 40001-40004 × Campaign/Husky/Overlord × normal/extreme; 41 634 pasos): rej 0, twin 0, exc 0, viol66 0. ms/paso: media 6,6-17,1 (Campaign 13,1; Husky 12,3; Overlord 9,7), p95 ≤47, p99 ≤181; máx 1 072 ms. **SLOW (>1 000 ms) 2 pasos**: Campaign 40004 normal (1 042 ms) y extreme (1 072 ms), uno por partida.
- **9 partidas en v074** (seeds 40005 normal / 40006 extreme / 40007 normal × 3 escenarios; 14 724 pasos): rej 0, twin 0, exc 0, slow 0, viol66 0; media 10,8-19,1 ms/paso, p95 ≤46, p99 ≤139, máx 711 ms.
- **6 `dirgame66` en v074** (seed 67501, 3 escenarios × normal/extreme; inyectan todas las cartas, incl. S13/S23/A16/W2/Fate): rej 0, twin 0, exc 0; viol62 0; viol65 = sólo `NT3-CARDS` (artefacto de inyección). Un paso de Husky normal tardó 1 442 ms (con los monitores de auditoría activos): SLOW sin acción.
- **3 `sitdir66` en v074** (seed 67601, 62-76 bifurcaciones por escenario): rej 0, viol 0.
- Resultado de las partidas aleatorias: 23 de 24 ganadas por Occidente (jugadores de ofertas aleatorios; no es una comprobación de reglas).
- Gemelo/save-load: en las 24+9+6 partidas no hubo divergencia entre el motor original, el gemelo deserializado y el roundtrip en ningún paso.

### Mutantes (79, motor v074 prettificado `engine_pretty74.js`; `mkmut67.py` → `mutants67.json`; `mutrun67.js` → `out/mut67.jsonl`)
Excepciones/cuelgues: 0 (ninguno contado como detección). **61 detectados, 16 equivalentes justificados, 2 supervivientes de cobertura.**
- Sondas: `pret` 13 (11 det.), `prav` 8 (6), `me` 5 (1), `beach` 5 (4), `react` 16 (12), `s18` 13 (9), `vl` 4 (3), `cards` S13/S23 5 (5), `fate` 4 (3), `strait` 6 (6).
- **Los 5 huecos de audit66** (T25 T26 V05 V07 V08): T25, T26, V05 y V08 ahora DETECTADOS (`pret` ×2, `prav`, `beach`). **V07** es equivalente en su forma simple porque `stackOk` (misma función que filtra las opciones) ya rechaza el hex ME a no occidentales (defensa en profundidad): el mutante combinado V07b (quita ambas) SÍ se detecta (`me`). Idem W01+V06 → W01b detectado; P04+T26 → P04b detectado.
- Para cerrar supervivientes se reforzaron las sondas durante la auditoría: `react67` (registro `card_cancelled`/`card_played`, `ctx` de combate con W2 jugada, partisanos elegibles de A16), `t1_67 prav` (ejecución con 1, 2 y 3 unidades), `vlasov67` (modo KM: Kiev/Minsk soviéticos; entradas; hexes 3230 y 3528 forzados).
- **Equivalentes (16):** P04 (el hex propio ya está excluido por «no contiene partisano»), P05 (todos los partisanos defensores están en el hex objetivo), V06/W01/V07/M01/M02/M03 (cláusula de avance redundante con `stackOk`, o hex ME inalcanzable como objetivo de ataque de no occidentales y como avance de occidentales), B03 (soviético nunca ataca un hex de playa occidental), E02/E03 (OKH y OKW son siempre jugadores opuestos), E04 (OKW sólo juega cartas del Eje), Y05 (el mapa sólo tiene los países Croatia y Serbia), Y06/Y12 (redundantes con `stackOk` y con el filtro de país), Y11 (no se vio ninguna unidad yugoslava fuera de mapa con pasos por debajo del máximo; no verificado por construcción).
- **Supervivientes de cobertura (2):** L02 (Vlasov sin la excepción de Minsk en el suministro: en todos los snapshots el hex 3528 también se abastece por camino desde otra fuente) y F03 (Fate W1 sólo Occidental en la tabla de combate: ninguna partida visitó una tirada de combate de OKW con W1 en mano; los análogos F01, F02, F04 sí se detectan). No se afirma que sean equivalentes.




### Reproducir
`python3 apply_v074.py /home/claude/work/rel6/Downfall_digital/engine.js engine_v074.js` (sale `ok`); `cmp` contra la copia entregada; `ENGINE=…/engine_v074.js node t1_67.js 150 67000 pret|prav|me|beach`, `node react67.js 2`, `node s18_67.js 40`, `KM=1 node vlasov67.js 10`, `node strait67.js`, `READ=text node cardenum66.js 1500 66300`, `node fate67.js 1`. Mutantes: `python3 mkmut67.py && node mutrun67.js`. Tabla frase→comprobación: `out/sentences67.tsv`.
