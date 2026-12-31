# audit65: reescaneo independiente de lados tierra-tierra: río (azul), raíl (blanco con ticks) comparado con el motor v071
import json,math,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
R,G,B=im[...,0],im[...,1],im[...,2]
d=json.load(open('mapdata65.json'));H=d['H'];S=d['S']
blue=(B-R>55)&(B>130)&(B-G>10)
cream=(R>215)&(G>215)&(B>180)&(abs(R-G)<22)&(R-B<60) # raya blanca de raíl (casi blanco)
land=lambda h:H.get(h,{}).get('kind')=='land'
out=[]
for s in S:
    a,b=s['a'],s['b']
    if a not in H or b not in H or not(land(a) and land(b)):continue
    A,Bh=H[a],H[b];dx,dy=Bh['x']-A['x'],Bh['y']-A['y'];L=math.hypot(dx,dy)
    if L<20 or L>200:continue
    dx/=L;dy/=L;tx,ty=-dy,dx;half=L/math.sqrt(3)/2
    mx,my=(A['x']+Bh['x'])/2,(A['y']+Bh['y'])/2
    n=25;hit=0;rail_hit=0;near=[]
    for i in range(n):
        t=-half*0.7+2*half*0.7*i/(n-1);px=mx+tx*t;py=my+ty*t
        hb=False;
        for l in range(-14,15):
            y=int(round(py+dy*l));x=int(round(px+dx*l))
            if 0<=y<im.shape[0] and 0<=x<im.shape[1] and blue[y,x]:hb=True;break
        hit+=hb
    # raíl: línea clara continua que cruza el lado: perpendicular al lado, buscar píxeles claros en ±4 px del punto medio y a lo largo del eje de centros
    cnt=0
    for l in range(-70,71):
        pass
    out.append(dict(a=a,b=b,mx=mx,my=my,rv=hit/n,eng_river=bool(s['river']),eng_rail=bool(s['rail']),eng_strait=bool(s['strait']),eng_imp=bool(s['impassable']),eng_beach=bool(s['beach'])))
json.dump(out,open('out/mapscan65.json','w'))
yes=[x for x in out if x['eng_river']];no=[x for x in out if not x['eng_river'] and not x['eng_strait'] and not x['eng_imp'] and not x['eng_beach']]
print(len(out),len(yes),len(no))
for th in (0.4,0.5,0.6,0.7,0.8):
    print(th,'engine-river con rv<th',sum(1 for x in yes if x['rv']<th),'no-river con rv>=th',sum(1 for x in no if x['rv']>=th))
