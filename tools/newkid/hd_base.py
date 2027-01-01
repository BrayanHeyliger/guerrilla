import numpy as np
from PIL import Image, ImageDraw
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def expression(a):
    """the approved bigger eyes and half smile (port of newkid.js expression), on the 768x384 painting"""
    a=a.astype(float); out=a.copy(); H,W=a.shape[:2]
    def at(x,y):
        x0=np.floor(x).astype(int); y0=np.floor(y).astype(int); fx=(x-x0)[...,None]; fy=(y-y0)[...,None]
        return (src[y0,x0]*(1-fx)+src[y0,x0+1]*fx)*(1-fy)+(src[y0+1,x0]*(1-fx)+src[y0+1,x0+1]*fx)*fy
    src=a.copy(); Y,X=np.mgrid[0:H,0:W].astype(float)
    for cx in (333.5,434.5):
        cy=209.5; rx,ry=46,31; side=1 if cx>383.5 else -1
        r2=((X-cx)/rx)**2+((Y-cy)/ry)**2; m=r2<1; k=1-ss(.45,1,r2); u=side*(X-cx)/rx
        sx=cx+(X-cx)*(1-.2*k); sy=cy+(Y-cy)*(1-.3*k)+11*u*np.abs(u)*k
        out[m]=at(sx[m],sy[m])
    Mx,My=383.5,268; u=(X-Mx)/25; v=(Y-My)/10
    w=np.exp(-v*v)*(1-ss(1.1,1.75,np.abs(u))); lift=(np.where(u>0,11.5,8.5)*np.minimum(1.2,u*u)-1)*w
    m=(np.abs(X-Mx)<44)&(np.abs(Y-My)<22); out[m]=at(X[m],(Y+lift)[m]); return out
if __name__=='__main__':
    im=np.array(Image.open('/tmp/o/NK_FACE.jpeg').convert('RGB')); e=expression(im); Image.fromarray(e.clip(0,255).astype('uint8')).save('own.png')
    def grid(box,z,fn):
        c=Image.open('own.png').crop(box).resize(((box[2]-box[0])*z,(box[3]-box[1])*z),Image.BICUBIC); d=ImageDraw.Draw(c)
        for x in range(box[0],box[2],5): d.line([((x-box[0])*z,0),((x-box[0])*z,c.size[1])],fill=(0,255,255) if x%10==0 else (0,110,110)); 
        for y in range(box[1],box[3],5): d.line([(0,(y-box[1])*z),(c.size[0],(y-box[1])*z)],fill=(0,255,255) if y%10==0 else (0,110,110))
        for x in range(box[0],box[2],10): d.text(((x-box[0])*z+2,2),str(x),fill=(255,255,0))
        for y in range(box[1],box[3],10): d.text((2,(y-box[1])*z+2),str(y),fill=(255,255,0))
        c.save(fn)
    grid((280,160,385,245),14,'g1.png'); grid((385,160,490,245),14,'g2.png'); grid((340,230,430,300),16,'g3.png')
