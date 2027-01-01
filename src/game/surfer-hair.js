// Haircuts for the new head, built from three simple pieces in model space: a cap that follows the skull down to a
// hairline, soft balls (buns, puffs) and tapered locks (tails, spikes). One mesh per haircut, one material.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const C = new THREE.Vector3(0, 1.262, 0.004), A = [0.124, 0.128, 0.128];
let HD = null;                                        // the high-definition pieces (kid-hair.js) while one of its cuts is built
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const skull = (d) => 1 / Math.hypot(d.x / A[0], d.y / A[1], d.z / A[2]);

/** A shell over the skull. line(z) = how low the hair goes (direction y) facing z (+1 face, -1 back). */
function cap({ line, thick = () => 0.012, flat = 9, cols = 72, rows = 22 }) {
  if (HD) return HD.cap({ line, thick, flat });
  const pos = [], idx = [], d = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= cols; i++) {
    const az = (i / cols) * Math.PI * 2, cz = Math.cos(az), sx = Math.sin(az);
    // the hairline for this direction: the lowest y that still satisfies y >= line(z)
    let lo = 0.02, hi = Math.PI - 0.05;
    for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (Math.cos(m) >= line(Math.sin(m) * cz, Math.sin(m) * sx)) lo = m; else hi = m; }
    for (let j = 0; j <= rows + 1; j++) {
      const inner = j > rows;                              // the last row turns in, so the edge has no gap
      const t = inner ? lo : (j / rows) * lo;
      d.set(Math.sin(t) * sx, Math.cos(t), Math.sin(t) * cz);
      const u = inner ? 1 : j / rows;
      const r = skull(d) + (inner ? -0.006 : 0.003 + thick(d, u) * (1 - 0.75 * sstep(0.82, 1, u)));
      v.copy(d).multiplyScalar(r).add(C);
      if (v.y > flat) v.y = flat + (v.y - flat) * 0.1;
      pos.push(v.x, v.y, v.z);
    }
  }
  const R = rows + 2;
  for (let i = 0; i < cols; i++) for (let j = 0; j < R - 1; j++) {
    const a = i * R + j, b = a + R;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function ball(x, y, z, rx, ry = rx, rz = rx, curl = 0) {
  if (HD) return HD.ball(x, y, z, rx, ry, rz, curl);
  const g = new THREE.SphereGeometry(1, curl ? 28 : 18, curl ? 20 : 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i);
    const k = 1 + curl * Math.sin(a * 13) * Math.sin(b * 13 + 1) * Math.sin(c * 13 + 2);
    p.setXYZ(i, x + a * rx * k, y + b * ry * k, z + c * rz * k);
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

/** A tapered lock along a curve through `pts`, from radius r0 to r1. */
function lock(pts, r0, r1 = 0.003, sides = 10, steps = 18) {
  if (HD) return HD.lock(pts, r0, r1);
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, steps, 1, sides, false), p = g.attributes.position, at = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, r = r0 + (r1 - r0) * u * u;
    curve.getPointAt(u, at);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      v.fromBufferAttribute(p, k).sub(at).multiplyScalar(r).add(at);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

/** A point on the skull in direction (x, y, z), lifted by `out`. */
function on(x, y, z, out = 0) {
  const d = new THREE.Vector3(x, y, z).normalize();
  return d.multiplyScalar(skull(d) + out).add(C).toArray();
}

// hairlines: forehead height in front, how far down the sides and the nape
const short = (z) => -0.05 + 0.62 * sstep(0.1, 0.8, z);
const framed = (side, front = 0.5) => (z) => side + (front - side) * sstep(0.35, 0.75, z);
const wave = (amp, f) => (d) => 0.014 + amp * Math.sin(d.x * f) * Math.sin(d.y * f * 0.8 + 2) * Math.sin(d.z * f + 1);

const STYLES = {
  buzz: () => [cap({ line: short, thick: () => 0.002 })],
  sweep: () => [cap({ line: short, thick: (d, u) => 0.012 + 0.016 * sstep(-0.3, 0.8, d.x) * sstep(0, 0.6, d.z) * (1 - u * 0.4) }),
    lock([on(-0.5, 0.8, 0.45, 0.01), on(0.05, 0.75, 0.75, 0.03), on(0.55, 0.52, 0.68, 0.022), on(0.85, 0.3, 0.45, 0.008)], 0.027)],
  quiff: () => [cap({ line: short, thick: (d) => 0.007 + 0.014 * sstep(0.5, 0.95, d.y) }),
    ...[-0.034, 0, 0.034].map((x) => lock([[x, 1.37, 0.045], [x * 1.1, 1.425, 0.085], [x * 0.9, 1.44, 0.045], [x * 0.5, 1.41, -0.02]], 0.027, 0.006))],
  spikes: () => [cap({ line: short, thick: () => 0.01 }),
    ...[[0, 1, 0.1], [0.5, 0.85, 0.2], [-0.5, 0.85, 0.2], [0.25, 0.85, 0.6], [-0.25, 0.85, 0.6], [0, 0.8, -0.55], [0.6, 0.55, -0.4], [-0.6, 0.55, -0.4], [0.8, 0.6, 0.15], [-0.8, 0.6, 0.15], [0.3, 0.9, -0.3], [-0.3, 0.9, -0.3]]
      .map(([x, y, z]) => lock([on(x, y, z, -0.004), on(x, y, z, 0.035), on(x * 1.05 + 0.08, y, z + 0.12, 0.066)], 0.027, 0.001))],
  mohawk: () => [cap({ line: short, thick: () => 0.0015 }),
    ...[0.75, 0.4, 0.05, -0.3, -0.62, -0.9].map((z, i) => { const y = Math.sqrt(Math.max(0.15, 1 - z * z)), h = 0.064 - Math.abs(i - 2) * 0.006;
      return lock([on(0, y, z, -0.006), on(0, y, z, h * 0.6), on(0, y + 0.02, z - 0.12, h)], 0.029, 0.002); })],
  flat: () => [cap({ line: short, thick: (d) => 0.006 + 0.075 * sstep(0.35, 0.8, d.y), flat: 1.428, rows: 30 })],
  bowl: () => [cap({ line: framed(0.12, 0.42), thick: (d) => 0.022 + 0.008 * d.y })],
  bob: () => [cap({ line: framed(-0.72, 0.46), thick: (d) => 0.02 + 0.012 * sstep(0.2, -0.6, d.y) })],
  lob: () => [cap({ line: framed(-0.8, 0.55), thick: wave(0.012, 11) }),
    ...[-1, 1].flatMap((s) => [lock([on(s, -0.45, 0.15, 0.012), [s * 0.14, 1.12, 0.02], [s * 0.128, 1.075, 0.045]], 0.034, 0.008),
      lock([on(s * 0.55, -0.4, -0.8, 0.01), [s * 0.085, 1.11, -0.11], [s * 0.1, 1.07, -0.09]], 0.038, 0.01)])],
  long: () => [cap({ line: framed(-0.7, 0.56), thick: wave(0.008, 9) }),
    ...[[-0.105, -0.04], [-0.062, -0.095], [0, -0.11], [0.062, -0.095], [0.105, -0.04]].map(([x, z]) => lock([[x, 1.24, z], [x * 1.15, 1.14, z - 0.025], [x * 1.05, 1.04, z - 0.02], [x * 1.2, 0.97, z + 0.005]], 0.042, 0.008)),
    ...[-1, 1].map((s) => lock([[s * 0.118, 1.27, 0.035], [s * 0.135, 1.17, 0.035], [s * 0.118, 1.08, 0.05], [s * 0.13, 1.02, 0.055]], 0.026, 0.005))],
  pony: () => [cap({ line: short, thick: () => 0.012 }), ball(0, 1.385, -0.072, 0.034),
    lock([[0, 1.385, -0.075], [0.02, 1.43, -0.16], [0.06, 1.33, -0.19], [0.09, 1.2, -0.17], [0.12, 1.13, -0.14]], 0.05, 0.004)],
  twin: () => [cap({ line: short, thick: () => 0.012 }), ...[-1, 1].flatMap((s) => [ball(s * 0.128, 1.3, -0.04, 0.026),
    lock([[s * 0.128, 1.3, -0.04], [s * 0.168, 1.3, -0.055], [s * 0.176, 1.2, -0.045], [s * 0.156, 1.1, -0.02]], 0.037, 0.004)])],
  bun: () => [cap({ line: short, thick: () => 0.01 }), ball(0, 1.42, -0.028, 0.05, 0.045, 0.05)],
  buns: () => [cap({ line: short, thick: () => 0.011 }), ball(-0.096, 1.39, -0.01, 0.05), ball(0.096, 1.39, -0.01, 0.05)],
  puffs: () => [cap({ line: short, thick: () => 0.01 }), ball(-0.11, 1.372, -0.015, 0.062, 0.062, 0.062, 0.14), ball(0.11, 1.372, -0.015, 0.062, 0.062, 0.062, 0.14)],
  afro: () => [ball(0, 1.325, -0.04, 0.152, 0.122, 0.132, 0.1), cap({ line: (z) => 0.02 + 0.56 * sstep(0.1, 0.8, z), thick: () => 0.014 })],
  curlytop: () => [cap({ line: short, thick: () => 0.003 }),
    ...[[0, 1, 0.2], [0.35, 0.95, 0.35], [-0.35, 0.95, 0.35], [0.12, 0.85, 0.6], [-0.2, 0.84, 0.6], [0.45, 0.88, -0.05], [-0.45, 0.88, -0.05], [0.15, 0.95, -0.35], [-0.2, 0.92, -0.4], [0, 1, -0.08], [0.25, 1, 0.05], [-0.25, 1, 0.05], [0.4, 0.8, 0.45], [-0.45, 0.8, 0.42]]
      .map(([x, y, z], i) => { const p = on(x, y, z, 0.012); const r = 0.031 + 0.004 * (i % 3); return ball(p[0], p[1], p[2], r, r, r, 0.16); })],
};

export const HAIR_CUTS = Object.keys(STYLES);

/** The mesh of one haircut in model space (positions, normals, index). `bald` and `crop` are handled by the caller. */
export function haircut(name) {
  const make = STYLES[name];
  if (!make) return null;
  const parts = make().map((g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; });
  return mergeGeometries(parts);
}
/** The same haircut made by other builders ({ cap, ball, lock }): they receive the measures above, piece by piece. */
export function buildCut(name, pieces) {
  if (!STYLES[name]) return false;
  HD = pieces; try { STYLES[name](); } finally { HD = null; }
  return true;
}
