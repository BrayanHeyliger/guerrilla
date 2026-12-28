import json,base64,io
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
im=Image.open('/home/user/pv/face.png').convert('RGB').resize((580,580),Image.LANCZOS)
a=np.array(im).astype(float)
base=np.array([154,74,63],float)
s=a.sum(2,keepdims=True); br=base[:2]/base.sum()
dist=np.hypot(a[...,0]/s[...,0]-br[0], a[...,1]/s[...,0]-br[1])
dark=(a[...,0]<95)|(dist>0.12)
k=Image.new('L',(580,580),0); D=ImageDraw.Draw(k)
D.polygon([(100,228),(122,196),(160,183),(215,190),(272,222),(266,236),(200,215),(130,215),(108,232)],fill=255)
D.polygon([(480,226),(458,196),(422,182),(375,192),(330,224),(336,238),(392,213),(450,210),(474,226)],fill=255)
D.ellipse((112,240,262,325),fill=255); D.ellipse((332,240,468,325),fill=255)
D.rectangle((190,320,390,500),fill=255)
keep=np.array(k.filter(ImageFilter.MaxFilter(5)))>0
m=Image.fromarray(((dark&~keep)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(7))
m=np.array(m)[...,None]/255.0
m[keep]=0
o=Image.fromarray((a*(1-m)+base*m).clip(0,255).astype(np.uint8)); o.save('/tmp/z/facesm.png')
d=json.load(open('/tmp/z/exp/mesh.json'))
b=io.BytesIO(); o.save(b,'JPEG',quality=90)
open('/home/claude/brayanheyliger/guerrilla/src/game/newkid-data.js','w').write(
 '// Generated from tools/newkid (Blender head + hand-painted face). Positions: int16 ×1/32 model px; normals int8.\n'
 'export const NK_MESH = %s;\n' % json.dumps(d,separators=(',',':')) +
 "export const NK_FACE = 'data:image/jpeg;base64,%s';\n" % base64.b64encode(b.getvalue()).decode())
