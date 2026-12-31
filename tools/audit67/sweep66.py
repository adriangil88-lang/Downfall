# audit66 — barrido de TODOS los hexsides por muestreo de color A LO LARGO de cada lado (método distinto a audit64/65:
# audit65 usó banda estrecha azul tras erosión/dilatación y sondeo perpendicular; aquí se muestrea el propio lado y rectas paralelas a ±5 px).
import json,math,numpy as np,sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
Hh,Ww=im.shape[:2]
d=json.load(open('mapdata66.json'));H=d['H'];S=d['S']
def px(x,y):
    x=int(round(x));y=int(round(y))
    if 0<=x<Ww and 0<=y<Hh:return im[y,x]
    return np.array([0,0,0])
def isblue(p):
    r,g,b=p;return b-r>45 and b>120 and b-g>8
def iswhite(p):
    r,g,b=p;return min(r,g,b)>228 and max(r,g,b)-min(r,g,b)<22
out=[]
for s in S:
    a,b=s['a'],s['b']
    if a not in H or b not in H:continue
    A,B=H[a],H[b]
    if A['kind']!='land' or B['kind']!='land':continue
    dx,dy=B['x']-A['x'],B['y']-A['y'];L=math.hypot(dx,dy);ux,uy=dx/L,dy/L;tx,ty=-uy,ux
    half=L/math.sqrt(3)/2;mx,my=(A['x']+B['x'])/2,(A['y']+B['y'])/2
    N=41;ts=[-half*0.85+2*half*0.85*i/(N-1) for i in range(N)]
    # RIO: a lo largo del lado, ¿hay azul dentro de ±7 px (perpendicular al lado)? fracción y racha máxima
    hit=[]
    for t in ts:
        px0,py0=mx+tx*t,my+ty*t;f=False
        for o in range(-7,8):
            if isblue(px(px0+ux*o,py0+uy*o)):f=True;break
        hit.append(f)
    frac=sum(hit)/N;run=best=0
    for h in hit:
        run=run+1 if h else 0;best=max(best,run)
    # RAÍL: rectas paralelas al lado a ±6 px; patrón gris neutro – blanco – gris neutro (borde/centro/borde de la banda de raíl) en ambas rectas
    def isgray(p):
        r,g,b=p;return max(r,g,b)-min(r,g,b)<28 and r<195
    wl={}
    for sg in (-1,1):
        n=161;col=[px(mx+tx*(-half*0.95+2*half*0.95*i/(n-1))+ux*6*sg,my+ty*(-half*0.95+2*half*0.95*i/(n-1))+uy*6*sg) for i in range(n)]
        step=2*half*0.95/(n-1);pos=[]
        for i in range(n):
            if iswhite(col[i]):
                w=int(7/step)
                if any(isgray(col[j]) for j in range(max(0,i-w),i)) and any(isgray(col[j]) for j in range(i+1,min(n,i+w+1))):pos.append(-half*0.95+i*step)
        wl[sg]=pos
    rail=False;rs=0
    if wl[-1] and wl[1]:
        rs=min(abs(p-q) for p in wl[-1] for q in wl[1]);rail=rs<10
    out.append(dict(a=a,b=b,rvfrac=frac,rvrun=best,railw=len(wl[-1])+len(wl[1]),rail_weak=bool(wl[-1] or wl[1]),railpos=rs,rail_img=rail,
      eng_river=s['river'],eng_rail=s['rail'],eng_strait=s['strait'],eng_beach=s['beach'],eng_imp=s['impassable']))
json.dump(out,open('out/sweep66.json','w'))
print(len(out))
