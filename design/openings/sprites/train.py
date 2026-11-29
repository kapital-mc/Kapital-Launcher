exec(open('blocky.py').read().split("if __name__")[0])
import json, base64
N=30
def car(kind):
    g=[[None]*N for _ in range(10)]
    rows={0:'wht',1:'wht',2:'wht',3:'blk',4:'blk',5:'wht',6:'ros',7:'st',8:'st',9:'blk'}
    for y in range(10):
        x0,x1=0,N
        if kind=='nose': x0={0:7,1:4,2:2,3:1,9:2}.get(y,0)
        if kind=='tail': x1=N-{0:2,1:1,9:1}.get(y,0)
        if y==9: x0=max(x0,1); x1=min(x1,N-1)
        for x in range(x0,x1):
            m=rows[y]
            if y in (3,4) and (x%4) in (1,2) and 2<x<N-2: m='win'
            if kind=='nose' and y==3 and x<6: m='win'
            g[y][x]=m
    return [[None]*N]+g+[[None]*N]
d=json.load(open('data.json'))
for k in ('nose','mid','tail'):
    render_grid(car(k),f'train-{k}.png',10,True)
    d['train_'+k]=base64.b64encode(open(f'train-{k}.png','rb').read()).decode()
json.dump(d,open('data.json','w'))
from PIL import Image
ims=[Image.open(f'train-{k}.png') for k in ('nose','mid','tail')]
c=Image.new('RGBA',(sum(i.width for i in ims),ims[0].height),(20,20,24,255)); x=0
for i in ims: c.alpha_composite(i,(x,0)); x+=i.width
c.save('trainprev.png')
