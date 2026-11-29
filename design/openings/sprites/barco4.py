# Barco Azul, traced from Sandro's outline over the side-on photo (2026-11-27), in that picture's pixels.
exec(open('blocky.py').read().split("if __name__")[0])
import json, base64
MATS.update({
 'hul':((240,236,228),(220,214,204),(112,106,98)),
 'hlo':((214,212,204),(196,194,186),(98,96,92)),
 'hpd':((206,198,186),(190,182,170),(96,90,84)),
 'rail':((50,98,84),(38,82,70),(16,40,34)),
 'rl2':((84,150,134),(62,124,110),(28,60,52)),
 'gls':((34,38,46),(22,26,32),(10,12,14)),
 'grd':((70,74,82),(52,56,62),(24,26,30)),
 'glt':((176,216,214),(140,190,190),(64,88,88)),
 'lamp':((248,238,206),(232,216,174),(112,100,80)),
 'ant':((52,52,58),(36,36,40),(16,16,18)),
 'tip':((200,60,52),(170,44,40),(80,20,18)),
})
S=8; X0,Y0=232,148; X1,Y1=1628,628
W=(X1-X0)//S; H=(Y1-Y0)//S
g=[[None]*W for _ in range(H)]
def inside(px,py,poly):
    c=False; n=len(poly)
    for i in range(n):
        x1,y1=poly[i]; x2,y2=poly[(i+1)%n]
        if (y1>py)!=(y2>py) and px < (x2-x1)*(py-y1)/(y2-y1)+x1: c=not c
    return c
def fill(poly,m,pred=None):
    for cy in range(H):
        for cx in range(W):
            px,py=X0+(cx+.5)*S,Y0+(cy+.5)*S
            if inside(px,py,poly) and (pred is None or pred(px,py)): g[cy][cx]=m
def box(x0,y0,x1,y1,m): fill([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],m)
WL=626  # waterline
# Hull: sharp bow at deck level on the left, raked back to the waterline; rounded top corner at the stern.
hull=[(240,500),(370,492),(870,488),(900,512),(1540,528),(1600,530),(1622,545),(1622,612),(1606,WL),(360,WL),(300,565)]
fill(hull,'hul')
fill(hull,'hlo',lambda x,y: y>WL-18)
# Stepped panels in the forward hull, as in the photo.
fill(hull,'hpd',lambda x,y: x<700 and y>548 and (int(x)//S + int(y)//S) % 9 == 0)
# Green bulwark along the foredeck, thickening aft, then a teal band along the deck edge to the stern.
fill([(240,500),(370,492),(870,488),(900,512),(880,540),(795,543),(370,514),(270,512)],'rail')
fill([(270,512),(370,514),(795,543),(880,540),(1540,534),(1600,536),(1618,548),(1600,552),(800,552),(360,526),(280,522)],'rl2')
# Sandro's cut (2026-11-27): the bulwark's top runs down from the bow to the deck house, no tall green wall.
cut=lambda x: 492 + (x - 306) * 32 / 594
for cy in range(H):
    for cx in range(W):
        px,py=X0+(cx+.5)*S,Y0+(cy+.5)*S
        if 306<px<900 and py<cut(px): g[cy][cx]=None
# Hull windows: small teal panes forward, the lit saloon windows aft, a door amidships.
for x in range(330,660,52): box(x,556,x+16,570,'glt')
for x0,x1 in ((690,800),(830,960),(1100,1200),(1230,1330),(1360,1460),(1490,1590)): box(x0,572,x1,596,'lamp')
box(980,566,1060,612,'glt'); box(1012,566,1020,612,'hul')
# Lower deck house: slanted front, flat top, a big rounded stern end.
lower=[(890,512),(970,404),(1020,392),(1520,393),(1548,402),(1572,428),(1596,462),(1614,500),(1618,530),(900,530)]
fill(lower,'hul')
# Its glass: the front windscreen in a dark grid, a white diagonal frame, then the long side window.
fill([(905,512),(965,420),(1020,410),(1046,454),(1000,512)],'gls')
fill([(905,512),(965,420),(1020,410),(1046,454),(1000,512)],'grd',lambda x,y: (int(x)//16+int(y)//16)%2==0)
fill([(1012,512),(1046,456),(1070,432),(1098,410),(1110,416),(1062,470),(1030,512)],'hul')
fill([(1070,496),(1120,426),(1352,418),(1340,496)],'gls')
fill([(1380,420),(1480,420),(1470,500),(1380,500)],'glt')
# Upper deck: slanted front, glass rail, hardtop with a pointed tail.
upper=[(1012,394),(1044,326),(1100,320),(1440,302),(1470,312),(1450,326),(1420,340),(1420,394)]
fill(upper,'hul')
fill([(1000,392),(1040,340),(1260,326),(1268,372),(1020,392)],'glt')
for x in range(1060,1270,40): box(x,336,x+6,388,'rl2')
fill([(1044,326),(1100,320),(1440,302),(1470,312),(1450,326),(1100,334),(1044,336)],'hul')
# The radar arch: a swept white fin with two dark masts, red at the top.
fill([(1210,304),(1240,250),(1275,215),(1340,204),(1385,226),(1400,262),(1395,304)],'hul')
fill([(1240,262),(1275,230),(1340,222),(1370,240),(1240,268)],'hlo')
box(1290,160,1304,212,'ant'); box(1320,174,1332,212,'ant')
box(1290,156,1304,166,'tip'); box(1320,170,1332,180,'tip')
render_grid(g,'barco.png',6,True)
d=json.load(open('data.json'))
d['barco']=base64.b64encode(open('barco.png','rb').read()).decode()
json.dump(d,open('data.json','w'))
print(W,H,'waterline row',(WL-Y0)/S)
# The hull under the waterline, from Sandro's second outline (2026-11-27): the keel runs from the bow
# down to a flat bottom, a step in at the swim platform, two rows of portholes. Drawn in the water's tint.
MATS.update({
 'uh':((132,150,152),(112,132,136),(60,72,76)),
 'uhl':((116,136,140),(98,120,126),(52,64,68)),
 'uw':((40,62,72),(32,52,62),(16,26,30)),
})
UY0=WL; UH=16
g=[[None]*W for _ in range(UH)]
Y0s=Y0; Y0=UY0; H0=H; H=UH
under=[(240,500),(290,560),(360,626),(430,652),(530,682),(650,708),(790,732),(920,746),(1100,753),(1570,753),(1596,740),(1604,696),(1594,652),(1552,636),(1606,626),(1622,612),(1622,545)]
fill(under,'uh')
fill(under,'uhl',lambda x,y: y>WL+86)
for x0,x1,y0 in ((390,510,640),(560,650,652),(710,750,664),(790,850,670)): box(x0,y0,x1,y0+14,'uw')
for x0,x1 in ((900,1140),(1170,1250),(1270,1330)): box(x0,700,x1,716,'uw')
render_grid(g,'barcou.png',6,True)
d=json.load(open('data.json'))
d['barcou']=base64.b64encode(open('barcou.png','rb').read()).decode()
json.dump(d,open('data.json','w'))
print('under',W,UH)
