# audit67 — completitud de flechas de estrecho: TODOS los componentes oscuros del mapa (sin restricción de caja: vale para flechas diagonales),
# descriptor por minAreaRect (largo/ancho/relleno) calibrado con las 12 puntas conocidas de los 6 estrechos del motor + plantilla de la clave; se listan TODOS los componentes con
# morfología de flecha y su lado más cercano; los que no están en un lado «strait» del motor se revisan en hoja de contacto.
import cv2,numpy as np,json,math
from scipy import ndimage as ndi
im=cv2.imread('/home/claude/work/vmod/images/Downfall Map.jpg')
mx=im.max(axis=2)
dark=(mx<62).astype(np.uint8)
n,lab,stats,cent=cv2.connectedComponentsWithStats(dark,connectivity=8)
d=json.load(open('mapdata66.json'));H=d['H'];S=d['S']
mids=[]
for s in S:
    a,b=s['a'],s['b']
    if a in H and b in H:mids.append(((H[a]['x']+H[b]['x'])/2,(H[a]['y']+H[b]['y'])/2,a,b,s['strait']))
M=np.array([[m[0],m[1]] for m in mids])
# calibración con las flechas conocidas: componentes oscuros a <90 px del punto medio de los 6 lados strait
known=[m for m in mids if m[4]]
feat=[]
for i in range(1,n):
    x,y,w,h,area=stats[i]
    if area<120 or area>2500:continue
    ys,xs=np.where(lab[y:y+h,x:x+w]==i)
    pts=np.stack([xs+x,ys+y],1).astype(np.float32)
    (cx,cy),(rw,rh),ang=cv2.minAreaRect(pts);L,W=max(rw,rh),min(rw,rh)
    hull=cv2.convexHull(pts);ha=cv2.contourArea(hull) or 1
    feat.append(dict(i=i,cx=float(cx),cy=float(cy),L=float(L),W=float(W),area=int(area),fill=float(area/(L*W+1e-9)),sol=float(area/ha),ang=float(ang)))
print('componentes 120<=area<=2500:',len(feat))
kn=[]
for m in known:
    near=[f for f in feat if math.hypot(f['cx']-m[0],f['cy']-m[1])<90]
    kn.append((m[2]+'|'+m[3],[(round(f['L']),round(f['W']),f['area'],round(f['fill'],2),round(f['sol'],2)) for f in near]))
for k in kn:print(k)
json.dump(feat,open('out/darkfeat67.json','w'))
print('--- barrido global: componentes con firma de flecha (L 28-35, W 14-19, área 230-295, relleno 0.44-0.58, solidez 0.70-0.84)')
cand=[f for f in feat if 28<=f['L']<=35 and 14<=f['W']<=19 and 230<=f['area']<=295 and 0.44<=f['fill']<=0.58 and 0.70<=f['sol']<=0.84]
print(len(cand))
rows=[]
for f in cand:
    dd=np.hypot(M[:,0]-f['cx'],M[:,1]-f['cy']);j=int(dd.argmin());m=mids[j]
    rows.append((round(f['cx']),round(f['cy']),m[2]+'|'+m[3],round(float(dd[j])),m[4],f['area']))
for r in sorted(rows,key=lambda r:(r[2],r[0])):print(r)
# versión holgada: cualquier componente alargado oscuro de tamaño parecido, para que ninguna flecha parcial (tapada) quede fuera
loose=[f for f in feat if 20<=f['L']<=48 and 10<=f['W']<=26 and 150<=f['area']<=450 and f['fill']<0.65 and f not in cand]
print('--- holgado (no firma exacta):',len(loose))
for f in loose:
    dd=np.hypot(M[:,0]-f['cx'],M[:,1]-f['cy']);j=int(dd.argmin());m=mids[j]
    print((round(f['cx']),round(f['cy']),m[2]+'|'+m[3],round(float(dd[j])),m[4],round(f['L']),round(f['W']),f['area'],round(f['fill'],2)))
