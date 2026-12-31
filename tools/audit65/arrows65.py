import numpy as np,json,math
from PIL import Image
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS=None
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
d=json.load(open('mapdata65.json'));H=d['H'];S=d['S']
dark=(im[...,0]<90)&(im[...,1]<90)&(im[...,2]<95)
lab,n=ndi.label(dark);objs=ndi.find_objects(lab)
cands=[]
for i,sl in enumerate(objs):
    y0,y1,x0,x1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop
    if y0<700 or x0>5600 or x0<600:continue
    h,w=y1-y0,x1-x0
    if max(h,w)<26 or max(h,w)>70 or min(h,w)>45:continue
    m=(lab[sl]==i+1);sz=m.sum()
    if sz<180 or sz>900:continue
    ys,xs=np.nonzero(m);c=np.cov(np.vstack([xs,ys]));ev=np.sort(np.linalg.eigvalsh(c))
    el=math.sqrt(ev[1]/max(ev[0],1e-6))
    if el<1.7:continue
    # fondo azul alrededor (símbolo sobre mar) o blanco
    cands.append(dict(cx=x0+w/2,cy=y0+h/2,w=w,h=h,sz=int(sz),el=round(el,2)))
print(len(cands))
# emparejar
pairs=[]
used=set()
for i,a in enumerate(cands):
    for j,b in enumerate(cands):
        if j<=i:continue
        if math.hypot(a['cx']-b['cx'],a['cy']-b['cy'])<75:pairs.append((a,b))
print(len(pairs))
def nearest_side(x,y):
    best=None
    for s in S:
        A,B=H.get(s['a']),H.get(s['b'])
        if not A or not B:continue
        mx,my=(A['x']+B['x'])/2,(A['y']+B['y'])/2
        dd=math.hypot(mx-x,my-y)
        if best is None or dd<best[0]:best=(dd,s['a'],s['b'],s['strait'])
    return best
res=[]
for a,b in pairs:
    x,y=(a['cx']+b['cx'])/2,(a['cy']+b['cy'])/2
    res.append(dict(x=x,y=y,side=nearest_side(x,y)))
    print(int(x),int(y),res[-1]['side'])
json.dump(res,open('out/arrows65.json','w'))
