# NOVERIF63 — lo que audit63 (oráculo BK) NO verificó, o verificó sólo en parte

Cada caso: qué es, por qué no se verificó y cómo queda cubierto (si lo está).

| # | Caso | Motivo | Estado |
|---|------|--------|--------|
| 1 | Ríos y raíles de TODO el mapa por píxeles | Escaneo por bandas blancas/azules sobre `Downfall Map.jpg` (6600×5100): detector imperfecto (meandros, raíles que cruzan hexes, bandas junto a ciudades). Revisados a mano: los 9 callejones sin salida, 256 lados con río (16 débiles = meandros ambiguos), muestra aleatoria de 30 raíles (0 errores) y todos los raíles marcados «sin dibujo» por el detector | Parcial. Quedan sin comprobar a ojo ~1 390 lados de tierra sin río/raíl dudoso |
| 2 | Lago Peipus (3927/4028, 4027/4028) | El dato trata el lago como lado de borde; el libro no dice si un lado de lago cuenta como río para combate | OPEN-LAKE-PEIPUS (lectura abierta, no violación) |
| 3 | Lado exacto del raíl Brest–St Nazaire (3109) | El trazo pasa por el vértice 3109/3110/3010; el lado concreto es ambiguo en la imagen (confianza baja-media) | Parche v070 lo marca `3010|3109` rail=true; revisar con el autor |
| 4 | Iniciativa extra Overlord (Báltico/Negro) por traza de suministro y p2p | `chargeOvSea` sólo se leyó (código) y se probó el valor booleano de suministro con retirada real de flotas (`ovfuzz.js`, 3 semillas, ~100 000 comprobaciones, 0 diferencias). El cobro de +1 iniciativa no tiene oráculo propio | Parcial (mutante S24-equivalente de coste no matado) |
| 5 | Airdrop (W19) con modelo propio | No modelado: dependiente de carta + tirada + destino aéreo. Sólo se cubre por partidas (0 rechazos) | Sin verificar |
| 6 | Ejemplos impresos: rebase aéreo/alcance, Avance, Recruit, Mechanize, Guardias p.33 | Las cifras de los ejemplos se verificaron como estados forzados sólo para Suministro 1 y 2, ZOC, interceptación 9.1, pasos impasables, control Burdeos, Cassino. Recruit/Mechanize/Guardias se comprobaron contra el TEXTO con modelo propio (`rec63.js`, `guard63.js`), no con la figura del ejemplo | Parcial |
| 7 | Avance tras combate (A06, A07: playa para el Eje, máx. 2) | Sin oráculo propio; sólo A05/M39 con estado forzado | Sin verificar |
| 8 | Zonas de bandera de áreas (US=US+CA, UK, Colonias, ME=NZ) | Leídas del libro e imagen y codificadas a mano en `sup63.js`; coinciden con el motor en el fuzz, pero no se reescanearon píxeles de las banderas | Parcial |
| 9 | Espacio 91 del evento OKH en el track de iniciativa | Comprobado por texto; no por imagen del track | Sin verificar visualmente |
| 10 | Tablas de combate/CRT, números de unidades, tipos (typeFront/typeBack) | Fuera del alcance de audit63 (cubierto en auditorías 61/62) | Heredado |
| 11 | Mutantes con coste sólo (S24) o sin efecto observable por la batería | Ver sección de mutantes | Supervivientes documentados |
| 12 | Fate W1/A1, W23-SIT-OPS, INFO-END, AIR-HEX-EXTRA, SOVBEACH, M31-RF-LOSS | Revisados sólo si aparecieron en partidas/estados; sin hallazgo, sin test dedicado | Sin verificar a fondo |
