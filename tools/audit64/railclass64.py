import json,math,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
im=np.asarray(Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')).astype(int)
R,G,B=im[...,0],im[...,1],im[...,2]
white=(R>=240)&(G>=238)&(B>=228)
dark=(np.maximum(np.maximum(R,G),B)<165)&(np.abs(R-B)<45)
o=json.load(open('out/mapscan64.json'));d=json.load(open('mapdata.json'));H=d['H']
def line(x,l):
    A,Bh=H[x['a']],H[x['b']];dx,dy=Bh['x']-A['x'],Bh['y']-A['y'];L=math.hypot(dx,dy);dx/=L;dy/=L;tx,ty=-dy,dx;half=int(L/math.sqrt(3)/2)
    return dx,dy,tx,ty,half
for x in o:
    dx,dy,tx,ty,half=line(x,0)
    # perfil a lo largo del lado: blanco si hay píxel blanco a ±2 laterales
    prof=[]
    for i in range(-half+6,half-5):
        w=False;
        for l in (-2,-1,0,1,2):
            px=int(round(x['mx']+tx*i+dx*l));py=int(round(x['my']+ty*i+dy*l))
            if white[py,px]:w=True;break
        prof.append(w)
    # corridas
    runs=[];i=0
    while i<len(prof):
        if prof[i]:
            j=i
            while j+1<len(prof) and prof[j+1]:j+=1
            runs.append((i,j));i=j+1
        else:i+=1
    score=0
    for (i,j) in runs:
        if j-i+1>14:continue   # demasiado largo = nieve/blanco
        okL=okR=False
        for off in range(2,8):
            for (k,flag) in ((i-off,'L'),(j+off,'R')):
                if 0<=k<len(prof):
                    ii=k-half+6
                    for l in (-1,0,1):
                        px=int(round(x['mx']+tx*ii+dx*l));py=int(round(x['my']+ty*ii+dy*l))
                        if dark[py,px]:
                            if flag=='L':okL=True
                            else:okR=True
        if okL and okR:score+=1
    x['rail_det']=score>=1;x['runs']=len(runs)
json.dump(o,open('out/mapscan64.json','w'))
yes=[x for x in o if x['eng_rail']];no=[x for x in o if not x['eng_rail']]
print('eng rail',len(yes),'det miss',sum(1 for x in yes if not x['rail_det']),' eng no',len(no),'det extra',sum(1 for x in no if x['rail_det']))
