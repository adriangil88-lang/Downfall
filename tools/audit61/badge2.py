import json,os,sys
import numpy as np
from PIL import Image
d='/home/claude/work/app/img/'
defs=json.load(open('/tmp/unitdefs.json'))
def crop(fn):
    im=Image.open(d+fn).convert('RGBA');bg=Image.new('RGBA',im.size,(128,128,128,255));bg.alpha_composite(im)
    im=bg.convert('L').resize((190,190));a=np.asarray(im,dtype=float)[10:75,8:50]
    return a
def norm(a):
    a=a-a.mean();return a/(np.linalg.norm(a)+1e-9)
tmpl=norm(crop('OKH Security (x6).png'))
tmpl2=norm(crop('OKW Festung (x9)b.png'))
out={}
items=defs.values() if isinstance(defs,dict) else defs
for u in items:
    r={}
    for s in ('front','back'):
        fn=u.get(s)
        if not fn or not os.path.exists(d+fn):continue
        a=norm(crop(fn));sc=max(float((a*tmpl).sum()),float((a*tmpl2).sum()))
        r[s]=sc
    out[u['gpid']]=r
json.dump(out,open('/tmp/badge2.json','w'))
