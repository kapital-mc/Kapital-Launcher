from PIL import Image
import math, random
random.seed(4)
W,H=32,23
im=Image.new('RGBA',(W,H),(0,0,0,0))
L=(-0.5,-0.65,0.58); n=math.sqrt(sum(c*c for c in L)); L=tuple(c/n for c in L)
YEL=[(150,96,24),(206,146,34),(240,188,56),(250,206,80)]
WIN=[(150,96,24),(196,134,30),(222,160,40),(236,180,52)]
YS=[(150,96,24),(200,140,32),(230,174,48),(244,196,64)]
WHT=[(150,142,132),(200,194,184),(232,228,220),(255,252,244)]
def tone(pal,s):
    i=min(len(pal)-1,max(0,int(s*len(pal))))
    return pal[i]
def put(x,y,c,a=255):
    if 0<=x<W and 0<=y<H: im.putpixel((x,y),c+(a,) if len(c)==3 else c)
def sphere(cx,cy,r,paint):
    for y in range(H):
        for x in range(W):
            dx=(x+.5-cx)/r; dy=(y+.5-cy)/r; d2=dx*dx+dy*dy
            if d2>1: continue
            dz=math.sqrt(1-d2)
            nl=max(0,dx*L[0]+dy*L[1]+dz*L[2])
            s=0.12+0.88*nl
            s+= (random.random()-.5)*0.06   # block texture
            pal=paint(dx,dy,dz)
            c=tone(pal,s)
            if d2>0.8: c=tuple(int(v*0.72) for v in tone(pal,s*0.8))  # rim
            put(x,y,c)
def basis(f):
    n=math.sqrt(sum(c*c for c in f)); f=tuple(c/n for c in f)
    # tangent directions at the front point: right (h) and up (v)
    h=(f[2],0,-f[0]); n=math.sqrt(sum(c*c for c in h)); h=tuple(c/n for c in h)
    v=(f[1]*h[2]-f[2]*h[1], f[2]*h[0]-f[0]*h[2], f[0]*h[1]-f[1]*h[0])
    if v[1]>0: v=tuple(-c for c in v)   # screen up is -y
    return f,h,v
dot=lambda p,q: p[0]*q[0]+p[1]*q[1]+p[2]*q[2]
CF=basis((-0.12,-0.18,0.98))
def centre(dx,dy,dz):
    fx,fy=-0.08,-0.14; r=math.hypot(dx-fx,dy-fy)
    if r<0.2: return WIN
    if r<0.38: return WHT
    if abs(dx-fx)<0.08 or abs(dy-fy)<0.08: return WHT
    return YEL
def sidep_for(f,out):
    fx,fy=f[0]*1.6,f[1]*1.6
    def p(dx,dy,dz):
        r=math.hypot(dx-fx,dy-fy)
        if r<0.34: return YS
        if abs(dx-fx)<0.12 and dy<fy: return YS
        if abs(dy-fy)<0.12 and out*(dx-fx)>0: return YS
        return WHT
    return p
ST=[(220,226,234),(150,156,166),(96,100,110)]
for x in (13,18):
    for y in range(12,15): put(x,y,ST[2])
sphere(5.5,10,4.4,sidep_for((-0.1,-0.15,0.98),-1)); sphere(26.5,10,4.4,sidep_for((0.1,-0.15,0.98),1))
sphere(16,8,7.4,centre)
for x in range(1,31): put(x,15,ST[0])
for x in range(1,31): put(x,16,ST[2])
CU=[(120,56,32),(184,100,62),(226,146,96)]
for cx in (2.5,6.5,25.5,29.5):
    x0=int(cx-1.5)
    for y in range(14,18):
        for x in range(x0,x0+3):
            put(x,y,CU[2] if y==14 else CU[1] if y==15 else CU[0])
def leg(x0,y0,x1,y1):
    steps=y1-y0
    for i in range(steps+1):
        x=round(x0+(x1-x0)*i/steps); put(x,y0+i,ST[1])
leg(11,17,8,21); leg(20,17,23,21); leg(15,17,15,21)
for fx in (8,15,23):
    for x in range(fx-1,fx+2): put(x,22,ST[2])
src=im.copy(); sp=src.load()
o=Image.new('RGBA',(W+2,H+2),(0,0,0,0)); o.paste(im,(1,1)); s2=o.copy().load(); op=o.load()
for y in range(H+2):
    for x in range(W+2):
        if s2[x,y][3]: continue
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            X,Y=x+dx,y+dy
            if 0<=X<W+2 and 0<=Y<H+2 and s2[X,Y][3]: op[x,y]=(40,26,22,255); break
o.save('ship6.png'); o.resize(((W+2)*12,(H+2)*12),Image.NEAREST).save('ship6-big.png')
