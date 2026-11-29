exec(open('blocky.py').read().split("if __name__")[0])
import json, base64, math
def blank(W,H): return [[None]*W for _ in range(H)]
def disc(g,cx,cy,r,paint):
    for y in range(len(g)):
        for x in range(len(g[0])):
            dx,dy=(x+.5-cx)/r,(y+.5-cy)/r
            if dx*dx+dy*dy<=1:
                m=paint(x+.5-cx,y+.5-cy,r)
                if m: g[y][x]=m
def centre_paint(fx,fy,lw=0.5):
    def p(x,y,r):
        d=math.hypot(x-fx*r,y-fy*r)
        if d<0.22*r: return 'yel'
        if d<0.42*r: return 'whc'
        if abs(x-fx*r)<lw or abs(y-fy*r)<lw: return 'whc'
        return 'yel'
    return p
def side_paint(out,fx,fy,lw=0.5,dot=0.32):
    def p(x,y,r):
        X,Y=x-fx*r,y-fy*r
        if math.hypot(X,Y)<dot*r: return 'yls'
        if abs(X)<lw and Y<0: return 'yls'
        if abs(Y)<lw and out*X>0: return 'yls'
        return 'wht'
    return p
def frame(g,beam,jets,legs,feet,top_strut):
    W=len(g[0])
    for x in range(1,W-1): 
        if g[beam][x] is None: g[beam][x]='st'
    for (x0,x1) in jets:
        for y in (beam-1,beam,beam+1):
            for x in range(x0,x1): g[y][x]='cu'
    for (x0,y0,x1,y1) in legs:
        n=y1-y0
        for i in range(n+1):
            x=round(x0+(x1-x0)*i/n); g[y0+i][x]='st'
    for (x0,x1,y) in feet:
        for x in range(x0,x1): g[y][x]='st'
    for (x,y0,y1) in top_strut:
        for y in range(y0,y1):
            if g[y][x] is None: g[y][x]='st'
def pad(g): W=len(g[0]); return [[None]*(W+2)]+[[None]+r+[None] for r in g]+[[None]*(W+2)]
out={}
# A: as in the photo, from slightly below: left balloon lower, right higher
g=blank(40,28)
frame(g,18,[(1,5),(7,11),(29,33),(35,39)],[(14,19,9,25),(20,19,20,25),(26,19,31,25)],[(7,12,26),(18,23,26),(29,34,26)],[(16,14,18),(24,14,18)])
disc(g,7,13,6.5,side_paint(-1,-0.05,-0.1)); disc(g,33,10,6.5,side_paint(1,0.05,-0.1))
disc(g,20,9.5,9.5,centre_paint(-0.1,-0.12))
out['a']=pad(g)
# B: chunky and simple, few blocks, level balloons
g=blank(24,17)
frame(g,11,[(1,4),(5,8),(16,19),(20,23)],[(9,12,6,15),(12,12,12,15),(15,12,18,15)],[],[])
for x in range(5,8): g[16][x]='st'
for x in range(11,14): g[16][x]='st'
for x in range(17,20): g[16][x]='st'
disc(g,4,7,4.0,side_paint(-1,0.1,0,0.5,0.4)); disc(g,20,7,4.0,side_paint(1,-0.1,0,0.5,0.4))
disc(g,12,6,5.6,centre_paint(0,-0.05,0.5))
out['b']=pad(g)
# C: same layout as A, built block by block (each block shows its edges)
out['c']=out['a']
d=json.load(open('data.json'))
for k,gr in out.items():
    render_grid(gr,f'orb-{k}.png',10 if k!='b' else 14,blocks=(k=='c'))
    d['orb_'+k]=base64.b64encode(open(f'orb-{k}.png','rb').read()).decode()
    print(k,len(gr[0]),len(gr))
json.dump(d,open('data.json','w'))
from PIL import Image
ims=[Image.open(f'orb-{k}.png') for k in 'abc']
c=Image.new('RGBA',(sum(i.width for i in ims)+80,max(i.height for i in ims)),(60,100,160,255)); x=0
for i in ims: c.alpha_composite(i,(x,0)); x+=i.width+40
c.thumbnail((1500,600)); c.save('orbprev.png')

# Flat: plain blocks like the first sprite, no outline, no depth, a slight tone per block.
FLAT={'yel':(232,184,48),'whc':(236,232,222),'wht':(236,232,222),'yls':(232,184,48),'cu':(184,100,63),'st':(160,166,176)}
def render_flat(grid,out,T=8):
    import random
    random.seed(5)
    H=len(grid); W=len(grid[0])
    im=Image.new('RGBA',(W*T,H*T),(0,0,0,0)); P=im.load()
    for y in range(H):
        for x in range(W):
            m=grid[y][x]
            if not m: continue
            k=1+(random.random()-.5)*0.07
            c=tuple(min(255,int(v*k)) for v in FLAT[m])
            for yy in range(y*T,y*T+T):
                for xx in range(x*T,x*T+T): P[xx,yy]=c+(255,)
    im.save(out)
render_flat(out['b'],'orb-flat.png',8)
d=json.load(open('data.json')); d['orb_flat']=base64.b64encode(open('orb-flat.png','rb').read()).decode(); json.dump(d,open('data.json','w'))
a=Image.open('orb-flat.png'); c=Image.new('RGBA',a.size,(12,12,16,255)); c.alpha_composite(a); c.resize((a.width*2,a.height*2),Image.NEAREST).save('flatprev.png')
