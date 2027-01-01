# High-definition faces for the whole cast and every surfer, one at a time: the same features they already have
# (eyes, brows, nose, mouth and marks, see surfer-looks.js), redrawn with the detail of hd.py.
# usage: python3 cast.py <base face 768x384> <own.json> <looks.json> <out dir> id [id ...]
import sys, json, random, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
from matplotlib.path import Path
from hd_base import ss
X0,Y0,X1,Y1=264,150,504,300
K=6; W=(X1-X0)*K; H=(Y1-Y0)*K; OUT=(800,500); OUTN=(500,312)
YY,XX=np.mgrid[0:H,0:W]; PX=X0+(XX+.5)/K-.5; PY=Y0+(YY+.5)/K-.5
def g(v,m,w): return np.exp(-((v-m)/w)**2)
def blur(a,r):
    r*=K
    if a.ndim==3: return np.stack([blur(a[...,c],r/K) for c in range(3)],2)
    f=max(1,int(r/4)); i=Image.fromarray(a.astype(np.float32),'F')
    if f>1: i=i.resize((W//f,H//f),Image.BOX)
    b=gaussian_filter(np.array(i),r/f,mode='nearest')
    return np.array(Image.fromarray(b,'F').resize((W,H),Image.BICUBIC)).astype(float) if f>1 else b.astype(float)
def noise(scale,oct=3,seed=0):
    r=np.random.default_rng(seed); o=np.zeros((H,W)); a=1; t=0
    for k in range(oct):
        n=(int((Y1-Y0)/scale)+3,int((X1-X0)/scale)+3)
        o+=a*np.array(Image.fromarray(r.normal(size=n).astype(np.float32),'F').resize((W,H),Image.BICUBIC)); t+=a*a; a*=.55; scale/=2
    return o/np.sqrt(t)
def P(x,y): return ((x-X0+.5)*K,(y-Y0+.5)*K)
def spline(pts,n=14,closed=True):
    pts=[np.array(p,float) for p in pts]; c=[]; N=len(pts)
    for k in range(N if closed else N-1):
        q=[pts[(k+o)%N] if closed else pts[min(max(k+o,0),N-1)] for o in (-1,0,1,2)]
        for u in np.linspace(0,1,n,endpoint=False):
            c.append(.5*(2*q[1]+(q[2]-q[0])*u+(2*q[0]-5*q[1]+4*q[2]-q[3])*u*u+(3*q[1]-q[0]-3*q[2]+q[3])*u**3))
    if not closed: c.append(pts[-1])
    return np.array(c)
def bez(p0,p1,p2,n=40):
    u=np.linspace(0,1,n)[:,None]; return (1-u)**2*np.array(p0,float)+2*u*(1-u)*np.array(p1,float)+u*u*np.array(p2,float)
def poly(c):
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon([P(*p) for p in c],fill=255); return np.array(m)/255.
def strokes(L):
    m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
    for pts,w0,w1,v in sorted(L,key=lambda s:s[3]):
        pts=np.array(pts); n=len(pts); t=np.gradient(pts,axis=0); t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-6); nn=np.stack([-t[:,1],t[:,0]],1)
        w=(w0+(w1-w0)*np.linspace(0,1,n)**1.3)[:,None]/2
        d.polygon([P(*p) for p in np.vstack([pts+nn*w,(pts-nn*w)[::-1]])],fill=int(255*v))
    return np.array(m)/255.
def over(c,col,a): return c*(1-a[...,None])+np.array(col,float)*a[...,None]
def at(c,t):
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; L/=L[-1]; return np.array([np.interp(t,L,c[:,0]),np.interp(t,L,c[:,1])]).T
def dot(x,y,r,s=.35): return 1-ss(r-s,r+s,np.hypot(PX-x,PY-y))

# ---- what each painted face is made of ----------------------------------------------------------------------------------
DK=('#5a3a22','#23130c')
EYES={'own':(1,1,DK),'dani':(1.05,.9,('#b98a22','#5c3a10')),'bruno':(.86,.86,DK),'nina':(1.14,1.16,('#5ccb5e','#155c35')),'rocco':(1.02,.78,DK),
 'marisol':(1.08,1.08,('#c07a1e','#5e300e'),1),'maxi':(.98,.70,DK),'kiara':(1.14,1.16,('#a868dd','#43207e')),'tobi':(1.02,.62,DK),'pipo':(1.05,1.06,DK),
 'zuri':(.98,.88,('#ab7720','#54340f')),'enzo':(.98,.84,('#63c2ec','#1b5b93')),'abril':(1.1,1.16,DK,1)}
BROWS={'own':'own','dani':'lead','bruno':'big','nina':'high','rocco':'sly','marisol':'soft','maxi':'flat','kiara':'high','tobi':'soft','pipo':'sly','zuri':'lead','enzo':'sly','abril':'soft'}
NOSE={'bruno':('u',17,13),'maxi':('u',10,9),'abril':('u',8,7),'nina':('button',)}
MOUTH={'own':'own','dani':'smirk','bruno':'grin','nina':'smile','rocco':'gap','marisol':'full','maxi':'flat','kiara':'grin2','tobi':'o','pipo':'grin2','zuri':'smirk2','enzo':'smirk2','abril':'small'}
def brow_curves(kind):
    INK=(21,9,9); R=[]
    for s in (-1,1):
        X=lambda x:383.5+s*x
        c={'lead':((X(18),184),(X(58),160),(X(90),180),9,3,INK),'big':((X(16),180),(X(52),172),(X(92),182),17,11,INK),'high':((X(24),176),(X(52),154),(X(84),174),7,4,(104,44,20)),
           'sly':((X(18),187),(X(52),180),(X(88),186),10,5,INK) if s<0 else ((X(18),175),(X(56),148),(X(88),170),10,4,INK),
           'soft':((X(22),183),(X(52),168),(X(88),182),7,3,(44,18,14)),'flat':((X(16),188),(X(50),180),(X(92),170),12,8,INK)}[kind]
        R.append((bez(*c[:3]),c[3],c[4],c[5]))
    return R

def main(src,own,looks,out,ids):
    O=json.load(open(own)); LK=json.load(open(looks)); base_im=np.array(Image.open(src).convert('RGB')).astype(float)
    # ---- clean skin, shared by everyone
    Hs,Ws=base_im.shape[:2]; m=Image.new('L',(Ws,Hs),0); d=ImageDraw.Draw(m)
    for E in O['eyes']: d.polygon([tuple(p) for p in E['brow']],fill=255); d.polygon([tuple(p) for p in E['outer']],fill=255); d.polygon([tuple(p) for p in E['open']],fill=255)
    for c in (329,427): d.ellipse((c-36,186,c+36,236),fill=255)
    mk=np.array(m.filter(ImageFilter.MaxFilter(9)))>0
    d.rectangle((0,0,Ws,Hs),fill=0); d.ellipse((355,234,413,258),fill=255); d.ellipse((352,258,415,288),fill=255); mk|=np.array(m)>0
    fill=base_im.copy(); fill[mk]=(158,76,64)
    for _ in range(2500):
        a=(np.roll(fill,1,0)+np.roll(fill,-1,0)+np.roll(fill,1,1)+np.roll(fill,-1,1))/4; fill[mk]=a[mk]
    sk=Image.fromarray(fill.clip(0,255).astype('uint8')).crop((X0-8,Y0-8,X1+8,Y1+8)); sk=np.array(sk.resize((sk.size[0]*K,sk.size[1]*K),Image.BICUBIC))[8*K:-8*K,8*K:-8*K].astype(float)
    SK=blur(sk,1.6); mean=SK.mean((0,1)); WX=(PX-X0)/(X1-X0); WY=(PY-Y0)/(Y1-Y0); SK=mean+(SK-mean)*(1-.28*ss(.04,.24,np.minimum(np.minimum(WX,1-WX),np.minimum(WY,1-WY)))[...,None])
    for id in ids: face(id,LK.get(id) or {},SK.copy(),O,out)

def warp_eye(E):
    """own.json traces the enlarged eyes; this brings a contour back to the painting, where the others were drawn"""
    cx=333.5 if E['side']<0 else 434.5; cy=209.5; rx,ry=46,31; side=E['side']
    def f(p):
        X,Y=p; r2=((X-cx)/rx)**2+((Y-cy)/ry)**2
        if r2>=1: return (X,Y)
        k=1-float(ss(.45,1,r2)); u=side*(X-cx)/rx; return (cx+(X-cx)*(1-.2*k),cy+(Y-cy)*(1-.3*k)+11*u*abs(u)*k)
    return f

def face(id,look,skin,O,out):
    F=look.get('face') or {k:id for k in ('eyes','brows','nose','mouth')}; seed=sum(map(ord,id)); rng=np.random.default_rng(seed)
    red=noise(9,3,seed+1); mel=noise(5,4,seed+2); fine=noise(1.6,2,seed+3)
    skin*=1+.008*mel[...,None]+.010*fine[...,None]; skin*=1+np.array([.0,-.010,-.008])*red[...,None]
    hgt=np.zeros((H,W)); gloss=np.full((H,W),.34); gloss+=.12*g(PX,384,20)*g(PY,203,48)
    if F.get('blush') or id=='abril':
        a=float(F.get('blush') or .55)
        for x in ((305,463) if F.get('blush') else (297,461)): skin=over(skin,(196,58,82),a*np.clip(1-np.hypot((PX-x)/24,(PY-(243 if F.get('blush') else 235))/(24 if F.get('blush') else 13)),0,1)*.85)
    # ---- nose
    N=NOSE.get(F['nose'],('own',)); nx,ny=384,245.5
    A=np.zeros((H,W)); hole=np.zeros((H,W))
    if N[0]=='own': w,q,hs=1,1,.93
    elif N[0]=='u': w,q,hs=N[1]/21,.55,.55
    else: w,q,hs=.62,.5,.5
    if N[0]=='u': ny=238+N[2]*.5+3
    if N[0]=='button': ny=242
    for s in (-1,1):
        wing=spline([(nx+s*15*w,ny-11*w),(nx+s*20*w,ny-9*w),(nx+s*24.5*w,ny-3.5),(nx+s*24*w,ny+2),(nx+s*19*w,ny+4.6),(nx+s*14*w,ny+4.2)],closed=False)
        wd=blur(strokes([(wing,1.2,1.6,1)]),1.15); A=np.maximum(A,wd/max(wd.max(),1e-6))
        hx,hy=nx+s*11.3*w,ny+1.6; e=((PX-hx)/(5.2*max(w,.6)))**2+(((PY-hy)-.10*s*(PX-hx))/(2.5*max(.75,w)))**2; hole=np.maximum(hole,1-ss(.35,1.35,e))
        hgt+=2.0*q*np.exp(-(((PX-nx-s*17*w)/(7*w))**2+((PY-ny+3)/6.5)**2))
    hgt+=(3.2 if N[0]=='own' else 2.8)*np.exp(-(((PX-nx)/(10.5*max(w,.7)))**2+((PY-ny+7)/8.5)**2))+1.3*g(PX,nx,6)*ss(ny-46,ny-22,PY)*(1-ss(ny-16,ny-4,PY))
    hgt-=1.5*q*A+2.6*hs*hole; under=g(PY,ny+6.5,3.6)*g(PX,nx,19*w); skin*=(1-.20*under)[...,None]
    if N[0]!='own':                                       # their nose is drawn by its lower curve
        W2,h2=(N[1],N[2]) if N[0]=='u' else (9.5,9); c=bez((nx-W2,238),(nx,238+h2*1.05),(nx+W2,238)) if N[0]=='u' else bez((374,240),(383.5,249),(393,240))
        l=blur(strokes([(c,2.4,2.4,1)]),.7); skin=over(skin,(84,26,24),l*.62); hgt-=1.0*l
    skin=over(skin,(84,28,22),A*.50*q); skin=over(skin,(38,9,9),hole*hs)
    tip=np.exp(-(((PX-nx)/8)**2+((PY-ny+9)/6)**2)); skin=over(skin,(196,104,84),tip*.16); gloss+=.14*tip
    skin*=1+np.array([.03,-.045,-.03])*np.exp(-(((PX-nx)/20)**2+((PY-ny+3)/10)**2))[...,None]
    # ---- mouth
    kind=MOUTH[F['mouth']]; mx,my=383.5,268; lips=None; openm=None; tong=None; lw=2.0
    if kind=='own':
        line=spline([(359,271),(366,268.8),(372,267.7),(378,268.4),(384,270),(390,268.4),(396,267.7),(402,268.8),(409.4,271)],closed=False)
        lips=([(361,268),(368,264.6),(376,262),(384,263.3),(392,262),(400,264.4),(407,267.4)],[(404,269),(399,274.5),(392,279.4),(384,280.4),(376,279.4),(369,274.8),(363,269.4)],.62,.5)
    elif kind in ('smirk','smirk2'): line=bez((363,269),(388,274),(406,260)) if kind=='smirk' else bez((361.5,267.5),(386,271),(405,260.5))
    elif kind=='smile': line=bez((364,263),(383,278),(402,263))
    elif kind=='small': line=bez((372.5,266.5),(383.5,274),(394,266.5)); lw=1.8
    elif kind=='flat': line=bez((362,270),(383,265),(404,270)); lw=2.3
    elif kind=='full': line=bez((363,265),(383,269),(403,265)); lips=([(363,265),(369,260.6),(376,258),(383,260),(390,258),(397,260.6),(403,265)],[(403,265.4),(398,270),(391,273.8),(383,275),(375,273.8),(368,270),(363,265.4)],.9,.85)
    elif kind=='o': openm=('o',); line=None
    else:
        T=bez((360,263),(383,266),(407,263)) if kind=='grin' else bez((357,262),(383,268),(410,256)) if kind=='gap' else bez((355,260),(383,267),(412,260))
        B=bez((407,263),(383,296),(360,263)) if kind=='grin' else bez((410,256),(392,294),(357,262)) if kind=='gap' else bez((412,260),(383,297),(355,260))
        openm=(kind,T,B); line=T
    if line is not None and openm is None:
        x0,x1=line[0,0],line[-1,0]; f=(line[:,0]-x0)/(x1-x0); wd=np.sin(np.pi*np.clip(f,0,1))**.75; sz=(x1-x0)/42
        if lips: up=spline(lips[0]+[tuple(p) for p in line[::-1][1:-1:4]]); lo=spline(lips[1]+[tuple(p) for p in line[1:-1:4]]); ua,la=lips[2],lips[3]
        else:
            cup=1-.34*np.exp(-((f-.5)/.07)**2); up=np.vstack([line-np.stack([0*f,4.6*sz*wd*cup],1),line[::-1]]); lo=np.vstack([line+np.stack([0*f,6.4*sz*wd],1),line[::-1]]); ua,la=.42,.34
        um=blur(poly(up),.7); lm=blur(poly(lo),1.0); ly=np.interp(PX,line[:,0],line[:,1]); uv=np.clip((ly-PY)/5.5,0,1); lv=np.clip((PY-ly)/(8.5*sz),0,1); lip=np.maximum(um,lm)
        hgt+=um*.55*np.sin(np.pi*np.clip(uv*.9+.1,0,1))+lm*.95*np.sin(np.pi*lv)
        cre=[]
        for k in range(46):
            x=rng.uniform(x0+2,x1-2); y0=np.interp(x,line[:,0],line[:,1]); u=rng.random()<.4; L=rng.uniform(2.5,5) if u else rng.uniform(3,7); sg=-1 if u else 1; q=(x-mx)/24
            cre.append((spline([(x,y0+sg*.6),(x+q*L*.24,y0+sg*L*.5),(x+q*L*.5,y0+sg*L)],6,False),rng.uniform(.28,.5),.12,rng.uniform(.4,1)))
        cr=blur(strokes(cre),.16)*lip; hgt-=.18*cr
        uc,lc=((152,52,62),(190,82,92)) if kind=='full' else ((112,42,44),(158,68,62))
        skin=over(skin,uc,um*ua); skin=over(skin,lc,lm*la*(.8+.3*np.sin(np.pi*lv))); skin*=(1-.10*cr)[...,None]; gloss=gloss*(1-lip)+lip*(.45+.07*np.sin(np.pi*lv)*(PY>ly))
        h=len(line)//2; ls=blur(strokes([(line[:h+1][::-1],lw,lw*.45,1),(line[h:],lw,lw*.45,1)]),.3); hgt-=.5*blur(ls,.6)
        soft=blur(ls,1.1); skin*=(1-.34*soft/soft.max())[...,None]; skin=over(skin,(40,11,13),np.clip(ls*1.15,0,1)*.95)
        for p in (line[0],line[-1]): skin*=(1-.20*np.exp(-(((PX-p[0])/3)**2+((PY-p[1])/2.6)**2)))[...,None]; hgt-=.6*np.exp(-(((PX-p[0])/2.6)**2+((PY-p[1])/2.2)**2))
    elif openm:
        if openm[0]=='o':
            t=np.linspace(0,2*np.pi,60); C=np.stack([383.5+10*np.cos(t),269+10.6*np.sin(t)],1); rimw=3.2
        else: C=np.vstack([openm[1],openm[2]]); rimw=3.0
        cav=blur(poly(C),.25); outl=blur(strokes([(np.vstack([C,C[:2]]),rimw*2,rimw*2,1)]),.9)*(1-cav); skin=over(skin,(146,58,56),outl*.55); hgt+=1.0*outl; gloss=np.maximum(gloss,outl*.46)
        cx,cyb=383.5,C[:,1].max(); depth=np.clip(blur(poly(C),2.2),0,1); mouth=np.stack([62-28*depth,18-8*depth,22-9*depth],2)
        ty=cyb-(4.0 if openm[0]!='o' else 5.5); tg=1-ss(.75,1.1,np.hypot((PX-cx)/(12.5 if openm[0]!='o' else 7),(PY-ty-1.5)/(5.2 if openm[0]!='o' else 5)))
        tcol=np.array([188,70,74])*(1-.22*np.exp(-((PX-cx)/1.1)**2)*ss(ty-6,ty,PY))[...,None]; mouth=mouth*(1-tg[...,None])+tcol*tg[...,None]; tg*=cav; hgt+=.9*tg; gl=tg*.55
        if openm[0]!='o':
            T=openm[1]; tyy=np.interp(PX,np.sort(T[:,0]),T[np.argsort(T[:,0]),1]); x0,x1=T[:,0].min(),T[:,0].max(); f=np.clip((PX-x0)/(x1-x0),0,1); th=9.0*np.sin(np.pi*np.clip(.08+.84*f,0,1))**.6
            bw=5.3; ph=(PX-cx)/bw; sc=np.abs(ph-np.round(ph)); edge=tyy+1.0+th*(1-.10*(sc*2)**2.5*-1 if False else 1)-1.3*np.clip((.5-np.abs(ph-np.floor(ph)-.5)*1)*0+((np.abs(ph-np.round(ph)))<.12)*1.0,0,1)
            tt=(1-ss(-.5,.5,PY-edge))*ss(.3,1.1,PY-tyy)*blur(poly(C),.5)*ss(.02,.06,f)*(1-ss(.94,.98,f))
            shade=(.80+.20*ss(0,5,PY-tyy))*(.72+.28*np.sin(np.pi*f))*(1-.26*np.exp(-((ph-np.round(ph))/.055)**2)); tc=np.array([248,241,230])*shade[...,None]
            mouth=mouth*(1-tt[...,None])+tc*tt[...,None]; gl=np.maximum(gl,tt*.62); hgt+=.5*tt*np.cos(np.pi*(ph-np.round(ph)))
            if openm[0]=='gap': gp=(1-ss(1.6,2.3,np.abs(PX-383)))*tt; mouth=over(mouth,(40,11,13),gp)
            ls=blur(strokes([(T,2.1,2.1,1)]),.3); 
        skin=skin*(1-cav[...,None])+mouth*cav[...,None]; gloss=gloss*(1-cav)+gl*cav
        el=blur(strokes([(np.vstack([C,C[:2]]),1.3,1.3,1)]),.3); skin=over(skin,(48,14,16),el*.8)
        if openm[0]!='o': skin=over(skin,(36,12,13),ls*.9)
    # ---- marks
    def paint(mask,col,h=.35,gl=.5):
        nonlocal skin,hgt,gloss
        skin=over(skin,col,mask); hgt+=h*blur(mask,.3); gloss=gloss*(1-mask)+gl*mask
    if F.get('freckles'):
        for i in range(26): s=1 if i%2 else -1; skin=over(skin,(88,34,24),dot(384+s*(30+((i*17)%62)),234+((i*7)%19),1.7+(i%3)*.5,.6)*.88)
    if id in ('nina','pipo'):
        r=random.Random(5 if id=='nina' else 3); n=18 if id=='nina' else 12
        for cx in (320,447):
            for i in range(n): x=cx+r.gauss(0,15); y=235+r.gauss(0,6); q=r.uniform(1.2,2.2); skin=over(skin,(88,34,24),dot(x,y,q*1.12,.6)*.92)
        for i in range(8): x=383+r.gauss(0,11); y=228+r.gauss(0,4); skin=over(skin,(88,34,24),dot(x,y,1.5,.6)*.85)
    if F.get('mole') : m=dot(428,268,3.4,.6); paint(m,(42,16,12),1.2,.4)
    if id=='marisol': m=dot(346,262,3.0,.6); paint(m,(42,16,12),1.2,.4)
    if F.get('stars'):
        for s in (-1,1):
            for x,y,r,c in ((70,238,5,(255,211,74)),(84,248,4,(90,214,230)),(66,252,3.5,(255,111,168))): paint(dot(384+s*x,y,r),c)
    if id=='kiara':
        for s,cx in ((-1,320),(1,0)):
            for x,y,c in (((331,232,(90,214,230)),(319,239,(255,211,74)),(333,244,(255,111,168))) if s<0 else ((435,232,(90,214,230)),(447,239,(255,211,74)),(433,244,(255,111,168)))): paint(dot(x,y,4.8),c)
    if id=='maxi':
        for s in (-1,1):
            for k in (0,9): z=blur(strokes([(bez((383.5+s*44,232+k),(383.5+s*60,229+k),(383.5+s*76,231+k)),6,4.4,1)]),.3)*(.86+.1*np.clip(noise(1.2,1,9),-1,1)); paint(np.clip(z,0,1),(240,240,234),.8,.3)
    if id=='rocco':
        m=blur(poly(spline([(366,219.3),(401,219.3),(403.4,221.5),(403.4,228.5),(401,230.7),(366,230.7),(363.6,228.5),(363.6,221.5)],6)),.3); paint(m,(226,184,132),1.0,.3)
        skin=over(skin,(206,160,106),m*(1-ss(7.2,7.8,np.abs(PX-383.5)))*.9)
        for x in (368,372.5,394.5,399): skin=over(skin,(150,100,70),dot(x,222.6,.8)+dot(x,227.4,.8))
        skin*=(1-.16*np.clip(blur(m,1.2)-m,0,1))[...,None]
    # ---- eyes
    eye=np.zeros((H,W)); sx,sy,icol=EYES[F['eyes']][:3]; long_=len(EYES[F['eyes']])>3; meta=dict(iris=[],open=[])
    for E in O['eyes']:
        s=E['side']; wf=warp_eye(E); c0=np.array([329.,210.] if s<0 else [427.,210.]); tr=lambda p:tuple(c0+(np.array(wf(p))-c0)*[sx,sy])
        op=spline([tr(p) for p in E['open']]); outer=spline([tr(p) for p in E['outer']]); oM=poly(op); oA=blur(oM,.16)
        top=spline([tr(p) for p in E['top']],closed=False); low=spline([tr(p) for p in E['low']],closed=False); crest=spline([tr(p) for p in E['crest']],closed=False)
        ic=np.array(tr(E['iris'][:2])); rx,ry=E['iris'][2]*.8*sx,E['iris'][3]*.7*sy; rx=max(rx,ry*.92); meta['iris']+=[float(ic[0]),float(ic[1]),float(rx),float(max(ry,rx*.9))]
        mc=op.mean(0); meta['open']+=[float(mc[0]),float(mc[1])]; hw,hh=np.ptp(op[:,0])/2,np.ptp(op[:,1])/2
        cs=crest[np.argsort(crest[:,0])]; ux=cs[:,0]; cy=np.interp(PX,ux,cs[:,1]); ins=(PX>ux[0]-2)&(PX<ux[-1]+2); ed=ss(ux[0]-1,ux[0]+9,PX)*(1-ss(ux[-1]-9,ux[-1]+1,PX)); z=min(1,.62+.38*sy)
        droop=1 if sy<.75 else 0
        skin*=(1-(.27+.1*droop)*np.exp(-((PY-(cy-4.4*z))/1.05)**2)*ed)[...,None]; hgt-=1.15*np.exp(-((PY-(cy-4.3*z))/1.35)**2)*ed
        roll=np.exp(-((PY-(cy-1.8*z))/1.9)**2)*ins; hgt+=.8*roll; gloss+=.10*roll
        if F['eyes'] in ('nina','kiara','abril'): skin*=(1-.30*np.exp(-(((PX-c0[0]-s*-4)/24)**2+((PY-(mc[1]-hh-9))/8.5)**2)))[...,None]
        if droop: ld=ss(cy-7.5,cy-5.5,PY)*(PY<cy)*ed; skin=over(skin,(74,26,26),ld*.42); skin*=(1-.5*np.exp(-((PY-(cy-7.2))/.9)**2)*ed)[...,None]
        rr=np.sqrt(((PX-mc[0])/(hw+4))**2+((PY-mc[1])/(hh+6))**2); skin*=(1-.15*np.clip(blur((rr<1).astype(float),3.5),0,1)*(1-ss(mc[1]-5,mc[1]+9,PY)))[...,None]
        ls_=low[np.argsort(low[:,0])]; ly=np.interp(PX,ls_[:,0],ls_[:,1]); inl=ss(ls_[0,0]-1,ls_[0,0]+5,PX)*(1-ss(ls_[-1,0]-5,ls_[-1,0]+1,PX))
        bag=np.exp(-((PY-(ly+5.2))/1.4)**2)*inl; skin*=(1-(.10+.1*droop)*bag)[...,None]; hgt-=.55*bag; hgt+=.8*np.exp(-((PY-(ly+2.3))/1.9)**2)*inl
        rim=np.exp(-((PY-(ly+.7))/.58)**2)*inl*(1-oM); skin=over(skin,(196,112,100),rim*.55); gloss=np.maximum(gloss,rim*.62); skin=over(skin,(66,24,22),np.exp(-((PY-(ly+1.6))/.45)**2)*inl*.42)
        ball=np.clip(1-.42*(((PX-mc[0])/hw)**2+((PY-mc[1])/hh)**2)*.8,.35,1); ts=top[np.argsort(top[:,0])]; ty=np.interp(PX,ts[:,0],ts[:,1]); shade=.50+.50*ss(-1,8*max(sy,.6),PY-ty)
        white=np.stack([236*ball*shade**.8,225*ball*shade,219*ball*shade],2); inner=np.array(tr(E['inner'])); temple=np.array(tr(E['temple']))
        for q,a in ((inner,.62),(temple,.38)): white=over(white,(190,104,98),a*np.exp(-(((PX-q[0])/6.5)**2+((PY-q[1])/5)**2)))
        vs=[]
        for k in range(12):
            q=inner if k%2 else temple; a=q+(ic-q)*.06+rng.normal(0,1.6,2); b=q+(ic-q)*rng.uniform(.3,.5)+rng.normal(0,2,2); vs.append((spline([a,(a+b)/2+rng.normal(0,1.2,2),b],8,False),.3,.08,rng.uniform(.4,.9)))
        white=over(white,(176,72,66),blur(strokes(vs),.18)*.28); white=over(white,(186,92,86),np.exp(-(((PX-inner[0]-(-s)*-1.8)/2.2)**2+((PY-inner[1]+.7)/1.7)**2))*.75)
        skin=skin*(1-oA[...,None])+white*oA[...,None]; eye=np.maximum(eye,oA)
        band=np.clip(poly(outer)-oM,0,1); d_in=np.clip((ty-PY)/np.maximum(ty-cy,1.2),0,1); skin=over(skin,(20,7,9),blur(band*(1-.30*ss(.72,1,d_in)),.28)*.97)
        L=[]
        for k in range(130):
            t=(k+.5)/130; p=at(top,t)+rng.normal(0,.2,2); f=t if s>0 else 1-t; q=at(crest,min(1,max(0,t+(.05*s)*(f-.3)))); up_=q-p; ln=np.linalg.norm(up_); fan=np.array([s*(.9*f-.28),-1+.25*f]); fan/=np.linalg.norm(fan)
            r=rng.uniform(.92,1.1); e=p+up_*r*.74+fan*ln*.13*r+fan*((.25+1.5*ss(.6,1,f)*rng.random())*(2.2 if long_ else 1)); L.append((spline([p,(p+e)/2+[0,.5],e],8,False),rng.uniform(.8,1.2),.16,rng.uniform(.75,1)))
        for k in range(30):
            f=rng.uniform(.30,1)**.8; t=f if s>0 else 1-f; p=at(low,t)+[0,1.3]; ln=rng.uniform(1.3,2.8)*(.55+.45*f)*(1.3 if long_ else 1); e=p+np.array([s*(.95*f-.25),.9])*ln; L.append((spline([p,(p+e)/2+[s*-.2,.3],e],6,False),.42,.1,rng.uniform(.3,.58)))
        if long_:
            for dx,dy,ex,ey in ((17,-9,30,-17),(21,-4,34,-9),(11,-12,19,-22),(19,-7,33,-13),(14,-11,25,-20)):
                a=c0+[s*dx*sx*.97,dy*sy*.92]; b=c0+[s*ex*sx*.97,ey*sy*.90]; L.append((bez(a,((a[0]+b[0])/2,a[1]-1.5),b,14),2.3,.25,1))
        lash=blur(strokes(L),.12); lash*=1-oM*.999*(PY>ty+.6); skin=over(skin,(17,6,8),lash*.96); hgt+=.5*lash*(1-oA); gloss*=1-.25*np.clip(band+lash,0,1); eye*=1-np.clip(lash*1.2,0,1)*(PY<ty+1.2)
    # ---- brows
    bk=BROWS[F['brows']]
    B=[(spline(E['browline'],closed=False),None,None,(21,9,9),spline(E['brow'],8)) for E in O['eyes']] if bk=='own' else []
    if bk!='own':
        for c,w0,w1,col in brow_curves(bk):
            t=np.gradient(c,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); nn=np.stack([-t[:,1],t[:,0]],1); u=np.linspace(0,1,len(c)); w=(w0+(w1-w0)*u)/2; w=w*np.sqrt(np.clip(1-np.clip((u-.86)/.14,0,1)**2*.85,0,1))*np.sqrt(np.clip(.35+u/.06*.65,0,1)); c2=c.copy(); c2[0]-=t[0]*w0*.3; c2[-1]+=t[-1]*w1*.5
            B.append((c2,w0,w1,col,np.vstack([c2+nn*w[:,None],(c2-nn*w[:,None])[::-1]])))
    for ax,w0,w1,col,bp in B:
        bs=blur(poly(bp),.8); under_=tuple(min(255,int(v*1.25+6)) for v in col); skin=over(skin,under_,bs*(.9 if id=='maxi' else .8)); PB=Path(bp); hs=[]; n=tries=0; hwid=(w0 or 12)/2+1
        while n<400 and tries<8000:
            tries+=1; t=rng.random()**.92; c=at(ax,t); tan=at(ax,min(1,t+.03))-at(ax,max(0,t-.03)); tan/=np.linalg.norm(tan); nor=np.array([tan[1],-tan[0]]); nor*=np.sign(-nor[1]) if nor[1] else 1; o=rng.uniform(-hwid,hwid); r0=c+nor*o
            if not PB.contains_point(r0,radius=.3): continue
            kz=hwid/8; lift=(1.15*(1-t)**1.6+.16)*(1 if o<3*kz else .45)-.42*max(0,o/(6*kz))*ss(.25,.6,t); ln=rng.uniform(5,9.5)*(1-.38*t)*(.7+.3*min(1.3,kz)); dr=tan+nor*lift; dr/=np.linalg.norm(dr); e=r0+dr*ln
            if not PB.contains_point(e,radius=.9): e=r0+dr*ln*.55
            if not PB.contains_point(e,radius=1.5): continue
            hs.append((spline([r0,(r0+e)/2+nor*rng.uniform(0,.5),e],6,False),rng.uniform(.75,1.15),.15,rng.uniform(.65,1))); n+=1
        hr=blur(strokes(hs),.10); skin=over(skin,col,hr*.94); hi=blur(strokes(hs[::5]),.08)*hr; skin=over(skin,tuple(min(255,v*2+36) for v in col),hi*(.08 if id=='maxi' else .16)); hgt+=.5*hr+.5*bs; gloss*=1-.35*bs
    if id=='zuri': l=blur(strokes([(np.array([(438,157),(438,191)],float),3.4,2.6,1)]),.35); skin=over(skin,(228,172,156),np.clip(l*1.1,0,1)*.95); hgt-=.5*l
    pores=np.clip(noise(1.1,1,9)-1,0,1)*(1-eye); skin*=(1-.022*pores)[...,None]
    def down(a,o): return np.array(Image.fromarray(a.astype(np.float32),'F').resize(o,Image.LANCZOS))
    A_=np.stack([down(skin[...,c],OUT) for c in range(3)],2); hgt=blur(hgt,.28); gy,gx=np.gradient(hgt,1/K); k=1-eye; enc=lambda v:np.clip(127.5+127.5*np.tanh(v*.9),0,255)
    gl=down(np.clip(gloss,0,.7)*(1-eye),OUTN); N_=np.stack([enc(down(-gx*k,OUTN)),enc(down(gy*k,OUTN)),255*np.clip(gl+down(eye,OUTN),0,1)],2)
    os.makedirs(out,exist_ok=True); Image.fromarray(A_.clip(0,255).round().astype('uint8')).save(f'{out}/{id}-c.webp',quality=90,method=6)
    Image.fromarray(N_.round().astype('uint8')).save(f'{out}/{id}-n.webp',lossless=True,quality=60,method=5)
    meta.update(inner=icol[0],outer=icol[1],eye=[round((42 if long_ else 35)*max(1,sx),1),round((28 if long_ else 25)*max(1,sy),1)]); meta['iris']=[round(v,1) for v in meta['iris']]; meta['open']=[round(v,1) for v in meta['open']]; meta['pupil']=[round(meta['iris'][2]*.53,1),round(meta['iris'][3]*.60,1)]; json.dump(meta,open(f'{out}/{id}.json','w')); print(id,os.path.getsize(f'{out}/{id}-c.webp'),os.path.getsize(f'{out}/{id}-n.webp'),flush=True)
if __name__=='__main__': main(*sys.argv[1:5],sys.argv[5:])
