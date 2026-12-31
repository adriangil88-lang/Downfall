import json,sys
from PIL import Image,ImageDraw,ImageFont
sides=json.load(open('out/sides40.json'))
H=json.load(open('out/hexes.json'))
M=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg')
R=170
tiles=[]
for s in sides:
    a,b=s['k'].split('|');ha,hb=H[a],H[b]
    cx,cy=(ha['x']+hb['x'])//2,(ha['y']+hb['y'])//2
    im=M.crop((cx-R,cy-R,cx+R,cy+R)).resize((420,420),Image.LANCZOS)
    d=ImageDraw.Draw(im);f=ImageFont.load_default()
    k=420/(2*R)
    for h,p in ((a,ha),(b,hb)):
        x,y=(p['x']-(cx-R))*k,(p['y']-(cy-R))*k
        d.ellipse((x-4,y-4,x+4,y+4),outline=(255,0,255),width=2);d.text((x+6,y-5),h,fill=(255,0,255),font=f)
    d.rectangle((0,0,419,419),outline=(0,0,0))
    d.text((4,4),s['k']+' '+s['flags'],fill=(220,0,0),font=f)
    tiles.append(im)
per=6
for i in range(0,len(tiles),per):
    sh=Image.new('RGB',(420*3,420*2),'white')
    for j,t in enumerate(tiles[i:i+per]):sh.paste(t,((j%3)*420,(j//3)*420))
    sh.save('out/sheets/t%d.jpg'%(i//per),quality=88)
print(len(tiles))
