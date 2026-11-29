from PIL import Image
import base64, json, sys
def car(body, name):
    W,H=22,9
    im=Image.new('RGBA',(W,H),(0,0,0,0))
    B=[tuple(min(255,int(c*k)) for c in body) for k in (1.25,1.0,0.7)]
    GL=(150,200,230); GLD=(80,120,150); TY=(30,30,34); RIM=(150,150,158); WING=(40,40,46)
    def p(x,y,c): im.putpixel((x,y),c+(255,))
    # rear wing
    for x in range(0,4): p(x,1,WING)
    p(1,2,WING); p(2,2,WING)
    # body: low wedge, nose to the right
    for x in range(1,21):
        top=4 if x<8 else (3 if x<14 else 4 + (x-14)//3)
        for y in range(top,7):
            p(x,y,B[0] if y==top else B[1] if y<6 else B[2])
    # cockpit
    for x in range(8,13): p(x,2,B[1])
    p(9,3,GL); p(10,3,GL); p(11,3,GLD); p(12,3,GLD)
    # stripe
    for x in range(2,20): 
        if im.getpixel((x,5))[3]: p(x,5,(240,236,228))
    # wheels
    for cx in (4,16):
        for x in range(cx-2,cx+2):
            for y in (6,7,8): p(x,y,TY)
        p(cx-1,7,RIM); p(cx,7,RIM)
    o=Image.new('RGBA',(W+2,H+2),(0,0,0,0)); o.paste(im,(1,1)); s2=o.copy().load(); op=o.load()
    for y in range(H+2):
        for x in range(W+2):
            if s2[x,y][3]: continue
            for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                X,Y=x+dx,y+dy
                if 0<=X<W+2 and 0<=Y<H+2 and s2[X,Y][3]: op[x,y]=(24,18,18,255); break
    o.save(name); o.resize(((W+2)*10,(H+2)*10),Image.NEAREST).save(name.replace('.png','-big.png'))
car((214,80,72),'car1.png'); car((60,128,214),'car2.png')
d=json.load(open('data.json'))
d['car1']=base64.b64encode(open('car1.png','rb').read()).decode()
d['car2']=base64.b64encode(open('car2.png','rb').read()).decode()
json.dump(d,open('data.json','w'))
