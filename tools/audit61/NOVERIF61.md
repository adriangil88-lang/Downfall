# NOVERIF — audit61 (oráculo BI): lo que NO se ha podido verificar, con casos y motivo

Todo lo de este fichero está FUERA de lo que el oráculo comprueba automáticamente. Cada punto indica caso, motivo y qué haría falta.
(Contadores de «cc:» = veces que el monitor de combate se saltó una carta en las 22 partidas de las tandas b1+b2, ver `out/b1/*.json` y `out/b2/*.json`.)

## A. Cartas de acción / eventos que el modelo de combate NO calcula (se omite la comparación del combate afectado)
| Caso | Veces omitido | Motivo |
|---|---|---|
| A7 (cc) | 18 | efecto no es «DRM/pips» simple (condición de situación) — requiere modelo de la carta |
| S5, S6, S11, S12 (cc) | 13 / 12 / 11 / 29 | S12 cambia el clima de ese combate (`weatherOverride`); S5/S6/S11 con condiciones propias |
| A8, A9, A11, A27, W15 (cc) | 6 / 15 / 8 / 2 / 4 | A11 tiene tirada propia (flips); A8/A9/A27/W15 cambian estructura de combate |
| hq:S13, hq:S23 | 9 / 6 | variantes HQ por unidad/zona que el oráculo no transcribe |
| free:S30-first | 16 | S30 («primer ataque +1») — qué ataque es «el primero» de la orden se decide con estado de la orden |
| ukair | 6 | combates cuyo alcance aéreo depende de las playas del Reino Unido (rb 2.3.2: alcance desde el R.U.) — sólo modelado el alcance desde hexes y Oriente Medio |
| ranged (airborne) | — | ataques aerotransportados a distancia (rb 7.2 «WESTERN AIRBORNE RANGED ATTACK») no modelados |
Acción: transcribir las 14 cartas y construir estados forzados (método delta) para cada una.

## B. Datos de mapa leídos de imagen con duda (el oráculo usa `map.sides`/`hexes` del motor como DATOS; no los ha re-leído del mapa)
- 32 lados con nota «river weak detection», 7 «rail uncertain (cluttered side)», 1 combinado. Un error de río/ferrocarril en un lado concreto cambia costes de MP, DRM de río y trazas de suministro sin que el oráculo lo note (el oráculo usa el mismo dato).
- Estrecho de Kattegat (Aalborg/Copenhague/Kiel) y control de Suez/Port Said para pasar de mar: el modelo de suministro marítimo acepta el estrecho de Kattegat sin comprobar los hexes uno a uno (`edgeOk`, rama `Kattegat`).
- Banderas de las áreas terrestres occidentales (EE.UU.=US+CA, R.U.=UK, Colonias=UK, Oriente Medio=NZ): leídas por el motor de la imagen del mapa; el oráculo las copia (`AREA_FLAGS` en sup61.js). No re-verificadas contra la imagen.
- Calendario de clima por turno (T1 nieve×3; T2 buen tiempo/barro/buen tiempo; …; T8): tomado de RULESAUDIT + ejemplos del libro; NO se ha re-recortado la Pista de Turnos de la imagen.
- Casillas de color de las pistas de Guerra Estratégica (`geo.sw[*].westBoxes`, `mods`): no re-verificadas contra imagen (el monitor OBJ-SW y SEA usan esas tablas como dato).
- Posición de las cajas del tablero de órdenes en los .vsav: el montaje de órdenes SÍ se comprueba contra `setup.json` (t_setup.js) pero sólo para OKW/OKH (nombres de pieza → marcador); Soviético y Occidental sólo por conteo/posición, no pieza a pieza.

## C. Lecturas abiertas (el oráculo sigue la del motor y lo declara; ver informe)
- OPEN-VLASOV: la ficha OKH Vlasov muestra bandera alemana + bandera de San Andrés; el mapa no tiene ningún hex con esa bandera. El motor la abastece en Kiev 3230 y Minsk 3528. El oráculo lo acepta (exención VLASOV en la comparación de suministro).
- OPEN-MULBERRY-LIMIT: el límite de 4 pasos del rb 2.4.2 se lee como propio de la cabeza de playa («beach hex with a beachhead marker»); el puerto Mulberry («unlimited port/city») no lo tiene → 6 pips/2 unidades. Motor y oráculo coinciden.
- OPEN-INTERCEPT-IDEOLOGY: fuerza naval = suma por ideología (OKH+OKW suman contra el Oeste/Soviéticos); el libro dice «faction». No hay FAQ en el repositorio.
- OPEN-SW-MOD-EMPTY: el modificador de SW se aplica a la fuerza occidental sólo si hay flotas occidentales listas en el mar (el libro no lo dice).
- OPEN-A16: «Put that card into your hand instead of into the discard pile» se lee como que la carta surte efecto Y vuelve a la mano del otro Eje. Motor y oráculo coinciden.
- OPEN-SW-BOX-SELECTABLE: un marcador de operaciones del Oeste/OKW cuenta como «seleccionable» (coste +1 adelante) si la caja SW está vacía, porque puede voltearse a su lado de Guerra Estratégica. Motor y oráculo coinciden.

## D. Reglas / mecánicas sin modelo independiente (COBERTURA PARCIAL: sólo ejercitadas por jugadores de ofertas, sin comparación de resultado)
- Retiradas (legalidad de caminos y destinos), avance tras combate, apilamiento resultante al final de retirada/avance: sólo STACK/ZOC/control posteriores; no se enumera el conjunto legal de retirada por separado. Pendiente: enumerador de retirada propio.
- Reglas de partisanos (colocación, movimiento por país, coste de iniciativa Axis por entrar en hex con partisano en movimiento/retirada/suministro): no modeladas (coste de suministro por partisano NO se compara con el motor; el modelo de suministro ignora ese coste de iniciativa).
- Overlord: iniciativa extra por p2p/suministro a Báltico y Negro (rb 14) no modelada.
- Reforzar/Reclutar/Mecanizar: legalidad de la asignación de pasos (suministro, apilamiento, minor Axis, élite, shock) y ‘reinforce_choice’: sólo ejercitado (0 rechazos por el motor de ofertas), sin modelo.
- Mejoras de Guardias, Airdrop (flujo salvo apilamiento transitorio), Event procedure (efectos de cada evento E1..E19 excepto PV y dado persistente), New Turn (salvo calendario/clima/turno), Strategic Warfare (efectos de las tiradas).
- E9 Suministro: se compara la función de suministro (`R.supplied`) por unidad en estados estables (≈100k comparaciones), pero NO la resolución completa del evento (marcadores Isolated 1/3, pagos, tope de 4 pasos por cabeza de playa, «recurso gratis»).
- Movimiento terrestre y port-to-port: ENUMERADOS por el oráculo (`mov61.js`, `p2p61.js`; 0 diferencias en ≈171k destinos terrestres y ≈3.7k p2p). La comparación en partidas excluye destinos con partisano, aéreo y hex 1234; las cabezas de playa se comprueban con estados fabricados (`beach61.js`, 27 playas × Overlord/Husky). NO enumerado: movimiento de flotas (`fleetDests`) ni desembarco de playa (Tu/beach.options).
- Combate marítimo: se verifica diferencia de interceptación, pago y tabla del ataque marítimo; NO el reparto de impactos, interdicción concreta ni bloqueo de actividad.
- Fin de partida: INFO-END ya revisado por RULESAUDIT; aquí sólo la condición por 10 PV, rendición (sin Oslo/SW), turno 8 periodo 3 y desempates comparados con el motor.

## E. Falsos positivos citados en el encargo, y qué se hizo
- INFO-END, W23-SIT-OPS, AIR-HEX-EXTRA, SOVBEACH, Fate W1/A1, M31-RF-LOSS: NO se han descartado sin comprobar; en las tandas del oráculo no han aparecido como violación. Quedan sólo cubiertos si el monitor los detecta (END/WX/AIRREBASE/STACK-AIR/Fate vía combatRoll). Casos de «Fate» W1/A1: no hay forzado dirigido en esta ronda → NOVERIF dirigido.

## F. Añadidos de la ronda final
- Overlord, rb 14 («Only the Western faction…; the Soviet and OKH factions may conduct port-to-port moves and trace supply» en Báltico/Negro): el libro nombra sólo Soviético y OKH, así que OKW NO puede usar esos mares. El motor lo cumple (p2p y suministro); mi oráculo tenía mal ese caso y se corrigió (falso positivo del oráculo, no del motor). Sigue sin verificarse el coste de iniciativa extra de esos mares (ver D).
- STACKLIVE-REINF (tope de 6 pips en la entrada de Recruit, `gn`): ningún test lo detecta. Caso: entrada de infantería de `v.steps` a un hex con una unidad amiga de 3 pasos (total 7). Motivo: el jugador de sólo-ofertas no genera esa entrada y no se logró fabricar el estado (la lista de hexes de entrada `lr` no está exportada). Hace falta un sondeo con `reinforce` pending real y hex de `lr`.
- Ejemplos impresos del libro NO reproducidos como estados forzados (sólo cubiertos indirectamente por monitores): Suministro 1 y 2, ZOC, rebase aéreo, mejora de Guardias, Airdrop, Advance, Recruit y Mechanize.
- Pista de iniciativa: el espacio 91 del evento OKH no se recortó de la imagen (sí 35 y 63).
- Supply: casos de Kattegat y Suez sólo con la rama permisiva (ver B).
