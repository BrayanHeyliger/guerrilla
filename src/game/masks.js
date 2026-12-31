// Water masks worn on the face (style.mask = index + 1 in SHOP_MASKS). Built in the new kid's model space, where the
// eyes sit at y 1.141, x ±0.045 and the skin at z 0.112 (newkid.js); the caller hangs the group on the head bone.
import * as THREE from 'three';

const EY = 1.141;                                     // eye height
const bend = (x) => -4 * x * x;                       // the face curves away towards the temples
const V = (x, y, z) => new THREE.Vector3(x, y, z + bend(x));
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.05, ...o });
const lensMat = (color, opacity) => new THREE.MeshStandardMaterial({ color, roughness: 0.06, metalness: 0.05, envMapIntensity: 0.4, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });

// closed outlines as [x, y] around (0, 0)
const squircle = (w, h, e = 3, notch = 0, n = 56) => Array.from({ length: n }, (_, i) => {
  const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
  const x = w * Math.sign(c) * Math.abs(c) ** (2 / e);
  let y = h * Math.sign(s) * Math.abs(s) ** (2 / e);
  if (notch && s < 0) y += notch * Math.exp(-((x / (w * 0.22)) ** 2));   // the dip over the bridge of the nose
  return [x, y];
});
const star = (r, inner = 0.6) => {
  const out = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i / 10) * Math.PI * 2, b = Math.PI / 2 + ((i + 1) / 10) * Math.PI * 2;
    const r0 = i % 2 ? r * inner : r, r1 = i % 2 ? r : r * inner;
    for (let k = 0; k < 4; k++) { const u = k / 4; out.push([Math.cos(a) * r0 * (1 - u) + Math.cos(b) * r1 * u, Math.sin(a) * r0 * (1 - u) + Math.sin(b) * r1 * u]); }
  }
  return out;
};

const tube = (pts, r, mat, closed = false) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), Math.max(48, pts.length * 2), r, 10, closed), mat);

// a surface between two rings of points (both closed, same length)
function band(a, b, mat) {
  const n = a.length, pos = [], idx = [];
  for (const p of [...a, ...b]) pos.push(p.x, p.y, p.z);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, n + i, j, n + j, n + i); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

// one glass: a curved lens inside a moulded frame, with a soft skirt that reaches back to the skin
function glass(g, outline, cx, cy, z, { frame, lens, skirt, r = 0.0058, depth = 0.026 }) {
  const rings = 6, pts = [], idx = [], n = outline.length;
  for (let k = 0; k <= rings; k++) for (const [x, y] of outline) { const u = k / rings, p = V(cx + x * u, cy + y * u, z + 0.004 * (1 - u * u)); pts.push(p.x, p.y, p.z); }
  for (let k = 0; k < rings; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); lg.setIndex(idx); lg.computeVertexNormals();
  g.add(new THREE.Mesh(lg, lens));
  const front = outline.map(([x, y]) => V(cx + x, cy + y, z));
  g.add(tube(front, r, frame, true));
  if (skirt) g.add(band(front, outline.map(([x, y]) => V(cx + x * 0.93, cy + y * 0.9, z - depth)), skirt));
}

// the strap round the back of the head
function strap(g, mat, x0, y, z0, r = 0.0055) {
  const side = (s) => [V(s * x0, y, z0), new THREE.Vector3(s * 0.111, y + 0.008, 0.052), new THREE.Vector3(s * 0.11, y + 0.018, 0.0), new THREE.Vector3(s * 0.082, y + 0.025, -0.072)];
  g.add(tube([...side(-1), new THREE.Vector3(0, y + 0.028, -0.103), ...side(1).reverse()], r, mat));
}

// everyday glasses: a rim round each lens (or one wide one) and two arms back to the ears
function arms(g, mat, x0, y, r = 0.0042) {
  for (const s of [-1, 1]) g.add(tube([V(s * x0, y, 0.141), new THREE.Vector3(s * 0.108, y + 0.006, 0.072), new THREE.Vector3(s * 0.112, y + 0.008, 0.02), new THREE.Vector3(s * 0.108, y - 0.018, -0.006)], r, mat));
}
const shape = (pts, n = 6) => pts.flatMap(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return Array.from({ length: n }, (_, k) => [x + (u - x) * (k / n), y + (v - y) * (k / n)]); });
function specs(g, outline, { frame, lens, lens2, r = 0.0042, x = 0.045, mirror = false }) {
  const f = std(frame);
  for (const s of [-1, 1]) glass(g, mirror && s < 0 ? outline.map(([a, b]) => [-a, b]).reverse() : outline, s * x, EY, 0.142, { frame: f, lens: s > 0 && lens2 ? lens2 : lens, r });
  g.add(tube([V(-0.014, EY + 0.006, 0.143), V(0, EY + 0.012, 0.145), V(0.014, EY + 0.006, 0.143)], r * 0.8, f));
  arms(g, f, x + 0.034, EY + 0.008);
}
const heart = Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return [0.033 * Math.sin(t) ** 3, 0.0022 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; });
const drop = [[-0.032, 0.017], [0.004, 0.021], [0.033, 0.014], [0.034, -0.004], [0.02, -0.025], [-0.004, -0.03], [-0.024, -0.02], [-0.033, -0.002]];
const cat = [[-0.031, 0.01], [-0.008, 0.017], [0.022, 0.022], [0.044, 0.033], [0.036, -0.002], [0.018, -0.019], [-0.012, -0.02], [-0.029, -0.008]];

const MAKE = {
  m_redondos(g) { specs(g, squircle(0.031, 0.031, 2), { frame: 0xc99a2e, lens: lensMat(0xcfefff, 0.14), r: 0.0034 }); },
  m_sol(g) { specs(g, squircle(0.035, 0.027, 3), { frame: 0x17171d, lens: lensMat(0x10101a, 0.88), r: 0.0055 }); },
  m_cuadrados(g) { specs(g, squircle(0.035, 0.024, 6), { frame: 0x1f5fd6, lens: lensMat(0xcfefff, 0.14), r: 0.005 }); },
  m_aviador(g) { specs(g, shape(drop), { frame: 0xd9b24a, lens: lensMat(0x2f7a5a, 0.62), r: 0.0032, mirror: true }); g.add(tube([V(-0.02, EY + 0.02, 0.144), V(0, EY + 0.023, 0.146), V(0.02, EY + 0.02, 0.144)], 0.003, std(0xd9b24a))); },
  m_gato(g) { specs(g, shape(cat), { frame: 0xd4206c, lens: lensMat(0x7b3fc4, 0.38), r: 0.0052, mirror: true }); },
  m_corazon(g) { specs(g, heart, { frame: 0xe5252a, lens: lensMat(0xff5f8a, 0.55), r: 0.005 }); },
  m_3d(g) { specs(g, squircle(0.036, 0.024, 5), { frame: 0xf4f4f6, lens: lensMat(0x1fd6e8, 0.7), lens2: lensMat(0xe5252a, 0.7), r: 0.006 }); },
  m_persiana(g) {
    const f = std(0xffb020);
    for (const s of [-1, 1]) {
      g.add(tube(squircle(0.037, 0.028, 4).map(([x, y]) => V(s * 0.045 + x, EY + y, 0.143)), 0.0052, f, true));
      for (const y of [-0.014, 0, 0.014]) g.add(tube([V(s * 0.045 - 0.036, EY + y, 0.144), V(s * 0.045, EY + y, 0.145), V(s * 0.045 + 0.036, EY + y, 0.144)], 0.0028, f));
    }
    g.add(tube([V(-0.01, EY + 0.016, 0.144), V(0, EY + 0.018, 0.145), V(0.01, EY + 0.016, 0.144)], 0.004, f));
    arms(g, f, 0.081, EY + 0.01, 0.0048);
  },
  m_buceo(g, c = 0x19c8e6, c2 = 0xff6f61) {
    const frame = std(c), sil = std(0x10263f, { roughness: 0.6, side: THREE.DoubleSide });
    glass(g, squircle(0.084, 0.043, 3.2, 0.02), 0, EY - 0.008, 0.143, { frame, lens: lensMat(0x7fdcff, 0.1), skirt: sil, r: 0.0072 });
    strap(g, std(c2), 0.084, EY, 0.14, 0.0065);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.022, 0.014), std(c2)); b.position.copy(V(s * 0.089, EY, 0.14)); g.add(b); }
  },
  m_snorkel(g) {
    MAKE.m_buceo(g, 0xffc928, 0x1d6fe0);
    const t = std(0x1d6fe0), o = std(0xff6f2c);
    g.add(tube([new THREE.Vector3(0.012, 1.058, 0.128), new THREE.Vector3(0.075, 1.062, 0.115), new THREE.Vector3(0.122, 1.105, 0.06), new THREE.Vector3(0.132, 1.2, 0.02), new THREE.Vector3(0.138, 1.31, -0.005)], 0.0095, t));
    g.add(tube([new THREE.Vector3(0.138, 1.308, -0.005), new THREE.Vector3(0.141, 1.355, -0.012)], 0.0125, o));
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), o); m.scale.set(1.5, 0.8, 0.9); m.position.set(0.008, 1.058, 0.128); g.add(m);
  },
  m_nado(g) {
    const frame = std(0x35d65a), sil = std(0x10263f, { side: THREE.DoubleSide });
    for (const s of [-1, 1]) glass(g, squircle(0.031, 0.022, 2.2), s * 0.043, EY, 0.14, { frame, lens: lensMat(0x2fa8ff, 0.34), skirt: sil, r: 0.0048, depth: 0.022 });
    g.add(tube([V(-0.013, EY, 0.141), V(0, EY + 0.006, 0.143), V(0.013, EY, 0.141)], 0.0036, frame));
    strap(g, std(0x17306b), 0.072, EY, 0.136, 0.0045);
  },
  m_surf(g) {
    const frame = std(0xff4f8b);
    glass(g, squircle(0.092, 0.025, 2.6, 0.012), 0, EY + 0.002, 0.143, { frame, lens: lensMat(0x2b1d6b, 0.72), r: 0.0046 });
    strap(g, frame, 0.091, EY + 0.002, 0.11, 0.0045);
  },
  m_estrella(g) {
    const frame = std(0xff6f61);
    for (const s of [-1, 1]) glass(g, star(0.042, 0.62), s * 0.046, EY, 0.142, { frame, lens: lensMat(0xffd23f, 0.3), r: 0.0048 });
    g.add(tube([V(-0.018, EY + 0.004, 0.143), V(0, EY + 0.01, 0.145), V(0.018, EY + 0.004, 0.143)], 0.0036, frame));
    strap(g, frame, 0.078, EY, 0.135, 0.0038);
  },
};

const cache = new Map();
export function buildMask(id) {
  if (!MAKE[id]) return null;
  let g = cache.get(id);
  if (!g) { g = new THREE.Group(); g.name = 'mask:' + id; MAKE[id](g); cache.set(id, g); }
  return g.clone();
}
