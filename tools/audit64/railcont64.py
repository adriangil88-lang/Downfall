import json,math,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
R,G,B=im[...,0],im[...,1],im[...,2]
white=(R>=238)&(G>=236)&(B>=226)
dark=(np.maximum(np.maximum(R,G),B)<170)&(np.abs(R-B)<50)
o=json.load(open('out/mapscan64.json'));H=json.load(open('mapdata.json'))['H']
def w(x,y):return white[int(round(y)),int(round(x))]
def follow(px,py,dx,dy,tx,ty,steps=10):
    # sigue la línea blanca en la dirección d tolerando deriva lateral +-3 por paso
    lat=0.0;n=0
    for k in range(1,steps+1):
        best=None
        for dl in (0,-1,1,-2,2,-3,3):
            l=lat+dl
            if w(px+dx*k*2+tx*l,py+dy*k*2+ty*l):best=l;break
        if best is None:break
        lat=best;n=k
    return n
for x in o:
    A,Bh=H[x['a']],H[x['b']];dx,dy=Bh['x']-A['x'],Bh['y']-A['y'];L=math.hypot(dx,dy);dx/=L;dy/=L;tx,ty=-dy,dx;half=int(L/math.sqrt(3)/2)
    best=0
    for i in range(-half+6,half-5,2):
        for l in (-1,0,1):
            px=x['mx']+tx*i+dx*l;py=x['my']+ty*i+dy*l
            if not w(px,py):continue
            # grosor lateral a lo largo del lado (≤8)
            th=0
            for t in range(-6,7):
                if w(px+tx*t,py+ty*t):th+=1
            if th>9:continue
            a=follow(px,py,dx,dy,tx,ty);b=follow(px,py,-dx,-dy,tx,ty)
            best=max(best,min(a,b))
    x['cont']=best
json.dump(o,open('out/mapscan64.json','w'))
yes=np.array([x['cont'] for x in o if x['eng_rail']]);no=np.array([x['cont'] for x in o if not x['eng_rail']])
print('yes pct',np.percentile(yes,[5,10,25,50]),'no pct',np.percentile(no,[50,90,95,98,99]))
for th in (4,6,8,10):print(th,'miss',(yes<th).sum(),'extra',(no>=th).sum())
