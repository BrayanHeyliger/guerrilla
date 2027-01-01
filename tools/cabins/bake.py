# Beach cabin for the locker: builds the hut, its door and a half door (the game leaves that one out), bakes the light into one 1024 picture and writes
# the geometry (position, light uv, paint) as a js module. blender -b -P bake.py -- <out dir> <size> <spp>
import bpy, math, random, sys, json, base64, struct
import numpy as np
from mathutils import Vector
out,SZ,SPP=sys.argv[sys.argv.index('--')+1],int(sys.argv[-2]),int(sys.argv[-1])
random.seed(7); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
S=2.15; parts={'body':[], 'door':[], 'half':[]}; cur='body'
white=bpy.data.materials.new('w'); white.use_nodes=True; nt=white.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.72,.72,.72,1); b.inputs['Roughness'].default_value=.8; b.inputs['Specular IOR Level'].default_value=.15
g=nt.nodes.new('ShaderNodeNewGeometry'); mp=nt.nodes.new('ShaderNodeVectorMath'); mp.operation='MULTIPLY'; mp.inputs[1].default_value=(9,9,1.1); n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=5; n.inputs['Detail'].default_value=5; bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.28; bp.inputs['Distance'].default_value=.03
nt.links.new(g.outputs['Position'],mp.inputs[0]); nt.links.new(mp.outputs[0],n.inputs['Vector']); nt.links.new(n.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs['Normal'],b.inputs['Normal'])
def hx(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def reg(o,paint,hide=()):
    # paint: '#rrggbb' fixed, 'A' / 'B' = the hut's two colours
    o['paint']=json.dumps((hx(paint)+(0,)) if paint[0]=='#' else ((255,255,255,128) if paint=='A' else (255,255,255,255)))
    o.data.materials.clear(); o.data.materials.append(white); o['big']=1 if max(f.area for f in o.data.polygons)>1.2 else 0; parts[cur].append(o); return o
def box(p,s,paint,rot=(0,0,0),bev=0,drop=''):
    bpy.ops.mesh.primitive_cube_add(location=p); o=bpy.context.object; o.scale=[q/2 for q in s]; o.rotation_euler=rot; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    # faces nobody sees: k back, b bottom, l/r sides
    import bmesh
    if drop:
        bm=bmesh.new(); bm.from_mesh(o.data); D={'k':Vector((0,1,0)),'b':Vector((0,0,-1)),'l':Vector((-1,0,0)),'r':Vector((1,0,0)),'t':Vector((0,0,1))}
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if any(f.normal.dot(D[c])>.9 for c in drop)],context='FACES'); bm.to_mesh(o.data); bm.free()
    if bev: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=1; md.limit_method='ANGLE'
    return reg(o,paint)
def face(V,paint):
    me=bpy.data.meshes.new('f'); me.from_pydata(V,[],[tuple(range(len(V)))]); me.update(); o=bpy.data.objects.new('f',me); sc.collection.objects.link(o); return reg(o,paint)
def ball(p,r,paint,seg=14):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=r,location=p); bpy.ops.object.shade_smooth(); return reg(bpy.context.object,paint)
W=1.74;Hh=2.12;dw=.86;dh=1.86; WH='#fffaf0'
def hut(x):
    for k in range(12):
        px=-W/2+k*W/12; pw=W/12; c=px+pw/2; P='A' if k%2 else 'B'
        if abs(c)>dw/2-.01: box((x+c,0,Hh/2),(pw,.08,Hh),P,drop='kbtlr')
        else: box((x+c,0,(Hh+dh)/2),(pw,.08,Hh-dh),P,drop='ktlr')
        hl=.78*(1-abs(px)/(W/2)); hr=.78*(1-abs(px+pw)/(W/2))
        face([(x+px,-.04,Hh),(x+px+pw,-.04,Hh),(x+px+pw,-.04,Hh+hr),(x+px,-.04,Hh+hl)],P)
    face([(x-W/2,-.02,0),(x+W/2,-.02,0),(x+W/2,-.02,.02),(x-W/2,-.02,.02)],'#8a5a33')
    L=math.hypot(W/2+.16,.86); ang=math.atan2(.86,W/2+.16)
    for s in (-1,1):
        box((x+s*W/2,.9,Hh/2),(.07,1.8,Hh),'A',drop='kbt'+('l' if s>0 else 'r'))
        box((x+s*(W/4+.04),.75,Hh+.41),(L,2.0,.07),'A',(0,s*ang,0),drop='kb')
        box((x+s*(W/4+.04),-.26,Hh+.40),(L+.02,.05,.15),WH,(0,s*ang,0),.012,drop='k')
        box((x+s*(dw/2+.035),-.06,dh/2),(.08,.07,dh),WH,bev=.01,drop='kb'); box((x+s*W/2,-.05,Hh/2),(.09,.07,Hh),WH,bev=.01,drop='kb')
    ball((x,-.27,Hh+.85),.09,'#ffc13d'); box((x,-.06,dh+.03),(dw+.16,.08,.09),WH,bev=.01,drop='k'); box((x,-.02,.03),(W+.1,.5,.1),'#b57a45',bev=.01,drop='kb')
    # inside
    face([(x-.8,1.2,0),(x+.8,1.2,0),(x+.8,1.2,2.1),(x-.8,1.2,2.1)],'#ffe2b0'); face([(x-.8,0,.06),(x+.8,0,.06),(x+.8,1.2,.06),(x-.8,1.2,.06)],'#c08a52')
    face([(x-.8,1.2,0),(x-.8,1.2,2.1),(x-.8,.04,2.1),(x-.8,.04,0)],'#f7cf95'); face([(x+.8,.04,0),(x+.8,.04,2.1),(x+.8,1.2,2.1),(x+.8,1.2,0)],'#f7cf95'); face([(x-.8,1.2,2.1),(x+.8,1.2,2.1),(x+.8,.04,2.1),(x-.8,.04,2.1)],'#e9c48a')
    box((x,1.1,1.62),(1.3,.05,.05),'#8a5a33',drop='k')
    for q,cc in ((-.28,'#ff6f5b'),(-.12,'#36c9ea'),(.1,'#ffc13d'),(.27,'#22b8a4')): box((x+q,1.02,1.38),(.13,.1,.44),cc,bev=.03,drop='k')
    # the board for the name (the words are drawn by the game)
    box((x,-.12,Hh+.17),(1.10,.06,.34),WH,bev=.03,drop='k')
def door(x0,lo,hi,rails):
    # hinge at the origin of the part: x from 0 to dw, standing 5 cm in front of the wall
    for i in range(5): box((x0+dw/10+i*dw/5,0,(lo+hi)/2),(dw/5-.008,.05,hi-lo),'A',drop='lr' if 0<i<4 else 'r' if i==0 else 'l')
    box((x0+dw/2,0,(lo+hi)/2),(dw-.02,.03,hi-lo-.01),'A',drop='lrtb')
    for z in rails: box((x0+dw/2,-.04,z),(dw-.05,.035,.11),WH,bev=.008,drop='k')
hut(0)
cur='door'; door(-dw/2,.05,dh-.01,(.45,1.45)); ball((dw/2-.09,-.05,.95),.035,'#ffc13d',10)
cur='half'; door(-dw/2+30,.05,.86,(.22,.69)); box((30,-.02,.875),(dw+.02,.14,.05),WH,bev=.01)
# neighbours only throw their shadow and bounce
cur='body'; keep=list(parts['body']); parts['body']=[]; hut(-S); hut(S); nb=parts['body']; parts['body']=keep
bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,-.06)); gr=bpy.context.object; gm=bpy.data.materials.new('g'); gm.use_nodes=True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.5,.36,.22,1); gr.data.materials.append(gm)
bpy.ops.mesh.primitive_plane_add(size=6,location=(30,.06,1),rotation=(math.pi/2,0,0)); bw=bpy.context.object; bw.data.materials.append(gm)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.80,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
l=bpy.data.lights.new('s','SUN'); l.energy=2.9; l.color=(1,.91,.76); l.angle=.03; so=bpy.data.objects.new('s',l); sc.collection.objects.link(so); so.rotation_euler=(.9,-.42,-.15)
p=bpy.data.lights.new('p','POINT'); p.energy=26; p.color=(1,.80,.52); p.shadow_soft_size=.12; po=bpy.data.objects.new('p',p); sc.collection.objects.link(po); po.location=(0,.35,1.75)
sc.render.engine='CYCLES'; sc.cycles.samples=SPP; sc.cycles.max_bounces=5; sc.cycles.use_denoising=False; sc.cycles.use_adaptive_sampling=False; sc.cycles.sample_clamp_indirect=2
# the door is baked standing open beside its frame would change with its angle: baked shut, without the hut's wall shadow
for o in parts['door']: o.location.y-=.045
meshes={}
dg=bpy.context.evaluated_depsgraph_get
for name,obs in parts.items():
    for o in obs:
        bpy.context.view_layer.objects.active=o; o.select_set(True)
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        col=o.data.attributes.new('paint','FLOAT_COLOR','POINT'); c=[v/255 for v in json.loads(o['paint'])]
        for d in col.data: d.color=c
        ba=o.data.attributes.new('big','INT','FACE')
        for d in ba.data: d.value=o['big']
        o.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); bpy.context.object.name='P_'+name; meshes[name]=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); bpy.ops.object.select_all(action='DESELECT')
# one atlas for the three
for o in meshes.values(): o.select_set(True)
bpy.context.view_layer.objects.active=meshes['body']; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0015,area_weight=0,correct_aspect=True,scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
# shelf packing: the islands are long boards, so rows of equal height fill the square
isl=[]
for k in parts:
    me=bpy.data.objects['P_'+k].data; uv=me.uv_layers.active.data; par=list(range(len(me.loops)))
    def find(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    seen={}
    for p in me.polygons:
        L=list(p.loop_indices)
        for li in L: par[find(li)]=find(L[0])
        for li in L:
            key=(me.loops[li].vertex_index,round(uv[li].uv[0],5),round(uv[li].uv[1],5))
            if key in seen: par[find(li)]=find(seen[key])
            else: seen[key]=li
    gr_={}
    for i in range(len(me.loops)): gr_.setdefault(find(i),[]).append(i)
    A3={};A2={};lp={}
    for p in me.polygons:
        r=find(p.loop_indices[0]); A3[r]=A3.get(r,0)+p.area; U=[uv[i].uv for i in p.loop_indices]; A2[r]=A2.get(r,0)+abs(sum(U[i][0]*U[(i+1)%len(U)][1]-U[(i+1)%len(U)][0]*U[i][1] for i in range(len(U))))/2
    for r,L in gr_.items():
        q=math.sqrt(A3[r]/A2[r]) if A2[r]>1e-12 and A3[r]>1e-5 else 0
        if A3[r]>1.2: q*=.42
        P=[(uv[i].uv[0]*q,uv[i].uv[1]*q) for i in L]; x0=min(p[0] for p in P); y0=min(p[1] for p in P); w=max(p[0] for p in P)-x0; h=max(p[1] for p in P)-y0
        isl.append((uv,L,P,x0,y0,w,h,w>h))
isl.sort(key=lambda q:-max(q[5],q[6])); M=3/SZ
def pack(f,put=False):
    x=y=M; row=0
    for uv,L,P,x0,y0,w,h,r in isl:
        a,b=(h,w) if r else (w,h); a=a*f; b=b*f
        if x+a+M>1: x=M; y+=row+M; row=0
        if y+b+M>1: return False
        if put:
            for i,(u,v) in zip(L,P): uv[i].uv=(x+((v-y0) if r else (u-x0))*f, y+((u-x0) if r else (v-y0))*f)
        x+=a+M; row=max(row,b)
    return True
lo,hi=.01,20.
for _ in range(40):
    mid=(lo+hi)/2
    if pack(mid): lo=mid
    else: hi=mid
pack(lo,True); print('pack',lo,len(isl))
bpy.ops.object.mode_set(mode='OBJECT')
meshes={k:bpy.data.objects['P_'+k] for k in meshes}
img=bpy.data.images.new('L',SZ,SZ,float_buffer=True); tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=img; nt.nodes.active=tn
sc.render.bake.use_pass_direct=True; sc.render.bake.use_pass_indirect=True; sc.render.bake.use_pass_color=False; sc.render.bake.margin=3
# the door hangs in the doorway only for its own bake, so the room behind keeps its light
meshes['door'].hide_render=True
for k in ('body','half','door'):
    if k=='door': meshes['door'].hide_render=False
    bpy.ops.object.select_all(action='DESELECT'); meshes[k].select_set(True); bpy.context.view_layer.objects.active=meshes[k]
    sc.render.bake.use_clear=(k=='body'); bpy.ops.object.bake(type='DIFFUSE')
a=np.array(img.pixels[:],dtype=np.float32).reshape(SZ,SZ,4)[...,:3]
np.save(out+'/light.npy',a); print('light range',np.percentile(a,[50,90,99,99.9]))
res={}
for k,o in meshes.items():
    me=o.data; me.calc_loop_triangles(); uv=me.uv_layers.active.data; pc=me.attributes['paint'].data; seen={}; V=[];I=[]
    ox=30 if k=='half' else 0
    for t in me.loop_triangles:
        for li in t.loops:
            vi=me.loops[li].vertex_index; u=uv[li].uv; key=(vi,round(u[0],5),round(u[1],5))
            if key not in seen: co=me.vertices[vi].co; c=pc[vi].color; seen[key]=len(V); V.append((co.x-ox,co.z,-co.y,u[0],u[1])+tuple(c))
            I.append(seen[key])
    res[k]=(V,I); print(k,len(V),'verts',len(I)//3,'tris')
js='// Beach cabins of the locker: geometry made by tools/cabins/bake.py (do not edit by hand).\n// each vertex: x y z (int16, 1/8000 m), light uv (uint16), paint rgb + slot (0 fixed, 128 first colour, 255 second)\nexport const CABIN_GEO = {\n'
for k,(V,I) in res.items():
    bv=b''.join(struct.pack('<3h2H4B',*[max(-32767,min(32767,round(q*8000))) for q in v[:3]],round(max(0,min(1,v[3]))*65535),round(max(0,min(1,v[4]))*65535),*[round(c*255) for c in v[5:9]]) for v in V); bi=struct.pack('<%dH'%len(I),*I)
    js+=f"  {k}: {{ n: {len(V)}, v: '{base64.b64encode(bv).decode()}', i: '{base64.b64encode(bi).decode()}' }},\n"
open(out+'/cabin-geo.js','w').write(js+'};\n')
