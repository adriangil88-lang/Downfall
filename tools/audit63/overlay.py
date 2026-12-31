import json,sys
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
D=json.load(open('out/sides.json'));H=D['hexes'];S=D['sides']
im=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg')
def crop(h,R=230,z=1.6):
    cx,cy=H[h]['x'],H[h]['y'];w=int(2*R*z)
    t=im.crop((cx-R,cy-R,cx+R,cy+R)).resize((w,w),Image.LANCZOS);d=ImageDraw.Draw(t)
    f=lambda x,y:((x-cx+R)*z,(y-cy+R)*z)
    for s in S:
        if not s['rail']:continue
        a,b=H[s['a']],H[s['b']]
        p,q=f(a['x'],a['y']),f(b['x'],b['y'])
        if (-50<p[0]<w+50 and -50<p[1]<w+50) or (-50<q[0]<w+50 and -50<q[1]<w+50):
            d.line([p,q],fill=(255,0,0),width=2)
    for k,v in H.items():
        p=f(v['x'],v['y'])
        if 0<=p[0]<w and 0<=p[1]<w:d.text((p[0]-12,p[1]+10),k,fill=(200,0,200))
    p=f(cx,cy);d.ellipse((p[0]-7,p[1]-7,p[0]+7,p[1]+7),outline=(0,0,255),width=2)
    return t
if __name__=='__main__':
    hs=sys.argv[2:];out=sys.argv[1];ts=[crop(h) for h in hs];w=ts[0].width
    cols=min(3,len(ts));rows=(len(ts)+cols-1)//cols
    W=Image.new('RGB',(cols*w,rows*w),'white')
    for i,t in enumerate(ts):W.paste(t,((i%cols)*w,(i//cols)*w))
    W.save(out,quality=85)
