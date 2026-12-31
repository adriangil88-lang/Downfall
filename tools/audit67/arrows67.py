# audit67 — barrido de flechas de estrecho por PLANTILLA rotada (método distinto a audit65 arrows65 y audit66 arrows66 [componentes oscuros]).
# Plantilla = glifo «Strait» de la clave del mapa (misma imagen del mapa, escala 0.5 de mapkey.png de audit65 -> nativa), 72 rotaciones (cada 5°) x NCC (cv2.matchTemplate). Todas las detecciones >= umbral se asignan al lado más cercano.
import cv2,numpy as np,json,math,sys
im=cv2.imread('/home/claude/work/vmod/images/Downfall Map.jpg');g0=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);g=((g0<70)*255).astype(np.uint8)
k=cv2.imread('/home/claude/work/audit65/mapkey.png');kg=cv2.cvtColor(k,cv2.COLOR_BGR2GRAY)
# plantilla: región de las dos flechas (nativa = 0.5 de la clave)
crop=cv2.resize(kg[1345:1400,60:200],None,fx=0.5,fy=0.5,interpolation=cv2.INTER_AREA);crop=((crop<90)*255).astype(np.uint8)
# enmascarar fondo: sólo píxeles oscuros cuentan
print('template',crop.shape)
d=json.load(open('mapdata66.json'));H=d['H'];S=d['S']
def rot(img,a):
    h,w=img.shape;diag=int(math.hypot(h,w))+4
    pad=cv2.copyMakeBorder(img,(diag-h)//2,(diag-h)//2,(diag-w)//2,(diag-w)//2,cv2.BORDER_CONSTANT,value=0)
    M=cv2.getRotationMatrix2D((pad.shape[1]/2,pad.shape[0]/2),a,1);r=cv2.warpAffine(pad,M,(pad.shape[1],pad.shape[0]),borderMode=cv2.BORDER_CONSTANT,borderValue=0)
    # recortar al bbox de píxeles oscuros
    ys,xs=np.where(r>100);return r[ys.min()-2:ys.max()+3,xs.min()-2:xs.max()+3]
hits=[]
for a in range(0,180,5):
    t=rot(crop,a)
    if t.shape[0]>=g.shape[0] or t.shape[1]>=g.shape[1]:continue
    r=cv2.matchTemplate(g,t,cv2.TM_CCOEFF_NORMED)
    ys,xs=np.where(r>float(sys.argv[1]) if len(sys.argv)>1 else r>0.55)
    for y,x in zip(ys,xs):hits.append((float(r[y,x]),a,x+t.shape[1]//2,y+t.shape[0]//2))
hits.sort(reverse=True)
# supresión de no máximos (radio 40 px)
keep=[]
for h in hits:
    if all((h[2]-q[2])**2+(h[3]-q[3])**2>40**2 for q in keep):keep.append(h)
print(len(hits),'brutas ->',len(keep),'tras NMS')
mids=[]
for s in S:
    a,b=s['a'],s['b']
    if a in H and b in H:mids.append(((H[a]['x']+H[b]['x'])/2,(H[a]['y']+H[b]['y'])/2,a,b,s['strait'],H[a]['kind'],H[b]['kind']))
out=[]
for sc,a,cx,cy in keep:
    best=sorted(mids,key=lambda m:(m[0]-cx)**2+(m[1]-cy)**2)[:2];dd=math.hypot(best[0][0]-cx,best[0][1]-cy)
    out.append(dict(score=round(sc,3),angle=a,x=int(cx),y=int(cy),side=best[0][2]+'|'+best[0][3],dist=round(dd),strait=bool(best[0][4]),kinds=best[0][5]+'/'+best[0][6]))
json.dump(out,open('out/arrows67.json','w'))
for o in out[:60]:print(o)
