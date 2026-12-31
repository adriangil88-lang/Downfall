#!/usr/bin/env python3
# audit66 (BN): parche v072 -> v073 sobre una COPIA de engine.js. Uso: apply_v073.py [src] [dst]
# Único cambio (DATO DE MAPA, confianza media-alta): río (banda del Escalda, ancho de río) a lo largo del lado 3315|3415.
# Evidencia independiente (audit66, out/sh_t6.png + perfil de grosor): la banda de agua a lo largo del lado mide 7-8 px en 7/9 muestras
# (mismo grosor que el Kuban 2735|2835, el Tíber 2219|2318 y el propio Escalda 3315|3316, ya río) y sólo se ensancha en el extremo oeste donde desemboca en el mar.
import sys,re
src=sys.argv[1] if len(sys.argv)>1 else '/home/claude/work/rel5/Downfall_digital/engine.js'
dst=sys.argv[2] if len(sys.argv)>2 else '/home/claude/work/audit66/engine_v073.js'
s=open(src,encoding='utf8').read()
def side(a,b,field,val):
    global s
    pat=re.compile(r'(\{a:"%s",b:"%s",[^}]*?%s:)(!0|!1)([^}]*\})'%(a,b,field))
    m=pat.findall(s);assert len(m)==1,(a,b,len(m))
    new='!0' if val else '!1'
    s,n=pat.subn(lambda mo:mo.group(1)+new+mo.group(3),s);assert n==1
side('3315','3415','river',True)
open(dst,'w',encoding='utf8').write(s);print('ok',dst)
