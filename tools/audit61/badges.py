from PIL import Image
import numpy as np, json, subprocess, sys
D='/home/claude/work/vmod/images/'
defs=json.load(open('/tmp/unitdefs.json'))
def badge(path):
    try: im=Image.open(D+path).convert('RGBA')
    except Exception as e: return None
    a=np.array(im).astype(int)
    reg=a[0:35,55:90]
    m=(reg[:,:,3]>200)&(reg[:,:,0]>225)&(reg[:,:,1]>140)&(reg[:,:,1]<235)&(reg[:,:,2]<90)
    n=int(m.sum())
    el=con=False
    if n>=25:
        g=reg[m][:,1].mean()
        if g>185: el=True
        else: con=True
    # barril (suministro): zona arriba-izquierda, tonos marrones/naranja oscuro
    r2=a[0:35,0:35]
    mb=(r2[:,:,3]>200)&(r2[:,:,0]>120)&(r2[:,:,0]<235)&(r2[:,:,1]>50)&(r2[:,:,1]<140)&(r2[:,:,2]<90)&(r2[:,:,0]-r2[:,:,2]>70)
    sup=int(mb.sum())>=40
    return dict(el=el,con=con,sup=sup,n=n,nb=int(mb.sum()))
out={}
for gp,d in defs.items():
    out[gp]={'front':badge(d['front']) if d['front'] else None,'back':badge(d['back']) if d['back'] else None}
json.dump(out,open('/tmp/badges.json','w'))
print(len(out))
