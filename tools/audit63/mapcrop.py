import sys,json
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
hexes=json.load(open('out/hexes.json'))
x0,y0,x1,y1=map(int,sys.argv[1:5]);out=sys.argv[5];sc=float(sys.argv[6]) if len(sys.argv)>6 else 1
im=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg').crop((x0,y0,x1,y1))
d=ImageDraw.Draw(im)
for k,h in hexes.items():
    x,y=h['x']-x0,h['y']-y0
    if 0<=x<x1-x0 and 0<=y<y1-y0:
        d.text((x-14,y+25),k,fill=(255,0,255))
if sc!=1: im=im.resize((int(im.width*sc),int(im.height*sc)))
im.save(out,quality=85)
