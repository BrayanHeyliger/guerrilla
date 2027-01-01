# High-definition face for the head of newkid.js: takes a painted 768 x 384 face, keeps its features exactly where they
# are and redraws them with real detail on a close window of the face (x 264..504, y 150..300).
#   hd_a : colour  (skin, single brow hairs, lashes, lips, wet lid rims; the white of the eye, the iris is drawn live)
#   hd_n : R G = surface slope (tangent normal), B = gloss 0..0.7, eye opening = 1
# usage: python3 hd.py <face 768x384> <spec.json> <out dir>
import sys, json, io
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from hd_base import expression, ss
X0,Y0,X1,Y1=264,150,504,300
K=8; W=(X1-X0)*K; H=(Y1-Y0)*K
OUT=(1200,750)
src,spec,out=sys.argv[1:4]; S=json.load(open(spec)); rng=np.random.default_rng(S.get('seed',5))
im=np.array(Image.open(src).convert('RGB')).astype(float)
if S.get('expression'): im=expression(im)
YY,XX=np.mgrid[0:H,0:W]; PX=X0+(XX+.5)/K-.5; PY=Y0+(YY+.5)/K-.5     # painting px of every texel
def g(v,m,w): return np.exp(-((v-m)/w)**2)
def blur(a,r):
    """gaussian blur, r in painting px"""
    r*=K
    if a.ndim==3: return np.stack([blur(a[...,c],r/K) for c in range(3)],2)
    f=max(1,int(r/4)); i=Image.fromarray(a.astype(np.float32),'F')
    if f>1: i=i.resize((W//f,H//f),Image.BOX)
    from scipy.ndimage import gaussian_filter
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
def poly(c):
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon([P(*p) for p in c],fill=255); return np.array(m)/255.
def strokes(list_):
    """tapered strokes: (points, width0, width1, value) -> max-blended mask"""
    m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m)
    for pts,w0,w1,v in sorted(list_,key=lambda s:s[3]):
        pts=np.array(pts); n=len(pts); t=np.gradient(pts,axis=0); t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-6); nn=np.stack([-t[:,1],t[:,0]],1)
        w=(w0+(w1-w0)*np.linspace(0,1,n)**1.3)[:,None]/2
        d.polygon([P(*p) for p in np.vstack([pts+nn*w,(pts-nn*w)[::-1]])],fill=int(255*v))
    return np.array(m)/255.
def over(c,col,a): return c*(1-a[...,None])+np.array(col,float)*a[...,None]
def at(c,t):
    """point of a polyline at fraction t of its length"""
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; L/=L[-1]; return np.array([np.interp(t,L,c[:,0]),np.interp(t,L,c[:,1])]).T

# ---- skin: features lifted off and filled in, then smooth ----------------------------------------------------------
Hs,Ws=im.shape[:2]; m=Image.new('L',(Ws,Hs),0); d=ImageDraw.Draw(m)
for E in S['eyes']:
    d.polygon([tuple(p) for p in E['outer']],fill=255); d.polygon([tuple(p) for p in E['brow']],fill=255); d.polygon([tuple(p) for p in E['open']],fill=255)
mk=np.array(m.filter(ImageFilter.MaxFilter(9)))>0
n=Image.new('L',(Ws,Hs),0); d=ImageDraw.Draw(n); N=S['nose']; M=S['mouth']
d.ellipse((N['x']-29,N['y']-9,N['x']+29,N['y']+11),fill=255); d.ellipse((M['x']-31,M['y']-9,M['x']+31,M['y']+15),fill=255)
mk|=np.array(n)>0
fill=im.copy(); fill[mk]=im[~mk&(np.abs(np.mgrid[0:Hs,0:Ws][0]-215)<70)&(np.abs(np.mgrid[0:Hs,0:Ws][1]-384)<90)].mean(0)
for _ in range(2500):
    a=(np.roll(fill,1,0)+np.roll(fill,-1,0)+np.roll(fill,1,1)+np.roll(fill,-1,1))/4; fill[mk]=a[mk]
sk=Image.fromarray(fill.clip(0,255).astype('uint8')).crop((X0-8,Y0-8,X1+8,Y1+8))
sk=np.array(sk.resize((sk.size[0]*K,sk.size[1]*K),Image.BICUBIC))[8*K:-8*K,8*K:-8*K].astype(float)
skin=blur(sk,1.6); base=skin.mean((0,1))
# the painted colour blotches calm down a little: real light does part of that work now
skin=base+(skin-base)*0.72
# fine colour: blood under the skin, melanin, pores
red=noise(9,3,1); mel=noise(5,4,2); fine=noise(1.6,2,3)
skin*=1+.018*mel[...,None]+.012*fine[...,None]; skin*=1+np.array([.0,-.022,-.018])*red[...,None]
hgt=np.zeros((H,W)); gloss=np.full((H,W),.34)                         # height in painting px; gloss 0..0.7
gloss+=.12*g(PX,N['x'],20)*g(PY,N['y']-42,48)+.07*g(PY,N['y']+22,10)*g(PX,N['x'],22)   # forehead centre, nose, upper lip a touch oilier

# ---- nose ----------------------------------------------------------------------------------------------------------
nx,ny=N['x'],N['y']; w=N.get('w',1)
A=np.zeros((H,W)); hole=np.zeros((H,W))
for s in (-1,1):
    wing=spline([(nx+s*15*w,ny-11),(nx+s*20*w,ny-9),(nx+s*24.5*w,ny-3.5),(nx+s*24*w,ny+2),(nx+s*19*w,ny+4.6),(nx+s*14*w,ny+4.2)],closed=False)
    st=strokes([(wing,1.2,1.6,1)]); wd=blur(st,1.15); A=np.maximum(A,wd/wd.max())
    hx,hy=nx+s*11.3*w,ny+1.6; e=((PX-hx)/(5.2*w))**2+(((PY-hy)-.10*s*(PX-hx)*1)/2.5)**2
    hole=np.maximum(hole,1-ss(.35,1.35,e))
    hgt+=2.0*np.exp(-(((PX-nx-s*17*w)/7)**2+((PY-ny+3)/6.5)**2))                         # wing
hgt+=3.2*np.exp(-(((PX-nx)/10.5)**2+((PY-ny+7)/8.5)**2))+1.3*g(PX,nx,6)*ss(ny-46,ny-22,PY)*(1-ss(ny-16,ny-4,PY))  # tip, bridge
hgt-=1.5*A+2.6*hole
under=g(PY,ny+6.5,3.6)*g(PX,nx,19*w)
skin*=(1-.20*under)[...,None]
skin=over(skin,(84,28,22),A*.50); skin=over(skin,(38,9,9),hole*.93)
tip=np.exp(-(((PX-nx)/8)**2+((PY-ny+9)/6)**2)); skin=over(skin,(196,104,84),tip*.16); gloss+=.14*tip
skin*=1+np.array([.03,-.045,-.03])*np.exp(-(((PX-nx)/20)**2+((PY-ny+3)/10)**2))[...,None]
# philtrum
mx,my=M['x'],M['y']
ph=ss(ny+6,ny+10,PY)*(1-ss(my-8,my-4,PY)); hgt+=.55*ph*(g(PX,mx-4.6,2.2)+g(PX,mx+4.6,2.2)); skin*=(1-.06*ph*g(PX,mx,3))[...,None]

# ---- mouth ----------------------------------------------------------------------------------------------------------
line=spline(M['line'],closed=False); up=spline(M['upper']+M['line'][::-1][1:-1]); lo=spline(M['lower']+M['line'][1:-1])
um=blur(poly(up),.55); lm=blur(poly(lo),.8)
lineY=np.interp(PX,line[:,0],line[:,1]); topY=my-9; lowY=my+11
uv=np.clip((lineY-PY)/7,0,1); lv=np.clip((PY-lineY)/10.5,0,1)
lip=np.maximum(um,lm); hgt+=um*.62*np.sin(np.pi*np.clip(uv*.9+.1,0,1))+lm*1.05*np.sin(np.pi*np.clip(lv,0,1))**.8
cre=[]                                                                # fine vertical creases
for k in range(64):
    x=mx+rng.uniform(-24,24); u=(x-mx)/24; y0=np.interp(x,line[:,0],line[:,1]); up_=rng.random()<.42; L=rng.uniform(3,6.5) if up_ else rng.uniform(4,10)
    sgn=-1 if up_ else 1; cre.append((spline([(x,y0+sgn*.6),(x+u*1.2*L/5,y0+sgn*L*.5),(x+u*2.6*L/5+rng.normal(0,.3),y0+sgn*L)],6,False),rng.uniform(.28,.55),.12,rng.uniform(.4,1)))
cr=blur(strokes(cre),.16)*lip; hgt-=.2*cr
skin=over(skin,np.array(M.get('upcol',(112,42,44))),um*.62); skin=over(skin,np.array(M.get('locol',(158,68,62))),lm*(.44+.2*np.sin(np.pi*lv)))
skin*=(1-.13*cr)[...,None]; skin*=(1-.10*lm*ss(.62,1,lv))[...,None]
edge=blur((lip>.5).astype(float),.5); skin*=(1+.05*np.clip(4*edge*(1-edge),0,1)*(PY<lineY))[...,None]
ls=blur(strokes([(np.vstack([line[:len(line)//2+1]])[::-1],1.5,.5,1),(line[len(line)//2:],1.5,.5,1)]),.3); hgt-=.55*blur(ls,.6)
soft=blur(ls,1.1); skin*=(1-.34*np.clip(soft/soft.max(),0,1))[...,None]; skin=over(skin,(44,11,13),np.clip(ls*1.15,0,1)*.95)
for s,p in ((-1,line[0]),(1,line[-1])): skin*=(1-.20*np.exp(-(((PX-p[0])/3.2)**2+((PY-p[1])/2.6)**2)))[...,None]; hgt-=.6*np.exp(-(((PX-p[0])/2.6)**2+((PY-p[1])/2.2)**2))
gloss=gloss*(1-lip)+lip*(.44+.07*np.sin(np.pi*lv)*(PY>lineY)); hgt-=1.0*g(PY,my+19,5)*g(PX,mx,16)

# ---- eyes and brows -------------------------------------------------------------------------------------------------
eye=np.zeros((H,W))
for E in S['eyes']:
    s=E['side']                                                        # +1 = temple to the right
    op=spline(E['open']); outer=spline(E['outer']); oM=poly(op); oA=blur(oM,.16)
    top=spline(E['top'],closed=False); low=spline(E['low'],closed=False); crest=spline(E['crest'],closed=False)
    ux=np.sort(crest[:,0]); cy=np.interp(PX,crest[np.argsort(crest[:,0]),0],crest[np.argsort(crest[:,0]),1])
    ins=(PX>ux[0]-2)&(PX<ux[-1]+2)
    # lid: a fold above the lash line, soft light on the lid, a little shadow in the socket
    fold=np.exp(-((PY-(cy-5.2))/1.15)**2)*ss(ux[0]-1,ux[0]+12,PX)*(1-ss(ux[-1]-12,ux[-1]+1,PX))
    skin*=(1-.27*fold)[...,None]; hgt-=1.25*np.exp(-((PY-(cy-5.0))/1.5)**2)*ss(ux[0]-1,ux[0]+12,PX)*(1-ss(ux[-1]-12,ux[-1]+1,PX))
    roll=np.exp(-((PY-(cy-2))/2.2)**2)*ins; hgt+=.9*roll; gloss+=.10*roll
    ec=np.array(E['iris'][:2]); rr=np.sqrt(((PX-op[:,0].mean())/36)**2+((PY-op[:,1].mean())/25)**2)
    skin*=(1-.13*np.clip(blur(((rr<1)).astype(float),3.5),0,1)*(1-ss(op[:,1].mean()-6,op[:,1].mean()+12,PY)))[...,None]
    # lower lid: wet rim, soft bag
    ly=np.interp(PX,low[np.argsort(low[:,0]),0],low[np.argsort(low[:,0]),1]); inl=ss(low[:,0].min()-1,low[:,0].min()+5,PX)*(1-ss(low[:,0].max()-5,low[:,0].max()+1,PX))
    bag=np.exp(-((PY-(ly+6.2))/1.5)**2)*inl; skin*=(1-.10*bag)[...,None]; hgt-=.55*bag; hgt+=.9*np.exp(-((PY-(ly+2.6))/2.1)**2)*inl
    rim=np.exp(-((PY-(ly+.75))/.62)**2)*inl*(1-oM); skin=over(skin,(196,112,100),rim*.55); gloss=np.maximum(gloss,rim*.62)
    lowline=np.exp(-((PY-(ly+1.75))/.5)**2)*inl; skin=over(skin,(66,24,22),lowline*.42)
    # white of the eye: a ball in the shade of the lid
    bx=(PX-op[:,0].mean())/33; by=(PY-212)/23
    ball=np.clip(1-.42*(bx*bx+by*by),.3,1)
    ty=np.interp(PX,top[np.argsort(top[:,0]),0],top[np.argsort(top[:,0]),1]); shade=.50+.50*ss(-1,10,PY-ty)
    dist=np.array([np.min(np.hypot(op[:,0]-0,op[:,1]-0))]) if False else None
    white=np.stack([236*ball*shade**.8,225*ball*shade,219*ball*shade],2)
    inner=np.array(E['inner']); temple=np.array(E['temple'])
    for q,a in ((inner,.62),(temple,.38)): white=over(white,(190,104,98),a*np.exp(-(((PX-q[0])/8)**2+((PY-q[1])/6)**2)))
    veins=[]
    for k in range(16):
        q=inner if k%2 else temple; c=np.array(E['iris'][:2]); a=q+(c-q)*.06+rng.normal(0,2.2,2); b=q+(c-q)*rng.uniform(.3,.5)+rng.normal(0,2.5,2); mdl=(a+b)/2+rng.normal(0,1.6,2)
        veins.append((spline([a,mdl,b],8,False),.3,.08,rng.uniform(.4,.9)))
    white=over(white,(176,72,66),blur(strokes(veins),.18)*.30)
    car=np.exp(-(((PX-inner[0]-(-s)*-2.2)/2.7)**2+((PY-inner[1]+.9)/2.0)**2)); white=over(white,(186,92,86),car*.75)
    skin=skin*(1-oA[...,None])+white*oA[...,None]; eye=np.maximum(eye,oA)
    # lash line: the dark band of the painting, now made of lashes
    band=np.clip(poly(outer)-oM,0,1); d_in=np.clip((ty-PY)/np.maximum(ty-cy,1.5),0,1)      # 0 at the eye, 1 at the crest
    dens=band*(1-.30*ss(.72,1.0,d_in))
    skin=over(skin,(20,7,9),blur(dens,.28)*.97)
    L=[]
    for k in range(150):                                               # upper lashes: fan out from the line, longer to the temple
        t=(k+.5)/150; p=at(top,t)+rng.normal(0,.25,2); f=t if s>0 else 1-t             # f: 0 nose side, 1 temple
        q=at(crest,min(1,max(0,t+ (0.05*s)*(f-.3)))); up_=q-p; ln=np.linalg.norm(up_)
        fan=np.array([s*(.9*f-.28),-1.0+.25*f]); fan/=np.linalg.norm(fan)
        r=rng.uniform(.92,1.1)+.10*ss(.55,1,f)*rng.uniform(.5,1); end=p+up_*r*.74+fan*ln*.13*r+fan*(.25+1.5*ss(.6,1,f)*rng.random())
        mid=(p+end)/2+np.array([-s*.5*(f-.2),.25])*ln*.10+np.array([0,.6])
        L.append((spline([p,mid,end],8,False),rng.uniform(.85,1.25),.16,rng.uniform(.75,1)))
    for k in range(34):                                                # lower lashes: short and sparse, temple half
        f=rng.uniform(.30,1)**.8; t=f if s>0 else 1-f; p=at(low,t)+np.array([0,1.5]); ln=rng.uniform(1.5,3.3)*(.55+.45*f)
        e=p+np.array([s*(.95*f-.25),.9])*ln; L.append((spline([p,(p+e)/2+np.array([s*-.2,.3]),e],6,False),.42,.1,rng.uniform(.30,.58)))
    lash=blur(strokes(L),.12); lash*=(1-oM*.999*(PY>ty+.6)); skin=over(skin,(17,6,8),lash*.96); hgt+=.5*lash*(1-oA); gloss=gloss*(1-.25*np.clip(band+lash,0,1))
    eye*=1-np.clip(lash*1.2,0,1)*(PY<ty+1.2)
    # brow: hair by hair inside the painted shape
    bp=spline(E['brow'],8); bm=poly(bp); bs=blur(bm,.9)
    skin=over(skin,(46,17,15),bs*.80)
    ax=spline(E['browline'],closed=False); hs=[]                        # browline runs from the nose to the temple
    from matplotlib.path import Path
    B=Path(bp); n=0; tries=0
    while n<430 and tries<9000:
        tries+=1; t=rng.random()**.92; c=at(ax,t); tan=at(ax,min(1,t+.03))-at(ax,max(0,t-.03)); tan/=np.linalg.norm(tan); nor=np.array([tan[1],-tan[0]]); nor*=np.sign(-nor[1]) if nor[1] else 1
        o=rng.uniform(-8,8); r0=c+nor*o
        if not B.contains_point(r0,radius=.3): continue
        lift=(1.15*(1-t)**1.6+.16)*(1 if o<3 else .45)-.42*max(0,o/6)*ss(.25,.6,t); ln=rng.uniform(6,10.5)*(1-.38*t); dr=tan+nor*lift; dr/=np.linalg.norm(dr)
        e=r0+dr*ln; md=(r0+e)/2+nor*rng.uniform(.0,.55)
        if not B.contains_point(e,radius=1.0): e=r0+(e-r0)*.62; md=(r0+e)/2
        if not B.contains_point(e,radius=1.6): continue
        hs.append((spline([r0,md,e],6,False),rng.uniform(.75,1.15),.15,rng.uniform(.65,1))); n+=1
    hr=blur(strokes(hs),.10); skin=over(skin,(21,9,9),hr*.94); hi=blur(strokes(hs[::5]),.08)*hr; skin=over(skin,(82,44,34),hi*.16); hgt+=.55*hr+.5*bs; gloss=gloss*(1-.35*bs)
eye=np.clip(eye,0,1)

# ---- out -------------------------------------------------------------------------------------------------------------
pores=np.clip(noise(1.1,1,9)-1.0,0,1)*(1-eye)*(1-lip); skin*=(1-.022*pores)[...,None]
def down(a): return np.array(Image.fromarray(a.astype(np.float32),'F').resize(OUT,Image.BOX if OUT[0]*2==W else Image.LANCZOS))
A_=np.stack([down(skin[...,c]) for c in range(3)],2)
hgt=blur(hgt,.22); gy,gx=np.gradient(hgt,1/K)
k=1-eye; sx,sy=-gx*k,gy*k                                             # slopes: +u, +v (up)
enc=lambda v: np.clip(127.5+127.5*np.tanh(v*.9),0,255)
B_=down(eye); gl=down(np.clip(gloss,0,.7)*(1-eye))
N_=np.stack([enc(down(sx)),enc(down(sy)),255*np.clip(gl+B_,0,1)],2)
Image.fromarray(A_.clip(0,255).round().astype('uint8')).save(out+'/hd_a.png'); Image.fromarray(N_.round().astype('uint8')).save(out+'/hd_n.png')
