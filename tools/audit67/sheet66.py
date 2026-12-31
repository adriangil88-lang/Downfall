import json,sys
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
im=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')
d=json.load(open('mapdata66.json'));H=d['H']
def sheet(pairs,name,R=60,Z=3,cols=4):
    tiles=[]
    for a,b in pairs:
        A,B=H[a],H[b];mx,my=(A['x']+B['x'])//2,(A['y']+B['y'])//2
        t=im.crop((mx-R,my-R,mx+R,my+R)).resize((2*R*Z,2*R*Z),Image.LANCZOS);dr=ImageDraw.Draw(t)
        # marcar el lado con un pequeño punto fuera del centro? solo etiqueta
        import math
        dx,dy=B['x']-A['x'],B['y']-A['y'];L=math.hypot(dx,dy);ux,uy=dx/L,dy/L;tx,ty=-uy,ux;half=L/math.sqrt(3)/2
        for sg in (-1,1):
            ex,ey=(mx+tx*half*sg-(mx-R))*Z,(my+ty*half*sg-(my-R))*Z
            dr.ellipse((ex-4,ey-4,ex+4,ey+4),outline=(255,0,255),width=2)
        dr.rectangle((0,0,150,14),fill=(255,255,255));dr.text((2,1),a+'|'+b,fill=(0,0,0))
        tiles.append(t)
    rows=(len(tiles)+cols-1)//cols;W=Image.new('RGB',(cols*2*R*Z,rows*2*R*Z),(255,255,255))
    for i,t in enumerate(tiles):W.paste(t,((i%cols)*2*R*Z,(i//cols)*2*R*Z))
    W.save(name)
if __name__=='__main__':
    o=json.load(open('out/sweep66.json'))
    R=[x for x in o if x['eng_rail']];N=[x for x in o if not x['eng_rail']]
    c1=[(x['a'],x['b']) for x in N if x['rail_img']]+[(x['a'],x['b']) for x in R if not x['rail_weak']]
    for i in range(0,len(c1),6):sheet(c1[i:i+6],'out/sh_rail_%d.png'%(i//6),R=60,Z=3,cols=3)
    print(len(c1))
