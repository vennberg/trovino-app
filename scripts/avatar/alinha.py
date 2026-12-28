import numpy as np,json,glob
from PIL import Image
from multiprocessing import Pool
def L(n): return Image.open(n+'.png').convert('L').resize((768,1360),Image.LANCZOS)
B={s:np.asarray(L('b'+s+'1')).astype(float) for s in 'mf'}
def f(n):
    s=n[1]; s='m' if n.startswith('x') else s
    y0,y1,x0,x1=155,232,345,423
    if n[0]=='o': y0=190
    if n[0]=='x': y1=190
    im=L(n); r=B[s][y0:y1,x0:x1]; best=(1e9,)
    for sc in np.arange(.92,1.3,.02):
        w,h=round(768*sc),round(1360*sc); a=np.asarray(im.resize((w,h),Image.BILINEAR)).astype(float)
        ox=round(384*(sc-1)); oy=round(190*(sc-1))
        for dx in range(-8,9):
            for dy in range(-6,34):
                q=a[y0+oy+dy:y1+oy+dy,x0+ox+dx:x1+ox+dx]; e=np.abs(q-r).mean()
                if e<best[0]: best=(round(e,1),round(sc,2),dx,dy)
    return n,best
if __name__=='__main__':
    N=[n[:-4] for n in glob.glob('*.png') if n[:3] in("hm-","hf-")]
    with Pool() as p:
        R={n:[float(v) for v in b[1:]] for n,b in p.map(f,N,1) if not print(n,*map(float,b))}
        json.dump(R,open('alinha.json','w'))
