import json,math
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
im=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').convert('RGB')
d=json.load(open('mapdata66.json'));H=d['H'];S=d['S']
def seg(A,B,half):
    dx,dy=B['x']-A['x'],B['y']-A['y'];L=math.hypot(dx,dy);ux,uy=dx/L,dy/L;tx,ty=-uy,ux
    mx,my=(A['x']+B['x'])/2,(A['y']+B['y'])/2
    return (mx+tx*half,my+ty*half),(mx-tx*half,my-ty*half)
def tile(a,b,R=90,Z=2,flags=('river',)):
    A,B=H[a],H[b];cx,cy=int((A['x']+B['x'])/2),int((A['y']+B['y'])/2)
    t=im.crop((cx-R,cy-R,cx+R,cy+R)).resize((2*R*Z,2*R*Z),Image.LANCZOS);dr=ImageDraw.Draw(t)
    for s in S:
        if s['a'] not in H or s['b'] not in H:continue
        A2,B2=H[s['a']],H[s['b']]
        if abs((A2['x']+B2['x'])/2-cx)>R+60 or abs((A2['y']+B2['y'])/2-cy)>R+60:continue
        col=None
        for f,c in (('river',(255,0,255)),('strait',(0,170,0)),('impassable',(255,140,0))):
            if s.get(f):col=c
        if (s['a'],s['b'])==(a,b):col=(255,255,0) if col is None else (255,255,0)
        if col is None:continue
        h=math.hypot(B2['x']-A2['x'],B2['y']-A2['y'])/math.sqrt(3)/2
        p,q=seg(A2,B2,h)
        dr.line([((p[0]-(cx-R))*Z,(p[1]-(cy-R))*Z),((q[0]-(cx-R))*Z,(q[1]-(cy-R))*Z)],fill=col,width=2 if (s['a'],s['b'])!=(a,b) else 3)
    dr.rectangle((0,0,150,14),fill=(255,255,255));dr.text((2,1),a+'|'+b,fill=(0,0,0))
    return t
def sheet(pairs,name,cols=3,**k):
    ts=[tile(a,b,**k) for a,b in pairs];w=ts[0].width
    rows=(len(ts)+cols-1)//cols;W=Image.new('RGB',(cols*w,rows*w),(255,255,255))
    for i,t in enumerate(ts):W.paste(t,((i%cols)*w,(i//cols)*w))
    W.save(name)
