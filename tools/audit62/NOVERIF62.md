# NOVERIF62 — lo que el oráculo BJ (audit62) NO verificó o dejó como límite

Todo lo de esta lista está también dentro del oráculo: `mon62.js` (contadores `OPEN-*`, `skips`), `monrec.js` (`REC-POOL-SKIP`) y `cardtest.js` (`OFFER-*`).
Motivo indicado en cada línea. Nada de esto se da por «correcto».

## A. Entradas compartidas con el motor (el oráculo las lee del motor, no las recalcula)
1. **Suministro (`R.supplied`)**: E9 y Recruit/Mechanize usan el resultado del motor como entrada («¿está en suministro?»). El oráculo NO tiene un trazador de suministro propio (rutas de ferrocarril, mar disputado, partisanos que cortan, Overlord, ejemplos Supply 1 y 2 del libro). Motivo: no hubo tiempo; la lógica de suministro es la más grande del libro. → Cualquier error de suministro queda fuera de esta auditoría.
2. **`entryHexes` (hex de entrada de unidades de la reserva)**: se usa solo su existencia; no se comprueba la lista de hexes de entrada (bandera nacional, fuente de suministro, control).
3. **Tabla CRT**: transcrita por mí desde `PAC 1.jpg`, pero una sola lectura; si coincide con el motor ambos pueden compartir un error de la imagen (se contrastó con el motor, no con una segunda fuente).

## B. Reglas no cubiertas (sin oráculo)
4. **Ejemplos impresos del libro como estados forzados** (tarea 5): Supply 1 y 2, ZOC, rebase/alcance aéreo, Guard, Airdrop, Advance, Recruit, Mechanize. NO se montaron. Sólo el comportamiento general (RET/ADV/REC) se comparó con el texto de las reglas.
5. **Guard upgrades (E8)** y **Airdrop (W19, apilamiento de aterrizaje, 1d6 + Fate)**: sólo ejercitados por las partidas aleatorias (0 rechazos, 0 diferencias de gemelo), sin modelo propio.
6. **Mechanize**: sólo el conjunto «añadir paso a unidad blindada no llena y en suministro» (`REC-CAND`). NO se comprobó el conjunto de **voltear** infantería→blindada (7.7.2), ni la reserva blindada occidental (WAR, 7.7.3), ni el máximo de pasos por apilamiento.
7. **Recruit**: no se verificó «al menos un paso a un menor del Eje si es posible», «máx. 1 paso a unidades Shock soviéticas» ni el apilamiento 6 pips por ideología en la entrada (sólo se verificó la lista de candidatos y, para unidades de la reserva, su pertenencia).
8. **Movimiento de partisanos** y **coste de iniciativa por entrar en hex con partisano**: no modelado.
9. **Opciones de desembarco** (`beachOptions`) y **fleetDests por Kattegat/Suez/Gibraltar**: modelo de flotas propio (`fleet.js`) comparado en 119 casos (0 diferencias), pero Kattegat/Suez dependen de datos de mapa «inferidos» (ver D).
10. **Overlord: iniciativa extra de p2p/suministro en Báltico/Negro**: sólo p2p comprobado (OKH +1 en Báltico/Negro, WEST 0, OKW no ofrecido); **caso SOV no muestreado**; el trazado de suministro por mar con +1 de iniciativa NO está comprobado.
11. **A11 Heavy Tanks, tirada ≥10 (2 vueltas)**: 3000 tiradas forzadas dieron sólo 2,3,5,6,7,9; la rama 10+ nunca salió (el rng del snapshot es determinista). Rama 2-4 y 5-9 comprobadas. → mutante M37 no puede matarse con el oráculo actual.
12. **Combates con cartas en estados de múltiples cartas simultáneas**: el banco forzado pone UNA carta por estado.

## C. Lecturas abiertas observadas (no son hallazgos nuevos)
- `OPEN-FLEET-IDEOLOGY`: una orden OKH mueve flotas/submarinos OKW y viceversa (por ideología). Regla l.1289: «las unidades navales están activas durante la orden de su facción». Ya registrada en RULESAUDIT.md l.456. Observado 20-56 veces por partida de Campaña.
- Siguen abiertas las ya registradas: OPEN-VLASOV, OPEN-MULBERRY-LIMIT, OPEN-INTERCEPT-IDEOLOGY, OPEN-SW-MOD-EMPTY, OPEN-A16, OPEN-SW-BOX-SELECTABLE.
- Falsos positivos conocidos de oráculos anteriores (INFO-END, W23-SIT-OPS, AIR-HEX-EXTRA, SOVBEACH, Fate W1/A1, M31-RF-LOSS): el oráculo BJ es nuevo y NO los emite; no se reprodujeron porque no se escribió un monitor equivalente.

## D. Datos de mapa
13. 32 ríos débiles y 7 ferrocarriles dudosos: revisados contra `Downfall Map.jpg` en 7 hojas de contacto. Todos los ríos confirmados. Ferrocarril **2921|3021 y 2921|3022: falsos** (ver informe, parche v069).
14. **Callejones sin salida de ferrocarril sin ciudad/puerto** (posible dato falso del mismo tipo): `2127-2126, 2742-2741, 3109-3209, 3116-3016, 3329-3230, 3332-3233, 3521-3422, 3628-3528, 4325-4226` NO revisados visualmente (3021 sí, y era falso). Pendiente.
15. **Kattegat (Aalborg 3918 / Copenhague 3719 / Kiel 3618), Suez (1133/1233), hexes de playa del Reino Unido (3309-3312, 3413, 3514) y Oriente Medio, banderas de área, espacio 91 del evento OKH**: sólo contrastado con los datos del motor; no se hizo la lectura de imagen completa. Pendiente.
16. 10 hexes `Beach`/`Kattegat` «inferidos» en los datos del motor: sin confirmar.

## E. Rendimiento / partidas
- 48 partidas (24 sin monitor + 24 con monitores `mon62`), semillas 17001-17004 y 17011-17014, los 3 escenarios, normal y extremo: 0 rechazos, 0 diferencias de gemelo guardar/cargar, 0 excepciones. Paso más lento 1538 ms (con 5-6 procesos en paralelo; ≈300-1000 ms con la máquina libre).
- Los monitores `mon62` se corrigieron durante la auditoría (ver informe «falsos positivos del oráculo»); las partidas b2 se ejecutaron con la versión anterior del monitor. Se repitieron las 3 afectadas con la versión final.

## F. Mutantes
- La batería de mutantes es: `cardtest` (2 semillas × 300 estados forzados) + 3 partidas monitorizadas cortas (Campaña 900 pasos, Overlord/Husky 700). Mutantes de reglas de avance, apilamiento, flotas, p2p, eventos y aislamiento sólo pueden detectarse por las partidas cortas; los supervivientes se listan en el informe como **zonas ciegas del oráculo**, no como equivalentes.
