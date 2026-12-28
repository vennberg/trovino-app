# gera os recortes do avatar: public/img/avatar/*.webp e o manifesto src/avatar/pecas.json.
# Rode na pasta com as imagens pintadas em cor-chave (ver plan.py e names.json).
# unidade das caixas: tela de 768x1360. Roupa em 1x, cabeça e corpo em 1,5x.
import numpy as np, json, sys
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
import os
REPO=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..')); OUT=REPO+'/public/img/avatar/'; PECAS=REPO+'/src/avatar/pecas.json'
def load(n,k): return np.asarray(Image.open(n+'.png').convert('RGB').resize((int(768*k),int(1360*k)),Image.LANCZOS)).astype(np.float32)
def fundo(a):
    """alfa 1 = pessoa, 0 = papel branco"""
    mn=a.min(-1); sat=a.max(-1)-mn
    b=(mn>228)&(sat<16); lab,n=nd.label(b); sz=nd.sum(b,lab,range(1,n+1))
    borda=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
    H=a.shape[0]
    ok=[i+1 for i,s in enumerate(sz) if i+1 in borda]
    # vãos fechados entre braço e tronco ou entre as pernas (nunca no rosto)
    obj=nd.find_objects(lab)
    ok+=[i+1 for i,s in enumerate(sz) if i+1 not in borda and s>150 and obj[i][0].start>H*.27]
    bg=np.isin(lab,ok); perto=nd.binary_dilation(bg,iterations=3)
    al=np.where(perto,np.clip((246-mn)/70,0,1),1.); al[bg]=0
    lab,n=nd.label(al>.5); s=nd.sum(al>.5,lab,range(1,n+1)); al*=nd.binary_dilation(lab==1+int(np.argmax(s)),iterations=2)
    return al
def limpa(a,al): # tira o branco misturado na borda
    t=np.maximum(al,.08)[...,None]; return np.clip((a-(1-t)*248)/t,0,255)
def chave(a,w,k):
    r,g,b=a[...,0],a[...,1],a[...,2]; s=np.maximum(a.max(-1),30)
    q=[(g-np.maximum(r,b))/s,(b-np.maximum(r,g))/s,(np.minimum(r,b)-g)/s][w]
    lo,hi=[(.10,.34),(.10,.34),(.14,.36)][w]
    m=np.clip((q-lo)/(hi-lo),0,1); hard=m>.5
    lab,n=nd.label(nd.binary_dilation(hard,iterations=2))
    if n: sz=nd.sum(hard,lab,range(1,n+1)); m=m*np.isin(lab,[i+1 for i,v in enumerate(sz) if v>50*k*k])
    lum=a@np.array([.3,.59,.11],np.float32); skin=(r-g)>28
    dark=np.clip((95-lum)/40,0,1)*nd.binary_dilation(m>.5,iterations=int(3*k))
    # contorno escuro só se não pertencer a outra cor-chave
    outra=np.zeros_like(m)
    for j in range(3):
        if j!=w: outra=np.maximum(outra,[(g-np.maximum(r,b))/s,(b-np.maximum(r,g))/s,(np.minimum(r,b)-g)/s][j])
    if w!=2: dark=np.where(skin,0,dark)
    m=np.maximum(m,np.where(outra>.25,0,dark))
    v=g if w==0 else b if w==1 else np.maximum(r,b)
    return m,v
def cx(m,k):
    ys,xs=np.where(m>.03)
    if len(ys)<30: return None
    return xs.min(),ys.min(),xs.max()+1,ys.max()+1
def grava(nome,rgb,m,k,q=84):
    c=cx(m,k)
    if c is None: return None
    x0,y0,x1,y1=c; o=np.dstack([rgb if rgb.ndim==3 else np.dstack([rgb]*3),m*255])[y0:y1,x0:x1]
    Image.fromarray(np.clip(o,0,255).astype(np.uint8),'RGBA').save(OUT+nome+'.webp',quality=q,alpha_quality=88,method=4)
    return [round(float(v)/k,2) for v in (x0,y0,x1-x0,y1-y0)]
def cinza(m,v): 
    q=v[m>.8]; return np.clip(v/np.percentile(q,62)*170,0,255) if len(q)>20 else v
def pele(a): 
    s=a.max(-1)-a.min(-1); return ((a[...,0]-a[...,2])>32)&(s>32)
B={}
AL=json.load(open('alinha.json'))
def base(s,k):
    if (s,k) not in B: a=load('b'+s,k); B[s,k]=(a,fundo(a))
    return B[s,k]
def roupa(n):
    s,p=n.split('-'); k=1; a=load(n,k); H=a.shape[0]; ba,bal=base(s,k); r={}
    ga=fundo(a); y=np.arange(H)[:,None]; pe=H*.80
    M=[chave(a,w,k) for w in range(3)]
    sap=p in('camiseta','camisa','sueter') or n=='f2-vestido'
    tot=np.zeros(ga.shape)
    for w,(m,v) in enumerate(M):
        if w==1 and sap: m=m*(y>pe)
        elif w>0 and p in('jeans','calca','bermuda','saia','polo','vestido'): continue
        elif w==2 and p not in('colete','sommelier','gala'): continue
        elif w==0 and sap: m=m*(y<pe)
        if w and p in('camiseta','camisa','sueter') and not sap: continue
        nm=n
        if w==1 and sap: 
            if p=='sueter' or p!='vestido': nm=s+'-'+{'camiseta':'bota','camisa':'tenis','sueter':'sapato','vestido':'x'}[p]
            if p=='vestido': continue
            r[nm]={'0':grava(nm+'.0',cinza(m,v),m,k)}; 
            some=nd.binary_dilation((ga<.4)&(bal>.2)&(y>pe),iterations=1)&(ga<.6)
            c=grava(nm+'.x',np.zeros_like(m),some*1.,k,50)
            if c: r[nm]['x']=c
            tz=nd.binary_dilation((m>.5),iterations=26)&pele(a)&(ga>.8)&(m<.7)&(y>H*.8)
            c=grava(nm+'.p',a,nd.gaussian_filter(tz*1.,1)*(ga>.5)*pele(a),k)
            if c: r[nm]['p']=c
            continue
        c=grava(f'{n}.{w}',cinza(m,v),m,k)
        if c: r.setdefault(n,{})[str(w)]=c; tot=np.maximum(tot,m)
    # onde a foto com roupa mostra papel e a base mostrava corpo: some o corpo
    lim=(y<pe) if sap else (y<H*2)
    junto=nd.binary_dilation(tot>.5,iterations=16)
    nu=(ga<.5)&(bal>.3)&lim&~(tot>.5)&(y>H*.165)&junto; lab,q=nd.label(nu,np.ones((3,3)))
    if q: sz=nd.sum(nu,lab,range(1,q+1)); nu=np.isin(lab,[i+1 for i,v in enumerate(sz) if v>8])
    some=nd.binary_dilation(nu,iterations=3)&(ga<.6)&(y>H*.165)
    if n=='m1-camiseta': some=some&(y<440)
    c=grava(n+'.x',np.zeros_like(tot),some*1.,k,50)
    if c: r[n]['x']=c
    # pele (com a sombra da roupa) que a base não tem igual
    d=np.abs(a-ba).max(-1); pr=(d>16)&pele(a)&(ga>.9)&(bal>.95)&(tot<.6)&lim&(y>H*.165)&nd.binary_dilation(tot>.5,iterations=46)
    pr=nd.binary_opening(pr,iterations=1); lab,q=nd.label(pr)
    if q: sz=nd.sum(pr,lab,range(1,q+1)); pr=np.isin(lab,[i+1 for i,v in enumerate(sz) if v>40])
    pm=nd.gaussian_filter(nd.binary_dilation(pr,iterations=2)*1.,1.2)*(ga>.5)*pele(a)
    c=grava(n+'.p',a,pm*(1-0*tot),k)
    if c: r[n]['p']=c
    return r
def cabeca(n):
    k=1.5; t,p=n.split('-'); a=load(n,k); r={}; s=t[1]+'1' if t!='xm2' else 'm2'; ba,bal=base(s,k)
    for w in range(2):
        if w and p not in('sol','palha'): continue
        m,v=chave(a,w,k)
        if t[0]=='o':
            dentro=nd.binary_erosion(bal>.9,iterations=2); H=a.shape[0]; ys=np.arange(H)[:,None]
            m=m*dentro*(ys<H*.147)
            if p=='redondo' and t=='of': pass
        c=grava(f'{n}.{w}',cinza(m,v),m,k)
        if c:
            if t[0]=='h' and n in AL: # a IA às vezes desloca a cabeça: volta o cabelo para o lugar
                q,dx,dy=AL[n]; c=[round(v,2) for v in (384+(c[0]-384)*q-dx,190+(c[1]-190)*q-dy,c[2]*q,c[3]*q)]
            r[str(w)]=c
        if w==0 and t[0]=='c': m0=m
    if t[0]=='c': # recorte do cabelo: some tudo acima da borda de baixo do chapéu
        h=m0>.5
        if '1' in r: h|=chave(a,1,k)[0]>.5
        cols=np.where(h.any(0))[0]; H=a.shape[0]
        # borda de baixo na faixa da testa
        bot=np.array([H-1-np.argmax(h[::-1,x]) for x in cols]); 
        r['corte']=[[round(float(x)/k,1),round(float(b)/k,1)] for x,b in list(zip(cols,bot))[::6]]
    return {n:r}
def rosto(n):
    k=1.5; t,p=n.split('-'); a=load(n,k); s=t[1]+'1'; ba,_=base(s,k); H,W=a.shape[:2]
    yy,xx=np.mgrid[0:H,0:W]; cxx,cyy,rx,ry=ELI[t[1]]
    d=(np.abs((xx/k-cxx)/rx)**3+np.abs((yy/k-cyy)/ry)**3)**(1/3); m=np.clip((1-d)/.16,0,1); m=m*m*(3-2*m)
    z=(d<.9)&pele(a); g=np.median(ba[(d<.9)&pele(ba)],0)/np.median(a[z],0)
    if p=='2':
        sat=(a.max(-1)-a.min(-1))/np.maximum(a.max(-1),1); w=np.clip((sat-.2)/.2,0,1)[...,None]; md=np.median(a[z],0); q=np.maximum(a,1)/md; q=np.where(q>1,1+(q-1)*.16,q**.8); a=np.clip(a*(1-w)+md*g*q*w,0,255)
    else: a=np.clip(a*np.clip(g,.9,1.12),0,255)
    return {n:{'0':grava(n+'.0',a,m,k,88)}}
def corpo(s):
    k=1.5; a,al=base(s,k); return {'b'+s:{'0':grava('b'+s+'.0',limpa(a,al),al,k,88)}}
ELI={'m':(384,184,47,57),'f':(384,190,52,60)}
def faz(x): return globals()[x[0]](x[1])
if __name__=='__main__':
    N=json.load(open('names.json'))+['m1-camisa','m1-calca','m2-camisa','m2-calca','hm-curto','hf-ondulado','f2-vestido','xm-barba']
    T=[('corpo',s) for s in('m0','m1','m2','f0','f1','f2')]+[('roupa' if n[0] in'mf' else 'rosto' if n[0]=='r' else 'cabeca',n) for n in N]
    if len(sys.argv)>1: T=[t for t in T if t[1].startswith(tuple(sys.argv[1:]))]
    try: R=json.load(open(PECAS))
    except Exception: R={}
    with Pool() as p:
        for r in p.imap_unordered(faz,T): R.update(r)
    json.dump(R,open(PECAS,'w'),separators=(',',':'),sort_keys=True); print(len(R))
