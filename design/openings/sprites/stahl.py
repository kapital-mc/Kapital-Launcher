exec(open('blocky.py').read().split("if __name__")[0])
import json, base64
MATS['gun']=((104,98,88),(70,66,60),(34,32,30))
MATS['gnd']=((78,74,68),(52,50,46),(26,24,22))
MATS['gld']=((222,178,92),(176,132,58),(92,66,28))
MATS['cu2']=((208,126,84),(196,116,76),(84,42,26))
MATS['cud']=((150,84,56),(140,78,52),(56,28,18))
MATS['cwn']=((40,30,26),(40,30,26),(20,14,12))
GROUPS_EXTRA=None
d=json.load(open('data.json'))
def save(grid,name,T=10):
    render_grid(grid,name+'.png',T,True)
    d[name]=base64.b64encode(open(name+'.png','rb').read()).decode()
# ---- Stahlstern (Sandro's screenshots, 2026-11-27): a short antenna, a rounded dark lid, a ring,
# a tall cabin of light and dark steel with cyan lights and a dark door, four beams that start halfway
# down the cabin and run out to dark feet, a dark engine ring. Drawn upright, then turned nose-right.
MATS['stl']=((156,158,154),(124,126,122),(60,62,60))
MATS['std']=((96,98,96),(76,78,76),(36,38,36))
MATS['cyn']=((176,240,228),(120,200,190),(50,90,86))
MATS['eng']=((52,52,56),(36,36,40),(16,16,18))
VW=31; MID=15
rows=[]
def row(half, fn):
    r=[None]*VW
    for x in range(MID-half, MID+half+1): r[x]=fn(x-MID, half)
    rows.append(r)
for _ in range(3): row(0, lambda d,h: 'std')
for h in (1,1,2,2,3,4,5,6,6,7,7,8,8,8):
    row(h, lambda d,hh: 'stl' if abs(d)==hh and hh>2 else 'std')
row(8, lambda d,h: 'stl')
CAB=26
cab0=len(rows)
for i in range(CAB):
    h = 8 if i<3 or i>=CAB-3 else 9
    def f(d,hh,i=i):
        if i in (4,14) and abs(d)==hh-1: return 'cyn'
        if abs(d)<=1 and 4<=i<=10: return 'eng'
        if d==0: return 'std'
        return 'std' if abs(d)%3==0 or abs(d)==hh else 'stl'
    row(h,f)
eng0=len(rows)
for h in (6,6):
    row(h, lambda d,hh: 'eng')
# dark thrusters: three bells under the engine ring, widening downward
for k in range(3):
    r=[None]*VW
    for c in (-4,0,4):
        for dd in range(-1-(k>0),2+(k>0)):
            r[MID+c+dd]='eng' if k<2 else 'blk'
    rows.append(r)
# the four beams: from halfway down the cabin out to dark feet level with the engine
for i in range(CAB//2, len(rows)):
    k=i-(cab0+CAB//2)
    reach=min(5, k+1)
    for side in (-1,1):
        start = 10
        for j in range(start, start+reach):
            x=MID+side*j
            if rows[i][x] is None:
                rows[i][x] = 'eng' if i>=eng0 else ('stl' if 0<j-start<reach-1 else 'std')
    if i==cab0+CAB//2+5:
        rows[i][MID-14]='cyn'; rows[i][MID+14]='cyn'
VH=len(rows)
# turn it nose-right: the top row becomes the right column
W,H=VH,VW
g=[[rows[VH-1-x][y] for x in range(W)] for y in range(H)]
C=MID
save([[None]*W]+g+[[None]*W],'stahl')
print('stahl grid',W,H+2)
# golden plume behind the bell
def plume(n):
    PW=14
    f=[[None]*PW for _ in range(H)]
    for x in range(PW):
        h=5+((PW-1-x)*4)//PW + (1 if (x+n)%3==0 else 0)
        for y in range(C-h,C+h+1):
            f[y][x]='lit' if x>PW-5 else 'gld'
    return [[None]*PW]+f+[[None]*PW]
save(plume(0),'plume0'); save(plume(1),'plume1')
# ---- Copper crane (Luxemburg): leg tile, cab, jib tile. One block = 8 logo units.
leg=[[None]*6 for _ in range(6)]
for y in range(6):
    for x in (0,1,4,5): leg[y][x]='cu2'
for x in range(6): leg[5][x]='cud'
save(leg,'cleg')
cab=[[None]*10 for _ in range(9)]
for x in range(10):
    if x%2==0: cab[0][x]='cud'
    cab[1][x]='cud'
for y in range(2,8):
    for x in range(1,9): cab[y][x]='cu2'
for y in (3,4):
    for x in (2,3,6,7): cab[y][x]='cwn'
for x in range(10): cab[6][x]='cud'
for x in range(2,8): cab[8][x]='cu2'
save(cab,'ccab')
jib=[[None]*4 for _ in range(2)]
for x in range(4): jib[0][x]='cu2'
jib[1][0]='cud'; jib[1][3]='cud'
save(jib,'cjib')
json.dump(d,open('data.json','w'))
from PIL import Image
ims=[Image.open(n+'.png') for n in ('plume0','stahl','ccab','cleg','cjib')]
c=Image.new('RGBA',(sum(i.width for i in ims)+40,max(i.height for i in ims)),(14,14,16,255)); x=0
for i in ims: c.alpha_composite(i,(x,0)); x+=i.width+10
c.save('stahlprev.png'); print(c.size)
