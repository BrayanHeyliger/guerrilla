// Glasses and water masks worn on the face (style.mask = index + 1 in SHOP_MASKS). Built in the new kid's model space, where
// the eyes sit at y 1.141, x ±0.045 and the skin at z 0.112 (newkid.js); the caller hangs the group on the head bone.
// Each pair is two meshes: everything solid in one (headgear-kit.js) and the see-through lenses in the other.
import * as THREE from 'three';
import { Kit, MC, mix, shade, sst, headgearMaterial } from './headgear-kit.js';

const { sin, cos, max, abs, PI } = Math, TAU = PI * 2, EY = 1.141;                       // eye height
const bend = (x) => -4 * x * x;                                                               // the face curves away towards the temples
const V = (x, y, z) => new THREE.Vector3(x, y, z + bend(x)), P3 = (x, y, z) => new THREE.Vector3(x, y, z);
const both = (fn) => { fn(1); fn(-1); };

// closed outlines as [x, y] around (0, 0), counter-clockwise
const squircle = (w, h, e = 3, notch = 0, n = 48) => Array.from({ length: n }, (_, i) => {
  const t = (i / n) * TAU, c = cos(t), s = sin(t), x = w * Math.sign(c) * abs(c) ** (2 / e);
  let y = h * Math.sign(s) * abs(s) ** (2 / e);
  if (notch && s < 0) y += notch * Math.exp(-((x / (w * 0.22)) ** 2));                        // the dip over the bridge of the nose
  return [x, y];
});
const walk = (pts, n = 6) => pts.flatMap(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return Array.from({ length: n }, (_, k) => [x + (u - x) * (k / n), y + (v - y) * (k / n)]); });
const smooth = (pts, n = 48) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => P3(x, y, 0)), true).getSpacedPoints(n).slice(0, n).map((p) => [p.x, p.y]);
const star = (r, q = 0.6) => walk(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i / 10) * TAU, R = i % 2 ? r * q : r; return [cos(a) * R, sin(a) * R]; }), 4);
const heart = Array.from({ length: 48 }, (_, i) => { const t = -(i / 48) * TAU; return [0.034 * sin(t) ** 3, 0.00225 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))]; });
const drop = smooth([[-0.033, 0.016], [-0.033, -0.003], [-0.024, -0.021], [-0.004, -0.031], [0.02, -0.026], [0.035, -0.004], [0.034, 0.014], [0.004, 0.021]]);
const cat = smooth([[-0.031, 0.01], [-0.03, -0.008], [-0.012, -0.021], [0.018, -0.02], [0.037, -0.002], [0.047, 0.035], [0.022, 0.022], [-0.008, 0.017]]);
const flip = (o) => o.map(([a, b]) => [-a, b]).reverse();

/** a moulded rim round an outline: w across, d deep, with rounded edges */
function rim(k, o, cx, cy, z, { w = 0.008, d = 0.01, col, mc = MC.gloss, out = 0.5 }) {
  const n = o.length, S = [[-0.5, 0.25], [-0.3, 0.5], [0.3, 0.5], [0.5, 0.25], [0.5, -0.3], [0.3, -0.5], [-0.3, -0.5], [-0.5, -0.3]];
  const rows = o.map(([x, y], i) => { const a = o[(i + n - 1) % n], b = o[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; return S.map(([u, v]) => V(cx + x + nx * (u + out) * w, cy + y + ny * (u + out) * w, z + v * d)); });
  rows.push(rows[0].map((p) => p.clone())); k.grid(rows, col, mc, { flip: !0 });
}
/** a curved lens; top / low = its tint above and below */
function lens(k, o, cx, cy, z, top, low = top) {
  const n = o.length, h = max(...o.map((p) => p[1])), rows = [0, 0.35, 0.7, 1].map((u) => o.map(([x, y]) => V(cx + x * u, cy + y * u, z + 0.005 * (1 - u * u))));
  k.grid(rows, (x, y) => mix(low, top, sst(-h, h, y - cy)), MC.gloss, {});
}
/** the side pieces back to the ears: hinge, slim arm, thicker tip behind the ear */
function temples(k, x0, y, { col, mc = MC.gloss, r = 0.0048, tip = col, metal = 0xd7dbe2 }) {
  both((s) => { k.rope([V(s * x0, y, 0.14), P3(s * 0.106, y + 0.005, 0.078), P3(s * 0.113, y + 0.008, 0.024), P3(s * 0.112, y - 0.002, 0.004), P3(s * 0.107, y - 0.024, -0.01)], (t) => r * (1.25 - 0.55 * sst(0, 0.35, t) + 0.5 * sst(0.72, 0.95, t)), (t) => (t > 0.74 ? tip : col), mc, { q: 9, seg: 26, flat: 1 });
    const h = V(s * x0, y, 0.1385); k.box([h.x + s * 0.0005, h.y, h.z], 0.008, 0.011, 0.01, metal, MC.metal, [0, s * 0.75, 0]); });
}
const bridge = (k, y, r, col, mc = MC.gloss, x = 0.014, up = 0.006) => k.rope([V(-x, y, 0.143), V(0, y + up, 0.1465), V(x, y, 0.143)], r, col, mc, { q: 8, seg: 10 });
const pads = (k) => both((s) => { k.rope([V(s * 0.0155, EY - 0.002, 0.141), P3(s * 0.0145, EY - 0.009, 0.1335)], 0.0012, 0xd7dbe2, MC.metal, { q: 5, seg: 4 }); k.ball([s * 0.0135, EY - 0.011, 0.131], 0.0048, 0xf4f8fb, MC.gloss, [0.55, 1.15, 0.8]); });
/** everyday glasses: two rims, bridge and temples */
function specs(k, g, o, { col, mc = MC.gloss, top, low, top2, low2, w = 0.007, d = 0.009, x = 0.045, mirror = false, tip, nose = false, y = 0.008 }) {
  both((s) => { const p = mirror && s < 0 ? flip(o) : o; rim(k, p, s * x, EY, 0.1425, { w, d, col, mc }); lens(g, p, s * x, EY, 0.1415, s > 0 && top2 != null ? top2 : top, s > 0 && low2 != null ? low2 : low ?? top); });
  bridge(k, EY + 0.005, w * 0.55, col, mc); temples(k, x + max(...o.map((p) => p[0])) + w * 0.4, EY + y, { col, mc, r: max(0.0036, w * 0.62), tip }); if (nose) pads(k);
}
/** elastic strap round the back of the head: a flat ribbed ribbon with its buckles */
function strap(k, x0, y, z0, { col, h = 0.011, t = 0.0045, edge = shade(col, 0.72), buckle = 0x20263a }) {
  const pts = [V(x0, y, z0), P3(0.1115, y + 0.007, 0.055), P3(0.1135, y + 0.016, 0.0), P3(0.086, y + 0.024, -0.076), P3(0, y + 0.027, -0.109)], all = [...pts, ...pts.slice(0, -1).reverse().map((p) => P3(-p.x, p.y, p.z))], cv = new THREE.CatmullRomCurve3(all), n = 60, S = [[0, -1], [0.7, -0.96], [1, -0.7], [0.72, -0.35], [1, 0], [0.72, 0.35], [1, 0.7], [0.7, 0.96], [0, 1], [-0.25, 0]], rows = [];
  for (let i = 0; i <= n; i++) { const p = cv.getPoint(i / n), T = cv.getTangent(i / n), N = new THREE.Vector3(T.z, 0, -T.x).normalize(); if (N.dot(P3(p.x, 0, p.z + 0.01)) < 0) N.negate(); rows.push(S.map(([a, b]) => p.clone().addScaledVector(N, a * t).add(P3(0, b * h, 0)))); }
  k.grid(rows, (x, yy, z, u) => (abs(u - 0.4) < 0.34 && Math.round(u * 10) % 2 ? edge : col), MC.twill, { flip: !0 });
  both((s) => { const p = P3(s * (x0 + 0.004), y + 0.001, z0 + bend(x0) - 0.012); k.box([p.x, p.y, p.z], 0.01, h * 2.5, 0.024, buckle, MC.plastic, [0, s * 0.9, 0]); k.box([p.x + s * 0.005, p.y, p.z + 0.001], 0.005, h * 1.2, 0.012, 0xd7dbe2, MC.metal, [0, s * 0.9, 0]); });
}
/** soft skirt from a lens back to the skin */
function skirt(k, o, cx, cy, z, depth, col, mc = MC.rubber) { const R = [[1.02, 0], [1.05, 0.25], [1.0, 0.6], [0.93, 1]]; k.grid(R.map(([q, t]) => o.map(([x, y]) => V(cx + x * q, cy + y * q, z - depth * t))), col, mc, { flip: !0 }); }

const MAKE = {
  m_redondos(k, g) { specs(k, g, squircle(0.031, 0.031, 2), { col: 0xd8a53a, mc: MC.metal, top: 0xdff4ff, w: 0.0042, d: 0.0058, tip: 0x6b3a1e, nose: true }); return 0.16; },
  m_sol(k, g) { specs(k, g, squircle(0.036, 0.028, 3.2), { col: 0x17171d, top: 0x08080e, low: 0x4a3a2c, w: 0.0095, d: 0.0115 }); both((s) => k.ball(V(s * 0.082, EY + 0.02, 0.15).toArray(), 0.0034, 0xe8ebf0, MC.metal)); return 0.9; },
  m_cuadrados(k, g) { specs(k, g, squircle(0.035, 0.0245, 6), { col: 0x1f5fd6, top: 0xdff4ff, w: 0.0085, d: 0.0105, tip: 0x12408f }); return 0.16; },
  m_aviador(k, g) { specs(k, g, drop, { col: 0xe2bb55, mc: MC.metal, top: 0x1d5a46, low: 0x9fd9b8, w: 0.0038, d: 0.0052, mirror: true, tip: 0x2b2320, nose: true, y: 0.012 }); k.rope([V(-0.026, EY + 0.0215, 0.1445), V(0, EY + 0.0255, 0.1485), V(0.026, EY + 0.0215, 0.1445)], 0.0024, 0xe2bb55, MC.metal, { q: 7, seg: 12 }); return 0.66; },
  m_gato(k, g) { specs(k, g, cat, { col: 0xd4206c, top: 0x5a2aa0, low: 0xff9ad0, w: 0.009, d: 0.0115, mirror: true, y: 0.02 }); both((s) => { for (let i = 0; i < 3; i++) k.ball(V(s * (0.081 + i * 0.006), EY + 0.024 + i * 0.006, 0.1505).toArray(), 0.0026, 0xf6fbff, MC.gloss); }); return 0.5; },
  m_corazon(k, g) { specs(k, g, heart, { col: 0xe5252a, top: 0xff2f62, low: 0xffb0c4, w: 0.0095, d: 0.012 }); return 0.55; },
  m_3d(k, g) { specs(k, g, squircle(0.036, 0.024, 7), { col: 0xf6f6f2, mc: MC.rubber, top: 0x19c8e6, low: 0x19c8e6, top2: 0xe5252a, low2: 0xe5252a, w: 0.0125, d: 0.0055 }); both((s) => k.box(V(s * 0.045, EY + 0.0315, 0.1462).toArray(), 0.03, 0.003, 0.002, s > 0 ? 0xe5252a : 0x19c8e6, MC.rubber)); return 0.72; },
  m_persiana(k) {
    const c = 0xffb020, o = squircle(0.037, 0.029, 4.5);
    both((s) => { rim(k, o, s * 0.045, EY, 0.1435, { w: 0.0085, d: 0.0115, col: c }); for (const y of [-0.0165, -0.0055, 0.0055, 0.0165]) { const w = 0.037 * (1 - abs(y / 0.029) ** 4.5) ** (1 / 4.5), R = [[0, -0.5], [1, -0.35], [1.15, 0.05], [0.5, 0.5], [-0.6, 0.3], [-0.6, -0.4]]; k.grid(Array.from({ length: 9 }, (_, i) => { const x = -w + 2 * w * i / 8; return R.map(([a, b]) => V(s * 0.045 + x, EY + y + b * 0.0062, 0.1435 + a * 0.0042)); }), mix(c, 0xffe08a, 0.25), MC.gloss, {}); } });
    bridge(k, EY + 0.012, 0.0052, c); temples(k, 0.086, EY + 0.01, { col: c, r: 0.0056 }); return 0;
  },
  m_buceo(k, g, c = 0x19c8e6, c2 = 0xff6f61) {
    const o = squircle(0.082, 0.042, 3.2, 0.021, 72); skirt(k, o, 0, EY - 0.008, 0.143, 0.031, 0x17324f); rim(k, o, 0, EY - 0.008, 0.1435, { w: 0.0115, d: 0.0145, col: c, out: 0.35 }); rim(k, o.map(([x, y]) => [x * 1.075, y * 1.13]), 0, EY - 0.008, 0.14, { w: 0.004, d: 0.008, col: shade(c, 0.6), mc: MC.rubber });
    lens(g, o, 0, EY - 0.008, 0.144, 0x8fe6ff, 0xe8fbff); k.grid([[0.0, 0.0095, 0.1435], [-0.01, 0.0145, 0.147], [-0.022, 0.019, 0.151], [-0.03, 0.0185, 0.149], [-0.034, 0.012, 0.142]].map(([y, w, z]) => Array.from({ length: 13 }, (_, i) => { const t = PI * i / 12; return P3(-cos(t) * w, EY - 0.009 + y, 0.128 + (z - 0.128) * sin(t)); })), shade(c, 0.82), MC.rubber, {}); k.rope([V(-0.05, EY + 0.0405, 0.1475), V(0, EY + 0.0405, 0.152), V(0.05, EY + 0.0405, 0.1475)], 0.0042, c2, MC.gloss, { q: 8, seg: 16 });
    strap(k, 0.088, EY, 0.138, { col: c2, h: 0.0125 }); return 0.2;
  },
  m_snorkel(k, g) {
    MAKE.m_buceo(k, g, 0xffc928, 0x1d6fe0); const t = 0x1d6fe0, o = 0xff6f2c;
    k.rope([P3(0.012, 1.058, 0.13), P3(0.07, 1.058, 0.121), P3(0.118, 1.085, 0.075), P3(0.134, 1.15, 0.035), P3(0.137, 1.23, 0.012), P3(0.14, 1.32, -0.005)], 0.0105, t, MC.gloss, { q: 12, seg: 36 }); k.rope([P3(0.14, 1.312, -0.004), P3(0.142, 1.365, -0.013)], (q) => 0.0135 - 0.001 * sin(q * PI), o, MC.gloss, { q: 12, seg: 6 }); for (const y of [1.325, 1.345]) k.ring([0.1408, y, -0.0068], 0.0137, 0.0016, 0xffffff, MC.gloss, [PI / 2 - 0.15, 0, 0], null, { n: 18, q: 5 });
    for (let i = 0; i < 6; i++) { const q = i / 5; k.ring([0.094 + 0.034 * q, 1.066 + 0.052 * q, 0.103 - 0.05 * q], 0.0112, 0.0022, 0x12408f, MC.rubber, [PI / 2 - 0.5 * q, 0.9 - 0.3 * q, -0.9 + 0.5 * q], null, { n: 16, q: 5 }); } k.box([0.131, 1.15, 0.034], 0.016, 0.014, 0.03, 0x20263a, MC.rubber, [0, 0.3, 0]); k.ball([0.008, 1.058, 0.131], 0.0155, o, MC.rubber, [1.55, 0.8, 0.85]); k.cyl([0.042, 1.049, 0.128], 0.0085, 0.0095, 0.012, 0xffffff, MC.gloss); return 0.2;
  },
  m_nado(k, g) {
    const c = 0x35d65a, o = squircle(0.031, 0.0225, 2.3);
    both((s) => { skirt(k, o, s * 0.043, EY, 0.141, 0.026, 0x17324f); rim(k, o, s * 0.043, EY, 0.1415, { w: 0.0085, d: 0.012, col: c, out: 0.4 }); lens(g, o, s * 0.043, EY, 0.1435, 0x1a5fd6, 0x7fe0ff); k.box(V(s * 0.079, EY, 0.137).toArray(), 0.011, 0.013, 0.011, c, MC.gloss, [0, s * 0.6, 0]); });
    k.rope([V(-0.014, EY + 0.001, 0.142), V(0, EY + 0.006, 0.145), V(0.014, EY + 0.001, 0.142)], 0.0042, 0x17324f, MC.rubber, { q: 8, seg: 10 }); for (const x of [-0.006, 0, 0.006]) k.ball(V(x, EY + 0.0055, 0.1485).toArray(), 0.0017, c, MC.gloss, null, null, { q: 6 });
    strap(k, 0.08, EY, 0.134, { col: 0x17306b, h: 0.0085, buckle: c }); return 0.5;
  },
  m_surf(k, g) {
    const c = 0xff4f8b, o = squircle(0.091, 0.027, 2.7, 0.013, 72); rim(k, o, 0, EY + 0.002, 0.1435, { w: 0.0068, d: 0.0115, col: c, out: 0.35 }); lens(g, o, 0, EY + 0.002, 0.144, 0x2a1f8f, 0x23d5e8); both((s) => { k.rope([V(s * 0.088, EY + 0.006, 0.139), P3(s * 0.109, EY + 0.009, 0.072), P3(s * 0.114, EY + 0.01, 0.022), P3(s * 0.108, EY - 0.014, -0.008)], (t) => 0.0078 - 0.0025 * sst(0, 0.5, t), (t) => (t < 0.62 ? c : 0x2b1d6b), MC.gloss, { q: 9, seg: 20 }); k.ball([s * 0.1135, EY + 0.0085, 0.062], 0.0055, 0xffffff, MC.gloss, [0.4, 1, 1.5]); }); k.ball([0, EY - 0.013, 0.14], 0.0085, 0x2b1d6b, MC.rubber, [1, 0.8, 0.8]); return 0.82;
  },
  m_estrella(k, g) { specs(k, g, star(0.043, 0.62), { col: 0xff6f61, top: 0xffb52e, low: 0xfff0a0, w: 0.009, d: 0.0115, x: 0.047, y: 0.012 }); both((s) => { for (let i = 0; i < 5; i++) { const a = PI / 2 + i / 5 * TAU; k.ball(V(s * 0.047 + cos(a) * 0.0445, EY + sin(a) * 0.0445, 0.1495).toArray(), 0.0026, 0xfff3b0, MC.gloss, null, null, { q: 6 }); } }); return 0.42; },
};

const glassMats = new Map();
const glassMat = (o) => { let m = glassMats.get(o); if (!m) { m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: o > 0.6 ? 0.35 : 0.05, envMapIntensity: o > 0.6 ? 1.1 : 0.6, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }); m.name = 'lens'; glassMats.set(o, m); } return m; };
const cache = new Map();
export function buildMask(id) {
  if (!MAKE[id]) return null;
  let g = cache.get(id);
  if (!g) {
    g = new THREE.Group(); g.name = 'mask:' + id; const S = { c: [0, EY, 0], r: [0.1, 0.1, 0.1] }, k = new Kit(S), l = new Kit(S), o = MAKE[id](k, l);
    g.add(new THREE.Mesh(k.geometry(), headgearMaterial())); g.children[0].castShadow = true;
    if (l.P.length) { const q = l.geometry(); q.deleteAttribute('aHg'); g.add(new THREE.Mesh(q, glassMat(o))); }
    cache.set(id, g);
  }
  return g.clone();
}

