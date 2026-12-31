import json,sys
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
im=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg')
d=json.load(open('mapdata.json'));H=d['H'];S=d['S']
def ctx(a,b,fn,R=260,Z=2.4):
    cx,cy=int((H[a]['x']+H[b]['x'])/2),int((H[a]['y']+H[b]['y'])/2)
    c=im.crop((cx-R,cy-R,cx+R,cy+R));c=c.resize((int(2*R*Z),int(2*R*Z)),Image.LANCZOS);dr=ImageDraw.Draw(c)
    for s in S:
        A,B=H.get(s['a']),H.get(s['b'])
        if not A or not B:continue
        mx,my=(A['x']+B['x'])/2,(A['y']+B['y'])/2
        if abs(mx-cx)<R and abs(my-cy)<R:
            x,y=(mx-(cx-R))*Z,(my-(cy-R))*Z
            col='magenta' if s['rail'] else ('cyan' if s['river'] else None)
            if (s['a'],s['b'])==(a,b) or (s['a'],s['b'])==(b,a):dr.ellipse([x-9,y-9,x+9,y+9],outline='red',width=3)
            if s['rail']:dr.line([x-6,y,x+6,y],fill='magenta',width=3);dr.line([x,y-6,x,y+6],fill='magenta',width=3)
    c.save(fn)
for a,b in [x.split('|') for x in sys.argv[1:]]:ctx(a,b,'ctx_%s_%s.png'%(a,b))
