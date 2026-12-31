# audit66 T2 — puertos por IMAGEN: plantilla del icono de ancla (recortada del hex 3315 Amberes) buscada por correlación normalizada en el entorno de CADA hex (±75 px) del mapa.
import json,numpy as np,cv2
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB'))
H=json.load(open('mapdata66.json'))['H']
a=H['3315'];tx,ty=a['x']-35,a['y']-29
tpl=im[ty-14:ty+15,tx-14:tx+15].copy()
cv2.imwrite('out/anchor_tpl.png',tpl[...,::-1])
res={}
for h,x in H.items():
    if x['x'] is None or x['kind'] not in ('land',):continue
    cx,cy=x['x'],x['y'];y0,x0=max(0,cy-80),max(0,cx-80);win=im[y0:cy+81,x0:cx+81]
    if win.shape[0]<30 or win.shape[1]<30:res[h]=0;continue
    r=cv2.matchTemplate(win,tpl,cv2.TM_CCOEFF_NORMED);res[h]=float(r.max())
json.dump(res,open('out/ports66.json','w'))
P=[h for h,x in H.items() if x['kind']=='land' and x['port']];NP=[h for h in res if not H[h]['port']]
import statistics
print('motor puerto: min/mediana',min(res[h] for h in P),statistics.median(res[h] for h in P))
print('no puerto: max',max(res[h] for h in NP))
for th in (0.5,0.6,0.7,0.8):print(th,'puertos bajo umbral',[h for h in P if res[h]<th][:30],'no-puerto sobre umbral',[h for h in NP if res[h]>=th][:30])
