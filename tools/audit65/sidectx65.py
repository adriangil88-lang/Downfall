import json,sys,math
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
im=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg')
d=json.load(open('mapdata.json'));H=d['H'];S=d['S']
SD={}
for s in S:SD[(s['a'],s['b'])]=s;SD[(s['b'],s['a'])]=s
def nbrs(h):
    out=[]
    for (a,b),s in SD.items():
        if a==h:out.append(b)
    return out
def ctx(a,b,fn,R=110,Z=5):
    cx,cy=int((H[a]['x']+H[b]['x'])/2),int((H[a]['y']+H[b]['y'])/2)
    raw=im.crop((cx-R,cy-R,cx+R,cy+R)).resize((2*R*Z,2*R*Z),Image.LANCZOS)
    c=raw.copy();dr=ImageDraw.Draw(c)
    for h in (a,b):
        for n in nbrs(h):
            if n not in H:continue
            A,B=H[h],H[n];D=math.hypot(B['x']-A['x'],B['y']-A['y']);L=D/math.sqrt(3)/2
            mx,my=(A['x']+B['x'])/2,(A['y']+B['y'])/2;ux,uy=-(B['y']-A['y'])/D,(B['x']-A['x'])/D
            p1=((mx+ux*L-(cx-R))*Z,(my+uy*L-(cy-R))*Z);p2=((mx-ux*L-(cx-R))*Z,(my-uy*L-(cy-R))*Z)
            s=SD[(h,n)];col='magenta' if s['rail'] else 'cyan' if s['river'] else 'yellow' if s['impassable'] or s['strait'] else None
            tgt=(set([h,n])==set([a,b]))
            if col or tgt:dr.line([p1,p2],fill=col or 'red',width=3 if not tgt else 5)
            if tgt and not col:dr.line([p1,p2],fill='red',width=2)
    for h in (a,b):
        x,y=(H[h]['x']-(cx-R))*Z,(H[h]['y']-(cy-R))*Z;dr.text((x,y),h,fill='red')
    W=Image.new('RGB',(4*R*Z,2*R*Z));W.paste(raw,(0,0));W.paste(c,(2*R*Z,0));W=W.resize((W.size[0]*2//3,W.size[1]*2//3));W.save(fn)
if __name__=='__main__':
    for p in sys.argv[1:]:
        a,b=p.split('|');ctx(a,b,'w_%s_%s.png'%(a,b))
