exec(open('blocky.py').read().split("if __name__")[0])
import json, base64
def front(body):
    rows=[
     "....rrrrrrrr....",
     "...rwwwwwwwwr...",
     "...rwwwwwwwwr...",
     "..rrrrrrrrrrrr..",
     ".rrrrrrrrrrrrrr.",
     ".rLLrrkkkkrrLLr.",
     ".rrrrkkkkkkrrrr.",
     ".bbrrrrrrrrrrbb.",
     ".bb..........bb.",
    ]
    m={'r':body,'w':'win','L':'lit','k':'blk','b':'blk','.':None}
    g=[[None]*18]+[[None]+[m[c] for c in r]+[None] for r in rows]+[[None]*18]
    return g
d=json.load(open('data.json'))
for k,body in (('carf1','red'),('carf2','blu')):
    render_grid(front(body),f'{k}.png',10)
    d[k]=base64.b64encode(open(f'{k}.png','rb').read()).decode()
json.dump(d,open('data.json','w'))
from PIL import Image
a=Image.open('carf1.png'); b=Image.open('carf2.png'); c=Image.new('RGBA',(a.width*2+20,a.height),(60,100,160,255)); c.alpha_composite(a); c.alpha_composite(b,(a.width+20,0)); c.save('cfprev.png'); print(a.size)
