# Renders the home and Locker backdrops (assets/menu/bg.webp, locker.webp) as real 3D scenes at 2x the old size.
#   blender -b -P tools/menu_backdrop.py -- home|locker out.png [scale%] [samples]
# Everything is laid out in the pixel space of the old 1493x640 pictures (src/game/beach.js SCENES), so the surfer still
# stands on the painted platform: P(px, py, depth) is the world point that lands on pixel (px, py) at that distance.
import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:]
SCENE, OUT = args[0], args[1]
PCT = int(args[2]) if len(args) > 2 else 100
SAMPLES = int(args[3]) if len(args) > 3 else 96
random.seed(11)

W, H, F, HY, CAMH = 1493, 640, 1400.0, 232.0, 4.0
FEET = (980, 503) if SCENE == 'home' else (1192, 578)
PLAT_TOP = 0.75
PLAT_D = F * (CAMH - PLAT_TOP) / (FEET[1] - HY)

def P(px, py, d):
    return Vector(((px - W / 2) * d / F, d, CAMH - (py - HY) * d / F))
def S(px, d):                       # a length of px pixels at distance d
    return px * d / F
def GD(py, z=0.0):                  # distance at which the ground (height z) shows at pixel row py
    return F * (CAMH - z) / (py - HY)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def lin(c):
    c = c.lstrip('#')
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(f(int(c[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)

MATS = {}
def mat(color, rough=0.75, emit=0.0, bump=0.0, bscale=8.0, alpha=1.0, metal=0.0, vary=0.0, vscale=3.0):
    key = (color, rough, emit, bump, bscale, alpha, metal, vary, vscale)
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new('m'); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = lin(color)
        b.inputs['Emission Strength'].default_value = emit
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    tc = nt.nodes.new('ShaderNodeNewGeometry')
    if vary:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = vscale; n.inputs['Detail'].default_value = 6
        nt.links.new(tc.outputs['Position'], n.inputs['Vector'])
        r = nt.nodes.new('ShaderNodeValToRGB')
        c = lin(color)
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.35, 0.65
        r.color_ramp.elements[0].color = tuple(v * (1 - vary) for v in c[:3]) + (1,)
        r.color_ramp.elements[1].color = tuple(min(1, v * (1 + vary)) for v in c[:3]) + (1,)
        nt.links.new(n.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    if bump:
        n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bscale; n.inputs['Detail'].default_value = 4
        nt.links.new(tc.outputs['Position'], n.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.25
        nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    MATS[key] = m
    return m

def obj(name, verts, faces, m, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); me.materials.append(m); scene.collection.objects.link(o)
    return o

def from_bm(bm, m, smooth=False):
    me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new('g', me); me.materials.append(m); scene.collection.objects.link(o)
    return o

def box(c, sx, sy, sz, m, rz=0.0, ry=0.0, bev=0.04):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    b = min(bev, min(sx, sy, sz) * 0.3)
    if b > 0.005: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=2, affect='EDGES', profile=0.5)
    o = from_bm(bm, m); o.location = c; o.rotation_euler = (0, ry, rz)
    return o

def cyl(c, r1, r2, h, m, seg=32, rx=0.0, ry=0.0, smooth=True):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h)
    o = from_bm(bm, m, False); o.location = c; o.rotation_euler = (rx, ry, 0)
    if smooth:
        for p in o.data.polygons: p.use_smooth = abs(p.normal.z) < 0.9
    return o

def ball(c, r, m, sc=(1, 1, 1), sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    o = from_bm(bm, m, True); o.location = c; o.scale = sc
    return o

def tube(pts, rad, m, res=8):
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = res // 2
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1); sp.points[i].radius = rad[i] if isinstance(rad, list) else rad
    o = bpy.data.objects.new('c', cu); cu.materials.append(m); scene.collection.objects.link(o)
    return o

def text(s, c, size, m):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = 0.02
    cu.offset = size * 0.025
    o = bpy.data.objects.new('t', cu); cu.materials.append(m); scene.collection.objects.link(o)
    o.location = c; o.rotation_euler = (math.pi / 2, 0, 0)
    return o

# ---------------------------------------------------------------- sky, sea, sand
def sky():
    w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
    stops = [(0.0, '#f0935c'), (0.025, '#c9707a'), (0.06, '#6d5a8e'), (0.11, '#2f4a80'), (0.2, '#1a335f'), (0.6, '#0d1d3c')]
    cr.elements[0].position, cr.elements[0].color = stops[0][0], lin(stops[0][1])
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], lin(stops[-1][1])
    for p, c in stops[1:-1]: cr.elements.new(p).color = lin(c)
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    # soft clouds, stretched sideways, lit warm from below
    mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3.0, 3.0, 14.0)
    nt.links.new(tc.outputs['Generated'], mp.inputs['Vector'])
    no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.6; no.inputs['Detail'].default_value = 9; no.inputs['Roughness'].default_value = 0.62
    nt.links.new(mp.outputs['Vector'], no.inputs['Vector'])
    cut = nt.nodes.new('ShaderNodeMapRange'); cut.inputs['From Min'].default_value = 0.52; cut.inputs['From Max'].default_value = 0.72; cut.clamp = True
    nt.links.new(no.outputs['Fac'], cut.inputs['Value'])
    fade = nt.nodes.new('ShaderNodeMapRange'); fade.inputs['From Min'].default_value = 0.14; fade.inputs['From Max'].default_value = 0.05; fade.clamp = True
    nt.links.new(sep.outputs['Z'], fade.inputs['Value'])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
    nt.links.new(cut.outputs[0], mul.inputs[0]); nt.links.new(fade.outputs[0], mul.inputs[1])
    mix = nt.nodes.new('ShaderNodeMixRGB'); mix.inputs['Color2'].default_value = lin('#e79a8c')
    nt.links.new(mul.outputs[0], mix.inputs['Fac']); nt.links.new(ramp.outputs['Color'], mix.inputs['Color1'])
    nt.links.new(mix.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.0

def ground(shore_d):
    obj('sand', [(-60, 0, 0), (60, 0, 0), (60, shore_d, 0), (-60, shore_d, 0)], [(0, 1, 2, 3)],
        mat('#b98a66', rough=0.95, bump=0.9, bscale=5.5, vary=0.16, vscale=0.7))
    sea = mat('#0f4a7c', rough=0.1, bump=0.9, bscale=0.8, vary=0.2, vscale=0.25)
    obj('sea', [(-900, shore_d, -0.05), (900, shore_d, -0.05), (900, 1400, -0.05), (-900, 1400, -0.05)], [(0, 1, 2, 3)], sea)
    obj('wet', [(-60, shore_d - 2.2, 0.004), (60, shore_d - 2.2, 0.004), (60, shore_d + 0.2, 0.004), (-60, shore_d + 0.2, 0.004)], [(0, 1, 2, 3)],
        mat('#8a7466', rough=0.18, bump=0.2, bscale=3.0))
    foam = mat('#e8f6ff', rough=0.6, emit=0.12)
    for k, (dy, r) in enumerate([(-0.2, 0.07), (2.4, 0.05), (7.0, 0.07), (15.0, 0.11)]):
        ph = random.random() * 6
        pts = [(x * 0.5, shore_d + dy + 1.0 * math.sin(x * 0.21 + ph) + 0.45 * math.sin(x * 0.53 + k) + 0.2 * math.sin(x * 1.4 + ph), 0.0) for x in range(-90, 91)]
        tube(pts, [r * (0.25 + abs(math.sin(i * 0.19 + ph))) for i in range(len(pts))], foam)
    for _ in range(420):                                   # pebbles, shells and footprints of grain in the sand
        d = random.uniform(9, shore_d - 2.5); x = random.uniform(-0.55, 0.55) * d
        ball((x, d, 0.0), random.uniform(0.015, 0.06), mat(random.choice(['#c08a58', '#efcfa0', '#a8744e', '#f6e3c4']), rough=0.8), (1, 1, 0.45), sub=1)

def starfish(c, r, color):
    vs = [(0, 0, r * 0.28)]
    for i in range(10):
        a = i * math.pi / 5; rr = r if i % 2 == 0 else r * 0.42
        vs.append((math.cos(a) * rr, math.sin(a) * rr, 0.01))
    o = obj('star', vs, [(0, 1 + i, 1 + (i + 1) % 10) for i in range(10)], mat(color, rough=0.7, bump=0.6, bscale=30), True)
    o.location = c; o.rotation_euler = (0, 0, random.random())

# ---------------------------------------------------------------- props
def palm(base, height, lean, leaf=1.0, spread=2.6):
    trunk = mat('#7a5034', rough=0.9, bump=0.8, bscale=14, vary=0.25, vscale=4)
    pts, rad = [], []
    for i in range(13):
        t = i / 12
        pts.append(base + Vector((lean * t * t, 0, height * t))); rad.append((0.26 - 0.12 * t) * leaf * (1.0 if i % 2 else 1.18))
    tube(pts, rad, trunk, 12)
    top = pts[-1]
    greens = [mat(c, rough=0.55, vary=0.2, vscale=2) for c in ('#1f7a4a', '#2c9455', '#17613f')]
    for k in range(11):
        a = k / 11 * math.tau + random.random() * 0.3
        dirv = Vector((math.cos(a), math.sin(a) * 0.55, 0))
        ln = spread * leaf * random.uniform(0.8, 1.1); lift = random.uniform(0.35, 1.0) * leaf
        spine = [top + dirv * (ln * t) + Vector((0, 0, lift * math.sin(t * 2.2) - 1.5 * leaf * t * t)) for t in (i / 18 for i in range(19))]
        m = greens[k % 3]
        tube(spine, [0.035 * leaf * (1 - 0.8 * i / 18) for i in range(19)], m, 4)
        side = Vector((-dirv.y, dirv.x, 0)).normalized()
        for i in range(1, 18):
            w = 0.62 * leaf * math.sin(math.pi * i / 19) * random.uniform(0.85, 1.1)
            for sg in (-1, 1):
                a0, a1 = spine[i], spine[i] + (spine[i + 1] - spine[i]) * 0.75
                tip = a0 + side * (w * sg) + dirv * (w * 0.55) + Vector((0, 0, -w * 0.45))
                obj('lf', [a0, tip, a1], [(0, 1, 2)], m)
    for k in range(4):
        ball(top + Vector((math.cos(k * 1.7) * 0.22, -0.18, -0.22 - 0.08 * (k % 2))) * 1.0, 0.17 * leaf, mat('#6b4327', rough=0.6))

def lights(a, b, sag, n=16, r=0.07):
    pts = [a.lerp(b, i / 24) - Vector((0, 0, sag * 4 * (i / 24) * (1 - i / 24))) for i in range(25)]
    tube(pts, 0.012, mat('#1a1522', rough=0.8), 4)
    cols = ['#ffd36b', '#ff6f91', '#62e6ff', '#9dff8a', '#ffd36b', '#c59bff']
    for i in range(1, n):
        t = i / n
        p = a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t) + r * 1.4))
        ball(p, r, mat(cols[i % len(cols)], rough=0.4, emit=7.0), sub=2)

def bunting(a, b, sag, n=14):
    pts = [a.lerp(b, i / 24) - Vector((0, 0, sag * 4 * (i / 24) * (1 - i / 24))) for i in range(25)]
    tube(pts, 0.012, mat('#2a2030'), 4)
    cols = ['#ff6f61', '#ffd166', '#2ec4b6', '#4ea8ff', '#f6e7d0']
    for i in range(n):
        def at(t): return a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t)))
        p0, p1 = at((i + 0.15) / n), at((i + 0.85) / n)
        tip = (p0 + p1) / 2 - Vector((0, 0, (p1 - p0).length * 1.15))
        obj('fl', [p0, p1, tip], [(0, 1, 2)], mat(cols[i % 5], rough=0.8, emit=0.18))

def surfboard(base, h, w, color, stripe, tilt):
    def shape(sw, sh, yoff, m):
        vs = []
        n = 40
        for i in range(n + 1):
            t = i / n; vs.append((w * sw * 0.5 * math.sin(math.pi * t) ** 0.62, yoff, h * (0.5 + sh * (t - 0.5))))
        for i in range(n - 1, 0, -1):
            t = i / n; vs.append((-w * sw * 0.5 * math.sin(math.pi * t) ** 0.62, yoff, h * (0.5 + sh * (t - 0.5))))
        o = obj('sb', vs, [tuple(range(len(vs)))], m)
        o.location = base; o.rotation_euler = (0, tilt, 0)
        return o
    o = shape(1.0, 1.0, 0, mat(color, rough=0.3))
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = 0.12; s.offset = 0
    b = o.modifiers.new('b', 'BEVEL'); b.width = 0.045; b.segments = 3
    shape(0.26, 0.9, -0.09, mat(stripe, rough=0.3))
    shape(0.05, 0.86, -0.095, mat('#fdf6e8', rough=0.3))

def castle(c, s):
    sand = mat('#e2ae6c', rough=0.95, bump=1.0, bscale=14 / s, vary=0.14, vscale=2 / s)
    dark = mat('#5b3b26', rough=1.0)
    def tower(x, y, r, h, z=0.0):
        cyl(c + Vector((x, y, z + h / 2)) * 1, r, r * 0.92, h, sand, 28)
        cyl(c + Vector((x, y, z + h + r * 0.14)), r * 1.12, r * 1.12, r * 0.28, sand, 28)
        for i in range(8):
            a = i / 8 * math.tau + 0.2
            box(c + Vector((x + math.cos(a) * r * 0.92, y + math.sin(a) * r * 0.92, z + h + r * 0.4)), r * 0.3, r * 0.3, r * 0.3, sand, a)
        for k in range(2):
            box(c + Vector((x, y - r * 0.96, z + h * (0.38 + 0.32 * k))), r * 0.2, r * 0.1, r * 0.42, dark, bev=0.02)
    def flag(x, y, z, color):
        tube([c + Vector((x, y, z)), c + Vector((x, y, z + 0.5 * s))], 0.016 * s, mat('#6b4a32'), 4)
        p = c + Vector((x, y, z + 0.5 * s))
        obj('f', [p, p + Vector((0.34 * s, 0, -0.08 * s)), p + Vector((0, 0, -0.2 * s))], [(0, 1, 2)], mat(color, rough=0.7, emit=0.2))
    box(c + Vector((0, 0, 0.14 * s)), 2.5 * s, 1.1 * s, 0.28 * s, sand, bev=0.1 * s)
    box(c + Vector((0, 0, 0.55 * s)), 1.5 * s, 0.7 * s, 0.62 * s, sand, bev=0.05 * s)
    for i in range(6):
        box(c + Vector(((-0.62 + 0.25 * i) * s, -0.3 * s, 0.94 * s)), 0.13 * s, 0.13 * s, 0.14 * s, sand)
    tower(-0.95 * s, -0.1 * s, 0.3 * s, 0.95 * s); tower(0.95 * s, -0.1 * s, 0.3 * s, 0.95 * s)
    tower(0, 0.1 * s, 0.36 * s, 0.75 * s, 0.82 * s)
    for dx in (-0.55, 0.55): tower(dx * s, 0.3 * s, 0.17 * s, 1.15 * s)
    box(c + Vector((0, -0.37 * s, 0.5 * s)), 0.34 * s, 0.05, 0.42 * s, dark)
    cyl(c + Vector((0, -0.37 * s, 0.71 * s)), 0.17 * s, 0.17 * s, 0.05, dark, 24, math.pi / 2)
    flag(0, 0.1 * s, 1.75 * s, '#ff6f61'); flag(-0.95 * s, -0.1 * s, 1.15 * s, '#2ec4b6'); flag(0.95 * s, -0.1 * s, 1.15 * s, '#ffd166')

def lifebuoy(c, R, r, rz=0.0):
    for k in range(8):
        a0, a1 = k / 8 * math.tau, (k + 1) / 8 * math.tau
        pts = [c + Matrix.Rotation(rz, 3, 'Z') @ Vector((math.cos(a0 + (a1 - a0) * i / 8) * R, 0, math.sin(a0 + (a1 - a0) * i / 8) * R)) for i in range(9)]
        tube(pts, r, mat('#e8463c' if k % 2 else '#f7f1e6', rough=0.35), 16)

def platform():
    c = P(FEET[0], FEET[1], PLAT_D); c.z = 0
    R = S(150 if SCENE == 'home' else 170, PLAT_D)
    woods = [mat(x, rough=0.55, bump=0.35, bscale=22, vary=0.22, vscale=5) for x in ('#b0713f', '#c48650', '#9c6236', '#bb7c47')]
    cyl(c + Vector((0, 0, 0.29)), R * 0.99, R * 0.99, 0.54, mat('#3b2418', rough=0.8), 64)
    n = 30
    for i in range(n):                                        # staves around the side
        a = i / n * math.tau
        box(c + Vector((math.cos(a) * R, math.sin(a) * R, 0.29)), 0.09, math.tau * R / n * 0.93, 0.54, woods[i % 4], a, bev=0.03)
    cyl(c + Vector((0, 0, PLAT_TOP - 0.11)), R * 1.07, R * 1.07, 0.16, woods[2], 72)
    cyl(c + Vector((0, 0, PLAT_TOP - 0.02)), R * 0.9, R * 0.9, 0.04, woods[1], 72)
    for i in range(-7, 8):                                    # plank joints on the deck
        y = i * R / 8; half = math.sqrt(max(0, (R * 0.9) ** 2 - y * y))
        box(c + Vector((0, y, PLAT_TOP + 0.001)), half * 2, 0.018, 0.004, mat('#5a3620'), bev=0)
    for i in range(34):                                       # rim blocks
        a = i / 34 * math.tau
        box(c + Vector((math.cos(a) * R * 0.99, math.sin(a) * R * 0.99, PLAT_TOP)), R * 0.15, math.tau * R / 34 * 0.9, 0.09, woods[(i + 1) % 4], a, bev=0.025)
    def ring(r, z, rad, m): tube([c + Vector((math.cos(i / 96 * math.tau) * r, math.sin(i / 96 * math.tau) * r, z)) for i in range(97)], rad, m)
    ring(R * 1.085, PLAT_TOP - 0.11, 0.028, mat('#ff6a5c', emit=5.0))
    ring(R * 1.02, 0.07, 0.03, mat('#3fe0ff', emit=4.5))
    ring(R * 0.6, PLAT_TOP + 0.012, 0.022, mat('#5fe9ff', emit=4.0))
    ring(R * 0.4, PLAT_TOP + 0.012, 0.014, mat('#ff8a70', emit=3.0))
    water = mat('#8fdcff', rough=0.04, emit=0.55, alpha=0.34)
    drop = mat('#c4eeff', rough=0.05, emit=0.4, alpha=0.8)
    n = 160                                                   # a crown of water around the deck
    vs, fs = [], []
    for i in range(n + 1):
        a = i / n * math.tau
        h = 0.03 + 0.2 * abs(math.sin(a * 13 + 1.3 + math.sin(a * 3))) ** 7 * (0.6 + 0.4 * math.sin(a * 7 + 2)) + 0.07 * abs(math.sin(a * 5.0))
        h *= 0.45 if math.sin(a) < -0.3 else 1.0              # keep the front low
        vs.append(c + Vector((math.cos(a) * R * 0.98, math.sin(a) * R * 0.98, PLAT_TOP + 0.03)))
        vs.append(c + Vector((math.cos(a) * R * 1.12, math.sin(a) * R * 1.12, PLAT_TOP + 0.03 + h)))
    for i in range(n):
        fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    obj('crown', vs, fs, water, True)
    for i in range(46):                                       # thin jets thrown off the rim
        a = i / 46 * math.tau + random.uniform(-.05, .05)
        low = 0.4 if math.sin(a) < -0.3 else 1.0
        out = Vector((math.cos(a), math.sin(a), 0)); up = random.uniform(0.14, 0.4) * low; far = random.uniform(0.16, 0.4)
        pts = [c + out * (R * 1.02 + far * t) + Vector((0, 0, PLAT_TOP + 0.04 + up * 4 * t * (1 - t * 0.72))) for t in (j / 7 for j in range(8))]
        tube(pts, [0.022 * math.sin(math.pi * (j + 0.6) / 8.4) for j in range(8)], drop, 6)
    for i in range(150):
        a = random.random() * math.tau; rr = R * random.uniform(1.05, 1.32)
        z = PLAT_TOP + random.uniform(0.0, 0.55) * (0.4 if math.sin(a) < -0.3 else 1.0)
        ball(c + Vector((math.cos(a) * rr, math.sin(a) * rr, z)), random.uniform(0.012, 0.042), drop, (1, 1, random.uniform(1, 1.7)), sub=2)
    lifebuoy(c + Vector((R * 0.93, -R * 0.66, 0.42)), 0.4, 0.11, 0.6)

def lamp(kind, loc, color, power, size=1.0, rot=(0, 0, 0)):
    l = bpy.data.lights.new('l', kind); l.color = lin(color)[:3]; l.energy = power
    if kind == 'AREA': l.size = size
    if kind == 'POINT': l.shadow_soft_size = size
    if kind == 'SUN': l.angle = 0.1
    o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = rot; scene.collection.objects.link(o)
    return o

def beam(a, b, r, color, strength):
    m = bpy.data.materials.new('beam'); m.use_nodes = True; nt = m.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    out = nt.nodes['Material Output']
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = lin(color); em.inputs['Strength'].default_value = strength
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); add = nt.nodes.new('ShaderNodeAddShader')
    nt.links.new(em.outputs[0], add.inputs[0]); nt.links.new(tr.outputs[0], add.inputs[1]); nt.links.new(add.outputs[0], out.inputs['Surface'])
    d = b - a
    o = cyl(a + d / 2, 0.08, r, d.length, m, 24, smooth=True)
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.visible_shadow = False

def silhouette(foot, h, pose):
    k = mat('#08101f', rough=1.0)
    x = lambda dx, dz: foot + Vector((dx * h, 0, dz * h))
    for s in (-1, 1): tube([x(s * 0.09, 0), x(s * 0.07, 0.25), x(s * 0.05, 0.46)], [0.035 * h, 0.045 * h, 0.06 * h], k)
    tube([x(0, 0.44), x(0, 0.7)], [0.085 * h, 0.1 * h], k)
    ball(x(0, 0.85), 0.11 * h, k)
    arms = [(-1, pose[0]), (1, pose[1])]
    for s, up in arms:
        tube([x(s * 0.09, 0.68), x(s * 0.22, 0.68 + 0.14 * up), x(s * 0.27, 0.68 + 0.34 * up)], [0.04 * h, 0.032 * h, 0.028 * h], k)

# ---------------------------------------------------------------- the home scene: the stage party at dusk
def home():
    shore = 44.0
    ground(shore)
    d = GD(300)                                               # front edge of the boardwalk
    wood = mat('#8a5a3a', rough=0.75, bump=0.4, bscale=12, vary=0.22, vscale=3)
    deck_z = P(0, 236, d).z
    for x0, x1 in ((440, 600), (880, 1560)):                  # open to the sea behind the surfer
        a, b = P(x0, 236, d).x, P(x1, 236, d).x
        box(Vector(((a + b) / 2, d + 2.2, deck_z - 0.18)), b - a, 4.6, 0.36, wood)
        box(Vector(((a + b) / 2, d - 0.08, deck_z - 0.3)), b - a, 0.16, 0.6, wood)
        box(Vector(((a + b) / 2, d - 0.12, deck_z - 0.02)), b - a, 0.14, 0.08, mat('#d9a06a', rough=0.6))
        n = int((b - a) / 1.6)
        for i in range(n + 1):
            x = a + (b - a) * i / n
            box(Vector((x, d, (deck_z - 0.3) / 2)), 0.22, 0.22, deck_z - 0.3, wood)
            box(Vector((x, d + 4.3, (deck_z - 0.3) / 2)), 0.22, 0.22, deck_z - 0.3, wood)
            if i < n:
                sp = (b - a) / n
                for sg in (-1, 1):
                    box(Vector((x + sp / 2, d - 0.06, (deck_z - 0.3) / 2)), math.hypot(sp, deck_z - 0.5), 0.08, 0.1, wood, ry=sg * math.atan2(deck_z - 0.5, sp))
    for px in (960, 1175):                                    # stairs down to the sand
        for i in range(5):
            z = deck_z * (1 - (i + 1) / 5.5)
            box(Vector((P(px, 0, d).x, d - 0.3 - i * 0.34, z)), S(96, d), 0.4, 0.14, wood)
    # screen, truss and speakers
    sd = d + 3.6
    def quad(px0, py0, px1, py1, dist, m, name='q'):
        return obj(name, [P(px0, py1, dist), P(px1, py1, dist), P(px1, py0, dist), P(px0, py0, dist)], [(0, 1, 2, 3)], m)
    quad(1138, 84, 1338, 222, sd, mat('#1f9fd8', emit=1.5, vary=0.45, vscale=0.6), 'screen')
    def wave(px, py, sc, color, emit, rad):
        pts = []
        for i in range(61):
            t = i / 60; a = math.pi * 1.55 * t; r = sc * (1 - 0.72 * t)
            pts.append(P(px - math.cos(a) * r + sc * 0.2 * t, py - math.sin(a) * r * 0.75, sd - 0.05))
        tube(pts, [S(rad, sd) * (1 - 0.8 * i / 60) for i in range(61)], mat(color, emit=emit))
    wave(1235, 160, 66, '#eafcff', 2.0, 9); wave(1243, 172, 44, '#8cecff', 1.6, 6); wave(1190, 196, 30, '#eafcff', 1.6, 4)
    truss = mat('#9aa6ba', rough=0.35, metal=0.8)
    for px in (1124, 1352):
        for off in (-7, 7): tube([P(px + off, 236, sd), P(px + off, 66, sd)], 0.05, truss)
        for k in range(10): tube([P(px - 7, 236 - k * 17, sd), P(px + 7, 219 - k * 17, sd)], 0.025, truss, 4)
    for off in (66, 80): tube([P(1117, off, sd), P(1359, off, sd)], 0.05, truss)
    for k in range(16): tube([P(1117 + k * 15, 80, sd), P(1132 + k * 15, 66, sd)], 0.025, truss, 4)
    for i, col in enumerate(['#ff6f91', '#ffd36b', '#62e6ff', '#ffd36b', '#c59bff']):
        px = 1150 + i * 47
        ball(P(px, 78, sd - 0.2), S(6, sd), mat(col, emit=9.0), sub=2)
    spk, cone = mat('#141a28', rough=0.45), mat('#39465f', rough=0.3, metal=0.4)
    for px in (1098, 1374):
        for py, hh in ((150, 62), (208, 56)):
            box(P(px, py, sd - 0.3), S(34, sd), 0.5, S(hh, sd), spk, bev=0.08)
            for off, r in ((-hh * 0.22, 7), (hh * 0.18, 12)):
                cyl(P(px, py + off, sd - 0.56), S(r, sd), S(r * 0.8, sd), 0.08, cone, 32, math.pi / 2)
                ball(P(px, py + off, sd - 0.6), S(r * 0.32, sd), spk, sub=2)
    # podium and the winners' silhouettes
    pd = d + 0.9
    for px, top, col, n in ((1170, 205, '#e8504a', '2'), (1215, 190, '#ffb627', '1'), (1259, 207, '#2f7fe0', '3')):
        z1 = P(px, top, pd).z
        box(Vector((P(px, 0, pd).x, pd, (z1 + deck_z) / 2)), S(43, pd), 1.0, z1 - deck_z, mat(col, rough=0.4, emit=0.12))
        text(n, Vector((P(px, 0, pd).x, pd - 0.52, (z1 + deck_z) / 2)), S(17, pd), mat('#ffffff', emit=0.9))
    silhouette(P(1170, 205, pd), S(56, pd), (1.0, 0.2))
    silhouette(P(1215, 190, pd), S(66, pd), (1.0, 1.0))
    silhouette(P(1258, 207, pd), S(56, pd), (0.3, 1.0))
    silhouette(P(1302, 236, pd), S(70, pd), (-0.6, 0.9))
    for a_, b_ in (((1030, 160), (1124, 90)), ((1352, 92), (1520, 130))):
        lights(P(*a_, sd - 0.6), P(*b_, sd - 0.6), 0.55)
    lights(P(820, 150, d + 1), P(1030, 160, d + 1), 0.5, 12)
    lights(P(480, 165, d + 1), P(600, 150, d + 1), 0.3, 8)
    for px in (822, 598):
        tube([P(px, 236, d), P(px, 140, d)], 0.05, mat('#b9c3d6', metal=0.6, rough=0.3))
        obj('sail', [P(px, 142, d), P(px - 24, 160, d), P(px - 27, 196, d), P(px - 3, 214, d)], [(0, 1, 2, 3)], mat('#1d6fa8', rough=0.6, emit=0.15))
        tube([P(px - 5, 168, d - 0.05), P(px - 14, 178, d - 0.05), P(px - 9, 192, d - 0.05)], S(3, d), mat('#eafcff', emit=0.6))
    for a_, b_, col in (((1128, 66), (1000, -60), '#6fd8ff'), ((1350, 66), (1440, -80), '#6fd8ff'), ((880, 215), (780, -60), '#8fb8ff')):
        beam(P(*a_, sd), P(*b_, sd + 2), 1.1, col, 0.028)
    # palms, huts, boards, sand castle
    palm(Vector((P(1418, 0, d - 1).x, d - 1, 0)), P(0, 40, d - 1).z, -S(16, d), 1.7, 3.0)
    palm(Vector((P(1062, 0, d + 6).x, d + 6, 0)), P(0, 112, d + 6).z, -S(14, d + 6), 1.5, 2.8)
    palm(Vector((P(585, 0, d + 6).x, d + 6, 0)), P(0, 120, d + 6).z, S(14, d + 6), 1.5, 2.8)
    hd = d - 0.6
    box(P(1462, 205, hd), S(84, hd), 1.4, S(66, hd), wood)
    obj('roof', [P(1405, 176, hd - 1), P(1530, 176, hd - 1), P(1466, 128, hd)], [(0, 1, 2)], mat('#c4463c', rough=0.6))
    for px, col, st, tilt, hh in ((1318, '#7b55c9', '#ffd166', 0.28, 110), (1372, '#ff7a45', '#d9383a', -0.06, 160), (1424, '#2f9fe0', '#ffd166', 0.07, 178)):
        bd = GD(352)
        surfboard(P(px, 352, bd), S(hh, bd), S(40, bd), col, st, tilt)
    cd = GD(348)
    castle(Vector((P(1248, 0, cd).x, cd, 0)), S(34, cd))
    for px, py, r, col in ((900, 385, 10, '#ff7a5f'), (1345, 420, 12, '#ffb04a'), (760, 372, 8, '#ff6a9e')):
        dd = GD(py); starfish(P(px, py, dd), S(r, dd), col)
    gd = GD(372)
    for k, (dx, col) in enumerate(((0, '#2f7fe0'), (22, '#ffd166'))):
        ball(P(1150 + dx, 366, gd), S(9, gd), mat(col, rough=0.35), sub=3)
    for i in range(26):                                       # grass tufts at the right edge
        base = Vector((P(random.uniform(1450, 1500), 0, GD(362)).x, GD(362) + random.uniform(-0.6, 0.6), 0))
        tube([base, base + Vector((random.uniform(-.2, .2), 0, .45)), base + Vector((random.uniform(-.5, .5), 0, .7))], [0.03, 0.018, 0.003], mat('#2f8f55', rough=0.6), 4)

# ---------------------------------------------------------------- the Locker: a lantern-lit corner of the beach
def locker():
    shore = 40.0
    ground(shore)
    wood = mat('#8a5a3a', rough=0.75, bump=0.4, bscale=12, vary=0.22, vscale=3)
    hutd = GD(372)
    straw = mat('#c9953f', rough=0.95, bump=1.0, bscale=30, vary=0.35, vscale=9)
    for cx, side in ((1438, 1), (900, -1)):                   # thatched bars on both sides
        x = P(cx, 0, hutd).x
        box(P(cx, 330, hutd), S(150, hutd), 1.3, S(74, hutd), wood)
        for k in range(-3, 4): box(P(cx + k * 22, 330, hutd - 0.68), S(17, hutd), 0.06, S(72, hutd), mat(['#9c6236', '#b0713f'][k % 2], rough=0.7, bump=0.4, bscale=20))
        box(P(cx, 291, hutd - 0.5), S(168, hutd), 1.7, S(10, hutd), wood)
        for s in (-66, 66): tube([P(cx + s, 290, hutd), P(cx + s, 190, hutd)], S(5, hutd), wood)
        for k in range(130):
            t = random.uniform(-1, 1); a = P(cx + t * 24, 118 + random.uniform(-4, 4), hutd - 0.2)
            b = P(cx + t * 112, 204 + random.uniform(-8, 10), hutd - 0.8 - random.random() * 0.3)
            tube([a, b], [S(4, hutd), S(1.2, hutd)], straw, 4)
        for k in range(5):
            bx = cx - 40 + k * 20
            cyl(P(bx, 276, hutd - 0.9), S(5, hutd), S(3.5, hutd), S(20, hutd), mat(['#4fd0c4', '#ff7a5f', '#ffd166'][k % 3], rough=0.1, alpha=0.8, emit=0.2), 16)
        ball(P(cx, 232, hutd - 0.3), S(11, hutd), mat('#ffc56b', emit=6.0), sub=3)
        lamp('POINT', P(cx, 240, hutd - 1.0), '#ffb45c', 140, 0.2)
    for px, py, col in ((1020, 262, '#ef5f5f'), (1372, 262, '#2aa9a0')):   # umbrellas
        ud = GD(385)
        tube([P(px, 385, ud), P(px, py, ud)], S(3, ud), mat('#e8ddcb', rough=0.4))
        top, n, R_ = P(px, py - 26, ud), 16, S(62, ud)
        rim = [P(px, py + 4, ud) + Vector((math.cos(i / n * math.tau) * R_, math.sin(i / n * math.tau) * R_, 0)) for i in range(n)]
        for i in range(n):
            obj('um', [top, rim[i], rim[(i + 1) % n]], [(0, 1, 2)], mat(col if i % 2 else '#f6e7d0', rough=0.7))
    for px, flip, col in ((1085, 1, '#ff7a45'), (1330, -1, '#ff7a45'), (985, 1, '#2f9fe0')):   # deck chairs
        cd = GD(420 if px != 985 else 398)
        wl = S(62, cd)
        base = Vector((P(px, 0, cd).x, cd, 0))
        rot = Matrix.Rotation(flip * 0.45, 3, 'Z')
        def q(x, y, z): return base + rot @ Vector((x, y, z))
        for k in range(7):
            x0 = -wl / 2 + wl * k / 7; x1 = x0 + wl / 7
            m = mat(col if k % 2 == 0 else '#fbeedc', rough=0.85)
            obj('seat', [q(x0, -0.5, 0.4), q(x1, -0.5, 0.4), q(x1, 0.1, 0.28), q(x0, 0.1, 0.28)], [(0, 1, 2, 3)], m)
            obj('back', [q(x0, 0.1, 0.28), q(x1, 0.1, 0.28), q(x1, 0.72, 1.25), q(x0, 0.72, 1.25)], [(0, 1, 2, 3)], m)
        for x in (-wl / 2 - 0.04, wl / 2 + 0.04):
            tube([q(x, -0.6, 0), q(x, 0.76, 1.3)], 0.045, wood)
            tube([q(x, 0.6, 0), q(x, -0.55, 0.45)], 0.045, wood)
    for px, py in ((1055, 262), (1135, 252), (1300, 262), (1405, 300)):    # torches
        td = GD(402)
        tube([P(px, 402, td), P(px, py, td)], S(3.2, td), wood)
        cyl(P(px, py - 6, td), S(5, td), S(8, td), S(14, td), mat('#5b3a22', rough=0.8, bump=0.6, bscale=40), 16)
        for r, col, e, up in ((8, '#ff7a1f', 5.0, 20), (5, '#ffd25c', 9.0, 17)):
            tube([P(px, py - 12, td), P(px + 1, py - up, td - 0.05), P(px - 2, py - up - 20, td - 0.05)], [S(r * 0.7, td), S(r, td), 0.004], mat(col, emit=e))
        lamp('POINT', P(px, py - 24, td - 0.3), '#ff9a3d', 60, 0.15)
    # volleyball net posts and far flags
    for px in (1010, 1150):
        tube([P(px, 352, 24), P(px, 268, 24)], 0.07, wood)
    for k in range(5):
        tube([P(1010, 274 + k * 9, 24), P(1150, 274 + k * 9, 24)], 0.012, mat('#e9e2d4'), 4)
    for k in range(18):
        tube([P(1010 + k * 8.2, 274, 24), P(1010 + k * 8.2, 310, 24)], 0.01, mat('#e9e2d4'), 4)
    cd = GD(392)
    castle(Vector((P(1208, 0, cd).x, cd, 0)), S(58, cd))
    palm(Vector((P(952, 0, hutd + 1).x, hutd + 1, 0)), P(0, 20, hutd + 1).z, S(70, hutd), 1.5, 3.0)
    palm(Vector((P(1428, 0, hutd + 1).x, hutd + 1, 0)), P(0, 8, hutd + 1).z, -S(62, hutd), 1.55, 3.0)
    palm(Vector((P(770, 0, hutd + 3).x, hutd + 3, 0)), P(0, 40, hutd + 3).z, S(40, hutd), 1.4, 3.0)
    bunting(P(930, 176, 17), P(1130, 150, 17), 0.5); bunting(P(1270, 160, 17), P(1500, 150, 17), 0.55)
    lights(P(1000, 96, 19), P(1400, 86, 19), 1.0, 22)
    for px, py, r, col in ((1040, 560, 14, '#ff7a5f'), (1395, 520, 11, '#ffb04a'), (1330, 610, 15, '#ff6a9e')):
        dd = GD(py); starfish(P(px, py, dd), S(r, dd), col)
    for bx, by in ((1010, 500), (1420, 590)):
        for i in range(30):
            dd = GD(by)
            base = Vector((P(bx + random.uniform(-26, 26), 0, dd).x, dd + random.uniform(-0.25, 0.25), 0))
            tube([base, base + Vector((random.uniform(-.1, .1), 0, .25)), base + Vector((random.uniform(-.3, .3), 0, .4))], [0.022, 0.014, 0.002], mat('#2f8f55', rough=0.6), 4)

sky()
home() if SCENE == 'home' else locker()
platform()

# light: a low warm sun from the left, a cool sky fill, a soft key on the platform so the surfer's spot stands out
lamp('SUN', (0, 0, 10), '#ffa46a', 2.0, rot=(math.radians(62), 0, math.radians(-48)))
lamp('SUN', (0, 0, 10), '#7fa8ff', 0.9, rot=(math.radians(40), 0, math.radians(55)))
pc = P(FEET[0], FEET[1], PLAT_D)
lamp('AREA', pc + Vector((-1.0, -2.0, 4.5)), '#fff0dc', 190, 2.0, (math.radians(25), 0, 0))
if SCENE == 'home':
    lamp('AREA', P(1238, 150, GD(300) + 2.0), '#7fdcff', 160, 3.0, (math.radians(90), 0, math.pi))

cam = bpy.data.cameras.new('cam')
cam.sensor_width = 36; cam.sensor_fit = 'HORIZONTAL'
cam.lens = 36 * F / W
cam.shift_y = (HY - H / 2) / W
cam.clip_end = 3000
cam.dof.use_dof = True; cam.dof.focus_distance = PLAT_D; cam.dof.aperture_fstop = 0.42
co = bpy.data.objects.new('cam', cam); co.location = (0, 0, CAMH); co.rotation_euler = (math.pi / 2, 0, 0)
scene.collection.objects.link(co); scene.camera = co

r = scene.render
r.engine = 'CYCLES'
scene.cycles.samples = SAMPLES
scene.cycles.transparent_max_bounces = 24
r.resolution_x, r.resolution_y, r.resolution_percentage = W * 2, H * 2, PCT
scene.view_settings.view_transform = 'Standard'
try:
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception as e:
    print('no denoiser', e)
    scene.cycles.use_denoising = False
r.image_settings.file_format = 'PNG'
r.filepath = OUT
bpy.ops.render.render(write_still=True)
