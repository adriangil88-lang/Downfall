#!/usr/bin/env python3
# OPCIONAL (NO incluido en engine_v074.js; decisión pendiente del usuario desde v045, «flota activa por facción en lugar de ideología»).
# audit67, 2.ª lectura de OPEN-FLEET-IDEOLOGY: rb 2.4.1 «Naval units are active during their faction's Ops order if depicted on the order marker» y 7.1 «The active faction can … move active naval units».
# OKH y OKW son facciones distintas -> una orden OKH sólo activa flotas OKH (y OKW sólo las OKW). Uso: apply_v074_optfleet.py [src=engine_v074.js] [dst=engine_v074_optfleet.js]
import sys
src=sys.argv[1] if len(sys.argv)>1 else '/home/claude/work/audit67/engine_v074.js'
dst=sys.argv[2] if len(sys.argv)>2 else '/home/claude/work/audit67/engine_v074_optfleet.js'
s=open(src,encoding='utf8').read()
old='function $c(e,l){let a=N(l);return Object.values(e.fleets).filter(r=>r.area&&Te[r.area]&&r.ready&&!r.sunk&&N(r.faction)===a&&!Ci(r)'
new='function $c(e,l){let a=N(l);return Object.values(e.fleets).filter(r=>r.area&&Te[r.area]&&r.ready&&!r.sunk&&r.faction===l&&!Ci(r)'
assert s.count(old)==1;open(dst,'w',encoding='utf8').write(s.replace(old,new));print('ok',dst)
