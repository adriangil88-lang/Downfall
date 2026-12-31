import json,sys
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
D=json.load(open('out/sides.json'));H=D['hexes']
im=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg')
def sheet(items,out,cols=5,R=70,z=1.9):
    w=int(2*R*z);n=len(items);rows=(n+cols-1)//cols
    W=Image.new('RGB',(cols*w,rows*(w+16)),'white');d=ImageDraw.Draw(W)
    for i,(k,label) in enumerate(items):
        a,b=k.split('|');mx=(H[a]['x']+H[b]['x'])//2;my=(H[a]['y']+H[b]['y'])//2
        t=im.crop((mx-R,my-R,mx+R,my+R)).resize((w,w),Image.LANCZOS)
        td=ImageDraw.Draw(t)
        # marca el punto medio y los centros (flecha pequeña)
        for h,col in ((a,(255,0,255)),(b,(0,160,0))):
            x=(H[h]['x']-mx+R)*z;y=(H[h]['y']-my+R)*z
            td.ellipse((x-4,y-4,x+4,y+4),outline=col,width=2) if 0<=x<w and 0<=y<w else None
        td.rectangle((w/2-3,w/2-3,w/2+3,w/2+3),outline=(255,0,0))
        c,r=i%cols,i//cols;W.paste(t,(c*w,r*(w+16)));d.text((c*w+3,r*(w+16)+w+2),k+' '+label,fill=(0,0,0))
    W.save(out,quality=85)
if __name__=='__main__':
    spec=json.load(open(sys.argv[1]));sheet([(a,b) for a,b in spec],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 6)
