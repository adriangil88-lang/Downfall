import json,sys,math
from PIL import Image,ImageDraw
sys.path.insert(0,'.')
Image.MAX_IMAGE_PIXELS=None
im=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg')
d=json.load(open('mapdata65.json'));H=d['H'];S=d['S']
SD={}
for s in S:SD[(s['a'],s['b'])]=s;SD[(s['b'],s['a'])]=s
def tile(a,b,R=75,Z=3,label=''):
    cx,cy=int((H[a]['x']+H[b]['x'])/2),int((H[a]['y']+H[b]['y'])/2)
    raw=im.crop((cx-R,cy-R,cx+R,cy+R)).resize((2*R*Z,2*R*Z),Image.LANCZOS);c=raw.copy();dr=ImageDraw.Draw(c)
    A,B=H[a],H[b];D=math.hypot(B['x']-A['x'],B['y']-A['y']);L=D/math.sqrt(3)/2
    mx,my=(A['x']+B['x'])/2,(A['y']+B['y'])/2;ux,uy=-(B['y']-A['y'])/D,(B['x']-A['x'])/D
    p1=((mx+ux*L-(cx-R))*Z,(my+uy*L-(cy-R))*Z);p2=((mx-ux*L-(cx-R))*Z,(my-uy*L-(cy-R))*Z)
    s=SD[(a,b)];col='magenta' if s['rail'] else 'cyan' if s['river'] else 'red'
    dr.line([p1,p2],fill='red',width=3)
    dr.text((6,6),label+' '+a+'|'+b+(' R' if s['river'] else '')+(' T' if s['rail'] else ''),fill='yellow')
    return raw,c
def sheet(pairs,fn,cols=3):
    ts=[tile(a,b,label=l) for a,b,l in pairs]
    w,h=ts[0][0].size;rows=(len(ts)+cols-1)//cols
    W=Image.new('RGB',(cols*2*w,rows*h),'white')
    for i,(r,c) in enumerate(ts):
        x=(i%cols)*2*w;y=(i//cols)*h;W.paste(r,(x,y));W.paste(c,(x+w,y))
    W.save(fn);print(fn,W.size)
if __name__=='__main__':
    pass
