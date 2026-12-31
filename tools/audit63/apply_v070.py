#!/usr/bin/env python3
# audit63: aplica las correcciones de datos de mapa (raíles) sobre una COPIA de engine.js v069 -> engine_v070.js
import sys,re
src=sys.argv[1] if len(sys.argv)>1 else '/home/claude/work/rel2/Downfall_digital/engine.js'
dst=sys.argv[2] if len(sys.argv)>2 else '/home/claude/work/audit63/engine_v070.js'
s=open(src,encoding='utf8').read()
SET1=[('2120','2220'),('3415','3515'),('3010','3109')]          # raíl que falta
SET0=[('3016','3116'),('3230','3329'),('3233','3332'),('3422','3521'),('3528','3628')]  # raíl sin dibujo en la imagen
def sw(a,b,val):
    global s
    old='{a:"%s",b:"%s",river:!1,strait:!1,beach:!1,impassable:!1,rail:%s,border:!1,note:""}'
    o=old%(a,b,'!1' if val else '!0'); n=old%(a,b,'!0' if val else '!1')
    assert s.count(o)==1,(a,b,s.count(o)); s=s.replace(o,n)
for a,b in SET1: sw(a,b,True)
for a,b in SET0: sw(a,b,False)
open(dst,'w',encoding='utf8').write(s); print('ok',dst)
