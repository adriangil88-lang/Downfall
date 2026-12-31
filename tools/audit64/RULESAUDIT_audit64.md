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
