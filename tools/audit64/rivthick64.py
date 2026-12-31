import json,math,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
R,G,B=im[...,0],im[...,1],im[...,2]
blue=(B-R>60)&(B>135)&(B-G>12)
o=json.load(open('out/mapscan64.json'));H=json.load(open('mapdata.json'))['H']
for x in o:
    A,Bh=H[x['a']],H[x['b']];dx,dy=Bh['x']-A['x'],Bh['y']-A['y'];L=math.hypot(dx,dy);dx/=L;dy/=L;tx,ty=-dy,dx;half=L/math.sqrt(3)/2*0.8
    n=21;hit=0;widths=[]
    for i in range(n):
        t=-half+2*half*i/(n-1);px=x['mx']+tx*t;py=x['my']+ty*t
        # buscar azul en la normal (d) hasta ±10 y medir el grosor perpendicular al lado... el río corre a lo largo del lado: grosor = extensión en dirección d
        best=None
        for l in range(-10,11):
            if blue[int(round(py+dy*l)),int(round(px+dx*l))]:best=l;break
        if best is None:continue
        # extensión continua en d
        e=0
        for s in range(-30,31):
            if blue[int(round(py+dy*(best+s))),int(round(px+dx*(best+s)))]:e+=1
        hit+=1;widths.append(e)
    x['rv_frac']=hit/n;x['rv_w']=float(np.median(widths)) if widths else 0
json.dump(o,open('out/mapscan64.json','w'))
yes=[x for x in o if x['eng_river']];no=[x for x in o if not x['eng_river']]
print('yes w pct',np.percentile([x['rv_w'] for x in yes if x['rv_frac']>=.5],[5,50,95]))
for th in (0.5,0.6,0.7):
  print(th,'extra(thin)',sum(1 for x in no if x['rv_frac']>=th and 0<x['rv_w']<=16 and not x['eng_strait'] and not x['eng_imp']),'miss',sum(1 for x in yes if x['rv_frac']<th))
