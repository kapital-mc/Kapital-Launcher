# Re-render a low-res sprite in the style of the title: flat block faces with a vertical ramp,
# a light top edge per block, dark depth running down and to the left, thick black outline.
from PIL import Image
import sys
MATS = {  # name: (face top, face bottom, depth)
 'yel': ((255,214,92),(214,150,40),(120,78,22)),
 'wht': ((158,164,172),(104,110,118),(52,56,62)),
 'cu':  ((236,150,100),(170,88,52),(90,44,26)),
 'st': ((134,140,148),(90,96,104),(44,46,52)),
 'wd':  ((214,166,110),(150,104,62),(80,54,32)),
 'rf':  ((140,138,146),(86,84,92),(44,42,48)),
 'lit': ((228,204,128),(190,156,78),(100,80,40)),
 'rk':  ((168,166,160),(110,108,104),(60,58,56)),
 'red': ((122,130,74),(84,92,50),(40,44,24)),
 'blu': ((86,100,114),(54,64,76),(26,30,36)),
 'ros': ((176,112,104),(132,76,70),(66,38,34)),
 'win': ((112,150,170),(64,94,112),(30,44,54)),
 'whc': ((255,255,250),(206,202,194),(110,106,100)),
 'yls': ((255,214,92),(214,150,40),(120,78,22)),
 'gra': ((168,108,92),(118,70,58),(60,34,28)),
 'grd': ((138,86,72),(98,56,46),(50,28,22)),
 'grn': ((150,230,170),(70,170,110),(30,80,50)),
 'blk': ((70,70,78),(34,34,40),(18,18,22)),
}
def classify(c):
    r,g,b=c
    if max(r,g,b)<55: return None
    best=None;bd=1e9
    for k,(t,bm,_) in MATS.items():
        for ref in (t,bm,tuple((x+y)//2 for x,y in zip(t,bm))):
            d=sum((a-b)**2 for a,b in zip(c,ref))
            if d<bd: bd,best=d,k
    return best
def render(src, out, T=8, allow=None):
    im=Image.open(src).convert('RGBA'); W,H=im.size
    grid=[[None]*W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            r,g,b,a=im.getpixel((x,y))
            if a<128: continue
            m=classify((r,g,b))
            if allow and m not in allow: m=min(allow,key=lambda k:sum((a-b)**2 for a,b in zip((r,g,b),MATS[k][0])))
            grid[y][x]=m
    render_grid(grid,out,T)
GROUPS=[{'yel','whc'},{'wht','yls'}]
def same(a,b): return any(a in g and b in g for g in GROUPS)
def render_grid(grid,out,T=8,blocks=False):
    H=len(grid); W=len(grid[0])
    ys=[y for y in range(H) for x in range(W) if grid[y][x]]
    y0,y1=min(ys),max(ys)+1
    O=Image.new('RGBA',(W*T,H*T),(0,0,0,0)); P=O.load()
    D=T//2
    filled=lambda x,y: 0<=x<W and 0<=y<H and grid[y][x]
    # depth first
    for y in range(H):
        for x in range(W):
            m=grid[y][x]
            if not m: continue
            dc=MATS[m][2]
            for k in range(1,D+1):
                for yy in range(y*T+k, y*T+T+k):
                    for xx in range(x*T-k//2, x*T+T-k//2):
                        if 0<=xx<W*T and 0<=yy<H*T: P[xx,yy]=dc+(255,)
    # faces with a ramp over the whole object's height
    for y in range(H):
        for x in range(W):
            m=grid[y][x]
            if not m: continue
            t,b,_=MATS[m]
            for yy in range(y*T,y*T+T):
                f=(yy/T-y0)/(y1-y0)
                c=tuple(int(t[i]+(b[i]-t[i])*f) for i in range(3))
                for xx in range(x*T,x*T+T): P[xx,yy]=c+(255,)
            if not (filled(x,y-1) and grid[y-1][x]==m):
                hl=tuple(min(255,int(v*1.18+30)) for v in t)
                for xx in range(x*T,x*T+T): P[xx,y*T]=hl+(255,)
    if blocks:
        # every block shows its own edges, like placed blocks
        for y in range(H):
            for x in range(W):
                if not grid[y][x]: continue
                for k in range(T):
                    for (xx,yy) in ((x*T+T-1,y*T+k),(x*T+k,y*T+T-1)):
                        r,g_,b_,a_=P[xx,yy]; P[xx,yy]=(int(r*.8),int(g_*.8),int(b_*.8),255)
    # a dark seam where two materials meet, like the gaps between the title's letters
    for y in range(H):
        for x in range(W):
            m=grid[y][x]
            if not m: continue
            if x+1<W and grid[y][x+1] and grid[y][x+1]!=m and not same(m,grid[y][x+1]):
                for yy in range(y*T,y*T+T): P[x*T+T-1,yy]=(0,0,0,255); P[x*T+T,yy]=(0,0,0,255)
            if y+1<H and grid[y+1][x] and grid[y+1][x]!=m and not same(m,grid[y+1][x]):
                for xx in range(x*T,x*T+T): P[xx,y*T+T-1]=(0,0,0,255); P[xx,y*T+T]=(0,0,0,255)
    # black outline, T/4 thick
    A=O.copy(); Ap=A.load(); R=max(1,T//4)
    for yy in range(H*T):
        for xx in range(W*T):
            if Ap[xx,yy][3]: continue
            hit=False
            for dy in range(-R,R+1):
                for dx in range(-R,R+1):
                    X,Y=xx+dx,yy+dy
                    if 0<=X<W*T and 0<=Y<H*T and Ap[X,Y][3]: hit=True;break
                if hit: break
            if hit: P[xx,yy]=(0,0,0,255)
    O.save(out)

# The airship's style ("shaded pixel art"): one flat colour per cell, no outline, no block edges, no depth.
# Each patch of one material is lit from the top left: a band along its bottom and right edges takes the darker tone.
def render_flat(grid,out,T=1):
    H=len(grid); W=len(grid[0])
    comp=[[-1]*W for _ in range(H)]; boxes=[]
    for y in range(H):
        for x in range(W):
            if not grid[y][x] or comp[y][x]>=0: continue
            m=grid[y][x]; st=[(x,y)]; comp[y][x]=len(boxes); xs=[];ys=[]
            while st:
                a,b=st.pop(); xs.append(a); ys.append(b)
                for c,d in ((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                    if 0<=c<W and 0<=d<H and comp[d][c]<0 and grid[d][c]==m:
                        comp[d][c]=len(boxes); st.append((c,d))
            boxes.append((max(xs)-min(xs)+1, max(ys)-min(ys)+1))
    O=Image.new('RGBA',(W*T,H*T),(0,0,0,0)); P=O.load()
    for y in range(H):
        for x in range(W):
            m=grid[y][x]
            if not m: continue
            bw,bh=boxes[comp[y][x]]
            k=0 if min(bw,bh)<=2 else min(4,max(1,round(0.2*min(bw,bh))))
            def run(dx,dy):
                n=0; a,b=x,y
                while 0<=a<W and 0<=b<H and comp[b][a]==comp[y][x]: n+=1; a+=dx; b+=dy
                return n
            dark = k>0 and min(run(0,1),run(1,0))<=k
            c=MATS[m][1] if dark else MATS[m][0]
            for yy in range(y*T,y*T+T):
                for xx in range(x*T,x*T+T): P[xx,yy]=tuple(c)+(255,)
    O.save(out)
import os
if os.environ.get('FLAT'):
    _rg=render_grid
    def render_grid(grid,out,T=8,blocks=False): render_flat(grid,out,1)
if __name__=='__main__':
    render(sys.argv[1],sys.argv[2],int(sys.argv[3]) if len(sys.argv)>3 else 8)
