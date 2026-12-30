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

const MAKE = {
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
