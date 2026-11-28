exec(open('blocky.py').read().split("if __name__")[0])
import json, base64, math, io, random
from PIL import Image
random.seed(3)
MATS.update({
 'hul':((238,226,226),(206,192,194),(110,100,104)),
 'hpd':((196,178,182),(168,150,156),(90,80,84)),
 'tea':((64,150,160),(40,110,122),(18,52,58)),
 'hdk':((40,62,70),(28,44,50),(14,22,26)),
 'gls':((176,222,226),(120,176,186),(56,84,90)),
 'wnd':((52,64,78),(36,44,56),(18,22,28)),
 'mst':((120,124,130),(84,88,94),(40,42,46)),
 'mo':((58,58,66),(36,36,42),(16,16,20)),
 'mo2':((80,80,90),(56,56,64),(24,24,28)),
 'mol':((238,240,230),(200,202,192),(96,96,90)),
 'bs':((74,66,66),(52,46,46),(24,20,20)),
 'bsd':((56,50,52),(40,36,38),(18,16,16)),
 'ldg':((104,92,86),(78,68,64),(36,30,28)),
 'cwn':((26,22,22),(22,18,18),(10,8,8)),
 'clt':((240,184,100),(212,146,70),(110,70,30)),
 'vin':((70,112,52),(48,84,36),(22,40,16)),
})
d=json.load(open('data.json'))
def save(grid,name,T=10):
    render_grid(grid,name+'.png',T,True)
    d[name]=base64.b64encode(open(name+'.png','rb').read()).decode()
    print(name, len(grid[0]), len(grid))
def G(W,H): return [[None]*W for _ in range(H)]

# ---------- Barco Azul: bow left, raked flat bow, stair-panelled hull, compact stern superstructure ----------
W,H=84,22
g=G(W,H)
def put(x,y,m):
    if 0<=x<W and 0<=y<H: g[y][x]=m
bottom=19
for x in range(0,W-2):
    deck=round(9-4*max(0,(50-x)/50))   # deck rises toward the bow
    for y in range(deck,bottom+1):
        # bow raked: the top reaches forward, the waterline sits back
        if x < (y-deck)*1.15: continue
        put(x,y,'hul')
    put(x,deck,'tea') if x>=0 else None
for x in range(0,W-2):
    deck=round(9-4*max(0,(50-x)/50))
    for y in range(deck+1,bottom+1):
        if g[y][x] and (x+2*y)%9 in (0,1) and y<bottom-1: put(x,y,'hpd')
    if g[bottom][x]: put(x,bottom,'hdk')
    if g[bottom-1][x] and x>4: put(x,bottom-1,'tea')
for x in range(10,W-6,9): put(x,deck+3 if False else 12,'gls')
# stern superstructure: tiered decks with glass and dark bands
tiers=[(8,58,82),(6,61,81),(4,64,80),(2,67,78)]
for y0,x0,x1 in tiers:
    for x in range(x0,x1):
        put(x,y0,'hul'); put(x,y0+1,'gls' if (x-x0)%4 else 'wnd')
for y in range(0,2): put(72,y,'mst')
put(71,0,'mst'); put(73,1,'mst')
save(g,'barco')

# ---------- M.O.T.H-90 from above: a moth, four ducted rotors on each wing ----------
W,H=68,34
g=G(W,H)
def disc(cx,cy,r,m):
    for y in range(H):
        for x in range(W):
            if math.hypot(x-cx,y-cy)<=r+0.3 and not g[y][x]: g[y][x]=m
rot=[(9,10),(22,7),(9,24),(22,27)]
rot+= [(W-1-x,y) for x,y in rot]
# wings: rounded lobes around each rotor pair
for cx,cy in rot: disc(cx,cy,7.2,'mo')
for y in range(9,26):
    for x in range(12,W-12): g[y][x]=g[y][x] or 'mo'
# body and cockpit
for y in range(7,28):
    for x in range(28,40):
        g[y][x]='mo2'
for x in range(30,38): g[9][x]='gls'
for x in (31,34,37): g[11][x-1]='gls'; g[11][x]='gls'
for cx,cy in rot:
    for y in range(H):
        for x in range(W):
            dd=math.hypot(x-cx,y-cy)
            if dd<=5.6:
                if dd>4.6: g[y][x]='mo'
                elif dd<1.3 or abs(x-cx)<0.6 or abs(y-cy)<0.6: g[y][x]='mo2'
                else: g[y][x]='mol'
save(g,'moth')

# ---------- Bellum Castle, Castle de Castillon: openwork towers, hall, arch, arcade over the pit ----------
W,H=76,50
g=G(W,H)
def rect(x0,y0,x1,y1,m):
    for y in range(y0,y1):
        for x in range(x0,x1):
            if 0<=x<W and 0<=y<H: g[y][x]=m
def hollow(x0,y0,x1,y1,m,inner=None):
    rect(x0,y0,x1,y1,m)
    if inner is not None:
        for y in range(y0+1,y1-1):
            for x in range(x0+1,x1-1): g[y][x]=inner
# main body
rect(8,27,68,41,'bs')
for y in (27,31,35,39): rect(7,y,69,y+1,'ldg')
for x in range(10,67,4):
    for y in (28,32,36):
        if (x//4+y)%3==0: rect(x,y,x+2,y+3,'clt')
        else: rect(x,y,x+2,y+3,'cwn')
# arcade under the body: piers and open arches
for x in range(8,68,7):
    rect(x,41,x+3,50,'bs')
    rect(x+3,41,x+7,42,'bs')
    if x+3<68: rect(x+4,42,x+6,43,'bs')
# stairs up the middle
for i in range(9):
    rect(33+i//3*0,41+i,43,42+i,'ldg') if False else rect(34-i//2,41+i,42+i//2,42+i,'ldg')
# left tower, openwork, lantern top
hollow(12,6,22,27,'bs','cwn')
for x in (14,17,20):
    rect(x,7,x+1,26,'bs')
for y in (10,15,20,25): rect(12,y,22,y+1,'ldg')
for y in (12,17,22): rect(15,y,17,y+2,'clt')
for y in range(0,6):
    hw=[1,2,3,4,4,5][y]
    rect(17-hw,y,18+hw,y+1,'bs')
    if 0<y<5 and hw>1: rect(18-hw+1,y,17+hw,y+1,'cwn') if False else None
rect(16,1,19,5,'cwn'); rect(17,2,18,4,'bs')
# second tower behind, pointed
rect(23,12,28,27,'bsd')
for y in range(6,12):
    hw=(y-6)//2
    rect(25-hw,y,26+hw+ (0),y+1,'bsd')
rect(24,15,26,18,'cwn'); rect(24,21,26,24,'cwn')
# hall with sloped roof and a small spire
for y in range(14,27):
    hw=min(11,(y-14)+1)
    rect(39-hw,y,40+hw,y+1,'bsd' if y<20 else 'bs')
for x in range(30,49,3): rect(x,22,x+1,27,'ldg')
rect(37,8,42,14,'bs'); rect(38,9,41,13,'cwn'); rect(39,10,40,12,'clt')
for y in range(4,8):
    hw=(y-4)//2+1
    rect(39-hw+1,y,40+hw,y+1,'bs')
# round arch to the right of the hall
cx,cy,r=52,22,6
for y in range(14,27):
    for x in range(45,60):
        dd=math.hypot(x-cx,y-cy)
        if y<=cy and r-1.4<=dd<=r+0.4: g[y][x]='bs'
        if y>cy and x in (46,47,57,58): g[y][x]='bs'
for y in range(16,27): g[y][52]='bs'
# right tower with a rounded crown
hollow(58,8,67,27,'bs','cwn')
for x in (60,62,64): rect(x,9,x+1,26,'bs')
for y in (12,17,22): rect(58,y,67,y+1,'ldg')
for y in (14,19): rect(61,y,63,y+2,'clt')
for y in range(1,8):
    for x in range(56,69):
        dd=math.hypot((x-62.5)*0.9,(y-7.5)*1.3)
        if dd<=6.3 and (dd>5.0 or y>=6): g[y][x]='bs'
for x in range(57,69,2): g[1][x]=None if g[1][x] else None
rect(61,0,64,2,'bs')
# vines hanging off the body and in the arcade
for x in (11,19,30,46,54,63):
    L=random.randint(4,9)
    for y in range(39,min(50,39+L)):
        if x<W: g[y][x]='vin'
for x in range(8,68):
    if random.random()<0.25: g[41][x]=g[41][x] or 'vin'
save(g,'castle2',T=8)
# Chunks for the collapse: every 3x3 block chunk that has something in it.
C=3
chunks=[[cx,cy] for cy in range(0,H,C) for cx in range(0,W,C) if any(g[y][x] for y in range(cy,min(H,cy+C)) for x in range(cx,min(W,cx+C)))]
d['castle2_meta']={'w':W,'h':H,'c':C,'chunks':chunks}
print('chunks',len(chunks))

# ---------- Distant Horizons: per letter, one block, then 32 and 16 unit blocks, coloured from the picture ----------
lg=Image.open(io.BytesIO(base64.b64decode(d['logo']))).convert('RGBA')
rows=[(0,132,[0,129,245,362,439,554,672,800]),(132,219,[0,196,264,333,403,472,542,611,800])]
letters=[]
def avg(x0,y0,x1,y1):
    px=[lg.getpixel((x,y)) for y in range(y0,y1) for x in range(x0,x1)]
    op=[p for p in px if p[3]>120]
    if len(op)<0.4*len(px): return None
    r=sum(p[0] for p in op)//len(op); gg=sum(p[1] for p in op)//len(op); b=sum(p[2] for p in op)//len(op)
    return '#%02x%02x%02x'%(r,gg,b)
for y0,y1,cuts in rows:
    for i in range(len(cuts)-1):
        x0,x1=cuts[i],cuts[i+1]
        # tight box of the letter's opaque pixels
        xs=[x for x in range(x0,x1) for y in range(y0,y1,3) if lg.getpixel((x,y))[3]>120]
        ys=[y for y in range(y0,y1) for x in range(x0,x1,3) if lg.getpixel((x,y))[3]>120]
        bx0,bx1,by0,by1=min(xs),max(xs)+1,min(ys),max(ys)+1
        lv=[]
        c0=avg(bx0,by0,bx1,by1) or '#7a4a4a'
        lv.append([[bx0,by0,bx1-bx0,by1-by0,c0]])
        for s in (32,16,8):
            L=[]
            for yy in range(by0 - (by0 % s), by1, s):
                for xx in range(bx0 - (bx0 % s), bx1, s):
                    ax0,ay0,ax1,ay1=max(xx,bx0),max(yy,by0),min(xx+s,bx1),min(yy+s,by1)
                    if ax1<=ax0 or ay1<=ay0: continue
                    c=avg(ax0,ay0,ax1,ay1)
                    if c: L.append([ax0,ay0,ax1-ax0,ay1-ay0,c])
            lv.append(L)
        letters.append({'box':[bx0,by0,bx1-bx0,by1-by0],'lv':lv})
d['dh']=letters
print('dh blocks',[sum(len(l['lv'][k]) for l in letters) for k in range(4)])
json.dump(d,open('data.json','w'))
