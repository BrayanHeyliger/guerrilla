# Builds assets/plaza/pier.glb, the La Plaza set: a wooden amusement pier over the sea.
#   blender -b -P tools/plaza_model.py
# Coordinates below are the GAME's (x right, y up, z toward the camera start); B() turns them into Blender's.
# Soft contact shade and a low evening sun are baked into the vertex colours, so the phone pays nothing for them.
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

random.seed(7)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAU = math.tau
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def lin(c):
    c = c.lstrip('#')
    f = lambda v: (v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(f(int(c[i:i + 2], 16) / 255) for i in (0, 2, 4))

WOOD = ['#c98f55', '#bb8049', '#d49b61', '#c28852', '#b57a45']
WHITE, CREAM, RED, YELLOW, BLUE, TEAL, CORAL, PURPLE, NAVY, PINK = '#fbf6ea', '#f6e4c0', '#d9433f', '#ffc23d', '#2477c9', '#149c8c', '#ff7a5f', '#7458c9', '#1c3553', '#ff6a9e'
DARKWOOD, PILE, SAND, STONE, WATER, GLASS = '#80522f', '#5a3c28', '#eccf93', '#efe6d2', '#35bfe8', '#2b4d6e'
PARTY = [RED, YELLOW, BLUE, TEAL, PINK, PURPLE]

groups = {}                                      # name -> (verts, faces, colors per face, smooth per face)
def G(name):
    return groups.setdefault(name, ([], [], [], []))

def B(x, y, z):
    return Vector((x, -z, y))

def emit(bm, color, group, smooth=False):
    V, F, C, S = G(group)
    base = len(V)
    bm.verts.index_update()
    V.extend([v.co.copy() for v in bm.verts])
    col = lin(color)
    for f in bm.faces:
        F.append([base + v.index for v in f.verts]); C.append(col); S.append(smooth)
    bm.free()

def place(bm, x, y, z, ry=0.0, rx=0.0, rz=0.0):
    # rotations are about the game's axes: ry around up, rx around right, rz around the depth axis
    M = Matrix.Translation(B(x, y, z)) @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(-rz, 4, 'Y')
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)

def box(w, h, d, color, x, y, z, ry=0.0, bev=0.05, group='static', rx=0.0, rz=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    b = min(bev, min(w, h, d) * 0.3)
    if b > 0.008:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=1, affect='EDGES', profile=0.5)
    place(bm, x, y, z, ry, rx, rz)
    emit(bm, color, group)

def cyl(r1, r2, h, color, x, y, z, seg=14, group='static', smooth=True, caps=True, rx=0.0, rz=0.0, ry=0.0):
    bm = bmesh.new()                              # r1 = top radius, r2 = bottom radius
    bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r2, radius2=r1, depth=h)
    place(bm, x, y, z, ry, rx, rz)
    emit(bm, color, group, smooth)

def ball(r, color, x, y, z, group='static', sx=1, sy=1, sz=1, sub=2):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    bmesh.ops.scale(bm, vec=(sx, sz, sy), verts=bm.verts)
    place(bm, x, y, z)
    emit(bm, color, group, True)

def beam(a, b, r, color, group='static', seg=6):
    a, b = B(*a), B(*b)
    d = b - a
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=d.length)
    M = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    emit(bm, color, group, True)

def quad(pts, color, group='static'):
    V, F, C, S = G(group)
    base = len(V)
    V.extend([B(*p) for p in pts])
    F.append(list(range(base, base + len(pts)))); C.append(lin(color)); S.append(False)

def roof(x, y, z, r, h, a, b, seg=16, group='static'):
    """striped cone roof with a scalloped edge"""
    for i in range(seg):
        t0, t1 = i / seg * TAU, (i + 1) / seg * TAU
        p0 = (x + math.sin(t0) * r, y, z + math.cos(t0) * r); p1 = (x + math.sin(t1) * r, y, z + math.cos(t1) * r)
        col = a if i % 2 else b
        mid = lambda t, k: (x + math.sin(t) * r * k, y + h * (1 - k) * 0.8, z + math.cos(t) * r * k)
        quad([p0, p1, mid(t1, 0.55), mid(t0, 0.55)], col, group)
        quad([mid(t0, 0.55), mid(t1, 0.55), (x, y + h, z)], col, group)
        tm = (t0 + t1) / 2
        quad([p0, (x + math.sin(tm) * r * 1.01, y - r * 0.09, z + math.cos(tm) * r * 1.01), p1], col, group)
    ball(r * 0.06, YELLOW, x, y + h + r * 0.03, z, group)

# ------------------------------------------------------------------ the pier deck, its edge and legs
X0, X1, Z0, Z1 = -28.0, 28.0, -30.0, 26.0
def deck():
    step = 0.8
    nz = int((Z1 - Z0) / step)
    for i in range(nz):
        z, x, k = Z0 + i * step, X0, i * 7
        off = (i * 1.37) % 3.0
        first = True
        while x < X1 - 1e-6:
            length = (off + 0.8) if first else 2.4 + ((k * 89) % 3) * 0.8
            first = False
            end = min(X1, x + length)
            col = WOOD[(k * 3 + i) % len(WOOD)]
            cx = x
            while cx < end - 1e-6:                       # ~0.8 m cells so the baked shade has somewhere to live
                nx = min(end, cx + 0.8)
                g = 0.012 if cx == x else 0.0
                quad([(cx + g, 0, z + step - 0.025), (nx, 0, z + step - 0.025), (nx, 0, z), (cx + g, 0, z)], col)
                cx = nx
            x, k = end, k + 1
    quad([(X0, -0.03, Z1), (X1, -0.03, Z1), (X1, -0.03, Z0), (X0, -0.03, Z0)], '#6a4429')      # seen through the gaps
    for x, w, d, z in [(0, X1 - X0 + 0.5, 0.35, Z0), (0, X1 - X0 + 0.5, 0.35, Z1)]:
        box(w, 0.55, d, DARKWOOD, x, -0.3, z, bev=0.08)
    for x in (X0, X1):
        box(0.35, 0.55, Z1 - Z0, DARKWOOD, x, -0.3, (Z0 + Z1) / 2, bev=0.08)
    for x in [X0 + 0.6 + i * 6.85 for i in range(9)]:
        for z in [Z0 + 0.6 + j * 6.85 for j in range(9)]:
            if x in (X0 + 0.6,) or abs(x - (X1 - 0.6)) < 1 or z < Z0 + 1 or z > Z1 - 2:
                cyl(0.34, 0.38, 6.0, PILE, x, -3.3, z, 8)
                cyl(0.4, 0.4, 0.5, '#3f7d6a', x, -3.9, z, 8)

def railing():
    def run(ax, az, bx, bz):
        d = math.hypot(bx - ax, bz - az); n = int(d / 1.9)
        ry = -math.atan2(bz - az, bx - ax)
        for i in range(n + 1):
            x, z = ax + (bx - ax) * i / n, az + (bz - az) * i / n
            box(0.18, 1.15, 0.18, WHITE, x, 0.57, z, ry, 0.03)
            ball(0.11, BLUE, x, 1.22, z, sub=1)
        for y, h in [(1.02, 0.13), (0.62, 0.08), (0.28, 0.08)]:
            box(d, h, 0.11, WHITE, (ax + bx) / 2, y, (az + bz) / 2, ry, 0.02)
    m = 0.7
    run(X0 + m, Z0 + m, X1 - m, Z0 + m); run(X0 + m, Z0 + m, X0 + m, Z1 - m); run(X1 - m, Z0 + m, X1 - m, Z1 - m)
    run(X0 + m, Z1 - m, -5.0, Z1 - m); run(5.0, Z1 - m, X1 - m, Z1 - m)

def lamp(x, z):
    cyl(0.2, 0.26, 0.35, NAVY, x, 0.18, z, 10)
    cyl(0.07, 0.1, 3.9, NAVY, x, 2.1, z, 8)
    for s in (-1, 1):
        beam((x, 3.75, z), (x + s * 0.55, 4.1, z), 0.035, NAVY)
        cyl(0.2, 0.06, 0.1, NAVY, x + s * 0.55, 4.45, z, 10)
        ball(0.19, '#ffe6a3', x + s * 0.55, 4.24, z, group='glow', sy=1.15, sub=2)
    ball(0.11, YELLOW, x, 4.15, z, sub=1)

# ------------------------------------------------------------------ buildings
def stall(x, z, color):
    ry = math.atan2(-x, -z)
    def at(lx, lz): return (x + math.cos(ry) * lx + math.sin(ry) * lz, z - math.sin(ry) * lx + math.cos(ry) * lz)
    def bx(w, h, d, c, lx, y, lz, bev=0.05): px, pz = at(lx, lz); box(w, h, d, c, px, y, pz, ry, bev)
    bx(3.2, 1.0, 0.6, color, 0, 0.5, 0.7, 0.08)
    for i in range(6): bx(0.22, 0.86, 0.04, CREAM, -1.3 + i * 0.52, 0.5, 1.02, 0.02)
    bx(3.5, 0.13, 0.9, DARKWOOD, 0, 1.08, 0.75, 0.05)
    bx(3.2, 2.5, 0.16, NAVY, 0, 1.25, -0.8)
    for lx, lz in [(-1.55, 0.95), (1.55, 0.95), (-1.55, -0.8), (1.55, -0.8)]:
        px, pz = at(lx, lz); cyl(0.08, 0.08, 2.8, WHITE, px, 1.4, pz, 8)
    for sy in (1.45, 2.05):
        bx(3.0, 0.07, 0.34, DARKWOOD, 0, sy - 0.22, -0.56)
        for i in range(6):
            px, pz = at(-1.25 + i * 0.5, -0.55); ball(0.2, PARTY[(i + int(sy)) % 6], px, sy, pz, sub=2)
    roof(x, 2.8, z, 2.6, 1.25, color, WHITE)
    box(1.1, 0.5, 0.8, DARKWOOD, *((lambda p: (p[0], 0.25, p[1]))(at(2.3, 0.2))), ry, 0.06)

def house(x, z, w, d, h, body, trim, awn, ry):
    def at(lx, lz): return (x + math.cos(ry) * lx + math.sin(ry) * lz, z - math.sin(ry) * lx + math.cos(ry) * lz)
    def bx(ww, hh, dd, c, lx, y, lz, bev=0.05, rx=0.0): px, pz = at(lx, lz); box(ww, hh, dd, c, px, y, pz, ry, bev, rx=rx)
    bx(w, h, d, body, 0, h / 2, 0, 0.12)
    for i in range(int(w / 0.45)): bx(0.05, h - 0.5, 0.04, trim, -w / 2 + 0.3 + i * 0.45, h / 2, d / 2 + 0.01, 0.0)
    bx(w + 0.4, 0.28, d + 0.4, trim, 0, h + 0.1, 0, 0.07)
    bx(w * 0.6, 0.9, 0.25, awn, 0, h + 0.65, d / 2 - 0.1, 0.1)
    n = int(w / 1.7)
    for i in range(n):
        lx = -w / 2 + (i + 0.5) * w / n
        if i == n // 2:
            bx(1.15, 2.05, 0.1, trim, lx, 1.02, d / 2 + 0.03); bx(0.95, 1.9, 0.1, DARKWOOD, lx, 0.95, d / 2 + 0.07)
        else:
            bx(1.2, 1.25, 0.1, trim, lx, 1.45, d / 2 + 0.03)
            px, pz = at(lx, d / 2 + 0.09); box(1.0, 1.05, 0.05, '#ffd58a', px, 1.45, pz, ry, 0.02, group='glow')
            bx(0.06, 1.05, 0.06, trim, lx, 1.45, d / 2 + 0.13, 0.0); bx(1.3, 0.16, 0.3, trim, lx, 0.78, d / 2 + 0.12)
    stripes = int(w / 0.5)
    for i in range(stripes):
        bx(w / stripes - 0.01, 0.08, 1.35, awn if i % 2 else WHITE, -w / 2 + (i + 0.5) * w / stripes, 2.62, d / 2 + 0.6, 0.01, rx=0.3)
        bx(w / stripes - 0.06, 0.2, 0.05, awn if i % 2 else WHITE, -w / 2 + (i + 0.5) * w / stripes, 2.3, d / 2 + 1.25, 0.04)

def pavilion(x, z):                                # open carousel house
    R = 5.3
    for i in range(8):
        a = (i + 0.5) / 8 * TAU; px, pz = x + math.sin(a) * R, z + math.cos(a) * R
        cyl(0.17, 0.2, 4.6, CREAM, px, 2.3, pz, 10); box(0.55, 0.3, 0.55, TEAL, px, 0.15, pz, a); box(0.5, 0.2, 0.5, TEAL, px, 4.55, pz, a)
        a2 = (i + 1.5) / 8 * TAU; qx, qz = x + math.sin(a2) * R, z + math.cos(a2) * R
        beam((px, 4.7, pz), (qx, 4.7, qz), 0.14, TEAL)
        for k in range(1, 6):
            t = k / 6; ball(0.1, '#fff0ae', px + (qx - px) * t, 4.5 - math.sin(t * math.pi) * 0.3, pz + (qz - pz) * t, group='glow', sub=1)
    roof(x, 4.8, z, 6.2, 1.9, RED, CREAM, 16)
    cyl(1.5, 1.5, 0.8, CREAM, x, 6.55, z, 8, smooth=False); roof(x, 6.95, z, 2.0, 1.2, RED, CREAM, 16)
    cyl(0.04, 0.04, 1.0, NAVY, x, 8.6, z, 6); quad([(x, 9.1, z), (x + 0.9, 8.9, z), (x, 8.7, z)], YELLOW)

def carousel_parts(x, z):
    cyl(4.3, 4.5, 0.4, NAVY, x, 0.2, z, 40); cyl(4.15, 4.15, 0.46, YELLOW, x, 0.21, z, 40)
    # spinning part, modelled about the origin
    cyl(0.7, 0.7, 4.2, CREAM, 0, 2.5, 0, 12, 'spin')
    for i in range(12):
        a = i / 12 * TAU
        box(0.3, 1.1, 0.04, '#9fd8f0' if i % 2 else PINK, math.sin(a) * 0.72, 2.6, math.cos(a) * 0.72, a, 0.0, 'spin')
    cyl(3.8, 3.8, 0.2, RED, 0, 4.35, 0, 24, 'spin', smooth=False)
    for i in range(6):
        a = i / 6 * TAU; px, pz = math.sin(a) * 3.0, math.cos(a) * 3.0
        cyl(0.04, 0.04, 3.7, YELLOW, px, 2.4, pz, 8, 'spin')
    # one sea horse to ride, in its own group (cloned six times in the game)
    col = TEAL
    ball(0.42, col, 0, 1.15, 0, 'ride', sx=1.45, sy=0.9, sz=0.8)
    for k in range(5): ball(0.24 - k * 0.02, col, 0.45 + k * 0.07, 1.35 + k * 0.14, 0, 'ride')
    ball(0.25, col, 0.85, 2.0, 0, 'ride', sx=1.3, sy=0.9, sz=0.85); cyl(0.07, 0.12, 0.4, col, 1.17, 1.88, 0, 8, 'ride', rz=math.radians(105))
    for s in (-1, 1): ball(0.055, NAVY, 0.98, 2.07, s * 0.2, 'ride', sub=1)
    for k in range(5): ball(0.1, PINK, 0.35 + k * 0.1, 1.62 + k * 0.13, 0, 'ride', sub=1)
    box(0.55, 0.14, 0.62, RED, -0.05, 1.5, 0, 0, 0.05, 'ride')
    for k in range(7):
        a = k * 0.62; ball(0.2 - k * 0.02, col, -0.62 - math.sin(a) * 0.26, 0.98 - (1 - math.cos(a)) * 0.3, 0, 'ride', sub=1)

def wheel(x, z):
    cy, rad, face = 8.8, 6.6, math.atan2(-x, -z)
    def at(lx, lz): return (x + math.cos(face) * lx + math.sin(face) * lz, z - math.sin(face) * lx + math.cos(face) * lz)
    for s in (-1.25, 1.25):
        for d in (-1, 1):
            p, q = at(d * 3.6, s), at(0, s)
            beam((p[0], 0.2, p[1]), (q[0], cy, q[1]), 0.2, WHITE, seg=8)
        beam((at(-1.9, s)[0], 3.9, at(-1.9, s)[1]), (at(1.9, s)[0], 3.9, at(1.9, s)[1]), 0.1, WHITE)
    beam((at(0, -1.4)[0], cy, at(0, -1.4)[1]), (at(0, 1.4)[0], cy, at(0, 1.4)[1]), 0.32, NAVY, seg=14)
    box(8.6, 0.35, 3.6, PURPLE, x, 0.17, z, face, 0.1)
    for i in range(8):
        p = at(-4.0 + i * 1.15, 1.83); ball(0.1, '#fff0ae', p[0], 0.2, p[1], group='glow', sub=1)
    for s in (-0.75, 0.75):
        for r, tube, col, n in [(rad, 0.14, RED, 48), (rad * 0.94, 0.06, WHITE, 48), (rad * 0.55, 0.08, YELLOW, 32)]:
            for i in range(n):
                a, b = i / n * TAU, (i + 1) / n * TAU
                beam((math.cos(a) * r, math.sin(a) * r, s), (math.cos(b) * r, math.sin(b) * r, s), tube, col, 'wheel', 6)
        for i in range(12):
            a = i / 12 * TAU
            beam((0, 0, s), (math.cos(a) * rad, math.sin(a) * rad, s), 0.055, WHITE, 'wheel', 5)
        ball(0.6, YELLOW, 0, 0, s * 1.2, 'wheel', sz=0.5)
    for i in range(12):
        a = i / 12 * TAU
        beam((math.cos(a) * rad, math.sin(a) * rad, -0.75), (math.cos(a) * rad, math.sin(a) * rad, 0.75), 0.07, NAVY, 'wheel')
    for i in range(48):
        a = i / 48 * TAU
        ball(0.12, ['#fff6a8', '#ff9fb4', '#9fe4ff'][i % 3], math.cos(a) * rad, math.sin(a) * rad, 0.93, 'wheelglow', sub=1)
    # gondola (hangs from its origin); cloned twelve times
    cyl(0.05, 0.05, 0.7, NAVY, 0, -0.35, 0, 6, 'car')
    roof(0, -0.98, 0, 0.85, 0.42, WHITE, '#d7ecff', 12, 'car')
    for i in range(4):
        a = i / 4 * TAU + 0.78; cyl(0.03, 0.03, 0.75, NAVY, math.sin(a) * 0.6, -1.3, math.cos(a) * 0.6, 5, 'car')
    cyl(0.75, 0.58, 0.55, CORAL, 0, -1.85, 0, 12, 'car', smooth=False)
    cyl(0.79, 0.79, 0.1, WHITE, 0, -1.56, 0, 12, 'car', smooth=False)

def coaster():
    def pt(t):
        a = t * TAU
        x = 22.0 + 12.0 * math.cos(a) + 2.0 * math.cos(3 * a)
        z = -33.0 + 6.0 * math.sin(a)
        y = 4.6 + 2.6 * math.sin(2 * a) + 1.2 * math.sin(5 * a)
        return Vector((x, y, z))
    n = 120
    for i in range(n):
        a, b = pt(i / n), pt((i + 1) / n)
        d = (b - a); side = Vector((-d.z, 0, d.x)).normalized() * 0.45
        for s in (-1, 1): beam(tuple(a + side * s), tuple(b + side * s), 0.11, YELLOW, seg=5)
        if i % 2 == 0: beam(tuple(a + side), tuple(a - side), 0.06, NAVY, seg=4)
        if i % 5 == 0:
            beam((a.x, -5, a.z), (a.x, a.y - 0.1, a.z), 0.13, RED, seg=6)
            if a.y > 3: beam((a.x, 0, a.z), (pt((i + 5) / n).x, a.y - 0.4, pt((i + 5) / n).z), 0.05, RED, seg=4)

def lighthouse(x, z):
    cyl(2.1, 2.3, 0.45, STONE, x, 0.22, z, 20)
    for k in range(6):
        cyl(1.7 - 0.14 * (k + 1), 1.7 - 0.14 * k, 1.35, RED if k % 2 else WHITE, x, 1.1 + k * 1.35, z, 20)
    cyl(1.4, 1.4, 0.22, NAVY, x, 8.6, z, 20)
    for i in range(12):
        a = i / 12 * TAU; cyl(0.035, 0.035, 0.5, NAVY, x + math.sin(a) * 1.3, 8.95, z + math.cos(a) * 1.3, 5)
    cyl(0.72, 0.72, 1.0, '#ffe98a', x, 9.2, z, 12, 'glow'); roof(x, 9.7, z, 1.15, 1.0, RED, '#b83330', 12)
    box(1.15, 1.85, 0.25, DARKWOOD, x, 1.35, z + 1.66, 0, 0.1)
    for y in (3.5, 6.0): box(0.5, 0.65, 0.2, GLASS, x, y, z + 1.55 - y * 0.085, 0, 0.1)

def fountain():
    cyl(3.0, 3.15, 0.55, STONE, 0, 0.27, 0, 40, smooth=False); cyl(3.12, 3.12, 0.12, WHITE, 0, 0.56, 0, 40, smooth=False)
    cyl(2.75, 2.75, 0.08, WATER, 0, 0.62, 0, 40, smooth=False)
    cyl(0.35, 0.5, 1.8, STONE, 0, 1.4, 0, 12); cyl(1.35, 0.5, 0.35, STONE, 0, 2.3, 0, 28); cyl(1.2, 1.2, 0.06, WATER, 0, 2.5, 0, 28)
    cyl(0.13, 0.13, 0.9, STONE, 0, 2.9, 0, 10); ball(0.45, '#4fd0f2', 0, 3.55, 0, sub=3); cyl(0.0, 0.37, 0.75, '#4fd0f2', 0, 4.12, 0, 16)
    for i in range(12):
        a = i / 12 * TAU; ball(0.16, BLUE if i % 2 else TEAL, math.sin(a) * 3.1, 0.34, math.cos(a) * 3.1, sub=2)

def arch(z=-9.0):
    for s in (-1, 1):
        x = s * 4.6
        box(1.0, 0.7, 1.0, TEAL, x, 0.35, z, 0, 0.12); cyl(0.3, 0.36, 4.4, CREAM, x, 2.9, z, 14)
        for k in range(3): cyl(0.4, 0.4, 0.14, TEAL, x, 1.5 + k * 1.4, z, 14)
        ball(0.48, YELLOW, x, 5.35, z, sub=3)
    n = 30
    for i in range(n):
        a, b = math.pi * i / n, math.pi * (i + 1) / n
        for dy, r, col in [(0.0, 0.2, BLUE), (0.55, 0.16, '#57c4ee')]:
            beam((-4.6 * math.cos(a), 4.7 + dy + math.sin(a) * 1.7, z), (-4.6 * math.cos(b), 4.7 + dy + math.sin(b) * 1.7, z), r, col, seg=8)
        if i % 2 == 0: ball(0.13, '#fff0ae', -4.6 * math.cos(a), 4.98 + math.sin(a) * 1.7, z + 0.15, group='glow', sub=1)

def bench(x, z, a):
    for k in range(3): box(1.8, 0.09, 0.16, DARKWOOD, x - math.sin(a) * (k * 0.18 - 0.18), 0.5, z - math.cos(a) * (k * 0.18 - 0.18), a, 0.02)
    for k in range(2): box(1.8, 0.16, 0.07, DARKWOOD, x + math.sin(a) * 0.3, 0.75 + k * 0.22, z + math.cos(a) * 0.3, a, 0.02)
    for s in (-0.75, 0.75): box(0.1, 0.55, 0.55, NAVY, x + math.cos(a) * s, 0.27, z - math.sin(a) * s, a, 0.03)

def planter(x, z, palm=True):
    cyl(0.62, 0.48, 0.65, CORAL, x, 0.33, z, 10, smooth=False); cyl(0.68, 0.68, 0.1, CREAM, x, 0.68, z, 10, smooth=False)
    if palm: palm_tree(x, z, 0.62, 0.65)
    else:
        for i in range(7):
            a = i * 2.4; ball(0.26, '#3f9e52', x + math.sin(a) * 0.3, 0.82 + (i % 3) * 0.09, z + math.cos(a) * 0.3, sub=1)
            ball(0.09, PARTY[i % 6], x + math.sin(a) * 0.42, 1.05 + (i % 2) * 0.1, z + math.cos(a) * 0.42, sub=1)

def palm_tree(x, z, s=1.0, base=0.0):
    lean = random.uniform(-0.12, 0.12)
    top = None
    for k in range(9):
        y = base + (k + 0.5) * 0.56 * s
        cx = x + lean * k * k * 0.09 * s
        cyl((0.19 - k * 0.011) * s, (0.24 - k * 0.011) * s, 0.58 * s, '#8d6238' if k % 2 else '#7a532f', cx, y, z, 8)
        top = (cx, y + 0.3 * s, z)
    for k in range(9):
        a = k / 9 * TAU + random.uniform(-0.2, 0.2)
        dx, dz = math.sin(a), math.cos(a); sx, sz = math.cos(a), -math.sin(a)
        prev = None
        for i in range(6):
            t = i / 5
            r = 2.7 * t * s; y = top[1] + (math.sin(t * math.pi * 0.85) * 0.75 - t * t * 0.55) * s
            wd = max(0.02, math.sin(min(1, t * 0.92 + 0.05) * math.pi) * 0.45) * s
            row = [(top[0] + dx * r + sx * wd, y - 0.12 * s * t, top[2] + dz * r + sz * wd), (top[0] + dx * r, y, top[2] + dz * r), (top[0] + dx * r - sx * wd, y - 0.12 * s * t, top[2] + dz * r - sz * wd)]
            if prev:
                col = '#2f9a48' if k % 2 else '#45b556'
                quad([prev[0], row[0], row[1], prev[1]], col); quad([prev[1], row[1], row[2], prev[2]], col)
            prev = row
    for i in range(3): ball(0.15 * s, '#8a5a2b', top[0] + math.sin(i * 2.1) * 0.22 * s, top[1] - 0.12 * s, top[2] + math.cos(i * 2.1) * 0.22 * s, sub=1)

def beach():
    y = -3.2
    quad([(-60, y, 75), (60, y, 75), (60, y + 0.9, 30), (-60, y + 0.9, 30)], SAND)
    quad([(-60, y + 0.9, 30), (60, y + 0.9, 30), (60, y - 0.8, 17), (-60, y - 0.8, 17)], '#d9b97c')
    for i in range(26):
        x, z = -50 + i * 4.0 + random.uniform(-1, 1), random.uniform(32, 46)
        col = PARTY[i % 6]; h = y + 0.9 - (z - 30) * 0.02
        if abs(x) < 6: continue
        cyl(0.05, 0.05, 2.1, WHITE, x, h + 1.05, z, 6)
        roof(x, h + 1.9, z, 1.4, 0.55, col, WHITE, 10)
        box(0.8, 0.05, 1.7, PARTY[(i + 3) % 6], x + 1.4, h + 0.08, z, random.uniform(-0.4, 0.4), 0.0)
    for i in range(12): palm_tree(-52 + i * 9.5 + random.uniform(-2, 2), random.uniform(48, 56), 1.5, y)
    # the shore end: steps down from the pier and a little town behind
    box(9.0, 0.3, 6.0, DARKWOOD, 0, -0.2, 28.8, 0, 0.05)
    for i in range(16):
        x = -56 + i * 7.5 + random.uniform(-1, 1); h = random.uniform(4, 8)
        col = ['#f4d8b0', '#f0a98a', '#bfe0d8', '#f7e7c8', '#c9c2e8'][i % 5]
        box(5.5, h, 5, col, x, y + h / 2, 66, 0, 0.15); box(6.0, 0.35, 5.5, '#b4553f', x, y + h + 0.1, 66, 0, 0.08)
        for r in range(int(h / 1.6)):
            for c in range(3): box(0.8, 0.9, 0.1, GLASS, x - 1.6 + c * 1.6, y + 1.2 + r * 1.6, 63.45, 0, 0.02)

def props():
    for x, z, r, a in [(-3.6, 9, 0.32, RED), (6.2, 9.4, 0.26, BLUE), (-9, -1.5, 0.3, TEAL), (8.4, -5, 0.34, PINK)]:
        ball(r, WHITE, x, r, z, sub=3)
        for i in range(3):
            t = i / 3 * TAU; ball(r * 0.6, a, x + math.sin(t) * r * 0.5, r * 1.2, z + math.cos(t) * r * 0.5, sub=2)
    for x, z in [(-24.5, -20), (-24.5, -18.4), (-23, -20.3), (24.6, 18), (23.3, 19)]:
        cyl(0.55, 0.55, 1.2, '#a8683a', x, 0.6, z, 12); cyl(0.58, 0.58, 0.1, NAVY, x, 0.35, z, 12); cyl(0.58, 0.58, 0.1, NAVY, x, 0.9, z, 12)
    for x, z in [(-27, -26), (27, -24), (-27, 12)]:          # fishing rods at the sea end
        beam((x, 1.0, z), (x * 1.08, 2.6, z), 0.035, DARKWOOD); beam((x * 1.08, 2.6, z), (x * 1.09, -3.5, z), 0.008, WHITE, seg=3)
    # life rings on the rail
    for x, z in [(-12, -29.2), (6, -29.2), (-27.1, 4), (27.1, -4)]:
        along_x = abs(z) > 29
        for i in range(12):
            a, b = i / 12 * TAU, (i + 1) / 12 * TAU
            pa = (x + (math.cos(a) * 0.42 if along_x else 0), 0.72 + math.sin(a) * 0.42, z + (0.14 if along_x else math.cos(a) * 0.42))
            pb = (x + (math.cos(b) * 0.42 if along_x else 0), 0.72 + math.sin(b) * 0.42, z + (0.14 if along_x else math.cos(b) * 0.42))
            beam(pa, pb, 0.11, RED if (i // 3) % 2 else WHITE, seg=8)

def paint():                                     # tiled ring round the fountain and paths to each stand
    def strip(a, r0, r1, half, col, y, n):
        sx, sz = math.cos(a), -math.sin(a)
        for i in range(n):
            u, v = r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n
            p = lambda r, s: (math.sin(a) * r + sx * s, y, math.cos(a) * r + sz * s)
            quad([p(u, -half), p(v, -half), p(v, half), p(u, half)], col)
    for i in range(32):
        a, b = i / 32 * TAU, (i + 1) / 32 * TAU
        for j, (r0, r1) in enumerate([(3.3, 4.5), (4.5, 5.7), (5.7, 6.9)]):
            quad([(math.sin(a) * r0, 0.012, math.cos(a) * r0), (math.sin(a) * r1, 0.012, math.cos(a) * r1), (math.sin(b) * r1, 0.012, math.cos(b) * r1), (math.sin(b) * r0, 0.012, math.cos(b) * r0)], '#2b86c8' if i % 2 else CREAM)
        quad([(math.sin(a) * 6.9, 0.016, math.cos(a) * 6.9), (math.sin(a) * 7.3, 0.016, math.cos(a) * 7.3), (math.sin(b) * 7.3, 0.016, math.cos(b) * 7.3), (math.sin(b) * 6.9, 0.016, math.cos(b) * 6.9)], YELLOW)
    for x, z in [(0, -20), (-12, 3), (12, 3), (10.1, 13), (-11, 14), (0, 25)]:
        d, a = math.hypot(x, z), math.atan2(x, z)
        strip(a, 7.3, d, 1.25, SAND, 0.008, int(d - 7))
        for s in (-1, 1):
            sx, sz = math.cos(a) * 1.33 * s, -math.sin(a) * 1.33 * s
            box(0.14, 0.02, d - 7.3, WHITE, math.sin(a) * (7.3 + d) / 2 + sx, 0.012, math.cos(a) * (7.3 + d) / 2 + sz, a, 0.0)

def build():
    deck(); paint(); railing(); beach(); props()
    fountain(); lighthouse(0, -23); arch()
    stall(-12, 3, RED); stall(12, 3, TEAL); stall(-8, -16.5, YELLOW); stall(18, 12, PINK)
    for i in range(4):                             # shooting gallery
        x, z = 7.6 + i * 1.7, 11.4 - i * 0.2
        cyl(0.07, 0.07, 1.3, DARKWOOD, x, 0.65, z, 8)
        for k, (r, c) in enumerate([(0.62, RED), (0.42, WHITE), (0.2, RED)]):
            cyl(r, r, 0.08 + k * 0.03, c, x, 1.75, z, 20, smooth=False, rx=math.pi / 2)
    for x in (-13.4, -8.6):                        # the way into the battles
        cyl(0.34, 0.4, 4.8, PURPLE, x, 2.4, 14, 14); ball(0.45, YELLOW, x, 5.55, 14)
    box(5.9, 0.6, 0.6, YELLOW, -11, 5.0, 14, 0, 0.18); cyl(2.2, 2.2, 0.06, WATER, -11, 0.035, 14, 32, smooth=False)
    house(-23.5, 8, 7, 4.5, 3.6, '#f6c9a8', WHITE, RED, math.pi / 2)
    house(-23.5, -2, 8, 4.5, 4.2, '#a9ddd4', WHITE, TEAL, math.pi / 2)
    house(23.5, 6, 8, 4.5, 3.8, '#f7e3a1', WHITE, BLUE, -math.pi / 2)
    house(21.5, -19.5, 6, 4.5, 3.6, '#d8c6f2', WHITE, PURPLE, -0.6)
    house(-6.5, -25, 6, 3.6, 3.2, '#ffd0c2', WHITE, CORAL, 0.15)
    pavilion(14.5, -8); carousel_parts(14.5, -8); wheel(-15, -13); coaster()
    for x in (-26.4, 26.4):
        for z in (-26, -17, -8, 1, 10, 19): lamp(x, z)
    for x in (-18, -8, 8, 18): lamp(x, -28.2)
    for x, z in [(-7, -6), (7, -6), (-7, 8), (7, 8)]:
        cyl(0.09, 0.11, 5.8, DARKWOOD, x, 2.9, z, 8); ball(0.18, YELLOW, x, 5.85, z)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2; bench(math.sin(a) * 5.4, math.cos(a) * 5.4, a)
    for x, z in [(-20, 17), (20, 20), (-4.6, 19), (4.6, 19), (-19, -24), (10, -24)]: planter(x, z)
    for x, z in [(-17, 4), (17, 3), (-6.2, -9.6), (6.2, -9.6), (-14.5, 9)]: planter(x, z, palm=False)

build()

# ------------------------------------------------------------------ meshes, baked shade, export
objs = {}
for name, (V, F, C, S) in groups.items():
    me = bpy.data.meshes.new(name)
    me.from_pydata(V, [], F)
    me.polygons.foreach_set('use_smooth', S)
    col = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    data, i = col.data, 0
    for p, c in zip(me.polygons, C):
        for _ in p.loop_indices:
            data[i].color = (c[0], c[1], c[2], 1); i += 1
    me.color_attributes.active_color_index = 0
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    objs[name] = ob
    print(name, len(me.vertices), 'verts', len(me.polygons), 'faces')

from mathutils.bvhtree import BVHTree
SUN = B(-0.55, 0.6, 0.45).normalized()           # direction TO the low sun, same as the game's light

# Shade by ray casting against the still parts: how boxed in each corner is, and whether the sun reaches it.
me = objs['static'].data
verts = [v.co.copy() for v in me.vertices]
tree = BVHTree.FromPolygons(verts, [list(p.vertices) for p in me.polygons])
DIRS = []
for i in range(20):                              # even, cosine-weighted hemisphere
    u = (i + 0.5) / 20; r = math.sqrt(u); t = i * 2.39996
    DIRS.append(Vector((r * math.cos(t), r * math.sin(t), math.sqrt(1 - u))))
data = me.color_attributes['Col'].data
base = [0.0] * (len(me.loops) * 4)
data.foreach_get('color', base)
cache, total, li = {}, 0.0, 0
for poly in me.polygons:
    n = poly.normal
    if n.length < 0.5: n = Vector((0, 0, 1))
    c = poly.center
    q = n.to_track_quat('Z', 'Y')
    for vi in me.polygons[poly.index].vertices:
        p = verts[vi].lerp(c, 0.04) + n * 0.02   # just inside the face, just off it
        key = (round(p.x, 1), round(p.y, 1), round(p.z, 1), round(n.x, 1), round(n.y, 1), round(n.z, 1))
        f = cache.get(key)
        if f is None:
            occ = 0.0
            for d in DIRS:
                hit = tree.ray_cast(p, q @ d, 2.2)
                if hit[0] is not None: occ += 1.0 - 0.6 * hit[3] / 2.2
            a = 1.0 - 0.55 * occ / len(DIRS)
            lit = 1.0 if tree.ray_cast(p, SUN, 60)[0] is None else 0.0
            f = cache[key] = (a * (0.70 + 0.30 * lit), a * (0.66 + 0.34 * lit), a * (0.74 + 0.26 * lit))
        for k in range(3): base[li * 4 + k] *= f[k]
        total += f[0]; li += 1
data.foreach_set('color', base)
print('OK shade mean', total / li, 'rays', len(cache))

os.makedirs(os.path.join(ROOT, 'assets/plaza'), exist_ok=True)
for ob in objs.values():
    ob.data.materials.clear()
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'assets/plaza/pier.glb'), export_format='GLB',
                          export_materials='NONE', export_colors=True, export_texcoords=False, export_normals=True, export_yup=True)
print('OK', os.path.getsize(os.path.join(ROOT, 'assets/plaza/pier.glb')))
