exec(open('blocky.py').read().split("if __name__")[0])
import json, base64, math, random
random.seed(3)
W,H=26,20
g=[[None]*W for _ in range(H)]
cx,cy,r=10,10,8.4
for y in range(H):
    for x in range(W):
        if (x+.5-cx)**2+(y+.5-cy)**2<=r*r: g[y][x]='gra' if random.random()<0.7 else 'grd'
for x in range(6,9): g[8][x]='grn'
for x in range(12,15): g[8][x]='grn'
g[9][7]='grn'; g[9][13]='grn'
for x in range(7,14): g[13][x]='grn'
# hook on top
g[1][10]='st'; g[0][10]='st'
# arm and gun, pointing down to the right
for (x,y) in ((17,11),(18,11),(18,12),(19,12)): g[y][x]='st'
for i in range(6):
    g[12+i//2 if i<6 else 0][19+i]='blk'
    g[13+i//2][19+i]='blk'
grid=[[None]*(W+2)]+[[None]+r_+[None] for r_ in g]+[[None]*(W+2)]
GROUPS.append({'gra','grd'})
render_grid(grid,'guardian.png',10)
d=json.load(open('data.json')); d['guardian']=base64.b64encode(open('guardian.png','rb').read()).decode(); json.dump(d,open('data.json','w'))
from PIL import Image
a=Image.open('guardian.png'); c=Image.new('RGBA',a.size,(60,100,160,255)); c.alpha_composite(a); c.save('gprev.png'); print(a.size)
