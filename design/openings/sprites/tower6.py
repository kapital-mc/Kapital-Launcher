from PIL import Image
W,H=6,9
h=Image.new('RGBA',(W,H),(0,0,0,0))
def p(x,y,c): h.putpixel((x,y),c+(255,))
R=[(110,108,112),(70,68,74)]; WD=[(196,150,98),(150,108,66)]; LIT=(255,224,136); ROCK=[(140,138,134),(100,98,96)]
for x in (2,3): p(x,0,R[0] if x==2 else R[1])
for x in range(1,5): p(x,1,R[0] if x<3 else R[1])
for x in range(0,6): p(x,2,R[1])
for y in (3,4):
    for x in range(1,5): p(x,y,WD[0] if x<3 else WD[1])
p(2,3,LIT); p(3,3,LIT)
for x in range(0,6): p(x,5,R[1])
for x in range(1,5): p(x,6,WD[1])
p(3,6,(92,62,38))
for x in range(1,5): p(x,7,ROCK[x%2])
for x in range(2,4): p(x,8,ROCK[(x+1)%2])
o=Image.new('RGBA',(W+2,H+2),(0,0,0,0)); o.paste(h,(1,1)); s2=o.copy().load(); op=o.load()
for y in range(H+2):
    for x in range(W+2):
        if s2[x,y][3]: continue
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            X,Y=x+dx,y+dy
            if 0<=X<W+2 and 0<=Y<H+2 and s2[X,Y][3]: op[x,y]=(40,26,22,255); break
o.save('tower6.png')
