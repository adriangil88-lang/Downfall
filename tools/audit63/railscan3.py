import json,sys,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
D=json.load(open('out/sides.json'));H=D['hexes'];S=D['sides']
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
mn=im.min(axis=2);mx=im.max(axis=2)
W=((mx-mn)<22)&(mn>=226)   # núcleo blanco neutro
def score(s):
    A=H[s['a']];B=H[s['b']];ax,ay,bx,by=A['x'],A['y'],B['x'],B['y']
    mxp,myp=(ax+bx)/2,(ay+by)/2;dx,dy=bx-ax,by-ay;L=np.hypot(dx,dy);nx,ny=dx/L,dy/L;tx,ty=-ny,nx
    best=0
    for th in np.deg2rad([-40,-30,-20,-10,0,10,20,30,40]):
        c,sn=np.cos(th),np.sin(th);dnx,dny=nx*c+tx*sn,ny*c+ty*sn
        for u in range(-24,25,3):
            cnt=0
            for v in range(-26,27,2):
                x=int(round(mxp+u*tx+v*dnx));y=int(round(myp+u*ty+v*dny))
                if W[y,x]:cnt+=1
            if cnt>best:best=cnt
    return best/27.0
res=[{'k':s['a']+'|'+s['b'],'rail':s['rail'],'river':s['river'],'sc':score(s)} for s in S]
json.dump(res,open('out/sidefeat3.json','w'))
r=np.array([x['sc'] for x in res if x['rail']]);n=np.array([x['sc'] for x in res if not x['rail']])
print('rail p5 %.2f med %.2f | nonrail p50 %.2f p95 %.2f p99 %.2f max %.2f'%(np.percentile(r,5),np.median(r),np.median(n),np.percentile(n,95),np.percentile(n,99),n.max()))
for th in [0.3,0.4,0.5,0.6,0.7]:
    print(th,'rail<th',(r<th).sum(),'/',len(r),' nonrail>=th',(n>=th).sum(),'/',len(n))
