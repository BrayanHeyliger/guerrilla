// GUERRILLA: "Nico", built piece by piece in code to copy the user's reference render: dark spiky hair, clear cyan glasses,
// navy hoodie under an open charcoal cargo jacket with orange piping, cross-body strap with a glowing panel and a brown
// pouch, copper wristbands, black cargo joggers and chunky blue boots. Everything is in kid space (Y up, facing +Z,
// feet at y = 0) and grouped per bone so Character._applyGlb() can hang it on the skeleton like the GLB kids.
import * as THREE from 'three';

const V = THREE.Vector3;
const paint = (g, hex) => { const c = new THREE.Color(hex); const n = g.attributes.position.count; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
function ell(rx, ry, rz, x, y, z, hex, o = {}) {
  const g = new THREE.SphereGeometry(1, o.ws || 22, o.hs || 16, o.ps || 0, o.pl ?? Math.PI * 2, o.ts || 0, o.tl ?? Math.PI);
  g.scale(rx, ry, rz); if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz); g.translate(x, y, z); return paint(g, hex);
}
function tube(a, b, r0, r1, hex, seg = 14) {
  const A = new V(...a), B = new V(...b); const len = A.distanceTo(B);
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), B.clone().sub(A).normalize()));
  const m = A.clone().add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return paint(g, hex);
}
function box(w, h, d, x, y, z, hex, rot = [0, 0, 0]) {
  const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); g.translate(x, y, z); return paint(g, hex);
}
function curve(points, r, hex, seg = 24) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new V(...p)));
  return paint(new THREE.TubeGeometry(c, seg, r, 6, false), hex);
}
function lathe(profile, phiStart, phiLen, zScale, hex) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28, phiStart, phiLen);
  g.scale(1, 1, zScale); return paint(g, hex);
}
function ring(r, tr, x, y, z, hex, rot = [Math.PI / 2, 0, 0]) { const g = new THREE.TorusGeometry(r, tr, 8, 24); g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); g.translate(x, y, z); return paint(g, hex); }

function merge(list) {
  const gs = list.map((g) => (g.index ? g.toNonIndexed() : g)); let n = 0; for (const g of gs) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const g of gs) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.BufferAttribute(N, 3)); m.setAttribute('color', new THREE.BufferAttribute(C, 3)); return m;
}

const SKIN = '#9a6238', SKIN_D = '#7d4c2b', HAIR = '#2e1c12', NAVY = '#1c2a80', CHAR = '#2c2d33', CHAR_L = '#383a42', ORANGE = '#f0781e',
  PANTS = '#17181c', PANTS_L = '#23252b', BOOT = '#24456b', BOOT_D = '#152a44', LACE = '#4a78ad', COPPER = '#c0692f', COPPER_D = '#8a4620', CYAN = '#55ecff', LEATHER = '#7a4f2c';

const interp = (pr, y) => { for (let i = 0; i < pr.length - 1; i++) { const a = pr[i], b = pr[i + 1]; if (y >= a[1] && y <= b[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return pr[y < pr[0][1] ? 0 : pr.length - 1][0]; };

export function buildNico() {
  const by = {};
  const add = (bone, g) => { (by[bone] ||= []).push(g); };
  const ZS = 0.8;
  const JACKET = [[0.1, 0.655], [0.112, 0.7], [0.117, 0.78], [0.119, 0.88], [0.112, 0.96], [0.086, 1.015], [0.055, 1.035]];
  const HOOD_B = [[0.094, 0.572], [0.106, 0.62], [0.109, 0.72], [0.109, 0.84], [0.1, 0.95], [0.066, 1.0], [0.04, 1.02]];
  const surf = (pr, x, y, off = 0) => { const r = interp(pr, y) + off; const s = Math.max(-1, Math.min(1, x / r)); return [x, y, r * ZS * Math.cos(Math.asin(s))]; };

  // ---------------- torso (bone: spine)
  add('spine', lathe(HOOD_B, 0, Math.PI * 2, ZS, NAVY));                                              // hoodie
  add('spine', lathe([[0.097, 0.572], [0.1, 0.585], [0.094, 0.592]], 0, Math.PI * 2, ZS, '#16206a'));  // hoodie hem rib
  const g0 = 0.66;                                                                                      // front opening half-angle
  add('spine', lathe(JACKET, Math.PI - 0.0001 + 0, 0, ZS, CHAR));                                       // (placeholder: keeps array valid)
  by.spine.pop();
  add('spine', lathe(JACKET, g0, Math.PI - g0 + 0.0001, ZS, CHAR));                                     // left panel (x > 0): g0 → π
  add('spine', lathe(JACKET, Math.PI, Math.PI - g0, ZS, CHAR));                                         // right panel: π → 2π − g0
  // collar + orange piping along the opening
  for (const s of [1, -1]) {
    const ph = s * g0; const pts = []; for (let y = 0.66; y <= 1.03; y += 0.04) { const r = interp(JACKET, y) * 1.012; pts.push([r * Math.sin(ph), y, r * ZS * Math.cos(ph)]); }
    add('spine', curve(pts, 0.0048, ORANGE, 20));
  }
  add('spine', ring(0.066, 0.017, 0, 1.012, -0.004, CHAR_L, [Math.PI / 2 - 0.25, 0, 0]));            // jacket collar
  add('spine', ring(0.07, 0.0045, 0, 1.012, -0.004, ORANGE, [Math.PI / 2 - 0.25, 0, 0]));
  // hood: bunched round the neck + drawstrings
  add('spine', ring(0.062, 0.026, 0, 1.0, -0.012, NAVY, [Math.PI / 2 - 0.45, 0, 0]));
  add('spine', ell(0.06, 0.05, 0.05, 0, 0.99, -0.07, NAVY));
  // (front details come from the projected texture patch below)
  // pelvis
  add('hips', ell(0.108, 0.085, 0.084, 0, 0.615, 0, PANTS));

  // ---------------- neck + head
  add('neck', tube([0, 0.985, 0], [0, 1.07, 0.004], 0.042, 0.038, SKIN, 14));
  const HC = new V(0, 1.17, 0.008), HRX = 0.098, HRY = 0.112, HRZ = 0.1;
  { const g = new THREE.SphereGeometry(1, 36, 28); g.scale(HRX, HRY, HRZ); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < 0) { const t = Math.pow(-y / HRY, 1.25); x *= 1 - 0.2 * t; z *= 1 - 0.1 * t * (z > 0 ? 1 : 0.4); y *= 1 + 0.03 * t; } p.setXYZ(i, x, y, z); }
    g.computeVertexNormals(); g.translate(HC.x, HC.y, HC.z); add('head', paint(g, SKIN)); }
  const hz = (x, y) => { const a = x / HRX, b = (y - HC.y) / HRY; return HC.z + HRZ * Math.sqrt(Math.max(0.02, 1 - a * a - b * b)); };
  for (const s of [1, -1]) {
    const ex = s * 0.042;
    // ears
    add('head', ell(0.012, 0.027, 0.02, s * (HRX - 0.001), HC.y - 0.03, HC.z - 0.004, SKIN, { ws: 10, hs: 8 }));
  }
  // hair: shaved sides, tall textured top
  add('head', ell(HRX * 1.035, HRY * 1.0, HRZ * 1.03, HC.x, HC.y + 0.016, HC.z - 0.004, HAIR, { ws: 28, hs: 18, ts: 0, tl: 1.36, rx: -0.05 }));
  // tousled hair: elongated tufts pointing up/out, short fade at the sides
  { let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const Q = new THREE.Quaternion(), Y = new V(0, 1, 0);
    const tuft = (az, el, len, w, lean, hex) => { const c = Math.cos(el);
      const n = new V(Math.sin(az) * c, Math.sin(el), Math.cos(az) * c).normalize();
      const base = new V(HC.x + n.x * HRX * 1.0, HC.y + 0.012 + n.y * HRY * 1.0, HC.z + n.z * HRZ * 1.0);
      const dir = n.clone().add(new V(Math.sin(az + 1.7) * lean, 0.25, Math.cos(az + 1.7) * lean)).normalize();
      const g = new THREE.SphereGeometry(1, 10, 8); g.scale(w, len, w); Q.setFromUnitVectors(Y, dir); g.applyQuaternion(Q);
      const c0 = base.clone().addScaledVector(dir, len * 0.55); g.translate(c0.x, c0.y, c0.z); add('head', paint(g, hex)); };
    const cols = [HAIR, '#3b2417', '#241710'];
    for (let k = 0; k < 20; k++) tuft(k / 20 * Math.PI * 2 + rnd() * 0.3, 0.7 + rnd() * 0.4, 0.045 + rnd() * 0.025, 0.04 + rnd() * 0.01, 1.0, cols[k % 3]);   // crown
    for (let k = 0; k < 9; k++) tuft(k / 9 * Math.PI * 2 + 0.2, 1.15 + rnd() * 0.3, 0.05 + rnd() * 0.025, 0.044, 0.9, cols[k % 3]);                                 // top
    for (let k = 0; k < 7; k++) tuft(-0.85 + k * 0.28, 0.55 + rnd() * 0.1, 0.04 + rnd() * 0.015, 0.032, 0.7, cols[k % 3]);                                        // fringe
    for (let k = 0; k < 5; k++) { tuft(1.7 + k * 0.3, 0.6 + rnd() * 0.15, 0.04, 0.026, 0.2, HAIR); tuft(-1.7 - k * 0.3, 0.6 + rnd() * 0.15, 0.04, 0.026, 0.2, HAIR); }  // sides
    for (let k = 0; k < 7; k++) tuft(Math.PI + (k - 3) * 0.38, 0.55 + rnd() * 0.35, 0.055, 0.03, 0.3, cols[k % 3]);                                                // back
  }

  // ---------------- projected texture patches taken from the reference render (face + jacket front)
  const loader = new THREE.TextureLoader();
  const texMat = (url, emi) => { const t = loader.load(new URL(url, import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.04, roughness: 0.85, metalness: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emi, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
  const patch = (w, h, cx, cy, nx, ny, zf) => { const g = new THREE.PlaneGeometry(1, 1, nx, ny); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = cx + p.getX(i) * w, y = cy + p.getY(i) * h; p.setXYZ(i, x, y, zf(x, y)); }
    g.computeVertexNormals(); return g; };
  const FACE_PX = 0.00085, FW = 214 * FACE_PX, FH = 143 * FACE_PX, EYE_Y = HC.y - 0.035;
  const faceG = patch(FW, FH, 0, EYE_Y - (256.5 - 245) * FACE_PX, 20, 14, (x, y) => hz(Math.max(-HRX * 0.93, Math.min(HRX * 0.93, x)), y) + 0.0025);
  const torsoPx = 0.00101, TW = 235 * torsoPx, TH = 395 * torsoPx, TCX = (642.5 - 640) * torsoPx, TCY = 0.6 + TH / 2 + 0.0;
  const torsoG = patch(TW, TH, TCX, TCY, 16, 24, (x, y) => { const r = interp(JACKET, y) * 1.012; const q = Math.max(-0.96, Math.min(0.96, x / r)); return r * ZS * Math.sqrt(1 - q * q) + 0.003; });
  const patches = [{ name: 'nico_face', bone: 'head', geo: faceG, mat: texMat('../../assets/models/nico-face.png', 0.45) }, { name: 'nico_torso', bone: 'spine', geo: torsoG, mat: texMat('../../assets/models/nico-torso.png', 0.4) }];

  // ---------------- arms, hands, boots, legs
  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const sh = [s * 0.146, 0.946, -0.014], el = [s * 0.17, 0.736, -0.022], wr = [s * 0.184, 0.542, -0.006];
    add('uArm' + S, ell(0.05, 0.05, 0.05, sh[0], sh[1] - 0.005, sh[2], CHAR, { ws: 14, hs: 10 }));
    add('uArm' + S, tube(sh, [el[0], el[1] + 0.012, el[2]], 0.046, 0.042, CHAR, 14));
    add('uArm' + S, ell(0.03, 0.01, 0.01, s * 0.18, 0.93, -0.012, ORANGE, { ws: 8, hs: 4 }));
    add('fArm' + S, ell(0.046, 0.04, 0.046, el[0], el[1] - 0.012, el[2], CHAR, { ws: 14, hs: 10 }));                         // bunched rolled sleeve
    add('fArm' + S, tube([el[0], el[1] + 0.005, el[2]], [s * 0.176, 0.676, -0.02], 0.048, 0.05, CHAR_L, 14));
    add('fArm' + S, tube([s * 0.176, 0.676, -0.02], [s * 0.178, 0.66, -0.016], 0.054, 0.054, CHAR, 14));                     // rolled cuff
    add('fArm' + S, tube([s * 0.177, 0.665, -0.018], wr, 0.032, 0.025, SKIN, 12));                                            // forearm
    add('fArm' + S, tube([s * 0.1815, 0.615, -0.011], [s * 0.1835, 0.568, -0.008], 0.036, 0.036, COPPER, 14));                // wristband
    add('fArm' + S, ring(0.0365, 0.004, s * 0.1825, 0.6, -0.01, COPPER_D, [Math.PI / 2, 0, 0.02 * s]));
    // hand: palm + relaxed fingers + thumb (hangs from the wrist)
    add('hand' + S, ell(0.027, 0.034, 0.015, wr[0], wr[1] - 0.026, wr[2] + 0.002, SKIN, { ws: 12, hs: 10 }));
    for (let f = 0; f < 4; f++) {
      const fx = wr[0] + (f - 1.5) * 0.0125 * s * -1, L = [0.036, 0.042, 0.04, 0.032][f];
      add('hand' + S, tube([fx, wr[1] - 0.052, wr[2] + 0.004], [fx + s * 0.002, wr[1] - 0.052 - L * 0.55, wr[2] + 0.012], 0.0078, 0.0072, SKIN, 8));
      add('hand' + S, tube([fx + s * 0.002, wr[1] - 0.052 - L * 0.55, wr[2] + 0.012], [fx + s * 0.002, wr[1] - 0.05 - L, wr[2] + 0.02], 0.0072, 0.0062, SKIN, 8));
    }
    add('hand' + S, tube([wr[0] - s * 0.022, wr[1] - 0.016, wr[2] + 0.012], [wr[0] - s * 0.031, wr[1] - 0.05, wr[2] + 0.026], 0.0096, 0.0076, SKIN, 8));

    // legs: baggy black cargo joggers
    const hp = [s * 0.078, 0.622, 0], kn = [s * 0.081, 0.347, 0.012], an = [s * 0.084, 0.085, -0.01];
    add('thigh' + S, ell(0.078, 0.078, 0.078, hp[0], hp[1] - 0.01, 0, PANTS, { ws: 14, hs: 10 }));
    add('thigh' + S, tube([hp[0], hp[1] - 0.01, 0], kn, 0.078, 0.066, PANTS, 16));
    add('thigh' + S, box(0.034, 0.08, 0.06, s * 0.132, 0.5, 0.006, PANTS_L, [0, 0, s * -0.04]));                                // cargo pocket
    add('thigh' + S, box(0.038, 0.022, 0.064, s * 0.134, 0.548, 0.006, PANTS, [0, 0, s * -0.04]));                              // flap
    add('shin' + S, ell(0.066, 0.066, 0.066, kn[0], kn[1], kn[2], PANTS, { ws: 14, hs: 10 }));
    add('shin' + S, tube(kn, [an[0], 0.15, an[2]], 0.066, 0.056, PANTS, 16));
    add('shin' + S, tube([an[0], 0.155, an[2]], [an[0], 0.108, an[2] + 0.002], 0.05, 0.047, PANTS_L, 14));                      // elastic cuff
    // boots (chunky, high ankle, thick lug sole, toe cap, laces)
    const bx = s * 0.084;
    add('foot' + S, ell(0.058, 0.044, 0.118, bx, 0.07, 0.042, BOOT, { ws: 20, hs: 14 }));
    add('foot' + S, ell(0.062, 0.022, 0.138, bx, 0.02, 0.04, BOOT_D, { ws: 20, hs: 8 }));                                              // lug sole
    add('foot' + S, ell(0.053, 0.03, 0.05, bx, 0.062, 0.118, '#2c5384', { ws: 14, hs: 10 }));                        // toe cap
    add('foot' + S, tube([bx, 0.06, -0.016], [bx, 0.17, -0.016], 0.058, 0.054, BOOT, 16));                           // shaft
    add('foot' + S, ring(0.056, 0.012, bx, 0.172, -0.016, BOOT_D, [Math.PI / 2, 0, 0]));                            // padded collar
    for (let k = 0; k < 4; k++) { const z = 0.03 + k * 0.026; add('foot' + S, tube([bx - 0.02, 0.1 + k * 0.012, z], [bx + 0.02, 0.1 + k * 0.012, z + 0.004], 0.0058, 0.0058, LACE, 6)); }
    add('foot' + S, ell(0.014, 0.008, 0.009, bx - 0.016, 0.168, 0.004, LACE, { ws: 8, hs: 6 })); add('foot' + S, ell(0.014, 0.008, 0.009, bx + 0.016, 0.168, 0.004, LACE, { ws: 8, hs: 6 }));
  }

  return Object.entries(by).map(([bone, list]) => ({ name: 'nico_' + bone, bone, geo: merge(list), smooth: true })).concat(patches);
}
