# audit66 — arrows de estrecho por componentes conexos oscuros (método distinto a audit65 arrows65.py)
import json,math,numpy as np
from PIL import Image
from scipy import ndimage as ndi
Image.MAX_IMAGE_PIXELS=None
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
d=json.load(open('mapdata66.json'));H=d['H'];S=d['S']
dark=im.max(axis=2)<55
lab,n=ndi.label(dark)
objs=ndi.find_objects(lab)
cands=[]
for i,sl in enumerate(objs):
    h=sl[0].stop-sl[0].start;w=sl[1].stop-sl[1].start
    if 24<=w<=60 and 12<=h<=34:
        area=(lab[sl]==i+1).sum();fill=area/(w*h)
        if 0.4<fill<0.9:cands.append((sl[1].start+w/2,sl[0].start+h/2,w,h,fill))
print(len(cands))
# asignar a lado más cercano
mids=[]
for s in S:
    a,b=s['a'],s['b']
    if a in H and b in H:mids.append(((H[a]['x']+H[b]['x'])/2,(H[a]['y']+H[b]['y'])/2,a,b,s['strait']))
out=[]
for cx,cy,w,h,f in cands:
    best=min(mids,key=lambda m:(m[0]-cx)**2+(m[1]-cy)**2);dd=math.hypot(best[0]-cx,best[1]-cy)
    out.append((round(cx),round(cy),w,h,round(f,2),best[2],best[3],round(dd),best[4]))
for o in sorted(out,key=lambda o:o[7]):print(o)
