import json,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
H=json.load(open('out/hexes.json'));S=json.load(open('out/allsides.json'))
M=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(np.int16)
lum=(M[:,:,0]*0.3+M[:,:,1]*0.59+M[:,:,2]*0.11)
def rail_score(cx,cy,r=16):
    w=lum[cy-r:cy+r+1,cx-r:cx+r+1]
    wh=(w>238)
    # núcleo blanco rodeado de oscuro: pixel blanco con oscuro a ±3 px en horizontal o vertical o diagonal
    sc=0
    for dy in range(-r+3,r-2):
        for dx in range(-r+3,r-2):
            y,x=dy+r,dx+r
            if w[y,x]>238:
                for (a,b) in ((0,3),(3,0),(3,3),(3,-3)):
                    if w[y+a,x+b]<130 and w[y-a,x-b]<130:
                        sc+=1;break
    return sc
def blue_score(cx,cy,r=14):
    w=M[cy-r:cy+r+1,cx-r:cx+r+1]
    # azul de río: B alto, R bajo
    m=(w[:,:,2]>150)&(w[:,:,0]<110)&(w[:,:,1]>100)&(w[:,:,1]<190)
    return int(m.sum())
out=[]
for s in S:
    a,b=s['k'].split('|');ha,hb=H[a],H[b]
    cx,cy=int((ha['x']+hb['x'])/2),int((ha['y']+hb['y'])/2)
    if cx<30 or cy<30 or cx>6560 or cy>5060:continue
    out.append({**s,'rs':rail_score(cx,cy),'bs':blue_score(cx,cy)})
json.dump(out,open('out/mapscan.json','w'))
print(len(out))
