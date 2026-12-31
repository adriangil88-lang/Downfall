import cv2,numpy as np,json,math
im=cv2.imread('/home/claude/work/vmod/images/Downfall Map.jpg');g0=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);g=((g0<70)*255).astype(np.uint8)
k=cv2.imread('/home/claude/work/audit65/mapkey.png');kg=cv2.cvtColor(k,cv2.COLOR_BGR2GRAY)
crop=cv2.resize(kg[1345:1400,60:200],None,fx=0.5,fy=0.5,interpolation=cv2.INTER_AREA);crop=((crop<90)*255).astype(np.uint8)
d=json.load(open('mapdata66.json'));H=d['H'];S=d['S']
def rot(img,a):
    h,w=img.shape;diag=int(math.hypot(h,w))+4
    pad=cv2.copyMakeBorder(img,(diag-h)//2,(diag-h)//2,(diag-w)//2,(diag-w)//2,cv2.BORDER_CONSTANT,value=0)
    M=cv2.getRotationMatrix2D((pad.shape[1]/2,pad.shape[0]/2),a,1);r=cv2.warpAffine(pad,M,(pad.shape[1],pad.shape[0]),borderMode=cv2.BORDER_CONSTANT,borderValue=0)
    ys,xs=np.where(r>100);return r[ys.min()-2:ys.max()+3,xs.min()-2:xs.max()+3]
best=np.zeros(g.shape,np.float32);bang=np.zeros(g.shape,np.int16)
for a in range(0,360,6):
    t=rot(crop,a);r=cv2.matchTemplate(g,t,cv2.TM_CCOEFF_NORMED)
    # centrar
    oy,ox=t.shape[0]//2,t.shape[1]//2
    sub=best[oy:oy+r.shape[0],ox:ox+r.shape[1]];m=r>sub;sub[m]=r[m];bang[oy:oy+r.shape[0],ox:ox+r.shape[1]][m]=a
np.save('out/arrbest.npy',best);np.save('out/arrang.npy',bang)
mids={}
for s in S:
    a,b=s['a'],s['b']
    if a in H and b in H:mids[(a,b)]=((H[a]['x']+H[b]['x'])/2,(H[a]['y']+H[b]['y'])/2,s['strait'])
print('--- máximo de la respuesta NCC en ±70 px de cada estrecho del motor')
sc6=[]
for (a,b),(x,y,st) in mids.items():
    if not st:continue
    x,y=int(x),int(y);w=best[max(0,y-70):y+70,max(0,x-70):x+70];yy,xx=np.unravel_index(w.argmax(),w.shape)
    print(a,b,round(float(w.max()),3),'en',(x-70+xx if x>70 else xx,y-70+yy if y>70 else yy));sc6.append(float(w.max()))
print('--- máximos locales globales >= %.2f (NMS 60px), asignados al lado más cercano'%(min(sc6)*0.9))
thr=min(sc6)*0.9
ys,xs=np.where(best>=thr);pts=sorted(zip(best[ys,xs],xs,ys),reverse=True)
keep=[]
for s,x,y in pts:
    if all((x-q[1])**2+(y-q[2])**2>60**2 for q in keep):keep.append((float(s),int(x),int(y)))
print(len(pts),len(keep))
rows=[]
for s,x,y in keep:
    bst=min(mids.items(),key=lambda kv:(kv[1][0]-x)**2+(kv[1][1]-y)**2);dd=math.hypot(bst[1][0]-x,bst[1][1]-y)
    rows.append((round(s,3),x,y,bst[0][0]+'|'+bst[0][1],round(dd),bst[1][2],int(bang[y,x])))
json.dump(rows,open('out/arrows67_rows.json','w'))
for r in rows[:50]:print(r)
