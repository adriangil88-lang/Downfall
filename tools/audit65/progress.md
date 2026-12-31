# progress audit65
- [setup] lib.js (ENGINE default rel4 v071), h61/players61 copiados; engine_pretty.js = prettier v071; rb_raw.txt (pdftotext sin layout).
- [t1] RESUELTO: pasos de Recruit/Mechanize leídos de las IMÁGENES de marcadores (puntos): Recruit 4 (todas), Mechanize OKH 2, OKW 1, SOV 2, Oeste 2; + 7.6 «up to four». Motor conforme (recruitSteps 4, mechSteps). Tabla de turnos (imagen mapa) = motor.
- [t6] m65.js (monitor PV/fin/clima/NT/pasos) funciona; run_games65.js + jobs.txt (24 partidas semillas 20001-20004) lanzadas en bg -> out/games.log
- [t6] vpsync65.js (6000 estados forzados: objetivos/PV/rendición/10VP vs modelo propio) 0 fallos; evend65.js (1800 eventos E2/E5/E19 forzados) 0 fallos; m65 monitor en partidas.
- [t2/t5] mapa: v_*.png/w_*.png; 3016|3116, 3230|3329, 3422|3521 conformes; 2841|2842 río conforme (alta); NUEVO: estrecho 2216|2316 (flecha Bonifacio) falta; ríos 2735|2835 (Kuban) y 2219|2318 (Tíber) faltan; 2216 country=Corsica pero es Cerdeña. 3233|3332, 3528|3628 sin raíl (conformes). Scripts: mapscan65.py seascan65.py rivscan65.py arrows65.py sheet65.py

## T3a (aph65.js) — RESUELTO
Modelo propio de elegibilidad de colocación/rebase aéreo (tierra, ciudad/puerto/raíl, sin otro aéreo, sin enemigo, ZOC sólo con unidad de la misma ideología, control A.2, suministro ≤3 hex + raíl, difícil sólo raíl, Egipto/Libia siempre buen tiempo, mar (Overlord WEST: todos salvo Báltico/Negro; Gibraltar/Suez/Kiel), áreas fuera de mapa por bandera, Mulberry (fuente MULBERRY, entrada desde el hex-flecha), VLASOV 3230/3528).
2000 comparaciones (seeds 66000-73000 x250): DIFFS 0 (~230k hexes elegibles). Diferencias intermedias eran errores del oráculo (aliado≠amigo: "cada ideología es amiga sólo de sí misma" p.2; mar Overlord; Mulberry; anclas de playa en control A.2) o estados imposibles (Axis/otra ideología sobre Mulberry; hex con unidades de ambos bandos).
Límite: grafo de mar y áreas fuera de mapa leídos de datos estáticos del bundle (no recomprobados por imagen en este paso).

## T6 juegos: 24/24 terminados (out/games.log ALLDONE): todos turn8_period3 (23 WEST, 1 SOV Overlord 20004 extreme), 0 rechazos, 0 gemelo, 0 excepciones, viol65=0, maxMs 878, airShort 0. Sin procesos residuales.
## T2 (resto): Hull (North Sea) / Cardiff (N Atlantic) / 6 hexes de playa UK (3309-3312,3413,3514: las 6 chinchetas con fuerza naval) / banderas de áreas (US+CA, UK, UK África, NZ Oriente Medio) = conforme con la imagen.
## T3b retreat65.js: modelo completo (grupos 1-2, fortalezas, hits 1-8, r hasta 4, hex adicional, groupStuck, ejecución). Errores del oráculo corregidos: ME (1234 adyacente a 1133/1233 en cuadrícula), hexes de playa no adyacentes por píxel. Lanzadas tandas grandes out/ret_a.txt, out/ret_b.txt.

## Estado (continuación)
- T3b retreat65.js: 61 264 comprobaciones de impactos + 18 532 retiradas + 18 500 ejecuciones, 0 diferencias (DENSE=15/40, semillas 66600/67600 ×400). Cobertura: grupos 1-2, fortalezas (eliminar antes), hits 1-8, r hasta 4, hex adicional (ext 205), groupStuck 63, stuck 0 (camino sin unidad sola: sólo por groupStuck).
- T5/T2: parche engine_v072.js (apply_v072.py): estrecho 2216|2316, país de 2216 → Sardinia (Italy), ríos 2735|2835 y 2219|2318. 2841|2940: sin río (era el raíl dibujado). v072 pasa aph65/retreat65/sup61/supfull/stack/vpsync/game + 4 partidas completas con gemelo (Campaign 20001 n, Overlord 20001 n, Husky 20002 e, Overlord 20003 e: 0/0/0/0).
- 7.10/7.11/7.12 + A14 + Fate: ordmon65.js (game_ord65.js): 8 partidas, 0 violaciones (el dado de Fallo de mando suma +1 con High Command E8: lectura del texto «each of its rolls»).
- T7: mutants65.json (78), mutrun65.js (probe battery: t8tie, stack, aph, retreat, vp, sup61, supfull, ev, game, ord); resultados en out/mut65.jsonl. V12 equivalente (parámetro weatherEnteredPeriod3 nunca se pasa).
- T8: sent65.py -> out/sentences65.tsv (1 538 frases) con sección, categoría y comprobación.

## FINAL
- T7: 86 mutantes: 73 detectados, 13 equivalentes (código muerto/redundante, justificados), 0 supervivientes reales. Sondas añadidas: wx65, pdm65, srcflag65, areas65, stack65 (pips), retreat grande.
- RULESAUDIT_audit65.md y NOVERIF65.md escritos. Sin procesos en segundo plano.
