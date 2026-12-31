# Auditoría frase a frase con oráculo de reglas — Downfall

Oráculo independiente: `game/audit/oracle.js` (recalcula desde datos crudos del módulo — hexes, sides, units_raw, combat_table, orders — y el texto del reglamento; copia propia de los datos, no usa lógica del motor). Bucle: `game/audit/run.js` (`node audit/run.js <partidas> <semilla> <Campaign|Husky|Overlord|all> <mix|nocards>`).
Bloques nuevos en `game/audit/oracle_sup.js` (SUP, SEA). Mutación: `game/audit/mutate.sh 1..17`. Tabla de combate: `game/audit/crt_exhaustive.js` (4576 casos).

## Reglas verificadas (bloque → regla)
- INIT (5, pasos 3-4): coste de pick / ficha a planificación / re-seed / HQ = coste de la orden + marcadores seleccionables en cajas anteriores.
- CRT (8, paso 5): columna = clamp(A−D, −4..8); resultado de la tabla; s0 y G (turnos 1-6, todos alemanes).
- COMBAT (8, pasos 3-5): fuerza del atacante (pips, flanqueo, choque soviético con icono, blindados nieve/buen tiempo, élite/conscripto, occidental/alemán) y del defensor (pips, élite/conscripto, alemán/occidental, ciudad/puerto, terreno, río/playa/estrecho), modificador de dados (clima, superioridad aérea con alcance 4/5, fortaleza, airdrop, aislamiento, evento persistente, carta HQ). No verificados de forma estricta: ataques con carta de ataque libre (modificador), ataques con carta de choque, partisano solitario, combates con cartas de combate jugadas.
- STACK (A.1, 2.3.2): ≤2 unidades y ≤6 pips (4 en cabeza de playa), un partisano, un aéreo por hex en ciudad/puerto/ferrocarril, nunca con enemigos ni solo en ZOC enemiga.
- CTRL/VP (A.2, 13.1): control de ciudades por ocupación, propiedad de objetivos (excepción del partisano solitario), PV ±1 / ±2 por cambio, objetivos de SW incluidos.
- END (13): 10 PV y rendición de Alemania (todos los objetivos salvo Oslo).
- MOVE (7.1.1, A.3, A.4): vecinos transitables, coste ≤ PM, parada en ZOC, hexspine por unidad enemiga, terreno difícil, no entrar en hex enemigo, fronteras, playa solo occidental, partisano (+1 iniciativa al Eje).

## Fallos reales del motor encontrados y corregidos
1. **El control de ciudades por ocupación y los PV por objetivos no se actualizaban** al mover/combatir (solo cambiaban por cartas); tampoco acababa la partida por 10 PV ni por rendición. Nuevo `control.sync` tras cada paso.
2. **Objetivos de Guerra Estratégica no sumaban PV** (13.1). Ahora usan `setControl`.
3. **Rebase aéreo (2.3.2) no implementado**: unidad aérea sola en ZOC enemiga. Nuevo `airrebase.js` con ventana informativa y elección si hay varios hexes.
4. **Retirada**: dos unidades podían retirarse al mismo hex excediendo el apilamiento; ahora se valida el grupo (hex adicional si no cabe; si no cabe nadie, eliminación). UI filtra destinos.
5. **Reubicación por puerto (evento/carta)** ignoraba el límite de apilamiento.
6. **Colocación aérea**: permitía dos aéreos (OKH+OKW) en el mismo hex.
7. (Arnés) `autodecide` a11_flip elegía de menos.

- SUP (11, E9): trazado terrestre independiente (≤3 hexes + ferrocarril, ZOC, control A.2, terreno difícil): quien tiene ruta terrestre no puede quedar aislada; quien el motor da por abastecida sin ruta debe tener puerto/fuente alcanzable; aislamiento 1 → 3; insignia de suministro (2.1.5).
- SEA (9.1, 9.2, 9.1.2): diferencia de fuerzas navales recalculada desde datos crudos de flotas y SW, iniciativa pagada, una comprobación por área/evento, tirada y tabla del ataque marítimo, pérdidas ≤ impactos.
- COMBAT ampliado: cartas HQ y de combate recalculadas desde cards.json (valores, condiciones, signo por rol, A8, S11), ataques libres (A23, S3, S25, S30, W12, W21) con modificador y choque, y partisano solitario (1 pip, terrenos, sin superioridad aérea defensiva).

## Fallos reales del motor encontrados y corregidos
8. **Intercepción en el suministro (11.2, 9.1, 9.2) no implementada**: ahora se paga iniciativa por área disputada, el enemigo puede atacar por mar, los impactos interdictan flotas o quitan pasos, y la actividad bloqueada (9.2.1) reasigna o pierde pasos (`supsea.js`). También en evento de suministro y colocación aérea (solo comprobación).
9. **+1 aéreo intrínseco de las flotas CV** (9.1 paso 1) nunca se aplicaba (el estado no copiaba `intrinsicAir`).
10. **Insignia de suministro (2.1.5)** ignorada: esas unidades podían quedar aisladas.
11. **Choque soviético en ataques libres** (S3, S25, S30): faltaba el +1 por unidad de choque (el icono SHOCK figura en la carta).
12. **Fallos 1-7 de la ronda anterior** (ver arriba).

## Falsos positivos del oráculo (corregidos en el oráculo)
Puertos cuentan como ciudad; datos del módulo mutados por el motor (cabezas de playa) → copia propia; ZOC/hexspine por unidad individual; playa: ZOC solo hacia el hex objetivo y hex de playa adyacente al objetivo; combate con 0 defensores y G; modificador de carta de ataque libre; valor de carta HQ tomado de la carta.

## Mutación (17/17 detectadas)
Nuevas: aire intrínseco, sin pago de intercepción, insignia de suministro, suministro a 1 hex, tabla de ataque marítimo, HQ por turno, choque en ataque libre, partisano solo con 2 pips, signo del DRM de carta en defensa.
Primeras 8:
apilamiento 3, bonus de ciudad del defensor, PV de recuperación del Eje, sin control, coste de iniciativa +1, regla G, nieve −1, sin rebase.

## Resultado
Última tanda: 24 partidas (3 escenarios, mix y sin cartas), ~57 000 pasos, 0 violaciones. Todos los tests del proyecto y UI (t1, t2) OK.

## Sin verificar / pendiente
- Pago de iniciativa por entrar en hex con partisano al trazar suministro o retirarse (la ruta elegida depende del motor; solo se audita en movimiento).
- Suministro por mar en el oráculo: solo cota superior (puerto alcanzable); la ruta marítima exacta (flotas listas, Gibraltar/Suez) no se recalcula.
- Combates con cartas S12 (clima), A11 (blindados pesados), A27 (Jets), W15 (superioridad aérea) y W19 (aerotransporte) se saltan en el oráculo; combates a distancia (ranged) tampoco.
- Lectura del camino de suministro: el oráculo acepta la lectura estricta del motor (≤3 hexes sin ferrocarril y luego solo ferrocarril).
- IA reentrenada tras control/PV e intercepción (ver informe).


## Actualización v006
**Nuevos bloques del oráculo:** ruta marítima exacta de suministro (SUP/SEA con flotas listas, puertos, reglas Báltico/Negro), cartas S12/A11/A27/W15/W19 (combat_drm, clima efectivo con S12), legalidad del fuego a distancia, PARTINIT (iniciativa por pisar partisano en suministro por evento/retirada/refuerzo) y seguimiento transitorio del control de ciudades (A.2).
**Fallos reales del motor corregidos:** aire intrínseco del portaaviones no copiado; insignia de suministro ignorada; choque (SHOCK) ausente en ataques libres S3/S25/S30; DRM de cartas dependientes del clima calculado antes de S12 (`byWx`); iniciativa por partisano no cobrada al trazar suministro, retirarse ni reforzar (ruta que evita partisanos preferida); puertos con partisano usados en suministro marítimo.
**Mutaciones:** 21. M18 (retirada) no se dispara en partidas aleatorias (casi nunca se retira a un hex con partisano): cubierta con `test/partretreat.test.js`, que falla con la mutación. M19-M21 detectadas por SUP_FALSE/PARTINIT_MISS, COMBAT, PARTINIT_MISS.
**Límites que quedan:** lectura de suministro estricta vs laxa (ambigua en el reglamento); presupuesto de cabezas de playa del Oeste (`SUP_skip_beach`); pagos de partisano en refuerzos comprobados solo de forma laxa; resolución del fuego a distancia más allá de la legalidad.


## Actualización v007 — se cierran los tres límites que quedaban dentro del oráculo
1. **Lectura del suministro (11, Supply path):** ya no hay lectura «estricta/laxa». El oráculo y el motor usan la lectura literal del libro: los 3 primeros hexes del trazado son libres (tierra o ferrocarril) y a partir del tercero solo por lados de ferrocarril. El motor (`supply.js`) antes prohibía volver a tierra tras tomar un ferrocarril dentro de esos 3 hexes; corregido. El oráculo comprueba en ambos sentidos (SUP_FALSE: abastecida sin ruta; SUP_LAND: aislada con ruta). Mutaciones M12 (1 hex) y M24 (4 hexes) lo detectan.
2. **Cabezas de playa del Oeste (2.4.2):** bloque SUP_BEACH. Un hex de playa con marcador es tierra y puerto occidental; el oráculo calcula qué unidades solo se abastecen por un puerto de playa y exige: ≤4 pasos abastecidos así en el evento de suministro, y que ninguna unidad dependiente quede aislada si cabía en el presupuesto. Las partidas aleatorias casi nunca generan el caso, por eso se añade `test/beachbudget.test.js` (dos playas, 8 pasos dependientes: el motor debe abastecer 4; el oráculo evalúa SUP_BEACH). M23 (presupuesto ilimitado) hace fallar ese test. El oráculo audita ahora todas las nacionalidades (antes omitía US/UK/CA).
3. **Ataques a distancia aerotransportados (7.2):** bloque RANGED ampliado: legalidad (ya existía), nunca atacante principal, debe figurar entre los flanqueadores, todo flanqueador no adyacente debe estar declarado a distancia, no puede estar en la cara de lanzamiento aéreo, y tras el combate (si no está eliminada) la unidad debe quedar en la reserva occidental (RANGED_POOL). Cubierto también por `test/ranged2.test.js` (M22). Las fuerzas del ataque ya entraban en COMBAT.
**Correcciones del oráculo:** en Overlord (regla 14) el Oeste tiene presencia naval en todos los mares salvo Báltico y Negro y los demás bandos solo trazan por esos dos; control de ciudades con ocupación transitoria.
**Mutaciones:** 24. M18 y M22 no se disparan en partidas aleatorias por rareza del caso: las cubren `partretreat.test.js` y `ranged2.test.js`; M23 la cubre `beachbudget.test.js`.
**Límites que quedan:** ninguno de los tres anteriores. Aún sin cubrir al detalle: pagos de partisano en refuerzos (comprobados de forma laxa) y combinaciones raras de cartas de combate más allá de S12/A11/A27/W15/W19.

**Añadido al cierre de v007:** (a) PARTINIT_RF: los pagos de iniciativa por partisano en refuerzos ya se comprueban (máximo uno por partisano y solo si alguna unidad no tenía ruta que los evitara); (b) **fallo real del motor corregido (A11 Heavy Tanks):** al voltear una unidad blindada, el combate en curso seguía tratándola como blindada (datos de combate cacheados al declarar); ahora se rehacen al instante («voltea inmediatamente»); el oráculo lo detectó como COMBAT 4 vs 3, cubierto con `test/a11flip.test.js` (falla con la mutación). Mutaciones: 25 contando A11. Pruebas: todos los tests unitarios + beachbudget, partretreat y a11flip; oráculo limpio en semillas 5, 21, 63 (más de 40 000 jugadas).

## v008 — Segunda auditoría con un oráculo B independiente (`audit2/`)

**Oráculo B**: escrito por un agente aparte a partir del reglamento, `cards.json` y los datos JSON, sin leer el oráculo A ni el código de reglas del motor. Se ejecuta con `node audit2/runB.js <partidas> <semilla> <Campaign|Husky|Overlord|all> <mix|nocards>` (env `ONLY`, `MAXSTEPS`, `QUIET`, `COV`, `DET`, `BIAS=ranged|water`). Cobertura y huecos en `audit2/COBERTURA_B.md`; hallazgos en `audit2/HALLAZGOS_B.md`. Comprueba ~280 reglas (CMB, INI, INV, MOV, NAV, SET, SUP, VP, EV).

**Fallos reales del motor hallados y corregidos**
- 7.5 / Paso 4 (HQ): el HQ ofrece todas las órdenes Ops de la facción y cobra el coste impreso.
- W18→W24 y E15→E18 / E12→E17: sin cartas duplicadas (el reemplazo sale de la reserva y la original se retira).
- 2.1.6: una retirada no puede terminar en un hex en ZOC enemiga.
- 8 Paso 1: el ataque a distancia no anula el beneficio defensivo del agua.
- 2.4.2 / 11: el Mulberry es fuente de suministro US/CA/UK, puerto ilimitado (no gasta el presupuesto de 4 pasos), cuenta +1 de defensa como puerto y está bajo control occidental; las unidades occidentales en áreas terrestres se evalúan en el evento de suministro y trazan por mar.
- 7.9.1/13.1: los objetivos de Guerra Estratégica occidentales iniciales cuentan en los PV.
- 13.1: el desempate del turno 8 usa las cartas de acción no del Eje en mano.
- 10.3.1: el aéreo del Eje pertenece a la facción del Eje del jugador que revela la carta (también las iniciales: OKH).
- Determinismo: el mapa compartido heredaba cabezas de playa de la partida anterior.
- Reasignación tras interceptación (IA): respeta los pasos ya asignados.

**Falsos positivos de B (documentados, motor correcto)**: robo extra de la Oeste con Strategic Bombing en la sección izquierda (7.9.2); ZOC/adyacencia de una cabeza de playa (solo adyacente al hex de su flecha, 2.4.2); control de África tras «Africa Liberated» (E11); ataque a una cabeza de playa desde el hex de la flecha (beach hexside).

**Ambigüedades (el motor elige la lectura indicada)**: lectura laxa de «3 hexes overland»; naval por ideología; intrínseca aérea por flota; E9 repaga a las aisladas; partisano apilado con el Eje (2.2, CMB-D14: redacción confusa, sin cambios).

**Tests nuevos**: `test/auditb.test.js`. Mutaciones: ver `audit/mutate.sh` y `audit2/mutB.js`.

## v009 — Oráculo C (tercer oráculo independiente, `audit3/`)
Tercer agente independiente con módulos propios (rct, sw, part, cards, naval, misc, supply, geo, core). Comprueba sobre el estado público; prueba de mutación: 19 definidas, 18 aplicables, 18 detectadas.

**Fallos reales corregidos**
- F-01 aéreo eliminado dejaba `box` nulo → ahora va a su reserva de fuerzas.
- F-02 colocación aérea en hex controlado por el enemigo → excluida.
- F-03 aéreo occidental en áreas terrestres (Overlord) no contado/retirado → `onMap` cuenta cajas de área.
- F-04 flotas de ubicación fija se movían en Redespliegue → bloqueado.
- F-05 E7 Bulgaria: solo unidades búlgaras; el paso se pierde si no hay.
- F-06 A15: solo infantería/blindados menores (n indefinido corregido).
- F-07 «al menos 1 paso a un menor aliado del Eje si es posible» ahora se exige (motor + IA); no se exige en la reasignación tras intercepción marítima (9.2.1), donde el paso puede ser imposible.
- F-11 Puntos de transporte limitados a 10 (E16, Operaciones).

**Falsos positivos / límites del oráculo C (documentados en el propio oráculo, `audit3/NOVERIF.txt`)**
- RCT-ACCEPT-add: sondeo de un solo paso con la regla de menor pendiente (la regla se aplica a la asignación completa).
- RUN-EXC en asignaciones fuzz sin menor; VAL-REJECT-*: endurecimiento de la API, no regla.
- PART-HEXES (heurístico), W22 en CARD-DRAW, E14/E15 sustituidas al revelar: el motor las sustituye en `revealPending` (turnos 7-8 / ≥5).
- Pendientes de revisión en el oráculo: F-08 (retirada de cabeza de playa con tropas de fortaleza), F-10 (fuerza de fortaleza en reserva en reclutamiento), 20 elementos NOVERIF.

**Pruebas**: todos los tests unitarios OK (auditb actualizado: Mulberry fijado en semilla 49), oráculo A sin violaciones, oráculo B solo falsos positivos conocidos, UI t1/t2 sin errores.

## v010 — Oráculo D (cuarto oráculo independiente, `audit4/`)
Agente independiente: 252 IDs (eventos E2/E4/E8/E10/E16/Guardias, 14 cartas de acción una a una y su momento de juego, Overlord cap. 14, entrada de turno, robustez). 24 mutaciones, 24 detectadas. Todo lo no verificado está dentro del oráculo (`audit4/NOVERIF.txt`, NV-D01…D22, y excepciones `C.fp`).

**Fallos reales corregidos**
- D-01 Overlord: ya no hay intercepción, ataque marítimo ni interdicción en mover refuerzos, puerto a puerto, flotas ni estratégico (cap. 14); solo se paga el +1 de iniciativa por Báltico/Negro.
- D-02 A18 y A25 solo se ofrecen en una orden de Ops del Eje («start of your Axis Ops order»).
- D-03 A6 Wolf Packs: las ramas dependen ahora del control Eje de Brest (3209) / Bergen (4217); la rama «ninguno» solo si el Eje no controla ninguno.
- D-04 Una carta en juego ya no se baraja en el mazo al robar durante su propio efecto (3.2).

**Falsos positivos del oráculo D**: W14 «acaba en el mazo» (la reshuffle viene de una carta Fate posterior, legal); E4 con 1 puerto; pagos E2/E10; entradas apartadas en Husky/Overlord; A25/A18 compensado; etc. (documentados).
**Oráculo A**: SUP_FALSE con cabeza de playa occidental pasa a nota AMB-SUP-BEACH-SEA (encadenado de áreas marítimas no modelado en A).
**Oráculo B**: CMB-D06 y VP-CTL conocidos; CMB-D14 ambiguo (el libro dice «primary attacker» para un partisano apilado con unidades del Eje).
**Oráculo C (rerun)**: abiertos F-08 (retirada de cabeza de playa), F-10 (reserva en reclutamiento); RCT-*/VAL-REJECT-*/RUN-EXC son sondeos del oráculo sin la regla de menor aliado.
**Tests**: todos OK; auditb ampliado con Overlord sin intercepción. UI sin errores. IA reentrenada.

## v011 — Oráculo E (quinto oráculo independiente, `audit5/`)
Se apoya en las hojas impresas de preparación, PAC 1/2 y el reglamento (no en el motor). Verificó datos (CRT 143 celdas, tabla de partisanos, costes, espacios de evento, clima, 33 hexes objetivo, cartas E1–E19), secuencia de turno, victoria, Overlord y datos de setup. 21 mutaciones, 21 detectadas. No verificado: `audit5/NOVERIF.txt` (N01–N22).

**Fallos reales corregidos**
- F-E1 un marcador Axis compartido en la caja de planificación no se podía jugar (el propio marcador contaba como duplicado) → `pickPlanning` ya es legal (6 paso 3).
- F-E2 marcadores con evento pendiente tras un evento ya no quedan sin resolver al empezar el round (10.1 paso 8).
- F-E3 «Pass» sin orden avanza hasta el siguiente marcador de otra facción por delante en la pista.
- F-E4 tabla de partisanos «Italy*»: se repite la tirada si Italia NO se ha rendido (estaba invertido).
- F-E5 Overlord: Italia empieza rendida (E16 ya no la cambia de bando ni da +1 PT).
- F-E6 Overlord: el 8.º Ejército italiano pasa a la reserva occidental (facción WEST).
- F-E7 marcadores «Beach Closed» colocados (Campaign/Husky: 3009, 2810, 2314, 2416; Overlord: 3009, 2810); E12/E16 los retiran (Toulon=2314, Génova=2810).
- F-E8 Campaign: Vlasov entra en Turn 6; 9 Gd y 4 Gd Tk en Turn 8.
- F-E9 Campaign Oeste: el marcador impreso es MECHANIZE (ya no queda en Recruit).
- F-E10 cajas SW iniciales con la cara impresa (Husky/Overlord Oeste, Overlord OKW).
- F-E11 (F-08) retirada de cabeza de playa vacía al INICIO de la ronda OKW (2.4.2); el modelo de C era erróneo (las tropas de fortaleza sí cuentan).
- F-E12 la flota rumana de Overlord se retira en cuanto no quedan unidades rumanas (tras eventos y al empezar el round).
Resueltas sin fallo: F-10 (7.6.2 «any infantry-type unit»: correcto), A21 (se conserva; Fate/A16 lo mueven legalmente).
**Ajustes de oráculos previos**: B INI-009 exento para pickPlanning; B INV-003b admite 8 It occidental; E TRN-PLAN-PLAYABLE no se evalúa con un pending abierto.
**Pruebas**: todos los tests OK (auditb con bloques D/E), A sin violaciones, B solo conocidos, UI sin errores, IA reentrenada.

## v012 — Oráculo F (sexto oráculo independiente, `audit6/`)
Verificó datos contra las imágenes del módulo: 157 contadores (785 comprobaciones del .vmod, 0 fallos), 27 flotas, 18 aéreos, 105 cartas (OCR + 67 vistas a ojo), 27 playas, 33 objetivos, 62 puertos + 6 fuera de mapa, 101 ciudades, terreno (567/579 por color; 12 costeros ambiguos), adyacencia (2233 pares exactos). Movimiento, retirada, p2p, fuerzas/columna/DRM de combate (1873/1873) y suministro del evento (21 590 unidades). Fin de partida por inyección: 10 PV, rendición de Alemania, E2 Red Tide, E5 UN, E19 VE-Day. 21 mutaciones detectadas. No verificado: `audit6/NOVERIF.txt` (N01–N26).

**Fallos reales corregidos**
- F6-1 E16 quitaba los «Beach Closed» equivocados: Toulon = 2314 y Génova = 2416 (3009 = St. Nazaire y 2810 = Burdeos permanecen). Corrige la suposición de la v011 (3009/2810), que era errónea.
- F6-2 «Always fair weather in Egypt and Libya»: ahora el clima en Egipto y Libia es siempre Fair para combate (fuerza, DRM, aire superior, cartas), movimiento (coste y terreno difícil), ataque de blindados y suministro.
- F6-3 «OKH Vlasov» puede abastecerse en Kiev (3230) y Minsk (3528) (bandera de San Andrés).
- F6-4 W24 «Defending hex is in Italy»: Libia (colonia) ya no cuenta como Italia (Sicilia/Cerdeña/Rodas siguen contando: ambiguo, N21).
Verificado limpio: «pasar sin orden» (posición absoluta, DIR-PASS-a/b/c/d).
**Ajustes de oráculos previos**: A y B usan clima Fair en Egipto/Libia.
**Abierto**: B (semilla 43, Campaign, paso 3663) marca fuerza defensora 2≠1 en una partisana sola tras A21 jugada y A16 de reacción: interacción de cartas sin resolver (A coincide con el motor).
**Pruebas**: todos los tests OK, A sin violaciones, UI sin errores, IA reentrenada.

## v013 — Oráculo G (`audit7/`)
Oráculo independiente: playas, reclutar/mecanizar, naval, resultados de combate, lados del mapa, clima y fin de partida por inyección de estado; 28 mutaciones detectadas (28/28). Tandas: Campaign/Husky/Overlord ≈ 65 000 pasos.
Fallos reales corregidos:
- R1 `portmove.js`: movimiento puerto a puerto desde cabeza de playa a un área fuera del mapa cruzaba un límite de mar (2.4.2 / 7.1.2).
- R2 `attack.js`: la conversión de impactos en retirada solo se ofrece si existe camino legal (8 paso 6); antes se eliminaban defensores enteros.
- R3 `attack.js`: con fortaleza, la retirada es posible si todas las fortalezas se eliminan y quedan impactos (8 paso 6).
- R4 `reactions.js`: A16 ya no elimina un partisano involucrado en el combate en curso.
- R5 `data/sides.json`: 27 lados con ferrocarril según la imagen (4 diagonales pendientes de revisión visual puntual).
- B-D14 (2.2): un partisano atacado apilado con unidades del Eje exige que una de ellas sea el atacante primario (`attack.js` options/build); oráculo B ajustado (D08 en el propio hex).
Decisiones: W24 mantiene Italy+islas (Libya no); A7 incluye Vichy (menor del Eje = toda nación OKH/OKW salvo Alemania). A21+A16: la fuerza 2 del partisano solitario era correcta; el fallo era R4.
Sin verificar (dentro del oráculo): `audit7/NOVERIF.txt` (43 entradas + decisiones v013).

## v014 — Oráculo H (`audit8/`)
Oráculo independiente: suministro cap. 11 (BFS propio), control/ZOC/apilamiento/PV/iniciativa/fin de partida, Overlord cap. 14, Break Out y movimiento estratégico, 59 cartas de combate contrastadas con imagen (0 diferencias). 23/23 mutaciones detectadas; ~50 000 pasos sin violaciones del motor.
Datos corregidos: raíl 3237|3336 era erróneo (solo 3237|3337); país de 3233, 3234, 3134, 3035 = Soviet Union (frontera nacional en imagen). Confirmadas con raíl: 3819|3918, 3338|3438, 3518|3618.
Pendiente en el oráculo (`audit8/NOVERIF.txt`): clúster Hungría/Rumanía/Serbia, 3425/3426, Vlasov, playa como fuente de control, 24 puntos.

## v015 — Oráculo I (`audit9/`)
Capa de datos contra hojas impresas y .vmod, reglas de caps. 1–6/12–14 por inyección de estado (iniciativa 4000 casos/semilla, nuevo turno, victoria 3000 casos), propiedades (guardado/carga, reproducibilidad, clon, legal⇔aceptada); 41/41 mutaciones detectadas; ~98 000 pasos.
Corregido:
- DAT-FACE (grave): `data/setup.json` tenía 162 fichas terrestres con la cara inicial equivocada (heurística de `tools/build_setup2.py`); ahora `back = emb[1]=='2'` del .vmod y las de Force Pool por el frente (Campaign 60, Husky 46, Overlord 56).
- DAT-COUNTRY: 19 hexes (Hungría/Rumanía, Prusia Oriental → Greater Germany).
- DAT-IDENT: OKH 4 y OKH 9 intercambiados en Overlord (3430/3629).
- `engine.js step`: rechaza pick/pickPlanning/passNoOrder/reseed/endOrder/toPlanning no incluidos en legalActions.
- Break Out (A5/A13) (hallado por el oráculo H en la nueva semilla): el suministro del hex de destino se calcula con las unidades reubicadas y para todas ellas (`units_util.js`).
Notas: H ajustado (STRAT-BEACH-ORIGIN); pendiente en `audit9/NOVERIF.txt` y `audit8/NOVERIF.txt`.

## v016 — Oráculo J (`audit10/`)
Interfaz, IA, rendimiento/PWA y segunda lectura de combate/naval; 44/44 mutaciones detectadas; 1 738 inyecciones de combate y 46 430 navales.
Corregido:
- J-UI-CLOSE-X-SOFTLOCK: el ✕ de las hojas de decisión lanzaba `refreshDecision is not defined` y bloqueaba la partida; ahora oculta la hoja y aparece el botón «↩ Volver a la decisión».
- J-RUL-UKAIR (2.3): el aire del área Reino Unido cuenta adyacente a sus 6 hexes de playa (`attack.js airInRange`, datos `offmap.json beachHexes`).
- J-UI-TABLE-PW/SW (7.8, 7.9): tabla de resolución (con rangos 2–4/5–9/10+ y Tabla de partisanos) ANTES de la tirada, con botón «OK, tirar».
- J-UI-ROLL-HIDDEN: tras tirar el combate se muestra un popup con dados, modificado, columna e impactos.
- J-UI-ORDER-NOIMG: imágenes y nombres para los 19 marcadores de orden (Reclutar/Mecanizar, partisanos, HQ, Eje) y `attack_redeploy`/`redeploy_attack`.
- J-PWA-CACHE-NAME: la descarga sin conexión usa la caché `downfall-offline`, que el service worker conserva; `addAll` con `cache:'reload'`.
- J-AI-WEIGHTS-LS-STALE: pesos nuevos de `ai_weights.json` sustituyen a los guardados de una versión anterior.
- J-AI-FIXED: `sw_dir`, `flip_fortress` (solo la facción que juega) y `guard_upgrade` ya generan candidatas variadas para el autoaprendizaje.
- Naval 9.1: «+1 si una flota participante tiene aire intrínseco» se suma una sola vez (antes, por flota); oráculos A y B ajustados.
Documentado sin cambio (en `audit10/NOVERIF.txt`): niveles de IA (hard vs medium no concluyente), bloqueo de ~3 s del peor `choose()` hard en el hilo principal, precaché parcial de imágenes (se completa con la descarga sin conexión), Safari/WebKit no probado.

## v017 — Oráculo K (`audit11/`): cartas, eventos, refuerzos, PW/SW, partidas largas
Cobertura: eventos E1–E19 (3 escenarios), reparto de manos, 886 casos HQ/combate, retiradas A17/S14/S23/S31/W18→W24, cartas situacionales, umbrales PW/SW, 90 partidas IA vs IA (0 violaciones, 0 bloqueos). Mutaciones 26/26 detectadas.
Fallos reales corregidos:
- E1: Ploesti no se resolvía (solo existen nombres de objetivos) → hex 2628.
- E7: el paso búlgaro se perdía si resolvía SOV/WEST (unidades de OKH/OKW; asigna quien resuelve) → `unitFaction`.
- E8: las Guardias que no pueden colocarse permanecen en Pending (10.2), ya no van a la reserva.
- +1 persistente (E3/E6/E8, 10.2 «each of its rolls except weather») aplicado también a E10, A25, W19, A11 y ataques navales (portmove/supsea).
- 7.6.2: la entrada de infantería desde reserva respeta el máximo de 6 pips por ideología.
Ajustes de oráculo: totales de E10 incluyen el +1 persistente; el arnés usa `unitFaction`.
Sin verificar: ver `audit11/NOVERIF.txt`. Dado de fallo de mando sigue como ambigüedad (AMB-CMDFAIL-BONUS).
Segunda pasada de v017 (oráculos B/G con semillas nuevas):
- Fallo real corregido: Overlord 14 — con un partisano en la ruta terrestre, el motor prefería evitar el partisano usando Báltico/Negro y cobraba iniciativa de más; ahora se prefiere siempre el trazado sin esos mares (test auditb-K2).
- Ajustes de oráculo (falsos positivos): B cuenta el aire en áreas fuera de mapa (Reino Unido) como «en mapa» (10.3); B exime al Mulberry del límite de 4 pasos (solo aplica a cabezas de playa, 2.4.2); G usa `unitFaction` en E7 y no exige avance cuando el atacante ya estaba apilado con el partisano en el hex objetivo.
- Conocido (no fallo): CMB-D06 por adyacencia de cabeza de playa (Toulon).
Tests unitarios y UI t1/t2 en verde; IA reentrenada; `sw.js` = downfall-v017.

## v018 — Oráculo L (`audit12/`): traza/modelo-sombra, iniciativa, clima, turno, PV, victoria, pista de acción, combate, aire, datos y persistencia
Cobertura: 150 partidas (~310 000 pasos) en los 3 escenarios, inyección de 8000 casos (avance de iniciativa, clima, victoria, turno 8, VE-Day, costes de órdenes), 143 celdas de la tabla de combate, 28 órdenes y 157 unidades contra el módulo, guardado/carga/clon/reproducibilidad por semilla. Mutaciones 30/30 detectadas.
Fallo real corregido: 6 paso 3 — sin fichas de orden jugables y con la copa vacía se pasa; el motor ofrecía solo «ataque gratuito» si había una carta en mano (`engine.js` legalActions). Ahora se ofrece pasar además de las cartas (test auditb-L).
Sin verificar (dentro del oráculo, `audit12/NOVERIF.txt`): planning con caja ocupada, barajado perezoso/eager, avance 0 en HQ, mazos agotados, robo extra con Strategic Bombing, posiciones iniciales de iniciativa SOV/OKH/OKW en Husky/Overlord, fin por 10 PV/rendición/VE-Day solo por inyección, sin modelo de suministro ni fuerzas/DRM de combate en L, carga en otro navegador.
Tests unitarios, UI t1/t2 y IA reentrenada; `sw.js` = downfall-v018.

## v019 — Oráculo M (`audit13/`): suministro y movimiento independientes, fortalezas/retiradas, fuzz, IA, guardado, UI (jsdom), cartas
Cobertura: partidas completas en los 3 escenarios con invariantes globales (conservación, apilamiento, una ideología por hex, aire, PV); suministro recalculado por unidad con pruebas metamórficas; movimiento (destinos y pagos de partisano) y 2942 adyacencias; fortalezas, retiradas y avances; fuzz de acciones ilegales/fuera de fase y cargas `decide` corruptas; IA (≈80 estados, 0 jugadas ilegales); guardado/carga con pendientes de todos los tipos; UI con jsdom; 27 cartas HQ y ayudas contra las imágenes. Mutaciones 21/30 detectadas (las 9 restantes, de retiradas/fronteras A.4/activación por icono/persistencia/refuerzo máximo, quedan listadas en `audit13/NOVERIF.txt`).
Fallos reales corregidos:
- V1 (7.1.1): el movimiento elegía la ruta con más PM restantes aunque pagara iniciativa de partisano; ahora se alcanza cada destino por la ruta de menor pago (`performmove.js reach`, etiquetas no dominadas).
- V2: un `decide` rechazado dejaba el estado mutado (refuerzos, mecanizar, p2p, retirada, planning…); `step` es ahora atómico: ante cualquier excepción restaura el estado previo.
- V3: se aceptaban acciones fuera de fase con un pendiente abierto y sin guardia de fase (`begin`, `resolveEvent`, `resolveNT`, `endOrder`, `freeAttack`); toda acción que no sea `decide` se valida contra `legalActions`.
- V4: Kattegat (Aalborg+Copenhague), Canal de Kiel (Kiel) y Canal de Suez (Suez+Port Said) se trataban como «solo Oeste»; ahora dependen del control de esos hexes (nuevo `seapass.js`); solo Gibraltar es exclusivo del Oeste. Cierra NV-01 del oráculo C.
- V5 (UI): el reparto de impactos marítimos ya no permite asignar de más y tiene «Reiniciar asignación».
- V6 (UI): los efectos automáticos tras una acción humana (pagos de partisano, refuerzos, partisanos colocados, comprobación de suministro, fallo de mando, escasez, guerra estratégica, eliminaciones) salen en una ventana «Efectos automáticos del motor» con OK.
Pendiente declarado: el aviso previo (antes del efecto) para esos efectos solo existe para las fases automáticas (`describeAuto`); los demás se anuncian justo después.
Tests: auditb-M; baterías unitarias y UI en verde; IA reentrenada; `sw.js` = downfall-v019.

## v020 — Oráculo N (`audit14/`)
Decimocuarto oráculo independiente (combate con recálculo y CRT exhaustiva, retiradas, movimiento, alcance aéreo, cabeza de playa, determinismo). 35 mutantes: 30 detectados; los 5 restantes (M24, M26, M31, M34, M35) son equivalentes (ZOC ya excluida por 2.1.6, alcance aéreo del setup, código muerto).
**Fallos reales corregidos**
1. A.1: una retirada (y cualquier apilamiento) podía terminar en un hex con unidades de otra ideología (SOV↔WEST). `performmove.js stackOk` ahora lo rechaza.
2. 7.1.4: las tropas de fortaleza aisladas podían voltear (se comprobaba `u.isolated`, nunca escrito). Ahora `u.iso`.
3. 2.1.5: la estrella de élite no cuenta en la cara de fortaleza de OKW 1 Para y OKH Fn Isthmus (`toCU`).
Tests: `auditb-N`.
**Decisión de diseño sin cambio**: en un ataque marítimo ≤4 el motor voltea la flota interceptora más fuerte (9.2); elegir la unidad interdictada queda como límite documentado en `audit14/NOVERIF.txt`.
**Sin verificar (en `audit14/NOVERIF.txt`)**: naval integrado en partida, refuerzos/reclutar/mecanizar, condiciones de victoria, arranque exacto de Husky/Overlord, eventos E1–E19, cadena de suministro (`u.iso` como dato), flujo de aerotransporte interactivo.

## v021 — Oráculo O (`audit15/`)
Decimoquinto oráculo independiente: guerra naval en partida, refuerzos/recluta/mecanizar, victoria (10 PV, rendición, turno 8), arranque de los 3 escenarios contra `.vsav` y hojas impresas (405 piezas), eventos E1–E19 por OCR, E9/aislamiento, aerotransporte W19, tabla de partisanos PAC 2. 35 mutantes: 33 detectados (M29 coincide con F1; M31 apilamiento 7 pips lo cubren oráculos previos).
**Fallos reales corregidos**
1. 2.2: un partisano eliminado (en combate, por carta, en reacción, o la entrada `null_null` de la hoja de preparación) volvía a la reserva y se podía recolocar. Ahora se marca `removed` y se excluye de la reserva.
2. Hoja Campaign West: las flotas de refuerzo futuro (cajas Turn 3 y Turn 4) empezaban en Pending Area y E8 las desplegaba en el turno 1. Ahora empiezan en su caja de turno y pasan a pendientes en `newTurn`.
3. 10.2: el dado de Command Failure y el de `lose_initiative` no sumaban el +1 persistente. Corregido.
4. 10.2 E11 / E16 + 7.9.1/7.9.2: Malta se movía sin ajustar el objetivo SW_malta ni las flotas italianas. Ahora se aplica el ajuste (con elección del OKW cuando hay que quitar flotas, encadenada tras la reubicación aérea de E11).
Tests: `auditb-O`.
**Sin verificar (en `audit15/NOVERIF.txt`)**: trazador de suministro propio, pago de partisano en el trazado, insignia de suministro, hojas OKW Husky/Overlord, OKH Overlord, Soviet Overlord completas, ataques de partisanos, VE-Day, W19 con cartas Fate, cartas de acción A/S/W, intercepción con movimiento portuario en el mismo paso. Nota: los `.vsav` de Overlord intercambian OKH 4 y OKH 9 respecto a la hoja impresa; el motor sigue la hoja.

## v022 — Oráculo P (`audit16/`)
Decimosexto oráculo independiente: trazador de suministro propio (Dijkstra con intercepción, control, ZOC, partisanos, insignia, puertos, Mulberry) comparado con el motor unidad por unidad (~3000 por partida) en E9 y refuerzos; partisanos (tabla PAC 2, colocación, pagos, movimiento); fin de partida (turno 8, VE-Day, desempates); cartas HQ y 8 de combate por imagen; hojas impresas Overlord OKH/OKW/Soviet; ejemplos del libro (Stalingrado, partisanos, clima, intercepción 7 vs 4); apilamiento A.1 como invariante. 37 mutantes: 36 detectados (M11 equivalente en la práctica).
**Fallos reales corregidos**
1. Datos: Casablanca (1803/1903) estaba en el Atlántico Sur; el ejemplo de suministro del libro lo traza por el Atlántico Norte. Corregido en `hexes.json` y `sea_areas.json`.
2. 9.1/11.2: las unidades occidentales en áreas terrestres (Reino Unido, etc.) no pagaban intercepción en E9/refuerzos. Ahora `inSupply` calcula `contested` también para áreas.
3. 2.2 (omisión): los partisanos no podían moverse. Nuevo: en un Redeploy con símbolo de partisano (`sov_r3a`, `wst_ar`) cada partisano activo mueve una vez con los PM de la orden, ignorando unidades y ZOC, sin cruzar la frontera de su país y sin compartir hex con otro partisano (`PM.partisanOptions`, decisión `pmove`, botón «Mover partisanos» en la UI, la IA lo usa de forma aleatoria ponderada).
4. 2.2: el trazado de suministro tomaba la primera ruta; ahora minimiza el pago de iniciativa por partisanos (cola por niveles).
5. 2.4.2: una unidad no US/CA/UK sobre un Mulberry no podía trazar para refuerzos; el Mulberry es puerto ilimitado y se exime de la restricción de cabeza de playa.
Tests: `auditb-P`.
**Límites declarados (en `audit16/NOVERIF.txt`)**: la ruta de suministro no minimiza áreas de mar disputadas más allá de los tres niveles existentes (sin mar / sin disputadas / cualquiera), por lo que el caso Suez→Índico→Ciudad del Cabo del oráculo queda sin cambio (depende de la lectura de control de Suez); el movimiento del partisano usa los costes de terreno normales (el libro solo dice que ignora unidades); colocación de aéreos en puertos sin ciudad ni ferrocarril; control A.2 de un Mulberry como ciudad amiga; cartas de acción restantes solo por `cards.json`; hojas Husky, Campaign y Overlord Oeste; ejemplos de recluta/mecanizar y Francia del Sur; W19 con Fate y dos aerotransportadas; intercepción con movimiento portuario en el mismo paso; tablas de entrada de refuerzos.

## v023 — Oráculo Q (`audit17/`)
Decimoséptimo oráculo independiente: las 86 cartas A/S/W leídas en imagen (15 montajes) y ejercitadas en estados construidos por el método delta (HQ, combate, tirada, situacionales); hojas impresas completas de Campaign, Husky y Overlord Oeste; entrada de refuerzos y apilamiento 7.6.2; movimiento de partisanos (Dijkstra propio); rendimiento (Campaign 2691 pasos/85 s, Husky 1640/49 s, Overlord 1438/25 s, sin excepciones, deterministas). 38 mutantes: 38 detectados en la pasada final.
**Fallos reales corregidos**
1. A31 Conscription (OKH): los 2 pasos de infantería podían ir a unidades de élite; `cards.json` usa `non_elite` y el motor solo leía `not_on_elite`.
2. Hoja Campaign OKW: `okw_a3` y `okw_a3f` estaban intercambiadas entre Orders Track y Action Pool. Ahora se respeta `ordersetup.json` (`fixAttackVariants`).
3. Overlord: Cagliari (2016) debe empezar con control Occidental, y en general se aplican los marcadores de control impresos de `setup.json` (Campaign 1812 West, Overlord 2016 West, Axis 1526/1729).
4. Husky OKH 4Pz (hex 3233): la hoja imprime 4 pips (lado tanque); el motor tenía 3 (el `.vsav` lo guarda con 3). Se sigue la hoja impresa, igual que en la decisión de Overlord OKH 4/OKH 9.
5. 2.2: un partisano no podía entrar en un hex con otro partisano, pero el motor permitía atravesarlos; ahora no los atraviesa.
Tests: `auditb-Q`.
**Sin verificar (en `audit17/NOVERIF.txt`)**: S18, S10, A18, A25, W3, W10, W11 y su reacción, W2/A16, A5/A13, A10/S4/W8, ataques libres A23/S3/S25/S30/W12/W21 y Fate A1/S1/W1 en estados construidos; ejemplos exactos de Recruit/Mechanize, Sur de Francia (2713) y suministro ejemplo 1; W19 con Fate o dos aerotransportadas; intercepción con movimiento portuario en el mismo paso; Casablanca/Mulberry/intercepción de áreas (cambios de v022) sin test propio; fin por 10 PV y rendición en juego natural largo; partisano con nieve/barro y lados de playa; rendimiento medido solo con seed 3.

## v024 — Oráculo R (`audit18/`, decimoctavo, independiente)
Objetivo: cubrir los límites NOVERIF de audit13–17 (cartas de acción no ejercitadas, ejemplos numéricos del libro, W19, intercepción+puerto, fin natural, partisanos, suministro).
Cobertura nueva (12 ficheros, ~7 s): cartas S18/S10/A18/A25/W3/W10/W11/W2/A16/A5/A13, ataques libres A23/S3/S25/S30/W12/W21, Fate en combate y `persistentMod`; ejemplos 2713, Control A.2, Recruit/Mechanize, ejemplo 2 de combate, intercepción Mediterráneo Central; W19 con dos aerotransportadas; intercepción con movimiento de puerto (4000 casos), Casablanca; 36 partidas naturales IA vs IA con monitor de PV independiente; partisanos (1500 casos de movimiento, 600 de colocación); desempates, rendición, VE-Day.
Mutación: 45 mutantes, 42 detectados, 3 equivalentes justificados.

Violaciones reales corregidas (5):
1. **R-STRAT-NULLCTL**: el movimiento estratégico rechazaba hexes sin control de ninguna ideología; la regla (Friendly) los acepta (`portmove.strategicDests`).
2. **R-FREE-START-OFFER**: tras un ataque libre no se ofrecía una carta «al inicio de tu orden» (l.1457-1459); ahora `startFree` ofrece `sit_offer` y S10/A18/A25 valen para órdenes libres.
3. **R-FATE-A25**, 4. **R-FATE-W19**, 5. **R-FATE-CMDFAIL**: Fate («tras cualquier tirada…») ahora se ofrece también en la tirada 2d6 de A25, la 1d6 de Airdrop (W19) y el dado de Command Failure; repetición con 1d6 donde corresponde. Interpretación literal del texto de la carta (documentada).
Falsos positivos/equivalentes: isFortress+airdrop; mutantes M9, M12, M30.
Límites que quedan (en `audit18/NOVERIF.txt`): ejemplo 1 de suministro (figura sin estado completo; nota R-EX-SUP1-DE-AMBIG), «Italy*» de la tabla de partisanos (nota al pie no disponible), fin natural por 10 PV/rendición (solo estados construidos y tests puros), hojas impresas Husky/Overlord no recomparadas, movimiento estratégico por mar solo por lectura, frase l.1053, flotas que se mueven en el mismo paso, Mulberry A.2 por lectura.
Test de regresión: `auditb-R`. Service worker `downfall-v024`.

## v025 — Oráculo S (`audit19/`, decimonoveno, independiente)
Cobertura nueva: ejemplo 1 de suministro (p.35) reconstruido desde la figura (motor y trazador independiente coinciden con el libro; la «posible desviación» de audit18 era por unidades parciales de borde; confirmada la lectura «3 hexes libres y luego ferrocarril»); movimiento estratégico por mar (32 901 comparaciones); flotas (1000 casos, 3007 áreas disputadas); regla l.1051-1053 de partisano apilado con Eje (cerrada: la unidad del Eje es la primaria, defiende solo el partisano); hojas impresas Husky/Overlord unidad por unidad; colocación aérea (16 927 hexes); Mulberry; cadenas del evento E9. Mutación: 37 mutantes, 31 detectados, 6 supervivientes (1 equivalente M17; M7, M28, M29, M33, M34 sin caso discriminante en esta suite).
Violaciones reales corregidas (4):
1. **R19-SHEET-OVERLORD-STEPS**: OKH 4@3629 tiene 4 pasos y OKH 9@3430 tiene 3 (hoja impresa; el motor los tenía intercambiados). `data/setup.json`.
2. **R19-WEATHER-FATE-OFFER**: Fate (A1/S1/W1, «after any … roll») también sobre la tirada de clima; repetir no es modificar (el clima «nunca se modifica» habla de modificadores). Interpretación literal sin FAQ que la contradiga; documentada. Nueva fase `weather_fate`.
3. **R19-AIR-OKW-FACTION-SOURCE**: 10.3 pide fuente de «cualquier nacionalidad de su facción»; OKW ya no usa fuentes RO/HU/SK/FI (solo OKH).
4. **R19-STRAT-AXIS-BEACHHEAD**: el movimiento estratégico no puede terminar en un beachhead occidental si no es WEST.
Ambigüedades sin decidir (en `audit19/NOVERIF.txt`): Mulberry como «ciudad amiga» en A.2; Mulberry y colocación aérea; E9 con dos rutas válidas (tierra vía partisano vs mar disputado): política de elección, el libro no fija preferencia.
Test de regresión: `auditb-S`. Service worker `downfall-v025`.

## v026 — Oráculo T (`audit20/`, vigésimo, independiente)
Cobertura nueva: los 5 mutantes supervivientes de audit19 (casos discriminantes: pasan en el motor real); tipo/cara de fichas y pistas de órdenes de las hojas impresas (detector de símbolos + pips + OCR); fronteras A.4 de S4/W8 para las 4 facciones (1200 estados, 0 violaciones); fuentes RO/HU/SK/FI en colocación aérea; flujo completo de Fate (jugar/no jugar, reshuffle, descarte, varios portadores); decisión con evidencia sobre Mulberry. Mutación: 45 mutantes, 36 detectados (9 supervivientes descritos en `audit20/NOVERIF.txt`).
Violaciones reales corregidas:
1. **R20-SHEET-TYPE-OVERLORD**: tres fichas de Overlord con cara mecanizada en el setup (OKH 2 Hu@2926, soviética 64/57/69@3232, 46/47/56@2831); la hoja muestra la cara de infantería. `data/setup.json` back:false.
2. **R20-AIR-NATIONALITY**: la colocación aérea usa lista positiva de nacionalidades de la facción (OKH BG/FI/HU/IT/RO/SK/VLASOV/GE; OKW FR_VICHY/BG/IT/GE; SOV SU/YU; WEST US/FR/CA/UK/NZ + Mulberry).
3. **R20-CHAIN-STEPS**: en intercepciones en cadena, el +1 por «más de dos pasos» usa los pasos vivos tras perder pasos en la zona anterior (`portmove.decideHits`).
4. **R20-FATE-REOFFER-NEWROLL**: tras repetir una tirada con Fate se vuelve a ofrecer Fate sobre la nueva tirada a quien rechazó antes (combate y tiradas de orden); el clima muestra los dados reales.
5. **R20-MULBERRY-AIR**: 2.4.2 define el Mulberry como hex permanente con «unlimited port/city»; se permite colocar aéreos en él (la cabeza de playa sigue sin aéreos).
Falsos positivos/decisiones: partisanos eliminados en la hoja Overlord (inventario 9 vs 10 sin efecto de juego); clasificador (guarnición leída como leg).
Pendiente documentado (`audit20/NOVERIF.txt`): Mulberry como fuente de control A.2 (no aplicado: tocaría PV de ciudades); apilamiento 4 y puerto a puerto del Mulberry; política de ruta de suministro E9 (el libro calla: elección del jugador); Fate en tiradas de A11 Heavy Tanks, Strategic Impact, ataque marítimo y lose_initiative (lectura literal «any roll», aún sin oferta); tabla «Italy*»; pistas de órdenes sin ver en 4 hojas.
Test de regresión: `auditb-T`. Service worker `downfall-v026`.

## v027 — Fate sobre Strategic Impact y lose_initiative
Continuación del triage del oráculo T: la carta Fate («Play after any Soviet or Western/OKW roll») se ofrece ahora también en los dos dados de Strategic Impact (cada dado con su facción y su +1 persistente) y en la tirada d6 de lose_initiative de las cartas situacionales. Mecanismo genérico `resume` en `performops` (`rollGen`, tiradas con `nd` dados). Test `auditb-U`. Sigue pendiente (explicado en `audit20/NOVERIF.txt`): Fate sobre el ataque marítimo y A11 Heavy Tanks. `downfall-v027`.

## v028 — Oráculo U (`audit21/`, vigesimoprimero, independiente)
Cobertura nueva: los 9 mutantes supervivientes de audit20 (todos detectados o equivalentes; 40/44 detectados en total), las 4 pistas de órdenes pendientes (Overlord Soviet/West, Husky West, Campaign OKW: coinciden con imágenes, setup.json y motor), Fate de v027 (Strategic Impact, lose_initiative: sin violaciones; flujo completo), 36 partidas naturales (35 terminan en turn8_period3; 6 partidas llegan a 10 PV: por fin observado el final por 10 PV sin violaciones) y 16 partidas E9.
Violaciones reales corregidas:
1. **fleetDests (7.1.3)**: una ruta no disputada más larga podaba destinos alcanzables (con más MP se alcanzaban menos destinos). Reescrito como DP por capas (área, pasos ≤ MP).
2. **supsea.finish**: tras una intercepción bloqueada, los candidatos de reasignación ignoraban noElite (A28) y la partida podía atascarse (Husky seed 106).
3. **Mulberry (2.4.2)**: «unlimited port/city»: sin límite de 4 pasos y con puerto a puerto libre (la cabeza de playa normal conserva sus limitaciones).
4. **Fate** («any roll») ahora también en el ataque marítimo (ambos flujos: puerto a puerto y reasignación de refuerzos) y en A11 Heavy Tanks; hueco confirmado por U y cerrado.
Falso positivo: R21-P2P-ONE-CHECK-PER-ORDER (7.1: un chequeo por movimiento que entra en zona disputada; el «una por orden» de 9.1.2 es solo para suministro).
Límites explícitos (`audit21/NOVERIF.txt`): política de ruta E9 (mínimo de iniciativa; sin implementar, 11,8 % de trazas pagan más), Mulberry como fuente de control A.2, mutantes M32/M34.
Test de regresión: `auditb-V`. Service worker `downfall-v028`.

## v029 — Oráculo V (audit22)
- Verificado de forma independiente el código de v028: fleetDests por capas (~54.000 casos, 0 violaciones), Fate en ataque marítimo, A11 y clima (prueba metamórfica), Mulberry sin límites de cabeza de playa, reasignación supsea con noElite, suministro aéreo por nacionalidad. 48 partidas naturales IA vs IA sin excepciones, atascos ni violaciones de PV. Mutación: 46/46 mutantes del motor detectados (incluidos M32 y M34).
- Violación real corregida: V22G-RETREAT-THROUGH-OTHER-IDEOLOGY. La retirada de 2 hexes y el hex adicional atravesaban hexes ocupados por la otra ideología aliada (SOV↔WEST); A.1 lo prohíbe «bajo ninguna circunstancia». Arreglo en attack.retreatDests. Test auditb-W.
- Límites abiertos (en audit22/NOVERIF.txt): política de ruta de suministro E9; Mulberry como fuente de control A.2 (lectura literal recomendada, toca PV de ciudades: decisión de diseño pendiente); Fate en movimiento de flotas sin caso dirigido; save/load durante Fate.

## v030 — Oráculo W (audit23)
- Verificado: arreglo v029 de retirada (A.1) con oráculo independiente de capas (~226k casos, 0 violaciones; audit14/retreat14 sin violaciones), Fate en movimiento de flotas, guardar/cargar durante roll_fate/weather_fate (4.107 comprobaciones), 63 partidas IA vs IA (~130k pasos) sin excepciones ni atascos, 6.479 comprobaciones de ventana de carta. Mutación: 66/70 mutantes de motor detectados (4 equivalentes razonados).
- Violaciones reales corregidas:
  - V1 (cap. 6 Paso 4): el Eje paga recargo solo por marcadores que su facción puede jugar; dos órdenes iguales delante cuentan una (orders.totalCost). Ejemplo del libro: dos Recruit delante → un recargo.
  - K2 (cap. 8 Paso 6): el defensor no puede elegir retirarse un nº de hexes sin camino legal si uno menor sí lo tiene; antes la unidad se eliminaba. attack.afterAttHits limita retreatMax.
- Test auditb-X (t23c, t23d). t23b requiere una copia instrumentada del motor (ver audit23/NOVERIF.txt).
- Menores sin efecto: defPartisans=[undefined] con un único partisano (serialización no idéntica estricta; no tocado porque el flujo actual depende de él), canRetreat con solo fortalezas.
- Límites abiertos: E9; Mulberry A.2; A18/A25 en ataque libre (libro ambiguo); N31 grupo atascado; retirada de partisanos de 1 hex.

## v031 — decisiones de diseño cerradas por regla (sin oráculo nuevo)
- Mulberry y control A.2: el libro define el Mulberry como «hex terrestre permanente con puerto/ciudad ilimitado» (2.4.2) y A.2 hace que el control de un hex vacío lo decida la unidad o «friendly city» más cercana por ruta andante. Ahora el Mulberry cuenta como ciudad amiga (control.controlMap con el estado). Cierra R20-MULBERRY-A2-CITY (antes 2/27 playas diferían). Test auditb-Y (audit23/t20j).
- Ruta de suministro (E9): el libro deja elegir la ruta a la facción y solo cobra por lo pisado (1 por partisano, 1 por área marítima disputada, 1 por Báltico/Negro en Overlord 14). supplyctx.inSupply ahora evalúa las rutas candidatas (sin mar / sin disputadas / con mar × evitando o no partisanos) y toma la de menor coste total; a igualdad, la primera. Ya no paga más que el mínimo (antes 11,8 % de trazas). Comprobado en partidas naturales (worse=0).
- Sigue abierto en NOVERIF: A18/A25 en ataque libre (libro ambiguo), N31, retirada de partisanos de 1 hex.

## v032 — Oráculo X (audit24)
- Verificado: control con Mulberry (1.134 casos, sin violaciones; todos los llamadores de controlMap reciben st), recargo de órdenes del Eje en picks (26.853), retirada A.1 y retreatMax (partidas naturales: 539 retiradas iguales al oráculo), 63 partidas IA vs IA (125.863 pasos) sin excepciones ni atascos. Suministro: 0 casos MISSING/EXTRA frente al trazador independiente de coste mínimo.
- Violaciones reales corregidas:
  - V1 (cap. 6 Paso 4): el coste de «a planificación» (toPlanning) no deduplicaba por tipo de orden del Eje (5.147/15.149 casos mal). Ahora usa orders.aheadCount, igual que totalCost.
  - V2 (cap. 11/11.2/9.1/2.2): la ruta de suministro no era de coste mínimo real. traceSupply es ahora un Dijkstra de coste total (1 por partisano pisado + intercepción real por área marítima, con milésima de desempate por nº de áreas disputadas) con ctx.seaPlan/seaExits; inSupplyArea (áreas terrestres occidentales) y traceHexAir (aéreo) usan el mismo criterio; contestedOnRoute minimiza intercepción real.
  - V3 (11.1): la colocación aérea del Eje no cobraba los partisanos pisados; ahora eventflow air_place llama a chargePartisans.
  - V4: en Overlord Báltico/Negro ya no cuentan como áreas disputadas (se cobran por Overlord 14).
  - V5 (E9, 9.1.2): el evento de suministro coordina rutas (voraz + 4 rondas de mejora) para pagar una sola vez por partisano/área; de 26/103 eventos con sobrepago quedan 3 (límite en audit24/NOVERIF.txt: el óptimo global es un problema de cobertura).
- Tests nuevos: auditb-Z (t24c, repro24_air, repro24_sea).
- Límites abiertos: E9 óptimo global (3/103), A18/A25 en ataque libre, N31, retirada de partisanos de 1 hex, ZOC del marcador de lanzamiento aéreo (el libro calla).

## v033 — Oráculo Y (audit25)
- Verificado: strengthMod.pays contra el libro (5.241 casos), cobro real = ruta (2.146+821 casos), refuerzo y colocación aérea con cobro ≤ mínimo (1.152+576), beachhead (249 estados), Overlord 14 (36+104 casos), 63 partidas IA vs IA (~122k pasos) sin excepciones ni bucles, guardar/cargar/clonar con pending sin diferencias.
- Violaciones reales corregidas:
  - V1 (11.1): el partisano del puerto de llegada/salida por mar no contaba en el coste de traceSupply (el motor pagaba 2 donde 1 bastaba). supply.js lo suma en ambas ramas de mar.
  - V2 (11.2/9.1): el refuerzo de unidades de área (Reino Unido, EE. UU., colonias…) no cobraba la intercepción marítima. supsea.plan y reinforce.traced incluyen ahora las unidades de área.
  - V3: reinforce.supplied de unidades fuera de mapa delega en inSupply (misma regla que el resto, incluye Overlord).
  - V4 (Overlord 14): la colocación aérea por Báltico/Negro no cobraba +1 y OKW podía usarlos; traceHexAir y airPlacementHexes aplican «primero sin esos mares», +1 para OKH/SOV y nada para OKW.
  - V5 (E9, 9.1.2): el plan coordinado del evento de suministro prueba varios órdenes de partida (motor, inverso, por coste, 3 barajados) y se queda con el menor total (267/267 facciones-evento al óptimo en el estudio de Y; antes 34/2.825 pagaban de más).
  - Rendimiento: memo por evento de las rutas y ZOC enemiga precalculada en traceSupply (evento Campaign ~1,9×, Husky ~3,9×, Overlord ~2,2× respecto a v031, <0,7 s absoluto; la colocación aérea y airPlacementHexes ahora son más rápidas que antes).
- Cerrado por el libro: A18/A25 en ataque libre (l.1448-1462 permite jugarlas «al inicio de tu orden» en una orden gratuita) a favor del motor.
- Test nuevo: auditb-A2 (repro25_port, repro25_area, repro25_ovair).
- Límites abiertos (detalle en audit25/NOVERIF.txt): residuo de 8 casos X-AIR-MINCOUNT (cmp25), 2 casos WEST de conjunto aéreo, caso Suez/URSS sin analizar, mutantes sin discriminar (~40) y sin ejecutar (M39-M58, M73-M79), N31, retirada de partisanos de 1 hex, ZOC del marcador de lanzamiento aéreo.

## v034 — Oráculo Z (audit26)
- Verificado: v033 V1 (partisano de puerto de llegada), V2/V3 (refuerzo de áreas: 1.485 cobros = ruta, 4.263 supplied = inSupply), Overlord 14 (OKW nunca usa Báltico/Negro, ~32k trazas), 63 partidas IA vs IA (123.836 pasos) sin excepciones; guardar/cargar/clonar con pending en 30+ tipos; retirada de partisano a 1 hex cerrada por lectura literal (l1058-1060).
- Violación real corregida: R1 (10.3, rb l1094-1097): traceHexAir no usaba las banderas aéreas por facción, así que el cobro de la colocación aérea podía terminar en una fuente de otra nacionalidad (p. ej. ciudad SU controlada por el Eje para OKH: pagaba 0 en vez de la ruta legítima). Ahora supplyctx.AIRNAT/withAir.
- Falsos positivos del oráculo Y cerrados: X-AIR-MINCOUNT (métrica), conjunto aéreo WEST (Mulberry, l1203-1207), Finlandia OKW, Suez/URSS perturbado.
- Test nuevo: auditb-B2.
- Límites abiertos (audit26/NOVERIF.txt): ZOC del marcador de airdrop (libro ambiguo; cambiarlo exige unificar todos los sitios), óptimo global E9 (1/~800), memo y ZOC precalculada sin verificación directa (timeout), Overlord 14 aéreo por mar no ejercitado, mutación incompleta, N31.

## v035 — Oráculo AA (audit27)
- Verificado: memo del plan E9 y ZOC precalculada no cambian resultados (428 eventos + 8.820 trazas, 0 diferencias); Overlord 14 aéreo por Báltico/Negro con estados naturales (30 casos: OKH/SOV +1, SOV sin flota del Eje 0, OKW nunca); 66 partidas IA vs IA (126.181 pasos) sin excepciones; guardar/cargar/clonar con pending (1.953 comprobaciones); mutación: 81 de 138 detectados.
- Corregido por doble lectura (oráculos Z y AA, rb l971, 1385-1388, 417): el marcador de airdrop no es «combat unit» y ya no ejerce ZOC en movimiento, retirada, suministro, movimiento estratégico ni rebase aéreo (R.zocUnit). Antes un defensor atacado con airdrop no podía retirarse nunca.
- Mejorado: el plan coordinado del evento de suministro (E9) incorpora un movimiento de «recurso gratis»; el caso Husky_32#26 pasa de cobrar 4 a 3 (óptimo exacto), 983/983 casos exactos sin empeorar, ~1,1× de tiempo.
- Test nuevo: auditb-C2.
- Límites abiertos (audit27/NOVERIF.txt): duda residual del libro en l2418/W19 (marcador tratado como unidad en overstacking; control.js lo sigue contando para el control), N31, «instance» de Overlord 14, FR_VICHY vs bandera FR en el aéreo de OKW, 56 mutantes supervivientes (políticas de E9 sin corpus, órdenes, banderas aéreas), rendimiento del evento en Husky ~3,8×/1 s.

## v036 — oráculo AB (independiente)
- Verificó los cambios de v035. Evidencia: 146 mutantes (≥100 detectados), 60 partidas naturales (114.282 pasos, 0 errores), óptimo E9 coincidente en 1113/1122 casos exactos.
- Corregido: V1 suministro por mar no puede llegar a un puerto en ZOC enemiga sin unidad amiga (l.2970-2972); V2 control.js ya no cuenta el marcador de airdrop como unidad (A.2); V3 bandera FR/FR_VICHY para el aéreo del OKW y entrada del Vichy Garrison por París (tabla l.4005); V4 presupuesto de playa maximizando pasos con suministro; V5 «recurso gratis» del E9 con todas las áreas. Optimización: Husky ≈1,4× v031.
- Test nuevo: auditb-D2. Oráculos t20g/t22d ajustados a la decisión FR del OKW.
- Límites abiertos (en audit13–28/NOVERIF): Overlord 14 «instancia»; reparto del presupuesto de playa como popup; caso E9 residual Husky_32#14v5 WEST; mutantes sin matar (M65, M66, M89…); N31; duda l.2418 marcador/apilamiento; FR_VICHY ambiguo (tabla vs cuerpo).
- Batería 21/21 rc=0, UI sin errores, reentrenado.

## v037 — oráculo AC (independiente)
- Verificó v036 con barridos por familias de estados, 12 partidas naturales y ~35 mutantes nuevos detectados (resto: equivalentes argumentados o sin diferencia observable).
- Corregido: V-A29-1 el aéreo occidental puede colocarse en las áreas Reino Unido / Oriente Medio (l.1097-1098), sin traza ni cobro (motor, autodecide y UI web/app.js); V-A29-2 el plan E9 solo cuenta partisanos como coste para el Eje (11.1), evitando desvíos de West/SOV por mares disputados.
- Test nuevo: auditb-E2 (air_area29). Batería 21/21, UI sin errores, reentrenado.
- Límites abiertos (audit29/NOVERIF.txt): Overlord 14 «instancia» (por hex vs por mar); adyacencia/alcance aéreo del área Oriente Medio; barridos e9x/e9w incompletos; mutantes sin diferencia observable (M66, M150, Q15, M100, Z18…); políticas E9 sin estado discriminante (M142, M145, Q37-Q45); UI de colocación en áreas no probada en navegador; V-A29-2 sin probar en partidas naturales.

## v038 — oráculo AD (independiente)
- Verificó v037 con 126 partidas naturales IA (258.452 pasos, 0 excepciones), 44 aleatorias, óptimo E9 exacto en 3.640 facción-eventos (todos iguales: cierra V-A29-2 en partidas naturales), barridos e9x/e9w/e9d/e9 completos y UI en Chrome real (Playwright).
- Corregido: V-A30-1 rebase de aéreo occidental solo en ZOC enemiga → «nearest hex or land area» (l.1137), con botones de área en la UI; V-A30-2 alcance aéreo del área Oriente Medio (adyacente a 1233 Port Said y 1133 Suez, l.595-596 + 1066); V-A30-3 `canRetreat` ya no se ofrece con defensor solo fortaleza (l.2549); test engine corregido (aire en áreas).
- Tests: auditb-F2; batería 21/21, UI sin errores, reentrenado.
- Decisiones de lectura sin FAQ, NO cambiadas (parches opcionales en audit30/patches): A1 Overlord 14 «each such instance» por hex (motor) vs por mar; A2 partisanos en refuerzos, memo una vez por orden (motor) vs por traza.
- Límites abiertos (audit30/NOVERIF.txt): movimiento terrestre por Oriente Medio sin modelar (B1); mutantes M66, M142, M145, M191, Q37-Q45 sin estado discriminante; M65 (lectura 11.1); Z18 solo parcial.

## v039 — oráculo AE (independiente)
- Sin violaciones reales de reglas en el motor v038. Evidencia: 24+13 partidas naturales IA (3 escenarios, 0 excepciones), combate 90.000 + 9.000 estados sin violaciones, lectura de victory/initiative/turn/orders/E10/estados iniciales, UI con Playwright en 3 viewports (44 tipos de popup, 0 errores), mutante Z18 matado (M31-CITYCTL-MISSED), M100/Q15/M150/M66 equivalentes argumentados, mutantes propios P1–P16 (13 detectados, P13 no aplica, P15 equivalente).
- Corregido (UI): dados/tablas invisibles — weather_roll, pw_roll, pw_table, sea_attack, sit_roll, a11_roll, strategic_impact y command_failure se muestran con `d1 + d2 (mod +k) = total`; la tabla de fallo de mando sale antes de la tirada; el motor añade `dice` a la nota weather_roll.
- Batería 21/21, UI sin errores, reentrenado.
- Abierto (audit31/NOVERIF.txt): E9 «recurso gratis» voraz por unidad (afecta solo a la IA; 19 casos motor<óptimo sin triar); políticas E9 M142 M145 M191 Q37 Q39 Q41 Q44 Q45 sin matar; finales por 10 PV, rendición y VE-Day sin alcanzar en juego natural; iPhone/iPad reales y service worker; movimiento terrestre por Oriente Medio; observaciones menores (veDay ganador null en empate, Vlasov sin hex de entrada).

## v040 — oráculo AF (independiente)
- Corregido: Oriente Medio pasa a ser un hex terrestre real (1234, adyacente a Port Said 1233 y Suez 1133; rb B l.590-596) con movimiento, ataque, ZOC, suministro, retirada, avance y p2p; guardados antiguos normalizados. E9 «recurso gratis»: búsqueda exacta (ramificación y poda, tope 4000 nodos) en lugar de pago voraz — 1831/1831 casos del barrido coinciden con el óptimo exacto. Vlasov entra por Kiev 3230 / Minsk 3528 si son del Eje. `toPlanning` valida oferta y recalcula el coste (17.304 variantes falsificadas rechazadas). Finales por 10 PV, VE-Day y turno 8 alcanzados en partidas naturales prefabricadas: sin violaciones.
- Tests nuevos: me.test.js; map.test.js ajustado (580 hexes de tierra). Oráculo t20f ajustado: el estratégico occidental que pasa por 1234 no se compara con el independiente (nota STRAT-ME-skip; solo se exige que el motor no sea peor), 1200 pruebas por defecto; cubierto por audit32/me32.js y me32b.js. Batería 23/23, UI sin errores, reentrenado.
- Lecturas mías del oráculo, revertibles (audit32/NOVERIF.txt): canal de Suez como río de lado de hex; puerto de Oriente Medio +1 al defensor; sin frontera A.4; unidades aéreas en Oriente Medio siguen en la caja; tránsito de suministro Índico→1234→E. Med. sin controlar Suez (lectura mar→puerto→mar heredada).
- Abierto: movimiento/p2p de Oriente Medio por clics en la UI sin probar; 8 mutantes de política E9 (equivalentes argumentados, no demostrados); victory.js sin mutar; rendición no espontánea en partidas IA; guardados a mitad de ataque/retirada.

## v041 — Oráculo AG (audit33)
- Violación real corregida: datos de Egipto (data/sides.json, leídos del mapa): faltaba el ferrocarril 1133|1233 (Port Said–Suez) y el río del Nilo en 1232|1233; el oráculo estratégico independiente strat33 pasó de 74 violaciones a 0 en 2949 pruebas.
- Verificado sin violaciones: ME por clics reales de UI (perfil iPhone 14 Pro); guardar/cargar en cada paso (99 partidas, 117.888 pasos, 0 diferencias); victory.js (23/25 mutantes muertos, 2 equivalentes); finales naturales (VE-Day, 10 PV, evento).
- Adaptado: audit20/t20f.js (salta casos con corredor Egipto/ME, nota STRAT-ME-skip).
- Límite abierto (se implementa en la siguiente ronda): tránsito mar→1234→otro mar sin controlar Suez y Port Said en suministro/estratégico (nota del mapa).
- Sin matar: 8 mutantes de política E9 (equivalentes mientras la búsqueda exacta cierra el caso). Safari y dispositivos reales sin verificar.

## v042 — Oráculo AH (audit34)
- Tránsito mar→puerto→mar (nota del mapa de Suez; igual en Gibraltar): estado de modo de llegada en suministro y movimiento estratégico; oráculos independientes strat34/sup34/p2p34: de 529 destinos mal (estratégico) y ~57 casos EXTRA por barrido (suministro) a 0.
- Puerto a puerto: Creta/Rodas/Gibraltar ahora por la ruta de menos áreas disputadas (21 de 13.540 destinos).
- Datos: 56 lados con río marcados «sin río» corregidos por lectura visual del mapa (revertible; no es regla del libro).
- Tests: test/suez.test.js nuevo; batería 23/23; UI sin errores; reentrenada.
- Límites: cadena mar→1233→ferrocarril→1234→mar con solo Port Said amigo sigue permitida (libro l.2961-2968; la nota del mapa pediría ambos); 8 mutantes E9 sin matar; ríos con desplazamiento >14 px no buscados; sin Safari/dispositivos reales.

## v043 — Oráculo AI (audit35)
- Fallo del motor corregido (src/attack.js): un atacante en el mismo hex que el objetivo no cruza ningún lado (acrossSideOf); antes el defensor recibía +1 por río indebido (Overlord s3703, partisano apilado con atacante del Eje). Test inhex35.
- +24 lados de río (RIVERS35, detección por píxel con triaje visual; 233/233 ríos conocidos redetectados; reversible). Test rivers35.
- Oráculo legado (audit/oracle.js): estrella de élite en la cara de fortaleza de Fn Isthmus y INIT del Eje por tipos de orden distintos (falsos positivos).
- Test matshort35 (7.10 escasez de material).
- Barridos Overlord, cabezas de playa y Mulberry: 0 violaciones en ~1.900 estados legales; batería 23/23; UI sin errores; reentrenada.
- Límites: PARTINIT (3 casos del oráculo legado sin resolver; hipótesis: rutas por mar); 7 mutantes E9 sin matar (equivalencia argumentada); ríos de baja cobertura sin revisar uno a uno; parche opcional de Suez estricto sin aplicar; Safari y dispositivos reales sin verificar.

## v044 — Oráculo AJ (audit36, independiente)
- PARTINIT cerrado: no es fallo del motor. Minimizador conjunto independiente (audit36/jm36.js: partisanos + intercepción por área, búsqueda por coste creciente) da el mismo coste que el motor en Campaign s3803 pasos 1548/1583 y Husky s3801 paso 1525. El oráculo legado contaba una ruta por mar disputado como «ruta que evita el partisano»; corregido (avoidFree en oracle_sup.js) y fuentes de Vlasov (Kiev/Minsk) en el oráculo. Barrido 4x3 semilla 3801: sin violaciones nuevas.
- Ríos: triaje visual uno a uno de 204 candidatos; SOLO 3315|3316 (Amberes|Düsseldorf) pasa a río (RIVERS36 en src/me.js, revertible; test rivers36; rivers35 ajustado). 3327|3328 rechazado. Ríos internos a un hex: ninguno (fiordos/anclas/lagos).
- Guardar/cargar tras cada paso en partidas naturales (IA y aleatorias, 3 escenarios) con combates que cruzan los ríos nuevos: 0 diferencias.
- Orden de resolución y apilamiento: oráculo de movimiento por búsqueda exhaustiva de rutas (mv36.js): 3,1 M destinos y costes de partisano comparados en 37 partidas, 0 discrepancias; retirada con asignaciones conjuntas (rt36.js, 339 asignaciones), fronteras A.4 por enumeración exhaustiva (66.560 casos): 0 diferencias. Mutación de movimiento: 10 de 12 detectados; MV6 matado por enumeración, MV11 equivalente en tierra.
- E9: 7 mutantes de política sin diferencia observable en 120 estados legales extremos, ni con tope artificial de 2-4 nodos; coste = mínimo conjunto independiente en 195 casos (equivalencia por evidencia, no demostrada).
- Órdenes/Re-Seed/Material Shortages/Command Failure: 9/9 mutantes detectados (MON5, MON9 ya no sobreviven).
- Sin cambios de reglas del motor salvo el dato del río 3315|3316. Duda de lectura documentada, no cambiada: A.1 «stacking limits apply at the conclusion of the movement portion of an order» (el motor comprueba al terminar cada movimiento).
- Límites en audit36/NOVERIF.txt.
- (v044, cierre) Batería 23/23, UI sin errores, IA reentrenada. Pendiente de decisión del usuario: A.1 l.410 (apilamiento «al concluir la parte de movimiento de una orden» frente a comprobación tras cada movimiento) y Suez estricto (parche opcional).

## v045 — Oráculo AK (audit37, independiente)
- Violación real corregida (src/portmove.js): puerto a puerto hacia un área terrestre con puerto en DOS mares (Ciudad del Cabo: Atlántico Sur/Índico) se quedaba con el primer mar iterado aunque otro mar diera una ruta con menos áreas disputadas (cobraba intercepción de más, p. ej. Reino Unido→África por el Atlántico Sur disputado cuando había ruta libre Gibraltar–Mediterráneo–Suez–Índico). Mismo defecto que v042 para hexes de puerto. Test nuevo test/p2p37.test.js.
- Oráculo independiente p2p37.js (DFS exhaustivo de caminos simples en el grafo de mares, sin dominancia; fuerza naval 9.1 desde datos; tabla 9.2; playas 2.4.2) comparado con el motor en TODOS los estados de redeploy con naval activo de 27 partidas naturales (aleatorias con sesgo y IA; 3 escenarios): 60.322 comparaciones de grupo, 128.609 destinos con número de áreas disputadas, 25.725 destinos de flota, 192.676 fuerzas de intercepción, 972 intercepciones y 486 ataques marítimos recalculados, 815 p2p ejecutados: 0 discrepancias tras el arreglo. Barrido dirigido (sweep37.js: flotas listas/interdictadas en cualquier mar, marcadores de playa, clima, PT, Suez/Kattegat/Kiel, unidades en cualquier puerto): ver NOVERIF.
- Mutación p2p/naval/playa: 35 mutantes (PM1-PM35); 33 detectados, 1 equivalente demostrado por punto fijo (PM13: solo cambia el orden de la cola de una búsqueda por etiquetas), 1 equivalente en estados legales (PM1 = el MV11 de audit36 en p2p; detectado solo con estados ilegales).
- Apilamiento de avance tras combate (8 paso 7): oráculo independiente advrun37.js: 598 avances, 1.850 subconjuntos de avanzadores aceptados/rechazados igual que el oráculo (reglas de playa, Oriente Medio, 2 unidades, 6/4 pips); invariante A.1 sobre 6,6 M observaciones de hex: 0 violaciones.
- A.1 l.410 («al concluir la parte de movimiento de una orden»): NO cambiado (decisión del usuario). Cuantificado en 48 partidas naturales: 14.973 estados de movimiento, 125.603 pares (grupo, destino) bloqueados solo por apilamiento, de ellos 88.399 con ocupantes activas que podrían irse después, PERO 88.379 son reordenables (basta mover primero a la ocupante) y solo 20 (14 estados, 0,09 %) exigirían el intercambio de dos pilas llenas. Parche opcional separado: OPTIONAL_stack_end_of_order.patch.
- Lectura nueva sin FAQ (NO aplicada, parche opcional OPTIONAL_active_fleet_faction.patch): rb 2.4/glosario «a faction's ... ready naval units are active during a redeployment order» y 7.1.2 «active ready friendly fleet»: el motor deja que una orden OKH mueva y use las flotas OKW (y viceversa).
- Guerra estratégica 7.9 (sw37.js + 14 mutantes), enumeración E9 (e9enum37.js), guardar/cargar (12 partidas) y ríos (82 candidatos <0,25 mirados uno a uno: 0 ríos): ver audit37/NOVERIF.txt.
- (v045, cierre) Batería 23/23, UI sin errores, IA reentrenada. Decisiones del usuario pendientes (parches opcionales sin aplicar): Suez estricto; apilamiento al final de la orden (A.1 l.410, 0,09 % de estados); flota activa por facción en lugar de ideología.

## v046 — Oráculo AL (audit38, independiente)
- Violaciones reales corregidas (sec38.js, oráculo de 7.6/7.7, 10.3 y 10.2; src/cardops.js y src/eventflow.js):
  - V-AL-1 (rb l.859-860 y 10.2 punto 3): la mejora de Guardias soviéticas ofrecía como objetivo unidades de UNA sola cara impresa (nombre en caja, p. ej. «Soviet 8/54/4», 8 fichas leg/null); el filtro `!u.boxedName` leía un campo que no existe. Ahora solo unidades de dos caras (nombre sin caja). Confirmado mirando las imágenes.
  - V-AL-2 (10.3.2): con 0 aéreos de la facción en el mapa se aceptaba colocar dos élite a la vez (la primera colocada debe ser no élite; el jugador elige el orden: no élite + élite sí).
  - V-AL-3 (A.1 «un aéreo por hex», 10.2): una misma colocación aérea aceptaba dos aéreos en el mismo hex; la mejora de Guardias aceptaba repetir la misma Guardia o el mismo objetivo (creaba una unidad de la nada en el hex). Ambas decisiones se validan ya.
- Verificado sin violaciones: 7.6 Recruit y 7.7 Mechanize (pasos por marcador, categoría, tope, volteo con mismos pasos, WAR 0-10, entrada desde la reserva: bandera/control/apilamiento/pasos pagados, choque soviético ≤1, menor del Eje), 10.3 (cuenta de aéreos = cartas de las 3 cajas, +1 occidental con descarte vacío, orden Soviets-OKH-OKW-Oeste, dueño del aéreo del Eje, desde la reserva, ciudad/puerto/ferrocarril/Mulberry, control, ZOC, uno por hex), E8 (flotas pendientes a North Atlantic listas, flotas interdictadas listas, pendientes a la reserva, Guardias sin sustituir siguen pendientes); ataques «adversarios» sobre un clon (decisiones ilegales deben lanzar excepción).
- Barridos p2p/naval semillas 6-9 y Overlord/desembarcos/playas (semillas 11-13 + 8 partidas): 0 discrepancias. SW10 matado (sw37 comprueba zona/estado de submarinos y flotas italianas).
- Test nuevo: test/sec38.test.js (falla con v045). Batería 44/44. 12 partidas largas con natural33 (todos los monitores + guardar/cargar en cada paso, 0 diferencias), mon36 6 partidas 0 violaciones.
- Límites: audit38/NOVERIF.txt y NOVERIF_consolidado.txt (con estado verificado/no verificable/decisión del usuario).
- (v046, cierre) Batería 23/23, UI sin errores, IA reentrenada. Pendientes de decisión del usuario (parches opcionales sin aplicar): Suez estricto; apilamiento al final de la orden (A.1 l.410); flota activa por facción. Límites: 8 mutantes E9 de política, A18 y B1 abiertos, flujo de turno/clima y cartas E1-E19 (salvo E8) sin auditar, Safari/dispositivos reales.

## v047 — Oráculo AM (audit39, independiente)
- Violación real corregida (src/events.js, revealPending): la carta revelada desde el fondo del descarte (10.1 «no card to reveal», mazo de eventos vacío) NO aplicaba su condición de retirada (3.1 «when revealed as the pending event»): E14 podía quedar pendiente en el turno 7 (debía sustituirse por E19), igual E4/E7/E13 en el turno 8 y E15 desde el turno 5. Ahora todas las cartas reveladas pasan por la misma comprobación. Test nuevo: test/sec39.test.js (falla con v046). Parche web: web/engine.js (función minificada Ef) y SW downfall-v047.
- Oráculos nuevos: sec39.js (flujo de turno y clima: orden de marcadores de iniciativa, casillas de evento, clima turno a turno con tope por el marcador líder, fin por clima turno 8, pista de acción, pagos, Re-seed, nuevo turno, entrada de mazos; ev39.js: cartas E1-E7 y E11-E19 frase a frase), evdir39.js (24 estados fabricados por carta), dir39.js (clima en movimiento/combate/naval/playas con funciones puras, fin del turno 8 en 72 casos, condiciones de fin E2/E5 en los límites, VE-Day, modificador persistente, aéreos de carta, A18 y B1), free39.js (ataques gratuitos A23/S3/S25/S30/W12/W21), setup39.js (287 comprobaciones de preparación).
- Resultado: 30 partidas completas (10 semillas x 3 escenarios) con sec39 y 12 partidas largas natural33 (todos los monitores previos + guardar/cargar en CADA paso, 23.278 pasos): 0 violaciones reales ni diferencias del gemelo. Notas conocidas: INFO-END, W23-SIT-OPS (D2), fate-card-still-in-hand W1 (A6), W23-SL-NOT-IDENTICAL (D3).
- Mutación: 30 mutantes de flujo de turno/clima (T1-T30): 28 detectados (T16 por dir39/t8), T24 equivalente demostrado (nunca hay dos eventos pendientes a la vez), T26 cuelga el motor: viola y lanza excepción, NO cuenta como detectado; 33 de cartas E (E1-E33): 32 detectados por sec39+evdir39+dir39, E32 equivalente por evidencia (el control de Bulgaria nunca es nulo en 41 muestras). Abiertos de audit38: A18 detectado (dir39: n+fromWar+1 pasos rechazado); B1 equivalente (s1_2 pone e.pending=null antes del paso 3; el instrumento B1I nunca salta).
- V-AL-1 y V-AL-2 revisados contra rb l.859 / 10.2 punto 3 / 10.3.2 y contra las fichas (nombre con caja = una cara): confirmados, sin parche.
- Sin aplicar (decisión del usuario): OPTIONAL_suez_strict, OPTIONAL_stack_end_of_order, OPTIONAL_active_fleet_faction. Límites: audit39/NOVERIF.txt.

- (v047, cierre) Batería 23/23, UI sin errores, IA reentrenada. Pendientes de decisión del usuario (parches opcionales sin aplicar): Suez estricto; apilamiento al final de la orden (A.1 l.410); flota activa por facción. Límites: 8 mutantes E9 de política, E8/E9/E10 sin re-auditar, combate con clima completo solo por funciones puras, Safari/dispositivos reales.

## v048 — Oráculo AN (audit40, independiente)
- Violación real corregida (src/cardops.js + src/autodecide.js): V-AN-1 (rb 10.2 E8 punto 3, «Guards ... REPLACE nonguard units»; «can't be placed ... remain in the pending box»): `decide` de guard_upgrade aceptaba cualquier subconjunto de pares (incluso ninguno) aunque pudiera colocarse una Guardia pendiente. Ahora se exige un emparejamiento máximo Guardia→unidad (caminos de aumento, `guardMatching`); la IA completa su emparejamiento voraz si no es máximo. Test nuevo: test/e8guard40.test.js.
- Combate completo (comb40.js: fuerza, DRM de clima/terreno/ríos(81)/fortaleza/puertos/playa/estrecho/aéreo/aislamiento/partisanos/eventos persistentes, tabla CRT con s0 y #G, bajas, retirada, avance) en 24 partidas naturales y miles de combates dirigidos (dircomb40.js, dados forzados): 0 violaciones reales. Mutación de combate: 37 mutantes, 34 detectados (3 sin detectar: ver audit40/NOVERIF.txt).
- E8/E9/E10 (ev40.js, evdir40.js): 0 violaciones salvo V-AN-1; 27 mutantes, 18 detectados (9 supervivientes declarados). E9: 8 mutantes de política vs estados reales (e9mut40.js), ver informe.
- Clima de desierto performmove vs supply: inalcanzable con el hex 1234 (test/desert40.test.js, 2854 pares); sin cambio.
- Sin aplicar (decisión del usuario): OPTIONAL_suez_strict, OPTIONAL_stack_end_of_order, OPTIONAL_active_fleet_faction. Límites: audit40/NOVERIF.txt.
- (v048, cierre) Batería 23/23, UI sin errores, IA reentrenada. web/app.js: botón «Completar con las Guardias posibles» y «Deshacer» en H.guard_upgrade (el motor exige emparejamiento máximo; probado solo por sintaxis y UI general, no por clic real en E8). Pendientes de decisión del usuario (parches opcionales sin aplicar): Suez estricto; apilamiento al final de la orden (A.1 l.410); flota activa por facción. Límites: 8 mutantes E9 de política (equivalencia condicional), 8 mutantes E8-E10 y 3 de combate (A5 A7 A13) sin matar, Safari/dispositivos reales.

## v049 — Oráculo AO (audit41, independiente)
- Motor (menor): suministro aéreo del OKH con Kiev 3230 / Minsk 3528 (fuente VLASOV; el mapa devuelve bandera SU y la entrada de AIRNAT era código muerto). Corregido en src/supply.js (isSource, rama aérea). 128 casos dirigidos con 0 diferencias. Oráculos antiguos audit20/t20g y audit22/t22d adaptados (excepción documentada Kiev/Minsk para OKH).
- UI: H.guard_upgrade «Completar con las Guardias posibles» ahora repara una elección manual golosa (camino aumentante); H.reinforce_choice muestra etiquetas en español en vez de JSON. 56 estados reales por clic (perfil iPhone 14 Pro), sin errores de consola.
- Mutación: EM8, EM16, EM20, EM24, EM25, EM26 y A5, A7, A13 muertos; EM3, EM21, EM12 equivalentes. Colocación aérea 10.3: 24/25 (AP14 equivalente). E9: enumeración exhaustiva 0 diferencias; equivalencia PROBADA para R ≤ 10 (nodos ≤ 2^(R+1)−1 < tope 4000), empírica para R = 11–12.
- ABIERTO: cap. 14 Overlord Naval Supremacy sin auditar del todo: 7/25 mutantes muertos, 17 supervivientes (OV6–OV20, OV23, OV25: p2p por Báltico/Negro, iniciativa extra, suministro por esos mares, excepción soviética, noOvSeas aéreo) porque las partidas IA casi no ejercitan esas reglas; hacen falta estados dirigidos.
- Batería 23/23, UI sin errores, IA reentrenada. Pendientes de decisión del usuario: Suez estricto; apilamiento al final de la orden (A.1 l.410); flota activa por facción. Safari/dispositivos reales sin verificar.

## v050 (audit42) — oráculo AP
Ch.14 Overlord: 0 discrepancias (p2p ~1500 destinos, ~1570 ilegales rechazados; suministro 150-300 bolsas/semilla; aire ~19k hexes; flotas; hook). 48 mutantes: 33 matados, 12 equivalentes por análisis, 3 vivos documentados (OV25, OV46-48). Ch.13 Victoria: 34 mutantes, 32 matados, 2 equivalentes. E9 R=11-12: prueba parcial (ver NOVERIF). 12 partidas largas: 0 violaciones del motor. Sin cambios de motor/web.
- (v050) Sin cambios de motor ni de web: el zip entregado sigue siendo el de v049. Decisiones pendientes del usuario (parches opcionales sin aplicar): Suez estricto; apilamiento al final de la orden (A.1 l.410); flota activa por facción; OPTIONAL_overlord_cards_seas (cartas A10/S4/W8/A4/W10/W11 y mares Overlord); OPTIONAL_vlasov_two_flags (ficha Vlasov con dos banderas); Overlord 14 por mar; partisanos por traza en refuerzos; simultaneidad de objetivos al llegar a ±10 VP.

## Auditoría 43 (oráculo AQ, motor v049 → v051 sin cambios de motor)

**Resultado: 0 violaciones reales. `ALL_combined_v051.patch` y `web_app_v051.patch` vacíos.**

Enfoque nuevo respecto a A–AP:
1. `RULETABLE_v051.tsv`: 2035 frases del libro (líneas 353–3300) → check/estado (D 647, L 722, K 317, N 212, NEW 137). N/K con disposición por tema (no prueba frase a frase).
2. `cardcomb43.js`: transcripción independiente de todas las cartas HQ/combate (A/S/W); ~4500 combates fabricados, 0 violaciones (elegibilidad y efecto a/d/columna/DRM). Test `test/cardcomb43.test.js` OK.
3. `inv43.js`: monitor de invariantes I1–I17 (conservación de fichas/cartas/marcadores, iniciativa exacta I14, aire ≤ iconos, partisanos…); test `test/inv43.test.js` OK. Mató ~11 mutantes que nada más detectaba.
4. `ov43.js`: caso construido OV47/OV48 (ambos muertos); OV46 equivalente (análisis + monitor); OV25 vivo (desempate). Test `test/ov43.test.js` OK.
5. Mutación: 85 mutantes (eventflow 21, portmove 16, cardops 16, supply 16, events 16). Pase 1: 42 detectados/43 vivos. Pase 2 (más detectores + todos los tests), completado para eventflow, cardops y portmove y parcial en supply (1 de 8 resuelto, vivo): eventflow 7/7 resueltos (sólo eventflow-2 vivo = equivalente); cardops: matados -0,-5,-10,-11,-14; vivos -2,-7,-9,-12,-15 (optimizador E9); portmove: matados -2,-4,-5,-10,-13,-14; vivos -6,-8,-11. supply (-0 vivo) y events no completaron pase 2 (interrumpido por reinicio del servidor; sus supervivientes del pase 1 quedan como NO VERIFICADO en NOVERIF).
6. 33 partidas IA/rnd (3 escenarios × 4 facciones), 65570 pasos, gemelo save/load en cada paso (46552 comprobaciones, 0 diferencias), 0 errores; sólo falsos positivos conocidos (INFO-END, W23-SIT-OPS, W23-SL-NOT-IDENTICAL).
7. E9 R=11 c≥9 / R=12 c≥6: búsqueda adversarial (máx. 1203 nodos R=11, 1985 R=12, tope 4000); sin prueba formal.

Límites: ver `NOVERIF.txt` (sin FAQ en repo, N/K por tema, supply/events pase 2 incompleto, OV25 vivo, E9 sin prueba, free39 F-DESCARTE sin triaje, Safari no verificado).

Cierre v051: 0 violaciones reales; motor sin cambios (zip vigente v049). Pendiente: mutantes de supply/events sin re-probar, 212 frases sin evidencia (ver audit43/NOVERIF.txt).

## v052 — oráculo AR (audit44), motor v049 SIN CAMBIOS

Parche de motor: **vacío** (`ALL_combined_v052.patch`, `web_app_v052.patch`). No se encontró ninguna violación real del reglamento en el motor. Cierre de los límites de AQ (audit43):

### 1. Mutación pendiente (supply / events)
| Mutante | Resultado | Prueba |
|---|---|---|
| supply-3 (railHex) | EQUIVALENTE (código muerto) | `dead44.test.js`: railHex solo figura en su definición |
| supply-4 (n:3→4 llegada por mar) | EQUIVALENTE en salida | `supdiff44.js`: 22116 consultas (3 escenarios × perturbaciones) idénticas bit a bit; n se acota a 3 con Math.min, solo cambia la clave de dedupe |
| supply-6 (ver inicial ZC) | EQUIVALENTE por lógica | ZC.map empieza en null: la primera llamada siempre reinicia |
| supply-11 | MUERTO | suite22 t20a R20-E9-PAYS-FREESEA |
| supply-12 (campo `rail` del nodo) | EQUIVALENTE | se escribe y nunca se lee (`dead44`) |
| supply-14 (`<`→`<=` en el desempate) | EQUIVALENTE a nivel de regla | 22116 consultas: ok/coste/partisanos/disputado idénticos; solo cambia la RUTA elegida entre empates de igual coste en 783 consultas (ambas rutas válidas de coste mínimo) |
| supply-15 | MUERTO | `suez.test.js` (AssertionError) |
| events-1, -2 | MUERTOS | inv43-C I17-AIR; suite22 cards18a/e |
| events-4,-5,-8,-10,-11 | EQUIVALENTES (código muerto) | `events.OPS` y `startEvent` nunca se leen/llaman (estático + Proxy en 3×1500 pasos; solo `events.test.js` los lee) |
| events-12 | solo-crash (TypeError con toda entrada) | no es detección conductual |
| events-15 | MUERTO conductual | `persist44.test.js` (4256 combinaciones, AssertionError) |
supply-0 (AQ): sigue VIVO (sin cambios en esta ronda).

### 2. E9 y portmove (óptimo independiente con empates)
- `e9bh44.js`: estados Overlord construidos (puerto de cabeza de playa 1828, 1–7 unidades, pasos aleatorios), óptimo por fuerza bruta (máx. pasos ≤4, desempate más unidades). Motor base 400/400 óptimo. cardops-7: 96/400 violaciones; cardops-14: 318/400 (MUERTOS); cardops-12 EQUIVALENTE (400/400 con ambas variantes).
- `e9pert44.js` + `jm44.js`: 3 corridas con estados reales perturbados (la última: 2535 estados, 1203 con coste positivo, máx. 229 nodos, 0 estados sensibles a CHEUR). cardops-2, -9, -15: sin estado que los distinga → VIVOS/equivalentes no probados (cardops-15 solo diferiría si se agota el tope de 4000 nodos; nunca observado).
- portmove-6 y -11: MUERTOS (`p2p44.test.js`, `fleet44.test.js`). portmove-8: el mutante cuelga; salidas idénticas (3808 consultas) → equivalente en salida.

### 3. Tabla regla→check
`RULETABLE_v052.tsv` (529 filas N/K de v051): P44 21 (prueba por check nuevo), EX44 65 (ejemplos), D44 43, H44 18, X44 16, **T44 366 sin prueba frase a frase** (fragmentos de reglas multilínea; razón en NOVERIF §4).

### 4. Mutación nueva actioncards / combat / engine (47 mutantes válidos)
- actioncards 17: 15 detectados en la batería; -14 (S13 fila≥38) y -16 (A20 T≤7) sobrevivieron y quedan MUERTOS por `cards44.js bound` (+ chequeo MULTI-NOT-OFFERED).
- combat 17: 16 detectados; combat-10 (`[W]||0`→`&&0`, DRM por clima) sobrevivió en el arnés pero MUERTO con `cards44.js multi` directo (78 violaciones; hueco del arnés = NC pequeño).
- engine 13 (0..12): detectados -0,-3,-7; -4 y -5 MUERTOS por `engine44.test.js` (orden de segmentos de orden 7.1–7.3; paso de turno); -12 MUERTO por el mismo test (carta de ataque libre rechazada); -1 y -8 solo-crash; -11 solo-cuelgue; -9 equivalente probable; -10 solo log; **VIVOS: -2 (L108) y -6 (L106)** (reforzar/mecanizar con suministro por mar y reasignación seaPartial; sin test dirigido). engine-13..16 no ejecutados.

### 5. Cartas A11, A12, A27, W24 e interacciones (`cards44.js`, 0 violaciones)
w24 (Italia/Sicilia/Cerdeña/Libia/Córcega/Albania según decisión cerrada), a11 (tabla, voltear, recálculo, hasta 2 volteos), a27 (DRM jets), a12 (elegibilidad+efecto), partisano solo defensor sin cartas, multi-carta (410 combates, orden, aditividad, descarte/retirada), bound (1554 casos de límite de turno/fila). `att44.js`: 7.4 elegibilidad de ataque y completitud de flanqueadores, 0 violaciones; sensibilidad probada con mutante de terreno difícil.

### 6. Partidas nuevas (semillas 4401–4408, gemelo guardar/cargar en cada paso)
24 partidas completadas (de 30 lanzadas; las últimas se cortaron por tiempo), 44664 pasos, gemelo guardar/cargar en CADA paso: 0 diferencias, 0 excepciones. Solo los falsos positivos conocidos INFO-END (fin de partida) y W23-SIT-OPS (3).

### 7. Tests nuevos (`test/`)
p2p44, fleet44, rules44 (202 bloques), a3ex44, dead44, persist44, engine44, e9bh44, cards44.

Cierre v052: 0 violaciones reales; motor sin cambios (zip vigente v049). Abiertos: 366 filas T44, engine-2/6 vivos, cardops-2/9/15, R=11-12 (ver audit44/NOVERIF.txt).

## v053 — Oráculo AS (audit45), motor v049 — sin cambios de motor

**Resultado**: 0 violaciones reales. Parches vacíos (ALL_combined_v053.patch, web_app_v053.patch). Nada publicado.

### Falsos positivos nuevos
- `fate-card-still-in-hand`/`not-discarded` (A1, Campaign 4501 paso 3371): FP del monitor. Mazo Axis vacío → el robo del paso 6 baraja el descarte y OKW vuelve a robar A1 (`action_draw ... reshuffle:true`); cartas conservadas.
- `OS41-SUP_BEACH` (Husky 4504 paso 307): FP del oráculo. El marcador Mulberry es puerto ilimitado (rb 2.4.2) y no cuenta para el límite de 4 pasos de cabeza de playa; el motor es correcto.
- Hueco de oráculo corregido: att44 no comprobaba completitud de objetivos → `attcomp45.js` (ATT-TARGET-MISSING), limpio en Campaign/Husky/Overlord.
- Hueco de arnés: e9pert44 evaluaba mutantes solo en estados sensibles a CHEUR (nunca) → `e9synth45.js` los evalúa en todos los estados con coste>0.
- Pendiente sin triar: `cards44 bound` da MULTI-EFFECT en el motor sin mutar (W24, OKW vs WEST: esperado d6, motor d7). No clasificado como FP ni violación (ver NOVERIF 1).

### 1) Tabla T44
366 filas → 495 frases (`T44_SENTENCES_v053.tsv`; 366/366 cubiertas). Clases: MON45 188, R45 114, F45 41, D45 37, H45 31, FAM 28, P44 20, EX45 19, ATT44 10, REF45 6, ENG45 1. Límite: MON45/FAM son mapeos por familia (exactitud ~67–79%).

### Tests nuevos (test/)
- `rules45.test.js` (~24 400 comprobaciones, 13 s): INIT, WX, ORD, STK, VP, BORDER (384 comb + 2455 destinos partisanos), HOSTILE, SEA, LHC (figura Land Hex Control: 363 hexes concuerdan con BFS independiente con hexsides impasables), A4FIG, RF-01/02/03, SW-01 (Malta, Atlántico), MISC, ACT (7695 activaciones).
- `attack45.test.js`: 1728 casos de superioridad aérea (rb 8.1); mata attack-7.
- `engine45.test.js`: mata engine-2 y engine-6 (verificado: baseline pasa, mutantes fallan con AssertionError).

### 2) Mutación (detección real = AssertionError o violación nueva vs baseline)
72 mutantes M45 nuevos (attack, victory, reinforce, setupgame, performmove, control, movement, combat; ≥60 cumplido) + engine-13..16.
Pasada 1: 34 detectados, el resto superviviente. Equivalentes con prueba: victory-0 (`>`→`>=` protegido por `vp!==0`); attack-0 (código muerto: `targetAt` solo devuelve `partisanOnly===undefined` con units no vacío); attack-2 (solo log, sin consumidor). Vivo: attack-4.
Tabla actual (generada por `python3 audit45/report45.py`, ver abajo): las marcas SURV-NO-CONFIRMADO son detecciones de pasada 2 invalidadas por el ruido c44 MULTI-EFFECT del baseline.
engine-13..16: sobreviven la pasada 1; pasada 2 corregida en curso.

### 3) E9 / supply
e9synth45: 88 estados, 38 con coste>0, nodos máx 37, diferencias 0 para C2/C9/C15 en caps 4000 y 2. Análisis formal: C2 solo difiere si la búsqueda exacta mejora la heurística (≈2/570 estados en AQ); C15 = base cuando la búsqueda exacta completa (R≤40). R≤10 ≤2047 nodos < cap; R=11 (4095) y R=12 (8191) sin probar. supply-14 equivalente; supply-0 sin distinguir; supply-4 hashes idénticos.

### 4) Figuras
Land Hex Control, A.4 (8 países reales), Malta y Atlántico (SW-01): reproducidas. Partisano Marsella: P44-PARTISAN. No verificable: hexes de la imagen "resto Axis".

### 5) Partidas
27 partidas completas (4501–4504 ai, 4505–4507 rnd, 4407/4408 rnd rehechas), 51 678 pasos, save/load gemelo en cada paso (SLX=1), tres escenarios, todas acaban en turno 8 con ganador y sin error. Solo INFO-END/W23-SIT-OPS (conocidos) + los 2 FP anteriores.

### 6) Cruce capítulos
`CHAPTERS_v053.tsv`: 43 capítulos; el único sin comprobación es 3.3 Reference (descriptivo).

### Tabla de mutantes (estado final al cierre; p2b corregida solo completó performmove-0 y engine-13: ambos SURVIVOR)
| M45-attack-0 | L59 `!`→`` | SURVIVOR |   [crash-only: t:beachbudget.test.js,t:engine44.test.js] |
| M45-attack-1 | L29 `===`→`!==` | DETECTED | test:ranged2.test.js  |
| M45-attack-2 | L195 `!`→`` | SURVIVOR |   [crash-only: t:beachbudget.test.js,t:engine44.test.js] |
| M45-attack-3 | L81 `===`→`!==` | DETECTED | test:inhex35.test.js  |
| M45-attack-4 | L243 `||`→`&&` | SURVIVOR |   |
| M45-attack-5 | L97 `1`→`0` | DETECTED | dircomb41-C:dc41:DC  |
| M45-attack-6 | L39 `===`→`!==` | DETECTED | test:ranged2.test.js  |
| M45-attack-7 | L148 `&&`→`||` | DETECTED(p2) | test:attack45.test.js  |
| M45-attack-8 | L10 `===`→`!==` | DETECTED | attc45:attc45:ATT-NO-ENEMY-OKH,attc45:ATT-NO-ENEMY-OKW  |
| M45-victory-0 | L19 `>`→`>=` | SURVIVOR |   |
| M45-victory-1 | L23 `0`→`1` | DETECTED | vic42:vic42:END-CHECK,vic42:T8-FN  |
| M45-victory-2 | L17 `!`→`` | DETECTED | test:rules44.test.js  |
| M45-victory-3 | L12 `===`→`!==` | DETECTED | test:rules45.test.js  |
| M45-victory-4 | L28 `!==`→`===` | DETECTED | vic42:vic42:VEDAY,vic42:GAMEEND  |
| M45-victory-5 | L16 `10`→`11` | DETECTED | vic42:vic42:END-CHECK,vic42:END-SYNC  |
| M45-victory-6 | L10 `1`→`0` | DETECTED | test:rules45.test.js  |
| M45-victory-7 | L14 `10`→`11` | DETECTED | vic42:vic42:VP-SUM  |
| M45-victory-8 | L16 `10`→`11` | DETECTED | vic42:vic42:END-CHECK  |
| M45-reinforce-0 | L16 `false`→`true` | SURVIVOR |   [crash-only: t:beachbudget.test.js] |
| M45-reinforce-1 | L60 `&&`→`||` | SURVIVOR |   [crash-only: t:rules45.test.js,t:engine45.test.js,t:beachbudget.test.js,t] |
| M45-reinforce-2 | L29 `&&`→`||` | DETECTED(p2) | test:rules45.test.js  |
| M45-reinforce-3 | L56 `||`→`&&` | SURVIVOR |   [crash-only: t:beachbudget.test.js] |
| M45-reinforce-4 | L12 `===`→`!==` | SURVIVOR |   [crash-only: t:beachbudget.test.js] |
| M45-reinforce-5 | L39 `&&`→`||` | SURVIVOR |   [crash-only: t:rules45.test.js,t:engine45.test.js,t:beachbudget.test.js,t] |
| M45-reinforce-6 | L64 `||`→`&&` | SURVIVOR |   [crash-only: t:beachbudget.test.js] |
| M45-reinforce-7 | L56 `||`→`&&` | SURVIVOR |   [crash-only: t:rules45.test.js,t:beachbudget.test.js] |
| M45-performmove-0 | L115 `true`→`false` | SURVIVOR |   |
| M45-reinforce-8 | L12 `!==`→`===` | SURVIVOR |   [crash-only: t:rules45.test.js,t:engine45.test.js,t:beachbudget.test.js] |
| M45-setupgame-0 | L73 `||`→`&&` | DETECTED | test:rules44.test.js  |
| M45-performmove-1 | L109 `||`→`&&` | SURVIVOR |   |
| M45-setupgame-1 | L93 `2`→`3` | SURVIVOR |   |
| M45-performmove-2 | L70 `!`→`` | SURVIVOR |   |
| M45-performmove-3 | L49 `&&`→`||` | DETECTED | test:rules45.test.js  |
| M45-setupgame-2 | L54 `!==`→`===` | SURVIVOR |   |
| M45-setupgame-3 | L47 `||`→`&&` | SURVIVOR |   |
| M45-performmove-4 | L78 `!==`→`===` | SURVIVOR |   |
| M45-performmove-5 | L117 `||`→`&&` | DETECTED | test:p2p44.test.js  |
| M45-performmove-6 | L6 `||`→`&&` | DETECTED | test:rules45.test.js  |
| M45-setupgame-4 | L66 `0`→`1` | SURVIVOR |   |
| M45-performmove-7 | L55 `&&`→`||` | SURVIVOR |   |
| M45-setupgame-5 | L23 `&&`→`||` | DETECTED | inv43-H:inv43:I5-MARKER-DUP  |
| M45-performmove-8 | L120 `0`→`1` | SURVIVOR |   [crash-only: sec39-H,t:rules45.test.js] |
| M45-setupgame-6 | L50 `!`→`` | SURVIVOR |   |
| M45-control-0 | L27 `&&`→`||` | SURVIVOR |   [crash-only: t:rules45.test.js,t:control.test.js] |
| M45-control-1 | L51 `===`→`!==` | DETECTED | test:rules45.test.js  |
| M45-control-2 | L41 `===`→`!==` | DETECTED | test:rules45.test.js  |
| M45-control-3 | L26 `===`→`!==` | SURVIVOR |   |
| M45-setupgame-7 | L54 `true`→`false` | SURVIVOR |   |
| M45-setupgame-8 | L32 `===`→`!==` | SURVIVOR |   [crash-only: t:rules45.test.js,t:setupgame.test.js,t:rules44.test.js] |
| M45-control-4 | L39 `&&`→`||` | SURVIVOR |   [crash-only: t:me.test.js] |
| M45-control-5 | L37 `&&`→`||` | SURVIVOR |   |
| M45-control-6 | L65 `===`→`!==` | DETECTED | test:rules45.test.js  |
| M45-control-7 | L51 `0`→`1` | DETECTED | test:rules45.test.js  |
| M45-control-8 | L57 `!`→`` | DETECTED | vic42:vic42:OBJ-OWNER,vic42:VP-SUM  |
| M45-movement-0 | L24 `&&`→`||` | SURVIVOR |   |
| M45-movement-1 | L11 `||`→`&&` | SURVIVOR |   |
| M45-movement-2 | L4 `2`→`3` | SURVIVOR |   |
| M45-movement-3 | L5 `===`→`!==` | DETECTED | test:desert40.test.js  |
| M45-movement-4 | L4 `1`→`0` | DETECTED | natF-H:nat:ME33-MOVE-SUPERSET  |
| M45-movement-5 | L4 `2`→`3` | SURVIVOR |   |
| M45-movement-6 | L11 `1`→`0` | SURVIVOR |   |
| M45-movement-7 | L30 `<`→`<=` | SURVIVOR |   |
| M45-movement-8 | L9 `true`→`false` | SURVIVOR |   |
| M45-combat-0 | L34 `0`→`1` | DETECTED | test:combat_examples.test.js  |
| M45-combat-1 | L40 `0`→`1` | DETECTED | test:combat_examples.test.js  |
| M45-combat-2 | L39 `2`→`3` | DETECTED | dircomb41-C:dc41:M  |
| M45-combat-3 | L16 `1`→`0` | DETECTED | test:combat_examples.test.js  |
| M45-combat-4 | L35 `||`→`&&` | DETECTED | test:cards44.test.js  |
| M45-combat-5 | L22 `1`→`0` | DETECTED | test:combat_examples.test.js  |
| M45-combat-6 | L34 `||`→`&&` | DETECTED | test:combat_examples.test.js  |
| M45-combat-7 | L37 `===`→`!==` | DETECTED | test:combat_examples.test.js  |
| M45-combat-8 | L9 `||`→`&&` | DETECTED | test:combat_examples.test.js  |
| M45E-engine-13 | L97 `!==`→`===` | SURVIVOR |   [crash-only: t:rules45.test.js,t:engine44.test.js] |
| M45E-engine-14 | L148 `===`→`!==` | SURVIVOR |   [crash-only: t:rules45.test.js,t:engine45.test.js,t:clone.test.js,t:engin] |
| M45E-engine-15 | L109 `false`→`true` | SURVIVOR |   [crash-only: t:engine44.test.js] |
| M45E-engine-16 | L93 `false`→`true` | SURVIVOR |   [crash-only: t:engine44.test.js] |

{'SURVIVOR': 40, 'DETECTED': 34, 'DETECTED(p2)': 2}

Cierre v053: 0 violaciones confirmadas; motor sin cambios (zip vigente v049). Abierto sin triar: cards44 bound 5 200 W24 d6 vs d7 (att OKW def WEST:W24); pasada 2 de mutación por rehacer (ver audit45/NOVERIF.txt).

## v054 — Oráculo AT (audit46), motor v049 + 1 parche mínimo (attack.js)

### 1) Triaje W24 (cards44 bound 5 200: «att OKW def WEST:W24 esperado d6, motor d7»)
Reproducido (46 s). Hex 1720 = `Sicily (Italy)`. El texto de W24 («Defending hex is in Italy: 2 strength pips») + decisión cerrada (Italia+Sicilia/Cerdeña/Rodas cuentan; Libia no) → 2 pips → d7 es CORRECTO.
**Falso positivo del oráculo**: la transcripción HQ de cards44 usaba `/^Italy$/` (solo «Italy») y el modo `w24` (que sí aplica la decisión) estaba limpio. `audit46/cards46.js` corrige la regex; `bound 5 200` y `bound 7 200` → V:{}. La decisión cerrada NO se reabre.

### 2) Mutación (supervivientes M45) — detección = solo AssertionError
Tests dirigidos `test/mut46.test.js` (11 bloques, ~2 m 28 s) + ejecutor `audit46/mutcheck46.js` (aplica UN mutante a copia de src; baseline limpio).
- MATADOS (31 M45 + engine-13/14): movement-0,1,2,5,6,7,8 (modelo independiente por exploración exhaustiva de estados MP/ZOC/difícil + stepCost de todos los lados); control-0,3,4,5 (A.2 initCities, FNA/Libia, Mulberry como ciudad amiga); reinforce-0,1,2,3,5,6,7,8 (minors rb 853/2073, cajas fuera de área, áreas de entrada, voltear, partisano cobrado una vez); performmove-1,2,4,7,8; setupgame-2,3,4,6,8 (orders track/pool/manos/mazos vs hoja del escenario); attack-2 (registro `cancelled`), attack-4 (retirada +1 hex por apilamiento, rb 2522); engine-13 (decide con oferta W11), engine-14 (attack_menu end). attack-7 sigue muerto por attack45.test.js.
- EQUIVALENTES con prueba: engine-15 (`started` siempre reasignado o excepción relanzada); reinforce-4 (`||(OKW&&FR_VICHY)` redundante: FR_VICHY ya cumple la cadena izquierda); performmove-0 (campo `pending` de la respuesta de fleet nunca leído: engine.js:143 solo lee `.p2p`/`.done`); setupgame-7 (a3/a3f no tienen opción `flip` → flags siempre undefined); attack-0 (código muerto: `partisanOnly===undefined` ⇒ units no vacío); victory-0 (`>`→`>=` protegido por `vp!==0`).
- Equivalente EN DATOS ACTUALES: setupgame-1 (ningún fleet de los 3 escenarios en las columnas extremas de la pista de turnos).
- VIVO: engine-16 (fail-open si `legalActions` lanza; no hay estado alcanzable sin que normalize/sync fallen antes).
- No se relanzó `mut45run.js PASS2=1` con la batería completa (tiempo).

### 3) VIOLACIÓN REAL (mínima): W23-SL-NOT-IDENTICAL (Campaign 4607 rnd, paso 2600)
`attack.js build()`: `defPartisans: defUnits.length?[]:defParts.map(x=>x.id)` — los partisanos no tienen `.id` ⇒ `[undefined]` (→ `[null]` al guardar/cargar; twin distinto). Sin efecto en reglas (todos los partisanos del hex ya van en `stackedPartisans` por clave; los filtros descartan undefined), pero rompe la identidad guardar/cargar y mete `undefined` en `pending.partisans`. Parche `ALL_combined_v054.patch` (1 línea: `defPartisans:[]`; duplicar con claves contaría dos veces). Test: `test/savedef46.test.js` (falla en v049, pasa con parche; rules45, engine44/45, cards44, clone, persist44, combat_examples, attack45, partretreat, p2p44 pasan con el parche). Sin cambios en web_app (web_app_v054.patch vacío).

### 4) Tabla T44
MON45+FAM = 216 frases, 117 con números/must/may/cannot/only/each (`MON45_FAM_priority_v054.tsv`): 30 con cobertura nueva, 87 abiertas (NOVERIF 4).

### 5) Partidas
20 partidas nuevas (4601–4607 ×3, sin 4607 Overlord; 9 IA, 11 rnd), 42 285 pasos, save/load gemelo en CADA paso, todas llegan al turno 8 con ganador y sin error (ganadores WEST 18, SOV 2). Solo INFO-END (20), W23-SIT-OPS (3, conocido) y el W23-SL-NOT-IDENTICAL nuevo (arriba). Peor paso 1 556 ms.

### 6) Cap. 3.3 Reference
Texto descriptivo. MAP KEY (rb p.44, leído de la imagen): MP por terreno/río/estrecho/playa/rail y fuerza del defensor (bosque/colinas +2, pantano/montaña +3, ciudad +1, río +1, playa +2, estrecho +3) = motor (test `movement`, `mapkey`). CRT ya cubierta (audit5/crt_img.js). Calendario/iniciativa/unidades/refuerzos: en aids-imagen fuera del rb → sin comprobar.

Cierre v054: 1 violación real menor corregida (parche), 1 falso positivo de oráculo (W24), 33 mutantes matados, 7 equivalentes, 1 vivo (engine-16), 87 frases abiertas.

Cierre v054: parche attack.js (defPartisans:[]) aplicado; batería 23/23 rc=0; UI t2/t1 sin errores; IA reentrenada con varias pasadas parciales (reinicios del servidor cortaron las corridas completas). Abiertos: ver audit46/NOVERIF.txt.

## v055 (audit47) — oráculo independiente AU

Motor v054 sin cambios (`ALL_combined_v055.patch` vacío: no se encontró ninguna violación real del motor). Parche de UI `web_app_v055.patch` (anuncio previo de efectos automáticos).

### 1. Las 87 frases ABIERTAS de T44 → `audit47/SENT87_v055.tsv`
87/87 con disposición: CHECK nuevo (test/sent47.test.js, escenario/monitor propio), COVERED (test existente citado) o DESCR (estructural, con razón). `sent47.test.js` pasa: K1 pista 1766 · K2 selección/coste 4191 (+1635 planificación) · K3 reseed 48 · K4 ataques 269 · K5 avance≤2 9 · K6 orden de bajas 321 · K7 retirada≤ceil(impactos/2) 135 · K8 fort-troops 113 · K9 aéreos sin bajas 321 · K10 aviones=símbolos 390 (+109 primer aéreo no élite, 10.3.2) · K11 eventos en orden de iniciativa 390 · K12 procedimiento de evento 390 · K13 flotas en áreas de mar 1257 · K15 movimientos conmutan 6785 (grupo mismo hex 123 aceptados / 81 rechazados) · K19 evento sin carta que revelar → fondo del descarte (6 construidos) · Kinit iniciativa=marcador de abajo de la pila (rb 1566) 1843.
Hallazgos de oráculo (FP míos, corregidos): el último en llegar a una casilla queda ENCIMA y el de abajo tiene la iniciativa (el motor está bien); la regla 10.3.2 es sobre el aéreo *colocado* cuando no hay otros en el mapa (no un invariante).

### 2. Retirada con hex adicional (rb 2522)
Oráculo sintético `audit47/ret47.js` (reusa el planificador independiente ret23/data18 más la regla propia «hex adicional solo si todos los caminos legales terminan en violación de apilamiento»), 4 facciones, modos aleatorio / frontera nacional / llenado de pila / frontera+llenado / cabeza de playa+Mulberry, partisanos aleatorios. ≈4000 pruebas (semillas 1,2,11-23 + 31-33): ZOC relevante ≈45 %, frontera ≈100+, hex adicional ≈700 usos, groupStuck ≈8, 180+ playa/Mulberry. **0 discrepancias del motor.** `test/ret47.test.js`: `{"trials":750,"extra":128,"border":17,"zoc":362,"stack":128,"beach":150,"groupStuck":2}`. FP del oráculo: ret23 no modela hex ME 1234 (solo entra WEST).

### 3. Calendario/clima/iniciativa/valores/refuerzos vs imágenes del .vmod
Sin discrepancias: tabla de clima T1-T8 y fechas; pista de iniciativa (eventos SOV 7,28,56,77; OKW 14,42,70; OKH 35,63,91; WEST 21,49,84; periodos 1-30/31-60/61-91; 91 casillas); costes/mp/ataques/categorías de las 28 órdenes y costes generales; tablas de partisanos y de intercepción naval; eventos E1-E19 (aviones, robos, modificadores persistentes); refuerzos Campaign (4 facciones), Husky WEST, Overlord WEST; tipo/estrella/triángulo de las 157 fichas. No contrastable → `NOVERIF.txt` (pips de pasos como capas VASSAL, duplicados «Unused», hojas Husky/Overlord SOV/OKW/OKH).

### 4. Mutación (pase 2)
Línea base registrada antes de añadir detectores (`out/baseline47.json`: detectores natF-H/C/O, sec39-H, inv43-H, vic42, c44-multi limpios; c44-bound solo MULTI-EFFECT conocido; vic42 con s:0 → posible detector inerte). Detección = fallo de aserción o violación NUEVA respecto al baseline (excepción/cuelgue/sintaxis NO cuenta). Mutantes nuevos válidos (sitios no mutados en M43/44/45): ai 8, autodecide 10, seapass 4, naval 6, eventflow 8, portmove 8, cardops (los completados al cierre; el pase se cortó por tiempo: 131-137 s por mutante). Tabla completa: `out/mut_table_v055.md` (abajo). Detectores nuevos para supervivientes que NO eran equivalentes: `seapass47`, `naval47`, `airplace47` (verificados contra los mutantes manualmente en copia).

| id | línea | mutación | resultado | detector / razón |
|---|---|---|---|---|
| M47-ai-0 | ai:23 | `8`→`9` | EQUIVALENTE (heurística IA) | constante/umbral de evaluación; la IA elige entre acciones legales (ai47 valida legalidad, no mutación de estado, acción forzada única); no hay regla que fije la preferencia |
| M47-ai-1 | ai:52 | `>`→`>=` | EQUIVALENTE (heurística IA) | constante/umbral de evaluación; la IA elige entre acciones legales (ai47 valida legalidad, no mutación de estado, acción forzada única); no hay regla que fije la preferencia |
| M47-ai-2 | ai:29 | `17`→`18` | EQUIVALENTE (heurística IA) | constante/umbral de evaluación; la IA elige entre acciones legales (ai47 valida legalidad, no mutación de estado, acción forzada única); no hay regla que fije la preferencia |
| M47-ai-3 | ai:15 | `===`→`!==` | EQUIVALENTE (heurística IA) | constante/umbral de evaluación; la IA elige entre acciones legales (ai47 valida legalidad, no mutación de estado, acción forzada única); no hay regla que fije la preferencia |
| M47-ai-4 | ai:57 | `<`→`<=` | EQUIVALENTE (heurística IA) | constante/umbral de evaluación; la IA elige entre acciones legales (ai47 valida legalidad, no mutación de estado, acción forzada única); no hay regla que fije la preferencia |
| M47-ai-5 | ai:24 | `&&`→`||` | EQUIVALENTE (heurística IA) | constante/umbral de evaluación; la IA elige entre acciones legales (ai47 valida legalidad, no mutación de estado, acción forzada única); no hay regla que fije la preferencia |
| M47-ai-6 | ai:39 | `<`→`<=` | EQUIVALENTE (heurística IA) | constante/umbral de evaluación; la IA elige entre acciones legales (ai47 valida legalidad, no mutación de estado, acción forzada única); no hay regla que fije la preferencia |
| M47-ai-7 | ai:16 | `||`→`&&` | EQUIVALENTE (heurística IA) | constante/umbral de evaluación; la IA elige entre acciones legales (ai47 valida legalidad, no mutación de estado, acción forzada única); no hay regla que fije la preferencia |
| M47-autodecide-0 | autodecide:70 | `<`→`<=` | EQUIVALENTE | `rng.f()<0.5`→`<=`: diferencia de medida cero |
| M47-autodecide-1 | autodecide:20 | `||`→`&&` | VIVO (heurística) | reparto de pasos en apply_hits: sigue siendo legal (ad47 lo valida); solo cambia la preferencia |
| M47-autodecide-2 | autodecide:38 | `<`→`<=` | EQUIVALENTE | `rng.f()<0.3`→`<=`: medida cero |
| M47-autodecide-3 | autodecide:17 | `!`→`` | VIVO (heurística) | preferencia por candidato menor en reinforce; la decisión resultante sigue siendo legal |
| M47-autodecide-4 | autodecide:36 | `<`→`<=` | EQUIVALENTE | `rng.f()<0.4`→`<=`: medida cero |
| M47-autodecide-5 | autodecide:88 | `0`→`1` | DETECTADO | test:ad47.test.js |
| M47-autodecide-6 | autodecide:60 | `<`→`<=` | EQUIVALENTE | `rng.f()<0.4`→`<=`: medida cero |
| M47-autodecide-7 | autodecide:39 | `1`→`0` | EQUIVALENTE | `g.ids.length>1`→`>0`: con 1 unidad slice(0,1)=ids |
| M47-autodecide-8 | autodecide:20 | `0`→`1` | DETECTADO | test:ad47.test.js |
| M47-autodecide-9 | autodecide:66 | `>`→`>=` | VIVO (heurística) | selección de unidad para voltear/flota; legal en ambos |
| M47-seapass-0 | seapass:7 | `true`→`false` | DETECTADO | test:suez.test.js |
| M47-seapass-1 | seapass:9 | `||`→`&&` | DETECTADO (nuevo) | test/seapass47.test.js (tabla de verdad Kiel / Aalborg+Copenhague) |
| M47-seapass-2 | seapass:6 | `!`→`` | EQUIVALENTE | `!u.removed` redundante: eliminar pone hex=null (attack.js:212, cardops.js:56) |
| M47-seapass-3 | seapass:17 | `true`→`false` | EQUIVALENTE (datos) | `return true` final de transit solo alcanzable con puertos entre dos mares NO adyacentes; no existen en sea_areas.json |
| M47-naval-0 | naval:27 | `1`→`0` | DETECTADO | test:rules45.test.js |
| M47-naval-1 | naval:8 | `false`→`true` | DETECTADO | test:naval.test.js |
| M47-naval-2 | naval:26 | `4`→`5` | DETECTADO | test:rules45.test.js |
| M47-naval-3 | naval:17 | `===`→`!==` | DETECTADO | test:naval.test.js |
| M47-naval-4 | naval:20 | `===`→`!==` | DETECTADO | test:naval.test.js |
| M47-naval-5 | naval:9 | `0`→`1` | DETECTADO (nuevo) | test/naval47.test.js (fuerza WEST=1 con modificador SW) |
| M47-eventflow-0 | eventflow:59 | `&&`→`||` | EQUIVALENTE | guarda defensiva: el mazo de acción siempre existe |
| M47-eventflow-1 | eventflow:88 | `&&`→`||` | DETECTADO (nuevo) | test/airplace47.test.js (completitud: ciudad propia controlada fuera de ZOC debe ser opción) |
| M47-eventflow-2 | eventflow:101 | `||`→`&&` | DETECTADO (nuevo) | test/airplace47.test.js (dos aéreos en el mismo hex rechazados, A.1) |
| M47-eventflow-3 | eventflow:64 | `&&`→`||` | DETECTADO (nuevo) | test/airplace47.test.js (solo aviones de la reserva) |
| M47-eventflow-4 | eventflow:82 | `===`→`!==` | VIVO (límite) | Overlord 14: OKW no traza suministro por Báltico/Negro para colocar aviones; requiere modelo independiente de suministro marítimo (no hecho) → NOVERIF |
| M47-eventflow-5 | eventflow:60 | `&&`→`||` | EQUIVALENTE | guarda defensiva (`deck&&deck.discard&&length`): el mazo siempre existe; con descarte vacío el robo no ocurre en ambos |
| M47-eventflow-6 | eventflow:105 | `&&`→`||` | DETECTADO | test:rules45.test.js |
| M47-eventflow-7 | eventflow:75 | `&&`→`||` | DETECTADO (nuevo) | test/airplace47.test.js (solo aviones de la reserva) |
| M47-portmove-0 | portmove:154 | `true`→`false` | VIVO (menor) | Overlord 14: la flota OKH retirada no queda con removed=true (sí area=null, ready=false): sin efecto jugable observado, pero estado distinto; sin detector |
| M47-portmove-1 | portmove:75 | `&&`→`||` | DETECTADO | test:fleet44.test.js |
| M47-portmove-2 | portmove:22 | `&&`→`||` | DETECTADO (nuevo) | test/p2p47.test.js (sin flota lista amiga en el área de inicio no hay destinos p2p) |
| M47-portmove-3 | portmove:86 | `||`→`&&` | VIVO | friendlyHex: control/unidad amiga en puerto intermedio; sin detector |
| M47-portmove-4 | portmove:42 | `!==`→`===` | VIVO | puerto Oriente Medio 1234 para WEST: sin detector |
| M47-portmove-5 | portmove:95 | `>`→`>=` | EQUIVALENTE probable | empate de longitud de ruta (>→>=) cambia solo qué ruta idéntica en coste se guarda |
| M47-portmove-6 | portmove:54 | `false`→`true` | VIVO | flag blocked inicial del pendiente p2p: sin detector |
| M47-portmove-7 | portmove:141 | `||`→`&&` | VIVO | validación de unidad en decisión p2p: sin detector |
| M47-cardops-0 | cardops:50 | `===`→`!==` | VIVO | balticPorts: control SOV de puertos del Báltico (Overlord 14 / carta): sin detector independiente |
| M47-cardops-1 | cardops:122 | `!==`→`===` | VIVO | efecto de carta (cardops.js) sin detector independiente: el pase 2 no cubrió su semántica; mutación no detectada por ninguna prueba/monitor; no es violación demostrada |
| M47-cardops-2 | cardops:76 | `===`→`!==` | VIVO | efecto de carta (cardops.js) sin detector independiente: el pase 2 no cubrió su semántica; mutación no detectada por ninguna prueba/monitor; no es violación demostrada |
| M47-cardops-3 | cardops:234 | `===`→`!==` | VIVO | efecto de carta (cardops.js) sin detector independiente: el pase 2 no cubrió su semántica; mutación no detectada por ninguna prueba/monitor; no es violación demostrada |
| M47-cardops-4 | cardops:50 | `&&`→`||` | VIVO | efecto de carta (cardops.js) sin detector independiente: el pase 2 no cubrió su semántica; mutación no detectada por ninguna prueba/monitor; no es violación demostrada |
| M47-cardops-5 | cardops:220 | `!`→`` | VIVO | efecto de carta (cardops.js) sin detector independiente: el pase 2 no cubrió su semántica; mutación no detectada por ninguna prueba/monitor; no es violación demostrada |
| M47-cardops-6 | cardops:90 | `||`→`&&` | VIVO | efecto de carta (cardops.js) sin detector independiente: el pase 2 no cubrió su semántica; mutación no detectada por ninguna prueba/monitor; no es violación demostrada |
| M47-cardops-7 | cardops:220 | `||`→`&&` | VIVO | efecto de carta (cardops.js) sin detector independiente: el pase 2 no cubrió su semántica; mutación no detectada por ninguna prueba/monitor; no es violación demostrada |

### 5. Guardar/cargar y gemelo v049↔v054
20 partidas nuevas (semillas 4701-4707 × Campaign/Husky/Overlord, 4 facciones jugando; 4701-4702 IA, resto aleatorias; monitor natural41 con serialize/deserialize en CADA paso): `SLS` 22 434 pasos, `SLX` 41 537 pasos con 3 749 combates → **0 diferencias de estado ni de acciones legales (diffs=0, fork=0)**, 0 errores. Violaciones del monitor: solo INFO-END (20), W23-SIT-OPS (3) — falsos positivos conocidos — y fate-card-still-in-hand/not-discarded W1 (Husky 4702 paso 1143: mismo patrón que el FP conocido A1; no reproducido, ver NOVERIF). Gemelo: v049 (con `defPartisans:defUnits.length?[]:…`) vs v054, 20/20 idénticas (hash de acciones, log y estado final, pasos, PV, final).

### 6. web/app.js — decisiones, anuncios previos, tablas
Medido con jsdom sobre ~12 000 estados reales (ui47.js; ~45 tipos de pending y todas las acciones de fase): **0** casos en los que el motor avance sin clic del usuario, **0** sin popup/hoja, 0 excepciones, 0 fallbacks. Incumplimientos detectados (efectos automáticos anunciados solo DESPUÉS, modal «Efectos automáticos del motor»):
1. Pagos automáticos de iniciativa por mover/retirar/suministro hacia hex con partisano enemigo o mar disputado (redeploy#move/p2p/fleet).
2. Continuación del Procedimiento de Evento tras `air_remove`/`air_place` (supply_check, strategic_impact, unit_eliminated).
3. Cartas de situación con tirada automática tras confirmar (Partisan Activity → pw_roll/pw_table, sit_roll tipo A25, material_shortages) sin tabla antes de la tirada (rollTableFirst solo cubre órdenes pw/sw/cmdfail).
4. `begin` no menciona posible Nuevo Turno ni la tabla de clima.
5. Repeticiones por Fate y resultados de sw/pw solo se ven a posteriori.
6. Dados como números (sin animación) y el combate muestra columna/modificadores, no «número necesario» (la CRT es por columnas).
**Parche `web_app_v055.patch`** (33 líneas, aplica con `patch -p0` sobre web/app.js): `previewAuto` simula la acción en un CLON (mismo estado y semilla → no revela dados) y, si dispara efectos automáticos de los puntos 1-3 (iniciativa con motivo, supply_check, unit_eliminated, strategic_impact, material_shortages, command_failure, pw_roll/pw_table con la tabla de países, sit_roll, sw_roll, a11_roll, new_turn, weather_roll), muestra popup «Antes de aplicar: efectos automáticos» con OK/Cancelar ANTES de aplicar. Verificado en jsdom (`ui47_pre.js`, 162 acciones candidatas, 3 escenarios): popup antes en 162/162, motor no invocado antes del OK, resultado tras OK idéntico al de aplicar directamente (0 diferencias), `ui47.js` con el parche: n=500 auto=0 noui=0 exc=0. No parcheados (límites): 4, 5, 6 (animación de dados y tablas posteriores a la tirada de Fate), y el parche no se probó en Safari/iPhone. El web/app.js original NO se modificó (copia parcheada en `audit47/webv055/app.js`).

### Falsos positivos / límites
FP del oráculo propios: último en llegar queda encima (iniciativa); 10.3.2 como transición, no invariante; ME 1234 en ret23; fleets con hex y área a la vez; cajas de mapa 'Siege of…/Battle of the…'; `notices` difiere entre estado aplicado por UI y gemelo (la UI los limpia). Ver `NOVERIF.txt`.
Supervivientes vivos reales (sin detector, no violaciones demostradas): portmove 0,3,4,6,7, eventflow-4, cardops-0 y los marcados en la tabla; 6 de 8 mutantes de portmove vivos (el 2 se mató con p2p47) = debilidad de la batería sobre planificación puerto-a-puerto.

### Tests nuevos (`test/`)
ad47 (3383 decisiones aceptadas) · ai47 (780 evaluaciones) · ret47 · sent47 · seapass47 (24) · naval47 (80) · p2p47 (14) · airplace47 (opts 70 599, dup 52, zocNeg 689, pool/compl/compl2). Scripts de apoyo en `audit47/`: twin47.js, games47.sh, genmut47*.js, mut47run.js, ui47*.js, mkreport.js.

Cierre v055: motor sin cambios; web/app.js parcheado (popup 'Antes de aplicar: efectos automáticos' con OK/Cancelar, incumplimientos 1-3). UI t2/t1 sin errores. Abiertos: incumplimientos UI 4-6, 17 mutantes vivos, ver audit47/NOVERIF.txt.

## v056 (audit48) — oráculo independiente AV

Motor v054 **sin cambios**: `ALL_combined_v056.patch` vacío (ninguna violación real del motor; portmove-0 y eventflow-4 NO son violaciones, ver 2). Parche de UI `web_app_v056.patch` (127 líneas, `patch -p0` desde `web/`; se aplica sobre el `app.js` que ya lleva el parche v055). Parche de oráculo `oracle_sup41_v056.patch` (falso positivo OS41-SUP_LAND, ver 4). Sin publicar ni subir nada.

### 1. Incumplimientos de UI cerrados (audit47 puntos 4–6)
Cambios en `web/app.js` (prototipo en `audit48/webv056/app.js`; `web/app.js` original sin tocar):
- **(4) `begin`**: nuevo modal «Ronda de acción: clima» ANTES de llamar al motor (humano y, en modo IA, también cuando le toca a la IA: `aiPreModal`). Dice si hay tirada de clima (regla determinista: el marcador de clima NO va por delante del marcador de iniciativa de la facción activa), avisa de **posible Nuevo Turno** (si `min(pos+12, límite) > 91`) o de posible cambio de periodo, muestra la tabla de clima por turno/periodo (T1–T8) y las imágenes del módulo (`Weather Fair/Mud/Snow.jpg`, `Aid New Turn.jpg`). No revela los dados.
- **(5) Repeticiones por Fate** (`fate_offer` de combate y `roll_fate` de weather/sw/pw/pt/cmdfail/sea/a11/…): al pulsar «Obligar a repetir / Repetir la tirada» sale primero el popup «Antes de repetir la tirada (Fate)» con la **CRT (columna + modificador + número necesario por fila)** o la tabla del tipo de tirada (clima, sw 2–4/5–9/10+, pw + tabla de países, fallo de mando, ataque marítimo, A11) y un botón «OK, repetir». Si la repetición dispara efectos automáticos, aparece después el popup v055 «Antes de aplicar».
- **(6) Dados visibles y animados**: `diceEl()` (dados girando ~0,7 s y asentándose en el valor real) en resultado de combate, ofertas Fate, «Efectos automáticos» (weather_roll, pw_roll, sw_roll, sea_attack…) e informe de la IA. **Combate**: el humano ya veía la CRT con columna/modificador antes de tirar (`combat_confirm`); ahora, cuando ataca la IA en modo humano-vs-IA, se muestra «Combate (IA): tabla antes de tirar» con OK antes de que el motor tire.
- Se conserva: decisiones opcionales = popup; acciones automáticas = popup con OK antes de ocurrir; imágenes del propio módulo.

**Medición** (`audit48/ui48.js`, jsdom, 12 partidas = 4 semillas × 3 escenarios, ≈1 100 pasos cada una, FATEBOOST propio): 
| comprobación | casos | resultado |
|---|---|---|
| `begin` humano: modal ANTES, motor no invocado, anuncio coherente con lo ocurrido (tirada sí/no), resultado idéntico a aplicar directo | 1 096 | 1 096/1 096 · 0 incoherentes |
| Nuevo Turno: anunciado 18 veces, ocurrió 8 veces | 8 | 0 sin anunciar (`ntMissed=0`) |
| `begin` de la IA (aiPreModal) | 1 091 | modal antes 100 %, motor no invocado, `go` tras OK 100 % |
| combate humano: CRT+columna+modificador antes de tirar, motor no invocado; resultado con dados animados que coinciden con la tirada | 420 | 420/420 |
| combate de la IA: tabla antes de tirar | 420 | 420/420 |
| Fate (offer 91 + roll_fate 320; clases combat, weather 219, pw 18, sw 16, sea 25, cmdfail 9, pt 7, si 21, a25 2, li 3): tabla ANTES, motor no invocado, dados visibles, resultado idéntico a aplicar directo | 411 | 411/411 (232 con popup v055 posterior) |
Regresión v055: `ui47_pre.js` 66/66 candidatas con modal antes, 0 desajustes; `ui47.js` 500 estados/46 tipos de pending: 0 avances sin clic, 0 sin UI, 0 excepciones. `test/ui48.test.js` (wrapper).

### 2. Mutantes vivos (línea base registrada: `out/baseline48.json`, los 3 tests pasan con rc 0 sobre el motor sin mutar)
Tests dirigidos nuevos: `test/ai48.test.js`, `test/cardops48.test.js`, `test/port48.test.js`. Detección = AssertionError conductual (excepción/hang/sintaxis NO cuentan; los dos primeros intentos de ai-0 y cardops-2 salieron como excepción y se reescribieron para afirmar el resultado). Resultado: **26 detectados, 2 equivalentes de 28** (12 ai dirigidos + cardops 0-9 + portmove 0,3,4,6,7 + eventflow-4). Tabla completa en `out/mut_table_v056.md`; resumen: 
- **portmove-0 (rb 14 «OKH fleet removal»)**: NO es violación del motor. El texto exige retirar la flota «en el momento» y que el mar pase a control soviético; el motor deja `removed=true, area=null, ready=false` y emite UN aviso. El mutante (`removed=false`) repite el aviso `fleet_removed` en cada comprobación: el test fija `removed===true` y un único aviso tras 3 llamadas (Romanian y Baltic).
- **eventflow-4 (rb 14: «The Soviet and OKH factions may … trace supply»; OKW no)**: NO es violación. Los hexes de Finlandia 4226/4227/4325/4327 solo son alcanzables para OKW por el Báltico (no tiene bandera FI): el motor los excluye para OKW (191 vs 195 hexes) y los incluye para OKH (fuente FI propia). Test fija ambos.
- cardops-0/4 (puertos del Báltico SOV; incluye exclusión de puertos del Mar Negro), -1 (replace_card E11→E16), -2 (mazo del Eje en draw_for), -3 (reacción W11 solo con OKW al trazar en E9), -5/-7/-9 (E9: «no more than four Western steps … through a beachhead port» + Mulberry ilimitado, con escenarios construidos de 3 y 4 pasos), -8 (axis_units_in_africa), portmove-3 (movimiento estratégico por hex ferroviario propio vacío/sin control), -4 (Oriente Medio 1234 como destino p2p salvo desde sí mismo), -6 (p2p sin interceptor llega a destino), -7 (pérdida marítima solo a unidades que se mueven).
- **Equivalentes**: ai-9 (castigo −2→−3; |value|<1, demostrado) y cardops-6 (`sameType`: en los datos de los 3 escenarios las dos cláusulas coinciden; el test enumera los pares).
- Nota: los mutantes ai 0-8,10,11 que toman constantes de la IA se matan con tests de **comportamiento observable del selector** (stubs de `En.legalActions/En.step`); son pruebas de caracterización de `choose()` (trayectoria, K por nivel, descarte de candidatos ilegales, bono terminal), no de reglas del libro.

### 3. K10 y K15
- **K10 (42/390)**: causa = el oráculo sent47 contaba aviones «en mapa» solo con `hex||area` y no los aéreos occidentales en áreas terrestres (UK/Oriente Medio: guardan `box`). Con el conteo correcto (`audit48/k10_48.js`, símbolos desde cards.json + `axisOwner` 10.3.1 + boxes de áreas terrestres): **664 resoluciones de evento, 0 déficits** (Campaign 3 sem., Husky 3, Overlord 3). Lo que debe ocurrir (10.2/10.3, 2.3.2): cada facción toma aviones de su reserva hasta igualar los símbolos visibles; los occidentales de la casilla Strategic Bombing no están disponibles (7.9.2). El reglamento no dice nada de reserva agotada y no se alcanza. `test/k10k15_48.test.js`.
- **K15**: modelo independiente de A.1 (≤2 unidades de combate de una ideología, ≤6 pips, sin mezclar ideologías; área terrestre occidental sin límite). En 15 partidas (1 340 estados redeploy): **429 movimientos en grupo, 48 rechazos: 48/48 son violación de A.1 según el modelo; 0 rechazos con apilamiento legal; 381 aceptaciones, 0 violando A.1** (una aceptada en el hex 1234 = Oriente Medio, área terrestre sin límite: hueco del modelo, ya corregido). **Pares de movimientos disjuntos: 16 947; 89 dependientes del orden, 89/89 explicados por el `air_rebase` obligatorio** (tras el primer movimiento un aéreo queda solo en ZOC enemiga y el 2.º `decide` se interpreta como la decisión de rebase: no es dependencia de PM/apilamiento). Los «81 rechazos» de audit47 quedan resueltos como correctos.

### 4. Falsos positivos
- **fate-card W1 Husky 4702 paso 1143**: reproducido. W1 se juega por Fate (se descarta), luego `TASK.s6` hace robar a WEST con mazo vacío → baraja el descarte (contiene W1) y vuelve a robar W1 (`action_draw … reshuffle:true`). Mismo patrón que el FP conocido A1. FP del monitor.
- **OS41-SUP_LAND (Campaign 4807 paso 908, nuevo)**: OKH Fn Reserve en el puerto 4125 con flota báltica lista; el oráculo A halla ruta por mar al puerto-fuente 4226 (Finlandia, bandera FI) pero 4226 está en ZOC soviética (Leningrado + 42/55/67 en 4325) y vacío: rb 2.1.6 «A supply path can't enter a hex in an EZOC unless that hex is occupied by a friendly unit». El motor aísla correctamente; FP del oráculo, corregido en `oracle_sup41.js` (`oracle_sup41_v056.patch`); sin la violación al repetir la partida.

### 5. Hojas de refuerzos Husky/Overlord SOV/OKW/OKH
Contraste con el módulo mediante parseo independiente de los `.vsav` (`savedGame` desobfuscado con la clave `!VCSK`, id → nombre + coordenadas): las cajas «Turn N» del motor coinciden con las posiciones de las fichas en el .vsav: cada ficha de una misma caja comparte coordenadas y las cajas de turnos distintos están en x distintas (Husky T4 940 · T5 1173 · T6 1406 · T7 1650 · T8 1873; Overlord T6 1403 · T7 1633 · T8 1881); 25 fichas Husky + 12 Overlord, 0 sin pieza, 0 nombres discordantes, listas por turno/facción idénticas a Campaign para los mismos turnos (T4: OKH Inf Korp+Festung, OKW 14+3 It, SOV 6 Tk; T5: OKH 2×Festung, SOV Polish Army+1 Gd Tk; T6: OKH Inf Korp+Vlasov, OKW 6Pz+1 Para, SOV 1 Yugo+2 Yugo; T7: OKW 11SS Pz, SOV 2 Gd Tk+6 Gd Tk; T8: SOV 9 Gd+4 Gd Tk). Hueco del módulo: en Campaign las fichas de T6 Vlasov, T7 y T8 están apiladas en la misma coordenada (x=1627), así que allí la posición no distingue T6/T7/T8 (el motor usa la lista por turno ya revisada en audit47). Script: `audit48/reinf48.js` (+ extractor en /tmp/vs/chk.py, copiado a `audit48/vsav_pieces.py`).

### 6. 20 partidas nuevas (semillas 4801–4807 × Campaign/Husky/Overlord; 4801-4802 IA, resto aleatorias; 4 facciones; guardar/cargar en CADA paso)
40 561 pasos, `SLS` 22 201 comprobaciones guardar/cargar+clon y `SLX` gemelo en cada paso (3 647 combates): **0 diferencias de estado ni de acciones legales (diffs=0, fork=0), 0 errores**, las 20 terminan en turno 8 período 3 (7 Campaign, 7 Husky, 6 Overlord). Violaciones: INFO-END (20) y W23-SIT-OPS (3), falsos positivos conocidos, y OS41-SUP_LAND (1, FP nuevo, ver 4). Rendimiento: peor paso 913 ms (sin avisos SLOW).

### Tabla de mutantes v056

### Tests nuevos (`test/`)
ai48 · cardops48 · port48 · k10k15_48 · ui48. Scripts en `audit48/`: ui48.js (+ui48batch.sh), k10_48.js, k15_48.js, mut48run.js, reinf48.js, games48.sh, mkpatch56*.py.
| id | línea | mutación | resultado | detector / razón |
|---|---|---|---|---|
| M48-ai-1 | L50 | `false->true` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M48-ai-2 | L46 | `||->&&` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M48-ai-3 | L47 | `1->0` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M48-ai-4 | L34 | `||->&&` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M48-ai-5 | L50 | `true->false` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M48-ai-6 | L44 | `===->!==` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M48-ai-7 | L40 | `0->1` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M48-ai-8 | L51 | `0->1` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M48-ai-9 | L51 | `2->3` | EQUIVALENTE | EQUIVALENTE (demostrado): |value|<1 ⇒ el castigo −2/−3 de una derrota terminal nunca cambia el orden frente a una jugada no terminal ni entre derrotas |
| M48-ai-10 | L34 | `!->` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M48-ai-11 | L34 | `&&->||` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M47-portmove-0 | L154 | `true->false` | DETECTADO | test/port48.test.js (AssertionError conductual) |
| M47-portmove-4 | L42 | `!==->===` | DETECTADO | test/port48.test.js (AssertionError conductual) |
| M47-portmove-6 | L54 | `false->true` | DETECTADO | test/port48.test.js (AssertionError conductual) |
| M47-portmove-7 | L141 | `||->&&` | DETECTADO | test/port48.test.js (AssertionError conductual) |
| M47-eventflow-4 | L82 | `===->!==` | DETECTADO | test/port48.test.js (AssertionError conductual) |
| M48-ai-0 | L39 | `0->1` | DETECTADO | test/ai48.test.js (AssertionError conductual) |
| M47-portmove-3 | L86 | `||->&&` | DETECTADO | test/port48.test.js (AssertionError conductual) |
| M47-cardops-0 | L50 | `===->!==` | DETECTADO | test/cardops48.test.js (AssertionError conductual) |
| M47-cardops-1 | L122 | `!==->===` | DETECTADO | test/cardops48.test.js (AssertionError conductual) |
| M47-cardops-2 | L76 | `===->!==` | DETECTADO | test/cardops48.test.js (AssertionError conductual) |
| M47-cardops-3 | L234 | `===->!==` | DETECTADO | test/cardops48.test.js (AssertionError conductual) |
| M47-cardops-4 | L50 | `&&->||` | DETECTADO | test/cardops48.test.js (AssertionError conductual) |
| M47-cardops-5 | L220 | `!->` | DETECTADO | test/cardops48.test.js (AssertionError conductual) |
| M47-cardops-6 | L90 | `||->&&` | EQUIVALENTE | EQUIVALENTE sobre los datos: para los 3 escenarios, todos los pares (Guardia, no Guardia SOV con cara trasera) dan A===A||B&&C (test/cardops48.test.js enumera los pares) |
| M47-cardops-7 | L220 | `||->&&` | DETECTADO | test/cardops48.test.js (AssertionError conductual) |
| M47-cardops-8 | L37 | `===->!==` | DETECTADO | test/cardops48.test.js (AssertionError conductual) |
| M47-cardops-9 | L147 | `true->false` | DETECTADO | test/cardops48.test.js (AssertionError conductual) |

Cierre v056: motor sin cambios; web/app.js con popups de clima/Nuevo Turno, tabla antes de repeticiones Fate y dados animados; oráculo de suministro corregido. UI t2/t1 sin errores. Abiertos: ver audit48/NOVERIF.txt.

## v057 (audit49) — oráculo independiente AW

Entradas: motor v054 (`src/`), app v056 (`web/`), reglamento `/tmp/rb.txt`, datos `data/*.json`, módulo VASSAL (buildFile.xml + 3 .vsav). Ninguna parte del cálculo esperado reutiliza código del motor (K15, pips, Fate se contrastan con modelos/parsers propios).

### Resultado en una línea
**Motor: 0 violaciones reales** (`ALL_combined_v057.patch` vacío). **App web: 4 defectos reales de UI**, corregidos en `web_app_v057.patch` (aplicable con `patch -p0` desde `web/`). Mutación: 64 de 87 mutantes nuevos ejecutados muertos, 9 equivalentes razonados, 14 supervivientes sin resolver, 8 sin ejecutar; los 24 mutantes de reserva de `ai` y el engine-16 de M45 muertos.

### 1. Violaciones reales (UI, app v056)
| ID | Qué pasa | Corrección v057 |
|---|---|---|
| UI-FATE-TABLE | El popup «Antes de repetir la tirada (Fate)» mostraba solo el texto genérico (sin tabla) para los tipos **w19** (airdrop), **a25** (Army Group F), **si** (impacto estratégico) y **li** (lobos). La comprobación de audit48 era débil (`mtext().length>60`). | `rollKindEl`: rama con la tabla/regla de cada tipo. Test `test/ui49fate.test.js` (falla en v056 para w19/a25/si/li, pasa en v057). |
| UI-COMBAT-LABEL | `combatTableEl` con modificador de dado ≠ 0 rotulaba mal las filas extremas («≤2 → <=2» presentaba como alcanzable una fila imposible). | Etiqueta exacta del 2d6 bruto: `imposible` / `≤n` / `≥n`. |
| UI-WEATHER-ROW | En la tabla de clima, la fila del turno actual iba en blanco sobre amarillo pálido (ilegible). | `color:#1a2027` en la fila resaltada (PNG revisados). |
| UI-NT-HEIGHT | Popup «clima: nuevo turno» en iPhone horizontal: contenido de 1379 px en un cuerpo de 224 px (scroll 1155 px). | Imágenes con tope (`max-height:38vh`, `min(70px,14vh)`): ahora 542 px (scroll 318). |

### 2. UI en geometría real (Playwright/Chromium)
Viewports 393×852, 852×393 (iPhone 14 Pro) y 820×1180 (iPad). 33 popups por viewport: 4 variantes de la ronda de clima (por delante / tirada / tirada con nuevo turno / cambio de periodo) + modo IA, 11 tipos de Fate sintéticos + 3 `fate_offer` reales, 14 muestras de «Antes de aplicar». Medido: rectángulo del modal dentro del viewport, botón OK dentro del modal y del viewport (alto mínimo 40 px), toque en el fondo (0 llegan al mapa), tablas sin desbordamiento horizontal. **v056: 0 marcados por las comprobaciones automáticas** (los 4 defectos de arriba son de contenido/legibilidad, vistos al revisar los PNG y con `ui49fate`); **v057: 0 marcados**, scroll máximo en horizontal 318 px (antes 1155). PNG en `audit49/out/ui/`.

### 3. Pips de pasos y piezas duplicadas
Parseo independiente del `buildFile.xml` (prototipos «Black/White Pips N» y capas propias) y de los `.vsav` (ofuscación `!VCSK`, estados anidados). **157/157 unidades de `units_raw.json` sin diferencias** (pasos, nombre, imagen frontal, reverso). Duplicados coherentes con los sufijos `(xN)` de las imágenes (Festung ×3/×9, Security ×6, Inf Korp ×3, Detachments ×2, Partisans ×10…). 459 piezas de los 3 .vsav contra `setup.json`: solo difieren las ya conocidas (4Pz Husky; OKH 4/OKH 9 Overlord, decisión «se sigue la hoja impresa»; trío de reversos Overlord R20). Informativo: piezas de la reserva/caja de turno guardadas volteadas en el .vsav (el motor usa el anverso). Las 2.ª copias de OKW 12 y Soviet 8/54/4 de Campaign están fuera del mapa (hex 846 inexistente): el motor las deja en la caja «Unused» (`out/ghost49.js`).

### 4. Fate (a11 y w19)
`test/fate49.test.js`: A11 (3 casos reales con Fate; la repetición sustituye a la tirada; tabla 2–4 nada / 5–9 una / 10+ dos; en el descarte solo la carta Fate; «rechazar» conserva la original) y W19 (4 casos vía `SIT.decide`: 1–3 eliminada, 4+ voltea y pasa a la reserva occidental; modificador persistente tolerado). Interfaz: tabla ANTES de tirar y de repetir para los 11 tipos (`ui49fate.test.js`, jsdom + Playwright).

### 5. K15 (PM, ZOC y coste de terreno): modelo independiente
`audit49/k15_49.js` (adyacencia por píxel, ríos y hex 1234 tal y como los instala `me.js`, ZOC por unidad con la regla del hexspine, fronteras A.4, Egipto/Libia clima despejado). 6 partidas (Campaña 4911/4914, Husky 4912/4915, Overlord 4913/4916): **509 286 destinos comparados, 21 354 grupos, 58 995 movimientos reales por `En.step` (39 720 aceptados, 19 275 rechazados): 0 diferencias** (solo-modelo 0, solo-motor 0, veredicto distinto 0, adyacencia 0). `test/k15_49.test.js` (corto).

### 6. Veinte partidas nuevas (semillas 4901–4907 × 3 escenarios; 4907 Overlord omitida)
IA 4901–4902, aleatorias 4903+. Gemelo guardar/cargar en cada paso (SLX/SLN): 39 197 pasos en total, 0 diferencias. Las 20 terminan (turno 8: periodo 3 o cartas). Avisos del oráculo: solo los falsos positivos conocidos (INFO-END, W23-SIT-OPS) y W23-INV-STACK-UNITS (hex 1819: unidad aérea occidental sobre OKW en Husky 4907, nota ya conocida de audit40/41/42, no es violación nueva). Paso más lento 1 651 ms (suministro/evento).

### 7. Mutación
Línea base limpia registrada ANTES de añadir detectores (`out/baseline49.json`, `baseline49_det.json`). Excepción, cuelgue o error de sintaxis NO cuentan. 95 mutantes nuevos en 16 módulos (`web_entry`, `core`, `setupgame`, `victory`, `turn`, `supsea`, `supplyctx`, `supply`, `situational`, `airrebase`, `beach`, `units_util`, `stacking`, `ops`, `reinforce`, `control`).
- Nuevos ejecutados: 87/95 → muertos 64, equivalentes 9, sin resolver 14, sin ejecutar 8.
- Reserva de `ai` (24): **24/24 muertos** (r13 era un bucle infinito: ahora el test lo detecta por aserción con un contador de llamadas al rng).
- M45 engine-16: **muerto** por `test/mut49_engine.test.js` (fail-closed ante `legalActions` roto). Resto de supervivientes M45: equivalentes ya razonados en v054 (attack-0 código muerto, victory-0 protegido por vp!==0, reinforce-4 redundante, performmove-0 campo sin lectores, setupgame-7 sin opción de volteo, setupgame-1(M45) equivalente en los datos, engine-15 equivalente).
- Tests dirigidos nuevos: `ai49`, `mut49_engine`, `mut49_misc`, `mut49_setup` (pin, no independiente), `mut49_sea`, `mut49_units`, `mut49_beach`, `mut49_sit`, `mut49_ops`, `mut49_airrebase`, `web49`, `fate49`, `ui49fate`, `k15_49`.
Supervivientes sin resolver / sin ejecutar (van también a NOVERIF.txt):
   - situational-0 L98 "||" -> "&&"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supply-1 L21 "===" -> "!=="  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supply-2 L28 "&&" -> "||"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supply-3 L63 "1" -> "0"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supply-4 L61 "1" -> "0"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supply-5 L38 "||" -> "&&"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supplyctx-0 L15 "true" -> "false"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supplyctx-1 L119 "1" -> "0"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supplyctx-3 L128 "true" -> "false"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supplyctx-4 L78 "0" -> "1"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supplyctx-5 L92 "&&" -> "||"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supsea-3 L36 "0" -> "1"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supsea-4 L55 "||" -> "&&"  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - supsea-5 L72 "===" -> "!=="  [sobrevive a los tests rápidos/lentos y a los oráculos ejecutados]
   - reinforce-4 L56 "&&" -> "||"  [NO EJECUTADO: se agotó el tiempo]
   - reinforce-5 L29 "&&" -> "||"  [NO EJECUTADO: se agotó el tiempo]
   - control-0 L63 "===" -> "!=="  [NO EJECUTADO: se agotó el tiempo]
   - control-1 L38 "&&" -> "||"  [NO EJECUTADO: se agotó el tiempo]
   - control-2 L64 "===" -> "!=="  [NO EJECUTADO: se agotó el tiempo]
   - control-3 L35 "&&" -> "||"  [NO EJECUTADO: se agotó el tiempo]
   - control-4 L46 "1" -> "0"  [NO EJECUTADO: se agotó el tiempo]
   - control-5 L39 "0" -> "1"  [NO EJECUTADO: se agotó el tiempo]

| id | línea | operador | estado | detectado por |
|---|---|---|---|---|
| M49-airrebase-0 | 21 | `||→&&` | DETECTED | dirigido |
| M49-airrebase-1 | 25 | `!→` | DETECTED | dirigido |
| M49-airrebase-2 | 12 | `===→!==` | DETECTED | dirigido |
| M49-airrebase-3 | 25 | `!==→===` | DETECTED | dirigido |
| M49-airrebase-4 | 17 | `===→!==` | DETECTED | dirigido |
| M49-airrebase-5 | 10 | `>→>=` | EQUIV | aloneInEzoc: enemy.length>0 vs >=0: con lista vacía hexInZoc devuelve false (test mut49_airrebase lo comprueba) |
| M49-beach-0 | 18 | `&&→||` | DETECTED | dirigido |
| M49-beach-1 | 21 | `!→` | DETECTED | dirigido |
| M49-beach-2 | 26 | `&&→||` | DETECTED | dirigido |
| M49-beach-3 | 12 | `!→` | DETECTED | dirigido |
| M49-beach-4 | 12 | `!→` | EQUIV | ninguna casilla no marina tiene beachDir en los datos (test mut49_beach lo imprime): la rama no se alcanza |
| M49-beach-5 | 5 | `false→true` | DETECTED | dirigido |
| M49-core-0 | 6 | `0→1` | DETECTED | mut49_misc.test.js |
| M49-core-1 | 8 | `48→49` | DETECTED | inhex35.test.js |
| M49-core-2 | 11 | `1→0` | DETECTED | rules45.test.js |
| M49-core-3 | 5 | `6→7` | DETECTED | savedef46.test.js |
| M49-core-4 | 11 | `1→0` | DETECTED | a3ex44.test.js |
| M49-core-5 | 11 | `0→1` | DETECTED | inhex35.test.js |
| M49-ops-0 | 26 | `>=→>` | DETECTED | dirigido |
| M49-ops-1 | 36 | `<→<=` | DETECTED | dirigido |
| M49-ops-2 | 38 | `>=→>` | DETECTED | dirigido |
| M49-ops-3 | 12 | `||→&&` | DETECTED | dirigido |
| M49-ops-4 | 39 | `===→!==` | DETECTED | dirigido |
| M49-ops-5 | 25 | `===→!==` | DETECTED | dirigido |
| M49-reinforce-0 | 47 | `||→&&` | DETECTED | dirigido |
| M49-reinforce-1 | 21 | `6→7` | DETECTED | rules45.test.js |
| M49-reinforce-2 | 51 | `===→!==` | DETECTED | dirigido |
| M49-reinforce-3 | 28 | `===→!==` | DETECTED | me.test.js |
| M49-setupgame-0 | 33 | `===→!==` | DETECTED | mut46.test.js |
| M49-setupgame-1 | 76 | `0→1` | DETECTED | dirigido |
| M49-setupgame-2 | 94 | `!→` | DETECTED | inv43.test.js |
| M49-setupgame-3 | 93 | `2→3` | EQUIV | límite superior de la caja «Turn N»: ninguna flota/ficha de los 3 escenarios arranca en la caja Turn 9 (datos) |
| M49-setupgame-4 | 30 | `0→1` | EQUIV | contador interno de ids rm.SOV: solo cambia el nombre del id, que es único igualmente |
| M49-setupgame-5 | 60 | `1→0` | DETECTED | mut46.test.js |
| M49-situational-0 | 98 | `||→&&` | SURVIVOR |  |
| M49-situational-1 | 21 | `0→1` | DETECTED | w19.test.js |
| M49-situational-2 | 30 | `0→1` | DETECTED | dirigido |
| M49-situational-3 | 144 | `1→0` | DETECTED | dirigido |
| M49-situational-4 | 10 | `!→` | DETECTED | dirigido |
| M49-situational-5 | 12 | `||→&&` | EQUIV | opponentsOf: ambas ramas del ternario devuelven null (función constante) |
| M49-stacking-0 | 3 | `6→7` | DETECTED | dirigido |
| M49-stacking-1 | 9 | `>→>=` | DETECTED | dirigido |
| M49-stacking-2 | 10 | `||→&&` | DETECTED | dirigido |
| M49-stacking-3 | 7 | `!==→===` | DETECTED | dirigido |
| M49-stacking-4 | 8 | `false→true` | DETECTED | dirigido |
| M49-stacking-5 | 6 | `===→!==` | DETECTED | dirigido |
| M49-supply-0 | 36 | `3→4` | EQUIV | Math.min(3,n)→4: n solo se compara con ≥3; solo cambia el desempate |
| M49-supply-1 | 21 | `===→!==` | SURVIVOR |  |
| M49-supply-2 | 28 | `&&→||` | SURVIVOR |  |
| M49-supply-3 | 63 | `1→0` | SURVIVOR |  |
| M49-supply-4 | 61 | `1→0` | SURVIVOR |  |
| M49-supply-5 | 38 | `||→&&` | SURVIVOR |  |
| M49-supplyctx-0 | 15 | `true→false` | SURVIVOR |  |
| M49-supplyctx-1 | 119 | `1→0` | SURVIVOR |  |
| M49-supplyctx-2 | 46 | `&&→||` | DETECTED | ov43.test.js |
| M49-supplyctx-3 | 128 | `true→false` | SURVIVOR |  |
| M49-supplyctx-4 | 78 | `0→1` | SURVIVOR |  |
| M49-supplyctx-5 | 92 | `&&→||` | SURVIVOR |  |
| M49-supsea-0 | 60 | `||→&&` | EQUIV | campo s.lost: escritura sin lectura (grep) y st.sea se anula |
| M49-supsea-1 | 21 | `false→true` | DETECTED | matshort35.test.js |
| M49-supsea-2 | 80 | `&&→||` | DETECTED | dirigido |
| M49-supsea-3 | 36 | `0→1` | SURVIVOR |  |
| M49-supsea-4 | 55 | `||→&&` | SURVIVOR |  |
| M49-supsea-5 | 72 | `===→!==` | SURVIVOR |  |
| M49-turn-0 | 17 | `||→&&` | DETECTED | mut49_misc.test.js |
| M49-turn-1 | 18 | `===→!==` | DETECTED | mut49_misc.test.js |
| M49-turn-2 | 18 | `||→&&` | DETECTED | mut49_misc.test.js |
| M49-turn-3 | 5 | `6→7` | DETECTED | rules45.test.js |
| M49-turn-4 | 13 | `||→&&` | DETECTED | mut49_misc.test.js |
| M49-turn-5 | 4 | `5→6` | DETECTED | ov43.test.js |
| M49-units_util-0 | 10 | `!→` | DETECTED | dirigido |
| M49-units_util-1 | 9 | `<→<=` | DETECTED | dirigido |
| M49-units_util-2 | 3 | `===→!==` | DETECTED | dirigido |
| M49-units_util-3 | 9 | `&&→||` | DETECTED | dirigido |
| M49-units_util-4 | 21 | `&&→||` | EQUIV | occ: u.hex&&!u.removed vs u.hex||!u.removed: difieren solo con unidad retirada que conserva hex (prohibido por W23-INV-REMOVED-ON-MAP) o sin hex (undefined en el set, inocuo) |
| M49-units_util-5 | 15 | `false→true` | DETECTED | dirigido |
| M49-victory-0 | 27 | `0→1` | DETECTED | mut49_misc.test.js |
| M49-victory-1 | 23 | `0→1` | DETECTED | mut49_misc.test.js |
| M49-victory-2 | 28 | `||→&&` | DETECTED | mut49_misc.test.js |
| M49-victory-3 | 25 | `!==→===` | DETECTED | mut49_misc.test.js |
| M49-victory-4 | 27 | `!==→===` | DETECTED | mut49_misc.test.js |
| M49-victory-5 | 28 | `>→>=` | EQUIV | veDay: «>»→«>=» solo difiere con partisanos iguales y entonces la rama no se alcanza (se resuelve por Berlín) |
| M49-web_entry-0 | 7 | `&&→||` | DETECTED | web49.test.js |
| M49-web_entry-1 | 7 | `&&→||` | DETECTED | web49.test.js |
| M49-web_entry-2 | 7 | `!==→===` | DETECTED | web49.test.js |
| M49-web_entry-3 | 7 | `!→` | DETECTED | web49.test.js |
| M49-web_entry-4 | 6 | `===→!==` | DETECTED | web49.test.js |

### ai (reserva, 24)
| id | línea | operador | estado | detectado por |
|---|---|---|---|---|
| M49-ai-r0 | 33 | `&&→||` | DETECTED | ai49.test.js |
| M49-ai-r1 | 34 | `&&→||` | DETECTED | ai49.test.js |
| M49-ai-r2 | 34 | `||→&&` | DETECTED | ai48.test.js |
| M49-ai-r3 | 34 | `||→&&` | DETECTED | ai48.test.js |
| M49-ai-r4 | 34 | `===→!==` | DETECTED | ai48.test.js |
| M49-ai-r5 | 38 | `===→!==` | DETECTED | ai48.test.js |
| M49-ai-r6 | 38 | `!→` | DETECTED | ai48.test.js |
| M49-ai-r7 | 39 | `===→!==` | DETECTED | ai48.test.js |
| M49-ai-r8 | 39 | `1→0` | DETECTED | ai48.test.js |
| M49-ai-r9 | 39 | `&&→||` | DETECTED | ai49.test.js |
| M49-ai-r10 | 39 | `===→!==` | DETECTED | ai48.test.js |
| M49-ai-r11 | 39 | `3→4` | DETECTED | ai49.test.js |
| M49-ai-r12 | 39 | `0→1` | DETECTED | ai49.test.js |
| M49-ai-r13 | 39 | `&&→||` | DETECTED | ai49.test.js |
| M49-ai-r14 | 39 | `<→<=` | DETECTED | ai49.test.js |
| M49-ai-r15 | 42 | `<=→<` | DETECTED | ai49.test.js |
| M49-ai-r16 | 43 | `0→1` | DETECTED | ai48.test.js |
| M49-ai-r17 | 47 | `===→!==` | DETECTED | ai48.test.js |
| M49-ai-r18 | 47 | `&&→||` | DETECTED | ai48.test.js |
| M49-ai-r19 | 47 | `0→1` | DETECTED | ai49.test.js |
| M49-ai-r20 | 47 | `!==→===` | DETECTED | ai48.test.js |
| M49-ai-r21 | 47 | `0→1` | DETECTED | ai48.test.js |
| M49-ai-r22 | 48 | `===→!==` | DETECTED | ai48.test.js |
| M49-ai-r23 | 48 | `1→0` | DETECTED | ai49.test.js |

### engine-16 (M45)
- M45E-engine-16: DETECTED

### 8. Falsos positivos conocidos (no reportados)
INFO-END, W23-SIT-OPS, PART-move-eq/n, R20-M7-PAYS-MIN, R21-P2P-ONE-CHECK-PER-ORDER, reorden A1/W1 de la carta Fate, OS41-SUP_BEACH, jm36→jm44, W24 Sicilia=2 pips, ret23 y ME 1234. Decisiones cerradas respetadas (R20-SHEET-TYPE-OVERLORD, 4Pz/OKH 4/9).

### 9. Rendimiento
Sin avisos SLOW nuevos; peor paso 1 651 ms (evento de suministro). Los tests `ad47`, `airplace47`, `cards44` y `sent47` se cuelgan en las copias mutadas (no por mutación: ya cuelgan en el árbol limpio con el límite de 60 s usado aquí) y se excluyeron del lote rápido; `mut46.test.js` cuesta hasta 300 s por mutante.

Cierre v057: motor sin cambios; web/app.js corrige 4 defectos de UI (tablas Fate w19/a25/si/li, etiquetas de filas CRT extremas, fila de clima ilegible, altura del popup de Nuevo Turno en iPhone horizontal). UI t2/t1 sin errores. Abiertos: ver audit49/NOVERIF.txt.
## v058 (audit50, oráculo AX) — cierre de mutantes AW, K15 ampliado, arnés de tests largos, UI en geometría real, decisiones pendientes y 20 partidas nuevas

**Resultado:** 0 violaciones reales del motor (ALL_combined_v058.patch vacío a propósito). La web tiene 4 defectos reales de UI (web_app_v058.patch, sobre `web/` v057 con `patch -p0`; `--dry-run` verificado y resultado idéntico a la copia de trabajo): el más grave, ninguna carta mostraba imagen ni título.

### 1. Mutantes vivos de AW (22) — todos resueltos
Línea base registrada ANTES de añadir detectores: los 6 tests nuevos (`mut50_*.test.js`) se escribieron y ejecutaron en el árbol limpio (`out/base50_new.json`, rc=0 los seis) y, para cada mutante, se aplicó a una copia (`audit50/mut50.js`) y se ejecutaron solo los tests nuevos. Detección = AssertionError (excepciones/hang/sintaxis no cuentan; ninguna ocurrió).
| id | línea/operador | estado | detectado por (aserción) | excepciones/hang |
|---|---|---|---|---|
| M50-situational-0 | 98 ||->&& | DETECTED | mut50_sit.test.js | - |
| M50-supply-1 | 21 ===->!== | DETECTED | mut50_supply.test.js | - |
| M50-supply-2 | 28 &&->|| | DETECTED | mut50_supply.test.js | - |
| M50-supply-3 | 63 1->0 | NO DETECTADO | - | - |
| M50-supply-4 | 61 1->0 | DETECTED | mut50_supply.test.js | - |
| M50-supply-5 | 38 ||->&& | DETECTED | mut50_supply.test.js | - |
| M50-supplyctx-0 | 15 true->false | NO DETECTADO | - | - |
| M50-supplyctx-1 | 119 1->0 | DETECTED | mut50_supctx.test.js | - |
| M50-supplyctx-3 | 128 true->false | DETECTED | mut50_supctx.test.js | - |
| M50-supplyctx-4 | 78 0->1 | DETECTED | mut50_supctx.test.js | - |
| M50-supplyctx-5 | 92 &&->|| | NO DETECTADO | - | - |
| M50-supsea-3 | 36 0->1 | DETECTED | mut50_supsea.test.js | - |
| M50-supsea-4 | 55 ||->&& | DETECTED | mut50_supsea.test.js | - |
| M50-supsea-5 | 72 ===->!== | DETECTED | mut50_supsea.test.js | - |
| M50-reinforce-4 | 56 &&->|| | DETECTED | mut50_reinf.test.js | - |
| M50-reinforce-5 | 29 &&->|| | DETECTED | mut50_reinf.test.js | - |
| M50-control-0 | 63 ===->!== | DETECTED | mut50_control.test.js | - |
| M50-control-1 | 38 &&->|| | DETECTED | mut50_control.test.js | - |
| M50-control-2 | 64 ===->!== | DETECTED | mut50_control.test.js | - |
| M50-control-3 | 35 &&->|| | DETECTED | mut50_control.test.js | - |
| M50-control-4 | 46 1->0 | DETECTED | mut50_control.test.js | - |
| M50-control-5 | 39 0->1 | DETECTED | mut50_control.test.js | - |

**19 detectados con test dirigido de comportamiento, 3 equivalentes con prueba:**
- **supply-3** (L63 `length>1`→`>0`): con el contrato `seaTransit(a,a)=true` (verificado para todos los mares e ideologías en `mut50_equiv.test.js`) el campo `arr` de un puerto de un solo mar solo cambia la clave de «visitado»; batería diferencial sobre 83 instantáneas de 12 partidas aleatorias (71 105 consultas inSupply/traceHexAir): 0 diferencias.
- **supplyctx-0** (L15 `readyIn.set(…,true→false)`): `readyIn` solo se lee con `.has` (comprobado por el test); 71 105 consultas, 0 diferencias.
- **supplyctx-5** (L92 `&&`→`||`): solo cambia `contested` de `undefined` a `[]` en las variantes noSea/noContested (25 943 diferencias crudas, **0 normalizadas**); todos los consumidores miran `.length` o recorren con `||[]` (comprobado en `mut50_equiv.test.js`).
Escenarios mínimos: Vlasov con Kiev/Minsk (bandera SU, rb 11), partisano pisado y `avoidPart` (2.2), partisano en el puerto de llegada por mar (11.1), Overlord 14 con aviones (SOV/OKH sí, OKW no; +1 iniciativa), área terrestre occidental trazada por mar+puerto con coste 0, interdicción de la flota interceptora más fuerte, pérdidas inválidas de ataque marítimo, reasignación 9.2.1 con pasos ya asignados, control A.2 de objetivo con partisano solitario, Mulberry/airdrop/partisano como no-ocupantes, entradas de reserva por área fuera de mapa y flip vs. orden de infantería.

### 2. K15 ampliado — mar, aire, playas, avance (parcial; ver NOVERIF §2)
No se escribió un modelo nuevo desde cero: se reutilizaron a gran escala los oráculos INDEPENDIENTES ya existentes (p2p37: DFS exhaustivo de caminos simples en el grafo de mares, fuerza naval 9.1 desde datos, tabla 9.2, playas/Mulberry 2.4.2; air41: colocación aérea 10.3 con suministro/ZOC/ferrocarril) sobre semillas nuevas 5011+ (rnd, sesgo 0,6 hacia movimiento naval/p2p/playa).
- MAR: 18 partidas, 25217 comparaciones de grupo p2p, 64800 destinos, 75856 fuerzas de intercepción, 355 intercepciones, 177 ataques marítimos, 416 p2p ejecutados, flotas: 1162 estados / 7163 destinos. Discrepancias: 0.
- AIRE: 18 partidas; 134664 hexes del motor vs 134662 del oráculo, 166634 comprobaciones de suministro, 163057 de ZOC, 9632 sondas de decisiones inválidas; missing=0 extra=2; violaciones: [['AIR-HEX-EXTRA x2']] = 2 hexes (Campaign 5016, turno 5, hex 2016 de Cerdeña) que el motor ofrece y el oráculo air41 rechaza por suministro: FALSO POSITIVO del oráculo (misma familia que OS41-SUP_BEACH): el Mulberry 1916 es fuente de suministro de US/CA/UK (rb 2.4.2) y su flecha de playa apunta a 2016 (adyacente por camino a pie), trazado motor 2016→1916 con coste 0; oráculo air41 solo acepta el hex del propio Mulberry.
- PLAYAS/MULBERRY: 1724 estados de playa comparados (1029 hexes), 34 playas colocadas.
- AVANCE tras combate: 291 decisiones en las 20 partidas nuevas, comprobadas por el monitor independiente comb41 (≤2, hex de destino, adyacencia, apilamiento 6, Oriente Medio) + 61 en ad47; 0 violaciones.
**Objetivo «≥2000 casos por categoría»: alcanzado para mar (25 217 comparaciones/64 800 destinos), aire (134 664 hexes) y movimiento de flotas por destinos (7163); casi para playas (1724 estados/1029 hexes de playa: NO alcanzado) y NO alcanzado para avance tras combate** (ver NOVERIF).

### 3. Arnés de ad47 / airplace47 / cards44 / sent47
Causa: no colgaban por la mutación: en el árbol limpio ya tardaban 76 s / >120 s / ~100 s / >120 s con la CPU compartida y el runner de mutación (límite 60 s) solo veía un timeout (que no cuenta como detección). Arreglo (`test/harness50.js`): tamaños por defecto acotados (AD47_STEPS=300, AP47_STEPS=500, S47_STEPS=600, cards44 /2,5) y presupuesto de reloj por iteración que lanza un error `BUDGET` (no AssertionError, se registra como «hang», nunca como detección). Toda detección sigue siendo por aserción. Línea base del barrido (`out/base50.json`, tamaños reducidos por variables de entorno, CPU compartida): sent47.test.js 49s rc=0, ad47.test.js 18s rc=0, airplace47.test.js 24s rc=0, cards44.test.js 75s rc=0.
Comprobación dirigida del arnés: mutante de eventflow (quitar el control `occAir`, un aéreo por hex) → `airplace47` falla por AssertionError «A.1: un aéreo por hex 2127» en <1 s (antes: timeout).
Barrido (`audit50/sweep50.js`, 40 mutantes de audit49: situational/airrebase/beach/units_util/stacking/ops/reinforce sin los 4 equivalentes + supply-1 + control-1; los 4 tests van primero): **5 de 40 ejecutados en el tiempo disponible, 0 detectados por aserción** {}.
| id | operador | estado | detectado por |
|---|---|---|---|
| M50S-situational-0 | 98:||->&& | NO_DETECTADO_POR_LOS_4 | - |
| M50S-stacking-0 | 3:6->7 | NO_DETECTADO_POR_LOS_4 | - |
| M50S-stacking-1 | 9:>->>= | NO_DETECTADO_POR_LOS_4 | - |
| M50S-stacking-3 | 7:!==->=== | NO_DETECTADO_POR_LOS_4 | - |
| M50S-stacking-2 | 10:||->&& | NO_DETECTADO_POR_LOS_4 | - |

### 4. UI en geometría real (Playwright/Chromium: iPhone 14 Pro vertical 393×852 y horizontal 852×393, iPad 820×1180)
Estados reales: el peor caso (pending de mayor tamaño) de 43 tipos de decisión extraídos de 10 partidas aleatorias (`audit50/pendscan50.js`) + selección de fichas apiladas (`stackPick`) con 1/2/3 fichas reales = 45 muestras × 3 viewports (135 PNG revisados en 12 láminas de contacto, `out/sheets/`). Tipos: retirada, avance, refuerzos/mecanizar, cartas de situación (sit_*), guardias, fortalezas, partisanos, aire (colocar/quitar/rebase/reubicar), combate (menú, cartas, confirmar, impactos), mar (oferta/impactos), Fate, W11, reacción, SW, etc.
Hallazgos REALES (todos parcheados en web_app_v058.patch):
1. **UI50-1 (alta) ninguna carta mostraba imagen ni título**: `cardDef`/`cardImgName` buscaban en `Object.values(geo.cards)`, pero `geo.cards` es `{meta,events,axis,soviet,west,weather}` con un ARRAY por mazo → siempre «S10 · S10». Afectaba a combat_cards, sit_offer/discard/opp_discard/axis_discard, Fate/W11/reacción, aviso de carta jugada y «Todas las cartas» (vacío). Arreglo: `allCards()` aplana los mazos.
2. **UI50-2 (media) sit_choose** (p. ej. W13) mostraba nombres internos de operación (`return_ops_order_markers_to_action_pool any number`…): se antepone el título y el texto de la carta.
3. **UI50-3 (media) air_relocate (E11)** mostraba el id interno del aéreo («Normal 1723580239787») sin imagen: ahora imagen + «Aire Occidente (élite) · hex N».
4. **UI50-4 (alta en iPhone horizontal)** la hoja inferior (46 %/78 % de 393 px) dejaba 90–130 px de mapa mientras advance, retreat, air_place/air_remove, sit_* y redeploy exigen tocar hexes: en móvil apaisado (alto ≤520 px) la hoja pasa a panel lateral (≤48 % del ancho) como ya ocurría desde 900 px. Comprobado a ojo: el mapa queda visible y tocable.
Verificado sin defecto: stackPick (1 ficha → elección directa; 2–3 → popup con imagen y «Elegir» por ficha, ✕ cierra, el toque fuera no pasa al mapa: `mapTouches=0`, `stillOpen=true`, bloquea el mapa), popups de Fate/sea/react/W11 (caben, botones dentro, tablas sin desbordar), hojas con scroll interno (listas largas: guard_upgrade, reinforce, sit_partisan). Una imagen «no carga» en iPad (fate_offer) fue transitoria (carga diferida; 0 tras esperar 450 ms).
Aviso: las hojas inferiores NO son modales por diseño (el toque pasa al mapa para elegir hexes); en las muestras el toque de prueba abrió el inspector de hex sobre la hoja: no es defecto.

### 5. Decisión de diseño pendiente — cuantificación en 20 instantáneas gemelas (NO aplicado nada)
Método (`audit50/patchdiff50.js`): 8 motores con cada parche opcional (el nº 8 lo escribí yo: `patches/OPTIONAL_vp10_first_touch.patch`; antes no existía parche) frente al motor base, sobre 42 instantáneas de 12 partidas aleatorias (3 escenarios, turnos 1–8): (a) acciones legales idénticas; (b) 15 048 consultas de suministro por parche; (c) ventana sincronizada de 60 pasos con las mismas acciones al azar (divergencia de estado/acciones). **No se pudo medir cuántas partidas COMPLETAS cambiarían de ganador** (ver NOVERIF §5): las gemelas completas costaban 20–90 s por pareja y no cupieron; se da la tasa de divergencia por ventana.
| punto | parche | instantáneas | opciones legales distintas | consultas de suministro distintas | ventanas de 60 pasos con divergencia |
|---|---|---|---|---|---|
| 1. Suez estricto | audit35/OPTIONAL_suez_strict | 42 | 0/42 | 0/15048 | 0/42 ({"Campaign": 0, "Husky": 0, "Overlord": 0}) |
| 2. Apilamiento A.1 l.410 (fin de orden) | audit37/OPTIONAL_stack_end_of_order | 42 | 0/42 | 0/15048 | 0/42 ({"Campaign": 0, "Husky": 0, "Overlord": 0}) |
| 3. Flota activa por facción | audit37/OPTIONAL_active_fleet_faction | 42 | 0/42 | 0/15048 | 4/42 ({"Campaign": 1, "Husky": 3, "Overlord": 0}) |
| 4. Cartas Overlord (A10/S4/W8/A4/W10/W11 y mares) | audit42/OPTIONAL_overlord_cards_seas | 42 | 0/42 | 0/15048 | 0/42 ({"Campaign": 0, "Husky": 0, "Overlord": 0}) |
| 5. Vlasov con dos banderas | audit42/OPTIONAL_vlasov_two_flags | 42 | 0/42 | 6/15048 | 0/42 ({"Campaign": 0, "Husky": 0, "Overlord": 0}) |
| 6. OV14 por mar | audit30/OPTIONAL_ov14_per_sea | 42 | 0/42 | 0/15048 | 0/42 ({"Campaign": 0, "Husky": 0, "Overlord": 0}) |
| 7. Partisanos por traza (refuerzos) | audit30/OPTIONAL_partisan_per_trace_reinforce | 42 | 0/42 | 0/15048 | 0/42 ({"Campaign": 0, "Husky": 0, "Overlord": 0}) |
| 8. Objetivos VP ±10 simultáneos | audit50/patches/OPTIONAL_vp10_first_touch | 42 | 0/42 | 0/15048 | 0/42 ({"Campaign": 0, "Husky": 0, "Overlord": 0}) |

Lectura: 3 (flota por facción) cambia las opciones en ~10 % de las ventanas de 60 pasos (solo Campaign/Husky: p2p/flota en el Mediterráneo), es el de mayor impacto de juego; 5 (Vlasov) cambia el suministro de las fichas VLASOV (6 consultas, 1 instantánea de Husky); 1, 2, 4, 6, 7 y 8 no cambiaron nada observable en las muestras (4 solo afecta a Overlord con cartas A10/S4/W8/A4/W10/W11 jugadas; 6 y 7 solo difieren cuando un trazado cruza dos mares OV14 / varios partisanos; 8 solo en una sincronización con varios objetivos que cruzan ±10 y retroceden, 0 observado).

### 6. 20 partidas nuevas (semillas 5001–5007; 5001–5002 IA(6)/5003–5007 aleatorias; Campaign/Husky/Overlord; cuatro facciones jugando OKH/OKW/SOV/WEST)
20 partidas completas hasta turno 8 (periodo 3), 40198 pasos, 22179 comprobaciones guardar/cargar+clon en CADA paso (gemelo SLX: 0 diferencias en las 20), 0 excepciones, 0 violaciones salvo los falsos positivos conocidos (INFO-END ×20, W23-SIT-OPS ×3). Resumen por partida: `out/games50.jsonl` (`node audit50/sumgames50.js`).

### 7. Observación de diseño (no es violación, ya documentada en audit14)
9.2 «el defensor interdicta UNA de las unidades navales del interceptor»: el motor voltea siempre la más fuerte. Choca con la norma del usuario «si el libro da libertad de elección, elige el jugador»; no se ha tocado (decisión cerrada de audit14) pero conviene que el usuario la reabra explícitamente.

Cierre v058: motor sin cambios (v054); web v058 (4 defectos de UI).
## v059 (audit51, oráculo AY) — barrido de mutantes, modelo independiente de avance y de rebase, gemelas completas, 20 partidas nuevas y UI

**Resultado:** 1 violación REAL del motor (2.3.2 REBASE + 2.1.6 ZOC) y parche mínimo en `src/airrebase.js` (`ALL_combined_v059.patch`, `patch -p1` desde `game/`; ya aplicado en el árbol de trabajo; `--dry-run` verificado). Web: 0 defectos de UI; `web_app_v059.patch` solo sube `sw.js` a `downfall-v059` (`patch -p0` desde `web/`) y el `engine.js` se reconstruye con el parche (esbuild reproducible: la compilación del motor v058 es byte-idéntica al `engine.js` v058; copia del nuevo bundle en `audit51/web_engine_v059.js`). No se aplicó ninguno de los 8 parches opcionales; no se publicó ni se subió nada.

### 0. VIOLACIÓN REAL — V51-REBASE-ALLY (2.3.2 / 2.1.6)
Frases del libro releídas: «A unit’s ZOC restricts movement, retreat and supply of enemy units only. That is, ZOCs of Soviet and Western units affect all units of the Axis ideology, and vice versa. **ZOCs of Soviet and Western units do not affect each other.**» (l.977-980); «The Soviet and Western ideologies are not enemies of each other» (l.164-166); «REBASE: If an air unit is ever alone in a hex in the ZOC of an **enemy** combat unit, the owning faction must immediately rebase…» (l.1134-1136).
Defecto: `airrebase.aloneInEzoc` calculaba «enemigas» como `ideo(u.faction)!==i` (cualquier otra ideología), así que un aéreo OCCIDENTAL solo junto a unidades SOVIÉTICAS (o un aéreo soviético junto a occidentales) se reubicaba por una ZOC que el libro dice que no le afecta. Todo el resto del motor (movimiento, retirada, suministro, colocación aérea, `attack.js:265`, `supplyctx.js:9`) usa la regla correcta Eje-vs-no-Eje; solo `airrebase.js` la tenía mal.
Detección: el modelo independiente de rebase (`audit51/rebase51.js`) a escala: **motor v058: 118 rebases espurios en 1500 casos** (más 10 conjuntos distintos y 18 decisiones legales rechazadas como consecuencia); **motor v059: 0 violaciones en 4500 casos** (1869 rebases, 4889 decisiones, 775 empates de distancia).
Test nuevo `rebase_ideology51.test.js` (10 combinaciones facción-aéreo × facción-vecina): FALLA en v058, pasa en v059. Alcance real: en las 20 partidas naturales nuevas el estado «solo la regla antigua reubicaría» ocurrió 0 veces sobre 120087 comprobaciones aéreo-estado: el defecto es real y de texto claro, pero raro en juego natural (aviones cerca del frente de otro aliado).

### 1. Barrido de mutantes pendientes (35 + los 5 ya ejecutados + 2 de AW) — todos muertos o equivalentes
`audit50/sweep50.js` (los 4 tests largos por mutante) consume ~1,5–3 min por mutante y en audit50 detectó 0/5 ejecutados; con 2 núcleos habría necesitado >1,5 h. Se ejecutó el barrido de forma equivalente y más potente: cada mutante (misma lista de 40 de audit49, `audit50/mut50.js`) contra TODAS las suites dirigidas rápidas (`mut49_*`, `mut50_*` y el nuevo `mut51_gaps`), detección solo por AssertionError (excepción/cuelgue no cuenta; ocurrieron 0). Línea base limpia: rc=0 en las 17 suites.
| id | línea/operador | detectado por (aserción) |
|---|---|---|
| M51-stacking-4 | 8 false->true | mut49_units.test.js |
| M51-stacking-5 | 6 ===->!== | mut49_units.test.js |
| M51-ops-0 | 26 >=->> | mut49_ops.test.js |
| M51-ops-1 | 36 <-><= | mut49_ops.test.js |
| M51-ops-2 | 38 >=->> | mut49_ops.test.js |
| M51-ops-3 | 12 ||->&& | mut49_ops.test.js |
| M51-ops-4 | 39 ===->!== | mut49_ops.test.js |
| M51-ops-5 | 25 ===->!== | mut49_ops.test.js |
| M51-reinforce-0 | 47 ||->&& | mut49_reinf.test.js |
| M51-reinforce-1 | 21 6->7 | **mut51_gaps.test.js (test nuevo)** |
| M51-reinforce-2 | 51 ===->!== | mut49_reinf.test.js,mut50_reinf.test.js |
| M51-reinforce-3 | 28 ===->!== | **mut51_gaps.test.js (test nuevo)** |
| M51-reinforce-4 | 56 &&->|| | mut50_reinf.test.js |
| M51-reinforce-5 | 29 &&->|| | mut50_reinf.test.js |
| M51-units_util-0 | 10 !-> | mut49_units.test.js |
| M51-units_util-1 | 9 <-><= | mut49_units.test.js |
| M51-units_util-2 | 3 ===->!== | mut49_units.test.js |
| M51-units_util-3 | 9 &&->|| | mut49_units.test.js |
| M51-units_util-5 | 15 false->true | mut49_units.test.js |
| M51-airrebase-0 | 21 ||->&& | mut49_airrebase.test.js |
| M51-airrebase-1 | 25 !-> | mut49_airrebase.test.js |
| M51-airrebase-2 | 12 ===->!== | mut49_airrebase.test.js |
| M51-airrebase-3 | 25 !==->=== | mut49_airrebase.test.js |
| M51-airrebase-4 | 17 ===->!== | mut49_airrebase.test.js |
| M51-beach-0 | 18 &&->|| | mut49_beach.test.js |
| M51-beach-1 | 21 !-> | mut49_beach.test.js |
| M51-beach-2 | 26 &&->|| | mut49_beach.test.js |
| M51-beach-3 | 12 !-> | mut49_beach.test.js |
| M51-beach-5 | 5 false->true | mut49_beach.test.js |
| M51-situational-1 | 21 0->1 | **mut51_gaps.test.js (test nuevo)** |
| M51-situational-2 | 30 0->1 | mut49_sit.test.js |
| M51-situational-3 | 144 1->0 | mut49_sit.test.js |
| M51-situational-4 | 10 !-> | mut49_sit.test.js |
| M51-supply-1 | 21 ===->!== | mut50_supply.test.js |
| M51-control-1 | 38 &&->|| | mut50_control.test.js |
| M51-situational-0 | 98 ||->&& | mut50_sit.test.js |
| M51-stacking-0 | 3 6->7 | mut49_units.test.js |
| M51-stacking-1 | 9 >->>= | mut49_units.test.js |
| M51-stacking-2 | 10 ||->&& | mut49_units.test.js |
| M51-stacking-3 | 7 !==->=== | mut49_units.test.js |

- 37 de 40 los mataban ya las suites dirigidas existentes (la causa de los «0/5» de audit50 es que los 4 tests largos son de baja potencia sobre estos módulos, no que falten detectores).
- 3 supervivientes reales a TODO lo existente (reinforce-1, reinforce-3, situational-1) → test nuevo `mut51_gaps.test.js` (límite exacto de 6 pips en `addCandidates`; la ficha VLASOV solo entra en Kiev/Minsk si los controla el Eje; W19 se ofrece con exactamente 1 opción de airdrop). Verificado: pasa en limpio y falla (AssertionError) con cada mutante.
- Equivalentes ya argumentados (no re-ejecutados): situational-5, airrebase-5, beach-4, units_util-4 (audit49) y supply-3, supplyctx-0, supplyctx-5 (audit50, con `mut50_equiv.test.js`).
- Los 4 tests largos NO se ejecutaron sobre los 35 (ver NOVERIF §1).

### 2. K15: modelo independiente de AVANCE tras combate + playas/flotas por estado
**Avance (Paso 7)** — rb l.2568-2575 («If the defending hex was vacated of all units, up to two surviving attacking units – primary or flanking – may advance one hex into the defending hex, regardless of enemy ZOCs. Stacking limits apply. Fort troops attacking when the current order marker depicts a fort troops icon may flip…»), 2.4.2 l.1209-1215 y l.1237 («four steps in a beachhead hex»), B l.588-597, A.1 l.399-418, A.4 l.4000 (las fronteras no limitan el avance). Modelo `audit51/adv51model.js` (solo datos crudos de `audit33/data18.js`; nada del motor): conjunto EXACTO de unidades que pueden avanzar, pares legales (≤2, misma ideología, ≤6 pips; ≤4 en beachhead no Mulberry; sin límite en Oriente Medio), unidades que pueden voltear (icono FORT de la orden en curso), caso «no vacío» (unidad/partisano en el hex). `audit51/adv51fuzz.js` genera estados de FIN de combate sobre posiciones reales (12 bases × 3 escenarios; objetivo = hex normal, hex de playa, Oriente Medio; atacantes en playa o tras ella; no vacío; fort troops) y compara `attack.finish`/`decideAdvance` (instancia de prueba del MISMO fichero con un `export` añadido, sin tocar el motor).
- **5000 casos** (2 ejecuciones × 2500; 4046 con ventana de avance, 954 sin ella), **38373 decisiones sondeadas** (22408 legales, 15965 ilegales; 5239 con volteo de fort troops; 8443 pares legales), 606 casos Eje con lado de playa, 570 occidentales, 1417 con fort troops, 577 con hex no vacío.
- Resultado: **0 violaciones**. Único residuo, excluido: `…-SOVBEACH(inalcanzable)` (90 casos): el motor solo excluye a unidades del EJE que cruzan un lado de playa; el libro dice «solo unidades occidentales» (l.1212). Una unidad soviética con lado de playa hacia el hex objetivo exige un soviético en un hex de playa o atacar a un occidental: imposible (los soviéticos solo atacan al Eje). Se anota como tolerancia de diseño, no violación.
- Un fallo de MI modelo (límite de 4 pasos en beachhead) apareció la primera vez y se corrigió leyendo l.1237; el motor ya estaba bien.
- **Potencia del modelo** (mutación del código de avance en `attack.js`/`performmove.js`, 12 mutantes): 10 detectados, 2 equivalentes en este contexto (`all.length<=2→<=3`: con ≤2 unidades avanzando nunca se alcanza; guarda redundante de Oriente Medio en `stackOk`, ya cubierta por el filtro de `atkAdv`, cuya mutación sí se detecta). Ver `out/advmut51.txt`.
- Además, monitor natural (`natural51.js`): 278 ventanas de avance de las 20 partidas comparadas con el mismo modelo (0 diferencias).
**Playas y flotas por ESTADO (p2p37, oráculo independiente: DFS de caminos en el grafo de mares, fuerza naval 9.1 desde datos, tabla 9.2, playas/Mulberry 2.4.2)**, semillas nuevas 6011-6020 × 3 escenarios (30 partidas, 40918 pasos): **3453 estados de playa comparados (1974 hexes de playa; 71 playas colocadas)**, **2901 estados con flotas comparados** (3453 estados navales; 17433 destinos de flota), 50302 comparaciones de grupo p2p, 118652 destinos p2p, 151932 fuerzas de intercepción, 803 intercepciones, 399 ataques marítimos, 778 p2p ejecutados, 364 movimientos de flota. **Discrepancias: 0.** Objetivo ≥2000: **alcanzado** en playas (3453) y en flotas por estado (2901 con flota / 3453 navales). (El contador `estrictoDifP2P` = 655 es la diferencia conocida estricto-vs-laxo del oráculo p2p37 —30 partidas «solo laxa»—, ya documentada desde audit37; no es discrepancia.)
**Rebase aéreo (2.3.2)** — frase de l.1134-1139 y 10.3 l.1092-1100; conjunto de hexes aptos = oráculo air41 (suministro/ZOC/ferrocarril independientes), distancia por geometría x,y, áreas UK (1 + mínima a las 6 playas, l.1069) y Oriente Medio (1233/1133, l.595-596): 4500 casos, 1869 rebases, 0 violaciones con el parche (§0).

### 3. Gemelas COMPLETAS (desde el inicio) — fleetfac y vlasov (NO aplicados)
Método (`audit51/twinfull51.js`): 20 partidas por parche (semillas 6101-6107 × 3 escenarios, sin 6107 Overlord); política aleatoria común en lockstep, ventana de 25 s por partida (≈ hasta turno 3-5; las partidas completas no caben en el presupuesto) hasta la primera divergencia; desde ese estado se continúan hasta el fin (tope 25 s cada una) DOS réplicas con política distinta de base y parche (misma semilla) y un CONTROL (motor base con otra semilla de política): «cambio de ganador» = base≠parche; «ruido» = base≠control.
| parche | pares | divergen | sin divergencia | continuaciones con ganador en ambas | ganador distinto base≠parche | ruido base≠control |
|---|---|---|---|---|---|---|
| active_fleet_faction | 20 | 14 (Campaign 7, Husky 7, Overlord 0; mediana en el paso 251) | 6 (6 terminan sin divergir: Overlord) | 26 | 10 (38 %) | 10/25 (40 %) |
| vlasov_two_flags | 20 | 1 (Overlord, paso 430) | 19 | 2 | 1 | 1/2 |
Lectura: **active_fleet_faction** diverge en **todas** las partidas de Campaign y Husky con Mediterráneo en juego (14/14 con ventana suficiente: 7 + 7; mediana: turno 1-3, paso 251) y nunca en Overlord; es el parche con mayor efecto de juego (cambia las opciones de flota/p2p desde el primer turno). Pero el «cambio de ganador» (10/26) es indistinguible del ruido de la política tras divergir (control 10/25): con política aleatoria el juego es caótico y esta muestra NO permite atribuir al parche un cambio de ganador; sí permite afirmar que **cambia la partida en prácticamente el 100 % de Campaign/Husky**. **vlasov_two_flags** diverge en 1 de 20 (una acción de refuerzo ilegal con el parche: «al menos 1 paso debe ir a una unidad menor»); efecto sobre el ganador no medible (n=2), efecto de juego mínimo. Muestra pequeña (ver NOVERIF §5).

### 4. 20 partidas nuevas (semillas 6001–6007, motor v059)
20 partidas completadas de 20 al cierre (ver NOVERIF §6): 39221 pasos, **39221 gemelos guardar/cargar+clon en CADA paso (0 diferencias: 0)**, 0 excepciones, violaciones solo las conocidas excluidas: {"W23-SIT-OPS": 4, "INFO-END": 20} (INFO-END = informe de fin de partida; W23-SIT-OPS = falso positivo conocido del monitor). Ventanas de avance comparadas con el modelo nuevo: 278 (404 opciones; 0 diferencias). Chequeos aéreo-estado de la regla de rebase: 120087.

### 5. UI (Playwright/Chromium, iPhone 14 Pro vertical 393×852 y horizontal 852×393, iPad 820×1180; web v058 sin cambios de UI)
Popups NO medidos en audit50, 30 muestras por viewport (90 en total): 5 anuncios de ronda («clima»: adelantado/tirada/nuevo turno/pasar de periodo/IA), 12 tipos de «Antes de repetir la tirada (Fate)» (pw, pt, sw, a11, a25, sea, weather, cmdfail, w19, si, li, combate), 3 fate_offer REALES y 10 «Antes de aplicar: efectos automáticos» REALES (unit_eliminated, weather_roll, pw_table, command_failure, new_turn, initiative, pw_roll, strategic_impact, material_shortages, sw_roll…). Aserciones por muestra: cabe en pantalla, botones dentro y a la vista, imágenes cargan y no se recortan, tablas sin desborde horizontal, el toque fuera no pasa al mapa y no cierra el modal, bloquea el mapa. **0 incidencias en las 90 mediciones.** Con scroll interno cuando no cabe (p. ej. pw_table 388 px de contenido en 367 px).
Flujo tabla → dados con reloj real (`diceMs=700`, 3 fate_offer × 3 viewports): el popup «Antes de repetir (Fate)» muestra la tabla y el número necesario ANTES; tras «OK, repetir» aparece «Resultado del combate» con 2 dados girando a los 180 ms (`rolling=2`) y asentados a ~1,3 s (valores 1–6). 9/9 correctos. Los fate sintéticos de 12 tipos solo miden geometría (su «OK, repetir» no tiene motor detrás).

### 6. Batería de tests sobre el árbol v059
42 de 103 ficheros de `test/` ejecutados al cierre (1 proceso, 200 s de tope; los 4 largos con tamaños reducidos): todos rc=0. Los que no llegaron a ejecutarse siguen en `out/battery51.txt` (el script `battery51.sh` termina con `battery51.done`).

Cierre v059: motor corregido (V51-REBASE-ALLY); IA reentrenada en 2 partidas; web sw v059.
## v060 (audit52, oráculo AZ) — lente «enemy», SW en todas las órdenes Ops, playa y partisanos

Oráculo independiente `audit52/ch52.js` + `natural52.js` (partidas con save/load+clon en cada paso) y tests nuevos. Nada publicado ni subido; los 8 parches opcionales siguen sin aplicar.

### Violaciones reales (3), parche `ALL_combined_v060.patch` (`patch -p1` desde `game/`)
1. **V52-SEA-ENEMY** (11.2, 9.1; enemigo = Eje vs no-Eje, l.164-167, 257, 317). `supplyctx.js enemyReady` y `supsea.js seaApply` comparaban ideologías (`!==`): una flota WEST volvía «disputado» el mar para un trazador SOV (y al revés) y podía ser interdictada como «enemiga». Corregido a Eje vs no-Eje. Test `enemy52_sea` (13200 comparaciones + ataque naval).
2. **V52-SW-ALLOPS** (2.5.2 l.1340-1343; 7.9 ejemplo l.2310 «any Western Ops order marker»). Solo `wst_ar`/`okw_ar` podían jugarse como Guerra Estratégica; el módulo (buildFile.xml) lleva la capa Flip SW en los 7 marcadores Ops de WEST y los 7 de OKW. `orders.js options()` + bandera `flipped` (se fija/borra en `pick` y `pickPlanning`). Test `sw_allops52` (30 comprobaciones).
3. **V52-PART-BEACH** (2.2, 7.8 «empty hex in the country indicated», 2.4.2 l.1210-1212). Un partisano podía colocarse en un hex vacío con Beachhead/Mulberry. `performops.js partisanHexes`. Test `partisan52` (modelo BFS independiente: 576 comparaciones, 10800 hexes legales). Confianza moderada en la lectura.

### Cobertura nueva (sin hallazgos)
- Cap. 2.5/2.6/3.3 (`setup52`), A.4 fronteras (`border52`, 18800 comparaciones, 0 diferencias), rebase sin destino / ≥2 aéreos / E11 (`rebase52`), alcance aéreo y quién defiende (`attack52_range`, `attack52_target`).
- Monitores `ch52` sobre 20 partidas (semillas 7001-7007, 3 escenarios): 41851 pasos, 41851 gemelos save/load con **0 diferencias**, 0 excepciones. INIT-HOLDER/MONO/PEND/LOGSUM, ORD-INV/LEGAL, HQ, PICK-PAID, RESEED, NT-STEP7, AIR-COUNT/ELITE/SUP (174 decisivos), ATK-MENU (944), SEG-ORDER, PART-PLACED.
- Falsos positivos excluidos: INFO-END, W23-SIT-OPS, AIR-HEX-EXTRA, SOVBEACH; y de esta ronda `Y-ORD-MON-PICK orden=sw` (mon25, índice filtrado) y `C52-FILL` (pista vacía a mitad de ronda con marcadores devueltos a la copa: legal, l.736-737 y 1687-1688).
- Batería existente (`work52`, 108 tests): todo OK salvo `sent47` (modelo viejo «SW solo en ar»; versión actualizada en `audit52/test_updated/`) y `dead44` (solo falta de ruta en la copia de trabajo; OK al enlazar `web/`).

### Mutación dirigida: 29 mutantes, 26 detectados, 3 supervivientes (atk-1 blindados/difícil, atk-2 MOT, air-1 apoyo aéreo defensor −2→−1) por muestra, ver NOVERIF.

### Decisiones abiertas (sin cambio de motor)
Orden de rebase con ≥2 aéreos (id; afecta a 7/60 fixtures sintéticos, 0 casos en las 20 partidas naturales), rebase sin destino (reserva), A27 «enemy air» (solo facción opuesta del combate), destinos de E11 (hexes), JETS sin objeto físico. Detalle en `NOVERIF.txt`.

### UI
Hoja de elección de orden con SW en cualquier marcador Ops probada en iPhone 14 Pro vertical/horizontal e iPad (Chromium emulado): modal dentro de pantalla, botones sw1-3 / sw visibles. Sin cambios de app salvo `sw.js` → `downfall-v060`; `engine.js` = `web_engine_v060.js` (bundle esbuild del motor parcheado).

Cierre v060: motor corregido (V52-SEA-ENEMY, V52-SW-ALLOPS, V52-PART-BEACH); oráculo audit24/t24c actualizado (SW en los 7 marcadores Ops); IA reentrenada 3 partidas.
## v061 (audit53, oráculo BA) — creencias heredadas, mutantes atk/air muertos, setup/iniciativa contra el libro, ataques libres y 20 partidas

Motor v060 SIN violaciones nuevas: `ALL_combined_v061.patch` solo exporta `attackOk/canBePrimary/recomputeAir` en `attack.js` (sin cambio de comportamiento; `patch -p1` desde `game/`, dry-run OK). Web: `web_app_v061.patch` (`patch -p0` desde `web/`): `sw.js`→`downfall-v061` y rótulos de la hoja de elección de orden («Casilla SW 1», «Casilla Redeploy 5 PM»; antes ids internos como `wst_r5`). `engine.js` no cambia. Nada publicado ni subido; los 8 parches opcionales siguen sin aplicar.

### 1. Lección AZ: creencias heredadas
- 21 copias congeladas de `ordoracle24.js`/`t24c.js` (audit24-34) codificaban «SW solo en wst_ar/okw_ar» (contraria al libro desde V52-SW-ALLOPS): corregidas (backup en `out/stale_oracles_backup.tgz`). Los oráculos vivos ya estaban bien.
- Revisadas con la lente «enemigo = Eje vs no-Eje» y «hex vacío»: oracle_sup (ZOC/mar/intercepción), ret23, mon23, mon25, air41, partisan18, part16: limpias.
- Hallado un test frágil (no una creencia): `e9bh44` dependía de dónde colocara la IA entrenada el marcador de playa (los pesos se reentrenan al cerrar cada ronda) → corregido (fijar 1828).
- Hallado un fallo del propio oráculo `ch52` (ATK-MISSING): adyacencia geométrica con un hex de playa; 2.4.2 «adjacent by walking route only to the land hex to which the beach hex arrow points». Corregido.

### 2. Mutantes (test directo `mut53_attack.test.js`, exports sin cambio de comportamiento)
3 supervivientes de audit52 (atk-1 blindados/difícil, atk-2 MOT, air-1 apoyo aéreo defensor) + 16 hermanos (otros operadores de attackOk, canBePrimary y las dos fórmulas aéreas de build/recomputeAir): 18/18 aplicables DETECTADOS por AssertionError (1 «no aplica»). Dos supervivientes iniciales (desierto en nieve/barro y ELITE) obligaron a ampliar el test (hex de desierto forzado a montaña/pantano; listas `active` sintéticas; élites y partisano solitario en build). Modelo: A.3 (l.513-518, 2045), 7.2/7.3 (categoría o tipo del marcador), 8.1 (l.2578-2590).
Cifras del test: 8562 pares×clima de attackOk (414 bloqueos, 66 permitidos por rail), 620+444 combinaciones de primario, 486 de recomputeAir, 66 casos de build con aire real.

### 3. Libro vs setup/iniciativa (`book53.test.js`, 3003 comprobaciones)
Espacios de evento de la pista impresa (verificados en imagen: p.9 del libro y track_*.png), periodos 01/31/61, turnos de inicio 1/3/5, titular por escenario, Campaña SOV 19 y otros 20-22, y modelo propio de avance/pila/circuitos/eventos pendientes (3000 avances). Lo que el libro no fija (reparto de posiciones de los no titulares, clima inicial) sigue en NOVERIF 1. V52-PART-BEACH re-leído: confirmado (NOVERIF 4).

### 4. Cobertura nueva (sin hallazgos de motor)
- 7.2 ataques libres de cartas: `free53.test.js` (parser propio del texto de A23/S3/S25/S30/W12/W21: nº de ataques, tipo de primario, modificador por clima, «participating armored unit», solo el primer ataque en S30; 84 ventanas, 96 modificadores) y monitor `ch53.js` en partidas (oferta de la carta, baraja/facción, una unidad una vez por orden, hex una vez, fortalezas no atacan): 361 cartas libres jugadas, 8683 ofertas, 866 combates, 101 comprobaciones de primario y 49 de modificador: 0 violaciones.
- 8.1 con ambos Ejes: `air81_both53.test.js` (74 casos, atacante Eje y defensor con ambos).
### 5. 20 partidas nuevas (semillas 8001-8007 × 3, sin 8007 Overlord; 8001-8002 IA, resto aleatoria)
41 232 pasos, 41 232 gemelos guardar/cargar+clon (en CADA paso), 0 diferencias, 0 excepciones; todas terminan con ganador. Solo aparecieron los conocidos INFO-END (20) y W23-SIT-OPS (7) y 2 falsos positivos nuevos de monitores (Fate W1 con robo/mezcla en el mismo paso; ATK-MISSING en playa, ver NOVERIF 13).
### 6. Batería
`work53` (117 ficheros de test, motor v060 + exports): todo rc=0 salvo `e9bh44` (frágil, ya corregido y OK: 250). `auditb` OK. `mut53_attack`, `book53`, `free53`, `air81_both53` OK.
### 7. UI (Playwright Chromium emulado, iPhone 14 Pro vertical/horizontal e iPad vertical)
9 casos (WEST wst_r5/wst_ar, OKW okw_r4): modal dentro de pantalla, botones visibles, 0 errores de página; rótulos ya sin ids internos.
Cierre v061: sin cambio funcional de motor; 0 violaciones reales; 4 hallazgos de oráculo/test corregidos.

Cierre v061: motor sin cambio de comportamiento (solo exports); web v061 (rótulos de casillas); oráculos heredados corregidos; e9bh44 fijado.

## v062 (audit54, oráculo BB) — clima que rebasa la casilla 91 sin nuevo turno, fin de partida/VP/Nuevo Turno con modelo propio, lente léxica, 48 mutantes

**Hallazgo real de motor (corregido en parche, no aplicado a `game/src`)**: `I.updateWeather` movía el marcador de clima a la casilla del marcador activo SIN abrir nuevo turno cuando ese marcador ya había dado la vuelta (clima circ < marcador circ; p.ej. (v3,91)→(v4,1)). Libro 6 pasos 1-2 y cap. 12: rebasar la 91 = nuevo turno. 12 de 102 nuevos turnos de 20 partidas llegaron por esta vía. `ALL_combined_v062.patch` (`patch -p1` desde `game/`; initiative.js + engine.js: recalcula clima por turno/periodo tras `T.newTurn` y fin si turno 8 periodo 3). `vic54.test.js` falla en la base y pasa con el parche.

### 1. Modelos propios (m54.js, monitor independiente)
Clima (2d6, salto si va por delante, posición esperada, nuevo turno por cruce de 91, tabla de clima por turno), relleno de pista, picks/costes/duplicados del Eje/reseed/pasar, pila de iniciativa, Nuevo Turno (pasos 1-8), cola de eventos, cartas (duplicados/pérdidas/entradas/robos), invariantes (pasos, pilas A.1, aire 1 por hex, partisano único), victoria (objetivos, VP, 10 VP, rendición, turno 8). 20 partidas (semillas 9001-9007×3 salvo 9007 Overlord; 9001-9002 IA): **32 003 pasos, guardar/cargar en cada paso (20 544 comprobaciones SLS), gemelo por paso 0 diferencias, 0 excepciones, todas terminan turno 8 periodo 3**. Solo falsos positivos conocidos (INFO-END 20, W23-SIT-OPS 4, Fate W1/A1 2).
Tests nuevos (también en `game/test/`): `vic54` (3478 comprobaciones), `nt54` (129), `lex54` (840), `m54run` (3 partidas, 2940 pasos).

### 2. Lente léxica (cap. 2, 7, 9, 11)
239 frases con may/must/cannot/only/except/instead/any/each/all: 161 cubiertas por tests previos, 16 tests nuevos, 14 invariantes vivos nuevos, 47 definiciones/ejemplos, 1 lectura abierta. Tabla en `lex54_table.json`.

### 3. Mutación dirigida
48 mutantes (victory 12, control 3, turn 8, initiative 8, orders 4+1, engine 6, eventflow 5, events 3): primer pase 39/48; tras reforzar 9 supervivientes **48/48 detectados por AssertionError**.

### 4. Decisiones abiertas cuantificadas (sin parche)
Ver NOVERIF.txt a-g (reseed con duplicados del Eje, cola de eventos, barajado perezoso/ansioso, partisanos como «friendly unit», A27, rebase ≥2 aéreos con gemelos con control, VP=10 en lote).

### 5. Rendimiento
Guardado máx 487 KB (media 200 KB), heap máx 162 MB, RSS máx 305 MB, serializar ≤16 ms, deserializar ≤8 ms; IA 9791 decisiones, media 11 ms, máx 360 ms, 0 >500 ms; paso peor 1645 ms (EVENTO_SUMINISTRO media 431 ms, 101 casos); 3 pasos >1 s en 32 003. Sin avisos SLOW nuevos fuera del evento de suministro (conocido).

### 6. UI (Playwright Chromium emulado: iPhone 14 Pro vertical/horizontal, iPad vertical/horizontal)
Menú y ajustes dentro de pantalla, hojas registro/pistas/órdenes/mano dentro de pantalla, guardar/cargar (visibilitychange + estado idéntico), 6 variantes de fin de partida: modal dentro de pantalla y botones visibles. Dos defectos corregidos en `web_app_v062.patch` (`patch -p0` desde `web/`; sw `downfall-v062`; `web_engine_v062.js` reconstruido): JSON crudo en pantalla de fin y TypeError en «Pistas y estado» con objetivos SW.

### Lecciones
- El fallo llevaba oculto 80+ auditorías porque ningún modelo trataba la interacción clima × vuelta del marcador; cada capítulo con oráculo heredado debe tener modelo propio.
- Falsos positivos del monitor: HQ paga 0 de iniciativa (sin aumento de seq), Fate baraja en el mismo paso del Nuevo Turno, pseudo-hex 1234 del Oriente Medio, recuperar el fondo del descarte; todos documentados en m54.js.
- Los tests de mutación deben detectar por AssertionError: 9 mutantes sobrevivieron al primer pase por falta de tablas VE-Day/turno 8 y casos puros de updateWeather.
Cierre v062: motor corregido (V54-WX-WRAP: la vuelta del marcador de iniciativa abre Nuevo Turno y recalcula clima); web: pantalla de fin y hoja de pistas; IA reentrenada 3 partidas.
## v063 (audit55, oráculo BC) — interacciones entre mecanismos, estados forzados, decisiones (a)(b)(c) con frase exacta, 42 mutantes, optimización de suministro

**Motivación (lección BB)**: V54-WX-WRAP vivió 80+ auditorías porque ningún oráculo modelaba la INTERACCIÓN clima × vuelta de iniciativa. Esta ronda audita pares/tríos de mecanismos con estados FORZADOS, no solo partidas naturales.

**Resultado**: 0 violaciones nuevas del motor. Un único cambio de motor, sin cambio de comportamiento (`control.js`, memo de `controlMap`; `ALL_combined_v063.patch`, `patch -p1` desde `game/`, sobre game/src con v062 ya aplicado).

### 1. Explorador de estados forzados (`audit55/x55.js`, `x55run.test.js`)
18 inyectores aplicados en un `round_start` estable (paso aleatorio 0-40) y partida al azar (Rng propio, sin IA entrenada) con: monitor m54 re-armado tras la inyección, gemelo guardar/cargar + paso en CADA paso, detección de excepción/interbloqueo/ciclo (40 pasos sin progreso):
`trk91` (todos en 78-91), `wrapmix` (unos con vuelta circ 1 pos 1-8, otros circ 0 pos 84-91, clima 70-91: el escenario WX-WRAP), `wrapall` (4 marcadores con vuelta, clima sin ella), `wrapweatherfirst` (clima ya envuelto, marcadores no), `pendmulti`/`pendwrap` (marcadores justo antes de espacios de evento, varias facciones), `deckempty`/`deckone`/`deckemptyhand` (mazos de acción y eventos vacíos/1 carta/manos vacías), `t8`/`t8wrap`/`t7end` (turno 8 y turno 7→8 con la pista al final), `vp9`/`vp9wrap`, `wxall` (clima forzado distinto del calendario), `combo`, `airfull` (todos los aéreos en el mapa, sin monitor), `fleetshuf` (flotas en áreas al azar).
**Cifras**: Semillas 10001-10002 (18 inyectores × 3 escenarios × 2 = 108 corridas): 117 955 pasos, 395 nuevos turnos, 117 955 gemelos (0 diferencias), 0 excepciones, 0 interbloqueos, 0 ciclos; 47 tipos de pending visitados con guardar/cargar (solo `sit_yugo` sin visitar); 58 fines por turno 8 periodo 3 y 2 por 10 VP; rama clima-detrás-de-marcador-con-vuelta: 46 veces. Ampliación semilla 10003 (18×3 = 54 corridas con el motor ya optimizado): 56 964 pasos, 191 nuevos turnos, 0 diferencias/excepciones/interbloqueos. **TOTAL 162 corridas, 174 919 pasos, 586 nuevos turnos, 174 919 gemelos sin diferencias, rama WX-WRAP 71 veces.** Segundo falso positivo de monitor, M54-E5b en t8wrap Overlord 10003 paso 115 (la única carta del mazo, E4, se retira al revelar en turno 8 y la pendiente sale del descarte, 10.1 «no card to reveal»).
Falsos positivos del monitor (filtrados con causa en x55.js): M54-L-PASS/M54-P-PASS2 (ver decisión d).

### 2. Tests dirigidos de interacción (`int55.test.js`, modelo propio del libro)
- **clima × vuelta × turno × fin** (rejilla 18 773 casos, submuestreo 1/3 de 53 935; INT55_FULL=1 para todos): facción activa, turno 1/3/4/7/8, marcador activo 1-170, clima 1-182, el más adelantado 0-20 espacios más allá, tirada 2/7/12 con dados forzados; modelo en posiciones absolutas (circuito×91+pos): posición del clima, nuevo turno ⇔ el clima cambia de circuito, fase `newturn`, nombre de la tarjeta, fin turno 8 periodo 3.
- **Fate × barajado × clima**: 8 semillas, Fate rechazada/jugada: conserva cartas, solo Fate en el descarte tras jugarla, tirada repetida registrada.
- **Fate: ¿qué tiradas admite cada carta?** 48 casos (A1/S1/W1 × quien tira × quien la tiene) contra el texto de las cartas.
- **cola de eventos × iniciativa** (12) y **evento que deja pendiente a otra facción al vaciarse la cola** (6): ningún marcador queda pendiente tras el paso 6.
- **mazo vacío × robo** (S24 con descarte de 3/6/9, draw_for con 2/5): el descarte entero forma el mazo nuevo; conservación.
Tiempo ≈ 25 s.

### 3. Decisiones abiertas de audit54 (frase exacta; ver NOVERIF.txt)
(a) **CERRADA, CONFORME**: 7.12 define «valid for the active faction… available (empty) order boxes» = el motor; audit54 solo había leído 6 paso 2. (b) **lectura abierta** (6 paso 6 «Repeat until…» / 10.1 «in initiative order»): 20/5440 evaluaciones, 8 episodios/20 partidas; parche opcional de 1 línea `OPTIONAL_evq_recompute_v063.patch`, NO aplicado. (c) **lectura abierta** (3.1 «when the draw pile becomes empty», literal ansioso; motor perezoso; 14 de 40 barajados darían otro mazo; el libro no da plazo ni regla para descarte vacío): no se aplica por ser elección de diseño.

### 4. Mutación dirigida: 42 mutantes
initiative 12, engine 10, turn 8, eventflow 4, performops 3, orders 3, events 1, situational 1. Primer pase **39/42**; supervivientes = huecos de interacción de los tests antiguos: M55-37 (Fate A1 admite tiradas de OKH en vez de WEST), M55-42 (robo situacional baraja solo 1 carta del descarte), M55-23 (la cola no se recalcula cuando el último evento deja pendiente a otra facción). Tras `int55-fate-allow`, `int55-draw-empty`, `int55-evqueue-late`: **42/42 por AssertionError** (excepciones/cuelgues no cuentan; 0 con excepción). Detector final: int55 19, nt54 17, m54run 6.

### 5. 20 partidas naturales (semillas 10001-10007; 10001-10002 IA, resto aleatorias; Campaign/Husky/Overlord)
31 594 pasos, guardar/cargar + gemelo en CADA paso (31 594 comprobaciones, 0 diferencias), 102 nuevos turnos, 20/20 terminan turno 8 periodo 3, 216 Fates en tiradas de clima, 15 veces la rama WX-WRAP. Solo falsos positivos: INFO-END 20, W23-SIT-OPS 6, M54-F-CONS 1 (carta situacional devuelve marcador a la copa en el mismo paso), M54-E5b 1 (carta única del mazo de eventos retirada al revelar). Guardado máx 493 KB, heap máx 144 MB, RSS máx 309 MB, serializar ≤8 ms. IA: 9469 decisiones, media 12 ms, máx 984 ms, 3 >500 ms, 0 >1 s. Pasos >1 s: 7 (todos EVENTO_SUMINISTRO).

### 6. Rendimiento: EVENTO_SUMINISTRO
Perfil (`prof55.js`, `prof55b.js`: 24 estados reales a mitad de partida, evento E9 directo): el 33 % era `control.nearest/controlMap` (BFS de todo el mapa) llamado por `buildCtx` una vez por unidad y variante con el estado sin cambiar. Optimización: memo de una entrada en `controlMap` con clave = (map._ver, cityControl, [hex, ideología] de las unidades que cuentan como fuente, hexes de Mulberry). Resultado: suma 4605 → 3173 ms (-31 %), media 192 → 132 ms, máximo 764 → 439 ms. **Comportamiento idéntico**: 24/24 firmas md5 del estado tras el evento iguales; 6/6 partidas completas gemelas base vs opt (2 semillas × 3 escenarios, 871-2146 pasos) con la misma firma final, PV, turno y hashes cada 100 pasos; batería y x55/natural con el motor optimizado. Resto del tiempo: traceSupply, inSupplyArea, buildCtx, GC (no tocados).

### 7. UI (Playwright Chromium emulado)
iPhone 14 Pro 393×852 / 852×393 e iPad 820×1180 / 1180×820 con `web_engine_v063.js` y sw `downfall-v063`: menú, hojas registro/pistas/órdenes/mano dentro de pantalla, guardar/cargar idénticos, 6 variantes de fin de partida dentro de pantalla, 0 errores de página/consola. Observación (no regresión): iPhone horizontal, botones «Reiniciar aprendizaje de la IA» y «Reglas» bajo el pliegue del menú desplazable. `web_app_v063.patch` solo sube la versión del service worker.

### 8. Lo aprendido
1. Una cobertura de tests medida solo por «el motor no falla» deja huecos de interacción: 3 de 42 mutantes de interacción sobrevivían a ~120 ficheros de tests.
2. Antes de abrir una «lectura abierta», leer la sección propia de la orden (7.12 cerraba (a)).
3. Un explorador de estados forzados + gemelo guardar/cargar por paso es barato (≈ 25 ms/paso) y no encontró nada nuevo: la superficie de interacción clima/iniciativa/eventos/mazos está ahora cubierta por modelo propio.
4. Falsos positivos de monitor: marker_returned en el mismo paso, carta única retirada al revelar, pasar con marcadores injugables.
Batería: work55 (motor con el parche v063), 121 ficheros de test, todos rc=0 (incl. auditb 79 s, vic54, nt54, lex54, m54run y los nuevos int55 24 s, x55run 19 s); int55 y x55run también pasan sobre game/ sin parche (no dependen de la IA entrenada).

Cierre v063: motor sin violaciones nuevas; optimización de rendimiento (memo en control.controlMap, resultado idéntico); web sw v063.
## v064 (audit56, oráculo BD) — combate y suministro con modelos propios sobre estados forzados, 125 frases léxicas, 42 mutantes, 20 partidas, menú iPhone horizontal

**Resultado**: 1 violación real del motor (retirada ofrecida con fortaleza) + 1 defecto de UI (menú iPhone horizontal). Todo en parche, nada aplicado a `game/src` ni publicado. Entregables: `ALL_combined_v064.patch` (`patch -p1` desde `game/`, solo `attack.js`), `web_app_v064.patch` (`patch -p0` desde `web/`: style.css, app.js, sw.js → `downfall-v064`), `web_engine_v064.js` (bundle esbuild minificado del motor con el parche; reproduce byte a byte `web/engine.js` actual al construir el motor base).

### 1. Violación real: retreatMax con fortaleza (attack.js, 8 Paso 6)
`afterAttHits` ofrecía `retreatMax = ceil(impactos/2)` aunque el defensor tuviera una fortaleza; `decideHits` exige eliminar antes todos los pasos de fortaleza (`losses ≥ fortSteps`), así que ofrecer retirada de n hexes con `impactos − n < fortSteps` producía «retirada: primero hay que eliminar todas las fortalezas» (p. ej. 3 impactos, fortaleza 2 pasos, retirada 2). Libro: la fortaleza se elimina primero; solo los impactos que QUEDAN pueden convertirse en retirada. Parche: `retreatMax = max(0, impactos − pasosFortaleza)`. Cuantificado sobre el motor SIN parche (3000 casos de combate, modelo propio): 238 `FLOW-DEF-RETMAX-FORT` (la mayoría con canRetreat=false, inofensivos) y 7 rechazos reales de una decisión que la UI ofrecía. Con parche: 0. La IA ya recortaba (autodecide.js:79), por eso no apareció en partidas IA.

### 2. Modelo independiente de combate (`comb56.js`, `comb56run.test.js`)
Tabla CRT transcrita de nuevo de la imagen (`PAC 1.jpg`, igual que audit5); modelo propio de fuerzas (flanqueo, choque, blindados, élite/conscripto, alemán/occidental, ciudad/puerto con puerto limitado y Mulberry, colinas/bosque/montaña/pantano, río/playa/estrecho solo si TODOS cruzan agua, partisano apilado), DRM (cartas de evento persistentes E3/E6/E8, fortaleza −2, nieve −2, barro −3, superioridad aérea ±2/±1, aerotransportado +2, aislamiento ±1/±3, cartas gratuitas A23/S3/S25/S30/W12/W21), columna recortada, S/G de la CRT, y máquina de estados de pérdidas (primer impacto atacante voltea blindada, primero fortaleza, retirada: conjunto sano y completo con ZOC/fronteras/apilamiento/hex adicional; avance ≤2). Estados forzados: todos los pares (objetivo, origen) caminables × 3 climas × composiciones aleatorias (unidades, flanqueadores, fortaleza, partisano, aire, aislamiento, cartas, airdrop), todas las tiradas (36 en 1 de cada 8).
**Cifras (motor parcheado)**: tierra 6342 casos, playa/Mulberry 116, sesgo aéreo 2122 = 8580 casos, vista previa A/D/mod/columna 8580/8580, 242 310 tiradas forzadas, 55 101 pasos de flujo, 2242 sondas negativas; 0 diferencias. Cobertura: nieve 1972+, barro 1989+, fortaleza 548, partisano 1284, aislado 2283, flanqueo 2888, agua 1/2/3 (1587/116/41), airdrop 240, 6 cartas gratuitas.
**Sondas negativas (nuevas)**: decisiones ilegales que el motor debe rechazar: primer impacto del atacante sin voltear (750+ casos), avance de 3 unidades (704), partisano superviviente impide el avance (200).

### 3. Modelo independiente de suministro (`supply56.js`, `supply56run.test.js`)
Mapa de control propio (A.2), Dijkstra sobre (hex, fase, mar de llegada), puertos/mares con pasos restringidos (Gibraltar, Kattegat/Kiel, Suez, Estrechos turcos), áreas fuera de mapa, Mulberry, partisanos (coste mínimo comparado con la variante `noSea`), aire (`traceHexAir`), aislamiento (0/1/3). Capa Oriente Medio (hex 1234 con puerto en Mediterráneo oriental e Índico) y bandera FR del OKW (FR_VICHY).
**Cifras**: tierra 32 100, mar 32 067, partisanos 23 873 (3771 comparaciones de coste), aire 24 960, aislamiento 24 183, Mulberry 31 956 = 169 139 consultas (≥20 000 por categoría), 0 diferencias. Hallazgo del propio modelo (no del motor): faltaba Mulberry; lo detectó la comparación (semilla 206) y se añadió.

### 4. ±10 VP en lote multi-cambio y sit_yugo
`vp56.js`: 20 000 lotes forzados vía `control.sync`: motor = recorte secuencial en orden de hex, 0 diferencias; **4815/20000 divergirían de «primer toque ±10»** (lectura abierta ya cuantificada, parche opcional vp10_first_touch NO aplicado). `yugo56.js`: S18, 4000 estados, hexes añadir/nuevos = modelo 4000/4000, 781 ejecuciones.

### 5. Calendario meteorológico
Releído de `Downfall Map.jpg` (recorte del Turn Track + clasificación de color): T1 nieve×3; T2 buen tiempo, barro, buen tiempo; T3 buen tiempo, buen tiempo, barro; T4 nieve×3; T5 bt, barro, bt; T6 bt, bt, barro; T7 nieve×3; T8 bt, bt, fin; periodos en 1/31/61. 24 celdas + 8 fechas = motor (`weather56.test.js`).

### 6. Segunda lente léxica (libro entero)
125 frases: adjacent 18, within 16, at least 13, no more than 4, up to 20, first 24, last 6, before 7, after 16, simultaneously 1. 19 mini-tests propios (`lex56.test.js`: adj-walk, adj-me, adj-zoc, adj-uk-air, adj-beach, adj-attack, atk-targets, stack, beach-4, recruit, arm-difficult, mp-cost, air-order, control-last, surrender-control, ranged-airborne, cards-sequence, border-advance, half-hits) más los barridos comb56/supply56. Tabla `lex56_table.json` (clasificación por familia de regla; 123 mecánicas, 2 narrativas). Aviso: al construir los tests, 2 expectativas mías estaban mal contra el libro (Soviético solo ataca hexes con ≥1 OKH; Occidente solo con ≥1 OKW) y el motor era conforme.

### 7. Mutación dirigida: 42 mutantes (combat 15, attack 14, supply/supplyctx/cardops 13)
Primer pase 37/42. Supervivientes = huecos reales de tests, no del motor: M56-21 (avance de 3), M56-22 (partisano en hex vaciado), M56-26 (primer impacto sin voltear), M56-41 (partisanHexes invertido: 14 estados no bastaban) → sondas negativas y muestra de 60 estados (semilla 777); M56-38 equivalente (la ZOC incluye el hex enemigo). **Final: 41 detectados + 1 equivalente**; solo AssertionError cuenta (un mutante daba ETIMEDOUT por carga: no se cuenta).

### 8. 20 partidas naturales (semillas 11001-11007; Campaign/Husky/Overlord; 11001-11002 IA, resto aleatorias)
31 955 pasos, guardar/cargar + gemelo en CADA paso (0 diferencias), 20/20 terminan T8 periodo 3, 0 excepciones, 0 interbloqueos, peor paso 1268 ms (sin avisos SLOW nuevos). Falsos positivos: INFO-END 20, W23-SIT-OPS 4, Fate W1 1 (fate-card-still-in-hand/not-discarded, conocido). X-RETREATMAX 9 veces = monitor sin fortaleza (corregido en audit33/34 mon23.js; repetidas 4 partidas con el monitor corregido: 0).

### 9. UI (Playwright Chromium emulado)
iPhone 14 Pro vertical 393×852 y horizontal 852×393, iPad 820×1180 y 1180×820: menú, hojas (registro, pista, órdenes, mano), pantallas de fin (6 motivos), guardar/cargar: 0 errores de página, todo encaja. **Arreglo del menú horizontal**: antes, al abrir «Opciones» y «Uso sin conexión y reglas», «Reiniciar aprendizaje de la IA», «Descargar…» y «Reglas» quedaban 123-218 px bajo el pliegue (panel con scroll interno sin pista). Ahora el panel horizontal es compacto (paddings/fuentes menores, botones de las secciones en 2 columnas, `scrollIntoView` al abrir) y todo queda dentro de la pantalla (14 px de scroll automático); la carátula cozy (portada a la izquierda, título, fichas) se mantiene. `ui56_fold.py` mide el antes/después; `ui56_menu.py` y `ui56.py` verifican los 4 formatos. sw.js → downfall-v064.

### 10. Lecciones
1. El modelo propio encontró 1 inconsistencia real que 80+ rondas de partidas naturales no veían porque la IA recortaba por su cuenta: probar las decisiones OFRECIDAS por la UI/motor (no solo las de la IA) con estados forzados.
2. La mayoría de los desacuerdos iniciales eran del modelo/estado forzado (eventos persistentes en la caja pendiente, capa Oriente Medio, Mulberry, bandera FR, cara de fortaleza inicial, hex solo-OKW no atacable por SOV): verificar el modelo contra el libro antes de acusar al motor.
3. Las pruebas de mutación deben incluir decisiones ILEGALES (sondas negativas); un oráculo que solo hace jugadas legales no detecta relajaciones de validación (3 de 5 supervivientes).
4. Una muestra pequeña en un test reducido puede no cubrir una categoría (M56-41): fijar semilla/tamaño que detecta el mutante.
5. Una sonda con valores fuera de rango (99 impactos) cuelga el motor y no es detección.

### 11. Batería
Árbol work56 (motor con parche): los 128 `test/*.test.js` pasan (rc=0), incluidos `auditb.test.js` y los 7 nuevos (`lex56`, `comb56run`, `supply56run`, `supply56neg`, `vp56`, `yugo56`, `weather56`; copiados a `game/test/` y a `audit56/test/`). Sobre el motor SIN parche `comb56run.test.js` falla a propósito (FLOW-DEF-RETMAX-FORT) hasta aplicar `ALL_combined_v064.patch`. Modificados fuera de audit56 (solo oráculos): `audit33/mon23.js` y `audit34/mon23.js` (X-RETREATMAX descuenta pasos de fortaleza).

Cierre v064: motor corregido (retreatMax descuenta pasos de fortaleza, 8 Paso 6); web: menú iPhone horizontal compacto; IA reentrenada 3 partidas.
## v065 — audit57 (oráculo BE: OFERTAS vs VALIDACIÓN)

Lección BD aplicada: se prueban las decisiones que el motor/la UI OFRECEN (no solo las que toma la IA). Jugador «aleatorio-ofrecido» (siempre elige al azar una opción de `offers57.js`, espejo de `web/app.js H.<tipo>`), sin IA entrenada.

### Violaciones reales del motor (parche `ALL_combined_v065.patch`, NO aplicado a `game/src`)
1. `combat_cards`: `[A7,A7]` aplicaba la carta dos veces (mod −1→−2). Ahora se rechaza si una carta se repite más veces de las que se ofrecen (A12 puede estar en dos manos en tests forzados).
2. `reinforce`/`mechanize` con flujo marítimo: un reparto inválido (pasos de más, unidad no elegible) abría `sea_attack_offer` y solo fallaba al reanudar («sin pasos») → rival sin poder contestar (soft-lock). Ahora se valida en un clon antes de abrir la intercepción.
3. Misma vía: la regla «al menos 1 paso a un menor del Eje si es posible» (rb 7.6/E13) se omitía en la reanudación marítima (`noSupplyRecheck`). Ahora se valida con el estado de la decisión (`chkMinor`). Test: `minor57.test.js`.
4. Validaciones endurecidas (aceptaban basura o lanzaban TypeError): `reinforce_choice` (índice fuera de rango), `isolated_choice`, `flip_fortress`/`guard_upgrade`/`air_place`/`apply_hits` con id desconocido, `air_remove`/`air_place` ids repetidos, `sw_dir` dir≠±1, `advance` unidad repetida.

### Fricción de UI (parche `web_app_v065.patch`, sw `downfall-v065`)
- Refuerzos: la UI ofrecía entradas que el motor rechazaba (tope de 1 paso a unidades de choque, hex de entrada lleno por entradas previas, Confirmar sin menor cuando es posible) y NO ofrecía niveles de paso 1..max para unidades de la reserva (rb 7.6.2). Corregido (selector de nivel, `roomAt`, aviso).
- `sea_hits`/`apply_hits`: «Voltear» tras perder el último paso → rechazo; botón «−1 paso» en blindada de 1 paso cuando faltaba voltear (callejón). Corregido.
- `advance`: par de unidades que excede el apilamiento (máx. 2 unidades / 6 pasos) → ahora se bloquea con aviso.
- `guard_upgrade`: Confirmar con selección parcial → ahora completa con el máximo (E8) antes de enviar.

### Cifras
- Ofertas (9 partidas, semillas 12111-12113 × Campaign/Husky/Overlord): 5 283 estados probados, 37 186 ofertas → 37 184 aceptadas (las 2 rechazadas = `advance` par con apilamiento, corregido en UI); 55 088 sondas → 54 878 rechazadas limpias; 210 aceptadas: 136 `primary-as-flanker` (benigno, el motor filtra), 72 `partial` de refuerzo/mecanizar (legal: pasos sin usar se pierden, rb 7.6), 1 sonda mal formada mía (over-n con ≤n opciones), 1 REAL (menor, nº 3). 0 TypeError tras el parche. Tabla por tipo (47 tipos): `out/sum_b.txt`.
- Corpus forzado `corpus57.test.js` (662 estados, 49 tipos incl. tops): 3 318 ofertas aceptadas, 4 227 sondas rechazadas sin cambiar el estado, 1 088 decisiones de autodecide aceptadas, 57 costes de `toPlanning` = modelo independiente (Eje paga por órdenes distintas, rb cap.6 paso 4). Falla en el motor v064 (sin parche) y pasa con el parche.
- Efectos de cartas de combate (`cardfx57.js`, modelo propio del texto): ~1 600 elegibilidades, ~1 360 efectos (sencillas, pares, S12+clima), A11, A27/JETS, retirada de HQ (S14/S31 ~100), Fate (4 por partida): 0 diferencias tras corregir 3 fallos de MI modelo (weatherOverride, candidatos A11). No modelado: elegibilidad A12.
- Partisano solitario (`partflow57.js`): ~45 casos (objetivo, sin cartas, fuerza con ríos RIV y aire élite, impactos, retirada, avance, eliminación): 0 diferencias (el +1 «unidad de combate» no aplica al partisano: motor correcto).
- 20 partidas semillas 12001-12007 (modos ia/ofertas/aleatorio, gemelo guardar/cargar+clon en CADA paso): 36 396 pasos, 0 diferencias de gemelo, 25 279 guardar/cargar, peor paso 1 034 ms, 20/20 terminadas (12004 se re-ejecutó: 3 009 pasos). Hallazgos de monitor: `M31-RF-LOSS` (falso positivo del monitor: entrada de reserva a nivel de paso inferior, legal por rb 7.6.2), `W23-TWIN-EXC` y `M54-F-CONS` = artefacto de MI arnés (el relleno consumía `g.rng` en el jugador, desincronizando el gemelo); desaparecen al usar un rng propio.
- Mutación dirigida: 51 mutantes (49 + 2 del parche), 45 DETECTADOS por AssertionError, 4 supervivientes, 2 no aplicables. Supervivientes: M57-17 (avance de 3) equivalente (límite 2 unidades por hex; solo difiere en Oriente Medio sin límite); M57-43 (`toPlanning` sin validar) equivalente (la puerta `legalActions` rechaza antes); M57-12 (retirada antes de eliminar fortaleza) y M57-47 (AD retirada−fortaleza) solo distinguibles con ≥2 pasos de fortaleza y retirada, no alcanzado en 662 estados (segunda línea de defensa, lección V56: queda como hueco documentado).
- UI Playwright toques reales (`touchscreen.tap`), iPhone 14 Pro vertical/horizontal, iPad vertical/horizontal: 1 512 trayectorias (126 estados × 3 × 4 viewports; iphone_v 806 toques, iphone_h 827, ipad_v 837, ipad_h 864): 1 495 completadas con una decisión ACEPTADA por el motor (0 rechazos ⚠), 17 sin cerrar en ≤16 toques al azar + cierre guiado (air_remove 5, flip_fortress 3, retreat 3, sea_hits 2, sw_adjust 2, apply_hits 1, sit_strat 1; sin triar: selecciones de conteo exacto, probable límite del arnés). En la 1.ª pasada el arnés halló 3 rechazos reales (guard_upgrade), corregidos. Corpus ampliado (525 estados) NO recorrido con toques.
- Batería: 44 tests de test/ ejecutados en el árbol parcheado (a12, auditb, minor57, corpus57, adv51, ai*, air*, attack*, dead44, engine44/45, …): 44/44 rc=0 tras corregir 3 (dead44/engine44 = ai_weights.json ausente en mi web de prueba; engine45 = el test enviaba un reparto sin menor con mustMinor, ahora filtrado). NO se completó la batería de ~130 tests por tiempo (la 1.ª pasada llegó a attack52_target 16/16 rc=0 salvo a12 que luego pasa). auditb rc=0 (76 s).

### Falsos positivos conocidos
INFO-END, W23-SIT-OPS, AIR-HEX-EXTRA, SOVBEACH, Fate W1/A1; además `M31-RF-LOSS` (nivel de entrada) y el coste doble de `cmdfail` (rb 5.1: el 2.º aviso de iniciativa lo paga el otro Eje).

### Lecciones
1. El jugador que elige solo entre lo OFRECIDO encontró 4 violaciones que la IA entrenada nunca tocaba (la IA recorta valores).
2. Una validación en un camino «con reanudación» (flujo marítimo) puede saltarse reglas: probar cada pending por todos sus caminos.
3. Un arnés que consume el rng del juego desincroniza gemelos: usar un rng propio.
4. Las sondas deben apuntar a casos que SOLO una validación cubre (p. ej. flanqueador usado ADYACENTE al objetivo), si no el mutante sobrevive por redundancia.
5. La UI debe filtrar por «tapable de verdad» (`elementFromPoint`) y hacer scroll del sheet: sin eso el arnés dio falsos «atascos».

Cierre v065: motor endurecido (validaciones de decisiones ofrecidas: combat_cards, refuerzos con flujo marítimo, ids); UI de refuerzos/avance/guard_upgrade; IA reentrenada 3 partidas; los 130 test/*.test.js pasan rc=0.
## v066 (audit58, oráculo BF) — completitud de ofertas, retirada con fortaleza/partisano, UI en panel lateral

**Método.** Enumeradores independientes de TODAS las decisiones legales (no muestreo) en estados forzados pequeños, comparados con motor/UI (completitud y validación a la vez); 20 partidas nuevas con jugadores aleatorio-ofrecidos (uno de ellos, a veces, siempre en el extremo del rango ofrecido), gemelo guardar/cargar en cada paso; 40 mutantes dirigidos; Playwright con toques reales.

### Violaciones reales (3) — corregidas
1. **AD-FORT-RETREAT (autodecide.js).** Con retirada y fortaleza de ≥2 pasos, `autodecide` solo eliminaba el primer paso de fortaleza; rb 8 paso 6 exige eliminar TODAS las fortalezas antes de convertir impactos en retirada. `decideHits` (correcto: 939 decisiones enumeradas, 0 diferencias con el modelo) rechazaba la decisión: 236 de 768 decisiones de retirada del banco. Mata M57-12 y M57-47 (M57-47 solo con pendientes de partida antigua, `retreatMax` inflado). Test `audit58/test/retfort58.test.js`.
2. **PART-CANRETREAT (attack.js).** Un partisano solitario sin hex de retirada válido recibía `canRetreat=true`; el motor aceptaba `retreatHexes:1`, el pendiente `retreat` quedaba sin opciones y el partisano seguía en su sitio absorbiendo el impacto. Reproducido (192 canRetreat erróneos, 64 retiradas aceptadas sin hex, 64 partisanos que se quedan; 537 casos forzados). El monitor de audit57 era real, no transitorio. `partRetreatHexes` decide `canRetreat` y las opciones (hex adyacente del mismo país sin partisano ni unidad del Eje; rb 8 paso 6 «PARTISAN RETREAT EXCEPTION»). Test `partretreat58.test.js`.
3. **UI-ENTRY-ROWMAX (web/app.js).** En la carta S23 («1 paso soviético en o al sur de la fila 29») la UI ofrecía al «Entrar desde la reserva…» hexes de fila 31 (norte); el motor los rechaza («fuera de la zona permitida»). Hallado por la partida 13003 en modo extremo (excepción en `reinforce.js:46`). La fila son las 2 primeras cifras y el sur tiene números menores (verificado con la geometría del mapa). `entryHexesP(u,p)` filtra por `p.rowMax`. Test de motor `rowmax58.test.js` (pasa en v065 sin parche).

### UI (Playwright, toques reales)
- **iPad horizontal / móvil horizontal:** `focusOn` suponía hoja inferior; a ≥900 px la hoja es un panel lateral de 430 px (en móvil apaisado `min(380px,48%)`), así que hexes resaltados bajo el panel se daban por visibles y el toque caía en el panel (retirada, estado 12501 n=230). `freeRect()` calcula el área libre real. 
- De las 17 trayectorias sin cerrar del informe BE: 10 eran **arnés** (la regex «guiada» `OK` casaba «OKW Festung/Italian Fleet» y pulsaba conmutadores), 3 fallos reales de UI (retirada, arreglados), 1 límite del arnés (sit_strat, secuencia manual correcta), y los sea_hits/air_remove que siguen sin cerrar (ver NOVERIF).
- Corpus 137 estados × 4 viewports × 2 trayectorias: 1001 aceptadas, 0 rechazos del motor, 7 sin cerrar (6 sea_hits, 1 air_remove: no triadas una a una). Corpus ampliado 525 (418 con panel de decisión) × iPhone vertical + iPad horizontal: 818 aceptadas, 0 rechazos, 18 sin cerrar (13 reinforce, 3 redeploy, 1 air_remove, 1 sw_adjust). Del patrón reinforce verifiqué UNO a mano (12701 n=1145: «Terminar» queda bajo el pliegue de la hoja, que tiene scroll; el toque por coordenadas del arnés no hace scroll; con `locator.tap` funciona). Los demás no están triados individualmente.

### Completitud de ofertas (enumerador independiente vs motor)
| decisión | casos | discrepancias reales |
|---|---|---|
| partisan_place | 7 440 | 0 |
| air_place (n=1,2, regla de élite) | 30 067 | 0 |
| retreat | 7 542 | 0 |
| advance | 6 753 | 0 |
| reinforce/mechanize (añadir/entrar/voltear) | ~20 000 | 0 |
| redeploy | ~14 000 | 0 |
Las discrepancias intermedias eran huecos del MODELO (superposición de 81 lados de río RIV, Mulberry exento del límite de 4, zona de Oriente Medio 1234, falta de `beach.sync` en el arnés) y están corregidas; las repeticiones dan 0. Lecturas abiertas contadas: hex de playa = país del objetivo (9 de 150 estados de redeploy), retirada «grupo infactible» (≈1 % de los estados).

### Modelos propios
- **E9 (coste):** 80 estados, 160 eventos por facción, 28 con pago: cota inferior (max pago) ≤ coste del motor ≤ cota superior (Σ pagos) en los 160, 157 exactos, 3 ahorros por coordinación, 0 diferencias de estado aislado. Solo partisanos por tierra: intercepción/playa NO modelados.
- **Vlasov/Vichy en suministro:** 1 258 consultas por tierra + 459 por mar, 0 diferencias.
- **A12 (elegibilidad):** 360 casos (3 semillas), 0 diferencias con el motor ni con la lectura literal («su unidad alemana defensora con ruta de retirada»). Las dos lecturas solo difieren cuando la alemana no cabe por apilamiento y otra unidad del mismo hex sí. Parche OPCIONAL `OPTIONAL_a12_german_only.patch`, NO aplicado.
- **Overlord Báltico/Mar Negro:** reglas leídas, sin modelo (declarado en NOVERIF).

### Partidas (semillas 13001–13007 × Campaign/Husky/Overlord, 20 partidas)
39 746 pasos, gemelo guardar/cargar en cada paso (0 diferencias), 5 059 decisiones extremas (2 544 máx., 2 515 mín.). Peor paso 1 000 ms. Resultado: la excepción de S23 (UI-ENTRY-ROWMAX arriba). Monitores: INFO-END, W23-SIT-OPS, M31-RF-LOSS (falsos positivos conocidos) y `W23-CANRETREAT` ×2 (Husky 13001 paso 1334, Campaign 13006 paso 617; «defensores vacío»): el monitor antiguo `audit23/mon23.js` supone `!alive.length&&parts.length>0 ⇒ canRetreat`, regla que PART-CANRETREAT corrige; falso positivo del monitor tras la corrección.

### Mutación
M57-12, M57-47, M58-00: 3/3 detectados (`retfort58`). Nuevos M58-01…40: 28 detectados (21 + 7 tras añadir las sondas de `rfneg58.test.js` a M58-02/04/07/11/12/13/14), 12 supervivientes sin matar (listados en NOVERIF.txt punto 9); solo `AssertionError` cuenta.

### Parches
`ALL_combined_v066.patch` (autodecide.js, attack.js), `web_app_v066.patch` (app.js + sw `downfall-v066`), `web_engine_v066.js`. Batería de 23 sobre el motor parcheado: 23/23 rc=0.

Cierre v066: motor corregido (autodecide con fortalezas de >=2 pasos; partisano solitario sin hex de retirada); UI: filtro rowMax de S23, panel lateral (freeRect, con guarda de matchMedia); IA reentrenada 3 partidas; batería 23/23 y barrido de 134 tests rc=0 (a11flip pasa aislado en ~2,5 min).
## v067 — audit59 (oráculo BG independiente)

**Resultado: 0 violaciones reales del motor.** `ALL_combined_v067.patch` vacío; `web_engine_v067.js` no procede. Solo cambia la UI (`web_app_v067.patch`, sw `downfall-v067`).

| Tarea | Resultado |
|---|---|
| 1. Supervivientes audit58 (12) | 9 detectados con sondas negativas (M58-19,20,25,26,27,29,30,32,39); 3 equivalentes por argumento (28, 35, 37) |
| 2. Enumerador WAR/SW (`enumwar59.js`) | 2916 casos, 0 diferencias (roll→pasos 0/1/2, dir ±1, objetivo, caja 0 inactiva, adjust remove/place/air_swap, costes West 8 / OKW 18) |
| 3. Overlord Báltico/Negro | supply 3×400 estados (~88k consultas) 0 mal; aire 2×300 (28.8k) 0 mal; flotas y cobro +1 iniciativa (OKH paga, SOV paga solo si hay flota OKH en el mar, OKW nunca) 4860 casos 0 mal |
| 4. Redeploy | Oriente Medio (hex 1234): ~5200 casos, 1 diferencia = lectura abierta nueva (país de ME para A.4). Flotas/p2p/playa/E9: no re-enumerados |
| 5. Monitores | mon23 (audit23-34) canRetreat con partisano alineado; retreat14 partOnly; m54 F-CONS descuenta `sit_markers`; offers59 filtra rowMax |
| 6. Partidas | 20 partidas (14001-14007, normal/extremo), 39 824 pasos, 0 diferencias twin/save/load, autodecide 28 600 pendientes 0 rechazos, 5 244 decisiones extremas, peor paso 1020 ms |
| 7. UI táctil | iphone_v/h, ipad_v/h: 0 rechazos del motor, 0 botones inalcanzables; sea_hits 2/2 y sea_hits+sea 1/1 aceptados. "Terminar" de refuerzos bajo el pliegue en 27/44/19 de 66 (v066) → 0 con sticky (v067) |
| 8. Mutación dirigida | 40/40 M59 detectados (33/40 a la primera; 7 requirieron sondas nuevas) |
| Batería de 23 | 23/23 rc=0 |

Falsos positivos conocidos: INFO-END 20, W23-SIT-OPS 3, M31-RF-LOSS 66, AIR-HEX-EXTRA, SOVBEACH, Fate W1/A1. Nuevo falso positivo del monitor corregido: M54-F-CONS (×2; `sit_markers` devuelve marcadores al cup).

Lecciones: (a) cada oráculo antiguo codifica creencias; revisar monitores heredados al cambiar una regla; (b) "stuck" de UI suele ser un toast legítimo, no un fallo; (c) medir alcanzabilidad con elementFromPoint, no solo con el pliegue; (d) los tests que dependen de exports de prueba no van a game/test.

Tests nuevos copiados a game/test (pasan en v066): kill59b, ad59, enumwar59. kill59 queda en audit59/test.

Cierre v067: motor sin violaciones nuevas (v066 sin cambios); web: Terminar de refuerzos sticky; monitores heredados alineados; 40/40 mutantes M59 detectados.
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

Cierre v068: motor corregido (Campaign OKW: Attack 3 + Fortify en su caja); app sin otros cambios; sw downfall-v068. IA sin reentrenar (fuente de entrenamiento perdida). Nota: el código fuente del motor ya no existe; el parche se aplicó sobre el bundle.
## v069 — audit62 (oráculo BJ independiente)

Oráculo nuevo, escrito desde el TEXTO del reglamento (y la tabla CRT leída de `PAC 1.jpg`); no reutiliza ninguna lógica esperada del oráculo BI (sólo el arnés neutro de partidas: `lib.js`, `h61.js`, `players61.js`). Motor auditado: v068 (`rel/Downfall_digital/engine.js`, sin modificar). Carpeta de trabajo: `/home/claude/work/audit62/`.

### 1. Resumen
- **Violaciones reales: 2** (una de regla, una de datos de mapa), ambas de gravedad baja, con parche en `parche/engine_v069.js`:
  1. **A28-POOL**: la carta A28 *Volksgrenadiers* no deja meter unidades no élite de la reserva (el motor fija `pool:[]`).
  2. **MAP-RAIL-2921**: los lados `2921|3021` y `2921|3022` (Viena–norte) figuran con ferrocarril y en la imagen del mapa no hay ninguno.
- Lecturas abiertas nuevas (sin parche; decisión del usuario): `OPEN-S23-S13-PLAYABLE`, `OPEN-W15-MUD`.
- 48 partidas completas (3 escenarios × normal/extremo): 0 rechazos, 0 diferencias del gemelo guardar/cargar, 0 excepciones.
- Combate: ≈1 800 vistas previas forzadas + 12 352 casos de sonda unitaria de tablas + 14 000 de fronteras/apilamiento: **0 diferencias numéricas** con el modelo propio.
- **60 mutantes: 57 detectados, 3 supervivientes** (zonas ciegas del oráculo, listadas abajo). Ningún mutante que lanzó excepción o se colgó se ha contado como detectado (los 21 «INVALID» de una pasada intermedia fueron un fallo del arnés —un archivo ajeno en `out/snaps`— y se repitieron).

### 2. Tabla de tareas
| # | Tarea | Resultado | Herramienta |
|---|---|---|---|
| 1 | Cartas de combate A7 S5 S6 S11 S12 A8 A9 A11 A27 W15 hq:S13/S23 free:S30 | Cifras: 0 diferencias en ~41 cartas (CB-PREV/ROLL/HITS). Ofrecimiento: S13/S23 y W15 → lecturas abiertas (§5). A11 (22 jugadas, tiradas 5/6/7/9) y A12 (463 jugadas) sin violación | `combat.js`, `cardtest.js`, `a11test.js`, `a12test.js` |
| 2 | Retiradas, avances, partisanos | RET-OPT, ADV-OPT/MISSING/MAX, PRET: 0 violaciones en las 48 partidas | `retreat.js`, `mon62.js` |
| 3 | E9, procedimiento de eventos, Recruit/Mechanize, Guard, Airdrop | E9: 120 + 25 resoluciones forzadas, 10 858 comprobaciones de marcador 0 violaciones (tras corregir el oráculo, §4). Eventos: 15 casos forzados (E14/E15 sustituciones, retirada T8) OK. Recruit/Mechanize: 91 conjuntos de candidatos OK; **A28-POOL** (violación). Guard y Airdrop: sin modelo (NOVERIF62 §B) | `mon62.js`, `e9test.js`, `e9quick.js`, `evforce.js`, `monrec.js` |
| 4 | Flotas y Overlord | FLEET-OK 119/119 (0 violaciones). Iniciativa p2p Overlord: OKH Báltico/Negro +1 (1 000+ casos), WEST 0, OKW no ofrecido; SOV no muestreado; suministro por mar no comprobado | `fleet.js`, `ovltest.js` |
| 5 | Ejemplos impresos del libro como estados forzados | **NO hecho** (NOVERIF62 §B.4) | — |
| 6 | Datos de mapa | 32 ríos débiles confirmados; 7 ferrocarriles: **2 falsos** (MAP-RAIL-2921); callejones sin salida restantes y Kattegat/Suez/playas UK pendientes de lectura (NOVERIF62 §D) | `mapscan.py`, `mksheets.py`, hojas `out/sheets` |
| 7 | ≥20 partidas IA/aleatorias, gemelo, rendimiento | 48 partidas, 82 317 pasos, 0/0/0; peor paso 1 538 ms con 5-6 procesos en paralelo (≈300-1 000 ms en una máquina libre) | `run_games.js`, `out/b1.log`, `out/b2.log` |
| 8 | ≥50 mutantes | 60 mutantes, 57 detectados, 3 supervivientes (§6) | `mutants.js`, `mkmut.js`, `runmut.js`, `deep.js` |

### 3. Violaciones reales

#### A28-POOL (gravedad baja) — `rb 7.6, 7.6.2`; texto de la carta A28
Carta A28 *Volksgrenadiers*: «…that faction gains 2 infantry steps. These steps can't be used on an elite unit.» Las reglas 7.6/7.6.2 definen que los pasos de infantería ganados pueden asignarse «by adding steps to units in play **or bringing infantry units from the faction's force pool into play**». La única restricción de la carta es no usarlos en una unidad élite. El motor construye el pendiente de A28 con `pool:[]` (y si no hay candidato sin élite en el mapa, descarta la carta aunque haya unidades de la reserva que sí podrían entrar). El resto de cartas «gana pasos de infantería» sí ofrecen la reserva.
- Reproducción: `node t_rec.js Campaign 17003 normal 1500` → `REC-POOL: faltan OKH Festung` (paso 1397, turno 5). 
- Parche: `parche/make_v069.py` (sustitución 1). Comprobación: `ENGINE=parche/engine_v069.js node a28test.js` → 12 pendientes A28, 6 con reserva no vacía, 0 rechazos; las unidades élite siguen rechazadas por `apply` (`noElite`).
- Lectura alternativa posible (por eso gravedad baja): que A28 sólo refuerce unidades ya en el mapa. El libro no dice eso.

#### MAP-RAIL-2921 (gravedad baja, dato) — `rb`: ferrocarril del mapa
Los lados `2921|3021` y `2921|3022` tienen `rail:true`. En `Downfall Map.jpg` (zoom `out/sheets/z3.jpg`) de Viena salen vías hacia el oeste (Salzburgo), este (Bratislava), sudeste (Budapest) y suroeste (Innsbruck), **no hacia el norte**; el ferrocarril de Brno (3022) baja a Bratislava por el lado `2922|3022` (que sí está). `2921|3021` además es un callejón sin salida en un hex llano sin ciudad. Efecto: atajo ferroviario Viena→Brno de 1 hex y suministro/movimiento por vía inexistente.
- Parche: `make_v069.py` (sustituciones 2 y 3), `rail:false` en ambos lados.
- Pendiente: otros 9 hexes con ferrocarril de una sola salida sin ciudad/puerto (`2127, 2742, 3109, 3116, 3329, 3332, 3521, 3628, 4325`) no revisados visualmente.

### 4. Falsos positivos del propio oráculo (corregidos) 
| ID | Causa | Corrección |
|---|---|---|
| E9-ISO (12 en `e9test`, 4 en b2) | la foto previa de E9 se tomaba **después** del paso en que E9 pasa a ser el evento actual, pero el motor resuelve E9 en ese mismo paso (traza: `resolveEvent → event_resolve/supply_check`) | foto en `before` del paso (`mon62.js`); tras el cambio 10 858 OK, 0 violaciones |
| EVT-CURRENT (E17 esperado E12) | E12 (y E11) se sustituyen en el acto por E17/E16 también cuando llegan desde la casilla pendiente | se acepta `current = E16/E17` si el pendiente era E11/E12 |
| EVT-PENDING («no es la cima del mazo») | versión antigua del monitor (b2 se lanzó antes de la corrección) | las 3 partidas afectadas se repitieron con el monitor final: 0 violaciones |
| ADV-MISSING | `air_rebase` intermedio entre retirada y avance | `air_rebase` añadido a los pendientes intermedios |
| CB (A16) | carta robada por A16 «take» | `mon.taken` |
| REC-CAND (3Pz) | A28 excluye élites | `noElite` en `monrec.js` |

### 5. Lecturas abiertas (no parcheadas)
- **OPEN-S23-S13-PLAYABLE**: el motor no ofrece S13 *Leningrad Front* (atacando fuera de `hexrow ≥ 37`) ni S23 *North Caucasian Front* (atacando fuera de `hexrow ≤ 29`) cuando su efecto condicional no se aplicaría. S23 tiene además un efecto lateral independiente de la condición («después del combate en turno ≥ 3, retírala del juego y gana 1 paso de infantería soviético»), así que negarla puede ser demasiado estricto. Baja.
- **OPEN-W15-MUD**: W15 *Carpet Bombing* («si ningún bando tiene superioridad aérea») se ofrece con barro y recuentos aéreos desiguales (el motor compara el modificador 0, no el recuento). Efecto nulo; sólo desperdicia la carta. Baja.
- **OPEN-FLEET-IDEOLOGY** (ya registrada, RULESAUDIT l.456): una orden OKH mueve flotas OKW y viceversa. Observada 20-56 veces por partida de Campaña. No es nueva.
- Siguen abiertas las ya registradas: OPEN-VLASOV, OPEN-MULBERRY-LIMIT, OPEN-INTERCEPT-IDEOLOGY, OPEN-SW-MOD-EMPTY, OPEN-A16, OPEN-SW-BOX-SELECTABLE.
- INFO-END, W23-SIT-OPS, AIR-HEX-EXTRA, SOVBEACH, Fate W1/A1, M31-RF-LOSS: el oráculo BJ no los emite (monitores distintos); no se descartó ni confirmó nada nuevo sobre ellos.

### 6. Mutantes (sobre copia del bundle; el original no se tocó)
Batería: (1) `cardtest` 2 semillas × 300 estados forzados; (2) 3 partidas monitorizadas (Campaña 900 pasos, Overlord/Husky 700); (3) segunda pasada para supervivientes: sondas unitarias (`tprobe.js` tablas de modificadores, `pmprobe.js` fronteras y apilamiento, `p2pprobe.js`), `a11test.js`, `e9quick.js`, `evforce.js` y partidas largas (hasta 2 500 pasos). Un mutante que lanza excepción o se cuelga se marca INVALID y no cuenta.

| ID | Mutación | Resultado | Detectado por |
|---|---|---|---|
| M01 | combate: sin +1 por flanqueo | MATA | cardtest forzado |
| M02 | combate: shock cuenta aunque no esté activo | MATA | cardtest forzado |
| M03 | combate: armado en nieve da +2 | MATA | cardtest forzado |
| M04 | combate: armado alemán buen tiempo solo +1 | MATA | cardtest forzado |
| M05 | combate: élite vale 2 | MATA | cardtest forzado |
| M06 | combate: conscripto del atacante no resta | MATA | cardtest forzado |
| M07 | combate: conscripto del defensor no resta | MATA | cardtest forzado |
| M08 | combate: sin +1 alemán atacante | MATA | cardtest forzado |
| M09 | combate: sin +1 alemán defensor | MATA | cardtest forzado |
| M10 | combate: sin +1 occidental atacante | MATA | cardtest forzado |
| M11 | combate: sin +1 occidental defensor | MATA | cardtest forzado |
| M12 | combate: puerto con cabeza de playa cuenta como ciudad | MATA | tprobe.js () |
| M13 | combate: colinas/bosque +1 en vez de +2 | MATA | cardtest forzado |
| M14 | combate: montaña/pantano +2 en vez de +3 | MATA | cardtest forzado |
| M15 | combate: río sin bonus | MATA | cardtest forzado |
| M16 | combate: playa +1 en vez de +2 | MATA | tprobe.js () |
| M17 | combate: estrecho +2 en vez de +3 | MATA | tprobe.js () |
| M18 | combate: partisanos apilados no anulan terreno | MATA | tprobe.js () |
| M19 | dado: fortaleza -1 en vez de -2 | MATA | cardtest forzado |
| M20 | dado: nieve -1 en vez de -2 | MATA | cardtest forzado |
| M21 | dado: barro -2 en vez de -3 | MATA | cardtest forzado |
| M22 | dado: cartas de clima buen tiempo x1 | MATA | cardtest forzado |
| M23 | dado: cartas de clima nieve x0 | MATA | cardtest forzado |
| M24 | dado: aerotransporte en hex defensor +1 | MATA | tprobe.js () |
| M25 | dado: aislamiento ignorado | MATA | cardtest forzado |
| M26 | dado: tope superior 11 | MATA | cardtest forzado |
| M27 | dado: tope inferior 3 | MATA | cardtest forzado |
| M28 | resultado S: soviético no gana impacto extra | MATA | cardtest forzado |
| M29 | resultado #G: solo turno ≤5 | MATA | partida monitorizada (Overlord) |
| M30 | dado: bono de evento ignorado | MATA | cardtest forzado |
| M31 | fuerza: flanqueantes suman sus pips | MATA | cardtest forzado |
| M32 | fuerza: HQ del defensor ignorado | MATA | cardtest forzado |
| M33 | fuerza: HQ del atacante ignorado | MATA | cardtest forzado |
| M34 | dado: HQ drm ignorado | MATA | cardtest forzado |
| M35 | dado: superioridad aérea ignorada | MATA | cardtest forzado |
| M36 | A11: 2 vueltas desde 9 (tirada normal) | MATA | a11test.js (tirada 9 -> 2 vueltas en vez de 1) |
| M37 | A11: 1 vuelta desde 6 (tirada normal) | MATA | a11test.js (tirada 5 -> sin vuelta) |
| M38 | avance: máximo 3 unidades | MATA | partida monitorizada (Campaign) |
| M39 | avance: hex de desembarco permitido a no occidentales | SOBREVIVE | zona ciega del oráculo (ver abajo) |
| M40 | p2p: límite de 7 pasos | MATA | p2pprobe.js (27 casos con destino y 7 pasos) |
| M41 | apilamiento: 3 unidades | MATA | partida monitorizada (Campaign) |
| M42 | apilamiento: 7 pips | MATA | pmprobe.js () |
| M43 | apilamiento: cabeza de playa sin Mulberry 6 pips | MATA | pmprobe.js () |
| M44 | apilamiento: el hex de desembarco admite no occidentales | MATA | pmprobe.js () |
| M45 | flota: puede mover dos veces por orden | MATA | partida monitorizada (Campaign) |
| M46 | aislamiento: nunca pasa a 3 | MATA | e9quick.js |
| M47 | aislamiento: unidad suministrada no se recupera | MATA | e9quick.js |
| M48 | frontera: Axis no necesita permiso | MATA | pmprobe.js (843 diferencias)) |
| M49 | evento E15: sustitución desde turno 6 | MATA | evforce.js |
| M50 | evento E14: sustitución solo turno 8 | MATA | evforce.js |
| M51 | combate: armado nieve ignora negateArmored | MATA | tprobe.js () |
| M52 | combate: armado buen tiempo ignora negateArmored | MATA | tprobe.js () |
| M53 | combate: terreno despejado (S11) ignorado | MATA | cardtest forzado |
| M54 | combate: S12 anulación de clima ignorada | MATA | cardtest forzado |
| M55 | dado: S12 clima en dieMods ignorado | MATA | cardtest forzado |
| M56 | combate: élite aérea del defensor ignorada | MATA | cardtest forzado |
| M57 | combate: élite aérea del atacante ignorada | MATA | cardtest forzado |
| M58 | fuerza: shock suma doble | MATA | cardtest forzado |
| M59 | A11: 2 vueltas desde 9 (tirada tras Fate) | SOBREVIVE | zona ciega del oráculo (ver abajo) |
| M60 | A11: 1 vuelta desde 6 (tirada tras Fate) | SOBREVIVE | zona ciega del oráculo (ver abajo) |

**Supervivientes (zonas ciegas, no equivalentes):**
- **M39** (en el avance el hex de desembarco 1234 permitido a no occidentales): el caso exige un atacante no occidental que gane en 1234; no ocurre en las partidas aleatorias.
- **M59/M60** (umbrales de A11 en la rama «tirada tras Fate»): exige jugar A11 y que alguien use Fate sobre esa tirada; el banco forzado de A11 no llega a ofrecer Fate. La rama principal (M36/M37) sí está cubierta.
- Mutantes de la primera tanda que sólo cayeron con sondas unitarias (M12, M16, M17, M18, M24, M40, M42-M44, M48, M51, M52): el banco de partidas por sí solo **no** los vería (puerto con cabeza de playa, bono de playa/estrecho, partisanos que anulan terreno, Airdrop, p2p de 7 pasos, apilamiento 7 pips/4 pips, fronteras A.4). Quedan cubiertos por las sondas, que se ejecutan contra el motor sin tocar; reejecutar con `node tprobe.js; node pmprobe.js; node p2pprobe.js`.

### 7. Cómo reproducir
`cd /home/claude/work/audit62` y: `node run_games.js <Campaign|Husky|Overlord> <semilla> <normal|extreme> out.json mon62` (partida con monitores y gemelo); `N=300 SEED=62500 node cardtest.js` (estados forzados de cartas); `node tprobe.js`, `node pmprobe.js`, `node p2pprobe.js`, `node evforce.js`, `node e9quick.js 62444 25`, `node t_rec.js Campaign 17003 normal 1500`, `node a28test.js`; mutantes: `node mkmut.js && node runmut.js && node deep.js`; parche: `python3 parche/make_v069.py <engine_v068.js> parche/engine_v069.js`. Variable `ENGINE=<ruta>` elige el bundle.

### 8. Validación del parche v069
3 partidas completas con monitores y gemelo (Campaña, Husky, Overlord, semilla 17041, motor v069): 0 rechazos, 0 diferencias de gemelo, 0 excepciones, 0 violaciones, todas acaban en turno 8. `a28test.js` en v069: 12 pendientes A28 sin rechazos. **No se ha publicado nada ni sustituido el engine de `rel/`.** Límites completos: `NOVERIF62.md`.

Cierre v069: motor corregido (A28 Volksgrenadiers admite reserva no élite; ferrocarril 2921|3021 y 2921|3022 eliminado); sw downfall-v069. Lecturas abiertas sin parche (decide el usuario): S13/S23 jugables, W15 con barro. IA sin reentrenar.

Cierre v070: solo datos de mapa (ferrocarril): añadidos 2120|2220 (alta), 3415|3515 (~80%), 3010|3109 (baja-media, lado a revisar); quitados 3016|3116, 3230|3329, 3233|3332, 3422|3521, 3528|3628 (media). Lectura abierta nueva: OPEN-LAKE-PEIPUS. sw downfall-v070. IA sin reentrenar.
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
## v071 — audit64 (oráculo BL independiente)

Motor auditado: v070 (`/home/claude/work/rel3/Downfall_digital/engine.js`, sin tocar). Parche: `engine_v071.js` (generado por `apply_v071.py` sobre copia). Lógica «esperada» nueva, escrita desde el reglamento y las imágenes (`mov64.js`, modelo propio de geometría por píxeles, alcance por DFS exhaustivo, apilamiento, ZOC, fronteras). Arnés neutro reutilizado de BK (`h61.js`, `players61.js`); `lib.js` respeta `ENGINE` (por defecto v070).

### Tabla de tareas
| # | Tarea | Sonda(s) | Resultado v070 |
|---|---|---|---|
| 1 | Movimiento / avance / apilamiento | `cmp_reach.js` (15 356 comp., 0 dif.), `stack64.js` (10 584 combinaciones, 0), `me64.js` (hex ME), `border64.js` (A.4, 9 configuraciones de país), `retreat64.js` (retirada 1-2 hex, 1 784 comp., 0), `advprobe.js`+`beachadv64.js` (342/324 casos de partidas), `advforce64.js` (avance forzado: opciones, máx.2, apilamiento, FORT, partisano en hex), `supdiff64.js`, `supsyn64.js` (terreno difícil sintético), `support64.js`, `support2_64.js` (S25 con control A.2 propio) | 0 violaciones |
| 2 | Airdrop / Rebase / alcance aéreo / Recruit / Mechanize | `airdrop64.js`, `repro_w19.js`, `rebase64.js` (figura p.14), `rebase_rand64.js`, `rebase_forced64.js`, `airrange64.js` (12 000), `fig64.js` (figuras p.25: 25/25), `recmon64.js` | **1 violación real (W19-AIR-COUNT)** |
| 3 | Iniciativa extra Overlord 14 | `ovlinit64.js` (26), `ovlext64.js` (82), monitor `ovlmon64.js` en 6 partidas completas (19101-19103 × normal/extremo) | 0 violaciones (OKH paga; SOV paga sólo con flota OKH en el mar; OKW y Oeste nunca; fuera de Overlord nunca; límite 6 pasos p2p acumulado) |
| 4 | Mapa por imagen | `mapscan64.py`, `railclass64.py`, `railcont64.py`, `rivthick64.py` (1 473 lados tierra-tierra) | 5 discrepancias de datos (ver abajo), corregidas en v071 |
| 5 | OPEN-LAKE-PEIPUS | análisis de imagen+libro | lectura abierta (sin violación) |
| 6 | 24 partidas semillas 19001-19004 × 3 escenarios × normal/extremo, gemelo guardar/cargar | `run_games.js` | 24/24 terminadas, 41 032 pasos, **0 rechazos, 0 diferencias de gemelo, 0 excepciones**, paso máx. 1 979 ms, 17 pasos lentos en total. Re-ejecución de 3 partidas con v071: 0/0/0 |
| 7 | ≥60 mutantes nuevos | `mutants64.js` (96 = 89 nuevos + 7 de BK), `mutrun64.js` | 72 detectados, 21 equivalentes, 3 no verificables por dato; 0 supervivientes reales sin sonda |

### Violaciones reales
**V1 — W19-AIR-COUNT (Airdrop, condición de juego).** Regla: W19 «Play at the start of a Western order if you have more air units in play than OKW (more elite air breaks ties)»; 2.3.2: los aéreos «en juego» incluyen los colocados en las áreas terrestres Reino Unido/Oriente Medio. `Ac(e)` contaba sólo aéreos con `hex`; ignoraba los de `box` UK/ME (en cambio `Ve()` y el alcance aéreo sí los cuentan). Reproducción: `node repro_w19.js` (v070 → false; v071 → true); `airdrop64.js` v070: 196/400 casos de condición difieren, v071: 0. Parche: `n.hex||n.land||n.box&&we().areas[n.box]`.

**Datos de mapa corregidos en v071 (visual, ver `ctx*.png`)**: raíl que faltaba 2516|2517 (Génova–Spezia) y 3718|3719 (Odense–Copenhague, cruza el estrecho); raíl sobrante 3433|3532 (NO de Kursk) y 3113|3214 (NE de París); río 2841|2842 (Terek, confianza media). Confirmados sin cambio: 3010|3109 (Brest/St Nazaire, el raíl cruza el lado 3109|3010), 3415|3515, 3338|3438. Los 16 ríos dudosos: sin discrepancia clara (los meandros Danubio/Sava van desplazados junto a la línea de frontera). v071 pasa todas las sondas (efecto esperado: `support2_64` 91→89 casos «verdadero» por el raíl de París retirado).

### Falsos positivos del oráculo (descartados)
- `airdrop64` «destinos»: Eje colocado al azar en el hex virtual ME 1234 (artefacto, 1 caso; queda como base 1).
- Soporte: el expected de `support2_64` primero ignoraba A.2 (control de hex sin ciudad por proximidad) y las áreas con bandera (Oriente Medio=NZ por Basra); corregido en el oráculo, no era fallo del motor.
- `rebase_rand64`: usar `legalActions[0]` ejecutaba acciones reales; se llama a `__REB.interrupt` directamente.
- Conocidos (INFO-END, W23-SIT-OPS, AIR-HEX-EXTRA, SOVBEACH, Fate W1/A1, M31-RF-LOSS): no aparecieron; no reabiertos.

### Lecturas abiertas
- **OPEN-LAKE-PEIPUS (nueva análisis):** lados 3927|4028 y 4027|4028 con agua azul al 100 % del lado (ancho 26-35 px, vs. ríos ~6-10 px) pero el lago está dibujado dentro del hex 4028, no es mar y no cruza ni raíl ni estrecho. A.3 sólo declara impasable «sea … across the entire hexside»; el libro no dice si un lago cuenta como río. Lectura A (motor): decoración de terreno del hex, lado = frontera pasable sin coste. Lectura B: lado de agua = río (+1 PM, +1 defensor). Por filosofía de diseño (el lago es una barrera real del frente de Narva) B es plausible; no hay base textual → se mantiene el dato y se registra abierta, impacto muy bajo.
- **OPEN-AIRDROP-ZOC (nueva):** el marcador de Airdrop no proyecta ZOC (no es unidad de combate, 2.6); el motor y mi oráculo coinciden. Sólo importa dentro de la orden occidental (retirada de Eje / rebase).
- Resto de lecturas ya registradas no reportadas como nuevas.

### Mutantes (96; ver `out/mut64.jsonl`, `out/mut64b.jsonl`)
Detectados (72): K-S08 (`supsyn64`), K-S25 (`support2_64`), K-A02/K-A03/K-A04 (`stack64`), K-A06 (`beachadv64`), K-A07 (`advforce64`/`advprobe`), N01-N18, N20, N22-N24, N27, N28, N30-N34, N31b (`retreat64`), N35 (`border64`), N36-N39, N41, N44-N47, N48-N52 (`airrange64`), N53-N54, N56-N57, N59, N61-N62, N64, N66-N67 (`ovlext64`), N68-N69, N71-N73 (`rebase_*`), N76-N77 (`recmon64`), N86-N87 y N21 (`me64`). Excepción o cuelgue nunca se contó como detección (el ejecutor las lista en `exc`).
Equivalentes (21), con razón: N19 (hex enemigo ya bloqueado por la espina ZOC propia), N25 (no existen partisanos del Eje), N26 (el marcador airdrop sólo existe en la orden occidental; sin movimiento del Eje), N29 (`walk` ya excluye lados impasables), N40 (marcador fuera del mapa tiene `hex=null`), N42 (3 unidades ya violan apilamiento), N43 (una unidad sola siempre cabe en hex vacío), N55 (`curType` de un airdrop ≠ airborne), N58 (el Eje sólo está en hex de tierra), N60 (Oeste no accede a Báltico/Negro), N63 (flotas retiradas tienen `area=null`), N65 (sólo hay flotas en Báltico/Negro en Overlord), N70 (ningún hex distingue 1233/1133 para el área ME frente a UK), N74 (APH ya excluye el hex propio), N80-N85 (`applyRecruit/applyMechanize` son código muerto: exportados, nunca llamados), N88 (Egipto/Libia sólo tienen terreno clear/hills).
No verificables por dato (3): N75, N78, N79 (pasos de Recruit=4, Mechanize OKW 1/resto 2: el texto remite al marcador y la imagen sólo muestra puntos de iniciativa; sólo las figuras p.25 (4 y 2 pasos) coinciden) → NOVERIF64.
Los supervivientes de BK (S08, S25, A03; A02/A04/A06/A07 ya caían) quedan cubiertos por sondas propias (arriba).

### Límites restantes → ver `NOVERIF64.md`

Cierre v071: motor corregido (carta W19 Airdrop cuenta aéreos en áreas UK/Oriente Medio); mapa: añadidos ferrocarril 2516|2517 y 3718|3719 y río 2841|2842 (media), quitados ferrocarril 3433|3532 y 3113|3214; confirmados 3010|3109, 3415|3515, 3338|3438. Lecturas abiertas nuevas: OPEN-LAKE-PEIPUS, OPEN-AIRDROP-ZOC. sw downfall-v071. IA sin reentrenar.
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
Cierre v072: parche de datos de mapa (BM); IA no reentrenada (fuente de entrenamiento perdida).
## v073 — audit66 (oráculo BN independiente)

Motor auditado: bundle v072 (`rel5/Downfall_digital/engine.js`). Único cambio: `apply_v073.py` → `engine_v073.js` (reproducible con `cmp`, 14 exports). Sin publicar, sin push, sin tocar `rel*/`.

### Tareas
| # | Tarea | Método | Resultado |
|---|---|---|---|
| 1 | OPEN-RETREAT-STUCK | `ret66.js`: 600 semillas, 6.603 estados de retirada, 476 superviviente único sin camino, 706 atascado en grupo, 45 grupo atascado; modelo propio del texto (paso 6, grupo, hex r+1); además: destino omitido/inválido rechazado, retirada > máximo rechazada | 0 diferencias. El motor elimina la unidad sin camino (R1); lectura estricta (R2) difiere en 706 estados → **OPEN-RETREAT-STUCK** sigue abierta, sin parche (el texto no dice qué pasa con la unidad atascada si otra sí puede retirarse) |
| 2 | Grafo marítimo / puertos / restricciones | re-escaneo por imagen (`ports66.py` plantilla del ancla, overlays por mar) | 61/63 puertos por plantilla, los 2 restantes (Stavanger, ME) por inspección visual; 0 hex no-puerto con ancla; 0 hex de mar sin área; etiquetas Gibraltar/Suez/Estrechos turcos/Kattegat/Kiel conformes. 0 discrepancias |
| 3 | A.2 control de hex sin ciudad / 3.er hex de suministro | `ctl66.js` oráculo independiente (BFS multifuente) | **El reglamento SÍ define el control de hex no-ciudad** (A.2, ejemplo «Land Hex Control» reproducido: 2610, 2811 Oeste; 2611, 2711, 2812 nadie). 249.600 comparaciones, 0 diferencias → OPEN-A2-NONCITY-CONTROL **cerrada** (NOVERIF65 #2 era errónea). 3.er hex: sin más evidencia, motor = lectura literal («hasta tres hexes terrestres…») → **OPEN-SUP-3RD-HEX** sigue abierta |
| 4 | Cartas de acción (86) | `cardenum66.js` (53 de combate/HQ × contextos sintéticos, modelo del texto): 159.000 comparaciones, 0 diff, cada carta ofrecida ≥320 veces; `cardsys66.js` 13.830 ejecuciones; S9 directo (198, 0 diff); tabla de ataques libres `St` conforme | Solo OFFER-S13 154 / OFFER-S23 322 = **OPEN-S23-S13-PLAYABLE** conocida; REJECT 43 = artefactos del arnés |
| 5 | Avance con 2 unidades, Fate, situacionales dirigidas | `adv66.js` 300 semillas (todos los subconjuntos + duplicada/no ofrecida), `sitdir66.js` 6 partidas (~554 bifurcaciones, 21 cartas situacionales), `dirgame66.js` 12 partidas con todas las cartas inyectadas | 0 diferencias. No ejercitadas dirigidas: A16, W2, S18 (solo por azar en partidas) |
| 6 | Lados 3315\|3415, 4228\|4229, lagos | espesor de banda azul perpendicular | **3315\|3415 = río** (7–8 px en 7/9 muestras, igual que Kuban/Tíber/Escalda) → parche. 4228\|4229 (26–30 px) y lados de lagos 3927\|4028… = lago ancho → OPEN-LAKE, sin cambio |
| 7 | Barrido ríos/ferrocarril/estrechos | muestreo de color a lo largo de cada lado (`sweep66.py`, 1.473 lados tierra–tierra) + revisión visual de todos los candidatos | Ferrocarril: 0 discrepancias (FP = texto/nieve/fronteras). Ríos: 16 meandros aproximados por lados vecinos (conformes), 62 candidatos sin marcar → 52 costa, 10 lagos conocidos; solo 3315\|3415 nueva. 6/6 estrechos confirmados. Completitud de flechas diagonales no demostrada automáticamente |
| 8 | Partidas y mutantes | ver abajo | |

### Violaciones reales
1. **MAP-RIVER-3315|3415** (confianza media-alta): faltaba el río en ese lado. Corregido en v073 (`side('3315','3415','river',True)`).
Con v073: `sup61_65` 61/61, `supfull65` 3.024 comps. 0 dif., `stack65`/`areas65` 0 fallos, `vpsync65` 3.000 casos 0 fallos, `ret66` 0 dif., 2 partidas completas (Overlord 30021, Husky 30021 extrema): rej 0, twin 0, exc 0, viol66 0.

### Falsos positivos
- A15 «violaciones» de OKW = W2 OSS Espionage cancelando (esperado).
- m65 `NT3-CARDS` (27 en dirgame66) = artefacto de inyectar cartas en mano (no pertenecen al mazo).
- REJECT de cardsys66 = variantes incompatibles con el ataque del snapshot.
- Ferrocarril fuerte no marcado (textos, nieve, bordes, vértices).

### Lecturas abiertas (documentadas en NOVERIF66.md)
OPEN-RETREAT-STUCK, OPEN-SUP-3RD-HEX, OPEN-S23-S13-PLAYABLE, OPEN-W15-MUD, OPEN-LAKE (incl. 4228\|4229). Cerrada: OPEN-A2-NONCITY-CONTROL.

### Partidas nuevas
24 normal/extremas (semillas 30001–30004 × Campaign/Husky/Overlord, twin + save/load): todas `turn8_period3`, rej 0, twin 0, exc 0, viol66 0, máx 954 ms/paso. + 12 dirgame66 (cartas inyectadas, mon62: viol62 0) + 6 sitdir66 + 2 con v073. Total 44.

### Mutantes (90, ≥70 requeridos)
Detectados **73/90** (K09 K10 K17 K45 T13 T14 T24 A24 V02 X02… detalle en `out/mut66.jsonl`; T20, V03, V04 detectados al ampliar sondas: retirada > máximo, avance con unidad duplicada/no ofrecida). Un mutante que lanza excepción o cuelga no cuenta como detección.
Supervivientes 17:
- **Equivalentes (12):** K12 K13 K14 K19 K54 (el `drm` numérico es código muerto en cartas `byWx`), K24 (W15 solo en manos del Oeste), T10 (distancia cúbica entre vecinos varía como máximo +1, `>=`≡`===`), T22 (`sideInZoc` subsumido por `hexInZoc` del destino), A23 (los partisanos no llegan a controlMap), A26 (hex con dos ideologías, inalcanzable), V01 y V06 (el control conjunto `stackOk` ya rechaza).
- **Huecos de sonda (5), sin violación conocida:** T25 T26 (retirada de partisano), V05 (avance a hex con partisanos), V07 (avance a ME de no occidentales), V08 (Eje cruzando playa en avance).

### Límites
Código fuente original perdido (parche sobre bundle); IA/UI no validables para OPEN-RETREAT-STUCK; retirada de partisanos y avance a ME/playa sin sonda dirigida; cartas A16, W2, S18 sin ejecución dirigida; flechas diagonales de estrecho sin prueba automática; el chequeo de planos grandes depende de la calidad de la imagen.
Tabla frase→comprobación: `out/sentences66.tsv` (1.538 filas).
Reproducir: `python3 apply_v073.py` sobre el bundle v072 → `engine_v073.js`.
Cierre v073: parche de datos de mapa (río 3315|3415, BN); IA no reentrenada.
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
Cierre v074: parches P1-P5,P7 de lógica (BO); P6 flotas por facción opcional sin aplicar; IA no reentrenada.
