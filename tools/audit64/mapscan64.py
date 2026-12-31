# audit64 — muestreo sistemático de píxeles sobre «Downfall Map.jpg» en TODOS los lados tierra-tierra (ríos y raíles).
import json,math,sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(np.int16)
d=json.load(open('mapdata.json'));H=d['H'];S=d['S']
R,G,B=im[...,0],im[...,1],im[...,2]
blue=(B-R>70)&(B>140)&(G>90)&(B-G>15)   # azul de río/mar
grey=(np.abs(R-B)<22)&(R>150)&(R<246)&(np.abs(R-G)<16)   # raíl claro (gris/blanco)
dark=(R<110)&(G<110)&(B<110)
def samp(mask,x,y,r=0):
    x=int(round(x));y=int(round(y))
    return bool(mask[y-r:y+r+1,x-r:x+r+1].any())
out=[]
for s in S:
    a,b=s['a'],s['b']
    if a not in H or b not in H:continue
    A,Bh=H[a],H[b]
    if A['kind']!='land' or Bh['kind']!='land':continue
    ax,ay,bx,by=A['x'],A['y'],Bh['x'],Bh['y']
    mx,my=(ax+bx)/2,(ay+by)/2
    dx,dy=bx-ax,by-ay;L=math.hypot(dx,dy);dx/=L;dy/=L;tx,ty=-dy,dx
    half=L/math.sqrt(3)/2*0.78
    # río: puntos a lo largo del lado (±half), tolerancia lateral ±9
    n=17;hits=0
    for i in range(n):
        t=-half+2*half*i/(n-1)
        px,py=mx+tx*t,my+ty*t
        ok=False
        for lat in range(-9,10,3):
            if samp(blue,px+dx*lat,py+dy*lat,1):ok=True;break
        hits+=ok
    river=hits/n
    # raíl: franja a lo largo de d (cruza el lado) desde -34 a +34, ancho lateral ±3; contar fracción de píxeles grises
    cnt=0;tot=0
    for k in range(-34,35,2):
        px,py=mx+dx*k,my+dy*k
        tot+=1
        if any(samp(grey,px+tx*l,py+ty*l,0) for l in range(-6,7,2)):cnt+=1
    rail=cnt/tot
    out.append({'a':a,'b':b,'river':round(river,2),'rail':round(rail,2),'eng_river':bool(s['river']),'eng_rail':bool(s['rail']),'eng_strait':bool(s['strait']),'eng_imp':bool(s['impassable']),'eng_beach':bool(s['beach']),'mx':mx,'my':my})
json.dump(out,open('out/mapscan64.json','w'))
print(len(out))
