## v068 — audit61 (oráculo BI independiente)

**Resultado:** 1 violación REAL del motor (SETUP-ORDERS, OKW Campaign) con parche `engine_v068.js`; 0 rechazos del motor, 0 excepciones y 0 diferencias twin/guardar/cargar en 22 partidas (39.605 pasos) y 2 más con el motor parcheado; mutación 61/67 detectados, 5 equivalentes (código muerto o sin efecto), 1 superviviente (STACKLIVE-REINF). Nada se publicó ni se subió; `/home/claude/work/app` no se tocó.

Oráculo nuevo, escrito desde el TEXTO del reglamento y las imágenes (nunca valores del motor): `lib.js`, `h61.js`, `mon61.js` (monitores STACK, CTRL/OBJ, VP, END, WX, INIT, COMBAT, SEA, AIRREBASE), `crt61.js`, `ord61.js`, `m61.js`, `sup61.js` (suministro terrestre y marítimo), `mov61.js` (movimiento), `p2p61.js` (port-to-port), `beach61.js`, `p2plim61.js`, `vp61.js`, `fuzz61.js`, `track61.js`, `t_examples.js`, `t_setup.js`, `badge2.py`. Batería de mutación: `battery61.js`, `mut61.js`, `mutrun61.js`.

## Tareas pedidas → resultado
| # | Tarea | Resultado |
|---|---|---|
| 1 | Ejemplos impresos del libro | 25 comprobaciones, todas pasan (combate 1-3, CRT 143 celdas, tirada de clima, Nuevo Turno 88+8, intercepción +3, ataque marítimo 11, ejemplos de iniciativa, tabla de órdenes y costes). Ejemplos de Suministro 1/2, ZOC, rebase aéreo, Guardias, Airdrop, Advance, Recruit y Mechanize NO reproducidos como estado forzado (NOVERIF). |
| 2 | E9 y Redeploy completos (flotas, p2p, playa, Oriente Medio) | Movimiento terrestre: 3 escenarios, 8.467 grupos, ≈171k destinos, 0 diferencias. Port-to-port: 448 grupos, 3.712 destinos, 0 diferencias (tras corregir mi modelo, ver falsos positivos). 384 movimientos ilegales negativos, 0 aceptados. Playa: 27 cabezas de playa en Overlord y Husky, 0 diferencias. Tope de 6 pasos p2p comprobado con estados fabricados. Suministro: ≈100k comparaciones terrestres y ≈70k marítimas, 0 diferencias. Flotas (`fleetDests`) y desembarco no enumerados. |
| 3 | Ofertas vs validación, 4 facciones × 3 escenarios | 6 partidas de cobertura con 43 tipos de pendiente distintos; 22 partidas con 44 tipos; 0 rechazos del motor ante sus propias ofertas. |
| 4 | Combate, retiradas, partisanos, fortalezas, suministro, mar, fin y PV | Combate: 6.300 casos de función pura + 932 vistas previas + 959 tiradas, 0 diferencias. PV/fin: 39.605 comprobaciones más sondeo directo de 189 casos de PV y límites ±10. Suministro y mar como arriba. Retiradas/avances y partisanos sólo ejercitados (NOVERIF D). |
| 5 | 20+ partidas semillas 16001+ con twin/guardar/cargar | 22 partidas (semillas 16001-16016 y otras), 39.605 pasos, 0 diferencias twin, 0 rechazos, 0 excepciones; máx. 1.351 ms por paso (bajo CPU compartida; 4 pasos >1 s). Con el parche v068, Campaign 16051/16052 (4.802 pasos) con 0 violaciones. |
| 6 | ≥40 mutantes sobre copia | 67 mutantes: 61 detectados, 5 equivalentes, 1 superviviente. Un mutante que lanza excepción o cuelga no cuenta como detectado. |

## Fallos reales del motor encontrados
1. **SETUP-ORDERS (Campaign, OKW): «OKW Attack 3 + Fortify» queda en la caja equivocada.**
   - Regla (paso 6.3): «Your Axis faction can't choose an order from the action track matching one already in your order display or planning box». Attack 3 y Attack 3 + Fortify son órdenes distintas.
   - La hoja impresa `Campaign OKW.jpg` y `setup.json` (caja «OKW Attack+Forts») ponen Attack 3 + Fortify en el tablero de órdenes y Attack 3 en la reserva.
   - Motor: al empezar, el marcador `okw_a3f` está en la clave de caja `okw_a3`, la caja `okw_a3f` vacía y `okw_a3` en la copa.
   - Efecto: cuando `okw_a3` llega a la pista, la oferta sólo permite elegirlo como «sw» (coste 21 en vez de 7 + adelante). Reproducción: Campaign, semilla 16004, modo extreme, paso 131 → `["pick",7,0,"sw",21,"sw"]` para `okw_a3`.
   - Causa: la función `Ub` (fixAttackVariants) cambia el contenido pero deja el marcador en la clave equivocada (`t[f]=i`).
   - Parche mínimo: `(t[f]=i,e.cup[u]=o,e.flipped)` → `(t[f]=null,t[i]=i,e.cup[u]=o,e.flipped)`. Con el parche `t_setup.js` da 30 ok / 0 diferencias (original: 1). Entregable `engine_v068.js` (`python3 apply_v068.py engine.js engine_v068.js`, reproducible) y `patch_v068_pretty.diff`.
   - Confianza: alta (~90 %).

## Falsos positivos del ORÁCULO (corregidos en el oráculo, no del motor)
- STACK-PIPS en Mulberry (límite 6, sólo la cabeza de playa sin Mulberry lleva 4); STACK-MIXED por marcador de airdrop W19; INIT-COST (marcadores de operaciones de WEST/OKW seleccionables vía la caja SW); CB-A/MOD con W2 (carta cancelada); CB-MOD con A16 (carta movida a la otra mano y efecto aplicado).
- Suministro: guarniciones italianas con insignia; adyacencia del hex 1234; puertos cuentan como ciudad; Mulberry como fuente; control de cabeza de playa; ruta marítima a Mulberry; ferrocarril desde puerto; mares de Overlord; Vlasov (lectura abierta).
- Overlord rb 14: el libro sólo permite Báltico y Negro a Soviético y OKH; mi p2p y mi suministro dejaban pasar a OKW. El motor ya lo hacía bien; corregí `p2p61.js` y `sup61.js`.
- Tres mutantes que parecían detectados por P2P-DEST lo eran por ese falso positivo; se repitieron.
- Los falsos positivos conocidos del encargo (INFO-END, W23-SIT-OPS, AIR-HEX-EXTRA, SOVBEACH, Fate W1/A1, M31-RF-LOSS) NO han aparecido como violación en estas tandas; no se descartaron sin comprobar, pero sólo están cubiertos en la medida en que los monitores END/WX/AIRREBASE/STACK/SEA los detectarían. Fate W1/A1 queda como NOVERIF.

## Lecturas abiertas (ver `NOVERIF61.md` C)
OPEN-VLASOV, OPEN-MULBERRY-LIMIT, OPEN-INTERCEPT-IDEOLOGY, OPEN-SW-MOD-EMPTY, OPEN-A16, OPEN-SW-BOX-SELECTABLE. En todas motor y oráculo coinciden; no hay FAQ en el repositorio.

## Mutación (61/67 detectados, 5 equivalentes, 1 superviviente)
| Mutante | Regla | Resultado |
|---|---|---|
| COMB-FLANK | 7.3 +1 por flanqueante | DETECTADO FZ-STR |
| COMB-SHOCK | shock soviético +1 | DETECTADO FZ-STR |
| COMB-ARM-SNOW | +1 blindado atacando en nieve | DETECTADO FZ-STR |
| COMB-ARM-FAIR-GE | +2 blindado alemán en buen tiempo | DETECTADO FZ-STR |
| COMB-ELITE-ATT | +1 élite atacante | DETECTADO FZ-STR |
| COMB-ELITE-DEF | +1 élite defensor | DETECTADO FZ-STR |
| COMB-CONSC-ATT | -1 conscripto atacante | DETECTADO FZ-STR |
| COMB-CONSC-DEF | -1 conscripto defensor | DETECTADO FZ-STR |
| COMB-GER-ATT | +1 alemán atacante | DETECTADO FZ-STR |
| COMB-GER-DEF | +1 alemán defensor | DETECTADO FZ-STR |
| COMB-WEST-ATT | +1 occidental atacante | DETECTADO FZ-STR |
| COMB-WEST-DEF | +1 occidental defensor | DETECTADO FZ-STR |
| COMB-CITY | +1 ciudad/puerto | DETECTADO FZ-STR |
| COMB-LIMPORT | puerto limitado no da +1 | DETECTADO FZ-STR |
| COMB-HILLS | +2 colinas/bosque | DETECTADO FZ-STR |
| COMB-MOUNT | +3 montaña/pantano | DETECTADO FZ-STR |
| COMB-RIVER | +1 río | DETECTADO FZ-STR |
| COMB-BEACH | +2 playa | DETECTADO FZ-STR |
| COMB-STRAIT | +3 estrecho | DETECTADO FZ-STR |
| COMB-PARTNEG | partisano apilado niega terreno | DETECTADO FZ-STR |
| COMB-FORT | -2 fortaleza | DETECTADO FZ-MOD |
| COMB-SNOW | -2 nieve | DETECTADO FZ-MOD |
| COMB-MUD | -3 barro | DETECTADO FZ-MOD |
| COMB-AIRDROP | +2 airdrop | DETECTADO FZ-MOD |
| COMB-ISOL | aislamiento | DETECTADO FZ-MOD |
| COMB-AIRSUP | superioridad aérea | DETECTADO FZ-MOD |
| COMB-CLAMP | tirada mínima 2 | DETECTADO FZ-HITS |
| COMB-S0 | s0 soviético = 1 impacto | DETECTADO FZ-HITS |
| COMB-G | #G turnos 1-6 | DETECTADO FZ-HITS |
| COMB-WXCARD | cartas de clima nieve ±1 | DETECTADO FZ-MOD |
| COMB-HQATT | pips HQ atacante | DETECTADO FZ-STR |
| COMB-EVENT | bono evento dados | DETECTADO FZ-MOD |
| CRT-CELL | celda de la CRT fila 3 col -4 | DETECTADO FZ-HITS |
| CRT-COLCLAMP | columna máxima +8 | DETECTADO FZ-HITS |
| SUP-RANGE | 3 hexes overland | DETECTADO SUP-OVERLAND |
| SUP-EZOC | ZOC enemiga bloquea suministro | DETECTADO SUP-OVERLAND |
| SUP-ENEMYOCC | hex enemigo ya está en su propia ZOC (código redundante) | equivalente |
| SUP-CONTROL | sólo hexes propios/sin control | DETECTADO SUP-OVERLAND |
| SUP-DIFFICULT | hex difícil sin ferrocarril | DETECTADO SUP-OVERLAND |
| SUP-EGYPT | Egipto/Libia sólo tienen hexes clear/hills: no hay terreno difícil | equivalente |
| SUP-MULBERRY | Mulberry fuente de EEUU/CA/UK | DETECTADO SUP-OVERLAND |
| STACK-PIPS | canStack importado y nunca llamado (código muerto) | equivalente |
| STACK-COUNT | idem | equivalente |
| STACK-IDEO | idem | equivalente |
| CTRL-TIE | empate sin control | DETECTADO SUP-OVERLAND |
| INIT-AHEAD | dedupe Axis en iniciativa | DETECTADO EXAMPLE |
| END-VP10 | fin por 10 PV | DETECTADO END-VP10-UNIT |
| VP-CLAMP | PV acotados a ±10 | DETECTADO VP-DELTA-UNIT |
| WX-PERIOD | periodo 2 empieza en 31 | DETECTADO TRACK-PERIOD |
| WX-EVENT | evento Soviético en 28 | DETECTADO TRACK-EVENTS |
| SEA-AIR | +1 aire intrínseco en buen tiempo | DETECTADO FZ-NAV |
| SEA-RES | umbral 5-9 un impacto | DETECTADO FZ-SEA |
| SEA-STEPS | +1 si más de 2 pasos | DETECTADO FZ-SEAMOD |
| SEA-MALTA | modificador SW Malta | DETECTADO FZ-NAV |
| STACKLIVE-PIPS | límite 6 pips (comprobación viva del movimiento) | DETECTADO STACK-PIPS |
| STACKLIVE-BEACH | límite 4 pasos en cabeza de playa | DETECTADO BEACH-STACK |
| STACKLIVE-COUNT | máximo 2 unidades (movimiento) | DETECTADO STACK-COUNT |
| STACKLIVE-REINF | refuerzos: 2 unidades y 6 pasos | sobrevive |
| MOVE-HILLS | hills cuesta 2 PM | DETECTADO MOVE-DEST |
| MOVE-WATERSIDE | +1 PM por río/playa/estrecho | DETECTADO BEACH-MOVE |
| MOVE-RAIL | ferrocarril cuesta 1 PM | DETECTADO MOVE-DEST |
| MOVE-DIFFICULT | terreno difícil: un solo hex salvo ferrocarril (motor real Vr) | DETECTADO MOVE-DEST |
| MOVE-ZOCSPINE | no cruzar hexspine en ZOC enemiga (Vr) | DETECTADO BEACH-STACK |
| MOVE-ZOCSTOP | parar al entrar en ZOC enemiga (Vr) | DETECTADO BEACH-STACK |
| MOVE-BORDER | A.4 fronteras: país vacío no es paso libre | DETECTADO BEACH-STACK |
| P2P-LIMIT | tope de 6 pasos p2p | DETECTADO P2P-LIMIT |
| P2P-BEACH | p2p a/desde cabeza de playa no cruza frontera de mar | DETECTADO P2P-DEST |

Equivalentes (justificados): SUP-ENEMYOCC (el hex enemigo ya está en su propia ZOC), SUP-EGYPT (Egipto/Libia sólo tienen hexes clear/hills), STACK-PIPS/COUNT/IDEO (`canStack` se importa y nunca se llama: código muerto). `reach: df` (movimiento) también es código muerto; el movimiento real es `Vr`, y los mutantes de movimiento se aplicaron ahí.
Superviviente: STACKLIVE-REINF (tope de 6 pips en la entrada de Recruit). Ver `NOVERIF61.md` F.

## Límites que siguen sin cubrir
Ver `NOVERIF61.md`: cartas A7, S5, S6, S11, S12, A8, A9, A11, A27, W15, hq:S13/S23 y free:S30-first (no modeladas en combate); datos de mapa leídos de imagen sin releer (ríos/ferrocarril dudosos, Kattegat, Suez, banderas de áreas); retiradas, avances y partisanos sin modelo; Overlord iniciativa extra en Báltico/Negro; resolución completa del evento E9; fleetDests y desembarco; Recruit/Mechanize sin modelo de legalidad; ejemplos impresos forzados pendientes; espacio 91 de OKH sin recortar.

## Rendimiento
Máx. 1.351 ms por paso en partidas con gemelo (CPU compartida con otras tareas); media de ~15-60 ms por paso sin gemelo. Sin avisos de bloqueo ni excepciones.
