import json,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
D=json.load(open('out/sides.json'));H=D['hexes'];S=D['sides']
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
blue=(im[:,:,2]>im[:,:,0]+45)&(im[:,:,2]>=150)
# d0
import math
a=H['3528'];d0=min(math.hypot(a['x']-v['x'],a['y']-v['y']) for k,v in H.items() if k!='3528')
L=d0/math.sqrt(3)
res=[]
for s in S:
    A=H[s['a']];B=H[s['b']];ax,ay,bx,by=A['x'],A['y'],B['x'],B['y']
    mx,my=(ax+bx)/2,(ay+by)/2;dx,dy=bx-ax,by-ay;l=math.hypot(dx,dy);nx,ny=dx/l,dy/l;tx,ty=-ny,nx
    cnt=0;tot=0
    for u in np.linspace(-0.42*L,0.42*L,15):
        hit=False
        for v in range(-9,10,2):
            x=int(round(mx+u*tx+v*nx));y=int(round(my+u*ty+v*ny))
            if blue[y,x]:hit=True;break
        cnt+=hit;tot+=1
    res.append({'k':s['a']+'|'+s['b'],'river':s['river'],'strait':s['strait'],'sc':cnt/tot})
json.dump(res,open('out/riverfeat.json','w'))
r=np.array([x['sc'] for x in res if x['river']]);n=np.array([x['sc'] for x in res if not x['river'] and not x['strait']])
print('river n',len(r),'p5 %.2f med %.2f min %.2f | nonriver n %d p50 %.2f p95 %.2f p99 %.2f max %.2f'%(np.percentile(r,5),np.median(r),r.min(),len(n),np.median(n),np.percentile(n,95),np.percentile(n,99),n.max()))
for th in [0.3,0.4,0.5,0.6,0.7]:
    print(th,'river<th',(r<th).sum(),' nonriver>=th',(n>=th).sum())
