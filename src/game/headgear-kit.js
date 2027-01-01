// Modelling kit for helmets, hoods and hats (headgear.js). One piece of headgear = one mesh and one draw call: colour,
// material class, roughness and metalness travel in the vertices, and a single shader draws felt, fur, knit, leather,
// straw, peel, paint and metal. Everything is laid on a head surface S(az, el): az from the front (+z), el from the equator.
import * as THREE from 'three';

const { sin, cos, max, min, abs, PI, hypot, sqrt } = Math, TAU = PI * 2;
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
export const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V3 = THREE.Vector3, _c = new THREE.Color(), _m = new THREE.Matrix4(), _n3 = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new V3(), _w = new V3();
const _hex = new Map();
export const rgb = (h) => { if (Array.isArray(h)) return h; let c = _hex.get(h); if (!c) { _c.setHex(h); _hex.set(h, c = [_c.r, _c.g, _c.b]); } return c; };
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); t = clamp(t); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; };
export const shade = (a, k) => rgb(a).map((v) => v * k);
/** material classes: [id, roughness, metalness] */
export const MC = { paint: [0, 0.2, 0.05], plastic: [0, 0.36, 0], gloss: [0, 0.07, 0], felt: [1, 0.92, 0], knit: [2, 0.95, 0], leather: [3, 0.5, 0], metal: [4, 0.24, 0.9], satin: [4, 0.4, 0.75], straw: [5, 0.82, 0], peel: [6, 0.42, 0],
  fur: [7, 0.95, 0], rubber: [0, 0.72, 0], glow: [8, 0.4, 0], glass: [0, 0.05, 0.55], twill: [9, 0.9, 0], scale: [10, 0.45, 0], wet: [0, 0.14, 0], skin: [6, 0.6, 0] };

// half-sizes of the face opening (radians of az / el) and its centre: the face is fitted to this window (newkid.js hoodFit)
const OP = { a: 0.6, e: 0.49, e0: PI / 2 - 1.5 }, NECK = PI / 2 - 2.45;
const openness = (az, el) => hypot(az / OP.a, (el - OP.e0) / OP.e);   // 1 on the rim of the opening

export class Kit {
  /** surf: { c: [x, y, z], r: [rx, ry, rz], f(az, el) -> bulge, open: a face opening that keeps its place } */
  constructor(surf, d = 1) { this.d = d; this.P = []; this.N = []; this.C = []; this.H = []; this.I = []; this.s = { f: null, open: false, ...surf }; }

  /** a segment count at this level of detail (1 = close up, less = in a match) */
  q(n, lo = 3) { return this.d === 1 ? n : max(lo, Math.round(n * this.d)); }

  // ---- the surface
  S(az, el, lift = 0, out = new V3()) {
    const { c, r, f, open } = this.s, x = sin(az) * cos(el), y = sin(el), z = cos(az) * cos(el);
    let k = 1; if (f) { const A = ((az + PI) % TAU + TAU) % TAU - PI; k += f(A, el) * (open ? sst(1.06, 1.7, openness(A, el)) : 1); }
    out.set(x * r[0] * k, y * r[1] * k, z * r[2] * k);
    if (lift) { _w.set(x / r[0], y / r[1], z / r[2]).normalize(); out.addScaledVector(_w, lift); }
    out.x += c[0]; out.y += c[1]; out.z += c[2]; return out;
  }
  nrm(az, el) { const a = this.S(az - 0.02, el), b = this.S(az + 0.02, el), c = this.S(az, el - 0.02), d = this.S(az, el + 0.02); return b.sub(a).cross(d.sub(c)).normalize(); }

  // ---- raw geometry in
  /** grid of points (rows of equal length); wrap joins the last column to the first */
  grid(rows, col, mc, { wrap = true, flip = false, rough, metal } = {}) {
    const m = rows.length, n = rows[0].length, base = this.P.length / 3, idx = [], pos = [];
    for (const r of rows) for (const p of r) pos.push(p.x, p.y, p.z);
    const nn = wrap ? n : n - 1;
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < nn; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    const nor = normals(pos, idx); this._put(pos, nor, idx, base, col, mc, rough, metal, (k) => [(k % n) / nn, ((k / n) | 0) / (m - 1)]);
  }
  _put(pos, nor, idx, base, col, mc, rough, metal, uv) {
    const n = pos.length / 3, fn = typeof col === 'function', q = fn ? null : rgb(col);
    for (let i = 0; i < n; i++) {
      const c = fn ? rgb(col(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], ...(uv ? uv(i) : [0, 0]))) : q;
      this.P.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); this.N.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); this.C.push(c[0], c[1], c[2]); this.H.push(mc[0], rough ?? mc[1], metal ?? mc[2]);
    }
    for (const i of idx) this.I.push(i + base);
  }
  /** any three.js geometry; M: a Matrix4 or [position, rotation, scale] */
  add(geo, col, mc, M, o = {}) {
    const m = M && (M.isMatrix4 ? M : mat(...M)), p = geo.attributes.position, nn = geo.attributes.normal, pos = [], nor = [], idx = [], u = geo.attributes.uv;
    if (m) _n3.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); _w.fromBufferAttribute(nn, i); if (m) { _v.applyMatrix4(m); _w.applyMatrix3(_n3).normalize(); } pos.push(_v.x, _v.y, _v.z); nor.push(_w.x, _w.y, _w.z); }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) idx.push(geo.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(i);
    if (m && m.determinant() < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
    this._put(pos, nor, idx, this.P.length / 3, col, mc, o.rough, o.metal, u && ((i) => [u.getX(i), u.getY(i)])); geo.dispose();
  }

  // ---- solids
  ball(p, r, col, mc, s, rot, o = {}) { const q = this.q(o.q ?? (r > 0.06 ? 20 : r > 0.03 ? 14 : r > 0.014 ? 9 : 6), 5); this.add(new THREE.SphereGeometry(r, q, max(this.d < 1 ? 3 : 4, (q * 0.65) | 0)), col, mc, [p, rot, s], o); }
  cyl(p, r1, r2, h, col, mc, rot, s, o = {}) { const b = min(h * 0.3, r1 * 0.25, o.bev ?? 0.008), n = o.q ?? 24; this.lathe([[0, h / 2], [r1 - b, h / 2], [r1 - b * 0.3, h / 2 - b * 0.3], [r1, h / 2 - b], [r2, -h / 2 + b], [r2 - b * 0.3, -h / 2 + b * 0.3], [r2 - b, -h / 2], [0, -h / 2]], col, mc, [p, rot, s], { n, ...o }); }
  /** profile [[r, y], …] from the top down, turned round Y */
  lathe(prof, col, mc, M, o = {}) { const n = this.q(o.n ?? 24, 8), rows = prof.map(([r, y]) => Array.from({ length: n }, (_, j) => new V3(sin(j / n * TAU) * r, y, cos(j / n * TAU) * r))); this._tg(rows, col, mc, M, o); }
  _tg(rows, col, mc, M, o) { const m = M && (M.isMatrix4 ? M : mat(...M)); if (m) for (const r of rows) for (const p of r) p.applyMatrix4(m); this.grid(rows, col, mc, { ...o, flip: !!o.flip !== !!(m && m.determinant() < 0) }); }
  box(p, w, h, d, col, mc, rot, o = {}) { const b = o.bev ?? min(w, h, d) * 0.22, s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: max(0.0005, d - b * 2), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 1 }); g.center(); this.add(g, col, mc, [p, rot], o); }
  /** flat outline [[x, y], …] with rounded edges, thickness d, facing +z */
  slab(pts, d, col, mc, M, o = {}) { const b = o.bev ?? d * 0.35, s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, { depth: max(0.0005, d - b * 2), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: this.d < 1 ? 1 : o.bs ?? 2, curveSegments: 1 }); g.translate(0, 0, -max(0.0005, d - b * 2) / 2); this.add(g, col, mc, M, o); }
  /** tube through points with its own radius along the way: horns, tails, antennae, bars, hoops */
  rope(pts, r, col, mc, o = {}) {
    const closed = !!o.closed, cv = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new V3(...p))), closed), n = this.q(o.seg ?? max(6, pts.length * 4), 2), k = this.q(o.q ?? 8, 4), rf = typeof r === 'function' ? r : () => r, rows = [], fl = o.flat ?? 1;
    const fr = cv.computeFrenetFrames(n, closed);
    for (let i = 0; i <= n; i++) { const t = i / n, p = cv.getPoint(t), R = max(0.0004, rf(t)), row = []; for (let j = 0; j < k; j++) { const a = j / k * TAU; row.push(new V3().copy(p).addScaledVector(fr.normals[i], cos(a) * R * fl).addScaledVector(fr.binormals[i], sin(a) * R)); } rows.push(row); }
    if (!closed) { const a = cv.getPoint(0), b = cv.getPoint(1); rows.unshift(Array.from({ length: k }, () => a.clone())); rows.push(Array.from({ length: k }, () => b.clone())); }
    if (o.M) { const m = mat(...o.M); for (const row of rows) for (const p of row) p.applyMatrix4(m); }
    this.grid(rows, typeof col === 'function' ? (x, y, z, u, v) => col(v, u) : col, mc, { ...o, flip: true });
  }
  ring(p, R, r, col, mc, rot, s, o = {}) { const n = this.q(o.n ?? 36, 10); this.add(new THREE.TorusGeometry(R, r, this.q(o.q ?? 8, 4), n, o.arc ?? TAU), col, mc, [p, rot, s], o); }
  /** a cupped leaf growing up +Y and facing +z: ears, petals, leaves, fins, feathers, wings */
  leaf({ len, w, cup = 0, thick = 0.012, bend = 0, side = 0, prof, col, back, mc, mcIn, nu = 9, nv = 8 }, M) {
    nu = this.q(nu, 4); nv = this.q(nv, 4) & ~1; const pf = prof || ((u) => sin(PI * clamp(u * 0.86 + 0.14) ** 0.8)), f = [], b = [];
    for (let i = 0; i <= nu; i++) { const u = i / nu, W = max(0.0006, pf(u) * w / 2), R = [], B = []; for (let j = 0; j <= nv; j++) { const v = -1 + 2 * j / nv, t = thick * sqrt(max(0, 1 - v * v)) * (i === 0 ? 1 : sqrt(max(0, 1 - u * u * 0.96))), x = v * W + side * u * u, y = u * len, z = bend * u * u - cup * (1 - v * v) * pf(u); R.push(new V3(x, y, z + t / 2)); B.push(new V3(x, y, z - t / 2)); } f.push(R); b.push(B); }
    const o = { wrap: false }; this._tg(f, col, mcIn || mc, M, { ...o, flip: true }); this._tg(b, back ?? col, mc, M, o);
  }

  // ---- things laid on the surface
  /** position + quaternion of a part standing on the surface: +Y leaves it, +z looks down the face (roll turns it round) */
  at(az, el, lift = 0, { roll = 0, lean = 0, tip = 0, s = 1 } = {}) {
    const p = this.S(az, el, lift), y = this.nrm(az, el), up = abs(y.y) > 0.95 ? new V3(0, 0, -1) : new V3(0, 1, 0), x = new V3().crossVectors(up, y).normalize(), z = new V3().crossVectors(x, y);
    const m = new THREE.Matrix4().makeBasis(x, y, z); m.multiply(_m.makeRotationY(roll)); if (lean || tip) m.multiply(_m.makeRotationFromEuler(_e.set(lean, 0, tip)));
    if (Array.isArray(s)) m.scale(_v.set(...s)); else if (s !== 1) m.scale(_v.set(s, s, s)); m.setPosition(p); return m;
  }
  /** a sewn patch: a star-shaped outline [[x, y], …] in radians round (az, el), x to the side, y up */
  patch(az, el, pts, lift, col, mc, o = {}) {
    const c0 = new V3(sin(az) * cos(el), sin(el), cos(az) * cos(el)), x = new V3(cos(az), 0, -sin(az)), y = new V3().crossVectors(c0, x).normalize(), rows = [], rr = o.soft ? [0, 0.35, 0.65, 0.88, 1] : [0, 0.5, 0.92, 1, 1.015], hh = o.soft ? [1, 0.9, 0.62, 0.28, -0.1] : [1, 1, 1, 0.6, -0.3], cr = cos(o.roll || 0), srr = sin(o.roll || 0);
    for (let k = 0; k < rr.length; k++) rows.push(pts.map(([a, b]) => { const u = (a * cr - b * srr) * rr[k], v = (a * srr + b * cr) * rr[k]; _v.copy(c0).addScaledVector(x, u).addScaledVector(y, v).normalize(); return this.S(Math.atan2(_v.x, _v.z), Math.asin(clamp(_v.y, -1, 1)), lift * hh[k] + 0.0006); }));
    this.grid(rows, col, mc, { ...o, flip: ccw(pts) });
  }
  /** a ribbon or cord that follows the surface: path(t) -> [az, el], half width w(t), height h */
  band(path, w, h, col, mc, o = {}) {
    const n = this.q(o.n ?? 24, 6), closed = !!o.closed, wf = typeof w === 'function' ? w : () => w, rows = [], k = o.round ? [[-1, -0.3], [-0.8, 0.55], [0, 1], [0.8, 0.55], [1, -0.3]] : [[-1, -0.4], [-0.96, 0.8], [0, 1], [0.96, 0.8], [1, -0.4]];
    for (let i = 0; i < n + (closed ? 0 : 1); i++) {
      const t = i / n, [az, el] = path(t), p = this.S(az, el), [a1, e1] = path(t + 0.004), T = this.S(a1, e1).sub(p); if (T.lengthSq() < 1e-12) { const [a0, e0] = path(t - 0.004); T.copy(p).sub(this.S(a0, e0)); }
      const N = this.nrm(az, el), B = new V3().crossVectors(N, T.normalize()).normalize(), W = max(0.0005, wf(t)), c = cos(el);
      rows.push(k.map(([s, hh]) => { _v.copy(p).addScaledVector(B, s * W); const q = this._near(_v, hh * h); return q; }));
    }
    if (closed) rows.push(rows[0].map((p) => p.clone()));
    this.grid(rows, typeof col === 'function' ? (x, y, z, u, v) => col(v, u) : col, mc, { ...o, wrap: false, flip: !!o.flip });
  }
  _near(p, lift) { const { c, r } = this.s, x = (p.x - c[0]) / r[0], y = (p.y - c[1]) / r[1], z = (p.z - c[2]) / r[2], l = hypot(x, y, z) || 1; return this.S(Math.atan2(x, z), Math.asin(clamp(y / l, -1, 1)), lift); }

  // ---- the hood: crown to neck in one smooth skin with a face window, its padded rim, lining and collar
  hood({ col, mc, rim = {}, neck = {}, lining, n = 72, m = 28 }) {
    n = this.q(n, 30); m = this.q(m, 12);
    const from = this.P.length;
    const dirs = (inset, N, M, cut = 1) => { const rows = Array.from({ length: M + 1 }, () => []); const q0 = new THREE.Vector2(), R1 = Math.tan(2.45 / 2), pt = (x, y) => { const k = 1 + x * x + y * y, Y = (2 - k) / k; return [Math.atan2(x, y), Math.asin(clamp(Y, -1, 1))]; };
      const ec = OP.e0, cy = cos(ec) / (1 + sin(ec));
      for (let j = 0; j < N; j++) { const a = j / N * TAU, az = OP.a * inset * cos(a), el = ec + OP.e * inset * sin(a), d = 1 + sin(el); q0.set(sin(az) * cos(el) / d, cos(az) * cos(el) / d); const dx = q0.x, dy = q0.y - cy, l = hypot(dx, dy), ux = dx / l, uy = dy / l, b = cy * uy, r1 = -b + sqrt(b * b - cy * cy + R1 * R1), r0 = l, L = [0], X = []; let lp = null;
        for (let k = 0; k <= 40; k++) { const r = r0 + (r1 - r0) * (k / 40) ** 1.6, A = pt(ux * r, cy + uy * r), p = this.S(A[0], A[1]); X.push(r); if (lp) L.push(L[k - 1] + p.distanceTo(lp)); lp = p; }
        for (let i = 0; i <= M; i++) { const t = i / M * cut, want = L[40] * (t * 0.85 + 0.15 * t * t); let k = 1; while (k < 40 && L[k] < want) k++; const f = clamp((want - L[k - 1]) / max(1e-9, L[k] - L[k - 1])), r = X[k - 1] + (X[k] - X[k - 1]) * f; rows[i].push(pt(ux * r, cy + uy * r)); } }
      return rows; };
    const skin = dirs(1, n, m), A = skin.flat(); let ci = 0;
    const cf = typeof col === 'function' ? () => { const a = A[ci++]; return shade(col(a[0], a[1]), 0.8 + 0.2 * sst(-0.9, -0.2, a[1])); } : () => { const a = A[ci++]; return shade(col, 0.8 + 0.2 * sst(-0.9, -0.2, a[1])); };
    this.grid(skin.map((r) => r.map(([a, e]) => this.S(a, e))), cf, mc, {});
    const inC = lining ?? shade(typeof col === 'function' ? col(PI, 0.3) : col, 0.35);
    this.grid(dirs(1, 36, 10, 0.99).map((r) => r.map(([a, e]) => this.S(a, e, -0.012))), inC, MC.felt, { flip: true });
    const k = 40, neckR = []; for (const [q, y] of [[1, 0], [0.55, 0.012], [0.2, 0.02]]) neckR.push(Array.from({ length: k }, (_, j) => { const p = this.S(j / k * TAU, NECK, -0.004); p.x *= q; p.z = (p.z + 0.01) * q - 0.01; p.y += y; return p; })); this.grid(neckR, shade(inC, 0.7), MC.felt, { flip: true }); this.grid(neckR, shade(inC, 0.7), MC.felt, {});
    this.skin = [from, this.P.length];
    if (rim) { const r = rim.r ?? 0.021, rb = rim.rb ?? r, lump = rim.lump ?? 0, c = rim.col ?? 0xffffff, N = rim.n ?? 64; this._edge((t) => [OP.a * cos(t * TAU) * (rim.k ?? 1), OP.e0 + OP.e * sin(t * TAU) * (rim.k ?? 1)], N, r, rb, lump, c, rim.mc ?? MC.felt, rim.lift ?? 0.002, rim.q ?? 9); }
    if (neck) { const r = neck.r ?? 0.02, az = neck.el ?? NECK + 0.03; this._edge((t) => [t * TAU, az], 48, r, neck.rb ?? r * 1.3, neck.lump ?? 0, neck.col ?? (typeof col === 'function' ? col(PI, -0.5) : col), neck.mc ?? mc, 0.001, 7); }
  }
  /** closed roll of fabric, fur or rubber along a path on the surface */
  _edge(path, n, r, rb, lump, col, mc, lift, k = 8) {
    n = this.q(n, 20); k = this.q(k, 5);
    const rows = [];
    for (let i = 0; i < n; i++) { const t = i / n, [az, el] = path(t), p = this.S(az, el, lift), N = this.nrm(az, el), T = this.S(...path(t + 0.005)).sub(this.S(...path(t - 0.005))).normalize(), B = new V3().crossVectors(T, N).normalize(), g = 1 + lump * 0.8 * (sin(i * 1.3) * 0.5 + sin(i * 2.1 + 1) * 0.5), row = []; for (let j = 0; j < k; j++) { const a = j / k * TAU, l2 = 1 + lump * 0.5 * sin(i * 1.7 + j * 1.9); row.push(p.clone().addScaledVector(N, cos(a) * r * g * l2).addScaledVector(B, sin(a) * rb * g * l2)); } rows.push(row); }
    rows.push(rows[0].map((p) => p.clone()));
    this.grid(rows, typeof col === 'function' ? (x, y, z, u, v) => col(v, u) : col, mc, { flip: true });
  }
  /** a shell over the crown, down to the line edge(az) (or a number); bump(az, el) raises it, brim(az) -> [width, drop] spreads it */
  cap({ edge = 0.66, lift = 0.014, bump, col, mc, brim, thick = 0.008, under, n = 56, m = 12, lip = true, top = PI / 2 }) {
    if (this.d < 1) { n = Math.round(n * (0.4 + 0.6 * this.d)); m = Math.round(m * (0.4 + 0.6 * this.d)); }
    const ef = typeof edge === 'function' ? edge : () => edge, rows = [], azs = Array.from({ length: n }, (_, j) => j / n * TAU), A = (a) => (a > PI ? a - TAU : a);
    for (let i = 0; i <= m; i++) rows.push(azs.map((a) => { const e1 = ef(A(a)), el = top - (top - e1) * (i / m) ** 0.9; return this.S(a, el, lift + (bump ? bump(A(a), el) : 0)); }));
    const last = rows[m]; let bl = null;
    if (brim) {
      const at = (j, t, dy) => { const p = last[j], a = azs[j], [w, d, fx = 0] = brim(A(a)), l = hypot(p.x, p.z + 0.01) || 1; return new V3(p.x + p.x / l * w * t, p.y + d * t * t + fx * t + dy, p.z + (p.z + 0.01) / l * w * t); };
      for (const t of [0.12, 0.35, 0.65, 0.92]) rows.push(azs.map((_, j) => at(j, t, 0)));
      rows.push(azs.map((_, j) => at(j, 1, -thick * 0.5)));
      bl = [azs.map((_, j) => at(j, 1, -thick * 0.5)), azs.map((_, j) => at(j, 0.92, -thick)), azs.map((_, j) => at(j, 0.5, -thick)), azs.map((_, j) => at(j, 0.08, -thick)), azs.map((a) => this.S(a, ef(A(a)) - 0.03, 0.001))];
    } else if (lip) rows.push(azs.map((a) => this.S(a, ef(A(a)) - 0.012, lift * 0.55)), azs.map((a) => this.S(a, ef(A(a)) - 0.008, -0.004)));
    const R = rows.length - 1, cf = typeof col === 'function' ? (x, y, z, u, v) => { const i = Math.round(v * R), a = A(u * TAU), e1 = ef(a); return col(a, i <= m ? top - (top - e1) * (i / m) ** 0.9 : e1, i > m ? 1 : 0); } : col;
    this.grid(rows, cf, mc, {});
    if (bl) this.grid(bl, under ?? shade(typeof col === 'function' ? col(0, 0.7, 1) : col, 0.6), mc, {});
  }
  /** the peak of a cap: half angle a, length len; side = how much the corners dip */
  bill({ a = 0.95, el = 0.1, len = 0.16, side = 0.05, drop = 0.03, lift = 0.01, col, under, mc, thick = 0.009, el2 = 0 }) {
    const n = 20, m = 6, T = [], B = [];
    for (let i = 0; i <= m; i++) { const t = i / m, r = [], b = []; for (let j = 0; j <= n; j++) { const s = -1 + 2 * j / n, e = this.S(s * a, el + el2 * s * s, lift - 0.006), L = len * sqrt(max(0, 1 - (abs(s) ** 2.6))) * t, p = new V3(e.x * (1 + 0.1 * t), e.y - drop * t * t - side * s * s * t, e.z + L); const w = thick * sqrt(max(0, 1 - t * t * 0.9)) * sqrt(max(0.02, 1 - s * s)); r.push(p.clone()); b.push(p.setY(p.y - w)); } T.push(r); B.push(b); }
    this.grid(T, col, mc, { wrap: false }); this.grid(B, under ?? shade(col, 0.55), mc, { wrap: false, flip: true });
  }
  /** a cartoon eye: ball, iris, pupil, glint and an optional lid. g = the way it looks */
  eye(p, r, { g = [0, 0, 1], iris = 0x2b6fd6, lid, lidA = 1.25, slit = 1, white = 0xffffff, pup = 0.5 } = {}) {
    const G = new V3(...g).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), G), M = (k, s = 1) => new THREE.Matrix4().compose(new V3(...p), q, new V3(k * s, k, k)), cap = (R, th, col, mc, k, s) => this.add(new THREE.SphereGeometry(R, 18, 5, 0, TAU, 0, th), col, mc, M(k, s));
    this.add(new THREE.SphereGeometry(r, 20, 14), white, MC.gloss, [p]);
    if (iris !== null) cap(r, 0.72, iris, MC.gloss, 1.012, 1); cap(r, pup, 0x0b0d16, MC.gloss, 1.024, slit);
    const up = new V3(-0.35, 0.5, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), G)).add(G).normalize(); this.ball([p[0] + up.x * r * 1.0, p[1] + up.y * r * 1.0, p[2] + up.z * r * 1.0], r * 0.16, 0xffffff, MC.glow);
    if (lid != null) { const d = new V3(0, 1, -0.28).normalize(), ql = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d); this.add(new THREE.SphereGeometry(r * 1.1, 20, 8, 0, TAU, 0, lidA), lid, MC.felt, new THREE.Matrix4().compose(new V3(...p), ql, new V3(1, 1, 1))); }
  }
  /** roots of fins, claws and horns end inside the shell, never in view through the face window */
  _tuck() {
    const P = this.P, [a, b] = this.skin, c = this.s.c, r = this.s.r;
    for (let i = 0; i < P.length; i += 3) {
      if (i >= a && i < b) continue;
      _v.set(P[i], P[i + 1], P[i + 2]); const x = (P[i] - c[0]) / r[0], y = (P[i + 1] - c[1]) / r[1], z = (P[i + 2] - c[2]) / r[2], l = hypot(x, y, z); if (l > 1.5 || l < 0.2) continue;
      const az = Math.atan2(x, z), el = Math.asin(clamp(y / l, -1, 1)); if (el < NECK + 0.05 || openness(az, el) < 1.35) continue;
      const q = this.S(az, el, -0.009); if (hypot(P[i] - c[0], P[i + 1] - c[1], P[i + 2] - c[2]) < hypot(q.x - c[0], q.y - c[1], q.z - c[2])) { P[i] = q.x; P[i + 1] = q.y; P[i + 2] = q.z; }
    }
  }
  geometry() {
    if (this.skin) this._tuck();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('aHg', new THREE.Float32BufferAttribute(this.H, 3)); g.setIndex(this.I); g.computeBoundingSphere(); return g;
  }
}
/** true when an outline runs clockwise (its faces would look inwards) */
export const ccw = (P) => P.reduce((s, [x, y], i) => { const b = P[(i + 1) % P.length]; return s + x * b[1] - b[0] * y; }, 0) < 0;
export function mat(p = [0, 0, 0], r, s) { return new THREE.Matrix4().compose(p.isVector3 ? p : new V3(...p), _q.setFromEuler(_e.set(...(r || [0, 0, 0]), 'XYZ')), s == null ? new V3(1, 1, 1) : Array.isArray(s) ? new V3(...s) : new V3(s, s, s)); }
// smooth normals by position (poles and seams share one normal)
function normals(pos, idx) {
  const n = new Float32Array(pos.length), key = new Map(), id = new Int32Array(pos.length / 3);
  for (let i = 0; i < id.length; i++) { const k = `${Math.round(pos[i * 3] * 2e5)},${Math.round(pos[i * 3 + 1] * 2e5)},${Math.round(pos[i * 3 + 2] * 2e5)}`; let j = key.get(k); if (j === undefined) key.set(k, j = i); id[i] = j; }
  const a = new V3(), b = new V3(), c = new V3();
  for (let i = 0; i < idx.length; i += 3) { const [x, y, z] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; a.set(pos[x], pos[x + 1], pos[x + 2]); b.set(pos[y], pos[y + 1], pos[y + 2]).sub(a); c.set(pos[z], pos[z + 1], pos[z + 2]).sub(a); b.cross(c); for (const k of [idx[i], idx[i + 1], idx[i + 2]]) { const q = id[k] * 3; n[q] += b.x; n[q + 1] += b.y; n[q + 2] += b.z; } }
  const o = new Float32Array(pos.length); for (let i = 0; i < id.length; i++) { const q = id[i] * 3, l = hypot(n[q], n[q + 1], n[q + 2]) || 1; o[i * 3] = n[q] / l; o[i * 3 + 1] = n[q + 1] / l; o[i * 3 + 2] = n[q + 2] / l; } return o;
}

// ---- the one material
let _mat = null;

export function headgearMaterial() {
  if (_mat) return _mat;
  const m = _mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1 }); m.name = 'headgear';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aHg; varying vec3 vHg; varying vec3 vHp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHg = aHg; vHp = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vHg; varying vec3 vHp; float gH, gFuzz, gWear;
float hh(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float hn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 hBump(vec3 N, float h){ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, N), r2 = cross(N, px); float d = dot(px, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * N - g); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float c = floor(vHg.x + 0.5); vec3 p = vHp; float w = length(fwidth(p)), az = atan(p.x, p.z), fine = clamp(1.0 - w * 90.0, 0.0, 1.0); gH = 0.0; gFuzz = 0.0; gWear = 0.0;
  if (c < 0.5) { float n = hn(p * 26.0); gWear = smoothstep(0.55, 0.95, n) * 0.1; }
  else if (c < 1.5) { float n = hn(p * 150.0), b = hn(p * 30.0); gH = (n * 0.0016 + b * 0.0012) * fine; diffuseColor.rgb *= 0.88 + 0.16 * n + 0.08 * (b - 0.5); gFuzz = 0.3; }
  else if (c < 2.5) { float u = az * 15.0, v = p.y * 62.0; float col = abs(fract(u) - 0.5) * 2.0, st = abs(fract(v + col * 0.55) - 0.5) * 2.0; gH = (sqrt(max(0.0, 1.0 - col * col)) * 0.004 + st * 0.0026) * fine; diffuseColor.rgb *= 0.66 + 0.26 * sqrt(max(0.0, 1.0 - col * col)) + 0.16 * st; gFuzz = 0.28; }
  else if (c < 3.5) { float a = smoothstep(0.0, 0.5, abs(hn(p * 85.0) - 0.5) * 2.0), b = hn(p * 9.0), g = hn(p * 30.0); gH = (a * 0.0007 + g * 0.0009) * fine; diffuseColor.rgb *= 0.86 + 0.1 * a + 0.1 * (g - 0.5) + 0.18 * (b - 0.4); gWear = (1.0 - a) * 0.1 + g * 0.1; }
  else if (c < 4.5) { float n = hn(vec3(p.x * 12.0, p.y * 120.0, p.z * 12.0)), b = hn(p * 20.0); gWear = n * 0.1 + b * 0.16 - 0.06; diffuseColor.rgb *= 0.9 + 0.1 * n; }
  else if (c < 5.5) { float u = az * 26.0, v = length(p.xz) * 62.0 + p.y * 62.0; float chk = step(0.5, fract(floor(u) * 0.5 + floor(v) * 0.5)); float a = abs(fract(mix(u, v, chk)) - 0.5) * 2.0; gH = (1.0 - a * a) * 0.0034 * fine; diffuseColor.rgb *= 0.7 + 0.34 * (1.0 - a * a) * (0.85 + 0.3 * hn(vec3(floor(u), floor(v), 1.0))); }
  else if (c < 6.5) { float n = hn(p * 95.0), b = hn(p * 14.0); gH = -smoothstep(0.5, 0.95, n) * 0.0026 * fine; diffuseColor.rgb *= 0.9 + 0.16 * b - 0.1 * smoothstep(0.55, 0.9, n); gWear = b * 0.12; }
  else if (c < 7.5) { vec3 q = vec3(p.x * 120.0, p.y * 46.0, p.z * 120.0) + hn(p * 22.0) * 2.5; float n = hn(q), b = hn(p * 26.0); gH = (n * 0.0036 + b * 0.0035) * mix(0.4, 1.0, fine); diffuseColor.rgb *= 0.74 + 0.28 * n + 0.14 * (b - 0.3); gFuzz = 0.5; }
  else if (c < 8.5) { gFuzz = -1.0; }
  else if (c < 9.5) { float t = sin((p.x + p.y * 1.7 + p.z) * 900.0) * clamp(1.6 - w * 1300.0, 0.0, 1.0); gH = t * 0.0006 * fine; diffuseColor.rgb *= 0.95 + 0.05 * t * fine + 0.08 * (hn(p * 34.0) - 0.5); gFuzz = 0.12; }
  else { float v = p.y * 30.0, r = floor(v), u = az * 10.0 + mod(r, 2.0) * 0.5; vec2 f = vec2(fract(u) - 0.5, fract(v)); float d = length(vec2(f.x * 1.15, f.y - 0.95)); float s = smoothstep(0.98, 0.72, d); gH = (1.0 - d) * 0.006 * s * fine; diffuseColor.rgb *= 0.66 + 0.42 * s * (0.75 + 0.25 * f.y); gWear = 0.05; } }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vHg.y + gWear, 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vHg.z;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (gH != 0.0) normal = hBump(normal, gH);')
      .replace('#include <opaque_fragment>', `{ float fr = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0); if (gFuzz > 0.0) outgoingLight += diffuseColor.rgb * (0.25 + reflectedLight.indirectDiffuse + reflectedLight.directDiffuse) * fr * fr * fr * gFuzz; else if (gFuzz < 0.0) outgoingLight = diffuseColor.rgb * 1.15; }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'headgear2';
  return m;
}
