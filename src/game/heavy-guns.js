// The three two-handed water machine guns (1.1): Morsa, Cachalote and Martillo. Weapon space: grip at the origin,
// +Z barrel, +Y up. Body = vertex-coloured plastic, ink = the team's water (drum / magazine).
import * as THREE from 'three';
import { GEO_KIT, registerWeaponModel } from './character-weapons.js';

const { Parts, M, at, pistolGrip, part, GRIP_PISTOL, TRIGGER_PIVOT } = GEO_KIT;
const K = 1.12;                                   // authored size → held size
const V = (x, y, z) => new THREE.Vector3(x * K, y * K, z * K);
const DARK = '#1e2442', YEL = '#ffcc32', ORANGE = '#ff7a2e';
const UP = new THREE.Vector3(0, 1, 0);

function kit() {
  const P = new Parts(), I = new Parts(), T = new Parts();
  const add = (g, col, mat = M.gloss) => P.add(g, col, mat);
  const ball = (x, y, z, rx, ry, rz, col, ws = 10, hs = 7) => add(at(new THREE.SphereGeometry(1, ws, hs).scale(rx * K, ry * K, rz * K), x * K, y * K, z * K), col);
  const cylG = (a, b, ra, rb, seg) => {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), len = d.length();
    const g = new THREE.CylinderGeometry(rb * K, ra * K, len, seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    const m = A.add(B).multiplyScalar(0.5); return at(g, m.x, m.y, m.z);
  };
  const cyl = (a, b, ra, col, rb = ra, seg = 10) => add(cylG(a, b, ra, rb, seg), col);
  const tube = (pts, r0, col, r1 = r0) => {
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) { const ra = r0 + (r1 - r0) * i / n, rb = r0 + (r1 - r0) * (i + 1) / n; cyl(pts[i], pts[i + 1], ra, col, rb, 8); ball(...pts[i], ra, ra, ra, col, 8, 5); }
    ball(...pts[n], r1, r1, r1, col, 8, 5);
  };
  const box = (x, y, z, w, h, d, col, e = 0.28) => add(at(GEO_KIT.rbox(w * K, h * K, d * K, e, 10, 7), x * K, y * K, z * K), col);
  // torus in the plane normal to Z (axis 'z') or to X (axis 'x')
  const ring = (x, y, z, R, r, col, axis = 'z') => {
    const g = new THREE.TorusGeometry(R * K, r * K, 5, 14); if (axis === 'x') g.rotateY(Math.PI / 2);
    add(at(g, x * K, y * K, z * K), col);
  };
  const eye = (x, y, z, r, lx, ly, lz) => {
    ball(x, y, z, r, r, r, '#fbf8f0'); const l = Math.hypot(lx, ly, lz), s = r * 0.78 / l;
    ball(x + lx * s, y + ly * s, z + lz * s, r * 0.52, r * 0.52, r * 0.52, '#141a33', 8, 5);
  };
  /** the round water drum under the receiver */
  const drum = (z, y, rad, trim) => {
    I.add(cylG([-0.036, y, z], [0.036, y, z], rad, rad, 18), '#ffffff');
    for (const s of [-1, 1]) { ring(s * 0.036, y, z, rad * 0.97, 0.007, trim, 'x'); ring(s * 0.038, y, z, rad * 0.52, 0.006, trim, 'x'); ball(s * 0.04, y, z, 0.009, 0.018, 0.018, DARK); }
    cyl([0, y + rad - 0.005, z], [0, 0.06, z], 0.018, DARK);
  };
  const stock = (col, trim) => {
    tube([[0, 0.072, -0.07], [0, 0.07, -0.19]], 0.02, DARK);
    tube([[0, 0.07, -0.18], [0, 0.11, -0.245]], 0.022, col, 0.008);
    tube([[0, 0.07, -0.18], [0, 0.0, -0.235]], 0.026, col, 0.01);
    tube([[0, 0.11, -0.245], [0, 0.0, -0.235]], 0.012, trim);
  };
  const post = (z, y0, y1, trim) => { tube([[0, y1, z], [0, y0, z]], 0.019, DARK); ball(0, y0 - 0.012, z, 0.027, 0.016, 0.03, trim); };
  const finish = (muzzle, gripL) => {
    pistolGrip(P, { T });
    return { body: P.build(), ink: I.build(), parts: { trigger: part(T, TRIGGER_PIVOT) }, muzzle: V(...muzzle), gripR: GRIP_PISTOL, gripL, vmHip: new THREE.Vector3(0.17, -0.2, -0.58), vmArmL: new THREE.Vector3(0.75, -0.65, 0.05) };
  };
  return { add, ball, cyl, tube, box, ring, eye, drum, stock, post, finish, water: (a, b, r) => I.add(cylG(a, b, r, r, 12), '#ffffff') };
}
const FORE = (z) => ({ pos: V(0, -0.01, z), handZ: new THREE.Vector3(0, 1, -0.12), handY: new THREE.Vector3(0.45, -0.05, -1) });

/** Morsa: a slim machine gun whose two walrus tusks are the barrels. */
function buildMorsa() {
  const g = kit(), B = '#8f5f92', L = '#d8a9b4', IV = '#fff3da';
  g.box(0, 0.075, 0.07, 0.056, 0.07, 0.29, B, 0.34); g.box(0, 0.115, 0.05, 0.022, 0.018, 0.2, DARK);
  g.ball(0, 0.078, 0.245, 0.05, 0.05, 0.055, B, 14, 10);
  for (const s of [-1, 1]) {
    g.ball(s * 0.022, 0.062, 0.29, 0.03, 0.025, 0.022, L); g.eye(s * 0.042, 0.108, 0.265, 0.017, s * 0.7, 0.3, 0.7);
    g.tube([[s * 0.024, 0.05, 0.3], [s * 0.025, 0.045, 0.46], [s * 0.025, 0.045, 0.66]], 0.017, IV, 0.013);
    g.ring(s * 0.025, 0.045, 0.66, 0.013, 0.006, YEL); g.ball(s * 0.025, 0.045, 0.664, 0.009, 0.009, 0.009, DARK, 8, 5);
  }
  g.ball(0, 0.078, 0.3, 0.012, 0.009, 0.008, DARK, 8, 5);
  g.box(0, 0.043, 0.44, 0.082, 0.018, 0.022, DARK); g.box(0, 0.043, 0.57, 0.076, 0.016, 0.02, YEL);
  for (const z of [-0.05, 0.19]) g.box(0, 0.075, z, 0.064, 0.078, 0.018, YEL);
  g.box(0, 0.135, -0.03, 0.014, 0.028, 0.02, DARK);
  g.stock(B, YEL); g.drum(0.118, -0.022, 0.058, YEL); g.post(0.215, -0.035, 0.05, YEL);
  return { kind: 'morsa', ...g.finish([0, 0.045, 0.675], FORE(0.215)) };
}

/** Cachalote: the heavy one — ringed barrel, wide mouth, carried by the handle on top. */
function buildCachalote() {
  const g = kit(), B = '#2f5f9e', W = '#dbe9f7', TQ = '#2ec4c0';
  g.box(0, 0.075, 0.09, 0.066, 0.082, 0.33, B, 0.36); g.box(0, 0.045, 0.12, 0.056, 0.035, 0.24, W);
  g.cyl([0, 0.08, 0.25], [0, 0.08, 0.62], 0.024, DARK);
  for (let i = 0; i < 7; i++) g.ring(0, 0.08, 0.3 + i * 0.042, 0.031, 0.0075, B);
  g.cyl([0, 0.08, 0.61], [0, 0.08, 0.69], 0.036, YEL, 0.042, 14); g.ring(0, 0.08, 0.69, 0.033, 0.008, YEL); g.cyl([0, 0.08, 0.68], [0, 0.08, 0.695], 0.022, DARK);
  for (const s of [-1, 1]) {
    g.eye(s * 0.033, 0.095, 0.215, 0.018, s, 0.15, 0.3);
    g.tube([[s * 0.035, 0.055, 0.05], [s * 0.075, 0.03, 0], [s * 0.09, 0.015, -0.05]], 0.014, B, 0.005);
    g.ball(s * 0.035, 0.075, -0.255, 0.038, 0.008, 0.024, B);
  }
  g.tube([[0, 0.075, -0.07], [0, 0.075, -0.24]], 0.028, B, 0.012); g.box(0, 0.04, -0.17, 0.028, 0.07, 0.035, DARK);
  g.tube([[0, 0.11, 0.13], [0, 0.19, 0.15]], 0.011, YEL); g.tube([[0, 0.11, 0.31], [0, 0.19, 0.27]], 0.011, YEL);
  g.tube([[0, 0.19, 0.14], [0, 0.19, 0.28]], 0.01, YEL); g.tube([[-0.05, 0.19, 0.21], [0.05, 0.19, 0.21]], 0.015, DARK);
  g.drum(0.14, -0.025, 0.066, TQ);
  return { kind: 'cachalote', ...g.finish([0, 0.08, 0.7], { pos: V(0, 0.19, 0.21), handZ: new THREE.Vector3(1, 0, 0), handY: new THREE.Vector3(0, -0.15, -1) }) };
}

/** Martillo: the long rifle — hammerhead muzzle, scope and a water magazine. */
function buildMartillo() {
  const g = kit(), B = '#5f7f96', L = '#a9c3d3';
  g.box(0, 0.072, 0.07, 0.052, 0.066, 0.27, B, 0.34); g.box(0, 0.048, 0.09, 0.046, 0.028, 0.22, L);
  g.cyl([0, 0.075, 0.2], [0, 0.075, 0.68], 0.021, B, 0.017);
  g.box(0, 0.072, 0.27, 0.048, 0.05, 0.13, DARK);
  g.tube([[-0.074, 0.075, 0.67], [0, 0.075, 0.69], [0.074, 0.075, 0.67]], 0.019, B);
  for (const s of [-1, 1]) g.eye(s * 0.088, 0.08, 0.673, 0.017, s, 0.1, 0.4);
  g.cyl([0, 0.075, 0.69], [0, 0.075, 0.735], 0.015, DARK, 0.02); g.ring(0, 0.075, 0.735, 0.017, 0.006, ORANGE);
  for (const z of [0.38, 0.53]) g.ring(0, 0.075, z, 0.023, 0.006, ORANGE);
  g.cyl([0, 0.15, -0.01], [0, 0.15, 0.17], 0.019, DARK); g.ring(0, 0.15, 0.17, 0.02, 0.006, ORANGE); g.ring(0, 0.15, -0.01, 0.02, 0.006, ORANGE);
  for (const z of [0.02, 0.13]) g.box(0, 0.118, z, 0.012, 0.04, 0.018, DARK);
  g.tube([[0, 0.1, -0.04], [0, 0.155, -0.1]], 0.018, B, 0.005);
  g.water([0, 0.04, 0.13], [0, -0.09, 0.165], 0.033);
  g.box(0, -0.096, 0.167, 0.05, 0.02, 0.07, ORANGE); g.box(0, 0.036, 0.129, 0.056, 0.016, 0.07, ORANGE);
  g.stock(B, ORANGE); g.post(0.215, -0.035, 0.045, ORANGE);
  return { kind: 'martillo', ...g.finish([0, 0.075, 0.74], FORE(0.215)) };
}

registerWeaponModel('morsa', buildMorsa);
registerWeaponModel('cachalote', buildCachalote);
registerWeaponModel('martillo', buildMartillo);
