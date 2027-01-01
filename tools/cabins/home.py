# The picture behind the main menu: the street of huts from the water beside the float, out of focus (assets/menu/home.webp),
# and its mask (home-mask.webp): red = water, green = what the wind moves, blue = how near.
#   pip install bpy pillow (5.x, it has the denoiser); python tools/cabins/home.py -- out.png 1920 1180 48 pic
#                                                     python tools/cabins/home.py -- mask.png 480 295 48 mask
# then save both as webp (quality 86 and 90). src/game/beach.js SCENES.home.feet is the spot of `F` in the picture.
import os, sys; HERE=os.path.dirname(os.path.abspath(__file__)); exec(open(os.path.join(HERE,'common.py')).read().replace('use_denoising=False','use_denoising=True'))
import bmesh
def _new(key,make,smooth):
    # meshes straight from bmesh: the operators get slow in a scene with hundreds of pieces
    bm=bmesh.new(); make(bm); me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth=smooth is True or len(p.vertices)==4
    o=bpy.data.objects.new('m',me); sc.collection.objects.link(o); return o
def ball(p,r,m,s=(1,1,1),seg=20):
    o=_new(0,lambda b: bmesh.ops.create_uvsphere(b,u_segments=seg,v_segments=max(6,seg//2),radius=r),True); o.location=p; o.scale=s; return put(o,m)
def cyl(a,b,r,m,r2=None,v=20):
    a,b=Vector(a),Vector(b); d=b-a
    o=_new(0,lambda q: bmesh.ops.create_cone(q,cap_ends=True,segments=v,radius1=r,radius2=r if r2 is None else r2,depth=max(d.length,1e-4)),'side' if v>14 else False); o.location=(a+b)/2; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y'); return put(o,m)
def box(p,s,m,rot=(0,0,0),bev=.02):
    def mk(q): bmesh.ops.create_cube(q,size=1); bmesh.ops.scale(q,vec=s,verts=q.verts)
    o=_new(0,mk,False); o.location=p; o.rotation_euler=rot
    if bev: md=o.modifiers.new('b','BEVEL'); md.width=min(bev,min(s)*.45); md.segments=3
    return put(o,m)
CSUN=((.9,-.42,-.15),3.2,(1,.9,.74))
WH='#fffaf0'
def light(): sky([(0,'#fff0d8'),(.06,'#cfeefb'),(.2,'#7cc6f2'),(.6,'#2f86d6')],.9); sun(*CSUN)
def grain(h):
    m=mat(h,.7,0,.2,9,.3); nt=m.node_tree
    if m.get('gr'): return m
    m['gr']=1
    for n in nt.nodes:
        if n.type=='TEX_NOISE':
            g=[q for q in nt.nodes if q.type=='NEW_GEOMETRY'][0]; v=nt.nodes.new('ShaderNodeVectorMath'); v.operation='MULTIPLY'; v.inputs[1].default_value=(6,.55,6); nt.links.new(g.outputs['Position'],v.inputs[0]); nt.links.new(v.outputs[0],n.inputs['Vector']); n.inputs['Scale'].default_value=7
    return m
def farsea(): obj('sea',[(-300,26,.3),(300,26,.3),(300,900,.3),(-300,900,.3)],[(0,1,2,3)],mat('#2fa3cf',.25,.15,.25,.5,.5))
def sand(x0=-22,x1=22,y0=-12,y1=27,amp=1):
    V=[];F=[];nx,ny=220,90
    for j in range(ny+1):
        for i in range(nx+1):
            x=x0+(x1-x0)*i/nx; y=y0+(y1-y0)*(j/ny)**1.5; V.append((x,y,amp*(.03*math.sin(x*2.1+y)*math.sin(y*3+x*.6)+.03*noise.noise(Vector((x*3,y*3,0)))+.02*noise.noise(Vector((x*9,y*9,1))))-.03))
    for j in range(ny):
        for i in range(nx): a=j*(nx+1)+i; F.append((a,a+1,a+nx+2,a+nx+1))
    obj('sand',V,F,mat('#f0cd90',.95,0,.14,30,.5),True)
def deck(x0,x1,y0=-2.55,y1=-.5):
    n=int((x1-x0)/.43); C=['#d39a62','#c68a52','#dca671','#cd9159','#d79f69']
    for k in range(n): box((x0+.215+k*.43,(y0+y1)/2,.03),(.405,y1-y0,.09),grain(C[(k*3)%5]),bev=.015)
def hut(x,y,a,b,name=None,inside=None,door=True,roof=None):
    w=1.74;h=2.12;dw=.86;dh=1.86;white=mat(WH,.5)
    for k in range(12):
        pw=w/12;px=-w/2+k*pw;c=px+pw/2;M2=mat(a if k%2 else b,.55,0,.08,18,.2)
        if abs(c)>dw/2-.01: box((x+c,y,h/2),(pw-.008,.08,h),M2,bev=.01)
        else: box((x+c,y,(h+dh)/2),(pw-.008,.08,h-dh),M2,bev=.01)
        hl=.78*(1-abs(px)/(w/2)); hr=.78*(1-abs(px+pw)/(w/2))
        obj('g',[(x+px+.004,y-.04,h),(x+px+pw-.004,y-.04,h),(x+px+pw-.004,y-.04,h+hr),(x+px+.004,y-.04,h+hl)],[(0,1,2,3)],M2)
    L=math.hypot(w/2+.16,.86); ang=math.atan2(.86,w/2+.16)
    for s in (-1,1):
        box((x+s*w/2,y+.9,h/2),(.07,1.8,h),mat(a,.6))
        box((x+s*(w/4+.04),y+.75,h+.41),(L,2.0,.07),mat(roof or a,.6),(0,s*ang,0),.02)
        box((x+s*(w/4+.04),y-.26,h+.40),(L+.02,.05,.15),white,(0,s*ang,0),.02)
        box((x+s*(dw/2+.035),y-.06,dh/2),(.08,.07,dh),white); box((x+s*(w/2),y-.05,h/2),(.09,.07,h),white)
    ball((x,y-.27,h+.85),.09,mat('#ffc13d',.3)); box((x,y-.06,dh+.03),(dw+.16,.08,.09),white); box((x,y-.02,.03),(w+.1,.5,.1),mat('#b57a45',.7,0,.2,12,.3))
    box((x,y+1.2,dh/2),(1.6,.04,2.1),mat('#ffdca4',.7,.25)); box((x,y+.6,.04),(1.6,1.2,.05),mat('#b57a45',.8))
    box((x,y+1.1,1.62),(1.3,.05,.05),mat('#8a5a33'))
    for q,cc in (inside or ((-.28,'#ff6f5b'),(-.12,'#36c9ea'),(.1,'#ffc13d'),(.27,'#22b8a4'))): box((x+q,y+1.02,1.36),(.13,.1,.44),mat(cc,.7),bev=.04)
    l=bpy.data.lights.new('p','POINT'); l.energy=22; l.color=(1,.82,.55); l.shadow_soft_size=.12; o=bpy.data.objects.new('p',l); sc.collection.objects.link(o); o.location=(x,y+.35,1.7)
    if door:
        box((x-dw/2-.34,y-.36,dh/2),(.72,.05,dh-.03),mat(a,.55,0,.1,18,.2),(0,0,.82)); ball((x-dw/2-.55,y-.64,.95),.035,mat('#ffc13d',.25))
    if name: box((x,y-.30,h+.17),(1.42,.06,.36),white,bev=.06); mark('sg_'+name,(x,y-.155,h+.165))
def plaza(cx,cy,s,rz=0,base=.3):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'../../assets/plaza/pier.glb')); N={o.name:o for o in bpy.data.objects if o not in before}
    def vc(em):
        m=bpy.data.materials.new('vc'); m.use_nodes=True; a=m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name=[o for o in N.values() if o.type=='MESH'][0].data.color_attributes[0].name; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.6; m.node_tree.links.new(a.outputs[0],b.inputs['Base Color'])
        if em: m.node_tree.links.new(a.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=em
        return m
    A,Bm=vc(.12),vc(1.0); root=bpy.data.objects.new('plaza',None); sc.collection.objects.link(root)
    for o in N.values():
        if o.type!='MESH': continue
        o.data.materials.clear(); o.data.materials.append(Bm if 'glow' in o.name else A); o.parent=root
    f=math.atan2(15,13); wh=bpy.data.objects.new('wh',None); sc.collection.objects.link(wh); wh.parent=root; wh.location=(-15,13,8.8); wh.rotation_euler=(0,0,f)
    for k in ('wheel','wheelglow'): N[k].parent=wh
    car=N['car']
    for i in range(12):
        a=i/12*math.tau+.13; c=car if i==0 else bpy.data.objects.new('car',car.data)
        if i: sc.collection.objects.link(c)
        c.parent=wh; c.location=(math.cos(a)*6.6,0,math.sin(a)*6.6)
    N['spin'].location=(14.5,8,0); N['ride'].hide_render=True
    root.location=(cx,cy,base); root.scale=(s,s,s); root.rotation_euler=(0,0,rz); bpy.context.view_layer.update(); mark('plaza',root.matrix_world@Vector((-15,13,8.8))); return root
def flags(a,b,sag=.42,n=13,size=.075):
    cs=['#ff6f5b','#fff6e8','#36c9ea','#ffc13d']; pr=None; a,b=Vector(a),Vector(b)
    for k in range(n):
        t=k/(n-1); p=a.lerp(b,t)-Vector((0,0,sag*math.sin(t*math.pi)))
        if pr: cyl(pr,p,.008,mat(WH),v=6)
        if 0<k<n-1: obj('f',[p+Vector((-size,0,0)),p+Vector((size,0,0)),p+Vector((0,-.02,-size*2.7))],[(0,1,2)],mat(cs[k%4],.6))
        pr=p
def board(x,y,a,b,r=0,z=1.0,tilt=-.1,s=1):
    ball((x,y,z*s),s,mat(a,.2),(.25,.05,1.02),40); o=sc.collection.objects[-1]; o.rotation_euler=(tilt,r,0); ball((x,y-.045*s,z*s),s,mat(b,.2),(.06,.02,.92),24); sc.collection.objects[-1].rotation_euler=(tilt,r,0)
def shore(y=-3.0,x0=-16,x1=16,far=-14):
    wv=[];wf=[]
    for i in range(281):
        x=x0+(x1-x0)*i/280; ed=y+.16*math.sin(x*1.3+.5)+.07*math.sin(x*3.1); wv+=[(x,ed,.035),(x,ed-.16,.05),(x,ed-.34,.045),(x,far,.045)]
        if i: a=4*i-4; wf+=[(a+k,a+4+k,a+5+k,a+1+k) for k in range(3)]
    o=obj('sw',wv,wf,mat('#37b8dc',.07,.18,.16,1.5,.5,.6)); o.data.materials.append(mat('#f4fdff',.6,.3,.1,8,.4))
    for f in o.data.polygons: f.material_index=1 if f.index%3==0 else 0
    for d,wd in ((.62,.05),(1.15,.035),(1.9,.03)):
        V2=[];F2=[]
        for i in range(401):
            x=x0+(x1-x0)*i/400; ed=y-d+.16*math.sin(x*1.3+.5+d*.6)+.07*math.sin(x*3.1+d); w2=max(0,wd*(.5+1.3*noise.noise(Vector((x*.9,d*9,0))))); V2+=[(x,ed-w2,.055),(x,ed+w2,.055)]
            if i: q=2*i-2; F2.append((q,q+2,q+3,q+1))
        obj('fl',V2,F2,mat('#f4fdff',.6,.3))
def dof(cam,dist,f): cam.data.dof.use_dof=True; cam.data.dof.focus_distance=dist; cam.data.dof.aperture_fstop=f
def trim(root):
    """the fair as a picture from the beach: the closed shops and the palms at its front edge would hide the wheel"""
    import bmesh
    for o in bpy.data.objects:
        if o.parent==root and o.name.startswith(('static','glow')):
            bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.002); bm.faces.ensure_lookup_table(); seen=set(); kill=[]
            for f0 in bm.faces:
                if f0.index in seen: continue
                isl=[f0]; seen.add(f0.index); q=[f0]
                while q:
                    f=q.pop()
                    for e in f.edges:
                        for g in e.link_faces:
                            if g.index not in seen: seen.add(g.index); isl.append(g); q.append(g)
                c=Vector((0,0,0)); 
                for f in isl: c+=f.calc_center_median()
                c/=len(isl)
                if abs(c.x)>27 or c.y<-24 or (c.z>.35 and ((abs(c.x)>15.5 and c.y<9.5) or c.y<-9.5)): kill+=isl
            bmesh.ops.delete(bm,geom=kill,context='FACES'); bm.to_mesh(o.data); bm.free()
def softclouds(L,y=170):
    for cx,cz,s in L:
        m=mat('#ffffff',1,.35)
        for k in range(46):
            u=random.gauss(0,1); ball((cx+u*9*s,y+random.uniform(-4,4),cz+max(0,(1-abs(u)*.45))*random.uniform(0,6)*s),random.uniform(1.6,4.6)*s*max(.35,1-abs(u)*.3),m,(1.25,.7,.8),20)
out,W,H,spp=argv[0],int(argv[1]),int(argv[2]),int(argv[3]); random.seed(7)
# standing in the water beside the float, looking along the cabins: the street runs away to the left, La Plaza at its end
F=Vector((0,-4.3,.28)); cam=camera((3.5,-9.6,1.42),(-1.9,-1.1,1.62),38,-.235,-.0096)
light(); softclouds([(-120,42,1.3),(-70,36,1.2),(-20,46,1.3),(-170,50,1.5)],150); farsea(); sand(-60,20,-12,40); deck(-46,8); shore(-3.0,-46,14,-16)
COL=[('#16b5b0','#fff1d6'),('#ff6a4d','#fff1d6'),('#3aa6ff','#eaf6ff'),('#ffb52e','#fff1d6'),('#35b56a','#f0ffe3'),('#ff5f9a','#ffe3ee'),('#2f7df0','#ffe169'),('#8d63e0','#e7dcff')]
for i in range(-1,11): hut(1.5-i*2.15,0,*COL[i%8],roof='#2b6fa8' if i%2 else None)
for i in range(-1,10):
    flags((1.5-i*2.15,-.3,2.95),(1.5-(i+1)*2.15,-.3,2.95))
    if i%2==0: board(1.5-(i+.5)*2.15,-.1,['#ffc13d','#ff6f5b','#36c9ea'][i%3],WH,.05)
for k in range(8): palm(4-k*4.3+random.uniform(-.5,.5),4.2,4.5+random.random(),random.uniform(-.8,.8),2.0)
trim(plaza(-50,44,1.0,.7,1.0)); mark('float',F); mark('top',F+Vector((0,0,1.8)))
# the whole picture is 1920x1180; a phone shows its middle band, a tablet loses the sides
d=(F-cam.location).length; dof(cam,d,.45)
kind=argv[4]
if kind=='mask':
    # R water, G what the wind moves, B closeness (parallax), blurred by the same lens
    def cat(n):
        return (1,0) if n.startswith(('sw','fl')) else (.35,0) if n.startswith('sea') else (0,1) if n.startswith('leaf') else (0,.6) if n=='f' or n.startswith('f.') else (0,0)
    MK={}
    def mk(rg):
        if rg in MK: return MK[rg]
        m=bpy.data.materials.new('mk'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); o=nt.nodes.new('ShaderNodeOutputMaterial'); c=nt.nodes.new('ShaderNodeCombineColor'); z=nt.nodes.new('ShaderNodeCameraData'); q=nt.nodes.new('ShaderNodeMath'); q.operation='DIVIDE'; q.inputs[0].default_value=4.0; q.use_clamp=True
        nt.links.new(z.outputs['View Z Depth'],q.inputs[1]); c.inputs[0].default_value=rg[0]; c.inputs[1].default_value=rg[1]; nt.links.new(q.outputs[0],c.inputs[2]); nt.links.new(c.outputs[0],e.inputs[0]); nt.links.new(e.outputs[0],o.inputs[0]); MK[rg]=m; return m
    for o in bpy.data.objects:
        if o.type=='MESH':
            n=o.name; r=o.data.materials
            if n.startswith('pp'): o.hide_render=True; continue
            r.clear(); r.append(mk(cat(n)))
            for f in o.data.polygons: f.material_index=0
        elif o.type=='LIGHT': o.hide_render=True
    w=bpy.data.worlds.new('b'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0,0,0,1)
    _r=render
    sc.render.engine='CYCLES'; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.cycles.max_bounces=0; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.view_settings.view_transform='Raw'; sc.render.image_settings.file_format='PNG'; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
else: render(out,W,H,spp)
