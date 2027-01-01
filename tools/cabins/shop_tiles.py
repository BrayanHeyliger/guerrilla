# Beach shop pieces for the Locker and Loadout shelves: blender -b -P shop_tiles.py -- outdir
# Every piece is rendered straight on and repeats sideways: back wall, shelf board with its price rail, awning and
# striped front (one of each per colour).
import bpy, math, sys
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1]
TINT={'coral':'#ff6a58','blue':'#2f7df0','teal':'#12b0aa','sun':'#ffb52e','green':'#35b56a','violet':'#8d63e0'}
lin=lambda h:[((int(h[i:i+2],16)/255)**2.2) for i in (1,3,5)]+[1]
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); global sc; sc=bpy.context.scene
    sc.render.engine='CYCLES'; sc.cycles.samples=400; sc.cycles.use_denoising=False; sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.88,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
    l=bpy.data.lights.new('s','SUN'); l.energy=2.0; l.color=(1,.93,.8); l.angle=.05; o=bpy.data.objects.new('s',l); sc.collection.objects.link(o); o.rotation_euler=(.85,-.45,0)
def mat(h,rough=.6,grain=0,scale=8,bump=0):
    m=bpy.data.materials.new(h); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; c=lin(h); b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=.3
    if grain:
        g=nt.nodes.new('ShaderNodeNewGeometry'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale*3,scale*3,scale*.25) ; t=nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value=3
        nt.links.new(g.outputs['Position'],mp.inputs[0]); nt.links.new(mp.outputs[0],t.inputs['Vector']); r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.3; r.color_ramp.elements[1].position=.7
        r.color_ramp.elements[0].color=[v*(1-grain) for v in c[:3]]+[1]; r.color_ramp.elements[1].color=[min(1,v*(1+grain*.6)) for v in c[:3]]+[1]; nt.links.new(t.outputs['Fac'],r.inputs['Fac']); nt.links.new(r.outputs[0],b.inputs['Base Color'])
    return m
def box(p,s,m,bev=.012):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(scale=True); o.data.materials.append(m)
    if bev: q=o.modifiers.new('b','BEVEL'); q.width=bev; q.segments=3; bpy.ops.object.shade_smooth()
    return o
def shot(name,cx,cz,w,h,W,pitch=0):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=max(w,h); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o)
    o.location=(cx,-10*math.cos(pitch),cz+10*math.sin(pitch)); o.rotation_euler=(math.pi/2-pitch,0,0); sc.camera=o
    sc.render.resolution_x=W; sc.render.resolution_y=round(W*h/w); sc.render.filepath=f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
# back wall: four planks, lit from above and warm
reset(); cols=['#f6cf97','#f0c489','#f9d6a2','#efc58c']
for i in range(-4,8): box(((i+.5)*.3,.05,.5),(.294,.1,3),mat(cols[i%4],.7,.10,6),.01)
shot('wall',.6,.5,1.2,1.2,384)
# the shelf: a board, and the cream rail the names and prices sit on
reset(); wood=mat('#dca566',.6,.16,5); wood.node_tree.nodes['Mapping'].inputs['Scale'].default_value=(1.2,16,16) if 'Mapping' in wood.node_tree.nodes else (1,1,1)
box((.5,.3,.30),(8,.7,.05),wood,.012); box((.5,-.07,.15),(8,.05,.30),mat('#fff4de',.5),.025)
shot('shelf',.5,.19,.6,.40,192,.16)
for n,h in TINT.items():
    reset(); A=mat(h,.75); B=mat('#fffaf0',.75)
    # awning: two stripes, sloping out, with round ends hanging down
    for k in range(-2,4):
        x0=k*.34; m=A if k%2==0 else B; V=[];F=[]; nx=28
        prof=[(.30,.42),(.12,.33),(-.05,.235),(-.16,.17),(-.2,.11)]
        for y,z in prof:
            for i in range(nx+1):
                t=i/nx; V.append((x0+.34*t,y-.018*math.sin(t*math.pi),z+.012*math.sin(t*math.pi)))
        for i in range(nx+1):
            t=i/nx; V.append((x0+.34*t,-.205-.018*math.sin(t*math.pi),.10-.085*math.sqrt(max(0,1-(2*t-1)**2))))
        for j in range(len(prof)):
            for i in range(nx): a=j*(nx+1)+i; F.append((a,a+1,a+nx+2,a+nx+1))
        me=bpy.data.meshes.new('a'); me.from_pydata(V,[],F); o=bpy.data.objects.new('a',me); sc.collection.objects.link(o); me.materials.append(m)
        for f in me.polygons: f.use_smooth=True
        o.modifiers.new('s','SOLIDIFY').thickness=.012
    shot('awning-'+n,.34,.215,.68,.44,256)
    reset(); A=mat(h,.6,.07,5); B=mat('#fff6e6',.6,.05,5)
    for k in range(-3,5): box(((k+.5)*.17,.04,.4),(.164,.08,3),A if k%2==0 else B,.012)
    shot('front-'+n,.17,.4,.34,.68,128)
