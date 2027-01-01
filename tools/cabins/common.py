import bpy, math, random, sys, json
from mathutils import Vector, noise
from bpy_extras.object_utils import world_to_camera_view as w2c
import os; S2=os.environ.get('SPRITES','')+'/'   # pictures of the surfers, only for the mock-ups
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; M={}
argv=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
def lin(h): return [((int(h[i:i+2],16)/255)**2.2) for i in (1,3,5)]+[1]
def mat(h,rough=.55,emit=0,nz=0,scale=40,bump=0,spec=.5):
    k=(h,rough,emit,nz,scale,bump,spec)
    if k in M: return M[k]
    m=bpy.data.materials.new(h); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; c=lin(h)
    b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec
    if emit: b.inputs['Emission Color'].default_value=c; b.inputs['Emission Strength'].default_value=emit
    if nz or bump:
        g=nt.nodes.new('ShaderNodeNewGeometry'); t=nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=5
        nt.links.new(g.outputs['Position'],t.inputs['Vector'])
        if nz:
            r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.36; r.color_ramp.elements[1].position=.66
            r.color_ramp.elements[0].color=[v*(1-nz) for v in c[:3]]+[1]; r.color_ramp.elements[1].color=[min(1,v*(1+nz*.7)) for v in c[:3]]+[1]
            nt.links.new(t.outputs['Fac'],r.inputs['Fac']); nt.links.new(r.outputs['Color'],b.inputs['Base Color'])
        if bump:
            bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.04
            nt.links.new(t.outputs['Fac'],bp.inputs['Height']); nt.links.new(bp.outputs['Normal'],b.inputs['Normal'])
    M[k]=m; return m
def put(o,m):
    if o.type=='MESH': o.data.materials.append(m)
    return o
def obj(n,V,F,m,smooth=False):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(v) for v in V],[],F); me.update(); o=bpy.data.objects.new(n,me); sc.collection.objects.link(o)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return put(o,m)
def ball(p,r,m,s=(1,1,1),seg=20):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=max(6,seg//2),radius=r,location=p); o=bpy.context.object; o.scale=s; bpy.ops.object.shade_smooth(); return put(o,m)
def cyl(a,b,r,m,r2=None,v=20):
    a,b=Vector(a),Vector(b); d=b-a
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(a+b)/2); o=bpy.context.object
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y')
    if v>14:
        for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    return put(o,m)
def box(p,s,m,rot=(0,0,0),bev=.02):
    bpy.ops.mesh.primitive_cube_add(location=p); o=bpy.context.object; o.scale=[q/2 for q in s]; o.rotation_euler=rot
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bev: md=o.modifiers.new('b','BEVEL'); md.width=bev; md.segments=3
    return put(o,m)
def torus(p,R,r,m,rot=(0,0,0),seg=64):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=p,rotation=rot,major_segments=seg,minor_segments=20); o=bpy.context.object; bpy.ops.object.shade_smooth(); return put(o,m)
def striped_torus(p,R,r,cols,n,rot=(0,0,0)):
    o=torus(p,R,r,mat(cols[0],.22),rot,72); o.data.materials.clear()
    for c in cols: o.data.materials.append(mat(c,.22))
    for f in o.data.polygons: f.material_index=int(((math.atan2(f.center.y,f.center.x)+math.pi)/math.tau)*n+.001)%n%len(cols)
    return o
SPR={}
def sprite(name,pos,size,cam,dim=1.0,flip=False,tint=None,roll=0,shadow=True,em=1.0):
    """picture of the real game character, facing the camera; pos = world point of the picture's centre"""
    k=(name,dim,tint,em)
    if k not in SPR:
        m=bpy.data.materials.new('s'+name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
        im=nt.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(S2+name+'.png',check_existing=True); im.extension='CLIP'
        e=nt.nodes.new('ShaderNodeEmission'); e.inputs['Strength'].default_value=em; t=nt.nodes.new('ShaderNodeBsdfTransparent'); mx=nt.nodes.new('ShaderNodeMixShader'); o=nt.nodes.new('ShaderNodeOutputMaterial')
        col=im.outputs['Color']
        if tint or dim!=1:
            mm=nt.nodes.new('ShaderNodeMix'); mm.data_type='RGBA'; mm.blend_type='MULTIPLY'; mm.inputs['Factor'].default_value=1
            nt.links.new(col,mm.inputs['A']); c=lin(tint or '#ffffff'); mm.inputs['B'].default_value=[v*dim for v in c[:3]]+[1]; col=mm.outputs['Result']
        nt.links.new(col,e.inputs['Color']); nt.links.new(im.outputs['Alpha'],mx.inputs['Fac']); nt.links.new(t.outputs[0],mx.inputs[1]); nt.links.new(e.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o.inputs['Surface'])
        SPR[k]=m
    h=size/2; s=-1 if flip else 1
    me=bpy.data.meshes.new('sp'); me.from_pydata([(-h*s,-h,0),(h*s,-h,0),(h*s,h,0),(-h*s,h,0)],[],[(0,1,2,3)]); uv=me.uv_layers.new();
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]): uv.data[i].uv=c
    o=bpy.data.objects.new('sp',me); sc.collection.objects.link(o); me.materials.append(SPR[k]); o.location=pos
    o.rotation_mode='QUATERNION'; from mathutils import Quaternion
    o.rotation_quaternion=cam.matrix_world.to_quaternion() @ Quaternion((0,0,1),roll)
    o.visible_shadow=shadow; return o
def camera(loc,target,lens,sx=0,sy=0):
    c=bpy.data.cameras.new('c'); c.lens=lens; c.sensor_width=36; c.shift_x=sx; c.shift_y=sy; c.clip_end=600
    o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.camera=o; bpy.context.view_layer.update(); return o
def sun(rot,e,col=(1,.93,.8),ang=.02):
    l=bpy.data.lights.new('s','SUN'); l.energy=e; l.color=col; l.angle=ang; o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.rotation_euler=rot
def sky(stops,strength=1.0):
    """vertical gradient, by elevation"""
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; g=nt.nodes.new('ShaderNodeTexCoord'); sp=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(g.outputs['Generated'],sp.inputs[0]); nt.links.new(sp.outputs['Z'],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=strength
    e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for q,(p,c) in zip(e,stops): q.position=p; q.color=lin(c)
def palm(x,y,h,lean,size,z0=0):
    pts=[Vector((x+lean*(t**2),y,z0+h*t)) for t in [i/14 for i in range(15)]]
    for i in range(14): cyl(pts[i],pts[i+1],.17-.005*i,mat('#8d6238',.9,0,.35,20,.7),.15-.005*i,14); ball(pts[i],.175-.005*i,mat('#77522f',.95),(1,1,.25),12)
    top=pts[-1]; B={}
    for k in range(10):
        a=k/10*math.tau+random.uniform(-.2,.2); L=size*random.uniform(.85,1.15); d=Vector((math.cos(a),math.sin(a)*.8,0))
        sp=[top+d*(L*t)+Vector((0,0,L*(.55*t-.85*t*t))) for t in [i/16 for i in range(17)]]; side=Vector((-d.y,d.x,0)).normalized(); V,F=B.setdefault(k%3,([],[]))
        for i in range(1,16):
            w=size*.3*math.sin(i/16*math.pi)**.6
            for s in (-1,1):
                b=len(V); tip=sp[i]+side*(s*w)+(sp[i+1]-sp[i])*2-Vector((0,0,w*.45)); V+=[sp[i-1],sp[i+1],tip]; F.append((b,b+1,b+2))
    for k,(V,F) in B.items(): obj('leaf',V,F,mat(['#2f9a4a','#3fb35a','#23803e'][k],.5))
    for k in range(3): ball(top+Vector((math.cos(k*2.1)*.17,math.sin(k*2.1)*.17-.05,-.18)),.13,mat('#7b4f26',.7))
ICO=None
def drops(n,c,spread,r0,r1,m,f=None):
    global ICO
    import numpy as np, bmesh
    if ICO is None:
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1); ICO=(np.array([v.co[:] for v in bm.verts]),np.array([[v.index for v in q.verts] for q in bm.faces])); bm.free()
    v0,f0=ICO; P=np.array([(Vector(c)+(f() if f else Vector([random.gauss(0,q) for q in spread])))[:] for _ in range(n)]); R=np.array([random.uniform(r0,r1) for _ in range(n)])
    V=(v0[None]*R[:,None,None]+P[:,None]).reshape(-1,3); Fc=(f0[None]+(np.arange(n)*len(v0))[:,None,None]).reshape(-1,3)
    me=bpy.data.meshes.new('dr'); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(Fc.size); me.loops.foreach_set('vertex_index',Fc.ravel()); me.polygons.add(len(Fc)); me.polygons.foreach_set('loop_start',np.arange(0,Fc.size,3)); me.polygons.foreach_set('use_smooth',np.ones(len(Fc),bool)); me.update(); me.validate()
    o=bpy.data.objects.new('dr',me); sc.collection.objects.link(o); return put(o,m)
def glass(h='#bdeeff',em=.25):
    k='glass'+h
    if k in M: return M[k]
    m=mat(h,.05,em,0,40,0,.9); M[k]=m; return m
def podium(x,y,z,r):
    dk=mat('#1b2747',.35);
    cyl((x,y,z-.26),(x,y,z-.02),r*1.1,dk,r*1.1,96); torus((x,y,z-.14),r*1.1,.035,mat('#ff6f5b',.4,1.6)); cyl((x,y,z-.06),(x,y,z),r*1.02,mat('#26355f',.3),r,96)
    torus((x,y,z-.005),r*.86,.016,mat('#7fe9ff',.4,1.6)); torus((x,y,z-.24),r*1.12,.03,mat('#7fe9ff',.4,1.2))
def crown(x,y,z,r,n=150,h=.5):
    g=glass()
    def f():
        a=random.random()*math.tau; q=random.random(); rr=r*(1+.35*q)+random.gauss(0,.03); return Vector((rr*math.cos(a),rr*math.sin(a),h*q*(1.5-q)*random.uniform(.4,1)))
    drops(int(n*2.2),(x,y,z),None,.006,.024,g,f)
PTS={}
def mark(name,p):
    PTS[name]=p
def render(path,W,H,spp):
    sc.render.engine='CYCLES'; sc.cycles.samples=spp; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.045; sc.cycles.adaptive_min_samples=12; sc.cycles.use_denoising=False; sc.cycles.max_bounces=5; sc.cycles.transparent_max_bounces=24; sc.cycles.sample_clamp_indirect=2; sc.cycles.caustics_reflective=False; sc.cycles.caustics_refractive=False
    sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.filepath=path
    bpy.context.view_layer.update()
    json.dump({k:[w2c(sc,sc.camera,Vector(p)).x,1-w2c(sc,sc.camera,Vector(p)).y] for k,p in PTS.items()},open(path.replace('.png','.json'),'w'))
    bpy.ops.render.render(write_still=True)
