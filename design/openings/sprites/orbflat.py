from PIL import Image
import math, json, base64
S=2.6
W,H=int(26*S),int(18*S)
im=Image.new('RGBA',(W,H),(0,0,0,0)); P=im.load()
Y=(212,164,44); Yd=(176,128,32); Wh=(220,216,206); Whd=(178,174,166); CU=(168,90,56); CUd=(130,64,40); ST=(140,146,156); STd=(96,102,112)
def put(x,y,c):
    if 0<=x<W and 0<=y<H: P[x,y]=c+(255,)
def ball(cx,cy,r,paint,rim=False):
    for y in range(H):
        for x in range(W):
            dx,dy=x+.5-cx,y+.5-cy
            d=math.hypot(dx,dy)
            if d>r: continue
            base,dark=paint(dx,dy,r)
            c=dark if (dx*0.7+dy*0.7)>r*0.42 else base
            if rim and d>r-1.2: c=tuple(int(v*0.78) for v in dark)
            put(x,y,c)
def centre(dx,dy,r):
    fx,fy=0,-0.05*r; d=math.hypot(dx-fx,dy-fy)
    if d<0.2*r: return Y,Yd
    if d<0.38*r: return Wh,Whd
    if abs(dx-fx)<1 or abs(dy-fy)<1: return Wh,Whd
    return Y,Yd
def side(out):
    def p(dx,dy,r):
        X,Y_=dx,dy
        if math.hypot(X,Y_)<0.36*r: return Y,Yd
        if abs(X)<1.1 and Y_<0: return Y,Yd
        if abs(Y_)<1.1 and out*X>0: return Y,Yd
        return Wh,Whd
    return p
s=S
# frame first (behind)
beam=int(12*s)
for x in range(int(1*s),int(25*s)): put(x,beam,ST); put(x,beam+1,STd)
for (x0,x1) in ((1,4),(5,8),(18,21),(22,25)):
    for y in range(beam-int(1.2*s),beam+int(1.4*s)):
        for x in range(int(x0*s),int(x1*s)): put(x,y,CU if y<beam+1 else CUd)
def leg(x0,y0,x1,y1):
    n=y1-y0
    for i in range(n+1):
        x=round(x0+(x1-x0)*i/n); put(x,y0+i,ST); put(x+1,y0+i,STd)
leg(int(10*s),beam+2,int(6.5*s),H-3); leg(int(13*s),beam+2,int(13*s),H-3); leg(int(16*s),beam+2,int(19.5*s),H-3)
for fx in (6.5,13,19.5):
    for x in range(int(fx*s)-4,int(fx*s)+5): put(x,H-2,ST); put(x,H-1,STd)
ball(4.6*s,7*s,4.4*s,side(-1)); ball(21.4*s,7*s,4.4*s,side(1))
ball(13*s,6.6*s,6.4*s,centre,rim=True)
im.save('orb-flat.png')
d=json.load(open('data.json')); d['orb_flat']=base64.b64encode(open('orb-flat.png','rb').read()).decode(); json.dump(d,open('data.json','w'))
c=Image.new('RGBA',im.size,(12,12,16,255)); c.alpha_composite(im); c.resize((W*6,H*6),Image.NEAREST).save('flatprev.png'); print(W,H)
