// Playa Caribe — prop pack ('playa_*') and set dressing. Half list: mirrored by the 180° turn unless `mirror: false`.
import * as THREE from 'three';
import { SLIDE, slideCurve } from '../../slide.js';

const P = Math.PI;

export function register(D, H) {
  const { shade, mixc, TAU, HP, P3 } = H;
  const ns = (m) => H.noShadow(m);
  const C = { trim: '#fdf8ee', wood: '#9c6638', woodLt: '#c98f55', shutter: '#1f7f7a', glass: '#24485c', thatch: '#c79a4e', thatchDk: '#a67a36', red: '#ff4b4b', sand: '#eec583' };

  // facade of one painted house (wall at z = 0, faces +Z, pos = bottom centre): doors, shutters, balconies, bougainvillea
  D.playa_house = {
    desc: 'Caribbean town-house facade', params: { width: 'm', height: 'm', accent: 'shutter colour', base: 'floor the doors stand on' }, variants: 1, mount: 'wall',
    build(B, o) {
      B.aoBase = null;
      const W = o.width ?? 8.6, Ht = o.height ?? 6, ac = o.accent ?? C.shutter, y0 = o.base ?? 0, n = Math.max(2, Math.round(W / 2.9)), bay = W / n;
      B.box('paint', C.trim, W + 0.1, 0.26, 0.34, 0, Ht + 0.05, 0.1, { r: 0.05 });                    // cornice
      B.box('paint', C.trim, W + 0.02, 0.12, 0.2, 0, Ht - 0.36, 0.06, { r: 0.03 });
      for (const s of [-1, 1]) B.box('paint', C.trim, 0.26, Ht, 0.12, s * (W / 2 - 0.13), Ht / 2, 0.04, { r: 0.03 });
      const f2 = Math.max(y0 + 2.75, 3.0), upper = Ht - f2 > 1.9;
      for (let i = 0; i < n; i++) {
        const x = -W / 2 + bay * (i + 0.5);
        // ground floor: a panelled door or a shuttered window, white surround
        const door = i === (n >> 1) || i === 0, w = 1.1, h = door ? 2.1 : 1.3, cy = y0 + (door ? h / 2 : 1.45);
        B.box('paint', C.trim, w + 0.3, h + 0.26, 0.08, x, cy + 0.05, 0.03, { r: 0.03 });
        if (door) { B.box('paint', ac, w, h, 0.09, x, cy, 0.05, { r: 0.02 }); for (const k of [-1, 1]) for (const yy of [-0.5, 0.42]) B.box(ns('paint'), shade(ac, 0.8), 0.38, 0.72, 0.03, x + k * 0.26, cy + yy, 0.1, { r: 0.02 }); B.sph('metal', 'mustard', 0.045, x + 0.08, cy, 0.13, { ws: 6, hs: 4 }); }
        else { B.box(ns('gloss'), C.glass, w, h, 0.06, x, cy, 0.05, { r: 0.01 }); for (const k of [-1, 1]) B.box('paint', ac, 0.5, h + 0.06, 0.06, x + k * 0.84, cy, 0.08, { r: 0.02 }); }
        if (!upper) continue;
        // upper floor: balcony door, timber balcony with turned balusters, flowers spilling over
        const uy = f2, bw = Math.min(bay - 0.5, 2.2), dp = o.flat ? 0.16 : 0.78;   // flat: over the spawn, where the camera backs up to the wall
        B.box('paint', C.trim, 1.3, 2.0, 0.08, x, uy + 1.05, 0.03, { r: 0.03 });
        B.box(ns('gloss'), C.glass, 0.96, 1.78, 0.07, x, uy + 0.98, 0.05, { r: 0.01 });
        for (const k of [-1, 1]) B.box('paint', ac, 0.46, 1.8, 0.06, x + k * 0.78, uy + 0.98, 0.1, { r: 0.02, ry: o.flat ? 0 : k * 0.35 });
        B.box('wood', C.woodLt, bw, 0.12, dp, x, uy, dp / 2 + 0.01, { r: 0.03 });
        if (!o.flat) for (const k of [-1, 1]) B.box('wood', C.wood, 0.1, 0.34, 0.5, x + k * (bw / 2 - 0.2), uy - 0.2, 0.26, { r: 0.03 });
        B.box('wood', C.wood, bw, 0.08, 0.08, x, uy + 0.86, dp - 0.03, { r: 0.02 });
        const nb = Math.round(bw / 0.24);
        for (let j = 0; j <= nb; j++) B.cyl(ns('paint'), C.trim, 0.026, 0.78, x - bw / 2 + 0.04 + (j / nb) * (bw - 0.08), uy + 0.45, dp - 0.03, { seg: 5 });
        for (let j = 0; j < 5; j++) B.sph(ns('foliage'), j % 2 ? '#e8368f' : '#3f9b4c', B.r(0.13, 0.2), x - bw * 0.36 + j * bw * 0.18, uy + B.r(0.72, 0.9), dp + 0.04, { ws: 6, hs: 4, sy: 0.75 });
      }
    },
  };

  const thatch = (B, y, R, h) => {      // palm-thatch cone in three shaggy tiers
    for (let i = 0; i < 3; i++) { const t = i / 3, r = R * (1 - t * 0.62); B.cyl('thatch', i % 2 ? C.thatchDk : C.thatch, r, h * 0.5, 0, y + h * (0.25 + t * 0.78), 0, { r2: r * 0.42, seg: 14 }); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; B.box(ns('thatch'), i % 2 ? C.thatch : C.thatchDk, 0.3, 0.34, 0.04, Math.cos(a) * R * 0.97, y - 0.08, Math.sin(a) * R * 0.97, { ry: HP - a, rx: 0.25, r: 0.01 }); }
    B.sph('wood', C.wood, 0.16, 0, y + h * 1.05, 0, { ws: 8, hs: 5 });
  };
  D.playa_kioskroof = { desc: 'Thatched roof + counter for a kiosk block (pos = block floor centre)', params: { width: 'm', depth: 'm', height: 'm' }, variants: 1, mount: 'ground',
    build(B, o) {
      B.aoBase = null; const W = o.width ?? 2.4, Dp = o.depth ?? 3, Ht = o.height ?? 2.5;
      thatch(B, Ht + 0.05, Math.max(W, Dp) * 0.78, 1.7);
      for (const s of [-1, 1]) { B.box('wood', C.woodLt, 0.34, 0.09, Dp * 0.8, s * (W / 2 + 0.12), 1.12, 0, { r: 0.02 }); B.box(ns('paint'), '#3b2a22', 0.05, 0.85, Dp * 0.74, s * (W / 2 + 0.005), 1.62, 0, { r: 0.01 });
        for (let i = 0; i < 5; i++) B.sph(ns('gloss'), ['#ffb02e', '#ff5a4d', '#8bd14b', '#ffd94a', '#ff7f3f'][i], 0.12, s * (W / 2 + 0.14), 1.27, -0.8 + i * 0.4, { ws: 8, hs: 6 }); }
    } };

  D.playa_guard = { desc: 'Lifeguard hut dressing on its 2.4 × 2.4 × 2.1 block', params: {}, variants: 1, mount: 'ground',
    build(B) {
      B.aoBase = null; const Ht = 2.1, S = 1.2;
      for (const s of [-1, 1]) for (const k of [-1, 1]) { B.box('paint', C.red, 0.14, Ht, 0.14, s * S, Ht / 2, k * S, { r: 0.03 }); }
      for (let q = 0; q < 4; q++) { B.push(0, 0, 0, q * HP); B.box(ns('gloss'), C.glass, 1.5, 0.75, 0.05, 0, 1.35, S + 0.01, { r: 0.02 }); B.box('paint', C.red, 2.4, 0.3, 0.05, 0, 0.55, S + 0.01, { r: 0.02 }); B.pop(); }
      B.cyl('paint', C.red, 2.15, 0.95, 0, Ht + 0.47, 0, { r2: 0.12, seg: 4, ry: P / 4 });
      B.box('paint', C.trim, 3.1, 0.1, 3.1, 0, Ht + 0.02, 0, { r: 0.03 });
      B.cyl('metal', 'galv', 0.03, 1.3, 0, Ht + 1.5, 0, { seg: 6 });
      B.box('paint', 'mustard', 0.7, 0.42, 0.03, 0.36, Ht + 1.9, 0, { r: 0.01 });
      for (const q of [0, 2]) { B.push(0, 0, 0, q * HP); B.tor('gloss', '#ffffff', 0.3, 0.08, 0.72, 0.62, S + 0.1, { rs: 6, ts: 16 }); for (let i = 0; i < 4; i++) B.tor('gloss', C.red, 0.3, 0.084, 0.72, 0.62, S + 0.1, { rs: 6, ts: 6, arc: 0.5, rz: i * HP }); B.pop(); }
    } };

  D.playa_castle = { desc: 'Sand castle towers round the 6.4 × 5.6 × 1.2 block with its keep (pos = block floor centre)', params: {}, variants: 1, mount: 'ground',
    build(B) {
      B.aoBase = null;
      const tower = (x, z, r, y0, h, flag) => {
        B.cyl('sand', C.sand, r * 1.08, h, x, y0 + h / 2, z, { r2: r * 0.9, seg: 14 });
        B.cyl('sand', shade(C.sand, 1.06), r * 1.08, 0.18, x, y0 + h, z, { seg: 14 });
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; B.box('sand', C.sand, 0.22, 0.24, 0.2, x + Math.cos(a) * r * 0.86, y0 + h + 0.18, z + Math.sin(a) * r * 0.86, { ry: -a, r: 0.03 }); }
        if (flag) { B.cyl('wood', C.woodLt, 0.025, 0.9, x, y0 + h + 0.5, z, { seg: 5 }); B.box('paint', flag, 0.46, 0.28, 0.02, x + 0.24, y0 + h + 0.78, z, { r: 0.005 }); }
      };
      const cs = ['#ff5a7a', '#2fc4b8', '#ffc83d', '#4a90f0']; let i = 0;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { tower(sx * 3.0, sz * 2.6, 0.62, 0, 2.3, cs[i++]); B.col(sx * 3.0 - 0.5, 0, sz * 2.6 - 0.5, sx * 3.0 + 0.5, 2.4, sz * 2.6 + 0.5, { roof: true }); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) tower(sx * 1.4, 0.05 + sz * 1.05, 0.36, 1.2, 2.0);
      B.cyl('sand', C.sand, 0.95, 1.1, 0, 3.45, 0.05, { r2: 0.75, seg: 16 }); B.cyl('sand', shade(C.sand, 0.93), 0.9, 0.9, 0, 4.4, 0.05, { r2: 0.05, seg: 16 });
      B.cyl('wood', C.woodLt, 0.025, 1, 0, 5.1, 0.05, { seg: 5 }); B.box('paint', '#ff5a7a', 0.6, 0.36, 0.02, 0.31, 5.4, 0.05, { r: 0.005 });
      for (let k = 0; k < 7; k++) B.sph(ns('gloss'), ['#fff3e0', '#ffc9b8'][k % 2], 0.12, -2.1 + k * 0.7, 0.6, 2.82, { ws: 7, hs: 5, sz: 0.4 });
    } };

  // the start: a sand tower over the spawn pad and the water slide the team rides down (team 0; mirrored for team 1)
  D.playa_slidetower = { desc: 'Start tower with water slide (pos = map centre, y 0)', params: {}, variants: 1, mount: 'ground',
    build(B) {
      B.aoBase = null;
      const lite = shade(C.sand, 1.07), dark = shade(C.sand, 0.86), Z = SLIDE.z, Y = SLIDE.top;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = sx * 3.7, z = Z + sz * 1.9;
        B.cyl('sand', C.sand, 0.72, Y + 1 - 2.4, x, (Y + 1 + 2.4) / 2, z, { r2: 0.66, seg: 14 });
        for (const y of [2.55, 6.2, Y + 1]) B.cyl('sand', lite, 0.82, 0.22, x, y, z, { seg: 14 });
        B.cyl('sand', dark, 0.92, 1.3, x, Y + 1.75, z, { r2: 0.03, seg: 14 });
        B.col(x - 0.55, 2.4, z - 0.55, x + 0.55, Y + 1, z + 0.55);
      }
      B.box('sand', C.sand, 7.6, 0.45, 4.6, 0, Y - 0.25, Z, { r: 0.08 });
      for (let i = -3; i <= 3; i++) B.box(ns('wood'), lite, 0.55, 0.4, 0.3, i * 0.85, Y + 0.18, Z - 2.2, { r: 0.05 });
      for (const sx of [-1, 1]) for (let i = -1; i <= 1; i++) B.box(ns('wood'), lite, 0.3, 0.4, 0.55, sx * 3.65, Y + 0.18, Z + i * 0.75, { r: 0.05 });
      B.cyl('wood', C.woodLt, 0.06, 3.4, 0, Y + 1.7, Z - 2.15, { seg: 6 }); B.box('paint', '#4a90f0', 1.3, 0.7, 0.05, 0.7, Y + 3.0, Z - 2.15, { r: 0.01 });
      // the slide: a swept blue channel with a sheet of water and yellow rims
      const cur = slideCurve(0), N = B.k.qf < 1 ? 40 : 60, up = new THREE.Vector3(0, 1, 0);
      const pts = [], side = [];
      for (let i = 0; i <= N; i++) { pts.push(cur.getPointAt(i / N)); side.push(cur.getTangentAt(i / N).cross(up).normalize()); }
      const sweep = (mat, colr, prof) => {
        const pos = [], idx = [], w = prof.length;
        for (let i = 0; i <= N; i++) for (const [a, b] of prof) pos.push(pts[i].x + side[i].x * a, pts[i].y + b, pts[i].z + side[i].z * a);
        const uv = new Float32Array((pos.length / 3) * 2), col = new Float32Array(pos.length).fill(1);
        for (let i = 0; i < N; i++) for (let j = 0; j < w - 1; j++) { const q = i * w + j; idx.push(q, q + w, q + 1, q + 1, q + w, q + w + 1); }
        for (const flip of [false, true]) {   // both faces
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
          g.setAttribute('color', new THREE.BufferAttribute(col, 3));
          g.setIndex(flip ? idx.map((_, k) => idx[k - (k % 3) + (2 - (k % 3))]) : idx);
          g.computeVertexNormals();
          B.add(mat, g, colr, 0, flip ? -0.04 : 0, 0);
        }
      };
      sweep(ns('gloss'), '#1f7fe0', [[-1.15, 0.6], [-1.0, 0.1], [-0.6, -0.1], [0.6, -0.1], [1.0, 0.1], [1.15, 0.6]]);
      sweep(ns('jet'), '#55d6f5', [[-0.8, 0.0], [0, -0.04], [0.8, 0.0]]);
      for (const s of [-1.17, 1.17]) B.tube(ns('paint'), '#ffc83d', pts.map((p, i) => [p.x + side[i].x * s, p.y + 0.64, p.z + side[i].z * s]), 0.09, { radial: 6 });
      for (let i = 8; i < N; i += 11) { const p = pts[i]; if (p.y > 3) B.cyl('paint', C.trim, 0.12, p.y - 0.1, p.x, (p.y - 0.1) / 2, p.z, { seg: 7 }); }
      // the splash pool where riders come down
      B.cyl(ns('jet'), '#55d6f5', 2.1, 0.08, -3.4, 0.05, -14.6, { seg: 22 });
      B.tor(ns('paint'), '#ff5a7a', 2.15, 0.16, -3.4, 0.14, -14.6, { rx: HP, ts: 26 });
    } };

  // dressing for the great castle (pos = map centre): round towers over the corner blocks, arches round the doors,
  // shells and starfish, flags. Everything solid lives in the layout; this is only the look.
  D.playa_greatcastle = { desc: 'Great sand castle trim (pos = map centre, y 0)', params: {}, variants: 1, mount: 'ground',
    build(B) {
      B.aoBase = null;
      const lite = shade(C.sand, 1.07), dark = shade(C.sand, 0.86), flags = ['#ff5a7a', '#2fc4b8', '#ffc83d', '#4a90f0'];
      let n = 0;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const x = sx * 7.3, z = sz * 6.3, fl = flags[n++];
        B.cyl('sand', C.sand, 1.38, 8.0, x, 4.0, z, { r2: 1.28, seg: 18 });
        for (const y of [0.18, 3.1, 6.1, 8.0]) B.cyl('sand', y === 0.18 ? dark : lite, 1.46, y === 0.18 ? 0.36 : 0.2, x, y, z, { seg: 18 });
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; B.box('sand', C.sand, 0.4, 0.45, 0.28, x + Math.cos(a) * 1.26, 8.32, z + Math.sin(a) * 1.26, { ry: -a + HP, r: 0.05 }); }
        B.cyl('sand', dark, 1.15, 2.0, x, 9.2, z, { r2: 0.03, seg: 18 });
        B.cyl('wood', C.woodLt, 0.04, 1.3, x, 10.7, z, { seg: 6 }); B.box('paint', fl, 0.8, 0.45, 0.03, x + sx * 0.42, 11.05, z, { r: 0.005 });
        for (const y of [2.0, 5.0]) B.box(ns('paint'), '#6b4522', 0.34, 0.7, 0.06, x, y, z + sz * 1.34, { r: 0.12 });
      }
      // arched doorways (front/back on ±Z, sides on ±X)
      for (const s of [-1, 1]) {
        // stepped arch: jambs, two corner stones and a keystone beam
        for (const k of [-1, 1]) { B.box('sand', lite, 0.34, 2.45, 0.16, k * 1.76, 1.22, s * 6.05, { r: 0.07 }); B.box('sand', lite, 0.5, 0.34, 0.14, k * 1.38, 2.3, s * 6.06, { rz: -k * 0.6, r: 0.07 }); }
        B.box('sand', lite, 3.9, 0.3, 0.18, 0, 2.6, s * 6.06, { r: 0.08 }); B.box('sand', dark, 0.5, 0.5, 0.22, 0, 2.62, s * 6.07, { rz: Math.PI / 4, r: 0.08 });
        for (const k of [-4.2, 4.2]) { B.box('sand', lite, 2.3, 0.18, 0.3, k, 1.02, s * 6.08, { r: 0.06 }); B.box('sand', lite, 2.3, 0.18, 0.14, k, 2.34, s * 6.05, { r: 0.06 }); }
        B.push(s * 7.06, 0, s * 3.7, HP);
        for (const k of [-1, 1]) B.box('sand', lite, 0.3, 2.45, 0.2, k * 1.22, 1.22, 0, { r: 0.07 });
        B.box('sand', lite, 2.75, 0.3, 0.22, 0, 2.6, 0, { r: 0.08 });
        B.pop();
        for (let k = 0; k < 10; k++) if (k < 3 || k > 6) B.sph(ns('gloss'), ['#fff3e0', '#ffc9b8', '#ffe3a3'][k % 3], 0.14, -5.8 + k * 1.29, 2.72, s * 6.02, { ws: 7, hs: 5, sz: 0.35 });
        for (const k of [-2.5, 2.5]) B.cyl(ns('gloss'), '#ff8a5c', 0.34, 0.08, k, 1.5 + (k > 0 ? 0.4 : 0), s * 6.04, { seg: 5, rx: HP, r2: 0.3 });
      }
      for (const s of [-1, 1]) { B.cyl('wood', C.woodLt, 0.05, 2.0, s * 2.3, 9.6, s * 1.75, { seg: 6 }); B.box('paint', s > 0 ? '#ff5a7a' : '#4a90f0', 1.0, 0.56, 0.03, s * 2.3 + 0.52, 10.3, s * 1.75, { r: 0.005 }); }
      // after dark: bulbs along the walls and round the towers, a lit doorway on every side
      const hues = ['#ffd88a', '#ff9fc4', '#8fe8ff', '#ffe9b8'];
      for (const s of [-1, 1]) {
        for (let i = 0; i <= 18; i++) B.bulb(hues[i % 4], 0.075, -5.58 + i * 0.62, 3.2, s * 6.16);
        for (let i = 0; i <= 14; i++) B.bulb(hues[i % 4], 0.075, s * 7.16, 3.2, -4.34 + i * 0.62);
        for (const k of [-1, 1]) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; B.bulb(hues[i % 4], 0.08, s * 7.3 + Math.cos(a) * 1.5, 8.0, k * 6.3 + Math.sin(a) * 1.5); }
        B.pool(0, 2.9, s * 8.4); B.pool(s * 9.3, 2.9, 0); B.pool(s * 5.5, 2.9, s * 8.4); B.pool(s * -5.5, 2.9, s * 8.4);
      }
      // sand piled against the outer walls
      for (const [px, pz] of [[-4.6, -6.1], [4.8, -6.1], [-4.8, 6.1], [4.6, 6.1], [-7.1, -1.4], [7.1, 1.4]]) B.sph('sand', shade(C.sand, 1.02), 1.1, px, 0, pz, { ws: 12, hs: 6, half: true, sy: 0.34, sz: Math.abs(pz) > 6 ? 0.55 : 1.4, sx: Math.abs(px) > 7 ? 0.5 : 1.3 });
    } };

  // beach life round the great castle (pos = map centre): palms, water jets, surfboards, sand toys. Look only, no
  // colliders, so nothing new gets in the way. Static geometry, merged with the other props (cheap on phones).
  D.playa_beachlife = { desc: 'Palms, water jets and beach things (pos = map centre)', params: {}, variants: 1, mount: 'ground',
    build(B) {
      B.aoBase = null;
      const palm = (x, z, h, lean, turn) => {
        // one bent trunk with ring scars (it used to be six upright pieces, which read as a broken stair)
        const tp = []; for (let i = 0; i <= 30; i++) { const t = i / 30; tp.push(P3(x + Math.cos(turn) * lean * t * t, h * t, z + Math.sin(turn) * lean * t * t)); }
        B.tube('wood', '#a5743f', tp, (t) => (0.21 - t * 0.09 + 0.05 * Math.max(0, 1 - t * 9)) * (1 + 0.09 * Math.max(0, Math.sin(t * P * 20))), { radial: 9 });
        const tx = x + Math.cos(turn) * lean, tz = z + Math.sin(turn) * lean;
        for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + turn;
          B.sph(ns('foliage'), i % 2 ? '#2f9e58' : '#46bd63', 1, tx + Math.cos(a) * 0.95, h - 0.08, tz + Math.sin(a) * 0.95, { ws: 8, hs: 4, sx: 1.15, sy: 0.07, sz: 0.3, ry: -a, rz: -0.28 }); }
        for (let i = 0; i < 3; i++) B.sph('wood', '#7a4d28', 0.15, tx + Math.cos(i * 2.1) * 0.18, h - 0.22, tz + Math.sin(i * 2.1) * 0.18, { ws: 7, hs: 5 });
      };
      // a water jet: an arc from (x0,z0) to (x1,z1) with a ring at its foot and a splash where it lands
      const jet = (x0, z0, x1, z1, top) => {
        const p = []; for (let k = 0; k <= 10; k++) { const u = k / 10; p.push(P3(x0 + (x1 - x0) * u, 0.15 + 4 * top * u * (1 - u), z0 + (z1 - z0) * u)); }
        B.tube(ns('jet'), '#7fdcff', p, 0.085, { radial: 7 });
        B.cyl('gloss', '#ffc83d', 0.3, 0.2, x0, 0.1, z0, { seg: 10 });
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; B.sph(ns('jet'), i % 2 ? '#e8fbff' : '#a6e8ff', 0.11 + (i % 3) * 0.04, x1 + Math.cos(a) * 0.26, 0.1 + (i % 2) * 0.16, z1 + Math.sin(a) * 0.26, { ws: 12, hs: 8 }); }
      };
      const board = (x, z, c, ry, tilt) => { B.sph('gloss', c, 1, x, 0.95, z, { ws: 10, hs: 8, sx: 0.3, sy: 1.15, sz: 0.06, ry, rz: tilt }); B.sph(ns('gloss'), C.trim, 1, x, 0.95, z, { ws: 8, hs: 6, sx: 0.05, sy: 1.1, sz: 0.072, ry, rz: tilt }); };
      const bucket = (x, z, c) => { B.cyl('gloss', c, 0.2, 0.34, x, 0.17, z, { r2: 0.27, seg: 10 }); B.tor(ns('gloss'), C.trim, 0.25, 0.025, x, 0.36, z, { rx: HP, rs: 4, ts: 12 }); B.box(ns('wood'), '#ff5a4d', 0.06, 0.5, 0.06, x + 0.42, 0.2, z, { rz: 0.7, r: 0.02 }); B.box(ns('paint'), '#ff5a4d', 0.22, 0.04, 0.26, x + 0.62, 0.03, z, { r: 0.01 }); };
      const star = (x, z, c, ry) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + ry; B.sph(ns('gloss'), c, 1, x + Math.cos(a) * 0.2, 0.05, z + Math.sin(a) * 0.2, { ws: 6, hs: 4, sx: 0.24, sy: 0.05, sz: 0.09, ry: -a }); } };
      const ball = (x, z) => { B.sph('gloss', C.trim, 0.36, x, 0.36, z, { ws: 14, hs: 10 }); for (let i = 0; i < 3; i++) B.tor(ns('gloss'), ['#ff4f79', '#ffc83d', '#2f9bff'][i], 0.33, 0.06, x, 0.36, z, { rs: 4, ts: 16, ry: (i / 3) * P }); };
      // this half; the other half is the 180° turn
      for (const s of [1, -1]) {
        palm(s * 9.4, s * -7.2, 5.6, 0.9, s > 0 ? -0.6 : P - 0.6);
        palm(s * -9.3, s * -5.0, 4.6, 0.8, s > 0 ? P + 0.4 : 0.4);
        palm(s * -24.4, s * -22.0, 5.2, 1.0, s > 0 ? 0.5 : P + 0.5);
        palm(s * 6.2, s * -30.6, 4.8, 0.7, s > 0 ? 1.2 : P + 1.2);
        palm(s * -12.4, s * -29.8, 5.4, 0.9, s > 0 ? 2.4 : P + 2.4);
        // jets leaping from the water beside the pier and from either side of the castle door
        jet(s * 12.2, s * -8.6, s * 12.0, s * -3.4, 1.7);
        jet(s * 12.0, s * 8.4, s * 12.2, s * 3.6, 1.7);
        jet(s * 2.7, s * -7.3, s * 5.6, s * -7.4, 0.9);
        jet(s * -2.7, s * -7.3, s * -5.6, s * -7.4, 0.9);
        board(s * -8.9, s * -1.2, '#ff5a7a', s * 0.4, 0.12); board(s * -9.2, s * -0.4, '#2fc4b8', s * 0.7, -0.1); board(s * -9.0, s * 0.45, '#ffc83d', s * 0.3, 0.08);
        bucket(s * 8.3, s * -6.9, '#2f9bff'); bucket(s * -7.8, s * -10.4, '#ff8f45');
        star(s * 4.6, s * -9.4, '#ff8a5c', 0.3); star(s * -10.8, s * -18.6, '#ff5a7a', 1.1); star(s * 2.4, s * -22.5, '#ffb02e', 2.0);
        ball(s * -5.4, s * -13.6); ball(s * 9.2, s * -23.4);
        for (const [x, z, c] of [[-10.4, -14.2, '#4a90f0'], [3.8, -19.6, '#ff4f79']]) { B.box(ns('paint'), c, 0.9, 0.03, 1.8, s * x, 0.03, s * z, { r: 0.01, ry: s * x * 0.2 }); B.box(ns('paint'), C.trim, 0.92, 0.035, 0.3, s * x, 0.032, s * z, { r: 0.01, ry: s * x * 0.2 }); }
      }
    } };

  // giant painted letters, the kind every Caribbean town puts on its seafront (5 × 5 block font); solid: they are cover
  const F = { C: ['11111', '1', '1', '1', '11111'], A: ['11111', '10001', '11111', '10001', '10001'], R: ['11110', '10001', '11110', '10010', '10001'], I: ['1', '1', '1', '1', '1'], B: ['11110', '10001', '11110', '10001', '11110'], E: ['11111', '1', '1111', '1', '11111'], S: ['11111', '1', '11111', '00001', '11111'], U: ['10001', '10001', '10001', '10001', '11111'], F: ['11111', '1', '1111', '1', '1'], P: ['11111', '10001', '11111', '1', '1'], L: ['1', '1', '1', '1', '11111'], Y: ['10001', '10001', '11111', '00100', '00100'], O: ['11111', '10001', '10001', '10001', '11111'] };
  const word = (B, text, u, depth, y, z, cols, plain) => {
    let w = 0; const ws = [...text].map((ch) => Math.max(...F[ch].map((r) => r.length))); w = ws.reduce((a, b) => a + b + 0.9, -0.9) * u;
    let x = -w / 2;
    [...text].forEach((ch, i) => {
      const c = cols[i % cols.length];
      // uprights as one piece per column run, bars as one piece per row run: no brick joints
      const N = Math.max(...F[ch].map((r) => r.length)), on = (r, k) => F[ch][r]?.[k] === '1';
      for (let k = 0; k < N; k++) for (let r = 0; r < 5; r++) { if (!on(r, k) || on(r - 1, k)) continue; let e = r; while (on(e, k)) e++; if (e - r > 1) B.box('gloss', c, u, (e - r) * u, depth, x + (k + 0.5) * u, y + (5 - (r + e) / 2) * u, z, { r: 0.004 }); }
      F[ch].forEach((row, r) => { let k = 0; while (k < row.length) { if (row[k] !== '1') { k++; continue; } let e = k; while (row[e] === '1') e++; if (e - k > 1 || (!on(r - 1, k) && !on(r + 1, k))) B.box('gloss', c, (e - k) * u, u, depth * 0.985, x + (k + (e - k) / 2) * u, y + (4.5 - r) * u, z, { r: 0.004 }); k = e; } });
      x += (ws[i] + 0.9) * u;
    });
    return w;
  };
  D.playa_letters = { desc: 'Giant CARIBE letters on a plinth (solid cover), faces ±Z', params: { text: 'A–Z subset' }, variants: 1, mount: 'ground',
    build(B, o) {
      const t = o.text ?? 'CARIBE', w = word(B, t, 0.25, 0.5, 0.2, 0, ['#ff4f79', '#ffc83d', '#2fc4b8', '#4a90f0', '#ff8f45', '#8b5cf6']);
      B.box('paint', C.trim, w + 0.6, 0.2, 1.0, 0, 0.1, 0, { r: 0.03 });
      B.col(-w / 2, 0, -0.3, w / 2, 1.45, 0.3, { perch: true }); B.blob(w + 1, 1.6);
    } };
  D.playa_bar = { desc: 'Juice-bar dressing on its 3.2 × 1.2 × 1.1 counter block', params: {}, variants: 1, mount: 'ground',
    build(B) {
      B.aoBase = null;
      B.box('wood', C.woodLt, 3.4, 0.09, 1.4, 0, 1.13, 0, { r: 0.03 });
      for (const x of [-1.5, 1.5]) for (const z of [-0.5, 0.5]) B.cyl('wood', C.wood, 0.06, 2.7, x, 1.35, z, { seg: 7 });
      for (let i = 0; i < 9; i++) B.box('paint', i % 2 ? C.trim : '#ff4f79', 0.4, 0.05, 2.3, -1.6 + i * 0.4, 2.75, 0, { r: 0.01, rx: 0.12 });
      for (const [x, c] of [[-1, '#ff7f3f'], [-0.72, '#ffd94a'], [0.7, '#8bd14b'], [1, '#ff4f79']]) B.cyl('gloss', c, 0.075, 0.24, x, 1.3, 0.2, { r2: 0.1, seg: 9 });
      for (const [x, z] of [[-0.1, -0.1], [0.12, 0.05], [0, 0.22]]) B.sph('foliage', '#6cb84a', 0.13, x, 1.3, z, { ws: 8, hs: 6 });
    } };
  D.playa_sign = { desc: 'Painted board with block lettering (wall z = 0)', params: { text: '', color: '' }, variants: 1, mount: 'wall',
    build(B, o) { B.aoBase = null; const u = o.size ?? 0.13; const w = word(B, o.text ?? 'SURF', u, 0.08, 0.16, 0.12, [C.trim], true); B.box('paint', o.color ?? '#1677d2', w + 0.5, u * 5 + 0.34, 0.1, 0, u * 2.5 + 0.16, 0.05, { r: 0.04 }); } };

  D.playa_boat = { desc: 'Painted fishing boat pulled up on the sand (long axis X, solid)', params: { color: '', trim: '' }, variants: 1, mount: 'ground',
    build(B, o) {
      const c = o.color ?? '#2f7fe0', t = o.trim ?? '#ffc83d', L = 2.1;
      B.push(0, 0.02, 0, 0, 0.06, 0);
      B.sph('gloss', c, 1, 0, 0.72, 0, { ws: 18, hs: 12, half: true, sx: L, sy: 0.7, sz: 0.72, rx: P });
      B.sph('gloss', C.trim, 1, 0, 0.7, 0, { ws: 18, hs: 6, sx: L * 0.955, sy: 0.05, sz: 0.66 });
      B.tor('gloss', t, 1, 0.045, 0, 0.72, 0, { rx: HP, rs: 5, ts: 26, sx: L, sy: 0.72, sz: 1 });
      for (const x of [-0.9, 0, 0.9]) B.box('wood', C.woodLt, 0.28, 0.07, 1.15 - Math.abs(x) * 0.18, x, 0.76, 0, { r: 0.02 });
      for (const s of [-1, 1]) B.box('wood', C.wood, 2.3, 0.05, 0.07, 0.1, 0.84, s * 0.24, { r: 0.02, ry: s * 0.05 });
      B.pop(); B.col(-1.75, 0, -0.62, 1.75, 0.85, 0.62); B.blob(4.6, 2);
    } };

  D.playa_towel = { desc: 'Parasol, towel and beach ball', params: { color: '' }, variants: 1, mount: 'ground',
    build(B, o) {
      const c = o.color ?? '#ff4f79';
      B.cyl('wood', C.trim, 0.035, 3.05, 0, 1.52, 0, { seg: 7, rx: 0.08 });
      for (let i = 0; i < 8; i++) B.cyl('paint', i % 2 ? C.trim : c, 1.35, 0.5, 0, 3.05, 0.24, { r2: 0.03, seg: 3, rx: 0.08, ry: (i / 8) * TAU, sx: 0.98 - (i % 2) * 0.02, sz: 0.98 });
      B.box(ns('paint'), c, 0.85, 0.03, 1.8, 0.95, 0.03, 0.2, { r: 0.01, ry: 0.15 }); for (const z of [-0.5, 0, 0.5]) B.box(ns('paint'), C.trim, 0.86, 0.034, 0.16, 0.95 + z * 0.15, 0.031, 0.2 + z, { r: 0.01, ry: 0.15 });
      B.sph('gloss', C.trim, 0.2, -0.7, 0.2, 0.5, { ws: 12, hs: 8 }); B.tor('gloss', c, 0.17, 0.05, -0.7, 0.2, 0.5, { rs: 5, ts: 14, rx: 0.6 });
      B.blob(3, 3);
    } };

  D.playa_piles = { desc: 'Row of pier piles with rope along +X', params: { length: 'm' }, variants: 1, mount: 'ground',
    build(B, o) {
      B.aoBase = null; const L = o.length ?? 6, n = Math.max(1, Math.round(L / 3));
      let prev = null;
      for (let i = 0; i <= n; i++) { const x = (i / n) * L; B.cyl('wood', C.wood, 0.14, 3.2, x, -0.75, 0, { seg: 9 }); B.cyl('paint', C.trim, 0.155, 0.12, x, 0.88, 0, { seg: 9 }); B.bulb('#ffd88a', 0.09, x, 1.02, 0); if (i % 3 === 1) B.pool(x, 1.6, 0);
        if (prev !== null && !o.bare) { const p = []; for (let k = 0; k <= 8; k++) { const u = k / 8; p.push(P3(prev + (x - prev) * u, 0.74 - 0.7 * u * (1 - u), 0)); } B.tube(ns('wood'), '#e6d3a8', p, 0.028, { radial: 5 }); } prev = x; }
    } };
}

const parasols = [['#ff4f79', -6.4, -26.2], ['#4a90f0', 7.4, -20.6]];
export const PLACEMENTS = [
  { type: 'playa_house', pos: [-21.75, 0, -41.6], width: 8.5, height: 5.2, accent: '#1f7f7a' },
  { type: 'playa_house', pos: [-13.05, 0, -41.6], width: 8.9, height: 6.4, accent: '#3a57b8' },
  { type: 'playa_house', pos: [0, 0, -41.6], width: 17.2, height: 7.4, accent: '#ff7a45', base: 2.4, flat: true },
  { type: 'playa_house', pos: [13.05, 0, -41.6], width: 8.9, height: 5.8, accent: '#d23c5a' },
  { type: 'playa_house', pos: [21.75, 0, -41.6], width: 8.5, height: 6.6, accent: '#ffc83d' },
  { type: 'playa_castle', pos: [0, 0, -20.2], onlyIn: 'tide' },
  { type: 'playa_greatcastle', pos: [0, 0, 0], mirror: false },
  { type: 'playa_slidetower', pos: [0, 0, 0] },   // one per team (mirrored)
  { type: 'playa_beachlife', pos: [0, 0, 0], mirror: false },
  { type: 'playa_kioskroof', pos: [17.3, 0, -12.9], width: 2.4, depth: 3, height: 2.5 },
  { type: 'playa_sign', pos: [-19.6, 1.3, -17.2], text: 'SURF', color: '#1677d2', size: 0.17 },
  { type: 'playa_sign', pos: [-16.6, 1.3, -25.6], rotY: P, text: 'PLAYA', color: '#ff4f79', size: 0.15 },
  ...parasols.map(([color, x, z]) => ({ type: 'playa_towel', pos: [x, 0, z], color, rotY: x * 0.4 })),
  { type: 'playa_boat', pos: [-23.2, 0, -9.7], rotY: 0.12, color: '#ff5a4d', trim: '#fdf8ee' },
  { type: 'playa_piles', pos: [20.6, 0, 8], rotY: P / 2, length: 33 },
  { type: 'playa_piles', pos: [14, 0, -13.6], rotY: -P / 2, length: 11.4, bare: true },
  // surf club: boards, chairs, lights; the promenade: fruit stall, carts, benches
  { type: 'surfrack', pos: [-11.6, 0, -22.4], rotY: P / 2, count: 4 },
  { type: 'deckchair', pos: [-21.4, 2.8, -18.4], rotY: 0.2, variant: 1 },
  { type: 'bench', pos: [-17.4, 0, -31.7] }, { type: 'bench', pos: [11.6, 0, -31.9] },
  { type: 'lifering', pos: [19.9, 0, -20.4], rotY: -P / 2 },
  { type: 'bunting', pos: [-10.6, 0, -31.4], length: 7 }, { type: 'bunting', pos: [4.4, 0, -31.2], length: 7 },
];
