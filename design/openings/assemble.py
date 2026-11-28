import json, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
t=open('template.html').read()
d=json.load(open('data.json'))
out=t
for k,mime in [('logo','png'),('shot','jpeg'),('ship','png'),('house','png'),('car1','png'),('orb_flat','png'),('tower_flat','png'),('guardian','png'),('carf1','png'),('carf2','png'),('orb_a','png'),('orb_b','png'),('orb_c','png'),('train_nose','png'),('train_mid','png'),('train_tail','png'),('car2','png'),('cannon','png'),('barrel','png'),('wkapital','png'),('wlauncher','png'),('stahl','png'),('cleg','png'),('ccab','png'),('cjib','png'),('barco','png'),('barcou','png'),('castle2','png')]:
    out=out.replace(f'__{k.upper()}__',f'data:image/{mime};base64,'+d[k])
out=out.replace('__WM__',json.dumps(d['wm'])).replace('__CELLS__',json.dumps(d['cells'])).replace('__WCELLS__',json.dumps(d['wcells'])).replace('__CASTLE2META__',json.dumps(d['castle2_meta'])).replace('__DH__',json.dumps(d['dh']))
open('opening-animations.html','w').write(out)
