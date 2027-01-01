// High-definition haircuts: the same twenty cuts of surfer-hair.js (same hairline, volume and silhouette), made of hair.
// Combed cuts carry strands that run the way they are combed, with separate locks over the cap and along every tail;
// curly cuts are real coils over a curled surface. Three levels of detail; the far one is the plain volume.
import * as THREE from 'three';
import { buildCut, skull, C, A } from './surfer-hair.js';
import { coil, finish, seeded } from './kid-hd.js';

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V = (...a) => new THREE.Vector3(...a);
// where combed hair is gathered (directions from the head's centre); none = it falls from the crown
const TIES = { pony: [[0, 0.9, -0.55]], bun: [[0, 1, -0.2]], twin: [[0.9, 0.3, -0.35]], buns: [[0.62, 0.8, -0.1]], puffs: [[0.64, 0.75, -0.12]], quiff: [[0, 0.55, -0.83]], sweep: [[-0.35, 0.75, -0.5]] };
const CURLY = new Set(['afro', 'flat']), STUBBLE = new Set(['buzz', 'mohawk', 'curlytop']), FALLS = new Set(['bowl', 'bob', 'lob', 'long']);
// cap columns/rows · locks over it · tail core sides/steps · thin locks per tail · ball rings · most coils, segments per turn
const TIER = {
  hero: { cols: 64, rows: 20, over: 150, ls: 9, ln: 18, sub: 7, ball: 26, coils: 720, turn: 8, k: 1 },
  game: { cols: 40, rows: 13, over: 70, ls: 7, ln: 12, sub: 4, ball: 18, coils: 250, turn: 6, k: 1.3 },
  far: { cols: 22, rows: 8, over: 0, ls: 5, ln: 7, sub: 0, ball: 10, coils: 0, turn: 0, k: 1 },
};

export function hdHaircut(name, tier, hat = false) {
  const D = TIER[tier] || TIER.game, rnd = seeded(name.length * 97 + 13);
  const pos = [], nor = [], col = [], paint = [], idx = [], uv = [], n3 = V(), curly = [], balls = [];
  const count = () => pos.length / 3;
  const vert = (p, n, c, k, u = 0, v = 0) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c, c, c); paint.push(k); uv.push(u, v); return count() - 1; };
  const along = (t) => 2.001 + 0.498 * Math.min(1, Math.max(0, t));
  /** A grid of points → smooth triangles. at(i, j) fills p and returns [shade, kind, u, v]. */
  const grid = (I, J, at, flip = false, keep = false) => {
    const base = count(), p = V(), P = [];
    for (let i = 0; i <= I; i++) for (let j = 0; j <= J; j++) { const a = at(i, j, p); P.push(p.clone()); vert(p, n3.set(0, 0, 0), ...a); }
    const R = J + 1, from = idx.length, e1 = V(), e2 = V();
    for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) { const a = i * R + j, b = a + R; for (const t of flip ? [[a, b, a + 1], [b, b + 1, a + 1]] : [[a, a + 1, b], [b, a + 1, b + 1]]) {
      e1.subVectors(P[t[1]], P[t[0]]); e2.subVectors(P[t[2]], P[t[0]]); e1.cross(e2); if (e1.lengthSq() < 1e-18) continue;
      idx.push(base + t[0], base + t[1], base + t[2]); for (const q of t) { nor[(base + q) * 3] += e1.x; nor[(base + q) * 3 + 1] += e1.y; nor[(base + q) * 3 + 2] += e1.z; } } }
    const seam = P[0].distanceTo(P[I * R]) < 1e-5 && P[R >> 1].distanceTo(P[I * R + (R >> 1)]) < 1e-5;   // closed round: one normal across the seam
    if (seam) for (let j = 0; j < R; j++) for (let c = 0; c < 3; c++) { const a = (base + j) * 3 + c, b = (base + I * R + j) * 3 + c; nor[a] = nor[b] = nor[a] + nor[b]; }
    for (let i = base; i < count(); i++) { n3.set(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); if (n3.lengthSq() < 1e-20) n3.subVectors(P[i - base], C); n3.normalize(); nor[i * 3] = n3.x; nor[i * 3 + 1] = n3.y; nor[i * 3 + 2] = n3.z; }
    if (keep) curly.push([from, idx.length]);
  };
  // ---- locks: a tapered body with strands along it
  const _q = V(), _t = V(), _a = V(), _b = V(), _n = V();
  /** path(t) → point; up = which way is out of the head; flat < 1 presses it onto the head. */
  const strand = (path, rad, { sides, steps, up, flat = 1, seed = rnd(), shade = () => 1, a0 = 0, a1 = 1 }) => {
    const su = seed * 3.1, sv = seed * 7.7;
    let t = 0, r = 0;
    grid(steps, sides, (i, j, p) => {
      const th = (j / sides) * Math.PI * 2;
      if (j === 0) {                                     // the ring's place and frame: once for all its points
        t = i / steps; r = Math.max(rad(t), 0.0002);
        path(t, _q); path(Math.min(1, t + 0.02), _t); path(Math.max(0, t - 0.02), _a); _t.sub(_a).normalize();
        up(_q, _n); _b.crossVectors(_t, _n).normalize(); _n.crossVectors(_b, _t).normalize();
      }
      p.copy(_q).addScaledVector(_b, Math.cos(th) * r).addScaledVector(_n, Math.sin(th) * r * flat);
      const s = Math.sin(th); return [shade(t) * (0.62 + 0.38 * sstep(-0.3, 0.8, flat < 1 ? s : 0.5 + 0.5 * s)), along(a0 + (a1 - a0) * t), su + Math.cos(th) * r, sv + Math.sin(th) * r];
    }, true);
  };
  const out = (q, n) => n.subVectors(q, C).normalize();

  const wavy = name === 'long' || name === 'lob';

  const pieces = {
    cap({ line, thick, flat }) {
      const tie = TIES[name], two = tie && tie[0][0] > 0.5, kind = CURLY.has(name) ? 'curl' : 'comb';
      if (STUBBLE.has(name)) return;                       // shaved close: the head's own painted stubble shows
      const falls = FALLS.has(name) || kind === 'curl';
      const limit = (az) => { const cz = Math.cos(az), sx = Math.sin(az); let lo = 0.02, hi = Math.PI - 0.05; for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (Math.cos(m) >= line(Math.sin(m) * cz, Math.sin(m) * sx)) lo = m; else hi = m; } return lo; };
      const d = V(), surf = (dir, u, o, lift = 0) => { o.copy(dir).multiplyScalar(skull(dir) + 0.003 + thick(dir, u) * (falls ? 1 - 0.75 * sstep(0.82, 1, u) : 1 - 0.93 * sstep(0.62, 1, u)) + lift).add(C); if (o.y > flat) o.y = flat + (o.y - flat) * 0.1; return o; };
      const pole = (s) => (tie ? V(...tie[0]).multiply(V(two ? s : 1, 1, 1)).normalize() : V(0, 1, -0.12).normalize());
      const frame = (s) => { const c = pole(s), x = V().crossVectors(V(0, 0, 1), c).normalize(), y = V().crossVectors(c, x); return { c, x, y }; };
      for (const s of two ? [1, -1] : [1]) {
        const F = frame(s), I = two ? D.cols / 2 : D.cols, J = D.rows + 1;
        grid(I, J, (i, j, p) => {
          const az = two ? (i / I) * Math.PI * s : (i / I) * Math.PI * 2, lo = limit(az), inner = j > D.rows, u = inner ? 1 : j / D.rows, t = u * lo;
          d.set(Math.sin(t) * Math.sin(az), Math.cos(t), Math.sin(t) * Math.cos(az));
          if (inner) p.copy(d).multiplyScalar(skull(d) - 0.006).add(C); else surf(d, u, p);
          const ca = d.dot(F.x), sa = d.dot(F.y), m = Math.hypot(ca, sa) || 1, th = Math.acos(Math.min(1, Math.max(-1, d.dot(F.c))));
          const part = two ? 0.55 + 0.45 * sstep(0, 0.10, Math.abs(d.x)) : 1;
          const c = (inner ? 0.5 : 0.62 + 0.30 * (1 - u)) * part * (D.over && kind === 'comb' ? 0.8 : 1.08);
          return [c, kind === 'comb' ? along(th / 2.4) : 1, (ca / m) * 0.11, (sa / m) * 0.11];
        }, two && s < 0, kind === 'curl');
      }
      if (kind !== 'comb' || !D.over) return;
      // separate locks lie over it, each from the gathering point (or crown) out to the hairline
      const q = V(), per = Math.round(D.over / (two ? 2 : 1)), steps = wavy ? D.ln + 2 : D.ln - 4;
      for (const s of two ? [1, -1] : [1]) { const F = frame(s); for (let k = 0; k < per; k++) {
        const layer = k % 3, az = ((k + rnd() * 0.7) / per) * Math.PI * 2 * (layer + 1) * 1.0, bend = (rnd() - 0.5) * 0.22;
        const dirAt = (th, o) => { const a = az + bend * th; return o.copy(F.c).multiplyScalar(Math.cos(th)).addScaledVector(F.x, Math.cos(a) * Math.sin(th)).addScaledVector(F.y, Math.sin(a) * Math.sin(th)); };
        const inside = (o) => o.y >= line(o.z, o.x) && (!two || o.x * s > 0.004);
        let end = 0.15; while (end < 2.7 && inside(dirAt(end, q))) end += 0.04;
        if (end < 0.4) continue;
        const from = falls || !tie ? (layer === 0 ? 0.06 : layer === 1 ? 0.25 : 0.5) * end : 0.05, tip = falls ? end + 0.02 + 0.05 * rnd() : end - 0.01;
        const width = (0.0085 + 0.0055 * rnd()) * (falls ? 1.15 : 0.95) * D.k, lift = wavy ? 0.0045 + 0.004 * rnd() : 0.0005 + 0.0022 * rnd() * (falls ? 1.5 : 1);
        const u = (o) => { const a = Math.atan2(o.x, o.z); return Math.min(1, Math.acos(Math.min(1, o.y)) / limit(a)); };
        strand((t, o) => { const th = from + (tip - from) * t; dirAt(th, q); surf(q, falls ? Math.min(0.86, u(q)) : u(q), o, lift * Math.sin(Math.PI * Math.min(1, t * 1.1))); return o; },
          (t) => width * Math.sin(Math.PI * (0.10 + 0.9 * t)) ** 0.6 * (falls ? 1 - 0.55 * t : 1 + 0.5 * sstep(0.6, 1, t)) * (0.25 + 0.75 * sstep(0, 0.2, t)), { sides: 5, steps, up: out, flat: 0.34, shade: (t) => (0.8 + 0.25 * rnd() * 0 + 0.2 * sstep(0, 0.4, t)) * (0.82 + 0.3 * ((k * 0.618) % 1)), a0: from / 2.4, a1: tip / 2.4 });
      } }
    },
    lock(pts, r0, r1) {
      pts = pts.map((p) => [...p]); if (r1 < 0.0035) { const d = V(...pts[0]).sub(C); d.setLength(d.length() - 0.012).add(C); pts[0] = d.toArray(); }   // rooted in the scalp
      if (wavy) { const p = pts[0], d = V(p[0] * 0.85, Math.max(0.055, p[1] - C.y + 0.075), (p[2] - C.z) * 0.95).normalize(); pts.unshift(d.multiplyScalar(skull(d) + 0.006).add(C).toArray()); }   // long hair starts high, under the rest
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), rad = (t) => (r0 + (r1 - r0) * t * t) * (wavy ? 0.35 + 0.65 * sstep(0, 0.34, t) : 1), tail = curve.getLength() > 0.15 || r1 > 0.007, len = Math.min(1, curve.getLength() / 0.3);
      const upAt = (q, n) => { n.subVectors(q, C); n.y *= 0.3; return n.normalize(); };
      if (!tail && D.sub) {                                 // a short stiff lock: one body, fluted into thinner ones that meet at the tip
        const n = 9, tw = (rnd() - 0.5) * 0.3, ph = rnd() * 6, p = V(), T = V(), U = V(), B = V(), U0 = V(1, 0, 0), sides = D.ls * 3, su = rnd() * 3, out = (t) => r0 * (t < 0.12 ? 0.85 + t * 1.25 : 1) * Math.pow(Math.max(0, 1 - ((t - 0.12) / 0.88) ** 2 * (t > 0.12)), r1 > 0.004 ? 0.45 : 0.9) + 0.0002;
        grid(D.ln, sides, (i, j, o) => {
          const t = i / D.ln, th = (j / sides) * Math.PI * 2, f = Math.cos(n * th + ph + tw * t * 3), f2 = Math.cos(5 * th + ph * 2), r = (r1 > 0.004 ? out(t) : Math.max(rad(t), 0.0002)) * (1 + 0.018 * f + 0.02 * f2);
          curve.getPointAt(t, p); curve.getTangentAt(t, T); if (i === 0 && j === 0) upAt(p, U0); U.copy(U0); B.crossVectors(T, U).normalize(); U.crossVectors(B, T);
          o.copy(p).addScaledVector(B, Math.cos(th) * r).addScaledVector(U, Math.sin(th) * r);
          return [(0.62 + 0.38 * sstep(0, 0.3, t)) * (0.90 + 0.05 * f + 0.05 * f2), along(len * t), su + Math.cos(th) * r0, Math.sin(th) * r0];
        }, true);
        return;
      }
      strand((t, o) => curve.getPointAt(t, o), (t) => rad(t) * (D.sub ? 0.86 : 1) * (t < 1 ? 1 : 0.3), { sides: D.ls, steps: D.ln, up: upAt, shade: (t) => (D.sub ? 0.62 : 0.9) * (0.75 + 0.25 * sstep(0, 0.25, t)), a1: len });
      const tan = V(), b = V(), n = V();
      for (let k = 0; k < D.sub; k++) {
        const ph = (k / D.sub) * Math.PI * 2 + rnd() * 0.5, tw = (rnd() - 0.5) * 1.6, stop = 0.84 + 0.16 * rnd(), w = 0.52 + 0.16 * rnd(), loose = 0.35 + 0.5 * rnd();
        strand((t, o) => { const s = t * stop; curve.getPointAt(s, o); curve.getTangentAt(s, tan); upAt(o, n); b.crossVectors(tan, n).normalize(); n.crossVectors(b, tan);
          const a = ph + tw * t, r = rad(s) * (0.56 + 0.10 * Math.sin(t * 5 + k)) + 0.006 * loose * t * t; return o.addScaledVector(b, Math.cos(a) * r).addScaledVector(n, Math.sin(a) * r); },
        (t) => rad(t * stop) * w * (1 - 0.94 * sstep(0.45, 1, t)) * (0.55 + 0.45 * sstep(0, 0.12, t)), { sides: 5, steps: D.ln - 2, up: upAt, shade: (t) => (0.78 + 0.22 * sstep(0, 0.3, t)) * (0.86 + 0.24 * rnd() * 0 + 0.22 * ((k * 0.618) % 1)), a1: len * stop });
      }
    },
    ball(x, y, z, rx, ry, rz, curl) {
      const c = V(x, y, z), ax = V().subVectors(c, V(C.x, C.y - 0.02, C.z)).normalize(), e = V().crossVectors(ax, Math.abs(ax.y) > 0.9 ? V(0, 0, 1) : V(0, 1, 0)).normalize(), f = V().crossVectors(ax, e), I = D.ball, J = Math.round(D.ball * 0.6);
      const dir = (th, az, o) => o.copy(ax).multiplyScalar(Math.cos(th)).addScaledVector(e, Math.cos(az) * Math.sin(th)).addScaledVector(f, Math.sin(az) * Math.sin(th)), q = V();
      const roll = !curl && D.sub > 0 && rx > 0.04;
      balls.push({ c, r: [rx, ry, rz] });
      grid(I, J, (i, j, p) => { const az = (i / I) * Math.PI * 2, th = (j / J) * Math.PI; dir(th, az, q); const k = (roll ? 0.9 : 1) * (1 + (curl ? 0.07 : 0) * Math.sin(q.x * 13) * Math.sin(q.y * 13 + 1) * Math.sin(q.z * 13 + 2));
        p.set(x + q.x * rx * k, y + q.y * ry * k, z + q.z * rz * k); return curl ? [0.72 + 0.28 * sstep(-0.6, 0.5, q.y), 1] : [(roll ? 0.66 : 0.95) * (0.7 + 0.3 * sstep(2.6, 1.4, th)), along(az / 7), th * rx, 0]; }, true, !!curl);
      if (!roll) return;
      // a bun is hair wound round itself: one lock turning from the base up to the middle
      const turns = 3.2, r = rx * 0.27, steps = Math.round(turns * (D.turn ? D.turn * 2.2 : 8));
      for (let s = 0; s < 2; s++) strand((t, o) => { dir(2.0 - 1.85 * t ** 0.9, t * turns * Math.PI * 2 + s * Math.PI, q); return o.set(x + q.x * rx * 0.84, y + q.y * ry * 0.84, z + q.z * rz * 0.84); },
        (t) => r * (1 - 0.35 * t) * (0.4 + 0.6 * sstep(0, 0.08, t)), { sides: 7, steps, up: (p, n) => n.subVectors(p, c).normalize(), shade: () => 1, a1: turns });
    },
  };
  if (!buildCut(name, pieces)) return null;

  // ---- coils over the curled pieces
  if (D.coils && curly.length && !hat) {
    const tri = [], a = V(), b = V(), c = V(), n = V(), o = V(); let area = 0;
    const load = (i, t) => t.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const hidden = (p) => { _q.subVectors(p, C); if ((_q.x / A[0]) ** 2 + (_q.y / A[1]) ** 2 + (_q.z / A[2]) ** 2 < 0.98) return true; return balls.some((B) => ((p.x - B.c.x) / B.r[0]) ** 2 + ((p.y - B.c.y) / B.r[1]) ** 2 + ((p.z - B.c.z) / B.r[2]) ** 2 < 0.82); };
    for (const [s, e] of curly) for (let t = s; t < e; t += 3) { load(idx[t], a); load(idx[t + 1], b); load(idx[t + 2], c); o.copy(a).add(b).add(c).divideScalar(3); if (hidden(o)) continue; const w = b.clone().sub(a).cross(n.subVectors(c, a)).length() / 2; area += w; tri.push([idx[t], idx[t + 1], idx[t + 2], area]); }
    const loose = name === 'curlytop' ? 1.75 : 1, want = area * (tier === 'hero' ? 9500 : 4200) / loose ** 2, N = Math.min(D.coils, Math.round(want)), big = loose * D.k * Math.sqrt(Math.max(1, want / N)) ** 0.75;
    const add = (x, y, z, nx, ny, nz, s, k) => { pos.push(x, y, z); nor.push(nx, ny, nz); col.push(s, s, s); paint.push(k); uv.push(0, 0); };
    for (let k = 0, t = 0; k < N; k++) {
      const at = ((k + rnd()) / N) * area; while (t < tri.length - 1 && tri[t][3] < at) t++;
      const [i0, i1, i2] = tri[t]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      load(i0, a); load(i1, b); load(i2, c); o.copy(a).multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v);
      n.set(nor[i0 * 3] + nor[i1 * 3] + nor[i2 * 3], nor[i0 * 3 + 1] + nor[i1 * 3 + 1] + nor[i2 * 3 + 1], nor[i0 * 3 + 2] + nor[i1 * 3 + 2] + nor[i2 * 3 + 2]).normalize();
      o.addScaledVector(n, -0.003); const f = sstep(-0.01, 0.06, o.distanceTo(C) - 0.125) * 0.6 + 0.4;
      n.x += (rnd() - 0.5) * 1.4; n.y += (rnd() - 0.5) * 1.4; n.z += (rnd() - 0.5) * 1.4; n.normalize();
      coil(add, idx, count, o, n, big * (0.8 + 0.4 * rnd()), f, D.turn, 3, rnd);
    }
  }
  return finish(pos, nor, col, paint, idx, uv);
}
