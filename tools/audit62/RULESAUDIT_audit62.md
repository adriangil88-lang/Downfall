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
