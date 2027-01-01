# Pictures of the locker's beach: sky plate, palm, padlock, surfboards, bunting, boardwalk tile. blender -b -P props.py -- out which spp
import os; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'common.py')).read())
out,which,spp=argv[0],argv[1],int(argv[2]); random.seed(5)
def grain(h):
    m=mat(h,.7,0,.2,9,.3); nt=m.node_tree
    for n in nt.nodes:
        if n.type=='TEX_NOISE':
            g=[q for q in nt.nodes if q.type=='NEW_GEOMETRY'][0]; v=nt.nodes.new('ShaderNodeVectorMath'); v.operation='MULTIPLY'; v.inputs[1].default_value=(6,.55,6); nt.links.new(g.outputs['Position'],v.inputs[0]); nt.links.new(v.outputs[0],n.inputs['Vector']); n.inputs['Scale'].default_value=7
    return m
def ortho(x,z,w,h,px,py,top=False):
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=max(w,h*px/py) if px>=py else max(h,w*py/px); c.clip_end=400
    o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=(x,-20,z) if not top else (x,z,20); o.rotation_euler=(math.pi/2,0,0) if not top else (0,0,0); sc.camera=o; bpy.context.view_layer.update(); return o
sky([(0,'#fff0d8'),(.06,'#cfeefb'),(.2,'#7cc6f2'),(.6,'#2f86d6')],.9); sun((.9,-.42,-.15),3.0,(1,.92,.78))
sc.render.film_transparent=which not in('sky','deck'); sc.render.image_settings.color_mode='RGBA'
if which=='palm': palm(0,0,4.7,.7,2.0); ortho(.35,3.0,5.2,7.0,760,1024); W,H=760,1024
if which=='lock':
    for s in (-1,1):
        pts=[Vector((s*(.44-.44*t),-.14,1.22-.3*t-.05*math.sin(t*3.1))) for t in [i/10 for i in range(11)]]
        for i in range(10): torus(pts[i].lerp(pts[i+1],.5),.045,.013,mat('#cfd6e0',.25,0,0,40,0,.9),(1.57 if i%2 else 0,.4*s,.3),24)
    box((0,-.17,.80),(.25,.1,.22),mat('#ffc13d',.25),bev=.04); torus((0,-.17,.93),.085,.024,mat('#dfe5ee',.2),(1.57,0,0),32); cyl((0,-.23,.80),(0,-.215,.80),.028,mat('#5b3b10')); ortho(0,.95,1.0,.72,512,368); W,H=512,368
if which=='boards':
    for k,(a,b) in enumerate((('#ffc13d','#fffaf0'),('#ff6f5b','#fffaf0'),('#36c9ea','#fffaf0'))):
        ball((k*.7,0,1.05),1,mat(a,.2),(.25,.05,1.02),48); ball((k*.7,-.045,1.05),1,mat(b,.2),(.055,.02,.92),24)
    ortho(.7,1.05,2.1,2.12,512,516); W,H=512,516
if which=='bunting':
    S=2.15; cs=['#ff6f5b','#fff6e8','#36c9ea','#ffc13d']; pr=None
    for k in range(25):
        t=k/24; p=Vector((t*S,0,0))-Vector((0,0,.42*math.sin(t*math.pi)))
        if pr: cyl(pr,p,.011,mat('#fffaf0'),v=6)
        if k%2==0 and 0<k<24:
            q=k//2; obj('f',[p+Vector((-.078,0,0)),p+Vector((.078,0,0)),p+Vector((0,-.02,-.21))],[(0,1,2)],mat(cs[q%4],.6))
        pr=p
    ortho(S/2,-.3,S,.72,768,256); W,H=768,256
if which=='deck':
    # five boards = one cabin apart, so the strip repeats with the cabins
    for i in range(-1,6): box((.215+i*.43,0,0),(.415,2.0,.09),grain(['#d39a62','#c68a52','#dca671','#cd9159','#d79f69'][i%5]),bev=.015)
    ortho(2.15/2,0,2.15,2.15,512,512,True); W,H=512,512
if which=='sky':
    camera((0,-14.4,1.62),(0,0,1.62),41); sc.camera.data.lens=30
    obj('sea',[(-300,26,.3),(300,26,.3),(300,900,.3),(-300,900,.3)],[(0,1,2,3)],mat('#2fa3cf',.25,.15,.25,.5,.5))
    for cx,cz,s in ((-60,34,1.0),(25,44,1.3),(78,30,.9),(-120,48,1.2),(130,46,1.1)):
        for _ in range(34): ball((cx+random.gauss(0,13)*s,170,cz+abs(random.gauss(0,3.2))*s),random.uniform(2,6)*s,mat('#ffffff',1,.25),(1.7,.6,.62),20)
    W,H=1600,900
render(out+'/'+which+'.png',W,H,spp)
