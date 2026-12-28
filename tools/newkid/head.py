# Clean head for the game: one smooth star-shaped surface fitted to the approved front and side outlines, with the
# painting wrapped onto the surface (not projected from the front), so it reads clean from every angle.
# usage: python3 head.py <hair-mesh.json> <face.png> <out.js> [preview-dir]
import sys, json, base64, struct, io, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HAIR_JSON, FACE, OUT = sys.argv[1:4]
CX, CY, CD = 462.0, 320.0, 455.0                                   # head centre, model px (x, py, depth)

# ---- outlines, as (y up, x or z) from the centre -----------------------------------------------------------------
def yz(rows, sign=1): return [(CY - py, (CD - d) * sign) for py, d in rows]
FRONT = yz([(236, 455), (241, 428), (250, 409), (262, 400), (276, 396), (292, 393.2), (306, 391.5), (320, 392.8),
            (332, 393), (344, 392), (356, 391.6), (366, 391.8), (374, 394.5), (380, 401), (384, 414), (384.5, 432), (378, 455)])
BACK = yz([(236, 455), (244, 488), (256, 501), (270, 509), (285, 512), (295, 511.5), (303.4, 510), (317, 505),
           (328.5, 499), (338, 494), (347, 488), (356, 479), (362, 473), (370, 465), (378, 455)], -1)   # traced from the video's side view (sign -1: distance behind)
SIDE = [(CY - py, w) for py, w in [(236, 0), (240, 22), (248, 37), (256, 45.5), (268, 52), (280, 55), (292, 56.4), (304, 56),
        (316, 54), (326, 51), (340, 46.5), (354, 43.5), (362, 39), (370, 33), (377, 24), (382, 13), (384.5, 0)]]   # traced from the video's front view

def radial(poly, el):
    """distance from the centre to the outline along elevation el (poly runs from the crown to the chin)"""
    dy, dz = math.sin(el), math.cos(el)
    best = None
    for (y0, z0), (y1, z1) in zip(poly, poly[1:]):
        ey, ez = y1 - y0, z1 - z0
        den = dy * ez - dz * ey
        if abs(den) < 1e-9: continue
        t = (y0 * ez - z0 * ey) / den
        s = (y0 * dz - z0 * dy) / den
        if t > 0 and -1e-6 <= s <= 1 + 1e-6: best = t if best is None else max(best, t)
    return best

NE = 721
ELS = np.linspace(-math.pi / 2, math.pi / 2, NE)
def profile(poly, sig):
    r = np.array([radial(poly, e) or np.nan for e in ELS])
    ok = ~np.isnan(r); r = np.interp(ELS, ELS[ok], r[ok])
    k = np.exp(-0.5 * (np.arange(-int(3 * sig), int(3 * sig) + 1) / sig) ** 2); k /= k.sum()
    return np.convolve(np.pad(r, len(k) // 2, mode='edge'), k, 'valid')
RF, RB, RS = profile(FRONT, 9), profile(BACK, 9), profile(SIDE, 9)   # outlines as (height, distance)

def smooth01(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def base(az, el):
    """smooth head without features: az 0 = straight ahead, el up. Returns x, y, z (model px from the centre)."""
    c, s = np.cos(az), np.sin(az)
    rf = np.where(c >= 0, np.interp(el, ELS, RF), np.interp(el, ELS, RB)); rs = np.interp(el, ELS, RS)
    n = 2.25 - 0.3 * smooth01(-0.15, -0.75, el)                       # crisper jaw: the lower face is less round
    r = (np.abs(c / rf) ** n + np.abs(s / rs) ** n) ** (-1 / n)
    ce = np.cos(el)
    return r * ce * s, r * np.sin(el), r * ce * c

def surface(az, el):
    x, y, z = base(az, el)
    py = CY - y
    a = np.arctan2(np.sin(az), np.cos(az))
    g = lambda v, m, w: np.exp(-((v - m) / w) ** 2)
    front = smooth01(0.2, 0.8, np.cos(a))
    rad = np.sqrt(x * x + y * y + z * z)
    sculpt = (1.5 * g(py, 337, 7) * g(np.abs(a), 0.78, 0.28)           # cheekbone
              - 0.8 * g(py, 355, 9) * g(np.abs(a), 0.72, 0.28))        # hollow under it
    x, y, z = x * (1 + sculpt / rad), y * (1 + sculpt / rad), z * (1 + sculpt / rad)
    z = z + front * (
        6.4 * g(py, 345.5, 5.2) * g(a, 0, 0.15)                      # nose tip
        + 2.4 * g(py, 336, 9) * g(a, 0, 0.09)                        # bridge
        + 1.3 * g(py, 347.5, 3.4) * g(np.abs(a), 0.15, 0.075)         # nostril wings
        + 2.6 * g(py, 361.5, 3.0) * g(a, 0, 0.24)                    # upper lip
        + 2.1 * g(py, 369, 3.0) * g(a, 0, 0.20)                      # lower lip
        - 1.0 * g(py, 365.2, 1.3) * g(a, 0, 0.26)                    # mouth line
        - 2.6 * g(py, 326.5, 9) * g(np.abs(a), 0.47, 0.22)           # eye sockets
        + 1.3 * g(py, 311, 6) * g(np.abs(a), 0.45, 0.32))            # brow
    return x, y, z

def grid_mesh(P, wrap_dup=True):
    """P: (rows, cols, 3), first and last column coincide. Returns verts, tris, normals."""
    R, C = P.shape[:2]
    V = P.reshape(-1, 3)
    I = []
    for r in range(R - 1):
        for c in range(C - 1):
            a, b, d, e = r * C + c, r * C + c + 1, (r + 1) * C + c, (r + 1) * C + c + 1
            I += [(a, b, e), (a, e, d)]
    I = np.array(I)
    N = np.zeros_like(V)
    fn = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]])
    for k in range(3): np.add.at(N, I[:, k], fn)
    N = N.reshape(R, C, 3)
    seam = N[:, 0] + N[:, -1]; N[:, 0] = seam; N[:, -1] = seam
    if wrap_dup:                                                    # poles: one normal
        for r in (0, R - 1): N[r, :] = N[r].sum(0)
    N = N.reshape(-1, 3); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    return V, I, N

def pack(V, I, N, uv=None):
    # V: (x, y up, z front) from the centre -> stored as model px (px, py, depth), normals in game axes
    P = np.stack([CX + V[:, 0], CY - V[:, 1], CD - V[:, 2]], 1)
    cen = V[I].mean(1); fn = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]])
    if (fn * N[I[:, 0]]).sum() < 0: I = I[:, ::-1]
    d = {'p': base64.b64encode(np.round(P * 32).astype('<i2').tobytes()).decode(),
         'n': base64.b64encode(np.clip(np.round(N * 127), -127, 127).astype('i1').tobytes()).decode(),
         'i': base64.b64encode(I.astype('<u2').tobytes()).decode()}
    if uv is not None: d['u'] = base64.b64encode(np.round(np.clip(uv, 0, 1) * 65535).astype('<u2').tobytes()).decode()
    return d

def outward(V, I, centre=np.zeros(3)):
    fn = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]])
    return ((V[I].mean(1) - centre) * fn).sum()

def finish(P, **kw):
    V, I, N = grid_mesh(P, **kw)
    if outward(V, I, P.reshape(-1, 3).mean(0)) < 0: I = I[:, ::-1]; N = -N
    return V, I, N

# ---- head: more columns and rows on the face ----------------------------------------------------------------------
t = np.linspace(-1, 1, 65)
AZ = math.pi * (0.55 * t + 0.45 * t ** 3)
tr = np.linspace(0, 1, 54)
EL = np.interp(tr, [0, 0.12, 0.66, 1], [-math.pi / 2, -0.95, 0.12, math.pi / 2])
A, E = np.meshgrid(AZ, EL)
X, Y, Z = surface(A, E)
V, I, N = finish(np.stack([X, Y, Z], 2))
U = np.stack([(A / (2 * math.pi) + 0.5).ravel(), ((E + math.pi / 2) / math.pi).ravel()], 1)
meshes = {'head': pack(V, I, N, U)}

# ---- neck: a soft column into the head, flaring into the shoulders ------------------------------------------------
rows = [(360, 447, 472, 18.5), (374, 441.5, 475, 18.5), (388, 440, 479, 19), (396, 441.5, 484, 20.5), (402, 444, 489, 27), (409, 446, 488, 38)]
pys = np.linspace(360, 409, 14)
fz = np.interp(pys, [r[0] for r in rows], [CD - r[1] for r in rows]); bz = np.interp(pys, [r[0] for r in rows], [CD - r[2] for r in rows])
hw = np.interp(pys, [r[0] for r in rows], [r[3] for r in rows])
th = np.linspace(-math.pi, math.pi, 37)
P = np.stack([np.outer(hw, np.sin(th)), np.repeat((CY - pys)[:, None], len(th), 1), (fz + bz)[:, None] / 2 + np.outer((fz - bz) / 2, np.cos(th))], 2)
meshes['neck'] = pack(*finish(P, wrap_dup=False))

# ---- ears: a rim, a bowl and a lobe, angled out from behind the jaw -------------------------------------------------
parts = []
for side in (-1, 1):
    rr = np.linspace(0, 1, 11); th = np.linspace(-math.pi, math.pi, 33)
    R, T = np.meshgrid(rr, th, indexing='ij')
    up = R * np.sin(T) * np.where(np.sin(T) > 0, 17.0, 17.0)
    back = R * np.cos(T) * np.where(np.sin(T) > 0, 17.0, 13.0) + 0.2 * up
    g = lambda v, m, w: np.exp(-((v - m) / w) ** 2)
    front_h = 2.2 + 3.4 * g(R, 0.8, 0.17) - 2.6 * g(R, 0.3, 0.33) - 2.2 * smooth01(0.93, 1.0, R)
    back_h = -3.8 + 3.8 * smooth01(0.72, 1.0, R)
    u_back = np.array([side * 0.8, 0, -0.6]); u_up = np.array([0.0, 1, 0]); nrm = np.array([side * 0.6, 0, 0.8])
    c = np.array([side * 53.0, CY - 338.5, CD - 471.0])
    for h, flip in ((front_h, 1), (back_h, -1)):
        P = c + back[..., None] * u_back + up[..., None] * u_up + h[..., None] * nrm
        V, I, N = grid_mesh(P, wrap_dup=False)
        G = N.reshape(P.shape)                                   # one normal along the join and at the centre
        j = G[:, 0] + G[:, -1]; G[:, 0] = j; G[:, -1] = j; G[0] = G[0].sum(0)
        N = G.reshape(-1, 3); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        if (N * nrm).sum() * flip < 0: N = -N
        fn = np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]])
        if (fn * N[I[:, 0]]).sum() < 0: I = I[:, ::-1]
        parts.append((V, I, N))
off = np.cumsum([0] + [len(p[0]) for p in parts])
meshes['ears'] = pack(np.vstack([p[0] for p in parts]), np.vstack([p[1] + off[k] for k, p in enumerate(parts)]), np.vstack([p[2] for p in parts]))

def shrink_hair(m):
    P = np.frombuffer(base64.b64decode(m['p']), '<i2').reshape(-1, 3).astype(float) / 32
    P[:, 0] = CX + (P[:, 0] - CX) * 0.98
    P[:, 1] = np.where(P[:, 1] < 282, 282 + (P[:, 1] - 282) * 1.02, P[:, 1])
    P[:, 2] = CD + (P[:, 2] - CD) * 0.95
    # sit it exactly where the video's side view has it
    top, d0 = P[:, 1].min(), P[:, 2].min()
    P[:, 1] = 191 + (P[:, 1] - top) * (104 / (P[:, 1].max() - top))
    P[:, 2] = 348.5 + (P[:, 2] - d0) * (186.5 / (P[:, 2].max() - d0))
    return {**m, 'p': base64.b64encode(np.round(P * 32).astype('<i2').tobytes()).decode()}
def front_hair(m):
    P = np.frombuffer(base64.b64decode(m['p']), '<i2').reshape(-1, 3).astype(float) / 32
    # (height, left, right) of the hair in the video's front frame, in model px
    rows = np.array([(Y, L, R) for Y, L, R in [(60, 590, 1110), (100, 480, 1130), (180, 330, 1170), (260, 235, 1300), (350, 210, 1330),
            (450, 150, 1335), (550, 140, 1380), (620, 165, 1490), (660, 180, 1440), (720, 200, 1250), (780, 260, 1170), (815, 310, 1110)]], float)
    py = 191 + (rows[:, 0] - 40) * 0.1402
    tl = 462 + (rows[:, 1] - 730) * 0.1402; tr = 462 + (rows[:, 2] - 730) * 0.1402
    lo = np.array([P[np.abs(P[:, 1] - y) < 5, 0].min() for y in py]); hi = np.array([P[np.abs(P[:, 1] - y) < 5, 0].max() for y in py])
    L, H, TL, TR = (np.interp(P[:, 1], py, v) for v in (lo, hi, tl, tr))
    dl = np.clip(TL - L, -16, 16); dr = np.clip(TR - H, -16, 16)          # push each side out or in, gently
    t = np.clip((P[:, 0] - L) / np.maximum(H - L, 1), 0, 1)
    P[:, 0] += (1 - t) * dl + t * dr
    low = (P[:, 0] > 492) & (P[:, 0] < 530) & (P[:, 2] < 455) & (P[:, 1] > 289)   # one stray strand over the temple
    P[low, 1] = 289
    return {**m, 'p': base64.b64encode(np.round(P * 32).astype('<i2').tobytes()).decode()}
def curls(m, count=120):
    """round curls set into the puff, so its surface and edge read as hair and not as one smooth lump"""
    P = np.frombuffer(base64.b64decode(m['p']), '<i2').reshape(-1, 3).astype(float) / 32
    N = np.frombuffer(base64.b64decode(m['n']), 'i1').reshape(-1, 3).astype(float) / 127
    I = np.frombuffer(base64.b64decode(m['i']), '<u2').reshape(-1, 3).astype(int)
    V = np.stack([P[:, 0] - CX, CY - P[:, 1], CD - P[:, 2]], 1)                     # same axes as the normals
    rng = np.random.default_rng(7)
    area = np.linalg.norm(np.cross(V[I[:, 1]] - V[I[:, 0]], V[I[:, 2]] - V[I[:, 0]]), axis=1); area /= area.sum()
    t = rng.choice(len(I), 4000, p=area); a = np.sqrt(rng.random(len(t))); b = rng.random(len(t))
    w = np.stack([1 - a, a * (1 - b), a * b], 1)
    pts = (V[I[t]] * w[..., None]).sum(1); nrm = (N[I[t]] * w[..., None]).sum(1); nrm /= np.linalg.norm(nrm, axis=1, keepdims=True)
    ok = (nrm[:, 1] > -0.45) & ~((CY - pts[:, 1] > 291) & (pts[:, 2] > 0))           # none hanging over the brow
    ok &= ~((pts[:, 0] > 82) & (CY - pts[:, 1] > 280))                               # no loose ball under the tuft
    pts, nrm = pts[ok], nrm[ok]
    pick = [0]; dist = np.linalg.norm(pts - pts[0], axis=1)
    while len(pick) < count:
        j = int(dist.argmax()); pick.append(j); dist = np.minimum(dist, np.linalg.norm(pts - pts[j], axis=1))
    f = (1 + 5 ** 0.5) / 2
    ico = [np.array(v, float) / np.linalg.norm(v) for v in [(-1, f, 0), (1, f, 0), (-1, -f, 0), (1, -f, 0), (0, -1, f), (0, 1, f), (0, -1, -f), (0, 1, -f), (f, 0, -1), (f, 0, 1), (-f, 0, -1), (-f, 0, 1)]]
    faces = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    mid, tri = {}, []
    def half(i, j):
        key = (min(i, j), max(i, j))
        if key not in mid:
            v = ico[i] + ico[j]; mid[key] = len(ico); ico.append(v / np.linalg.norm(v))
        return mid[key]
    for x, y, z in faces:
        a_, b_, c_ = half(x, y), half(y, z), half(z, x)
        tri += [(x, a_, c_), (y, b_, a_), (z, c_, b_), (a_, b_, c_)]
    ico, tri = np.array(ico), np.array(tri)
    base = V - N * 2.0                                                              # the lump under them sits a touch lower
    Vs, Ns, Is, off = [base], [N], [I], len(V)
    for j in pick:
        r = rng.uniform(9.0, 11.5); n = nrm[j]
        flat = ico - np.outer(ico @ n, n) * 0.4                                      # flattened along the surface
        Vs.append(pts[j] - n * r * 0.46 + flat * r)
        nn = ico + np.outer(ico @ n, n) * 0.35; Ns.append(nn / np.linalg.norm(nn, axis=1, keepdims=True))
        Is.append(tri + off); off += len(ico)
    return pack(np.vstack(Vs), np.vstack(Is), np.vstack(Ns))
meshes['hair'] = curls(front_hair(shrink_hair(json.load(open(HAIR_JSON))['hair'])))

# ---- the painting, wrapped round the surface ------------------------------------------------------------------------
im = np.array(Image.open(FACE).convert('RGB')).astype(float)                  # 8 px per model px, window 390..535 x 255..400
H8, W8 = im.shape[:2]
BASE = np.array([154, 74, 63], float)
# keep the drawn features; repaint the dark hair the front painting carried round the edges
s = im.sum(2, keepdims=True); br = BASE[:2] / BASE.sum()
dist = np.hypot(im[..., 0] / s[..., 0] - br[0], im[..., 1] / s[..., 0] - br[1])
k = Image.new('L', (580, 580), 0); D = ImageDraw.Draw(k)
D.polygon([(100, 228), (122, 196), (160, 183), (215, 190), (272, 222), (266, 236), (200, 215), (130, 215), (108, 232)], fill=255)
D.polygon([(480, 226), (458, 196), (422, 182), (375, 192), (330, 224), (336, 238), (392, 213), (450, 210), (474, 226)], fill=255)
D.ellipse((112, 240, 262, 325), fill=255); D.ellipse((332, 240, 468, 325), fill=255); D.rectangle((190, 320, 390, 500), fill=255)
keep = np.array(k.resize((W8, H8)).filter(ImageFilter.MaxFilter(9))) > 0
m = Image.fromarray((((im[..., 0] < 95) | (dist > 0.12)) & ~keep).astype(np.uint8) * 255)
m = np.array(m.filter(ImageFilter.MaxFilter(29)).filter(ImageFilter.GaussianBlur(14)))[..., None] / 255.0
m[keep] = 0
open_ = im * (1 - m) + BASE * m
# brows and eyes: lifted off, the skin filled in under them, and put back where the video's front view has them
erase = Image.new('L', (W8, H8), 0); D = ImageDraw.Draw(erase)
for x0, x1 in ((190, 550), (610, 975)): D.rectangle((x0, 350, x1, 650), fill=255)
e = np.array(erase.filter(ImageFilter.GaussianBlur(14))).astype(float)[..., None] / 255.0
def blur(a, r): return np.stack([np.array(Image.fromarray(a[..., c].clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))) for c in range(a.shape[2])], 2).astype(float)
# fill what was lifted off by letting the surrounding skin spread into it
small = (W8 // 8, H8 // 8)
known = np.array(erase.filter(ImageFilter.MaxFilter(31)).resize(small, Image.BOX)) == 0
ring = np.array(Image.fromarray(open_.clip(0, 255).astype(np.uint8)).resize(small, Image.BOX)).astype(float)
fill = np.where(known[..., None], ring, BASE)
for _ in range(1500):
    avg = (np.roll(fill, 1, 0) + np.roll(fill, -1, 0) + np.roll(fill, 1, 1) + np.roll(fill, -1, 1)) / 4
    fill = np.where(known[..., None], ring, avg)
skin = np.array(Image.fromarray(fill.clip(0, 255).astype(np.uint8)).resize((W8, H8), Image.BICUBIC)).astype(float)
face = Image.fromarray((open_ * (1 - e) + skin * e).clip(0, 255).astype(np.uint8))
src = Image.fromarray(open_.clip(0, 255).astype(np.uint8))
EYES = ((360, 377), (760, 744))                                    # iris x in the painting: before, after
for a, b in EYES:
    part = src.crop((a - 135, 462, a + 165 if a < 576 else a + 135, 660)) if a < 576 else src.crop((a - 165, 462, a + 180, 660))
    ox = a - 135 if a < 576 else a - 165
    w, h = part.size
    small = part.resize((int(w * 0.76), int(h * 0.93)), Image.LANCZOS)
    mk = Image.new('L', part.size, 0); ImageDraw.Draw(mk).rounded_rectangle((16, 22, w - 16, h - 18), 60, fill=255)
    mk = mk.filter(ImageFilter.GaussianBlur(9)).resize(small.size)
    face.paste(small, (int(b + (ox - a) * 0.76), int(598 + (462 - 570) * 0.93)), mk)
SS = 3
brow = Image.new('L', (W8 * SS, H8 * SS), 0); D = ImageDraw.Draw(brow)
def vid(x, y): return ((576 + (x - 740) * 1.1216) * SS, (1.1216 * y - 556.9) * SS)
for pts in ([(432, 936), (462, 896), (512, 868), (572, 876), (634, 892), (686, 914), (682, 941), (632, 932), (562, 916), (500, 916), (456, 930)],
            [(1048, 930), (1018, 892), (968, 866), (908, 874), (846, 892), (812, 914), (816, 941), (862, 932), (922, 916), (980, 910), (1022, 924)]):
    n = len(pts); curve = []
    for k in range(n):                                              # rounded corners (Catmull-Rom)
        p0, p1, p2, p3 = (np.array(pts[(k + o) % n], float) for o in (-1, 0, 1, 2))
        for u in np.linspace(0, 1, 8, endpoint=False):
            curve.append(0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3))
    D.polygon([vid(*q) for q in curve], fill=255)
face.paste(Image.new('RGB', face.size, (34, 13, 13)), (0, 0), brow.filter(ImageFilter.GaussianBlur(3)).resize(face.size, Image.LANCZOS))
open_ = np.array(face).astype(float)

# the same face with the eyes shut
sh = Image.fromarray(open_.clip(0, 255).astype(np.uint8))
lid = Image.new('L', sh.size, 0); D = ImageDraw.Draw(lid)
for cx in (377, 744): D.ellipse((cx - 112, 598 - 72, cx + 112, 598 + 66), fill=255)
sh.paste(Image.new('RGB', sh.size, (148, 70, 60)), (0, 0), lid.filter(ImageFilter.GaussianBlur(7)))
D = ImageDraw.Draw(sh)
for cx, side in ((377, -1), (744, 1)):
    q = [(cx - 92, 600 - (8 if side < 0 else 0)), (cx, 646), (cx + 92, 600 - (8 if side > 0 else 0))]
    D.line([((1 - u) ** 2 * q[0][0] + 2 * u * (1 - u) * q[1][0] + u * u * q[2][0],
             (1 - u) ** 2 * q[0][1] + 2 * u * (1 - u) * q[1][1] + u * u * q[2][1]) for u in np.linspace(0, 1, 30)], fill=(36, 17, 18), width=14, joint='curve')
shut = np.array(sh).astype(float)

TW, TH = 1536, 768
az = ((np.arange(TW) + 0.5) / TW - 0.5) * 2 * math.pi
el = (0.5 - (np.arange(TH) + 0.5) / TH) * math.pi
A, E = np.meshgrid(az, el)
x, y, z = base(A, E)
dx = np.gradient(x, axis=1); dz = np.gradient(z, axis=1)
arc = np.cumsum(np.hypot(dx, dz), axis=1); arc -= arc[:, TW // 2 - 1:TW // 2 + 1].mean(1, keepdims=True)
px = CX + x + 0.25 * (arc - x); py = CY - y
sx = (px - 390) * 8 - 0.5; sy = (py - 255) * 8 - 0.5
fade_out = (1 - smooth01(1.05, 1.4, np.abs(A))) * smooth01(-6, 10, sx / 8) * smooth01(-6, 10, (W8 - sx) / 8)
def sample(img):
    x0 = np.clip(np.floor(sx).astype(int), 0, W8 - 2); y0 = np.clip(np.floor(sy).astype(int), 0, H8 - 2)
    fx = np.clip(sx - x0, 0, 1)[..., None]; fy = np.clip(sy - y0, 0, 1)[..., None]
    c = (img[y0, x0] * (1 - fx) + img[y0, x0 + 1] * fx) * (1 - fy) + (img[y0 + 1, x0] * (1 - fx) + img[y0 + 1, x0 + 1] * fx) * fy
    out = BASE + (c - BASE) * fade_out[..., None]
    gg = lambda v, m, w: np.exp(-((v - m) / w) ** 2)
    shade = 0.13 * gg(py, 357, 8) * gg(np.abs(A), 0.82, 0.3) + 0.14 * gg(py, 381, 7) * (1 - smooth01(1.2, 1.7, np.abs(A)))
    out = out * (1 - shade[..., None])
    return Image.fromarray(out.clip(0, 255).astype(np.uint8)).resize((768, 384), Image.LANCZOS)
tex = {'open': sample(open_), 'shut': sample(shut)}
deg = np.degrees(np.abs(A))
hl = np.interp(deg, [0, 30, 43, 48, 54, 62, 70, 80, 90, 100, 115, 135, 150, 165, 180], [272, 271, 276, 300, 316, 323, 326, 330, 334, 336, 345, 350, 355, 362, 366])
cover = 1 - smooth01(-1.1, 1.1, py - hl)
back = smooth01(92, 140, deg)
cover = cover * (1 - 0.82 * back * smooth01(300, 362, py))
fade = Image.fromarray((cover * 255).clip(0, 255).astype(np.uint8)).resize((768, 384), Image.LANCZOS)
def url(i):
    b = io.BytesIO(); i.save(b, 'JPEG', quality=92); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
open(OUT, 'w').write('// Generated by tools/newkid/head.py (smooth head fitted to the approved outlines; hand painting wrapped on it).\n'
    '// Positions: int16 x1/32 model px; normals int8; uv uint16.\n'
    'export const NK_MESH = %s;\nexport const NK_FACE = \'%s\';\nexport const NK_SHUT = \'%s\';\nexport const NK_FADE = \'%s\';\n' % (json.dumps(meshes, separators=(',', ':')), url(tex['open']), url(tex['shut']), url(fade)))
if len(sys.argv) > 4:
    Image.composite(Image.new('RGB', fade.size, (36, 24, 26)), tex['open'], fade).save(sys.argv[4] + '/tex.png'); json.dump(meshes, open(sys.argv[4] + '/mesh.json', 'w')); Image.fromarray(open_.clip(0, 255).astype(np.uint8)).save(sys.argv[4] + '/paint.png')
