# my own painting of the face, in the 900x956 frame coordinates
import random, numpy as np
from PIL import Image, ImageDraw, ImageFilter
random.seed(3)
S = 8; X0, Y0, W, H = 390, 255, 145, 145
size = (W * S, H * S)
def P(p): return ((p[0] - X0) * S, (p[1] - Y0) * S)
def catmull(pts, n=14, closed=False):
    pts = list(pts)
    q = [pts[-1]] + pts + [pts[0], pts[1]] if closed else [pts[0]] + pts + [pts[-1]]
    out = []
    for i in range(1, len(q) - 2):
        p0, p1, p2, p3 = q[i - 1], q[i], q[i + 1], q[i + 2]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)))
    if not closed: out.append(pts[-1])
    return out
img = Image.new('RGB', size, (154, 74, 63))
def fill(mask, col, op=1.0, clip=None):
    global img
    m = mask.point(lambda v: int(v * op))
    if clip is not None: m = Image.composite(m, Image.new('L', size, 0), clip)
    img = Image.composite(Image.new('RGB', size, col), img, m)
def shape(pts, blur=0.0):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).polygon([P(p) for p in catmull(pts, closed=True)], fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur * S)) if blur else m
def oval(cx, cy, rx, ry, blur=0.0):
    m = Image.new('L', size, 0); a, b = P((cx - rx, cy - ry)), P((cx + rx, cy + ry)); ImageDraw.Draw(m).ellipse([a, b], fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur * S)) if blur else m
def stroke(pts, widths, blur=0.15):
    m = Image.new('L', size, 0); d = ImageDraw.Draw(m); c = catmull(pts, 30)
    for i, p in enumerate(c):
        t = i / (len(c) - 1) * (len(widths) - 1); k = min(int(t), len(widths) - 2)
        r = (widths[k] + (widths[k + 1] - widths[k]) * (t - k)) / 2 * S
        x, y = P(p); d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur * S)) if blur else m
# ---- skin: light in the middle, warm darker sides
fill(oval(462, 292, 30, 17, 9), (178, 90, 74), 0.8)
for x in (407, 517): fill(oval(x, 330, 13, 60, 8), (122, 50, 46), 0.75)
for x, s in ((431, 1), (493, -1)):
    fill(oval(x - 5 * s, 366, 8, 20, 6), (128, 52, 46), 0.45)
    fill(oval(x + 1 * s, 347, 15, 10, 6), (176, 54, 50), 0.72)          # blush
    fill(oval(x + 4 * s, 340, 9, 3.5, 2.5), (188, 88, 72), 0.45)
fill(oval(462, 381, 11, 5, 3), (176, 88, 72), 0.55)                      # chin light
fill(oval(462, 395, 34, 8, 3), (108, 42, 40), 0.55)
# eye sockets
for cx in (437, 488):
    fill(oval(cx, 321, 19, 11, 4.5), (122, 48, 46), 0.45)
fill(oval(462, 322, 6, 15, 3.5), (178, 92, 74), 0.5)
# ---- nose: soft painted volumes, no outline
for x, op in ((455.5, 0.55), (469.5, 0.35)): fill(stroke([(x + (1.5 if x < 462 else -1.5), 322), (x, 336), (x - (1 if x < 462 else -1), 345)], [2.5, 4, 4], 1.8), (118, 46, 42), op)
fill(oval(462.3, 344.5, 6.6, 5.4, 2.0), (180, 86, 70), 0.75)
fill(oval(462.8, 342.6, 2.6, 2.0, 1.1), (214, 122, 102), 0.8)
fill(oval(462, 353.2, 11, 3.0, 1.4), (112, 40, 40), 0.6)
for s in (1, -1):
    f = lambda x: 462 + s * (x - 462) * 1.13
    fill(stroke([(f(455.5), 343.5), (f(451.6), 346.5), (f(452), 350), (f(455.5), 351.6)], [0.4, 1.7, 2.0, 0.8], 0.35), (92, 28, 32), 0.9)
    fill(shape([(f(454.6), 350.4), (f(457.4), 349.2), (f(459.6), 351), (f(457), 352.2)], 0.35), (66, 18, 24), 0.95)
fill(stroke([(457.5, 351.8), (462, 353.4), (466.5, 351.8)], [0.5, 1.3, 0.5], 0.3), (100, 34, 36), 0.7)
# ---- mouth
for x in (460.3, 463.7): fill(stroke([(x, 354.5), (x + (x - 462) * 0.5, 359)], [1.2, 0.8], 0.7), (122, 50, 46), 0.45)
upper = [(450.8, 365.2), (455.5, 361.6), (459.3, 360.4), (462, 361.4), (464.7, 360.4), (468.5, 361.6), (473.2, 365.2), (466, 365.2), (462, 366), (458, 365.2)]
fill(shape(upper, 0.3), (122, 44, 48), 0.95)
lower = [(452.3, 366), (458, 365.8), (462, 366.4), (466, 365.8), (471.7, 366), (468, 371.2), (462, 373), (456, 371.2)]
fill(shape(lower, 0.55), (142, 56, 56), 0.95)
fill(oval(462, 369.2, 4.6, 1.7, 0.8), (176, 82, 74), 0.6)
fill(stroke([(449.6, 366.8), (454, 365.2), (458.5, 364.8), (462, 365.6), (465.5, 364.8), (470, 365.2), (474.4, 366.8)], [0.5, 1.3, 1.5, 1.7, 1.5, 1.3, 0.5], 0.15), (62, 16, 22))
fill(oval(462, 376.6, 8.5, 2.2, 1.3), (110, 42, 40), 0.6)
# ---- eyes
eyes = [dict(top=[(422.3, 325), (427, 320.8), (435.5, 318.6), (444.5, 320.2), (450.5, 325.4), (453.6, 330.3)], bot=[(446, 333.4), (437, 334.8), (429, 332.4)], ix=434.9, o=-1),
        dict(top=[(502.6, 323.6), (497.5, 320.2), (489.5, 318.5), (481, 320.8), (477, 325.4), (474.6, 330.3)], bot=[(481.5, 333.6), (490, 334.8), (498, 330.8)], ix=485.2, o=1)]
for e in eyes:
    alm = shape(e['top'] + e['bot'], 0.2)
    fill(alm, (232, 218, 210))
    fill(stroke(e['top'], [3, 6, 6.5, 6, 4, 2], 1.0), (158, 112, 108), 0.85, alm)      # lid shadow on the white
    for x in (e['ix'] - 15, e['ix'] + 15): fill(oval(x, 328, 5, 7, 2.5), (186, 140, 132), 0.55, alm)
    cx, cy = e['ix'], 325.6
    fill(oval(cx, cy, 8.0, 8.6, 0.12), (40, 17, 14), 1.0, alm)
    fill(oval(cx, cy + 0.4, 6.7, 7.3, 0.3), (62, 40, 30), 1.0, alm)
    fill(oval(cx, cy + 3.6, 5.4, 3.3, 1.2), (98, 62, 40), 0.8, alm)
    fill(oval(cx, cy - 4.6, 7.5, 3.6, 1.4), (30, 12, 12), 0.85, alm)
    fill(oval(cx, cy, 4.3, 4.5, 0.3), (16, 6, 8), 1.0, alm)
    fill(oval(cx - 3.1, cy - 2.9, 2.0, 2.0, 0.15), (255, 248, 240), 1.0, alm)
    fill(oval(cx + 3.0, cy + 3.4, 0.9, 0.9, 0.2), (230, 200, 180), 0.8, alm)
    t = e['top'] if e['o'] < 0 else e['top']
    wing = (t[0][0] + e['o'] * 2.6, t[0][1] + 0.6)
    fill(stroke([wing] + t, [0.4, 2.8, 3.8, 3.8, 3.2, 2.2, 0.8], 0.15), (30, 10, 14))
    fill(stroke([t[-1]] + e['bot'] + [t[0]] if e['o'] < 0 else [t[-1]] + e['bot'] + [t[0]], [0.3, 0.8, 1.0, 1.1, 0.7], 0.2), (86, 28, 32), 0.85)
    fill(stroke([(t[1][0], t[1][1] - 4.4), (t[2][0], t[2][1] - 4.6), (t[3][0], t[3][1] - 4.4)], [0.3, 1.3, 0.3], 0.35), (96, 34, 36), 0.75)
    fill(stroke([(cx - 9, 339), (cx, 340), (cx + 9, 338.6)], [1, 2.4, 1], 1.4), (188, 92, 76), 0.45)
# ---- brows: a solid tapered shape with a few hair strokes
for pts in ([(416.2, 311.3), (421.5, 306.2), (429.5, 303.8), (442, 306), (455.2, 311.4)], [(509.6, 310), (504.5, 305.2), (496, 303.6), (485, 306.2), (474.8, 312)]):
    fill(stroke(pts, [0.6, 3.6, 5.0, 5.0, 3.6], 0.2), (38, 14, 16))
    c = catmull(pts, 16)
    for i in range(2, len(c) - 6, 2):
        a, b = c[i], c[i + 5]
        j = random.uniform(-1.6, 1.6)
        fill(stroke([(a[0], a[1] + j), (b[0], b[1] + j - 1.0)], [0.55, 0.2], 0.08), (30, 10, 12), 0.6)
# ---- short hair at the temples, soft edge
for pts in ([(375, 250), (430, 250), (424, 270), (418, 284), (414.5, 298), (413, 312), (411.5, 324), (404, 334), (375, 336)],
            [(550, 250), (496, 250), (500, 270), (504, 284), (507.5, 298), (509, 312), (511, 324), (520, 334), (550, 336)]):
    m = shape(pts, 0.9)
    fade = Image.new('L', size, 0); d = ImageDraw.Draw(fade)
    for y in range(size[1]):
        v = Y0 + y / S; d.line([(0, y), (size[0], y)], fill=int(255 * min(1, max(0.45, (340 - v) / 34))))
    fill(Image.composite(m, Image.new('L', size, 0), m), (40, 20, 22), 1.0, None) if False else None
    img = Image.composite(Image.new('RGB', size, (40, 20, 22)), img, Image.fromarray((np.array(m, float) * np.array(fade, float) / 255).astype(np.uint8)))
# painted grain
a = np.array(img, float)
n = np.random.RandomState(1).normal(0, 1, (size[1] // 6, size[0] // 6))
n = np.array(Image.fromarray(((n * 24) + 128).clip(0, 255).astype(np.uint8)).resize(size, Image.BICUBIC), float) - 128
a = (a + n[..., None] * 0.035).clip(0, 255).astype(np.uint8)
alpha = shape([(386, 255), (538, 255), (534, 330), (515, 362), (496, 384), (478, 393), (462, 397), (446, 393), (428, 384), (409, 362), (388, 330)], 2.5)
out = Image.fromarray(a).convert('RGBA'); out.putalpha(alpha); out.save('/home/user/pv/face.png')
