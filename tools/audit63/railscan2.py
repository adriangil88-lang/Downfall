import json,sys,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
D=json.load(open('out/sides.json'));H=D['hexes'];S=D['sides']
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
R=26
yy,xx=np.mgrid[-R:R+1,-R:R+1];disk=(xx**2+yy**2)<=R*R
res=[]
for s in S:
    A=H[s['a']];B=H[s['b']];mx=(A['x']+B['x'])//2;my=(A['y']+B['y'])//2
    p=im[my-R:my+R+1,mx-R:mx+R+1]
    mn=p.min(axis=2);mxv=p.max(axis=2)
    neu=((mxv-mn)<20)
    white=(neu&((mn>=205)|((mxv<=150)&(mn>=50)))&disk).sum()/disk.sum()
    dark=((mxv<=130)&(np.abs(p[:,:,0]-p[:,:,2])<25)&disk).sum()/disk.sum()   # borde oscuro neutro
    res.append({'k':s['a']+'|'+s['b'],'rail':s['rail'],'river':s['river'],'white':white,'dark':dark})
json.dump(res,open('out/sidefeat2.json','w'))
r=np.array([x['white'] for x in res if x['rail']]);n=np.array([x['white'] for x in res if not x['rail']])
print('rail white: min %.3f p5 %.3f median %.3f | nonrail p50 %.3f p95 %.3f p99 %.3f max %.3f'%(r.min(),np.percentile(r,5),np.median(r),np.median(n),np.percentile(n,95),np.percentile(n,99),n.max()))
for th in [0.03,0.05,0.07,0.09,0.12,0.15]:
    print(th,'rail<th',(r<th).sum(),'/',len(r),' nonrail>=th',(n>=th).sum(),'/',len(n))
