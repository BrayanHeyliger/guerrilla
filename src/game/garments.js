// WATER RUMBLE — the wardrobe: real garments over the plain tee and shorts of character-outfit.js. Trousers, leggings,
// long sleeves, collars, belts, coat tails, boots and shoes, one skinned mesh per look (same material, same draw call).
// Everything is built in kid space at the rest pose and then fitted to the body with the rest of the cloth, so it
// follows every pose. Colours: the costume's own (character-style.js); the team colour stays on the collar, the left
// sleeve, the trouser piping and the tank.
import * as THREE from 'three';
import { CS, MC, PART } from './character-mats.js';
import * as K from './character-geo.js';
import { CUT, legSpec2, armSpec, TEE_TOP } from './character-outfit.js';
import { SUITS, BOTTOMS, TOPS } from './character-style.js';
import { TOP } from './garment-spec.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, PI = Math.PI;
const C = { gold: '#f2c14e', steel: '#c9ced6', black: '#17171c', leather: '#4a2c1a', white: '#fbf8f2', navy: '#1b2338' };

export function* garmentSteps(B, lv, spec) {
  const X = kit(B, lv);
  if (spec.legs) for (const s of ['L', 'R']) { trouser(X, s, spec.legs); yield; }
  if (spec.arms) for (const s of ['L', 'R']) { sleeve(X, s, spec.arms, spec.suit); yield; }
  if (spec.shoe) { shoes(X, spec.shoe); yield; }
  if (spec.suit) { DRESS[spec.suit]?.(X, SUITS[spec.suit]); yield; }
  if (spec.top) { TOPDRESS[TOP[spec.top]]?.(X, TOPS[spec.top]); yield; }
  if (spec.pants) { PANTS[spec.pants]?.(X, BOTTOMS[spec.pants]); yield; }
}

// ---- kit -----------------------------------------------------------------------------------------------------------
function kit(B, lv) {
  const { lerp, sstep, gauss, n1, clamp, cl } = CUT, lvF = CUT.RES[lv].fold, hi = lv >= 3, mid = lv >= 1;
  const q = (n) => Math.max(3, Math.round(n * [0.4, 0.55, 0.65, 1, 1.15][lv]));          // segment count at this detail
  const paint = (col) => (typeof col === 'number' ? { ex: col } : { ex: CS.white, color: col });
  const put = (g, col, mc, o = {}) => B.add(g, { uv: true, v3: cl(o.part ?? PART.none, mc ?? MC.twill, o.v ?? 0), ...paint(col), weights: o.weights || CUT.onTeeWeights, ...(o.bone ? { bone: o.bone, weights: undefined } : {}) });
  /** point on the chest / waist: th 0 = front, + = the kid's left */
  const S = (th, y, off = 0) => { const p = CUT.teeBase(th, y, new V3()), n = CUT.teeNormal(p.x, p.z, p.y, new V3()); return p.addScaledVector(n, off + CUT.teeFold(p, lvF, 0)); };
  const frame = (th, y, off) => { const p = CUT.teeBase(th, y, new V3()), n = CUT.teeNormal(p.x, p.z, p.y, new V3()), D = CUT.teeFold(p, lvF, 0), Y = new V3(0, 1, 0).addScaledVector(n, -n.y).normalize(); p.addScaledVector(n, off + D); return { p, n, Y, X: new V3().crossVectors(Y, n) }; };
  const stick = (g, th, y, off, roll = 0) => { const f = frame(th, y, off); if (roll) g.rotateZ(roll); return K.placeBasis(g, f.X, f.Y, f.p); };
  const fixW = (th, y) => { const p = CUT.teeBase(th, y, new V3()), w = CUT.onTeeWeights(p); return () => w.map((e) => [...e]); };
  return {
    B, lv, hi, mid, q, lvF, put, S, frame, stick, fixW,
    /** round thing facing out: [r, h] profile from the cloth outwards */
    disc(th, y, prof, col, mc, off = 0.001, seg = 12) { if (lv < 1) return; const g = K.lathe(prof, q(seg)); g.rotateX(PI / 2); stick(g, th, y, off); put(g, col, mc, { weights: fixW(th, y) }); },
    button(th, y, r, col, mc = MC.plastic, off = 0.001) { if (lv < 1) return; this.disc(th, y, [[0, r * 0.28], [r * 0.55, r * 0.26], [r * 0.72, r * 0.42], [r * 0.95, r * 0.34], [r, 0], [0, 0]].reverse(), col, mc, off, 11); },
    /** rounded box lying on the cloth */
    box(th, y, rx, ry, rz, col, mc = MC.plastic, off = 0, roll = 0, e = 0.32) { if (lv < 1 && Math.max(rx, ry) < 0.018) return; const g = K.superEllipsoid(rx, ry, rz, e, e, q(12), q(7)); stick(g, th, y, off + rz * 0.55, roll); put(g, col, mc, { weights: fixW(th, y) }); },
    /** strip lying on the cloth between two angles (a = b + 2pi: all the way round); y(u), half width w(u) */
    strip({ a = 0, b = TAU, y, w, t = 0.003, n = 40, col, mc, part, off = 0.0004, v = 0, weights }) {
      const closed = b - a > TAU - 1e-3, N = q(n), yy = typeof y === 'function' ? y : () => y, ww = typeof w === 'function' ? w : () => w, rows = [];
      const prof = hi ? [[-1, -0.002], [-1.01, t * 0.55], [-0.9, t], [0, t * 1.08], [0.9, t], [1.01, t * 0.55], [1, -0.002]] : [[-1, -0.002], [-0.94, t], [0.94, t], [1, -0.002]];
      for (const [k, o] of prof) rows.push(Array.from({ length: closed ? N : N + 1 }, (_, i) => { const u = i / N; return S(lerp(a, b, u), yy(u) + k * ww(u), off + o); }));
      put(K.gridGeo(rows, { wrapU: closed, outward: (p, o) => o.set(0, p.y, -0.012), uv: (i, j) => [i / N, j / (prof.length - 1)] }), col, mc, { part, v, weights });
    },
    /** strip down the front or back: x(u) across, from y0 to y1, half width w(u), both as functions of u 0..1 */
    drop({ x = () => 0, y0, y1, w, t = 0.003, n = 12, col, mc, off = 0.001, back = false, r = 0.105 }) {
      const N = q(n), M = hi ? 4 : 2, top = [], ww = typeof w === 'function' ? w : () => w, xx = typeof x === 'function' ? x : () => x;
      const at = (u, k, o) => { const X0 = xx(u) + k * ww(u), th = Math.asin(clamp(X0 / r, -0.95, 0.95)); return S(back ? PI - th : th, lerp(y0, y1, u), off + o); };
      const rows = [Array.from({ length: N + 1 }, (_, i) => at(i / N, -1, -0.002))];
      for (let j = 0; j <= M; j++) { const k = lerp(-1, 1, j / M); rows.push(Array.from({ length: N + 1 }, (_, i) => at(i / N, k, t * (1 - 0.25 * k * k)))); }
      rows.push(Array.from({ length: N + 1 }, (_, i) => at(i / N, 1, -0.002)));
      put(K.gridGeo(rows, { wrapU: false, outward: (p, o) => o.set(0, p.y, back ? 0.05 : -0.05), uv: (i, j) => [i / N, j / (M + 2)] }), col, mc);
    },
    /** tube along a closed loop: centre(th), out and up directions of its section */
    loop({ at, r, n = 44, m = 8, col, mc, weights, part, lump = 0, squash = 1, outward }) {
      const N = q(n), M = Math.max(4, q(m)), P = Array.from({ length: N }, (_, i) => at((i / N) * TAU)), rr = typeof r === 'function' ? r : () => r, rows = [];
      const c = P.reduce((s, p) => s.add(p), new V3()).multiplyScalar(1 / N);
      const T = P.map((p, i) => P[(i + 1) % N].clone().sub(P[(i + N - 1) % N]).normalize());
      for (let j = 0; j < M; j++) { const ph = (j / M) * TAU; rows.push(P.map((p, i) => { const o = p.clone().sub(c); o.addScaledVector(T[i], -o.dot(T[i])).normalize(); const u = new V3().crossVectors(o, T[i]).normalize(); const R = rr((i / N) * TAU) * (1 + lump * (n1(i * 1.7 + j * 9.1, 7) * 2 - 1)); return p.clone().addScaledVector(o, Math.cos(ph) * R).addScaledVector(u, Math.sin(ph) * R * squash); })); }
      rows.push(rows[0].map((p) => p.clone()));
      const near = (p, o) => { let b = 0, d = 1e9; for (let i = 0; i < N; i++) { const e = P[i].distanceToSquared(p); if (e < d) { d = e; b = i; } } return o.copy(P[b]); };
      put(K.gridGeo(rows, { wrapU: true, outward: outward || near, uv: (i, j) => [i / N, j / M] }), col, mc, { weights, part });
    },
    tube(pts, r, col, mc, o = {}) { if (lv < 1 && (typeof r === 'function' ? r(0.5) : r) < 0.0075) return; const sw = K.sweep(pts, { seg: q(o.seg ?? 14), radial: Math.max(4, q(o.radial ?? 7)), capSteps: hi ? 3 : 1, radius: typeof r === 'function' ? r : () => r, flat: o.flat ?? 1, outward: o.outward || ((P, v) => v.set(P.x, 0, P.z + 0.01)) }); put(sw.geo, col, mc, { ...o, weights: o.weights }); },
    ball(p, r, col, mc, o = {}) { if (lv < 1 && r < 0.0125) return; const g = K.superEllipsoid(r, r * (o.sy ?? 1), r * (o.sz ?? 1), 1, 1, q(o.n ?? 10), q((o.n ?? 10) * 0.7)); g.translate(p.x, p.y, p.z); put(g, col, mc, o); },
  };
}
const neckW = () => [['chest', 0.86], ['neck', 0.14]];
/** point at the neckline: out from it and up */
function neck(th, out, up) { const p = CUT.teeBase(th, TEE_TOP, new V3()), f = Math.max(0, Math.cos(th)); p.y -= 0.012 * f * f * f * f; return p.add(new V3(Math.sin(th) * out, up, Math.cos(th) * out)); }

// ---- trousers and sleeves --------------------------------------------------------------------------------------------
const _legs = {}, leg = (s) => (_legs[s] ||= legSpec2(s)), _arms = {}, arm = (s) => (_arms[s] ||= armSpec(s));
const legW = (s, s2, front = 0.5) => { const L = leg(s), { sstep, lerp } = CUT, wt = CUT.thighW(s2), wS = sstep(L.sK - 0.034, L.sK + lerp(0.03, 0.036, front), s2), wA = sstep(L.sA - 0.004, L.sA + 0.03, s2); return [['hips', 1 - wt], ['thigh' + s, wt * (1 - wS)], ['shin' + s, wt * wS * (1 - wA)], ['foot' + s, wt * wS * wA]]; };
const armW = (s, s2) => { const A = arm(s), { sstep } = CUT, wF = sstep(A.sE - 0.026, A.sE + 0.03, s2); return [['uArm' + s, 1 - wF], ['fArm' + s, wF]]; };
const FR = {};
/** metres down the leg at height y */
function legAt(s, y) { const L = leg(s); let a = 0, b = L.sA + 0.04; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (L.path.at(m, FR).C.y > y) a = m; else b = m; } return a; }

/** Section of a trouser leg: ring(y, off) → points (0 = inseam, half way = outer seam, like the shorts' own leg). */
function legRing(X, s, L) {
  const { lerp, sstep, gauss, n1, pos } = CUT, sx = s === 'L' ? 1 : -1, N = Math.round(CUT.RES[X.lv].shorts[0] / 8) * 4, lvF = X.lvF, hem = L.hem, Lg = leg(s), yK = 0.347, tuck = L.end === 'tuck' || L.end === 'wrap' || L.end === 'elastic';
  const R = { straight: [0.0665, 0.0605, 0.061], taper: [0.0655, 0.056, 0.0475], baggy: [0.071, 0.069, 0.066], puffy: [0.074, 0.0735, 0.068], slim: [0.0635, 0.0505, 0.043], tight: [0.06, 0.05, 0.04] }[L.fit];
  const c0 = new V3(), y0 = CUT.SHX.yHem + 0.019;
  return (y, off = 0) => {
    const s2 = legAt(s, y), fr = Lg.path.at(s2, {});
    CUT.trouserC(y, sx, c0); const k = sstep(y0, y0 - 0.1, y), cx = lerp(c0.x, fr.C.x, k), cz = lerp(c0.z, fr.C.z, k);
    const d = y - hem;
    let r = y > yK ? lerp(R[0], R[1], sstep(y0 - 0.02, yK + 0.02, y)) : lerp(R[1], R[2], sstep(yK - 0.01, Math.max(hem, 0.12), y));
    r = lerp(CUT.trouserR(y), r, sstep(y0, y0 - 0.06, y));
    if (L.end === 'elastic' || L.end === 'wrap') r = lerp(r, 0.047, sstep(0.03, 0.006, d)) + 0.006 * gauss(d - 0.045, 0.02);
    if (L.end === 'ring') r = lerp(r, 0.058, sstep(0.022, 0.004, d));
    if (L.end === 'tuck') r = lerp(r, 0.046, sstep(0.05, 0.0, d)) + 0.007 * gauss(d - 0.06, 0.022);
    return Array.from({ length: N }, (_, i) => {
      const psi = (i / N) * TAU, cs = Math.cos(psi), sn = Math.sin(psi), fwd = sx > 0 ? sn : -sn;   // fwd: + = front of the leg
      let rr = r;
      if (L.fit === 'slim') { const [a, b] = Lg.sec(Math.atan2(fwd, -cs), s2); rr = Math.max(r - 0.004 * CUT.pos(fwd), Math.hypot(a, b) * 1.13 + 0.003); }
      if (L.fit === 'tight') { const th = Math.atan2(fwd, -cs), [a, b] = Lg.sec(th, s2); rr = Math.hypot(a, b) * 1.13 + 0.0026; }
      else {
        const back = pos(-fwd), front = pos(fwd), ph = n1(psi * 1.1, 3 + sx) * 3;
        rr += lvF * (0.0042 * gauss(y - yK, 0.03) * Math.pow(back, 1.5) * Math.sin((y - yK) / 0.021 * TAU + ph)                     // creases behind the knee
          + 0.0016 * gauss(y - yK - 0.055, 0.03) * front * Math.sin((y - yK) / 0.03 * TAU + psi)                                       // drag over the knee
          + 0.002 * Math.sin(psi * 3 + y * 26 + sx) * sstep(y0, y0 - 0.06, y)
          + (tuck ? 0.0032 : 0.0026) * gauss(d - (tuck ? 0.05 : 0.022), 0.026) * Math.sin(d / 0.0175 * TAU + ph * 1.3 + psi) * (0.45 + 0.55 * front));   // the cloth breaks over the shoe
        if (L.fit === 'puffy') rr += lvF * 0.0042 * Math.sin((y - hem) / 0.042 * TAU);
        if (L.cargo) rr += 0;
      }
      rr += off; return new V3(cx - sx * rr * cs, y, cz + (sx > 0 ? 1 : -1) * rr * sn);
    });
  };
}
const axisOf = (s) => (p, o) => leg(s).path.at(legAt(s, p.y), FR) && o.copy(FR.C).setY(p.y);
function trouser(X, s, L) {
  const { sstep } = CUT, { lv, hi, put } = X, ring = legRing(X, s, L), y0 = L.top ?? CUT.SHX.yHem + (L.under ? 0.045 : 0.0192), n = [6, 9, 12, 24, 28][lv];
  const ys = K.densitySamples(n, L.hem, y0, (y) => 1 + 1.3 * CUT.gauss(y - 0.347, 0.045) + 0.9 * CUT.gauss(y - L.hem - 0.03, 0.03)).reverse(), rows = ys.map((y) => ring(y)), sv = ys.map((y) => legAt(s, y)), N = rows[0].length, sH = sv[sv.length - 1];
  const edge = (list) => { for (const [dy, off] of list) { rows.push(ring(L.hem, off).map((p) => p.setY(p.y + dy))); sv.push(sH + 0.001); } };
  if (L.end === 'torn') { const last = rows[rows.length - 1]; for (let i = 0; i < N; i++) last[i].y += 0.016 * CUT.n1(i * 5.3, 11) - 0.006; }
  edge(hi ? [[-0.0014, -0.0006], [-0.0018, -0.0026], [0.0, -0.0044], [0.014, -0.0048]] : [[-0.0014, -0.002], [0.01, -0.0045]]);
  if (L.top) { rows.unshift(ring(L.top, -0.003)); sv.unshift(sv[0]); }
  const g = K.gridGeo(rows, { wrapU: true, outward: axisOf(s), uv: (i, j) => [i / N, sv[j]] }), U = g.attributes.uv;
  const sx = s === 'L' ? 1 : -1, w = (p, i) => legW(s, U.getY(i), 0.5 + 0.5 * Math.sin(U.getX(i) * TAU) * sx);
  put(g, CS.shorts, L.fit === 'tight' ? MC.jersey : L.fit === 'puffy' ? MC.satin : MC.twill, { part: PART.trouser, v: sH, weights: w });
  const band = (y, h, t, col, mc, prof) => {
    const P = prof || [[-h, 0], [-h, t], [-h * 0.8, t * 1.1], [h * 0.8, t * 1.1], [h, t], [h, 0]], rw = P.map(([dy, o]) => ring(y, o).map((p) => p.setY(p.y + dy)));
    const b = K.gridGeo(rw, { wrapU: true, outward: axisOf(s), uv: (i, j) => [i / N, j / (P.length - 1)] }), s2 = legAt(s, y); put(b, col, mc, { weights: () => legW(s, s2) });
  };
  if (L.end === 'cuff') band(L.hem + 0.012, 0.0125, 0.0042, CS.shorts, MC.twill);                       // turned-up cuff
  else if (L.end === 'hem' && !L.under && L.fit !== 'tight' && lv >= 1) band(L.hem + 0.0035, 0.0022, 0.0012, CS.team, MC.twill);   // team piping
  else if (L.end === 'elastic') band(L.hem + 0.009, 0.0095, 0.0015, CS.shorts, MC.rib);
  else if (L.end === 'ring') band(L.hem + 0.006, 0.0085, 0.0045, CS.metal, MC.metal);
  else if (L.end === 'sock') band(L.top - 0.012, 0.0125, 0.003, CS.team, MC.rib);
  else if (L.end === 'wrap' && lv >= 1) for (let k = 0; k < 4; k++) band(L.hem - 0.004 - k * 0.0135 + 0.03, 0.0066, 0.0034 - k * 0.0002, '#22222a', MC.jersey);
  if (L.cargo) for (const c of [1]) {   // side pocket with its flap
    const at = (y, a) => { const r = ring(y, 0), i = ((0.5 + a) * N + N) % N, i0 = Math.floor(i), f = i - i0; return r[i0].clone().lerp(r[(i0 + 1) % N], f); }, ax = axisOf(s), o = new V3();
    for (const [y1, y2, t, h] of [[0.415, 0.325, 0.006, 0.105], [0.42, 0.392, 0.0095, 0.112]]) {
      const M = X.q(5), Q = X.q(7), rw = []; for (let j = 0; j <= M + 2; j++) { const v = CUT.clamp((j - 1) / M, 0, 1), y = CUT.lerp(y1, y2, v), lip = j === 0 || j === M + 2; rw.push(Array.from({ length: Q + 3 }, (_, i) => { const u = CUT.clamp((i - 1) / Q, 0, 1), e = lip || i === 0 || i === Q + 2; const p = at(y, CUT.lerp(-h, h, u)); ax(p, o); const d = p.clone().sub(o).setY(0).normalize(); return p.addScaledVector(d, e ? -0.001 : t); })); }
      const pg = K.gridGeo(rw, { wrapU: false, outward: ax, uv: (i, j) => [i / (Q + 2), j / (M + 2)] }), s2 = legAt(s, 0.37); put(pg, CS.shorts, MC.twill, { weights: () => legW(s, s2) });
    }
    if (lv >= 1) { const p = at(0.4, 0), d = p.clone().sub(ax(p, o)).setY(0).normalize(); X.ball(p.addScaledVector(d, 0.011), 0.0036, C.steel, MC.metal, { n: 7, weights: () => legW(s, legAt(s, 0.37)) }); }
  }
}
function armRing(X, s, fit) {
  const A = arm(s), { lerp, sstep, gauss, n1, pos } = CUT, L = CUT.SLEEVE.L, end = A.sW - 0.006, lvF = X.lvF, N = Math.round(CUT.RES[X.lv].sleeve[0] * 0.9);
  return (x, off = 0, n = N) => {
    const fr = A.path.at(x, {}), d = end - x; let r = lerp(0.0474, { loose: 0.0415, knit: 0.0425, puffy: 0.05, wrap: 0.041, tight: 0.036 }[fit], sstep(L - 0.01, A.sE, x));
    if (fit === 'loose' || fit === 'wrap') r = lerp(r, 0.0345, sstep(A.sE + 0.03, end, x));
    if (fit === 'knit') r = lerp(r, 0.0315, sstep(0.035, 0.018, d)) + 0.003 * gauss(d - 0.045, 0.016);
    if (fit === 'puffy') r = lerp(r, 0.032, sstep(0.04, 0.012, d)) + 0.006 * gauss(d - 0.055, 0.025);
    return Array.from({ length: n }, (_, i) => {
      const th = (i / n) * TAU, c = Math.cos(th), sn = Math.sin(th), [a, b] = A.sec(th, x), k = Math.hypot(a, b); let rr = r;
      if (fit === 'tight') rr = lerp(0.0474, k * 1.1 + 0.0028, sstep(L - 0.012, L + 0.035, x));
      else {
        rr = Math.max(rr, k + 0.004);
        rr += lvF * (0.0034 * gauss(x - A.sE, 0.026) * Math.pow(pos(sn), 1.5) * Math.sin((x - A.sE) / 0.017 * TAU + n1(th, 5) * 2)      // inside of the elbow
          + 0.0022 * gauss(d - 0.03, 0.02) * Math.sin(d / 0.0135 * TAU + th * 1.3) + 0.0013 * Math.sin(th * 3 + x * 40));
        if (fit === 'puffy') rr += lvF * 0.0028 * Math.sin(x / 0.034 * TAU + 0.5 * c);
      }
      rr += off; return fr.C.clone().addScaledVector(fr.l, c * rr).addScaledVector(fr.f, sn * rr);
    });
  };
}
function sleeve(X, s, fit, suit) {
  const { lv, hi, put, q } = X, A = arm(s), ring = armRing(X, s, fit), x0 = CUT.SLEEVE.L - 0.006, x1 = A.sW - 0.006, n = [6, 8, 11, 20, 24][lv];
  const xs = K.densitySamples(n, x0, x1, (x) => 1 + 1.2 * CUT.gauss(x - A.sE, 0.03) + 0.8 * CUT.gauss(x1 - x - 0.02, 0.02)), rows = xs.map((x) => ring(x, 0.0006 * CUT.sstep(x0 + 0.01, x0, x))), sv = [...xs], N = rows[0].length;
  for (const [dx, off] of hi ? [[0.0016, -0.0008], [0.0016, -0.0028], [-0.012, -0.0036]] : [[0.001, -0.002], [-0.01, -0.0034]]) { rows.push(ring(x1 + dx, off)); sv.push(x1 + 0.001); }
  const out = (p, o) => { let b = x0, d = 1e9; for (let x = x0; x <= x1; x += 0.012) { const e = A.path.at(x, FR).C.distanceToSquared(p); if (e < d) { d = e; b = x; } } return o.copy(A.path.at(b, FR).C); };
  const g = K.gridGeo(rows, { wrapU: true, outward: out, uv: (i, j) => [i / N, sv[j]] }), U = g.attributes.uv;
  put(g, CS.shirt, fit === 'knit' ? MC.knit : fit === 'puffy' ? MC.satin : MC.jersey, { part: PART.longSleeve, v: x1, weights: (p, i) => armW(s, U.getY(i)) });
  const sz = suit === 4 ? { col: C.white, mc: MC.fur, r: 0.0105, x: 0.012, l: 0.16 } : null;
  X.cuff = X.cuff || {}; X.cuff[s] = { ring, x1, N, out };
  const band = (x, h, t, col, mc) => { const P = [[-h, 0], [-h, t], [h, t], [h, 0]]; put(K.gridGeo(P.map(([d, o]) => ring(x + d, o)), { wrapU: true, outward: out, uv: (i, j) => [i / N, j / 3] }), col, mc, { weights: () => armW(s, x) }); };
  X.armBand = X.armBand || {}; X.armBand[s] = band;
  if (sz) furRing(X, ring(x1 - sz.x), sz.r, sz.col, () => armW(s, x1), sz.l);
  else if (fit === 'knit' || fit === 'puffy') band(x1 - 0.009, fit === 'knit' ? 0.013 : 0.0095, fit === 'knit' ? 0.0042 : 0.0014, suit === 6 ? '#1d7a44' : CS.team, fit === 'knit' ? MC.knit : MC.rib);
  else if (fit === 'wrap' && lv >= 1) for (let k = 0; k < 4; k++) band(x1 - 0.012 - k * 0.0145, 0.0072, 0.0026, '#2a2a33', MC.jersey);
}
/** thick fur trim along a ring of points */
function furRing(X, P, r, col, weights, lump = 0.16) { const N = P.length, at = (th) => { const f = (th / TAU) * N, i = Math.floor(f) % N, k = f - Math.floor(f); return P[i].clone().lerp(P[(i + 1) % N], k); }; X.loop({ at, r, n: Math.max(18, N), m: 9, col, mc: MC.fur, weights, lump }); }

/** the other foot (normals included) */
function mirror(g) { const P = g.attributes.position, N = g.attributes.normal, ix = g.index.array; for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } for (let q = 0; q < ix.length; q += 3) { const t = ix[q + 1]; ix[q + 1] = ix[q + 2]; ix[q + 2] = t; } return g; }

// ---- shoes -----------------------------------------------------------------------------------------------------------
function shoes(X, o) {
  const { lv, hi, q } = X, { lerp, sstep, gauss, pos, clamp, SK, skUpper, skUpperN, skOutline, skCollar, skSpring } = CUT, B = X.B;
  const k = o.kind, nP = q(40), nT = q(9), soft = k === 'tabi' || k === 'paw', big = k === 'clown' ? 1.3 : 1;
  const H = { dress: 0.012, sneaker: 0.021, high: 0.019, boot: 0.02, elf: 0.008, moon: 0.03, clown: 0.02, tabi: 0.007, paw: 0.008, clog: 0.022, stud: 0.01, fin: 0.007 }[k], grow = { moon: 0.012, paw: 0.013, clown: 0.007, boot: 0.0065, clog: 0.0065, high: 0.0055, sneaker: 0.0055 }[k] ?? 0.0042;
  const dc = CS.shoe, sole = k === 'dress' ? CS.outsole : CS.sole, mcU = { dress: MC.plastic, clown: MC.plastic, boot: MC.leather, tabi: MC.jersey, paw: MC.fur, elf: MC.twill, moon: MC.satin, clog: MC.rubber, stud: MC.plastic, fin: MC.rubber }[k] ?? MC.leather;
  const toe = (p, zl) => {   // the toe of each shoe
    const f = sstep(0.03, 0.125, zl);
    if (k === 'elf') { const g = sstep(0.07, 0.125, zl); p.z += 0.045 * f * f; p.y += 0.062 * g * g * g; p.x *= 1 - 0.72 * g; p.z -= 0.03 * g * g * g * g; }
    else if (k === 'dress' || k === 'stud') { p.x *= 1 - 0.1 * f; p.z += 0.01 * f; }
    else if (k === 'clown') { p.z += 0.07 * f * f; p.x *= 1 + 0.32 * gauss(zl - 0.1, 0.05); p.y += 0.03 * gauss(zl - 0.1, 0.035) * sstep(0.018, 0.035, p.y); }
    else if (k === 'fin') { p.z += 0.085 * f * f; p.x *= 1 + 0.75 * f; p.y *= 1 - 0.55 * f; }
    else if (k === 'paw') { p.y += 0.008 * gauss(zl - 0.09, 0.04) * sstep(0.01, 0.03, p.y); }
    return p;
  };
  const nn = new V3(), up = (ph, t, h = 0) => { const p = skUpper(ph, t, new V3()); skUpperN(ph, t, nn); p.addScaledVector(nn, grow + h); p.y += H - 0.02; const zl = skOutline(ph, 0, new V3()).z - SK.cz; return toe(p, lerp(zl, Math.min(zl, 0.06), t)); };
  const top = o.top ?? { high: 0.135, moon: 0.165, tabi: 0.12, paw: 0.115 }[k] ?? 0;
  const ank = (ph, y, out = 0) => { const r = lerp(0.036, Math.min(0.058, 0.043 + (y - 0.12) * 0.13), sstep(0.095, 0.15, y)) + grow * 0.5 + out + (k === 'moon' ? 0.012 : 0); return new V3(Math.sin(ph) * r, y, -0.004 + (y - 0.098) * 0.085 + Math.cos(ph) * r * 1.06); };
  const part = (g, col, mc, pid = PART.none, v = 0) => {
    for (const [s, sx] of [['L', 1], ['R', -1]]) {
      const F = K.REST['foot' + s], m = g.clone(), P = m.attributes.position;
      for (let i = 0; i < P.count; i++) { const y = P.getY(i), f = lerp(CUT.FOOT_K * big ** 0.3, 1, sstep(0.09, 0.14, y)); P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); }
      if (sx < 0) mirror(m); m.translate(F.x, 0, F.z);
      X.put(m, col, mc, { part: pid, v, weights: (p) => { const zl = p.z - F.z, a = sstep(0.088, 0.125, p.y), w = k === 'fin' || k === 'clown' ? 0.55 : 1, t = w * sstep(0.056, 0.092, zl) * sstep(0.1, 0.06, p.y); return [['toe' + s, t * (1 - a)], ['foot' + s, (1 - t) * (1 - a)], ['shin' + s, a]]; } });
    }
  };
  const phis = Array.from({ length: nP }, (_, i) => (i / nP) * TAU), inside = (p, o2) => o2.set(0, Math.min(p.y, 0.05), p.y > 0.1 ? -0.004 : clamp(p.z, -0.04, 0.13));
  // upper, closed into the ankle or up a shaft
  { const rows = [phis.map((ph) => { const p = skOutline(ph, 0.001, new V3()), zl = p.z - SK.cz; p.y = H + 0.002 + skSpring(zl) * (soft ? 1 : 0.8); return toe(p, zl); })]; for (let j = 0; j <= nT; j++) rows.push(phis.map((ph) => up(ph, j / nT * 0.97)));
    const c = phis.map((ph) => skCollar(ph, new V3()));
    if (top) { const n = q(8); for (let j = 1; j <= n; j++) { const y = lerp(0.104, top, j / n), w = k === 'boot' ? 0.0022 * Math.sin(j * 2.4) * (1 - j / n) * X.lvF : k === 'moon' ? 0.004 * Math.sin(j * 1.9) : 0; rows.push(phis.map((ph) => ank(ph, y, w * (0.6 + 0.4 * Math.cos(ph))))); } rows.push(phis.map((ph) => ank(ph, top + 0.001, -0.003)), phis.map((ph) => ank(ph, top - 0.02, -0.0045))); }
    else { const lip = k === 'dress' || k === 'stud' || k === 'elf' ? 0.098 : 0.103; rows.push(phis.map((ph, i) => c[i].clone().add(new V3(Math.sin(ph) * (0.006 + grow), lip - 0.098 + 0.003 * pos(-Math.cos(ph)), Math.cos(ph) * (0.006 + grow)))), phis.map((ph, i) => c[i].clone().add(new V3(Math.sin(ph) * 0.003, lip - 0.099, Math.cos(ph) * 0.003))), phis.map((ph, i) => c[i].clone().add(new V3(0, -0.016, 0)))); }
    part(K.gridGeo(rows, { wrapU: true, outward: inside, uv: (i, j) => [i / nP, j / rows.length] }), dc, mcU); }
  // sole: welt, side wall and bottom
  { const e = { moon: 0.016, clown: 0.01, paw: 0.01, sneaker: 0.0075, high: 0.006, clog: 0.008, boot: 0.008 }[k] ?? 0.003, at = (ph, ins, y) => { const p = skOutline(ph, ins, new V3()), zl = p.z - SK.cz; p.y = y + skSpring(zl) * (soft ? 1 : 0.8); return toe(p, zl); };
    const P = [[-0.006, 0.0], [e - 0.002, 0.0008], [e, 0.004], [e + (k === 'sneaker' ? 0.0015 : 0), H * 0.6], [e - 0.001, H + 0.003], [e - 0.004, H + 0.0055], [-0.006, H + 0.006]], rows = P.map(([i, y]) => phis.map((ph) => at(ph, i, k === 'dress' && y > 0.001 ? y + 0.007 * sstep(0.02, -0.02, Math.cos(ph)) : y)));
    part(K.gridGeo(rows, { wrapU: true, poles: { start: new V3(0, 0.003, SK.cz) }, outward: (p, o2) => o2.set(0, H * 0.6, clamp(p.z, -0.03, 0.15)), uv: (i, j) => [i / nP, j / (P.length - 1)] }), sole, MC.rubber); }
  // patches following the upper
  const patch = (nu, nv, map, h, col, mc) => { nu = q(nu); nv = q(nv); const rows = []; for (let j = 0; j <= nv + 2; j++) { const v = clamp((j - 1) / nv, 0, 1), lip = j === 0 || j === nv + 2; rows.push(Array.from({ length: nu + 3 }, (_, i) => { const u = clamp((i - 1) / nu, 0, 1); return up(...map(u, v), lip || i === 0 || i === nu + 2 ? -0.0012 : h); })); } part(K.gridGeo(rows, { wrapU: false, outward: inside, uv: (i, j) => [i / nu, j / nv] }), col, mc); };
  const strapAt = (t0, w, h, col, mc, a = 1.5) => patch(12, 2, (u, v) => { const ph = lerp(-a, a, u); return [ph, clamp(lerp(0.1, t0, Math.max(0, Math.cos(ph * 0.92)) ** 0.8) + (v - 0.5) * w, 0, 0.99)]; }, h, col, mc);
  if (lv < 1) return;
  if (k === 'sneaker' || k === 'high') {
    patch(16, 3, (u, v) => { const ph = lerp(-1.05, 1.05, u); return [ph, lerp(0, 0.33 + 0.12 * Math.cos(ph * 1.5) ** 2, v)]; }, 0.0014, o.bones ? '#eeeadf' : CS.sole, MC.leather);
    patch(12, 3, (u, v) => { const ph = lerp(PI - 1.1, PI + 1.1, u), d = Math.abs(ph - PI); return [ph, lerp(0, 0.72 - 0.3 * sstep(0.35, 1.1, d), v)]; }, 0.0014, CS.team, MC.leather);
    for (const sd of [1, -1]) patch(12, 2, (u, v) => { const ph = sd * lerp(0.95, 2.1, u); return [ph, clamp(0.22 + 0.36 * u + (v - 0.5) * (o.run ? 0.3 : 0.17) * Math.sin(PI * Math.pow(u, 0.7)), 0, 1)]; }, 0.0018, o.run ? CS.sole : CS.team, MC.print);
    if (o.strap) { strapAt(0.72, 0.16, 0.004, CS.sole, MC.webbing); strapAt(0.9, 0.12, 0.004, CS.sole, MC.webbing); }
    else for (let i = 0; i < (k === 'high' ? 5 : 4); i++) { const t = 0.6 + i * 0.095, a = 0.2 + i * 0.03, pts = [-1, -0.4, 0.4, 1].map((x) => (t < 0.97 ? up(x * a * 1.5, t, 0.0035) : ank(x * a * 2.4, 0.108 + (t - 0.97) * 0.17, 0.003))); const sw = K.sweep(pts, { seg: q(6), radial: 5, capSteps: 1, radius: () => 0.0028, flat: 0.55, outward: (P, o2) => o2.set(P.x * 0.4, 1, 0.4) }); part(sw.geo, CS.lace, MC.lace); }
  } else if (k === 'dress') { patch(14, 1, (u, v) => { const ph = lerp(-1.2, 1.2, u); return [ph, 0.4 + v * 0.05 + 0.1 * Math.cos(ph * 1.3) ** 2]; }, 0.0012, CS.shoe, MC.plastic); for (let i = 0; i < 3; i++) { const t = 0.68 + i * 0.1, sw = K.sweep([-1, 0, 1].map((x) => up(x * 0.24, t, 0.003)), { seg: q(5), radial: 4, capSteps: 1, radius: () => 0.0019, outward: (P, o2) => o2.set(0, 1, 0.4) }); part(sw.geo, CS.lace, MC.lace); } }
  else if (k === 'boot') {
    const ringAt = (y, h, t, col, mc) => { const P = [[-h, 0], [-h, t], [h, t], [h, 0]]; part(K.gridGeo(P.map(([d, e]) => phis.map((ph) => ank(ph, y + d, e))), { wrapU: true, outward: (p, o2) => o2.set(0, p.y, 0), uv: (i, j) => [i / nP, j / 3] }), col, mc); };
    if (o.toe) patch(16, 3, (u, v) => { const ph = lerp(-1, 1, u); return [ph, lerp(0, 0.46 + 0.1 * Math.cos(ph * 1.5), v)]; }, 0.0028, '#3a2415', MC.leather);
    for (let i = 0; i < (o.straps || 0); i++) { ringAt(0.118 + i * 0.03, 0.0065, 0.0035, C.black, MC.leather); const b = K.superEllipsoid(0.008, 0.008, 0.003, 0.3, 0.3, q(8), 4), p = ank(1.35, 0.118 + i * 0.03, 0.006); b.rotateY(1.35); b.translate(p.x, p.y, p.z); part(b, C.steel, MC.metal); }
    if (o.band) ringAt(top - 0.022, 0.009, 0.0022, '#e6f02a', MC.print);
    if (o.fold) { const P = [[0.001, -0.002], [0.003, 0.003], [-0.004, 0.011], [-0.03, 0.0105], [-0.032, 0.006]]; part(K.gridGeo(P.map(([d, e]) => phis.map((ph) => ank(ph, top + d * (o.fold > 1 ? 0.8 : 1), e))), { wrapU: true, outward: (p, o2) => o2.set(0, p.y, 0), uv: (i, j) => [i / nP, j / 4] }), o.fold > 1 ? CS.sole : CS.shoe, MC.leather); }
    if (o.fur) { const N = q(24), M = q(8), rows = []; for (let j = 0; j <= M; j++) { const a = (j / M) * TAU; rows.push(Array.from({ length: N }, (_, i) => { const r = 0.0125 * (0.85 + 0.3 * CUT.n1(i * 2.3 + (j % M) * 7.1, 3)); return ank((i / N) * TAU, top - 0.004 + Math.sin(a) * r * 1.1, 0.003 + Math.cos(a) * r); })); } part(K.gridGeo(rows, { wrapU: true, outward: (p, o2) => { const l = Math.hypot(p.x, p.z); o2.set(p.x / l * 0.057, top - 0.004, p.z / l * 0.06); }, uv: (i, j) => [i / N, j / M] }), C.white, MC.fur); }
    strapAt(0.66, 0.1, 0.0018, CS.shoe, MC.leather);
  } else if (k === 'elf') { const g = K.superEllipsoid(0.0095, 0.0095, 0.0095, 1, 1, q(9), q(7)), p = up(0, 0.02, 0.004); g.translate(0, p.y + 0.008, p.z - 0.004); part(g, C.gold, MC.metal); const P = []; for (let j = 0; j <= 2; j++) P.push(phis.map((ph, i) => { const c = skCollar(ph, new V3()), z = Math.abs(((i / nP) * 8) % 1 - 0.5) * 2; return c.add(new V3(Math.sin(ph) * (0.01 + j * 0.007), 0.007 - j * 0.006 * (0.4 + 1.5 * z), Math.cos(ph) * (0.01 + j * 0.007))); })); part(K.gridGeo(P, { wrapU: true, outward: new V3(0, 0, 0), uv: (i, j) => [i / nP, j / 2] }), '#d4202c', MC.twill); }
  else if (k === 'moon') { for (const t of [0.35, 0.62]) strapAt(t, 0.13, 0.004, CS.strap, MC.webbing, 1.7); const P = [[-0.011, 0], [-0.011, 0.006], [0.011, 0.006], [0.011, 0]]; part(K.gridGeo(P.map(([d, e]) => phis.map((ph) => ank(ph, 0.148 + d, e))), { wrapU: true, outward: (p, o2) => o2.set(0, p.y, 0), uv: (i, j) => [i / nP, j / 3] }), CS.metal, MC.metal); }
  else if (k === 'clown') { patch(18, 4, (u, v) => { const ph = lerp(-1.15, 1.15, u); return [ph, lerp(0, 0.5 + 0.06 * Math.cos(ph), v)]; }, 0.002, CS.sole, MC.plastic); for (const sd of [1, -1]) { const g = K.superEllipsoid(0.014, 0.0095, 0.005, 1, 0.8, q(9), q(6)); g.rotateY(sd * 0.3); g.translate(sd * 0.014, 0.098, 0.05); part(g, '#2f6bff', MC.satin); } }
  else if (k === 'tabi') { strapAt(0.5, 0.09, 0.0016, CS.sole, MC.webbing, 1.4); patch(3, 6, (u, v) => [-0.16 + (u - 0.5) * 0.05, v * 0.55], 0.0012, CS.outsole, MC.rubber); }
  else if (k === 'paw') for (const x of [-0.55, 0, 0.55]) { const g = K.superEllipsoid(0.0105, 0.0095, 0.019, 0.9, 1, q(8), q(6)), p = up(x * 0.9, 0.06, 0); g.translate(p.x, 0.017, p.z + 0.006); part(g, '#f4ecd0', MC.plastic); }
  else if (k === 'clog') { strapAt(0.93, 0.1, 0.0035, CS.sole, MC.rubber, 2.6); for (const [a, t] of [[-0.35, 0.45], [0, 0.42], [0.35, 0.45], [-0.25, 0.62], [0.25, 0.62]]) { const g = K.lathe([[0, 0.0012], [0.0042, 0.0012], [0.005, 0]], q(8)), p = up(a, t, 0); skUpperN(a, t, nn); K.alongAxis(g, p, nn.clone().negate()); part(g, CS.outsole, MC.rubber); } }
  else if (k === 'stud') { for (const sd of [1, -1]) for (let i = 0; i < 2; i++) patch(6, 1, (u, v) => [sd * (1.1 + i * 0.35 + u * 0.1), clamp(0.15 + u * 0.55 + v * 0.07, 0, 1)], 0.0016, CS.sole, MC.print); for (const [x, z] of [[0.022, 0.12], [-0.022, 0.12], [0.03, 0.075], [-0.028, 0.075], [0.02, -0.03], [-0.02, -0.03]]) { const g = K.lathe([[0, -0.006], [0.0042, -0.006], [0.006, 0.004], [0, 0.004]], 6); g.translate(x, 0.004, z); part(g, CS.sole, MC.plastic); } }
  else if (k === 'fin') for (let i = -1; i <= 1; i++) { const pts = [[0.05], [0.1], [0.16]].map(([z], j) => new V3(i * (0.012 + j * 0.016), 0.058 - j * 0.017, z)); const sw = K.sweep(pts, { seg: q(8), radial: 5, capSteps: 1, radius: (t) => 0.0042 * (1 - 0.4 * t), outward: (P, o2) => o2.set(0, 1, 0) }); part(sw.geo, CS.sole, MC.rubber); }
}

// ---- pieces shared by several looks ------------------------------------------------------------------------------------
/** belt with its buckle, loops and tip, at the hem of the top */
function belt(X, col, { y = 0.712, h = 0.0115, t = 0.0042, mc = MC.leather, buckle = C.gold, size = 1, loops = 0, off = 0.0016, holes = false } = {}) {
  X.strip({ y, w: h, t, n: 48, col, mc, off });
  if (buckle && X.mid) {
    const w = 0.0165 * size, hh = (h + 0.0045), o = off + t;
    for (const s of [1, -1]) { X.box(s * w / 0.117, y, 0.0026, hh, 0.0026, buckle, MC.metal, o); X.box(0, y + s * hh, w, 0.0026, 0.0026, buckle, MC.metal, o); }
    if (X.hi) X.box(0.004, y, 0.009 * size, 0.0014, 0.0016, buckle, MC.metal, o + 0.002);
    X.strip({ a: 0.2, b: 0.55, y, w: (u) => h * 0.86 * (u > 0.8 ? Math.sqrt(Math.max(0.05, 1 - ((u - 0.8) / 0.2) ** 2)) : 1), t: 0.0024, n: 10, col, mc, off: off + t });
  }
  for (let i = 0; i < loops; i++) { const th = (i + 0.5) / loops * TAU; X.box(th, y, 0.003, h + 0.003, 0.003, CS.shorts, MC.twill, off + t * 0.5); }
}
/** pointed shirt collar lying over the neckline */
function collar(X, col, { mc = MC.twill, drop = 0.034, gap = 0.1, stand = 0.02, spread = 0.5 } = {}) {
  const { lerp, sstep } = CUT, N = X.q(40), rows = [], th = (i) => gap + (TAU - 2 * gap) * (i / N), fr = (a) => Math.pow(sstep(1.0, 0.16, Math.min(a, TAU - a)), 1.1);
  const low = (a, o, k = 1) => { const f = fr(a), d = Math.min(a, TAU - a), sd = a < PI ? 1 : -1, b = d + spread * f * k * 0.35; return X.S(sd * b, lerp(0.9865, 0.9865 - drop, f) + (1 - k) * 0.018, o); };
  for (const f of [(a) => neck(a, -0.002, -0.004), (a) => neck(a, 0.0005, stand * 0.6), (a) => neck(a, 0.003, stand), (a) => neck(a, 0.0075, stand * 0.92), (a) => neck(a, 0.011, stand * 0.35).lerp(low(a, 0.0066, 0.5), 0.5), (a) => low(a, 0.0062), (a) => low(a, 0.0032)]) rows.push(Array.from({ length: N + 1 }, (_, i) => f(th(i))));
  X.put(K.gridGeo(rows, { wrapU: false, outward: (p, o) => o.set(0, p.y - 0.006, -0.008), uv: (i, j) => [i / N, j / 6] }), col, mc, { weights: (p) => (p.y > 0.99 ? neckW() : CUT.onTeeWeights(p)) });
  // the underside, so an open corner never shows a hole
  const back = [rows[5], rows[3]].map((r) => r.map((p) => p.clone().add(new V3(0, -0.0012, 0)))); X.put(K.gridGeo(back, { wrapU: false, flip: true }), col, mc, { weights: (p) => (p.y > 0.99 ? neckW() : CUT.onTeeWeights(p)) });
}
/** band standing round the neck */
function stand(X, col, { mc = MC.rib, h = 0.024, t = 0.0055, lean = 0.1, gap = 0, lump = 0 } = {}) {
  const N = X.q(40), P = [[0.001, -0.0135], [t * 1.15, -0.0095], [t * 1.15, h * 0.5], [t * 0.8 + lean * h, h * 0.96], [t * 0.3 + lean * h, h + 0.0012], [-t * 0.2 + lean * h, h * 0.9], [-0.001, h * 0.3]], n = gap ? N + 1 : N;
  X.put(K.gridGeo(P.map(([o, u]) => Array.from({ length: n }, (_, i) => { const a = gap + (TAU - 2 * gap) * (i / N); return neck(a, o + lump * Math.sin(i * 2.1), u); })), { wrapU: !gap, outward: (p, o) => { const a = Math.atan2(p.x, p.z); return o.copy(neck(a, t * 0.4, h * 0.45)); }, uv: (i, j) => [i / N, j / 6] }), col, mc, { part: mc === MC.rib ? PART.collar : PART.none, weights: neckW });
}
function tie(X, col, { y1 = 0.79, w = 0.0125, mc = MC.satin } = {}) {
  X.drop({ y0: 0.972, y1, w: (u) => (u > 0.9 ? w * (1 - (u - 0.9) / 0.1 * 0.9) : 0.0055 + (w - 0.0055) * Math.pow(u / 0.9, 0.8)), t: 0.0045, n: 14, col, mc, off: 0.003 });
  X.box(0, 0.9755, 0.0095, 0.0095, 0.0062, col, mc, 0.002, 0, 0.7);
}
/** skirt of a coat from the waist over the hips: th gap at the front */
function tails(X, col, { y0 = 0.72, y1 = 0.585, gap = 0.18, flare = 0.02, mc = MC.twill, line = null, trim = null } = {}) {
  const { lerp, sstep } = CUT, N = X.q(44), M = X.q(8), m = 64, rows = [], sr = (y) => CUT.shRing(Math.max(y, 0.63), m), at = (r, a, y, o) => { const f = (((a / TAU) % 1 + 1) % 1) * m, i = Math.floor(f) % m, k = f - Math.floor(f), A = r[i], Bp = r[(i + 1) % m], x = lerp(A[0], Bp[0], k), z = lerp(A[1], Bp[1], k), l = Math.hypot(x, z + 0.008); return new V3(x * (1 + o / l), y, z + (z + 0.008) * o / l); };
  const W = (p) => { const t = 0.9 * sstep(0.69, 0.56, p.y) * sstep(0.02, 0.07, Math.abs(p.x)); return [['hips', 1 - t], [p.x > 0 ? 'thighL' : 'thighR', t]]; };
  const make = (o0) => { const r = []; for (let j = 0; j <= M; j++) { const v = j / M, y = lerp(y0, y1, v), ring = sr(y); r.push(Array.from({ length: N + 1 }, (_, i) => { const a = gap + (TAU - 2 * gap) * (i / N); return at(ring, a, y + 0.004 * v * Math.sin(a * 2), o0 + 0.006 + flare * v * v + X.lvF * 0.004 * v * Math.sin(a * 7)); })); } return r; };
  const A = make(0), Bk = make(-0.0032); rows.push(...A, ...Bk.reverse());
  X.put(K.gridGeo(rows, { wrapU: false, outward: (p, o) => o.set(0, p.y, -0.01), uv: (i, j) => [i / N, j / (2 * M + 1)] }), col, mc, { weights: W });
  for (const e of [0, N]) { const side = [A.map((r) => r[e]), [...Bk].reverse().map((r) => r[e])]; X.put(K.gridGeo(side, { wrapU: false, outward: new V3(e ? 0.05 : -0.05, 0.65, 0) }), col, mc, { weights: W }); }
  if (trim) for (const e of [0, N]) X.tube(A.filter((_, i) => i % 2 === 0 || i === M).map((r) => r[e].clone()), trim.r, trim.col, trim.mc, { weights: W, seg: 10 });
  if (trim) { const L = A[M]; X.tube(L.filter((_, i) => i % 3 === 0 || i === N).map((p) => p.clone()), trim.r, trim.col, trim.mc, { weights: W, seg: 40 }); }
}
/** sleeveless waistcoat, open at the front by `gap` */
function vest(X, col, gap, mc) { X.strip({ a: gap, b: TAU - gap, y: 0.797, w: 0.095, t: 0.0045, n: 44, col, mc }); for (const bk of [false, true]) for (const s of [1, -1]) X.drop({ x: (u) => s * (0.07 - 0.016 * u), y0: 0.985, y1: 0.885, w: (u) => 0.02 + 0.014 * u, t: 0.0045, n: 8, col, mc, back: bk, off: 0.0006 }); }
const zip = (X, { y0 = 0.99, y1 = 0.72, col = C.steel, pull = true }) => { X.drop({ y0, y1, w: 0.0026, t: 0.0028, n: 16, col, mc: MC.metal, off: 0.0012 }); if (pull && X.mid) X.box(0, y0 - 0.018, 0.0032, 0.0085, 0.0018, col, MC.metal, 0.004); };
const pocket = (X, x, y, rx, ry, col, { flap = true, mc = MC.twill, t = 0.003, btn = null } = {}) => { const th = Math.asin(x / 0.115); X.box(th, y, rx, ry, t, col, mc, 0.0002, 0, 0.16); if (flap) X.box(th, y + ry * 0.72, rx * 1.08, ry * 0.34, t, col, mc, t * 0.7, 0, 0.2); if (btn) X.button(th, y + ry * 0.62, 0.0036, btn, MC.metal, t * 2 + 0.001); };
const starGeo = (r, d, q) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, R = i % 2 ? r * 0.48 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: d * 0.5, bevelSize: r * 0.08, bevelSegments: 1, steps: 1 }); return K.finalize(g); };
const badge = (X, th, y, g, col, mc = MC.metal, off = 0.001) => { X.stick(g, th, y, off); X.put(g, col, mc, { weights: X.fixW(th, y) }); };
const epaulets = (X, col, bars, n) => { for (const s of [1, -1]) { const th = s * PI / 2; const P = [0.05, 0.085, 0.118].map((x, i) => { const y = [0.9935, 0.983, 0.9665][i]; return new V3(s * x, y + 0.008, -0.012); }); X.tube(P, 0.013, col, MC.twill, { flat: 0.3, seg: 6, outward: (p, o) => o.set(0, 1, 0), weights: CUT.onTeeWeights }); for (let i = 0; i < n && X.mid; i++) { const p = P[1].clone().lerp(P[2], 0.2 + i * 0.26); X.tube([p.clone().add(new V3(0, 0.0045, -0.011)), p.clone().add(new V3(0, 0.0052, 0)), p.clone().add(new V3(0, 0.0045, 0.011))], 0.0023, bars, MC.satin, { seg: 4, outward: (q, o) => o.set(0, 1, 0), weights: CUT.onTeeWeights }); } } };

// ---- costumes -----------------------------------------------------------------------------------------------------------
const DRESS = {
  1(X, c) {   // vampire: tall lined collar, waistcoat with lapels, ruffled jabot, medallion and tail coat
    const N = X.q(36), rows = [], g = 0.5, H = (a) => 0.03 + 0.028 * CUT.sstep(0.4, 1.3, Math.min(a, TAU - a));
    for (const [o, u, col] of [[0.002, -0.006], [0.014, 0.35], [0.032, 1], [0.0305, 1.02], [0.026, 0.98], [0.008, 0.3], [-0.001, -0.004]]) rows.push(Array.from({ length: N + 1 }, (_, i) => { const a = g + (TAU - 2 * g) * (i / N); return neck(a, o, u < 0 ? u : u * H(a)); }));
    X.put(K.gridGeo(rows, { wrapU: false, outward: (p, o) => { const a = Math.atan2(p.x, p.z); return o.copy(neck(a, 0.014, 0.02)); } }), null ?? c.a, MC.satin, { weights: neckW });
    X.put(K.gridGeo(rows.slice(4).map((r) => r.map((p) => { const a = Math.atan2(p.x, p.z); return p.clone().add(new V3(-Math.sin(a) * 0.0012, 0, -Math.cos(a) * 0.0012)); })), { wrapU: false, outward: (p, o) => { const a = Math.atan2(p.x, p.z); return o.copy(neck(a, 0.03, 0.02)); } }), c.b, MC.satin, { weights: neckW });
    for (const s of [1, -1]) X.drop({ x: (u) => s * (0.018 + 0.036 * Math.sin(PI * Math.min(1, u * 0.9 + 0.18)) * (1 - u * 0.75)), y0: 0.976, y1: 0.8, w: (u) => 0.012 * (1 - u * 0.8) + 0.002, t: 0.004, col: c.b, mc: MC.satin, off: 0.0015 });
    for (let i = 0; i < 4; i++) { const y = 0.965 - i * 0.024; X.tube([-1, -0.5, 0, 0.5, 1].map((k) => X.S(k * (0.11 + 0.03 * i), y - 0.006 * Math.abs(k) + 0.004 * (k ? Math.cos(k * 6) : 1), 0.006)), 0.0085, c.c, MC.twill, { flat: 0.55, seg: 10 }); }
    for (let i = 0; i < 3; i++) X.button(0, 0.845 - i * 0.032, 0.0055, C.gold, MC.metal);
    tails(X, c.a, { y1: 0.6, gap: 0.62, flare: 0.02, mc: MC.twill, trim: { r: 0.0022, col: c.b, mc: MC.satin } });
    X.ball(X.S(0, 0.945, 0.016), 0.0095, '#c8102e', MC.plastic, { sz: 0.6 }); X.disc(0, 0.945, [[0, 0], [0.013, 0], [0.013, 0.003], [0, 0.004]], C.gold, MC.metal, 0.009);
  },
  2(X, c) {   // skeleton: raised bones
    const b = c.c, w = MC.plastic; for (let i = 0; i < 5; i++) { const y = 0.925 - i * 0.03, r = 0.66 - Math.abs(i - 1.5) * 0.06; for (const s of [1, -1]) X.tube([0.07, 0.3, 0.55, 0.8, 1].map((k) => X.S(s * k * r, y - 0.022 * k * k, 0.0016)), (t) => 0.0055 * (1 - 0.35 * t), b, w, { seg: 8, radial: 6 }); }
    for (let i = 0; i < 8; i++) X.ball(X.S(0, 0.945 - i * 0.0265, 0.0016), 0.0085, b, w, { sy: 0.9, sz: 0.7, n: 8 });
    for (const s of [1, -1]) { X.tube([0.12, 0.42, 0.75].map((k, i) => X.S(s * k, 0.965 - i * 0.002, 0.002)), 0.005, b, w, { seg: 6, radial: 6 }); X.box(s * 0.25, 0.737, 0.021, 0.0125, 0.005, b, w, 0, -s * 0.45, 0.95); }
    for (const s of ['L', 'R']) limbBones(X, s, b);
  },
  3(X, c) {   // goth punk: studded belts, chain, spiked shoulders, zip and straps on the legs
    belt(X, C.black, { buckle: C.steel, size: 1.05 }); X.strip({ y: (u) => 0.694 + 0.016 * Math.cos(u * TAU + 0.6), w: 0.0075, t: 0.0035, col: '#26262e', mc: MC.leather, off: 0.004 });
    if (X.mid) for (let i = 0; i < 22; i++) { const u = (i + 0.5) / 22; if (i > 0 && i < 21) X.disc(u * TAU, 0.712, [[0, 0.005], [0.003, 0.004], [0.0052, 0]].reverse(), C.steel, MC.metal, 0.0056, 6); }
    zip(X, { y0: 0.975, y1: 0.74 }); stand(X, C.black, { mc: MC.leather, h: 0.016, t: 0.006 });
    if (X.mid) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, g = K.lathe([[0, -0.012], [0.0046, 0.001], [0, 0.001]], 6), p = neck(a, 0.0075, 0.008); K.alongAxis(g, p, new V3(Math.sin(a), 0.15, Math.cos(a))); X.put(g, C.steel, MC.metal, { weights: neckW }); }
    for (const s of [1, -1]) for (let i = 0; i < 3 && X.mid; i++) { const g = K.lathe([[0, -0.016], [0.006, 0.001], [0, 0.001]], 6), x = 0.085 + i * 0.02, p = new V3(s * x, [0.986, 0.975, 0.956][i], -0.012); K.alongAxis(g, p, new V3(s * 0.45, 1, 0)); X.put(g, C.steel, MC.metal); }
    const ch = [0.5, 0.75, 1.05, 1.4, 1.75].map((a, i) => X.S(a, [0.704, 0.664, 0.652, 0.668, 0.706][i] + 0.02, 0.012)); chain(X, ch, C.steel);
  },
  4(X, c) {   // Santa: fur front, hem and collar, wide belt
    const fur = (y, r) => { const P = Array.from({ length: X.q(44) }, (_, i) => X.S((i / X.q(44)) * TAU, y, r * 0.35)); furRing(X, P, r, C.white, CUT.onTeeWeights, 0.15); };
    fur(0.7, 0.0145); X.tube([0.975, 0.93, 0.88, 0.83, 0.78, 0.73].map((y) => X.S(0, y, 0.003)), 0.0125, C.white, MC.fur, { seg: 22, radial: 8, flat: 0.6, outward: (P, o) => o.set(0, 0, 1) });
    belt(X, C.black, { y: 0.752, h: 0.0155, t: 0.006, size: 1.35, off: 0.004, mc: MC.leather }); stand(X, C.white, { mc: MC.fur, h: 0.02, t: 0.017, lean: 0.1, lump: 0.0011 });
  },
  5(X, c) {   // elf: pointed collar with bells, belt, tunic points
    for (const [col, y, n, r] of [[c.c, 0.93, 8, 0.03], [c.b, 0.945, 8, 0.026]]) points(X, col, { n, r, y0: 0.9885, y1: y, turn: col === c.b ? 0.5 : 0, bell: col === c.b });
    belt(X, C.black, { y: 0.735, h: 0.011, size: 1.1 }); for (let i = 0; i < 3; i++) X.button(0, 0.89 - i * 0.045, 0.0062, C.gold, MC.metal); skirtPoints(X, c.a, 9);
  },
  6(X, c) {   // Christmas jumper: chunky rolled neck and hem, snowflake and pompom-nosed reindeer
    stand(X, c.a, { mc: MC.knit, h: 0.026, t: 0.0095, lean: 0.05 }); X.strip({ y: 0.706, w: 0.014, t: 0.0042, col: c.b, mc: MC.knit });
    X.box(0, 0.86, 0.03, 0.03, 0.004, '#8a5a34', MC.knit, 0.002, 0, 0.9); X.ball(X.S(0, 0.85, 0.013), 0.0105, '#ff2f3f', MC.fur, {}); for (const s of [1, -1]) { X.ball(X.S(s * 0.1, 0.873, 0.006), 0.0042, C.black, MC.plastic); X.tube([X.S(s * 0.17, 0.885, 0.003), X.S(s * 0.26, 0.905, 0.003), X.S(s * 0.24, 0.928, 0.003)], 0.0036, '#e8d2a8', MC.knit, { seg: 7 }); X.tube([X.S(s * 0.255, 0.905, 0.003), X.S(s * 0.35, 0.917, 0.003)], 0.0032, '#e8d2a8', MC.knit, { seg: 4 }); }
  },
  7(X, c) {   // firefighter: coat with hooks, raised reflective bands, storm collar, belt with a karabiner
    for (const y of [0.745, 0.865]) X.strip({ y, w: 0.0125, t: 0.0022, col: c.b, mc: MC.print }), X.strip({ y, w: 0.0045, t: 0.0032, col: '#e9edf2', mc: MC.metal });
    tails(X, c.a, { y0: 0.715, y1: 0.63, gap: 0.05, flare: 0.012 }); X.drop({ y0: 0.985, y1: 0.7, w: 0.016, t: 0.0045, n: 16, col: c.a, mc: MC.twill }); for (let i = 0; i < 4; i++) { const y = 0.95 - i * 0.065; X.box(0.02, y, 0.0165, 0.0045, 0.0028, C.steel, MC.metal, 0.005); X.box(-0.12, y, 0.005, 0.0065, 0.0035, '#3a3f48', MC.metal, 0.004); }
    stand(X, '#3a2c1c', { mc: MC.twill, h: 0.028, t: 0.007, lean: 0.18, gap: 0.12 }); pocket(X, 0.062, 0.8, 0.021, 0.022, c.a); pocket(X, -0.062, 0.8, 0.021, 0.022, c.a);
    for (const s of ['L', 'R']) { X.armBand?.[s]?.(arm(s).sE + 0.085, 0.0095, 0.002, c.b, MC.print); X.armBand?.[s]?.(arm(s).sE + 0.085, 0.0035, 0.003, '#e9edf2', MC.metal); }
  },
  8(X, c) {   // lifeguard: whistle on its cord, raised cross, side-striped shorts, towel-thick hem
    cord(X, '#ffd23f', 0.0024, 0.862); X.box(0.02, 0.853, 0.0125, 0.0068, 0.0068, '#ffd23f', MC.plastic, 0.004, 0.15, 0.7); X.ball(X.S(-0.07, 0.851, 0.01), 0.0078, '#ffd23f', MC.plastic, { sz: 0.9 });
    X.box(0.46, 0.93, 0.0045, 0.0135, 0.0018, '#ffffff', MC.print, 0.0006); X.box(0.46, 0.93, 0.0135, 0.0045, 0.0018, '#ffffff', MC.print, 0.0006); X.strip({ y: 0.7, w: 0.0062, t: 0.0026, col: '#ffffff', mc: MC.rib }); stand(X, '#ffffff', { h: 0.011, t: 0.006 });
  },
  9(X, c) {   // pirate: open waistcoat, sash with its knot, big buckle, neckerchief
    vest(X, '#5a2f1c', 0.5, MC.leather); for (const s of [1, -1]) { X.drop({ x: (u) => s * (0.05 - 0.004 * Math.sin(u * 3)), y0: 0.955, y1: 0.706, w: 0.0048, t: 0.0065, n: 14, col: C.gold, mc: MC.satin }); for (let i = 0; i < 3; i++) X.button(s * 0.62, 0.9 - i * 0.055, 0.0058, C.gold, MC.metal, 0.005); }
    X.strip({ y: (u) => 0.722 + 0.005 * Math.cos(u * TAU), w: (u) => 0.0185 + 0.0022 * Math.sin(u * 50), t: 0.0085, col: c.c, mc: MC.satin, off: 0.003 }); belt(X, '#2a1a10', { y: 0.722, h: 0.0085, t: 0.0035, size: 1.25, off: 0.012 });
    for (const [a, l, w] of [[1.15, 0.1, 0.013], [1.4, 0.075, 0.012]]) cloth(X, a, 0.715, l, w, c.c, MC.satin); X.ball(X.S(1.25, 0.72, 0.014), 0.0145, c.c, MC.satin, { sy: 0.8, sz: 0.8 });
    kerchief(X, c.c);
  },
  10(X, c) {   // astronaut: neck ring, chest unit, hoses, belt ring, patches
    stand(X, C.steel, { mc: MC.metal, h: 0.02, t: 0.02, lean: 0.1 }); X.strip({ y: 0.708, w: 0.009, t: 0.0068, col: C.steel, mc: MC.metal });
    X.box(0, 0.838, 0.042, 0.03, 0.011, '#dfe4ea', MC.plastic, 0.001); X.box(0, 0.85, 0.026, 0.008, 0.003, '#123a5a', MC.plastic, 0.0125); for (let i = 0; i < 3; i++) X.button(-0.16 + i * 0.16, 0.825, 0.0058, ['#ff4a3a', '#ffd23f', '#38c46a'][i], MC.plastic, 0.012);
    for (const s of [1, -1]) X.tube([X.S(s * 0.36, 0.85, 0.008), X.S(s * 0.62, 0.84, 0.028), X.S(s * 1.05, 0.865, 0.03), X.S(s * 1.5, 0.84, 0.012)], 0.0072, c.c, MC.webbing, { seg: 18 });
    for (const s of ['L', 'R']) X.armBand?.[s]?.(arm(s).sE + 0.155, 0.007, 0.0046, C.steel, MC.metal); X.disc(0.62, 0.925, [[0, 0.002], [0.0115, 0.002], [0.0125, 0]].reverse(), '#2f6bff', MC.print);
  },
  11(X, c) {   // clown: big ruff, pompoms, striped hem ruffle
    ruff(X, '#ffffff', { r: 0.05, h: 0.016, n: 13, y: 0.006 }); ruff(X, c.c, { r: 0.038, h: 0.013, n: 11, y: 0.016 }); for (let i = 0; i < 3; i++) X.ball(X.S(0, 0.9 - i * 0.062, 0.0095), 0.0155, [c.b, c.c, '#38c46a'][i], MC.fur, { n: 12 });
    X.strip({ y: 0.703, w: 0.012, t: 0.007, col: c.b, mc: MC.satin });
  },
  12(X, c) {   // Hawaiian: camp collar, open placket with buttons, pocket and flower garland
    collar(X, c.a, { drop: 0.046, gap: 0.16, stand: 0.012, spread: 0.9 }); X.drop({ y0: 0.95, y1: 0.7, w: 0.0095, t: 0.0026, n: 14, col: c.a, mc: MC.twill }); for (let i = 0; i < 4; i++) X.button(0, 0.91 - i * 0.055, 0.0046, '#fff6e0', MC.plastic, 0.0035); lei(X, [c.c, '#ffd23f', '#ffffff', '#ff8a3d']);
  },
  13(X, c) {   // ninja: crossed front, sash with tails, scarf
    for (const s of [1, -1]) X.drop({ x: (u) => s * 0.055 * (1 - u) - s * 0.012 * u, y0: 0.985, y1: 0.745, w: 0.0105, t: s > 0 ? 0.0055 : 0.0035, n: 16, col: s > 0 ? '#26262f' : '#2f2f3a', mc: MC.twill });
    X.strip({ y: 0.722, w: (u) => 0.019 + 0.0014 * Math.sin(u * 40), t: 0.0075, col: c.b, mc: MC.satin, off: 0.002 }); X.ball(X.S(-0.9, 0.722, 0.013), 0.0145, c.b, MC.satin, { sz: 0.8 }); cloth(X, -0.85, 0.715, 0.12, 0.012, c.b, MC.satin); cloth(X, -1.1, 0.715, 0.095, 0.011, c.b, MC.satin);
    stand(X, c.b, { mc: MC.jersey, h: 0.026, t: 0.013, lean: 0.15, lump: 0.0012 });
  },
  14(X, c) {   // wetsuit: glued seams, chest zip, knee pads
    stand(X, c.b, { mc: MC.rubber, h: 0.02, t: 0.0058 }); X.tube([-0.6, -0.3, 0, 0.3, 0.6].map((a) => X.S(a, 0.952 + 0.006 * Math.cos(a * 2), 0.0016)), 0.0032, c.b, MC.rubber, { seg: 14 }); X.box(0.62, 0.953, 0.006, 0.0038, 0.002, C.steel, MC.metal, 0.004);
    for (const s of [1, -1]) X.tube([0.97, 0.9, 0.82, 0.74, 0.7].map((y, i) => X.S(s * (0.75 + 0.35 * Math.sin(i * 0.8)), y, 0.0006)), 0.0026, c.b, MC.rubber, { seg: 16 }); for (const s of ['L', 'R']) knee(X, s, '#23252d', MC.rubber, c.b);
  },
  15(X, c) {   // dinosaur: belly plates, tail, spikes down it, hood lining
    for (let i = 0; i < 5; i++) { const y = 0.92 - i * 0.044, w = 0.42 + 0.1 * Math.sin(i / 4 * PI); X.strip({ a: -w, b: w, y, w: (u) => 0.0195 * Math.sqrt(Math.max(0.05, 1 - (2 * u - 1) ** 2)), t: 0.0055, n: 14, col: c.b, mc: MC.fur }); }
    const T = [new V3(0, 0.665, -0.075), new V3(0, 0.615, -0.14), new V3(0, 0.56, -0.2), new V3(0.01, 0.535, -0.27), new V3(0.02, 0.56, -0.325)], r = (t) => 0.052 * (1 - t) ** 0.8 + 0.006; X.tube(T, r, c.a, MC.fur, { seg: 20, radial: 12, bone: 'hips', outward: (P, o) => o.set(0, 1, 0) });
    const cv = new THREE.CatmullRomCurve3(T); for (let i = 0; i < 6; i++) { const t = 0.12 + i * 0.15, g = K.lathe([[0, -0.03 * (1 - t * 0.5)], [0.013 * (1 - t * 0.5), 0.006], [0, 0.006]], X.q(7)); g.scale(0.5, 1, 1); const p = cv.getPoint(t); K.alongAxis(g, p.add(new V3(0, r(t) * 0.9, 0)), new V3(0, 1, -0.35)); X.put(g, '#ffb02e', MC.fur, { bone: 'hips' }); }
    stand(X, c.c, { mc: MC.fur, h: 0.018, t: 0.013 });
  },
  16(X, c) {   // superhero of the water: a round badge with a drop on it, belt, gloves
    const drop = new THREE.Shape(); drop.moveTo(0, 0.021); drop.bezierCurveTo(0.004, 0.012, 0.0135, 0.003, 0.0135, -0.0055); drop.absarc(0, -0.0055, 0.0135, 0, -PI, true); drop.bezierCurveTo(-0.0135, 0.003, -0.004, 0.012, 0, 0.021);
    const disc = new THREE.Shape(); disc.absarc(0, 0, 0.0285, 0, TAU, false); const solid = (s, depth) => K.finalize(new THREE.ExtrudeGeometry(s, { depth, curveSegments: X.q(10), bevelEnabled: true, bevelThickness: 0.0016, bevelSize: 0.0016, bevelSegments: 1 }));
    badge(X, 0, 0.836, solid(disc, 0.004), c.c, MC.plastic, 0); badge(X, 0, 0.836, solid(drop, 0.003), c.b, MC.plastic, 0.0062);
    belt(X, c.c, { y: 0.71, h: 0.0115, t: 0.005, mc: MC.plastic, buckle: null }); X.box(0, 0.71, 0.021, 0.0155, 0.006, c.c, MC.metal, 0.003, 0, 0.6); for (const a of [0.7, -0.7, 1.3, -1.3]) X.box(a, 0.708, 0.0105, 0.0125, 0.006, c.c, MC.plastic, 0.004); stand(X, c.b, { mc: MC.satin, h: 0.014, t: 0.008 });
    for (const s of ['L', 'R']) { glove(X, s, c.b, c.c); }
  },
  17(X, c) {   // police: shirt collar and tie, shield, name bar, shoulder straps, duty belt with radio and pouches
    collar(X, c.a); tie(X, c.c); badge(X, 0.5, 0.91, shield(0.0165), C.gold, MC.metal, 0.003); X.box(-0.5, 0.925, 0.0165, 0.0045, 0.0018, C.gold, MC.metal, 0.004); pocket(X, 0.058, 0.875, 0.019, 0.02, c.a, { btn: C.gold }); pocket(X, -0.058, 0.875, 0.019, 0.02, c.a, { btn: C.gold }); epaulets(X, c.c, C.gold, 2);
    for (let i = 0; i < 3; i++) X.button(0.13, 0.82 - i * 0.035, 0.0042, '#e9edf2'); belt(X, C.black, { h: 0.0135, t: 0.0055, buckle: C.steel, size: 0.95 }); for (const [a, w, h] of [[0.75, 0.013, 0.017], [1.2, 0.011, 0.015], [-0.8, 0.014, 0.014], [-1.25, 0.0125, 0.02]]) X.box(a, 0.706, w, h, 0.0105, '#1d1e25', MC.leather, 0.005, 0, 0.3); X.tube([X.S(-1.25, 0.73, 0.014), X.S(-1.27, 0.768, 0.014)], 0.0026, C.black, MC.rubber, { seg: 4 });
  },
  18(X, c) {   // chef: double breast with cloth buttons, stand collar, neckerchief, apron
    X.drop({ x: 0.006, y0: 0.985, y1: 0.7, w: 0.043, t: 0.0036, n: 16, col: c.a, mc: MC.twill }); for (const s of [1, -1]) for (let i = 0; i < 4; i++) X.ball(X.S(s * 0.32 + 0.05, 0.925 - i * 0.048, 0.0065), 0.0066, c.c, MC.twill, { sz: 0.7, n: 8 }); stand(X, c.a, { mc: MC.twill, h: 0.018, t: 0.006, gap: 0.1 }); kerchief(X, c.b);
    X.strip({ y: 0.716, w: 0.007, t: 0.0045, col: c.a, mc: MC.twill, off: 0.002 }); apron(X, c.a, { y1: 0.5 });
  },
  19(X, c) {   // doctor: open coat with lapels, pockets and pens, stethoscope
    tails(X, c.a, { y0: 0.72, y1: 0.55, gap: 0.24, flare: 0.022 }); collar(X, c.a, { drop: 0.07, gap: 0.3, stand: 0.014, spread: 0.9 }); X.drop({ x: 0.0, y0: 0.975, y1: 0.71, w: (u) => 0.03 * (1 - u * 0.55), t: 0.0018, n: 14, col: c.b, mc: MC.jersey, off: 0.0006 });
    for (const s of [1, -1]) { X.drop({ x: (u) => s * (0.034 - 0.014 * u), y0: 0.935, y1: 0.7, w: 0.0038, t: 0.0045, n: 14, col: c.a, mc: MC.twill }); } pocket(X, 0.064, 0.885, 0.018, 0.0195, c.a, { flap: false }); for (let i = 0; i < 2; i++) X.tube([X.S(0.56 + i * 0.07, 0.915, 0.005), X.S(0.56 + i * 0.07, 0.89, 0.005)], 0.0024, ['#2f6bff', '#e5486a'][i], MC.plastic, { seg: 3 });
    for (let i = 0; i < 2; i++) X.button(-0.2, 0.775 - i * 0.045, 0.005, '#dfe6ee', MC.plastic, 0.004); steth(X);
  },
  20(X, c) {   // builder: hi-vis vest, pocket, tool belt with a hammer and tape
    vest(X, c.b, 0.13, MC.mesh); for (const y of [0.76, 0.83]) X.strip({ a: 0.13, b: TAU - 0.13, y, w: 0.0105, t: 0.0058, off: 0.0035, col: c.c, mc: MC.print }), X.strip({ a: 0.13, b: TAU - 0.13, y, w: 0.0052, t: 0.0066, off: 0.0035, col: '#eef1f5', mc: MC.metal });
    zip(X, { y0: 0.95, y1: 0.71, col: '#3a3f48' }); belt(X, '#8a5a2a', { h: 0.0135, t: 0.006, buckle: C.steel, size: 1.1, off: 0.004 }); for (const [a, w, h] of [[0.85, 0.023, 0.027], [-0.85, 0.023, 0.027]]) { X.box(a, 0.692, w, h, 0.012, '#a06a34', MC.leather, 0.006, 0, 0.35); X.box(a, 0.7, w * 0.6, h * 0.55, 0.008, '#8a5a2a', MC.leather, 0.018, 0, 0.35); }
    const h0 = X.S(1.32, 0.735, 0.02), h1 = X.S(1.34, 0.625, 0.022); X.tube([h1, h0], 0.0045, '#e0a050', MC.leather, { seg: 5, bone: 'hips' }); const hd = K.superEllipsoid(0.0075, 0.0075, 0.021, 0.3, 0.3, 8, 6); hd.translate(h0.x, h0.y + 0.003, h0.z); X.put(hd, C.steel, MC.metal, { bone: 'hips' }); for (let i = 0; i < 2; i++) X.tube([X.S(-0.78 - i * 0.12, 0.745, 0.016), X.S(-0.78 - i * 0.12, 0.7, 0.016)], 0.0038, ['#e5252a', '#ffd23f'][i], MC.plastic, { seg: 3, bone: 'hips' });
  },
  21(X, c) {   // pilot: collar, tie, wings, shoulder bars, double row of buttons
    collar(X, c.c, { drop: 0.03 }); tie(X, '#11131a'); for (const s of [1, -1]) { X.drop({ x: (u) => s * (0.036 - 0.014 * u), y0: 0.978, y1: 0.85, w: (u) => 0.0155 * (1 - u * 0.75) + 0.001, t: 0.005, n: 10, col: c.a, mc: MC.twill, off: 0.002 }); for (let i = 0; i < 3; i++) X.button(s * 0.3, 0.83 - i * 0.038, 0.0062, C.gold, MC.metal, 0.002); }
    epaulets(X, c.a, C.gold, 4); X.ball(X.S(0.55, 0.918, 0.005), 0.0062, C.gold, MC.metal, { sz: 0.6 }); for (const s of [1, -1]) X.tube([X.S(0.55 + s * 0.03, 0.918, 0.004), X.S(0.55 + s * 0.13, 0.924, 0.004), X.S(0.55 + s * 0.25, 0.921, 0.004)], (t) => 0.0052 * (1 - t * 0.7), C.gold, MC.metal, { flat: 0.45, seg: 6 }); belt(X, c.a, { h: 0.0125, mc: MC.twill, size: 0.9 }); for (const s of ['L', 'R']) for (let i = 0; i < 3; i++) X.armBand?.[s]?.(arm(s).sW - 0.022 - i * 0.0095, 0.0024, 0.0018, C.gold, MC.satin); tails(X, c.a, { y0: 0.712, y1: 0.645, gap: 0.05, flare: 0.01 });
  },
  22(X, c) {   // robot: chest screen, dials, bolts, shoulder caps, joints
    X.box(0, 0.865, 0.05, 0.038, 0.009, '#39424f', MC.metal, 0); X.box(0, 0.872, 0.038, 0.021, 0.003, '#0d2c3c', MC.plastic, 0.0105); X.tube([-1, -0.5, -0.3, -0.1, 0.1, 0.35, 1].map((k, i) => X.S(k * 0.28, 0.872 + [0, 0, 0.011, -0.011, 0.007, 0, 0][i], 0.0155)), 0.0013, c.b, MC.print, { seg: 20, radial: 4 });
    for (let i = 0; i < 4; i++) X.button(-0.27 + i * 0.18, 0.841, 0.0046, ['#ff4a3a', '#ffd23f', '#38c46a', c.b][i], MC.plastic, 0.0105); for (const [a, y] of [[0.72, 0.93], [-0.72, 0.93], [0.72, 0.76], [-0.72, 0.76]]) X.button(a, y, 0.0062, C.steel, MC.metal); X.strip({ y: 0.708, w: 0.011, t: 0.0065, col: '#5a6472', mc: MC.metal }); X.box(0, 0.708, 0.014, 0.012, 0.005, c.b, MC.plastic, 0.0055); stand(X, '#5a6472', { mc: MC.metal, h: 0.019, t: 0.014 });
    for (const s of ['L', 'R']) { const sx = s === 'L' ? 1 : -1, g = K.superEllipsoid(0.05, 0.036, 0.05, 1, 1, X.q(16), X.q(9)); g.translate(sx * 0.151, 0.951, -0.013); X.put(g, '#9aa5b3', MC.metal, { bone: 'uArm' + s }); X.armBand?.[s]?.(arm(s).sE, 0.011, 0.005, '#5a6472', MC.metal); X.armBand?.[s]?.(arm(s).sE + 0.15, 0.009, 0.005, '#5a6472', MC.metal); knee(X, s, '#9aa5b3', MC.metal, '#5a6472'); }
  },
  23(X, c) {   // bee: fluffy collar and stripes, stinger
    stand(X, c.a, { mc: MC.fur, h: 0.02, t: 0.021, lump: 0.0015 }); for (let i = 0; i < 3; i++) X.strip({ y: 0.74 + i * 0.058, w: 0.0135, t: 0.0068, col: i % 2 ? C.black : c.a, mc: MC.fur }); const g = K.lathe([[0, -0.085], [0.007, -0.05], [0.018, -0.018], [0.026, 0.004], [0, 0.012]], X.q(12)); K.alongAxis(g, new V3(0, 0.672, -0.085), new V3(0, -0.35, -1)); X.put(g, C.black, MC.plastic, { bone: 'hips' });
  },
  24(X, c) {   // king: ermine collar with its clasp, sash, medal, tunic with gold trim
    ermine(X, c.c); belt(X, c.b, { y: 0.722, h: 0.0125, mc: MC.metal, buckle: null }); X.disc(0, 0.722, [[0, 0.006], [0.0105, 0.006], [0.0145, 0.002], [0.015, 0]].reverse(), c.b, MC.metal, 0.005); X.ball(X.S(0, 0.722, 0.013), 0.0072, '#e5252a', MC.plastic, { sz: 0.6 });
    X.drop({ y0: 0.93, y1: 0.735, w: 0.014, t: 0.0032, n: 12, col: c.b, mc: MC.satin }); for (let i = 0; i < 3; i++) X.ball(X.S(0, 0.885 - i * 0.045, 0.007), 0.0062, ['#1fa0e0', '#e5252a', '#38c46a'][i], MC.plastic, { sz: 0.7 }); tails(X, c.a, { y0: 0.715, y1: 0.605, gap: 0.16, flare: 0.022, mc: MC.satin, trim: { r: 0.0042, col: c.b, mc: MC.metal } }); X.disc(0, 0.957, [[0, 0.005], [0.013, 0.005], [0.0165, 0.002], [0.017, 0]].reverse(), c.b, MC.metal, 0.022);
  },
  25(X, c) {   // fish: rows of raised scales, side fins, tail
    for (let r = 0; r < 5; r++) for (let i = 0; i < 7; i++) { if (!X.mid) break; const y = 0.92 - r * 0.042, a = (i - 3 + (r % 2) * 0.5) * 0.24; if (Math.abs(a) > 0.8) continue; X.box(a, y, 0.0135, 0.0165, 0.0036, (r + i) % 3 ? c.a : c.b, MC.satin, -0.0012, 0, 0.9); }
    for (const s of [1, -1]) fin(X, [s * 0.108, 0.8, 0.0], [s, 0.25, -0.5], 0.085, 0.05, c.c, CUT.onTeeWeights, s); fin(X, [0, 0.655, -0.085], [0, -0.3, -1], 0.13, 0.085, c.c, null, 0); stand(X, c.c, { mc: MC.rubber, h: 0.015, t: 0.009 });
  },
  26(X, c) {   // footballer: V collar, captain's band, crest, shin guards
    collar(X, c.b, { drop: 0.024, gap: 0.12, stand: 0.012, mc: MC.rib }); badge(X, 0.45, 0.928, shield(0.0125), c.c, MC.satin, 0); X.strip({ y: 0.7, w: 0.0055, t: 0.0022, col: c.b, mc: MC.rib });
    for (const s of ['L', 'R']) shin(X, s, '#eef1f5');
  },
  27(X, c) {   // neon: piped seams, zip, soft belt
    zip(X, { y0: 0.965, y1: 0.81, col: c.b }); for (const s of ['L', 'R']) X.armBand?.[s]?.(arm(s).sW - 0.012, 0.0045, 0.002, c.b, MC.rubber);
  },
};
function chain(X, P, col) { const cv = new THREE.CatmullRomCurve3(P), n = X.q(20); for (let i = 0; i <= n; i++) { const g = K.torus(0.0036, 0.0012, 4, X.q(8)); g.rotateY(i % 2 ? PI / 2 : 0); const p = cv.getPointAt(i / n); g.translate(p.x, p.y, p.z); X.put(g, col, MC.metal, { bone: 'hips' }); } }
function cord(X, col, r, y) { X.tube([-2.2, -1.2, -0.55, -0.22, 0, 0.22, 0.55, 1.2, 2.2].map((a, i) => { const k = Math.abs(a); return k > 1 ? neck(a, 0.007, 0.0035) : X.S(a * (k > 0.5 ? 0.85 : 0.62), k > 0.5 ? 0.965 : k > 0.1 ? 0.91 : y, 0.004); }), r, col, MC.lace, { seg: 30, radial: 5 }); }
function steth(X) { cord(X, '#22262e', 0.0036, 0.868); X.disc(0.02, 0.855, [[0, 0.0075], [0.0095, 0.0075], [0.0125, 0.004], [0.0125, 0], [0, 0]].reverse(), C.steel, MC.metal, 0.005); }
function kerchief(X, col) { stand(X, col, { mc: MC.satin, h: 0.013, t: 0.011, lean: 0.05, lump: 0.001 }); X.ball(X.S(0, 0.975, 0.011), 0.0115, col, MC.satin, { sy: 0.85, sz: 0.85 }); for (const s of [1, -1]) X.drop({ x: (u) => s * (0.006 + 0.022 * u), y0: 0.972, y1: 0.918, w: (u) => 0.005 + 0.0085 * u * (u > 0.85 ? (1 - u) / 0.15 * 0.8 + 0.2 : 1), t: 0.005, n: 7, col, mc: MC.satin, off: 0.005 }); }
/** a free strip of cloth hanging from the waist */
function cloth(X, a, y, len, w, col, mc, out = 0.012) { const p = X.S(a, y, out), d = new V3(Math.sin(a), 0, Math.cos(a)), W = y > 0.9 ? CUT.onTeeWeights : () => [['hips', 1]], P = [0, 0.35, 0.7, 1].map((k) => p.clone().add(new V3(d.x * 0.018 * k, -len * k, d.z * 0.018 * k))); if (y > 0.9) for (const [i, q] of P.entries()) q.z = Math.min(q.z, -0.1 - i * 0.05); X.tube(P, (t) => w * (0.7 + 0.45 * t), col, mc, { flat: 0.26, seg: 9, outward: (q, o) => o.copy(d), weights: W }); }
function ruff(X, col, { r, h, n, y }) { const N = X.q(78), P = [[0.002, 0], [0.5, 0], [1, 0], [0.995, -0.004], [0.5, -0.004], [0.002, -0.004]]; X.put(K.gridGeo(P.map(([k, o]) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU; return neck(a, k * r, y + o + Math.sin(a * n) * h * k); })), { wrapU: true, outward: (p, o) => { const a = Math.atan2(p.x, p.z); return o.copy(neck(a, r * 0.5, y - 0.002)); } }), col, MC.satin, { weights: neckW }); }
function lei(X, cols) { const n = X.q(26); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = Math.min(a, TAU - a), f = CUT.sstep(1.25, 0, k), p = X.S((a > PI ? -1 : 1) * k * CUT.lerp(1, 0.72, f), CUT.lerp(0.984, 0.868, f * f * (1.4 - 0.4 * f)), 0.0125), g = K.superEllipsoid(0.0158, 0.0158, 0.0095, 1, 1, X.q(11), X.q(6), (q) => { const b = Math.atan2(q.y, q.x), m = 0.78 + 0.26 * Math.cos(b * 5); q.x *= m; q.y *= m; }); g.lookAt(new V3(p.x, 0.12, p.z + 0.03)); g.rotateZ(i * 1.3); g.translate(p.x, p.y, p.z); X.put(g, cols[i % cols.length], MC.satin); } }
function points(X, col, { n, y0, y1, turn, bell }) { const N = X.q(n * 8), at = (a, v, o) => { const f = Math.abs((((a / TAU) * n + turn) % 1 + 1) % 1 - 0.5) * 2, y = CUT.lerp(y0, CUT.lerp(y0 - 0.014, y1, 1 - f), v); return X.S(a, y, o); }; X.put(K.gridGeo([[0, 0.002], [0.5, 0.0062], [0.97, 0.0062], [1, 0.0035]].map(([v, o]) => Array.from({ length: N }, (_, i) => at((i / N) * TAU, v, o + (bell ? 0.003 : 0)))), { wrapU: true, outward: (p, o) => o.set(0, p.y - 0.03, -0.01) }), col, MC.twill); if (bell && X.mid) for (let i = 0; i < n; i++) { const a = ((i + 0.5 - turn) / n) * TAU; X.ball(at(a, 1, 0.011), 0.0068, C.gold, MC.metal, { n: 8 }); } }
function skirtPoints(X, col, n) { const N = X.q(n * 8), m = 64, r = CUT.shRing(0.65, m), r2 = CUT.shRing(0.7, m), pt = (R, a, y, o) => { const f = (a / TAU) * m, i = Math.floor(f) % m, k = f - Math.floor(f), x = CUT.lerp(R[i][0], R[(i + 1) % m][0], k), z = CUT.lerp(R[i][1], R[(i + 1) % m][1], k), l = Math.hypot(x, z + 0.008); return new V3(x * (1 + o / l), y, z + (z + 0.008) * o / l); }; X.put(K.gridGeo([[0, 0.006], [0.5, 0.013], [1, 0.021], [1, 0.018]].map(([v, o]) => Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU, f = Math.abs(((i / N) * n) % 1 - 0.5) * 2; return pt(v < 0.3 ? r2 : r, a, CUT.lerp(0.71, CUT.lerp(0.672, 0.628, 1 - f), v), o); })), { wrapU: true, outward: (p, o) => o.set(0, p.y, -0.01) }), col, MC.twill, { bone: 'hips' }); }
function ermine(X, col) { const N = X.q(44), at = (a, v, o) => { const f = CUT.sstep(1.3, 0.1, Math.min(a, TAU - a)); return X.S(a, CUT.lerp(0.9895, CUT.lerp(0.945, 0.9, f), v), o + 0.004 * CUT.n1(a * 19 + v * 7, 3)); }; X.put(K.gridGeo([[0, 0.004], [0.2, 0.017], [0.55, 0.02], [0.9, 0.017], [1, 0.009], [1, 0.001]].map(([v, o]) => Array.from({ length: N }, (_, i) => at((i / N) * TAU, v, o))), { wrapU: true, outward: (p, o) => o.set(0, p.y - 0.03, -0.01) }), col, MC.fur); stand(X, col, { mc: MC.fur, h: 0.015, t: 0.018, lump: 0.0013 }); if (X.mid) for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * TAU, g = K.superEllipsoid(0.0036, 0.0085, 0.003, 1, 1, 6, 5); const f = at(a, i % 2 ? 0.45 : 0.75, 0.0225); g.translate(f.x, f.y, f.z); X.put(g, C.black, MC.fur); } }
function apron(X, col, { y1 }) { const N = X.q(14), M = X.q(10), m = 64, rows = [], W = (p) => { const t = 0.55 * CUT.sstep(0.62, 0.5, p.y) * CUT.sstep(0.01, 0.05, Math.abs(p.x)); return [['hips', 1 - t], [p.x > 0 ? 'thighL' : 'thighR', t]]; }; for (const o0 of [0, -0.003]) for (let j = 0; j <= M; j++) { const jj = o0 ? M - j : j, v = jj / M, y = CUT.lerp(0.716, y1, v), r = CUT.shRing(Math.max(y, 0.63), m), zf = r[0][1]; rows.push(Array.from({ length: N + 1 }, (_, i) => { const x = CUT.lerp(-1, 1, i / N) * (0.098 + 0.012 * v), k = Math.abs(x) / 0.125; return new V3(x, y, zf + 0.012 + o0 + 0.022 * v * v - 0.055 * k * k * k + X.lvF * 0.0035 * v * Math.sin(x * 130)); })); } X.put(K.gridGeo(rows, { wrapU: false, outward: new V3(0, 0.6, -0.1) }), col, MC.twill, { weights: W }); }
const shield = (r) => { const s = new THREE.Shape(); s.moveTo(0, r * 1.15); s.quadraticCurveTo(r * 0.6, r * 0.85, r * 0.95, r * 0.95); s.quadraticCurveTo(r * 1.05, -r * 0.4, 0, -r * 1.25); s.quadraticCurveTo(-r * 1.05, -r * 0.4, -r * 0.95, r * 0.95); s.quadraticCurveTo(-r * 0.6, r * 0.85, 0, r * 1.15); return K.finalize(new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0018, bevelSize: 0.0018, bevelSegments: 1, curveSegments: 4 })); };
function fin(X, at, dir, len, w, col, weights, sd) { const D = new V3(...dir).normalize(), U = Math.abs(D.y) > 0.8 ? new V3(0, 0, 1) : new V3(0, 1, 0), S = new V3().crossVectors(D, U).normalize(), Y = new V3().crossVectors(S, D).normalize(), N = X.q(10), M = X.q(5), o = new V3(...at), pt = (u, v, t) => { const a = CUT.lerp(-0.75, 0.75, u), r = len * v * (1 - 0.14 * Math.cos(u * 5 * TAU) * v); return o.clone().addScaledVector(D, Math.cos(a) * r).addScaledVector(Y, Math.sin(a) * r * (w / len) * 1.5).addScaledVector(S, t * (1 - v * 0.7) * (1 + 0.35 * Math.cos(u * 5 * TAU))); }; for (const s of [1, -1]) X.put(K.gridGeo(Array.from({ length: M + 1 }, (_, j) => Array.from({ length: N + 1 }, (_, i) => pt(i / N, j / M, s * 0.006))), { wrapU: false, outward: o.clone().addScaledVector(S, -s * 0.2) }), col, MC.rubber, weights ? { weights } : { bone: 'hips' }); }
function knee(X, s, col, mc, rim) { const L = leg(s), fr = L.path.at(L.sK, {}), W = () => [['thigh' + s, 0.5], ['shin' + s, 0.5]], g = K.superEllipsoid(0.03, 0.036, 0.014, 0.85, 0.8, X.q(12), X.q(8)); g.translate(fr.C.x, fr.C.y + 0.002, fr.C.z + 0.047); X.put(g, rim, mc, { weights: W }); const h = K.superEllipsoid(0.023, 0.028, 0.014, 0.85, 0.8, X.q(12), X.q(8)); h.translate(fr.C.x, fr.C.y + 0.002, fr.C.z + 0.052); X.put(h, col, mc, { weights: W }); }
function shin(X, s, col) { const L = leg(s), y = 0.215, fr = L.path.at(legAt(s, y), {}), g = K.superEllipsoid(0.027, 0.055, 0.0125, 0.6, 0.8, X.q(12), X.q(8)); g.translate(fr.C.x, y, fr.C.z + 0.036); X.put(g, col, MC.plastic, { bone: 'shin' + s }); }
function glove(X, s, col, rim) { const A = arm(s), c = X.cuff?.[s]; if (!c) return; const x0 = A.sW - 0.075, P = [[0, 0.0012], [0.002, 0.0062], [0.01, 0.0058], [0.04, 0.0026], [0.068, 0.0022]]; X.put(K.gridGeo(P.map(([d, o]) => c.ring(x0 + d, o)), { wrapU: true, outward: c.out }), col, MC.leather, { bone: 'fArm' + s }); X.armBand[s](x0 + 0.005, 0.0035, 0.0078, rim, MC.plastic); }
function limbBones(X, s, b) {
  const L = leg(s), A = arm(s), w = MC.plastic, lw = (x) => () => legW(s, x), aw = (x) => () => armW(s, x);
  const bone = (P, r, W) => { X.tube(P, (t) => r * (0.72 + 0.6 * Math.pow(Math.abs(2 * t - 1), 3)), b, w, { seg: 10, radial: 7, weights: W, outward: (p, o) => o.set(0, 0, 1) }); };
  const lp = (x, o) => { const f = L.path.at(x, {}), [, d] = L.sec(PI / 2, x); return f.C.clone().addScaledVector(f.f, d * 1.1 + o); }; bone([0.17, 0.215, L.sK - 0.022].map((x) => lp(x, 0.0035)), 0.0095, lw(0.2)); bone([L.sK + 0.03, L.sK + 0.11, L.sA - 0.045].map((x) => lp(x, 0.0035)), 0.009, lw(L.sK + 0.12)); X.ball(lp(L.sK, 0.004), 0.016, b, w, { sz: 0.6, weights: lw(L.sK) });
  const ap = (x, o) => { const f = A.path.at(x, {}), [d] = A.sec(0, x); return f.C.clone().addScaledVector(f.l, d * 1.1 + o); }; bone([0.115, 0.15, A.sE - 0.014].map((x) => ap(x, 0.0055)), 0.0068, aw(0.13)); bone([A.sE + 0.02, A.sE + 0.1, A.sW - 0.02].map((x) => ap(x, 0.003)), 0.0068, aw(A.sE + 0.1));
}

// ---- separate tops ----------------------------------------------------------------------------------------------------
const TOPDRESS = {
  tank(X, c) { stand(X, c.a, { h: 0.009, t: 0.0055 }); X.strip({ y: 0.699, w: 0.0062, t: 0.0024, col: c.a, mc: MC.rib }); for (const s of ['L', 'R']) armhole(X, s, c.b || c.a); },
  henley(X, c) { stand(X, c.b, { h: 0.011, t: 0.006 }); X.drop({ y0: 0.985, y1: 0.9, w: 0.0095, t: 0.0032, n: 7, col: c.a, mc: MC.twill }); for (let i = 0; i < 3; i++) X.button(0, 0.968 - i * 0.025, 0.0044, c.b, MC.plastic, 0.0035); X.strip({ y: 0.699, w: 0.0062, t: 0.0024, col: c.b, mc: MC.rib }); badge(X, 0.45, 0.915, K.finalize(anchorGeo()), c.b, MC.twill, 0); },
  rash(X, c) { stand(X, c.a, { h: 0.022, t: 0.0055, mc: MC.jersey }); zip(X, { y0: 0.985, y1: 0.885, col: C.steel }); for (const s of [1, -1]) X.tube([0.965, 0.9, 0.82, 0.75, 0.7].map((y, i) => X.S(s * (0.55 + 0.5 * Math.sin(i * 0.7)), y, 0.0004)), 0.0024, '#ff8a1f', MC.rubber, { seg: 16 }); badge(X, 0, 0.845, sunGeo(X), '#ff8a1f', MC.print, -0.0006); },
  ringer(X, c) { stand(X, c.b, { h: 0.012, t: 0.0062 }); X.strip({ y: 0.7, w: 0.0062, t: 0.0026, col: c.b, mc: MC.rib }); },
  polo(X, c) { collar(X, '#f6f4ee', { drop: 0.026, gap: 0.14, stand: 0.013, mc: MC.rib }); X.drop({ y0: 0.975, y1: 0.89, w: 0.0095, t: 0.003, n: 7, col: c.a, mc: MC.twill }); for (let i = 0; i < 2; i++) X.button(0, 0.945 - i * 0.03, 0.0046, '#f6f4ee', MC.plastic, 0.0033); palm(X); },
};
function armhole(X, s, col) { const sx = s === 'L' ? 1 : -1; const A = arm(s), at = (th) => { const fr = A.path.at(0.05 - 0.012 * Math.cos(th), {}); return fr.C.clone().addScaledVector(fr.l, Math.cos(th) * 0.0455).addScaledVector(fr.f, Math.sin(th) * 0.0455); }; X.loop({ at, r: 0.0036, n: 26, m: 6, col, mc: MC.rib, weights: (p) => CUT.onTeeWeights(p) }); }
const anchorGeo = () => { const s = new THREE.Shape(); s.moveTo(-0.0016, 0.013); s.lineTo(0.0016, 0.013); s.lineTo(0.0016, 0.008); s.lineTo(0.006, 0.008); s.lineTo(0.006, 0.005); s.lineTo(0.0016, 0.005); s.lineTo(0.0016, -0.009); s.lineTo(0.008, -0.006); s.lineTo(0.0105, -0.002); s.lineTo(0.0115, -0.008); s.lineTo(0, -0.0145); s.lineTo(-0.0115, -0.008); s.lineTo(-0.0105, -0.002); s.lineTo(-0.008, -0.006); s.lineTo(-0.0016, -0.009); s.lineTo(-0.0016, 0.005); s.lineTo(-0.006, 0.005); s.lineTo(-0.006, 0.008); s.lineTo(-0.0016, 0.008); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.0022, bevelEnabled: false }); };
const sunGeo = (X) => { const s = new THREE.Shape(); for (let i = 0; i <= 32; i++) { const a = (i / 32) * TAU, r = i % 4 < 2 ? 0.026 : 0.0195; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return K.finalize(new THREE.ExtrudeGeometry(s, { depth: 0.0022, bevelEnabled: false })); };
function palm(X) { X.tube([X.S(0.42, 0.885, 0.0012), X.S(0.455, 0.905, 0.0012), X.S(0.45, 0.925, 0.0012)], 0.0024, '#f6f4ee', MC.twill, { seg: 6 }); for (let i = 0; i < 5; i++) { const a = -0.5 + i * 1.03; X.tube([X.S(0.45, 0.925, 0.0015), X.S(0.45 + Math.cos(a) * 0.08, 0.928 + Math.sin(a) * 0.009, 0.002), X.S(0.45 + Math.cos(a) * 0.14, 0.925 + Math.sin(a) * 0.009, 0.0012)], 0.0026, '#f6f4ee', MC.twill, { flat: 0.5, seg: 5 }); } }

// ---- separate bottoms --------------------------------------------------------------------------------------------------
const waist = (X, col = CS.shorts) => X.strip({ y: 0.706, w: 0.008, t: 0.0026, col, mc: MC.rib, off: 0.0005 });
const PANTS = {
  6(X) { belt(X, C.leather, { h: 0.0095, size: 0.85, buckle: C.steel, loops: 6 }); },
  7(X) { belt(X, C.leather, { h: 0.0095, size: 0.85, buckle: C.steel, loops: 6 }); },
  8(X) { belt(X, '#5a4c2c', { h: 0.0095, mc: MC.webbing, buckle: C.black, size: 0.9, loops: 6 }); },
  10(X) { belt(X, C.black, { h: 0.0105, buckle: C.steel }); chain(X, [0.45, 0.7, 1.0, 1.35, 1.7].map((a, i) => X.S(a, [0.722, 0.706, 0.7, 0.706, 0.724][i], 0.012 + 0.006 * Math.sin(i / 4 * PI)).setY([0.71, 0.668, 0.652, 0.668, 0.71][i])), C.steel); },
  12(X) { X.tube([X.S(0.03, 0.704, 0.004), X.S(0.1, 0.68, 0.01), X.S(0.08, 0.652, 0.012)], 0.0032, '#cbb98f', MC.lace, { seg: 8, bone: 'hips' }); X.tube([X.S(-0.03, 0.704, 0.004), X.S(-0.1, 0.682, 0.01), X.S(-0.09, 0.66, 0.012)], 0.0032, '#cbb98f', MC.lace, { seg: 8, bone: 'hips' }); },
};
