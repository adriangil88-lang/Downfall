# audit61 — progreso (guardado incremental)
- [x] lib/h61/players61/crt61/ord61/m61/mon61 escritos. CRT 143 celdas = motor (t_crt.js). Órdenes verificadas vs imágenes.
- [x] Insignias élite/conscripto por cara verificadas por píxel (badges.py): sin diferencias en 249 caras (rumanas revisadas a mano).
- [x] Hallazgos de modelo: clima siempre Fair en Egipto/Libia (carta de clima), élite no aplica a cara fortaleza, Mulberry/playas (adyacencia solo al hex objetivo), AIR en Mulberry permitido.
- [ ] batch1 (14 partidas 16001-16008) en out/b1 (lanzado con run_batch1.sh)
- [ ] suministro/E9, movimiento/redeploy, ejemplos del libro, mutantes (>=40), NOVERIF, informe

## Estado (ronda 2)
- HALLAZGO REAL: SETUP-ORDERS Campaign OKW: el marcador okw_a3f (Attack 3 + Fortify) queda en la caja okw_a3 (clave) en lugar de okw_a3f; okw_a3 sólo jugable como SW. Verificado: t_setup.js (vsav/setup.json) + hoja impresa Campaign OKW.jpg. Parche en engine_v068.js (Ub: t[f]=null,t[i]=i). 
- Falsos positivos del oráculo corregidos: Mulberry sin límite 4 (A.1/2.4.2), airdrop apilado transitorio (W19), SW box cuenta para 'selectable' (INIT), W2 cancela carta (CB-*), Vlasov (lectura abierta), 1234 ME hex, beachhead=control W.
- Suministro overland (sup61.js/t_sup.js): 0 diferencias en ~100k comparaciones salvo lectura abierta Vlasov.
- Insignias de suministro: plantilla de píxeles (badge2.py) concuerda 255/255 caras con unitDefs.
- batch1 (14 partidas) acabado; 0 rechazos del motor, gemelo OK.
