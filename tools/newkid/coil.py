# tile of tight curls as a height map (512 px = 64 mm), wraps on both axes
import numpy as np
from PIL import Image
N=512; mm=N/64; rng=np.random.default_rng(3); h=np.zeros((N,N)); cov=np.zeros((N,N))
C=[]; n=17
for lay in range(3):
    for i in range(n//2+1):
        for j in range(n//2+1):
            C.append((( i+.5*(j%2)+rng.uniform(-.33,.33)+lay*.37)*N/(n//2+1),(j+rng.uniform(-.33,.33)+lay*.41)*N/(n//2+1),lay*1.6+rng.uniform(-1.2,1.2)))
for cx,cy,z0 in C:
    R=rng.uniform(3.0,4.6)*mm; rt=rng.uniform(.75,1.0)*mm; turns=rng.uniform(1.7,2.5); ph=rng.uniform(0,6.28); d=rng.choice([-1,1]); tx,ty=rng.normal(0,2.2*mm,2); S=int(turns*64)
    sq=rng.uniform(.72,1); ra=rng.uniform(0,3.14)
    for s in range(S):
        u=s/S; th=ph+d*u*turns*6.283; r=R*(.55+.45*np.sin(np.pi*min(1,.35+u*.6)))*(1-.55*max(0,u-.72)/.28)
        a,b=r*np.cos(th),r*np.sin(th)*sq; x=cx+a*np.cos(ra)-b*np.sin(ra)+tx*u; y=cy+a*np.sin(ra)+b*np.cos(ra)+ty*u; z=(z0+u*6.0)*mm*.8; q=rt*(1-.35*u)
        m=int(q)+2; ix=np.arange(int(x)-m,int(x)+m+1); iy=np.arange(int(y)-m,int(y)+m+1); gx,gy=np.meshgrid(ix-x,iy-y); dd=q*q-gx*gx-gy*gy; v=np.where(dd>0,z+np.sqrt(np.maximum(dd,0)),-1e9)
        I=np.ix_(iy%N,ix%N); h[I]=np.maximum(h[I],v)
h-=np.percentile(h,2); h=np.clip(h/np.percentile(h,99.7),0,1)
Image.fromarray((h*255).astype('uint8')).save('coil.png'); Image.fromarray((h*255).astype('uint8')).save('coil.webp',quality=82)
