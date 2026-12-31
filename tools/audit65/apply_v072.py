#!/usr/bin/env python3
# audit65 (BM): parche v071 -> v072 sobre una COPIA de engine.js. Uso: apply_v072.py [src] [dst]
# Todos los cambios son DATOS DE MAPA (imagen «Downfall Map.jpg», ver out/corsica_c.png, w_2735_2835.png, w_2219_2318.png).
import sys,re
src=sys.argv[1] if len(sys.argv)>1 else '/home/claude/work/rel4/Downfall_digital/engine.js'
dst=sys.argv[2] if len(sys.argv)>2 else '/home/claude/work/audit65/engine_v072.js'
s=open(src,encoding='utf8').read()
def side(a,b,field,val):
    global s
    pat=re.compile(r'(\{a:"%s",b:"%s",[^}]*?%s:)(!0|!1)([^}]*\})'%(a,b,field))
    m=pat.findall(s);assert len(m)==1,(a,b,len(m))
    new='!0' if val else '!1'
    s,n=pat.subn(lambda mo:mo.group(1)+new+mo.group(3),s);assert n==1
# 1) Estrecho de Bonifacio: la flecha doble de estrecho de la clave del mapa está entre Ajaccio (2316) y el hex norte de Cerdeña (2216)
side('2216','2316','strait',True)
# 2) el hex 2216 contiene la punta norte de Cerdeña (rótulo «Sardinia (Italy)»), no Córcega
old='"2216":{r:26,c:15,x:2370,y:3456,kind:"land",terrain:"hills",city:!1,port:!1,objective:null,flag:null,country:"Corsica (France)"'
new=old.replace('country:"Corsica (France)"','country:"Sardinia (Italy)"')
assert s.count(old)==1;s=s.replace(old,new)
# 3) ríos: Kuban a lo largo de 2735|2835 (alta confianza) y desembocadura del Tíber a lo largo de 2219|2318 (media-alta)
side('2735','2835','river',True)
side('2219','2318','river',True)
open(dst,'w',encoding='utf8').write(s);print('ok',dst)
