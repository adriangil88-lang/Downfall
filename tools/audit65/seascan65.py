# audit65: lados tierra-tierra cuyo trazo está cubierto por mar (A.3: impasable salvo raíl/estrecho)
import json,math,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
R,G,B=im[...,0],im[...,1],im[...,2]
blue=(B-R>55)&(B>130)&(B-G>10)
d=json.load(open('mapdata65.json'));H=d['H'];S=d['S']
out=[]
for s in S:
    a,b=s['a'],s['b']
    if a not in H or b not in H or not(H[a]['kind']=='land' and H[b]['kind']=='land'):continue
    A,Bh=H[a],H[b];dx,dy=Bh['x']-A['x'],Bh['y']-A['y'];L=math.hypot(dx,dy);dx/=L;dy/=L;tx,ty=-dy,dx;half=L/math.sqrt(3)/2
    mx,my=(A['x']+Bh['x'])/2,(A['y']+Bh['y'])/2;n=21;wide=0;line=0
    for i in range(n):
        t=-half*0.9+2*half*0.9*i/(n-1);px=mx+tx*t;py=my+ty*t
        # extensión continua azul a lo largo de la normal (eje de centros) alrededor del lado
        e=0
        for l in range(-30,31):
            y=int(round(py+dy*l));x=int(round(px+dx*l))
            if blue[y,x]:e+=1
        c=blue[int(round(py)),int(round(px))]
        line+=c;wide+= (e>=26 and c)
    out.append(dict(a=a,b=b,wide=wide/n,line=line/n,imp=bool(s['impassable']),rail=bool(s['rail']),strait=bool(s['strait']),river=bool(s['river']),beach=bool(s['beach'])))
json.dump(out,open('out/seascan65.json','w'))
c=[x for x in out if x['wide']>=0.6]
print(len(out),len(c))
for x in sorted(c,key=lambda x:-x['wide']):print(x['a'],x['b'],round(x['wide'],2),'imp' if x['imp'] else '','rail' if x['rail'] else '','strait' if x['strait'] else '','beach' if x['beach'] else '','river' if x['river'] else '')
