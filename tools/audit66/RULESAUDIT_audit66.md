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
