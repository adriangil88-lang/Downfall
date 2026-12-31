import json,sys,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
D=json.load(open('out/sides.json'));H=D['hexes'];S=D['sides']
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
def feat(s):
    A=H[s['a']];B=H[s['b']];ax,ay,bx,by=A['x'],A['y'],B['x'],B['y']
    mx,my=(ax+bx)/2,(ay+by)/2;dx,dy=bx-ax,by-ay;L=np.hypot(dx,dy);nx,ny=dx/L,dy/L;tx,ty=-ny,nx
    # parche alrededor del punto medio, ±30 px a lo largo del lado, ±14 px perpendicular
    gray=0;blue=0;tot=0;dark=0
    for u in range(-30,31,2):
        for v in range(-14,15,2):
            x=int(mx+u*tx+v*nx);y=int(my+u*ty+v*ny)
            r,g,b=im[y,x];tot+=1
            if abs(r-g)<16 and abs(g-b)<16 and 100<r<205:gray+=1
            if b>r+25 and b>g-5 and r<190:blue+=1
            if r<90 and g<90 and b<90:dark+=1
    return gray/tot,blue/tot,dark/tot
rows=[]
for s in S:
    rows.append((s,feat(s)))
json.dump([{'k':s['a']+'|'+s['b'],'rail':s['rail'],'river':s['river'],'gray':f[0],'blue':f[1],'dark':f[2]} for s,f in rows],open('out/sidefeat.json','w'))
r=[f for s,f in rows if s['rail']];n=[f for s,f in rows if not s['rail']]
for i,name in enumerate(['gray','blue','dark']):
    print(name,'rail mean %.3f min %.3f | nonrail mean %.3f max %.3f'%(np.mean([x[i] for x in r]),np.min([x[i] for x in r]),np.mean([x[i] for x in n]),np.max([x[i] for x in n])))
