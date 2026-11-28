# Stahlstern from Sandro's outline over the front photo (2026-11-27): a long cone with a short spike,
# a ring at the shoulder, a straight body with the hatch and spine, fins flaring out to a flat base.
# Drawn upright, then turned nose-right. Flat shaded (FLAT=1).
exec(open('blocky.py').read().split("if __name__")[0])
import json, base64
MATS['rk']=((80,83,80),(62,65,62),(30,32,30))
MATS['rkd']=((62,64,63),(48,50,49),(24,25,24))
MATS['rkl']=((118,124,116),(96,102,95),(44,48,44))
MATS['rkc']=((150,190,178),(118,158,148),(54,74,70))
MATS['eng']=((44,44,48),(32,32,36),(16,16,18))
VW=21; MID=10
rows=[]
def row(h, fn):
    r=[None]*VW
    for x in range(MID-h, MID+h+1): r[x]=fn(x-MID, h)
    rows.append(r)
# Spike.
for _ in range(3): row(0, lambda d,h: 'rkl')
# Cone, widening a little faster near the tip.
CONE=19
for i in range(CONE):
    h=round(1+6*((i+1)/CONE)**0.85)
    row(h, lambda d,hh,i=i: 'rkd' if d==0 else ('rkl' if abs(d)==hh and hh>2 and i%3==0 else 'rk'))
# Shoulder ring.
row(7, lambda d,h: 'rkl')
# Body: hatch near the top, a light spine down the middle, light panel columns and cyan lights.
BODY=11
for i in range(BODY):
    h=7
    def f(d,hh,i=i):
        if abs(d)<=1 and 1<=i<=5: return 'eng'
        if d==0: return 'rkl'
        if abs(d)==5 and i in (2,7): return 'rkc'
        if abs(d)==3: return 'rkl'
        return 'rk'
    row(h,f)
# Fins: the outline swings out to the base.
FLARE=9
for i in range(FLARE):
    t=(i+1)/FLARE; h=7+round(3*t**1.6)
    def f(d,hh,i=i):
        if d==0: return 'rkl'
        if abs(d)==hh: return 'rkl'
        if abs(d)==8 and i==FLARE-4: return 'rkc'
        if abs(d)==3: return 'rkl'
        return 'rk'
    row(h,f)
# Base: the fin feet slope in to a flat bottom ring, then the engine.
row(9, lambda d,h: 'rk' if abs(d)<8 else 'rkl')
row(6, lambda d,h: 'rkl')
row(4, lambda d,h: 'eng')
r=[None]*VW
for c in (-3,0,3):
    for dd in (-1,0,1): r[MID+c+dd]='eng'
rows.append(r)
VH=len(rows)
W,H=VH,VW
g=[[rows[VH-1-x][y] for x in range(W)] for y in range(H)]
render_grid(g,'stahl.png',10,True)
d=json.load(open('data.json'))
d['stahl']=base64.b64encode(open('stahl.png','rb').read()).decode()
json.dump(d,open('data.json','w'))
print('stahl',W,H)
