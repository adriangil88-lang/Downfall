#!/usr/bin/env python3
# audit64 (BL): parche v070 -> v071 sobre una COPIA de engine.js. Uso: apply_v071.py [src] [dst]
import sys,re
src=sys.argv[1] if len(sys.argv)>1 else '/home/claude/work/rel3/Downfall_digital/engine.js'
dst=sys.argv[2] if len(sys.argv)>2 else '/home/claude/work/audit64/engine_v071.js'
s=open(src,encoding='utf8').read()
def side(a,b,field,val):
    global s
    pat=re.compile(r'(\{a:"%s",b:"%s",[^}]*?%s:)(!0|!1)([^}]*\})'%(a,b,field))
    m=pat.findall(s);assert len(m)==1,(a,b,len(m))
    new='!0' if val else '!1'
    s,n=pat.subn(lambda mo:mo.group(1)+new+mo.group(3),s);assert n==1
# MAPA (imagen «Downfall Map.jpg»)
side('2516','2517','rail',True)    # raíl Génova–Spezia dibujado, falta
side('3718','3719','rail',True)    # raíl Odense–Copenhague cruza el estrecho, falta
side('3433','3532','rail',False)   # sin raíl dibujado en el lado NO de Kursk
side('3113','3214','rail',False)   # sin raíl dibujado en el lado NE de París
side('2841','2842','river',True)   # río Terek a lo largo del lado (confianza media)
# W19: «más unidades aéreas en juego que el OKW» cuenta también las de las áreas terrestres (UK/Oriente Medio), como Ve()
old='function Ac(e){let l=Object.values(e.air||{}).filter(n=>n.hex),'
new='function Ac(e){let l=Object.values(e.air||{}).filter(n=>n.hex||n.land||n.box&&we().areas[n.box]),'
assert s.count(old)==1;s=s.replace(old,new)
open(dst,'w',encoding='utf8').write(s);print('ok',dst)
