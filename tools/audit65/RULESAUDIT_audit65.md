## v072 — audit65 (oráculo BM independiente)

Motor auditado: v071 (`/home/claude/work/rel4/Downfall_digital/engine.js`, sin modificar). Parche propuesto: `engine_v072.js` (`apply_v072.py`). Oráculo escrito de nuevo desde el reglamento (`rb_raw.txt`) y las imágenes del módulo VASSAL, sin reutilizar código del motor. Lectura de «amigo» = misma ideología; enemigo = Eje contra no Eje.

### Tareas
| # | Tarea | Resultado |
|---|---|---|
| 1 | Pasos de Recruit (4) y Mechanize (OKH 2, OKW 1, SOV 2, Oeste 2) | Conforme: leídos de los puntos de las fichas de orden (imagen) + 7.6; motor `n:4` y `mechSteps` iguales; `m65` los vigila en 28 partidas, 0 violaciones |
| 2 | Re-escaneo por imagen (raíles bajo banderas, ríos 2735\|2835 y 2219\|2318, mares Hull/Cardiff, 6 playas UK, banderas de área) | 3 discrepancias de datos reales (abajo); Hull = North Sea, Cardiff = N. Atlantic, playas 3309–3312/3413/3514 con chincheta, banderas US+CA / UK / África=UK / Oriente Medio=NZ conformes |
| 3a | Elegibilidad del hex de rebase/colocación aérea (modelo completo) | `aph65.js`: 2000 comparaciones (≈230 000 hexes), DIFFS 0 |
| 3b | Retirada del defensor >2 hexes (modelo completo: elección de hex, pérdidas, fortalezas, hex adicional, grupos de 2) | `retreat65.js`: 61 264 comprobaciones de impactos + 18 532 retiradas + 18 500 ejecuciones, DIFFS 0 |
| 4 | Los 61 casos de suministro con lecturas distintas | 61/61: el motor sigue la lectura literal (≤3 hexes cualquiera, luego sólo raíl); `sup61_65.js` y `supfull65.js` (3024 comps, DIFFS 0); lectura alternativa distinta en 18 hexes, registrada como OPEN-SUP-3RD-HEX |
| 5 | Correcciones v070 (3016\|3116, 3230\|3329, 3422\|3521) y río 2841\|2842 | Conformes por imagen (3016\|3116 río; 3230\|3329 y 3422\|3521 sin raíl; 2841\|2842 río). 2841\|2940: sin río (era el raíl dibujado) |
| 6 | ≥24 partidas largas + modelo propio de PV/fin | 24 partidas (semillas 20001–20004 × 3 escenarios × normal/extreme, gemelo+guardar/cargar): 0 rechazos, 0 divergencias, 0 excepciones, 0 violaciones, max 878 ms/paso; + 4 con v072 y 8 de órdenes. `vpsync65` 3000 estados, `evend65` 1500 eventos E2/E5/E19 forzados, `t8tie65` 8000 desempates, `wx65` 25 031 casos de clima/iniciativa: 0 fallos |
| 7 | ≥60 mutantes | 86 mutantes: 73 detectados, 13 equivalentes justificados, 0 supervivientes reales |
| 8 | Tabla frase a frase | `out/sentences65.tsv` (1538 frases) |

### Violaciones reales (datos de mapa; corregidas en v072)
| Id | Regla / evidencia | Estado v071 | v072 |
|---|---|---|---|
| MAP-STRAIT-2216 | Flecha doble de Bonifacio entre Ajaccio 2316 y la punta de Cerdeña 2216 (imagen `out/corsica_c.png`): estrecho (cruce sólo por flecha, regla de estrechos) | `strait` ausente en 2216\|2316 | `strait:!0` |
| MAP-COUNTRY-2216 | País del hex 2216: Cerdeña (Italia) por la imagen | «Corsica (France)» | «Sardinia (Italy)» |
| MAP-RIVER-2735 | Kuban 2735\|2835 dibujado como río (alta confianza; `w_2735_2835.png`) | sin río | `river:!0` |
| MAP-RIVER-2219 | Desembocadura del Tíber 2219\|2318 (confianza media-alta; `w_2219_2318.png`) | sin río | `river:!0` |
Reproducción: `python3 apply_v072.py` genera `engine_v072.js`; v072 pasa aph65, retreat65, sup61, supfull, stack65, vpsync, wx65, srcflag65 y 4 partidas completas (Campaign 20001 normal, Overlord 20001 normal, Husky 20002 extreme, Overlord 20003 extreme: rej 0, gemelo 0, exc 0, viol 0). No se encontró ninguna violación de lógica de reglas en v071.

### Falsos positivos del oráculo (corregidos en el propio oráculo)
- aph65: Egipto/Libia siempre buen tiempo; mar de Overlord (OESTE todos los mares salvo Báltico/Negro); Mulberry como fuente (US/CA/UK) y sólo entrando desde su hex de flecha; VLASOV 3230/3528; aliado ≠ amigo (cada ideología es amiga sólo de sí misma); playas/Mulberry como anclas A.2.
- retreat65: ME (1234 adyacente en cuadrícula a 1133/1233); hexes de playa sólo adyacentes a su destino; caché geométrica; ámbito de `spine`; `g.pending`/`g.perf`.
- ordmon65: dado de Fallo de mando hasta 7 con E8 High Command (+1 a «each of its rolls»).
- `game_mut65`: contador de violaciones mal leído (arreglado).

### Lecturas abiertas nuevas (no se reportan las ya registradas)
- OPEN-A2-NONCITY-CONTROL: A.2 no define el control de hexes sin ciudad; motor y oráculo usan ideología más cercana (empate → nadie).
- OPEN-SUP-3RD-HEX: lectura T3 (el 3.er hex ya sólo raíl) difiere de la literal en 18 hexes; el motor usa la literal.
- OPEN-RETREAT-STUCK: rama `groupStuck` (unidad de un grupo sin movimiento se elimina): el libro no la describe; 18+45 casos en el modelo.
- OPEN-SCHELDT-LADOGA-SIDES: 3315\|3415 y 4228\|4229 (lados de Escalda/Ladoga) ambiguos en imagen; sin parche.

### Elementos conocidos
AIR-HEX-EXTRA = fuente Mulberry vía hex de flecha (motor correcto; aph65 y srcflag65 lo modelan). SOVBEACH = el motor bloquea el cruce de playa a no-OESTE en retirada (coherente, T05 lo mata). Fate W1/A1: ≥20 usos sin «en mano/no descartada». INFO-END / W23-SIT-OPS / M31-RF-LOSS: etiquetas de monitores antiguos, no existen en mis monitores; el fin de partida lo cubren m65/t8tie/vpsync/evend. 7.10–7.12, A14 Reichswerke y descarte de Fate: `ordmon65` 8 partidas, 0 violaciones.

### Mutantes (86; sondas: wx, pdm, t8tie, stack, aph, retreat, srcflag, areas, vp, sup61, supfull, ev, game, ord; excepción/cuelgue ≠ detección)
Las rondas intermedias dejaron supervivientes que eran lagunas reales de mis sondas; se añadieron `wx65` (clima/periodos/tabla Turn Track/avance de iniciativa), `srcflag65` (Mulberry, VLASOV), `areas65` (áreas UK/Oriente Medio), `pdm65` (modificador persistente E3/E6/E8) y casos dirigidos de pips en `stack65`, y se agrandó la sonda de retirada. Los mutantes del apilamiento K01–K04 resultaron código muerto y se sustituyeron por K05–K08 (código vivo `La`).
| Id | Mutación | Resultado |
|---|---|---|
| V02 | hs: OESTE gana objetivo soviético -2→-1 | detectado por `vp` (1933) |
| V01 | hs: SOV gana objetivo occidental +2→+1 | detectado por `vp` (1772) |
| V03 | hs: pérdida de objetivo soviético/occ. a Eje: la otra parte +1→+2 | detectado por `vp` (2040) |
| V04 | hs: pérdida del Oeste a Eje -1→0 | detectado por `vp` (2131) |
| V05 | clamp VP máx 10→11 | detectado por `vp` (127) |
| V06 | clamp VP mín -10→-11 | detectado por `vp` (99) |
| V08 | fin: SOV gana con 10 VP → 11 | detectado por `vp` (101) |
| V09 | fin: Oeste gana con -10 VP → -11 | detectado por `vp` (120) |
| V10 | Oslo cuenta como objetivo para la rendición | detectado por `vp` (7) |
| V11 | rendición: empate gana el dueño de Berlín → ganador por signo | detectado por `ev` (4) |
| V07 | clamp VP eventos máx 10→9 | detectado por `ev` (22) |
| V13 | T8 empate cartas invertido | detectado por `t8tie` (169) |
| V14 | T8 empate: se ignora Berlín | detectado por `t8tie` (1314) |
| V15 | VE-Day empate partisanos invertido | detectado por `t8tie` (940) |
| V16 | VE-Day: ignora VP (gana por partisanos primero) | detectado por `t8tie` (1023) |
| V12 | T8 periodo 3 sólo en turno 7 | EQUIVALENTE: parámetro `weatherEnteredPeriod3` nunca se pasa (código muerto de la firma) |
| V17 | Marea Roja: ≥6→≥5 partisanos soviéticos | detectado por `ev` (9) |
| V18 | Marea Roja: ≥10→≥9 objetivos | detectado por `ev` (8) |
| V19 | ONU: ≥6→≥7 partisanos occidentales | detectado por `ev` (102) |
| V20 | ONU: ≥10→≥11 objetivos | detectado por `ev` (12) |
| V21 | ONU turnos 5-8: +1 VP → +2 | EQUIVALENTE: args `turns_5_8` de la carta E5 son datos muertos; el efecto UN está fijo en `I.more_objectives_faction` (cubierto por V23–V25) |
| V22 | ONU turnos 1-4: roba 1→2 | EQUIVALENTE: ídem `turns_1_4` |
| W03 | clima: sin tope por el marcador más adelantado | detectado por `game` (11) |
| W01 | periodo: umbral 61→60 | detectado por `wx` (258) |
| W02 | periodo: umbral 31→32 | detectado por `wx` (250) |
| W04 | clima: se mueve aunque esté por delante del marcador | detectado por `wx` (2676) |
| W05 | clima: tirada +1 | detectado por `wx` (9797) |
| W06 | clima: nuevo turno por circ < | detectado por `wx` (5016) |
| W07 | clima: ignora nuevo turno por circ | detectado por `wx` (5016) |
| N02 | turno nuevo: refuerzos un turno después | detectado por `game` (3) |
| N03 | turno nuevo: la carta de evento gastada no se baraja | detectado por `game` (3) |
| N05 | turno nuevo: no se devuelven marcadores de orden al cup | detectado por `game` (2) |
| N04 | turno nuevo: aéreos vacíos del Oeste no cuentan | EQUIVALENTE: `countEmptyDiscardWestAir` en la tarea `adjust_air` no la lee ningún consumidor |
| R02 | mecaniza OKW 1→2 | detectado por `game` (2) |
| R01 | recluta 4→3 pasos | EQUIVALENTE: `general.recruitSteps` no se lee: el 4 está fijo en `n: 4` del pendiente (mutante real R06 detectado) |
| R03 | mecaniza OKH 2→1 | detectado por `game` (2) |
| R04 | mecaniza SOV 2→3 | detectado por `game` (2) |
| S01 | suministro: tras 3 hexes también sin raíl hasta 4 | detectado por `aph` (754) |
| R05 | mecaniza WEST 2→1 | detectado por `game` (5) |
| S03 | suministro: ZOC enemiga siempre bloquea (sin excepción de unidad amiga) | detectado por `aph` (3) |
| S04 | suministro: control enemigo no bloquea | detectado por `aph` (2759) |
| S02 | suministro: tope de hexes 3→4 | EQUIVALENTE: el tope de `h.n` queda protegido por `if (h.n >= 3 && !g) continue`; 3→4 sólo cambia la clave de estado, no la alcanzabilidad |
| S06 | suministro: terreno difícil sin raíl permitido | detectado por `aph` (40) |
| A01 | colocación aérea: puertos sin ciudad no sirven | detectado por `aph` (14) |
| A02 | colocación aérea: ZOC enemiga siempre prohíbe | detectado por `aph` (6) |
| A03 | colocación aérea: hex sin control permitido → prohibido | detectado por `aph` (1442) |
| A04 | colocación aérea: Oriente Medio (área) permitido como hex | detectado por `aph` (9) |
| A05 | colocación aérea: varios aéreos por hex | detectado por `aph` (16) |
| S05 | suministro: Egipto/Libia usan el clima actual | EQUIVALENTE: Egipto/Libia sólo tienen terreno claro/colinas (no montaña/pantano), la rama nunca decide; si cambian los datos deja de ser equivalente |
| A07 | banderas aéreas OKH sin Rumanía | detectado por `aph` (87) |
| A08 | banderas aéreas Oeste sin Francia | detectado por `aph` (96) |
| T01 | retirada: mitad hacia abajo | detectado por `retreat` (238) |
| T02 | retirada: retreatMax sin reducir por falta de camino | detectado por `retreat` (70) |
| T07 | fronteras: país vacío no se puede cruzar | detectado por `retreat` (83) |
| T08 | retirada: ZOC enemiga no impide entrar | EQUIVALENTE: `i.includes(b)` es redundante con la cláusula siguiente (misma unidad ocupa el hex) |
| K01 | apilamiento: 3 unidades | EQUIVALENTE: `canStack` (hb) es código muerto (importado como `md` y nunca llamado); el apilamiento vivo es `La` (mutantes K05–K08 detectados) |
| K02 | apilamiento: 7 pips | EQUIVALENTE: ídem |
| K03 | apilamiento: 2 partisanos | EQUIVALENTE: ídem |
| K04 | apilamiento: 2 aéreos | EQUIVALENTE: ídem |
| O01 | Escasez: pagar 3→2 de iniciativa | detectado por `ord` (5) |
| O02 | Escasez: descartar siempre ofrecido (aun sin cartas) | detectado por `ord` (3) |
| O03 | Re-Seed cuesta 2 en vez de 3 | detectado por `ord` (4) |
| O04 | Re-Seed: ofrecido aunque haya marcadores válidos | detectado por `ord` (162) |
| O05 | Re-Seed: nunca obligatoria | EQUIVALENTE: `mustReseed` (zo) exportado y nunca usado |
| O06 | Fallo de mando: paga el propio activo | detectado por `ord` (4) |
| O07 | Escasez: el oponente es el propio activo | detectado por `ord` (5) |
| O08 | A14 Reichswerke roba 3 | detectado por `ord` (2) |
| O09 | Re-Seed: sólo rellena 9 casillas | detectado por `ord` (4) |
| V23 | ONU: límite turnos 1-4 → 1-5 | detectado por `ev` (41) |
| V25 | ONU: empate de objetivos también da carta/PV (se quita el return) | detectado por `ev` (25) |
| V24 | ONU: +1 VP → +2 VP (turnos 5-8) | detectado por `ev` (128) |
| N01 | turno nuevo: tabla clima casilla 2 | detectado por `wx` (2) |
| W08 | iniciativa: vuelta de 91 en 92 | detectado por `wx` (358) |
| A06 | colocación aérea Oeste: sin área Oriente Medio | detectado por `areas` (1) |
| A09 | Mulberry no es fuente para el UK | detectado por `srcflag` (54) |
| T03 | retirada con fortaleza: basta 0 impactos restantes | detectado por `retreat` (12) |
| A10 | VLASOV sólo 3230 | detectado por `srcflag` (4) |
| T04 | retirada con fortaleza: tope sin descontar pasos | detectado por `retreat` (20) |
| T05 | retirada: Eje puede cruzar playa | detectado por `retreat` (7) |
| O10 | dado de efectos persistentes +2 | detectado por `pdm` (13) |
| T06 | retirada: sin hex adicional por apilamiento | detectado por `retreat` (4) |
| K05 | apilamiento vivo (La): 3 unidades | detectado por `stack` (9) |
| K06 | apilamiento vivo (La): 7 pips | detectado por `stack` (2) |
| K07 | apilamiento vivo (La): playa 5 pasos | detectado por `stack` (1) |
| K08 | apilamiento vivo (La): Oriente Medio también Eje | detectado por `stack` (25) |
| R06 | recluta: n=4 del pendiente (código real) → 3 | detectado por `game` (12) |

### Tabla frase → comprobación (1538 frases)
Archivo completo: `/home/claude/work/audit65/out/sentences65.tsv` (columnas: línea, sección, título, categoría, código de comprobación, comprobación, por qué, frase). REGLA 1388, COMPONENTE/DEFINICIÓN 129, EJEMPLO 21. Comprobaciones por código:

| Código | Frases | Comprobación (resumen) |
|---|---|---|
| `sea` | 191 | audit61 SEA + audit62 fleet.js (119) + audit63 seafuzz + aph65 (mar Overlord) |
| `air` | 115 | aph65 + audit64 airrange64 (12 000)/airdrop64/rebase* + m65 NT6-AIR (24 partidas) |
| `ord` | 113 | ordmon65 (7.10 Escasez / 7.11 Fallo de mando / 7.12 Re-Seed: 6 partidas, 0 viol.) + audit61 ord61 / INIT-COST / SETUP-ORDERS + m65 NT7 |
| `cmb` | 101 | audit61 crt61 (143 celdas) + audit62 combat.js/cardtest (≈41 cartas) + audit63 a11f63 |
| `wth` | 91 | m65 WEATHER-* (24 partidas) + tabla del Turn Track (T1) + audit61 ej. clima |
| `stk` | 85 | stack65 (2400) + audit64 stack64 (10 584) + cmp_reach (15 356) |
| `sup` | 84 | sup61_65 (61 casos) + supfull65 (3 024) + aph65 (2 000 comp.) + audit63 sup63 (≈330k) + audit61 sup61 |
| `init` | 77 | audit61 INIT + m65 + audit64 ovlinit/ovlext |
| `crd` | 77 | audit61/62 ofertas+cartas (≈41 cartas) + evend65 |
| `par` | 64 | audit62 PRET + partflow57 + audit64 border/stack |
| `vp` | 59 | vpsync65 (6000) + evend65 (1800) + m65 VP-DELTA/END (24 partidas) |
| `rec` | 50 | m65 REC-STEPS/MECH-STEPS + imágenes (T1) + audit63 rec63 + audit62 A28 |
| `zoc` | 41 | retreat65/aph65 (ZOC enemiga Eje vs no-Eje) + audit64 cmp_reach + audit63 ej. ZOC |
| `mov` | 37 | audit61 mov61 (≈171k destinos) + audit64 cmp_reach (15 356) + mov64 |
| `bor` | 36 | retreat65 (fronteras A.4) + audit64 border64 + cmp_reach |
| `nt` | 35 | m65 NEWTURN/NT3-NT7 (24 partidas) + audit61 ej. Nuevo Turno |
| `ovl` | 32 | audit64 ovlinit64/ovlext64/ovlmon64 (6 partidas) + audit63 ovfuzz + audit62 ovltest + aph65 (mar Overlord WEST; OKH/SOV Báltico-Negro) + 24 partidas v071 + 3 v072 |
| `adv` | 26 | audit64 advforce64/advprobe/beachadv64 + audit62 ADV monitor |
| `sw` | 25 | audit62/63 SW (E9 120 resoluciones) + vpsync65 (objetivos SW) + audit61 mon |
| `ev` | 24 | evend65 (E2/E5/E19) + audit62 e9test/evforce + m65 (robos, descartes, air) |
| `ret` | 14 | retreat65 (61 264 comp. de impactos, 18 532 retiradas, ejecución) + retreat64 + ret47 |
| `map` | 11 | mapscan65/rivscan65/seascan65 (T2/T5) + audit62-64 escaneos |

Frases sin lógica ejecutable (sin cubrir por oráculo): 129 de componentes/definiciones (validadas contra imágenes/datos, sin lógica), 21 ejemplos impresos (no se reejecutan literalmente), líneas del índice y la pista de combate opcional.

### Límites que quedan
Ver `NOVERIF65.md`: rama groupStuck, control A.2 fuera de ciudades, tercer hex de suministro, grafo de mar leído de datos del bundle, cartas de acción (85/86 nominalmente cubiertas), pista de combate opcional, escalda/Ladoga, partidas con sólo 24+4+8 muestras.
