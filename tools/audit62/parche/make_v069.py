#!/usr/bin/env python3
# Reproducible: engine_v068 -> engine_v069 (audit62). Uso: python3 make_v069.py <engine_v068.js> <engine_v069.js>
import sys
src=open(sys.argv[1],encoding='utf8').read()
def sub(old,new,count=None):
    global src
    n=src.count(old);assert n>=1,('no encontrado',old[:60]);
    if count is not None:assert n==count,(n,old[:60])
    src=src.replace(old,new)
# 1) A28 Volksgrenadiers: los pasos «no pueden usarse en una unidad de élite» pero SÍ pueden usarse para meter unidades no élite de la reserva (rb 7.6 / 7.6.2)
sub('let x=pe.addCandidates(e,l,c,"inf").filter(y=>!pe.def(e.units[y]).elite);if(!x.length)break;return{pending:{type:"reinforce",sit:!0,noElite:!0,faction:c,kind:"inf",n:n.infantry,maxShock:null,mustMinor:!1,minorOnly:!1,addCandidates:x,pool:[],',
    'let x=pe.addCandidates(e,l,c,"inf").filter(y=>!pe.def(e.units[y]).elite),pp=pe.forcePoolInfantry(e,c).filter(y=>!pe.def(e.units[y]).elite&&pe.entryHexes(e,l,e.units[y]).length);if(!x.length&&!pp.length)break;return{pending:{type:"reinforce",sit:!0,noElite:!0,faction:c,kind:"inf",n:n.infantry,maxShock:null,mustMinor:!1,minorOnly:!1,addCandidates:x,pool:pp,',1)
# 2) Datos de mapa: Viena (2921) no tiene ferrocarril hacia el norte (3021/3022) en la imagen del mapa; el de Brno va a Bratislava (2922|3022)
sub('{a:"2921",b:"3021",river:!1,strait:!1,beach:!1,impassable:!1,rail:!0,border:!1,note:""}','{a:"2921",b:"3021",river:!1,strait:!1,beach:!1,impassable:!1,rail:!1,border:!1,note:""}')
sub('{a:"2921",b:"3022",river:!0,strait:!1,beach:!1,impassable:!1,rail:!0,border:!1,note:"river weak detection"}','{a:"2921",b:"3022",river:!0,strait:!1,beach:!1,impassable:!1,rail:!1,border:!1,note:"river weak detection"}')
open(sys.argv[2],'w',encoding='utf8').write(src)
print('ok')
