# NOVERIF64 — casos sin resolver (audit64)
1. **Pasos del marcador de Recruit (4) y Mechanize (OKW 1, OKH/SOV/Oeste 2)**: sólo figuras p.25 (4 y 2). Imagen del marcador no da el número. Mutantes N75/N78/N79 sin sonda posible desde el texto.
2. **Raíl bajo banderas**: 3233|3332 y 3528|3628 (quitados por BK) tienen detección débil (c=2/3) y pueden ir ocultos bajo banderas; 3016|3116, 3230|3329, 3422|3521 no se revisaron individualmente. Sin cambio en v071.
3. **Ríos ambiguos**: 2735|2835 y 2219|2318 (bahía/costa vs río); 2841|2842 (Terek) incluido en v071 con confianza media.
4. **OPEN-LAKE-PEIPUS y OPEN-AIRDROP-ZOC**: sin base textual (ver RULESAUDIT_audit64.md).
5. **Áreas del mapa «inferidas» en los datos**: mares de Hull/Cardiff (UK) y los 6 hexes de playa adyacentes al UK, rango ME vía 1233/1133; el oráculo usa los mismos datos (no verificados por imagen).
6. **Banderas de áreas** (UK, África=UK, Oriente Medio=NZ, EE.UU.=US/CA) leídas de los datos, no re-escaneadas; `support2_64` las modela a mano sólo para NZ/Índico.
7. **Elegibilidad de suministro del hex de rebase** (`airPlacementHexes`): caja negra; se verifican sólo las condiciones necesarias (ciudad/puerto/raíl, sin otro aéreo, sin EZOC salvo unidad amiga).
8. **Retirada**: oráculo sólo de un defensor, 1-2 hexes; no cubre grupos de 2 defensores ni el hex adicional por apilamiento con grupos.
9. **Avance**: forzado sin dados con hex objetivo normal (claro); cabezas de playa Mulberry/simple como destino de avance sólo por `stack64`; Eje+playa por `beachadv64` en 324 casos de partida (0 avances Eje, correcto).
10. **Overlord 14**: en partidas completas sólo 0-2 p2p por partida; la cobertura fuerte es forzada (`ovlinit64`, `ovlext64`). El hex ME y 1234 con unidades del Eje es inalcanzable (artefacto del oráculo en `airdrop64`).
11. **Supuestos de ambigüedad de suministro** (35 casos «lectura liberal≠conservadora» en `supdiff64`, 26 en `supsyn64`): no se emite veredicto.
12. **Partidas**: 24 partidas IA/aleatoria; el jugador aleatorio sólo-ofertas no explora decisiones de avance con 2 unidades salvo en las 88 de `advprobe`.
13. **Mutantes**: ejecución incremental; N83-N85 y N88 se clasificaron como equivalentes por análisis (código muerto/datos), no por ejecución completa del ejecutor.
