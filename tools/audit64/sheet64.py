import json,sys,math
from PIL import Image,ImageDraw
Image.MAX_IMAGE_PIXELS=None
HH=json.load(open('mapdata.json'))['H']
im=Image.open('/home/claude/work/vmod/images/Downfall Map.jpg')
def sheet(items,fn,cols=6,rows=5,half=70,scale=3):
    T=2*half*scale//2*2//2*1
    W=cols*(half*2*scale//2);H=rows*(half*2*scale//2)
    tile=half*scale  # 210
    S=Image.new('RGB',(cols*tile,rows*tile),'white');dr=ImageDraw.Draw(S)
    for n,it in enumerate(items[:cols*rows]):
        cx,cy=int(it['mx']),int(it['my'])
        c=im.crop((cx-half,cy-half,cx+half,cy+half)).resize((tile,tile),Image.LANCZOS)
        S.paste(c,((n%cols)*tile,(n//cols)*tile))
        x0,y0=(n%cols)*tile,(n//cols)*tile
        dr.rectangle([x0,y0,x0+tile-1,y0+tile-1],outline='black')
        dr.text((x0+3,y0+3),it['a']+'|'+it['b']+' '+it.get('tag',''),fill='red')
        A,Bh=HH[it['a']],HH[it['b']];dx,dy=Bh['x']-A['x'],Bh['y']-A['y'];L=math.hypot(dx,dy);dx/=L;dy/=L;tx,ty=-dy,dx;hf=L/math.sqrt(3)/2
        p1=(x0+tile//2+tx*hf*scale,y0+tile//2+ty*hf*scale);p2=(x0+tile//2-tx*hf*scale,y0+tile//2-ty*hf*scale)
        dr.line([p1,p2],fill='magenta',width=1)
    S.save(fn)
if __name__=='__main__':
    o=json.load(open('out/mapscan64.json'))
    kind=sys.argv[1];start=int(sys.argv[2]);fn=sys.argv[3]
    if kind=='extra':L=[dict(x,tag='ENGno') for x in o if not x['eng_rail'] and x['rail_det']]
    elif kind=='miss':L=[dict(x,tag='ENGrail') for x in o if x['eng_rail'] and not x['rail_det']]
    sheet(L[start:start+30],fn)
    print(len(L))
