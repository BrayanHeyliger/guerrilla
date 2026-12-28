import bpy, bmesh, math, random, sys
from mathutils import Vector, Matrix

OUT = sys.argv[sys.argv.index('--') + 1]
random.seed(5)

# Modelled straight in the pixel grid of a 900x956 turnaround: front view x/y, side view depth/y.
CX, SX = 462.0, 455.0
def P(px, py, dpx=SX):
    return Vector(((px - CX) / 100, (dpx - SX) / 100, (956 - py) / 100))

def lin(c):
    return tuple(((v / 255) / 12.92 if v / 255 <= 0.04045 else (((v / 255) + 0.055) / 1.055) ** 2.4) for v in c) + (1,)

def toon(name, col, shade=None, edge=None, flat=False):
    """soft cel shading: lit base, soft terminator into the shade colour, warm darkening toward the outline"""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    em = N('ShaderNodeEmission'); out = N('ShaderNodeOutputMaterial'); L(em.outputs[0], out.inputs[0])
    if flat:
        em.inputs['Color'].default_value = lin(col); return m
    shade = shade or tuple(int(v * 0.72) for v in col)
    edge = edge or tuple(int(v * 0.62) for v in col)
    geo = N('ShaderNodeNewGeometry')
    dot = N('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    dot.inputs[1].default_value = Vector((-0.35, -0.75, 0.56)).normalized()
    L(geo.outputs['Normal'], dot.inputs[0])
    r = N('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 0.05; r.inputs['From Max'].default_value = 0.75; r.interpolation_type = 'SMOOTHSTEP'
    L(dot.outputs['Value'], r.inputs['Value'])
    mix = N('ShaderNodeMix'); mix.data_type = 'RGBA'
    L(r.outputs['Result'], mix.inputs[0]); mix.inputs[6].default_value = lin(shade); mix.inputs[7].default_value = lin(col)
    lw = N('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5
    r2 = N('ShaderNodeMapRange'); r2.inputs['From Min'].default_value = 0.45; r2.inputs['From Max'].default_value = 0.95; r2.interpolation_type = 'SMOOTHSTEP'
    L(lw.outputs['Facing'], r2.inputs['Value'])
    mix2 = N('ShaderNodeMix'); mix2.data_type = 'RGBA'
    L(r2.outputs['Result'], mix2.inputs[0]); L(mix.outputs[2], mix2.inputs[6]); mix2.inputs[7].default_value = lin(edge)
    colour = mix2.outputs[2]
    if name == 'skin':
        for attr, tone, k in (('flat', col, 0.75), ('under', (108, 46, 42), 0.85)):
            at = N('ShaderNodeAttribute'); at.attribute_name = attr
            f = N('ShaderNodeMath'); f.operation = 'MULTIPLY'; f.inputs[1].default_value = k
            L(at.outputs['Fac'], f.inputs[0])
            mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'
            L(f.outputs['Value'], mx.inputs[0]); L(colour, mx.inputs[6]); mx.inputs[7].default_value = lin(tone)
            colour = mx.outputs[2]
        for (bx, by, bd, rad, k) in ((418, 345, 420, 24, 0.9), (506, 345, 420, 24, 0.9), (462, 346, 394, 16, 0.6), (384, 440, 462, 34, 0.55), (540, 440, 462, 34, 0.55)):
            dist = N('ShaderNodeVectorMath'); dist.operation = 'DISTANCE'; dist.inputs[1].default_value = P(bx, by, bd)
            L(geo.outputs['Position'], dist.inputs[0])
            f = N('ShaderNodeMapRange'); f.interpolation_type = 'SMOOTHSTEP'
            f.inputs['From Min'].default_value = rad / 100; f.inputs['From Max'].default_value = 0; f.inputs['To Max'].default_value = k
            L(dist.outputs['Value'], f.inputs['Value'])
            mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'
            L(f.outputs['Result'], mx.inputs[0]); L(colour, mx.inputs[6]); mx.inputs[7].default_value = lin((184, 70, 62))
            colour = mx.outputs[2]
        for (nx, ny, nd, rx_, ry_, tone, k) in ((462, 351.5, 394, 14, 5, (112, 44, 40), 0.75), (462, 342, 390, 7, 6, (190, 100, 80), 0.7),
                                             (452.5, 338, 397, 5, 13, (126, 52, 44), 0.55), (471.5, 338, 397, 5, 13, (126, 52, 44), 0.35)):
            c_ = P(nx, ny, nd)
            d_ = N('ShaderNodeVectorMath'); d_.operation = 'MULTIPLY_ADD'; L(geo.outputs['Position'], d_.inputs[0])
            d_.inputs[1].default_value = (100 / rx_, 100 / 22, 100 / ry_)
            d_.inputs[2].default_value = (-c_.x * 100 / rx_, -c_.y * 100 / 22, -c_.z * 100 / ry_)
            l_ = N('ShaderNodeVectorMath'); l_.operation = 'LENGTH'; L(d_.outputs[0], l_.inputs[0])
            f = N('ShaderNodeMapRange'); f.interpolation_type = 'SMOOTHSTEP'; f.name = 'noseshade%d_%d' % (nx, ny)
            f.inputs['From Min'].default_value = 1.2; f.inputs['From Max'].default_value = 0.2; f.inputs['To Max'].default_value = k
            L(l_.outputs['Value'], f.inputs['Value'])
            mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'
            L(f.outputs['Result'], mx.inputs[0]); L(colour, mx.inputs[6]); mx.inputs[7].default_value = lin(tone)
            colour = mx.outputs[2]
        for i_, (nx, ny, rx_, ry_, tone, k) in enumerate(((423, 360, 8, 18, (112, 42, 38), 0.32), (501, 360, 8, 18, (112, 42, 38), 0.32),
                                                       (436, 344, 14, 7, (188, 96, 76), 0.35), (488, 344, 14, 7, (188, 96, 76), 0.35),
                                                       (462, 295, 20, 12, (188, 98, 78), 0.35), (462, 379, 9, 4, (186, 94, 76), 0.45))):
            c_ = P(nx, ny, 420)
            d_ = N('ShaderNodeVectorMath'); d_.operation = 'MULTIPLY_ADD'; L(geo.outputs['Position'], d_.inputs[0])
            d_.inputs[1].default_value = (100 / rx_, 100 / 90, 100 / ry_)
            d_.inputs[2].default_value = (-c_.x * 100 / rx_, -c_.y * 100 / 90, -c_.z * 100 / ry_)
            l_ = N('ShaderNodeVectorMath'); l_.operation = 'LENGTH'; L(d_.outputs[0], l_.inputs[0])
            f = N('ShaderNodeMapRange'); f.interpolation_type = 'SMOOTHSTEP'; f.name = 'noseshade_face%d' % i_
            f.inputs['From Min'].default_value = 1.25; f.inputs['From Max'].default_value = 0.15; f.inputs['To Max'].default_value = k
            L(l_.outputs['Value'], f.inputs['Value'])
            mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'
            L(f.outputs['Result'], mx.inputs[0]); L(colour, mx.inputs[6]); mx.inputs[7].default_value = lin(tone)
            colour = mx.outputs[2]
        dist = N('ShaderNodeVectorMath'); dist.operation = 'MULTIPLY_ADD'
        L(geo.outputs['Position'], dist.inputs[0])
        dist.inputs[1].default_value = (100 / 40, 100 / 24, 100 / 15)
        c_ = P(462, 389, 444); dist.inputs[2].default_value = (-c_.x * 100 / 40, -c_.y * 100 / 24, -c_.z * 100 / 15)
        ln_ = N('ShaderNodeVectorMath'); ln_.operation = 'LENGTH'; L(dist.outputs[0], ln_.inputs[0])
        f = N('ShaderNodeMapRange'); f.interpolation_type = 'SMOOTHSTEP'
        f.inputs['From Min'].default_value = 1.15; f.inputs['From Max'].default_value = 0.75; f.inputs['To Max'].default_value = 0.8; f.name = 'neckshade'
        L(ln_.outputs['Value'], f.inputs['Value'])
        mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'
        L(f.outputs['Result'], mx.inputs[0]); L(colour, mx.inputs[6]); mx.inputs[7].default_value = lin((108, 46, 42))
        colour = mx.outputs[2]
    if name == 'skin':
        # hand painted face, laid on from the front
        sc_ = N('ShaderNodeVectorMath'); sc_.operation = 'MULTIPLY_ADD'
        sep = N('ShaderNodeSeparateXYZ'); L(geo.outputs['Position'], sep.inputs[0])
        def lin_(o, mul, add):
            n = N('ShaderNodeMath'); n.operation = 'MULTIPLY_ADD'; L(o, n.inputs[0]); n.inputs[1].default_value = mul; n.inputs[2].default_value = add; return n.outputs[0]
        cv = N('ShaderNodeCombineXYZ')
        L(lin_(sep.outputs['X'], 100 / 145, (CX - 390) / 145), cv.inputs[0])
        L(lin_(sep.outputs['Z'], 100 / 145, 1 - (956 - 255) / 145), cv.inputs[1])
        tex = N('ShaderNodeTexImage'); tex.image = bpy.data.images.load('/home/user/pv/face.png'); tex.extension = 'CLIP'; L(cv.outputs[0], tex.inputs['Vector'])
        sn = N('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'], sn.inputs[0])
        front = N('ShaderNodeMapRange'); front.interpolation_type = 'SMOOTHSTEP'; front.inputs['From Min'].default_value = 0.35; front.inputs['From Max'].default_value = 0.0
        L(sn.outputs['Y'], front.inputs['Value'])
        k1 = N('ShaderNodeMath'); k1.operation = 'MULTIPLY'; L(tex.outputs['Alpha'], k1.inputs[0]); L(front.outputs['Result'], k1.inputs[1])
        k2 = N('ShaderNodeMath'); k2.operation = 'MULTIPLY'; L(k1.outputs[0], k2.inputs[0]); k2.inputs[1].default_value = 1.0; k2.name = 'paint'
        mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'
        L(k2.outputs[0], mx.inputs[0]); L(colour, mx.inputs[6]); L(tex.outputs['Color'], mx.inputs[7])
        colour = mx.outputs[2]
    L(colour, em.inputs['Color'])
    return m

for _o in list(bpy.data.objects): bpy.data.objects.remove(_o)
nolines = bpy.data.collections.new('nolines')

def link(o, lines=True):
    (bpy.context.scene.collection if lines else nolines).objects.link(o); return o

def mesh(name, bm, mat, lines=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); me.materials.append(mat); return link(o, lines)

def catmull(rows, n=8):
    out = []
    for i in range(len(rows) - 1):
        p0, p1, p2, p3 = rows[max(i - 1, 0)], rows[i], rows[i + 1], rows[min(i + 2, len(rows) - 1)]
        for k in range(n):
            t = k / n
            out.append([0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)])
    out.append(rows[-1]); return out

def loft(bm, rows, e=2.0, seg=64):
    """rows: (py, centre x px, half width px, front px, back px) from top to bottom"""
    rings = []
    for py, cx, hw, yf, yb in catmull(rows):
        yc, hd = (yf + yb) / 2, (yb - yf) / 2
        ring = []
        for k in range(seg):
            a = k / seg * math.tau
            c, s = math.cos(a), math.sin(a)
            ring.append(bm.verts.new(P(cx + hw * math.copysign(abs(c) ** (2 / e), c), py, yc + hd * math.copysign(abs(s) ** (2 / e), s))))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    bm.faces.new(rings[0]); bm.faces.new(list(reversed(rings[-1])))

def blob(bm, px, py, d, rx, ry, rz, sub=4, rot=None):
    t = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    c = P(px, py, d)
    for v in t['verts']:
        p = Vector((v.co.x * rx / 100, v.co.y * ry / 100, v.co.z * rz / 100))
        if rot: p = rot @ p
        v.co = p + c

def remesh(o, voxel=0.018, smooth=6):
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH'); s.factor = 0.6; s.iterations = smooth
    return o

def curve(name, mat, pts, radii, bevel, lines=False):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = bevel / 100; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for i, (p, r) in enumerate(zip(pts, radii)):
        b = sp.bezier_points[i]; b.co = p; b.radius = r; b.handle_left_type = b.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, cu); cu.materials.append(mat); return link(o, lines)

SKIN = (163, 83, 68)
skin = toon('skin', SKIN, (143, 68, 57), (112, 47, 43))
blush = toon('blush', (176, 72, 66), (140, 52, 52), (110, 40, 42))
ink = toon('ink', (38, 16, 20), flat=True)
line = toon('line', (92, 36, 36), flat=True)
white = toon('white', (244, 238, 232), (205, 190, 190), (180, 165, 170))
iris = toon('iris', (82, 40, 28), flat=True)
pupil = toon('pupil', (30, 10, 12), flat=True)
glint = toon('glint', (255, 250, 245), flat=True)
lip = toon('lip', (140, 66, 58), (118, 50, 46), (100, 40, 40))
hair = toon('hair', (36, 28, 32), (20, 14, 18), (12, 8, 11))
fade = toon('fade', (52, 30, 30), (34, 19, 22), (26, 14, 17))
cloth = toon('cloth', (30, 74, 92), (20, 50, 68), (14, 36, 52))
band = toon('band', (20, 54, 70), (14, 38, 52), (10, 28, 40))
coral = toon('coral', (255, 122, 92), flat=True)
foam = toon('foam', (150, 224, 226), flat=True)

def mir(px): return 2 * CX - px

# ---------------------------------------------------------------- torso, neck
bm = bmesh.new()
loft(bm, [(372, 462, 22, 438, 479), (384, 462, 25, 442, 483), (398, 462, 27, 446, 489), (412, 462, 37, 441, 498), (425, 462, 57, 429, 506),
          (440, 462, 69, 420, 512), (455, 462, 65, 415, 513), (470, 462, 62, 412, 512), (505, 462, 54, 411, 505), (540, 462, 48, 411, 496),
          (575, 462, 50, 409, 493), (605, 462, 56, 408, 500), (640, 462, 58, 412, 500), (662, 462, 50, 420, 490)], e=2.35)
torso_bm = bm

# ---------------------------------------------------------------- arms and hands
for side in (1, -1):
    X = (lambda v: v) if side > 0 else mir
    bm = bmesh.new()
    # elbow back, forearm coming forward again, traced from the side frame
    arm = [(428, 418, 6, 476, 492), (444, 402, 18, 462, 501), (470, 389, 16, 464, 504), (505, 378, 14.5, 469, 507),
           (538, 368, 13.5, 473, 509), (552, 365, 13, 472, 506), (575, 361, 13.5, 466, 499), (615, 355, 11, 451, 483), (648, 353, 8.5, 446, 471), (662, 353, 10, 444, 472)]
    loft(bm, [(py, X(cx), hw, yf, yb) for py, cx, hw, yf, yb in arm], e=2.0, seg=40)
    # back of the hand toward us, fingers curling in toward the thigh, thumb hooked in front: a loose C
    loft(bm, [(py, X(cx - 4), hw, yf, yb) for py, cx, hw, yf, yb in [(648, 357, 9, 446, 470), (662, 357, 13.5, 440, 472), (674, 357, 14, 439, 473), (688, 353, 10, 442, 470)]], e=2.0, seg=32)
    def finger(pts):
        for (x0, y0, d0, r0), (x1, y1, d1, r1) in zip(pts, pts[1:]):
            for k in range(9):
                t = k / 8
                r = r0 + (r1 - r0) * t
                blob(bm, X(x0 + (x1 - x0) * t - 4), y0 + (y1 - y0) * t, d0 + (d1 - d0) * t, r, r, r, 2)
    for i, (dx, dy) in enumerate(((0, 0), (-0.8, 2.5), (-2.0, 2.0), (-3.6, -1.5))):
        d = 443 + i * 8.5
        finger([(350 + dx, 676, d + 2, 6.2), (350 + dx, 694 + dy * 0.5, d, 5.8), (355 + dx, 707 + dy, d, 5.2), (362 + dx, 715 + dy, d + 1, 4.4)])
    finger([(362, 654, 446, 7.5), (371, 669, 437, 5.8), (374, 684, 434, 4.6), (374, 697, 434, 3.6)])
    a = mesh('arm', bm, skin); remesh(a, 0.008, 5)

# ---------------------------------------------------------------- legs and feet
for side in (1, -1):
    X = (lambda v: v) if side > 0 else mir
    bm = bmesh.new()
    leg = [(640, 432, 26, 432, 495), (700, 422, 25, 443, 500), (745, 418, 21, 448, 494), (780, 408, 15, 457, 494),
           (805, 406, 16, 462, 498), (840, 398, 19, 463, 511), (875, 394, 16, 468, 509), (915, 391, 10, 474, 498), (938, 389, 10, 470, 500), (952, 388, 13, 450, 502)]
    loft(bm, [(py, X(cx), hw, yf, yb) for py, cx, hw, yf, yb in leg], e=2.0, seg=40)
    loft(bm, [(py, X(cx), hw, yf, yb) for py, cx, hw, yf, yb in [(930, 388, 11, 452, 498), (945, 384, 18, 418, 502), (955, 382, 21, 396, 498), (962, 382, 18, 398, 494)]], e=2.4, seg=40)
    l = mesh('leg', bm, skin); remesh(l, 0.016, 5)

# ---------------------------------------------------------------- shorts
bm = bmesh.new()
loft(bm, [(588, 462, 57, 404, 500), (610, 462, 62, 402, 505), (650, 462, 66, 404, 510), (668, 462, 60, 410, 506)], e=2.5)
for side in (1, -1):
    X = (lambda v: v) if side > 0 else mir
    loft(bm, [(py, X(cx), hw, yf, yb) for py, cx, hw, yf, yb in [(625, 427, 34, 406, 508), (680, 421, 37, 410, 511), (738, 418, 37, 414, 509)]], e=3.0, seg=48)
s = mesh('shorts', bm, cloth); remesh(s, 0.016, 3)
bm = bmesh.new()
loft(bm, [(583, 462, 58, 402, 501), (589, 462, 60, 400, 503), (604, 462, 63, 399, 506)], e=2.5)
mesh('waist', bm, band)

def surf_y(o_px, py, obj_name, side=False):
    """depth (px) of the first surface hit at (px, py) looking from the front"""
    dg = bpy.context.evaluated_depsgraph_get()
    o = bpy.data.objects[obj_name].evaluated_get(dg)
    origin = Vector(((o_px - CX) / 100, -20, (956 - py) / 100))
    hit, loc, nor, idx = o.ray_cast(origin, Vector((0, 1, 0)))
    return loc.y * 100 + SX if hit else None

def side_x(py, d, obj_name, sgn):
    """x (px) of the surface seen from the side at depth d"""
    dg = bpy.context.evaluated_depsgraph_get()
    o = bpy.data.objects[obj_name].evaluated_get(dg)
    hit, loc, nor, idx = o.ray_cast(Vector((sgn * 20, (d - SX) / 100, (956 - py) / 100)), Vector((-sgn, 0, 0)))
    return loc.x * 100 + CX if hit else None

def on(obj_name, pts, lift=0.8, fallback=430):
    out = []
    for px, py in pts:
        d = surf_y(px, py, obj_name)
        out.append(P(px, py, (d if d is not None else fallback) - lift))
    return out

# drawstrings and the wave trim down each side of the shorts (our own print)
for x0, x1 in ((455, 451), (469, 473)):
    curve('string', band, on('shorts', [(x0, 606), (x0 - 1, 628), (x1, 652)], 2.0), (1, 1, 1.3), 2.2)
for sgn in (1, -1):
    pts = []
    for i, py in enumerate(range(606, 737, 13)):
        d = 436 + (6 if i % 2 else -5)
        x = side_x(py, d, 'shorts', sgn)
        if x is not None: pts.append(P(x + sgn * 1.0, py, d))
    curve('wave', coral, pts, [1] * len(pts), 2.8)
    pts2 = []
    for i, py in enumerate(range(606, 737, 13)):
        d = 452 + (6 if i % 2 else -5)
        x = side_x(py, d, 'shorts', sgn)
        if x is not None: pts2.append(P(x + sgn * 1.0, py, d))
    curve('wave2', foam, pts2, [1] * len(pts2), 1.5)

# ---------------------------------------------------------------- head
bm = bmesh.new()
loft(bm, [(240, 462, 22, 428, 488), (250, 462, 40, 409, 507), (265, 462, 51, 399, 517), (285, 462, 55, 395, 521),
          (300, 462, 54, 391, 521), (312, 462, 54, 393, 520), (326, 462, 56, 399, 511), (338, 462, 57, 395, 503),
          (350, 462, 53, 393, 491), (359, 462, 47, 394, 486), (364, 462, 43, 395, 482), (369, 462, 37, 397, 478),
          (374, 462, 30, 398, 466), (379, 462, 21, 400, 450), (383, 462, 12, 404, 436), (386, 462, 5, 414, 430)], e=2.15, seg=96)
# nose tip, lips and chin grown out of the face
blob(bm, 462, 343.5, 395, 8.5, 11.5, 6.5)
blob(bm, 462, 346, 397, 10, 8, 4.5)
blob(bm, 462, 335, 402, 4.5, 8, 9)
blob(bm, 462, 359.5, 397, 13, 9, 4.2)
blob(bm, 462, 367.5, 399, 11, 8.5, 3.8)
blob(bm, 462, 375, 409, 12, 10, 6.5)
me = bpy.data.meshes.new('tmp'); torso_bm.to_mesh(me); torso_bm.free(); bm.from_mesh(me)
head = mesh('head', bm, skin); remesh(head, 0.010, 7)
dg_ = bpy.context.evaluated_depsgraph_get()
me_ = bpy.data.meshes.new_from_object(head.evaluated_get(dg_))
head.modifiers.clear(); head.data = me_
def ss_(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
for v in me_.vertices:
    px, py, d = v.co.x * 100 + CX, 956 - v.co.z * 100, v.co.y * 100 + SX
    ax = abs(px - CX)
    k = ss_(300, 318, py) * (1 - ss_(334, 352, py)) * ss_(-4, 18, ax) * (1 - ss_(48, 57, ax)) * (1 - ss_(430, 455, d))
    v.co.y += 0.14 * k
# even out the bumps round the mouth so the soft shading does not band
import bmesh as _bm
bs_ = _bm.new(); bs_.from_mesh(me_)
low_ = [v for v in bs_.verts if 350 < 956 - v.co.z * 100 < 392 and v.co.y * 100 + SX < 450 and abs(v.co.x * 100) > 9]
for _ in range(14):
    _bm.ops.smooth_vert(bs_, verts=low_, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bs_.to_mesh(me_); bs_.free()
# side outline of brow, nose, lips and chin, traced from the side frame (py, depth)
PROF = [(296, 392), (303, 391.5), (309, 391), (315, 392), (321, 392.4), (327, 392.6), (332, 393), (336, 390), (339, 387), (342, 385), (346, 385.5),
        (350, 389), (353, 390.6), (356, 390), (359, 389), (362, 389.8), (365, 391.2), (367, 391.4), (370, 392), (373, 395), (376, 399), (380, 403), (384, 409)]
def prof_(py):
    for (a0, b0), (a1, b1) in zip(PROF, PROF[1:]):
        if a0 <= py <= a1: return b0 + (b1 - b0) * (py - a0) / (a1 - a0)
    return None
# front outline, back of head and chin bottom follow the side frame
BACK = [(336, 501), (344, 495), (352, 489), (358, 486), (364, 485), (372, 486), (380, 487), (388, 489), (396, 493), (404, 497), (412, 501), (420, 504.5)]
CHIN = [(398, 378), (402, 380), (408, 382.3), (414, 383.3), (419, 383.5), (424, 382.3), (430, 380), (436, 378), (441, 375.5)]
def at_(tab, q):
    if q <= tab[0][0]: return tab[0][1]
    for (a0, b0), (a1, b1) in zip(tab, tab[1:]):
        if a0 <= q <= a1: return b0 + (b1 - b0) * (q - a0) / (a1 - a0)
    return tab[-1][1]
bm_ = _bm.new(); bm_.from_mesh(me_)
def px_(v): return v.co.x * 100 + CX, 956 - v.co.z * 100, v.co.y * 100 + SX
def table_(pick, lo, hi, best):
    got = {}
    for v in bm_.verts:
        px, py, d = px_(v)
        if abs(px - CX) < 14:
            k, val = pick(py, d)
            if k is not None and lo <= k <= hi: got[k] = best(got.get(k, val), val)
    return got
def smooth_(got, ref):
    raw = {k: at_(ref, k) - v for k, v in got.items()}
    out = {}
    for k in raw:
        near = [raw[q] for q in range(k - 4, k + 5) if q in raw]
        out[k] = sum(near) / len(near)
    return out
for it_ in range(2):
    front_ = table_(lambda py, d: (round(py), d) if d < 430 else (None, 0), 296, 384, min)
    df_ = smooth_(front_, PROF)
    back_ = table_(lambda py, d: (round(py), d) if d > 462 else (None, 0), 336, 420, max)
    db_ = smooth_(back_, BACK)
    low_b = table_(lambda py, d: (round(d), py) if d < 442 and 366 < py < 392 else (None, 0), 398, 441, max)
    dc_ = smooth_(low_b, CHIN)
    for v in bm_.verts:
        px, py, d = px_(v)
        ax = abs(px - CX)
        r_ = round(py)
        if r_ in df_ and d < 432:
            w_ = (1 - ss_(6, 44, ax)) * (1 - ss_(10, 75, d - at_(PROF, py))) * ss_(296, 302, py) * (1 - ss_(379, 385, py))
            v.co.y += df_[r_] * w_ / 100
        if r_ in db_ and d > 455:
            w_ = (1 - ss_(14, 45, ax)) * ss_(-34, -10, d - back_[r_]) * ss_(336, 344, py) * (1 - ss_(412, 420, py))
            v.co.y += db_[r_] * w_ / 100
        q_ = round(d)
        if q_ in dc_ and d < 441 and py > 360 and py < 392:
            w_ = (1 - ss_(8, 44, ax)) * ss_(-34, -2, py - at_(CHIN, d)) * ss_(398, 406, d) * (1 - ss_(432, 441, d))
            v.co.z -= dc_[q_] * w_ / 100
    near_ = [v for v in bm_.verts if 300 < 956 - v.co.z * 100 < 420 and abs(v.co.x * 100) < 30]
    for _k in range((6, 4)[it_]):
        _bm.ops.smooth_vert(bm_, verts=near_, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm_.to_mesh(me_); bm_.free()
# rebuild the surface so the reshaping leaves no folds
rm_ = head.modifiers.new('again', 'REMESH'); rm_.mode = 'VOXEL'; rm_.voxel_size = 0.010; rm_.use_smooth_shade = True
sm_ = head.modifiers.new('even', 'SMOOTH'); sm_.factor = 0.5; sm_.iterations = 14
me_ = bpy.data.meshes.new_from_object(head.evaluated_get(bpy.context.evaluated_depsgraph_get()))
head.modifiers.clear(); head.data = me_
# drawn jaw: the neck behind it sits in shadow, and the cheek stays one flat tone from the side
JAW = [(408, 383), (419, 384.5), (430, 381), (441, 376), (448, 369), (454, 361), (462, 351)]
def jaw_(d):
    for (a0, b0), (a1, b1) in zip(JAW, JAW[1:]):
        if a0 <= d <= a1: return b0 + (b1 - b0) * (d - a0) / (a1 - a0)
    return None
sh_ = me_.attributes.new('under', 'FLOAT', 'POINT'); fl_ = me_.attributes.new('flat', 'FLOAT', 'POINT')
sv_, fv_ = [], []
for v in me_.vertices:
    px, py, d = v.co.x * 100 + CX, 956 - v.co.z * 100, v.co.y * 100 + SX
    side = ss_(14, 30, abs(px - CX))
    j = jaw_(d)
    sv_.append(side * ss_(0, 1.6, py - j) * (1 - ss_(398, 430, py + (d - 440) * 0.9)) * (1 - ss_(440, 466, d)) if j is not None else 0.0)
    above = ss_(-1.0, 1.0, (j if j is not None else (392 if d < 408 else 351)) - py)
    fv_.append((1 - 0.25 * (1 - ss_(24, 46, abs(px - CX)))) * above * ss_(292, 305, py) * (1 - ss_(386, 392, py)) * (1 - ss_(470, 490, d)))
sh_ = me_.attributes['under']; fl_ = me_.attributes['flat']
sh_.data.foreach_set('value', sv_); fl_.data.foreach_set('value', fv_)

# drawn lines on the chest and the belly button, the shoulder line
for sgn in (1, -1):
    X = (lambda v: v) if sgn > 0 else mir
    curve('pec', line, on('head', [(X(404), 484), (X(420), 493), (X(442), 492), (X(452), 486)]), (0.2, 1, 0.9, 0.2), 0.9)
    curve('front_clav', line, on('head', [(X(418), 416), (X(437), 424), (X(454), 427)]), (0.2, 1, 0.2), 0.8)
curve('navel', line, on('head', [(462, 558), (463, 567)]), (0.5, 1), 1.5)

# finger creases
for name_, sgn_ in (('arm', 1), ('arm.001', -1)):
    X = (lambda v: v) if sgn_ > 0 else mir
    for pts_ in (((346.5, 682), (348, 697), (353, 708), (357, 716)), ((341.5, 686), (343, 698), (347, 707))):
        curve('front_finger', line, on(name_, [(X(px), py) for px, py in pts_], 0.9), (0.2, 1, 1, 0.2)[:len(pts_)], 0.9)

# ears
for sgn, ex in ((1, 403), (-1, mir(403))):
    bm = bmesh.new()
    blob(bm, ex - sgn * 1, 330, 480, 15.5, 13, 18, 4, Matrix.Rotation(-0.42, 3, 'X'))
    blob(bm, ex + sgn * 3, 342, 473, 10, 7.5, 8)
    e = mesh('ear', bm, blush); remesh(e, 0.012, 3)
    ear_ = 'ear' if sgn > 0 else 'ear.001'
    def es_(pts):
        out = []
        for py, d in pts:
            x = side_x(py, d, ear_, -sgn)
            if x is not None: out.append(P(x - sgn * 0.8, py, d))
        return out
    curve('earline', line, es_(((337, 469), (326, 473), (319, 481), (320, 487), (329, 490))), (0.3, 1, 1, 0.9, 0.3), 1.3)
    curve('side_tragus', line, es_(((330, 470), (334, 474.5), (339, 470.5))), (0.3, 1, 0.3), 1.6)
    curve('earfront', line, on('ear' if sgn > 0 else 'ear.001', [(ex + sgn * px, py) for px, py in ((5, 320), (-3, 322), (-4, 334), (2, 341))], 1.0), (0.3, 1, 0.8, 0.2), 1.3)

# eyes
def disc(mat, px, py, d, rx, rz, depth=3.5, name='eye', yaw=0):
    bm = bmesh.new(); blob(bm, px, py, d, rx, depth, rz, 4, Matrix.Rotation(yaw, 3, 'Z')); return mesh(name, bm, mat, False)

for sgn in (1, -1):
    X = (lambda v: v) if sgn > 0 else mir
    outer, inner = 421, 452
    up = [(421, 323), (428, 320), (438, 319), (447, 322), (452, 329)]
    lo = [(452, 329), (445, 334), (436, 335), (427, 332), (421, 324)]
    # white of the eye, as a filled almond laid on the face
    bm = bmesh.new()
    ring = [on('head', [(X(px), py)], 0.5)[0] for px, py in up + lo[1:-1]]
    centre = on('head', [(X(437), 327)], 0.9)[0]
    vs = [bm.verts.new(v) for v in ring]; c = bm.verts.new(centre)
    for i in range(len(vs)):
        a, b = vs[i], vs[(i + 1) % len(vs)]
        bm.faces.new((a, b, c) if sgn > 0 else (b, a, c))
    mesh('side_sclera', bm, white, False)
    d = surf_y(X(440), 326, 'head')
    disc(iris, X(443.5), 327, surf_y(X(446), 327, 'head') - 1.0, 6.0, 8.0, 3.4, 'side_iris')
    disc(pupil, X(437.0), 326.5, surf_y(X(446), 327, 'head') - 1.6, 3.4, 5.6, 2.3, 'side_pupil')
    curve('side_lid', ink, on('head', [(X(px), py) for px, py in [(418, 322)] + up], 1.4), (0.5, 1.0, 1.25, 1.2, 0.9, 0.5), 2.6)
    curve('side_brow', ink, on('head', [(X(px), py) for px, py in ((415, 308), (428, 304), (442, 306), (453, 311))], 1.2), (0.35, 1.0, 1.15, 0.8), 4.4)

    # front eyes, brows: traced on the video frame (x is given as it must end up, the face is narrowed later)
    W = lambda px: 462 + (px - 462) / 0.89
    if sgn > 0:
        fup = [(422.5, 325), (427, 320.5), (436, 318), (445, 320), (450.5, 325.5), (453, 330)]
        flo = [(446, 333), (437, 334), (429, 332)]
        icx, brow = 437.6, [(417, 310.5), (429, 304), (442, 305.5), (454.5, 310.5)]
        brow_r = (0.2, 1.0, 1.0, 0.55)
    else:
        fup = [(502.5, 323.5), (498, 320), (490, 317.8), (481, 320), (477, 325), (475, 330)]
        flo = [(481.5, 333), (490, 334), (498, 330.5)]
        icx, brow = 487.4, [(509, 309), (500, 304), (487, 305), (474.5, 310.5)]
        brow_r = (0.2, 1.0, 1.0, 0.55)
    ring = [on('head', [(W(px), py)], 0.5)[0] for px, py in fup + flo]
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in ring]; c = bm.verts.new(on('head', [(W(icx), 327)], 0.9)[0])
    for i in range(len(vs)):
        a, b = vs[i], vs[(i + 1) % len(vs)]
        bm.faces.new((a, b, c) if sgn > 0 else (b, a, c))
    # follow the curve of the face so no skin pokes through the white
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=7, use_grid_fill=True)
    for v in bm.verts:
        px_, py_ = v.co.x * 100 + CX, 956 - v.co.z * 100
        d_ = surf_y(px_, py_, 'head')
        if d_ is not None: v.co.y = min(v.co.y, (d_ - 1.1 - SX) / 100)
    bm.normal_update()
    if sum(f.normal.y for f in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    mesh('front_sclera', bm, toon('white_f', (226, 214, 208), (196, 180, 180), (170, 150, 152)), False)
    fd = surf_y(W(icx), 327, 'head')
    disc(toon('iris_f', (70, 38, 28), flat=True), W(icx), 326.3, fd - 0.9, 10.0, 9.6, 3.2, 'front_iris')
    disc(pupil, W(icx), 326.3, fd - 2.9, 5.7, 5.6, 2.7, 'front_pupil')
    disc(white, W(icx - 3.0), 323.4, fd - 6.2, 1.8, 1.8, 0.5, 'front_glint')
    curve('front_lid', ink, on('head', [(W(px), py) for px, py in fup], 1.6), (0.45, 1.0, 1.25, 1.2, 0.9, 0.4), 2.0)
    curve('front_lolid', line, on('head', [(W(px), py) for px, py in [fup[-1]] + flo + [fup[0]]], 1.2), (0.2, 0.7, 0.8, 0.6, 0.2), 0.55)
    curve('front_fold', line, on('head', [(W(px), py) for px, py in ((fup[1][0], 315.5), (fup[2][0], 312.8), (fup[3][0], 314.5))], 1.0), (0.2, 1, 0.3), 0.55)
    curve('front_brow', ink, on('head', [(W(px), py) for px, py in brow], 1.2), brow_r, 2.7)

# nose underside, nostrils, mouth
curve('nose', line, on('head', [(450, 347), (453, 351), (458, 349), (462, 352), (466, 349), (471, 351), (474, 347)], 1.6), (0.4, 1, 0.7, 0.9, 0.7, 1, 0.4), 1.5)
def lipmesh(pts, mat, lift=1.0):
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in on('head', pts, lift)]
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    c = bm.verts.new(on('head', [(cx, cy)], lift + 1.2)[0])
    for i in range(len(vs)): bm.faces.new((vs[i], vs[(i + 1) % len(vs)], c))
    mesh('lip', bm, mat, False)
lipmesh([(451, 364.5), (456, 361), (459.5, 360), (462, 361), (464.5, 360), (468, 361), (473, 364.5), (462, 365.5)], lip)
lipmesh([(451, 365), (462, 366), (473, 365), (468, 371), (462, 372.5), (456, 371)], lip)
curve('mouth', ink, on('head', [(449.5, 365.8), (455, 365), (462, 365.6), (469, 365), (474.5, 365.8)], 2.6), (0.3, 1, 0.9, 1, 0.3), 1.2)

for sgn in (1, -1):
    def sp(pts, lift=0.7):
        out = []
        for d, py in pts:
            x = side_x(py, d, 'head', sgn)
            if x is not None: out.append(P(x + sgn * lift, py, d))
        return out
    curve('side_jaw', line, sp([(424, 382.5), (432, 380), (441, 376), (448, 369), (454, 361), (460, 353)]), (0.5, 1, 1.1, 1, 0.7, 0.2), 1.9)
    curve('side_wing', line, sp([(396.5, 345), (400.5, 344.5), (402, 347.5), (399.5, 349.5)]), (0.2, 1, 1, 0.4), 1.0)
    curve('side_mouth', line, sp([(393.5, 363.6), (398, 364.6), (404, 365.6)], 0.8), (0.8, 0.9, 0.2), 1.0)


# blush on the cheeks comes from the shading; short fade on the sides and back
def cap(name, mat, keep, grow):
    bm = bmesh.new()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = bpy.data.objects['head'].evaluated_get(dg)
    bm.from_mesh(ev.to_mesh())
    drop = [v for v in bm.verts if not keep(v.co.x * 100 + CX, 956 - v.co.z * 100, v.co.y * 100 + SX)]
    bm.normal_update()
    for v in bm.verts: v.co += v.normal * grow
    bmesh.ops.delete(bm, geom=drop, context='VERTS')
    if name == fade and grow > 0.015:
        edge = list({v for e in bm.edges if e.is_boundary for v in e.verts})
        for _ in range(30): bmesh.ops.smooth_vert(bm, verts=edge, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    return mesh(name, bm, mat, False)

def hairline(px, py, d):
    pts = ((360, 280), (438, 281), (450, 303), (457, 309), (461, 340), (472, 353), (483, 357), (494, 352), (540, 352))
    limit = pts[-1][1]
    for (d0, l0), (d1, l1) in zip(pts, pts[1:]):
        if d <= d1:
            t = max(0, (d - d0) / (d1 - d0)); limit = l0 + (l1 - l0) * t * t * (3 - 2 * t); break
    return py < limit
cap('fade', fade, hairline, 0.012)

# front only: dark temples that come down to the ears and round off the forehead
def temple(px, py, d):
    pts = ((262, 30), (279, 36), (288, 44), (298, 48.5), (312, 50.5), (326, 53.5), (334, 60))
    if not (262 <= py <= 334 and d < 462): return False
    for (a0, w0), (a1, w1) in zip(pts, pts[1:]):
        if a0 <= py <= a1: return abs(px - 462) > w0 + (w1 - w0) * (py - a0) / (a1 - a0)
    return False
cap('front_temple', fade, temple, 0.016)

# volume of curls on top: our own swept shape, higher on one side
def cluster(bm, cx, cy, cd, rx, ry, rz, n, r):
    made = 0
    while made < n:
        u = Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1)))
        if u.length > 1: continue
        if made < n * 0.75: u.normalize(); u *= random.uniform(0.78, 1.0)
        made += 1
        rr = r * random.uniform(0.8, 1.25)
        blob(bm, cx + u.x * rx, cy - u.z * rz, cd + u.y * ry, rr, rr, rr, 2)

bm = bmesh.new()
cluster(bm, 462, 243, 455, 76, 64, 34, 300, 11)
cluster(bm, 492, 218, 448, 52, 52, 34, 190, 11)
cluster(bm, 416, 256, 452, 36, 46, 24, 90, 10)
cluster(bm, 462, 232, 500, 56, 34, 40, 120, 11)
cluster(bm, 500, 258, 418, 34, 16, 18, 45, 10)
cluster(bm, 530, 250, 456, 40, 24, 30, 30, 10)
for cx_, cy_, r_ in ((556, 262, 9), (566, 269, 7.5), (574, 272, 6.5)):
    blob(bm, cx_, cy_, 432, r_, r_, r_, 2)
cluster(bm, 462, 254, 388, 40, 30, 20, 55, 10)
cluster(bm, 448, 261, 410, 48, 16, 16, 70, 8)
h = mesh('hair', bm, hair, False)
m = h.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = 0.016; m.use_smooth_shade = True
m = h.modifiers.new('soft', 'SMOOTH'); m.factor = 0.6; m.iterations = 7

for name_, sgn_ in (('leg', 1), ('leg.001', -1)):
    X = (lambda v: v) if sgn_ > 0 else mir
    if name_ in bpy.data.objects:
        curve('front_knee', line, on(name_, [(X(px), py) for px, py in ((402, 764), (409, 782), (413, 786), (419, 776))], 0.9), (0.2, 0.9, 0.9, 0.2), 0.8)

# soft curls over the front hairline, so the hair ends in curls and not in a ragged edge
bm = bmesh.new()
for px_, py_, r_ in ((421, 281, 6.5), (429, 276, 7.5), (439, 273, 7), (448, 276, 8), (459, 273, 7.5), (469, 275, 8), (479, 272, 7), (488, 275, 8), (497, 274, 7), (504, 280, 6.5), (510, 279, 7.5), (515, 272, 9), (415, 277, 8), (514, 282, 8), (511, 288, 5.5)):
    d_ = surf_y(px_, py_, 'head')
    if d_ is None: d_ = 405
    blob(bm, px_, py_, d_ - 1.0, r_, 6, r_ * 0.85, 3)
mesh('front_curls', bm, hair, False)

# ---------------------------------------------------------------- narrower face from the front
# only x moves, so the approved side profile is untouched
def _ss(a, b, x):
    t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
WIDE = [(282, 1.0), (290, 1.2), (298, 1.23), (308, 1.19), (316, 1.12), (324, 1.02), (340, 1.03), (350, 1.07), (358, 1.07), (366, 1.07), (374, 1.11),
        (380, 1.11), (385, 1.0), (390, 0.93), (396, 0.86), (401, 0.95), (405, 1.14), (410, 1.28), (415, 1.25), (421, 1.29), (427, 1.25), (433, 1.19), (446, 1.07), (460, 1.0)]
def _wide(py):
    if py <= WIDE[0][0] or py >= WIDE[-1][0]: return 1.0
    for (a0, b0), (a1, b1) in zip(WIDE, WIDE[1:]):
        if a0 <= py <= a1: return b0 + (b1 - b0) * (py - a0) / (a1 - a0)
def narrow(co, ear=False):
    py = 956 - co.z * 100
    w = _ss(262, 290, py) * (1 - _ss(384, 402, py))
    dx = co.x * 100 + CX - 462
    f = 1 - 0.11 * w - 0.045 * math.exp(-((py - 364) / 13) ** 2) * (w > 0)
    nx = dx * f if abs(dx) <= 55 else math.copysign(55 * f + abs(dx) - 55, dx)
    g = 1.0 if ear else _wide(py)
    a = abs(nx)
    if g != 1.0:
        if py < 334:
            # temples: only the outer part moves, so eyes and brows stay
            k = (50 * g - 32) / 18
            if a > 32: a = 32 + (min(a, 50) - 32) * k + max(0, a - 50)
        elif py > 402:
            a = a * g if a <= 75 else a + 75 * (g - 1)
        else:
            a = a * g if a <= 55 else a + 55 * (g - 1)
    return (462 + math.copysign(a, nx) - CX) / 100
def shape_front():
    bpy.context.view_layer.update()
    dg_ = bpy.context.evaluated_depsgraph_get()
    for o_ in list(bpy.data.objects):
        if o_.name == 'hair': continue
        if o_.type == 'MESH':
            me_ = bpy.data.meshes.new_from_object(o_.evaluated_get(dg_))
            o_.modifiers.clear(); o_.data = me_
            for v in me_.vertices: v.co.x = narrow(v.co, o_.name.startswith(('ear', 'front_ear')))
        elif o_.type == 'CURVE':
            for sp_ in o_.data.splines:
                for p_ in sp_.bezier_points:
                    c_ = p_.co.copy(); c_.x = narrow(c_, o_.name.startswith(('ear', 'side_tragus', 'front_ear'))); p_.co = c_

def soften_front():
    # one soft, full afro in place of separate balls, only for the front picture
    m = bpy.data.materials.new('hair_front'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    em = N('ShaderNodeEmission'); out = N('ShaderNodeOutputMaterial'); L(em.outputs[0], out.inputs[0])
    geo = N('ShaderNodeNewGeometry')
    def noise(scale, lo, hi):
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 1.0; L(geo.outputs['Position'], n.inputs['Vector'])
        r = N('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs['From Min'].default_value = lo; r.inputs['From Max'].default_value = hi; L(n.outputs['Fac'], r.inputs['Value'])
        return r.outputs['Result']
    def mix(fac, a_, col):
        x = N('ShaderNodeMix'); x.data_type = 'RGBA'; L(fac, x.inputs[0])
        if isinstance(a_, tuple): x.inputs[6].default_value = lin(a_)
        else: L(a_, x.inputs[6])
        x.inputs[7].default_value = lin(col); return x.outputs[2]
    sn = N('ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'], sn.inputs[0])
    up = N('ShaderNodeMapRange'); up.interpolation_type = 'SMOOTHSTEP'; up.inputs['From Min'].default_value = -0.3; up.inputs['From Max'].default_value = 1.0; L(sn.outputs['Z'], up.inputs['Value'])
    c = mix(up.outputs['Result'], (20, 16, 19), (36, 29, 33))
    c = mix(noise(16.0, 0.48, 0.70), c, (29, 23, 27))
    c = mix(noise(16.0, 0.52, 0.30), c, (20, 16, 19))
    L(c, em.inputs['Color'])
    tex = bpy.data.textures.new('frizz', 'CLOUDS'); tex.noise_scale = 0.11; tex.noise_depth = 0
    for name in ('hair', 'front_curls'):
        o = bpy.data.objects[name]; o.data.materials.clear(); o.data.materials.append(m)
        if o.type == 'MESH':
            if name == 'hair':
                r = o.modifiers.new('again', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = 0.018
                sm = o.modifiers.new('soft2', 'SMOOTH'); sm.factor = 0.8; sm.iterations = 18
            d = o.modifiers.new('frizz', 'DISPLACE'); d.texture = tex; d.strength = 0.04; d.mid_level = 0.45; d.texture_coords = 'GLOBAL'
    # one unbroken jaw line, on the outline of the narrowed face
    # head lines off in front (the outline against the background stays), jaw traced from the mesh
    h_ = bpy.data.objects['head']
    for c_ in list(h_.users_collection): c_.objects.unlink(h_)
    nolines.objects.link(h_)
    bpy.context.view_layer.update()
    pts = []
    for px in (413, 418, 425, 433, 442, 452, 462, 472, 482, 491, 499, 506, 511):
        for k in range(0, 160):
            py = 398 - k * 0.4
            d_ = surf_y(px, py, 'head')
            if d_ is not None and d_ < 432: break
        pts.append((px, py + 0.3))
    print('jaw', [(p, round(q, 1)) for p, q in pts])
    curve('front_jaw', ink, [P(px, py, 372) for px, py in pts], (0.5, 0.8, 0.95, 1, 1.05, 1.1, 1.15, 1.1, 1.05, 1, 0.95, 0.8, 0.5), 1.1)

# ---------------------------------------------------------------- render
sc = bpy.context.scene
SHADE = {(m.name, n.name): n.inputs['To Max'].default_value for m in bpy.data.materials if m.use_nodes for n in m.node_tree.nodes if n.name.startswith('noseshade')}
sc.collection.children.link(nolines)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.resolution_x, sc.render.resolution_y = 1800, 2000
sc.render.use_freestyle = True; sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = 1.0
vl = sc.view_layers[0]; vl.use_freestyle = True
fs = vl.freestyle_settings
while len(fs.linesets): fs.linesets.remove(fs.linesets[0])

def lineset(name, thickness):
    ls = fs.linesets.new(name)
    ls.select_silhouette = False; ls.select_border = False; ls.select_crease = False; ls.select_contour = False; ls.select_external_contour = False
    st = bpy.data.linestyles.new(name); st.color = (0.045, 0.008, 0.01); st.thickness = thickness
    st.caps = 'ROUND'; ls.linestyle = st
    return ls

a = lineset('body', 2.6); a.select_silhouette = True; a.select_border = True
a.select_by_collection = True; a.collection = nolines; a.collection_negation = 'EXCLUSIVE'
a.linestyle.use_length_min = True; a.linestyle.length_min = 14
b = lineset('outer', 3.6); b.select_external_contour = True

cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 10.0
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
zc = (956 - 500) / 100
for view, ang in (('side', 90), ('quarter', 40), ('front', 0)):
    a_ = math.radians(ang)
    centre = Vector(((450 - CX) / 100 if view == 'front' else 0, (450 - SX) / 100 if view == 'side' else 0, zc))
    co.location = centre + Vector((math.sin(a_) * 30, -math.cos(a_) * 30, 0))
    co.rotation_euler = (math.radians(90), 0, a_)
    ld = Matrix.Rotation(a_, 3, 'Z') @ Vector((-0.4, -0.72, 0.56)).normalized()   # the light stays with the camera
    for m in bpy.data.materials:
        for n in (m.node_tree.nodes if m.use_nodes else []):
            if n.type == 'VECT_MATH' and n.operation == 'DOT_PRODUCT': n.inputs[1].default_value = ld
    # from the side only the outer contour and the drawn lines, no inner creases round nose and lips
    head_ = bpy.data.objects['head']
    for c_ in list(head_.users_collection): c_.objects.unlink(head_)
    (nolines if view == 'side' else sc.collection).objects.link(head_)
    for o_ in bpy.data.objects:
        if o_.name.startswith('side_'): o_.hide_render = view != 'side'
        elif o_.name.startswith('front_'): o_.hide_render = view == 'side'
        elif o_.name.split('.')[0] in ('iris', 'pupil', 'glint', 'lid2', 'crease', 'lip', 'mouth', 'earfront', 'nose') or o_.data and getattr(o_.data, 'materials', None) and o_.name.startswith('eye'):
            o_.hide_render = view == 'side'
    for m in bpy.data.materials:
        if m.use_nodes and 'neckshade' in m.node_tree.nodes: m.node_tree.nodes['neckshade'].inputs['To Max'].default_value = 0.0 if view == 'side' else 1.0
    for m in bpy.data.materials:
        for n_ in (m.node_tree.nodes if m.use_nodes else []):
            if n_.name.startswith('noseshade'):
                n_.inputs['To Max'].default_value = SHADE[(m.name, n_.name)] if view == 'front' else 0.0
    for m in bpy.data.materials:
        if m.use_nodes and 'paint' in m.node_tree.nodes: m.node_tree.nodes['paint'].inputs[1].default_value = 1.0 if view == 'front' else 0.0
    if view == 'front':
        for o_ in bpy.data.objects:
            if o_.name.split('.')[0] in ('front_sclera', 'front_iris', 'front_pupil', 'front_glint', 'front_lid', 'front_lolid', 'front_fold', 'front_brow', 'front_temple', 'lip', 'mouth', 'nose'):
                o_.hide_render = True
    if view == 'front': shape_front(); soften_front()
    sc.render.filepath = f'{OUT}/{view}.png'
    bpy.ops.render.render(write_still=True)
