import json,sys
from PIL import Image,ImageDraw,ImageFont
H=json.load(open('out/hexes.json'));M=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg')
keys=sys.argv[1:-1];out=sys.argv[-1];R=130;tiles=[]
for k in keys:
    a,b=k.split('|');ha,hb=H[a],H[b];cx,cy=(ha['x']+hb['x'])//2,(ha['y']+hb['y'])//2
    im=M.crop((cx-R,cy-R,cx+R,cy+R)).resize((620,620),Image.LANCZOS);d=ImageDraw.Draw(im);k2=620/(2*R)
    for h,p in ((a,ha),(b,hb)):
        x,y=(p['x']-(cx-R))*k2,(p['y']-(cy-R))*k2;d.ellipse((x-5,y-5,x+5,y+5),outline=(255,0,255),width=2);d.text((x+8,y-5),h,fill=(255,0,255))
    # marca el punto medio del lado
    d.line((310-8,310,310+8,310),fill=(255,0,0),width=2);d.line((310,310-8,310,310+8),fill=(255,0,0),width=2)
    tiles.append(im)
sh=Image.new('RGB',(620*len(tiles),620),'white')
for i,t in enumerate(tiles):sh.paste(t,(i*620,0))
sh.save(out,quality=90)
