// Volcán Splash — prop pack ('paraiso_*') and set dressing: Caribbean gingerbread houses, Hawaiian gardens, tiki bars.
// Everything here is look only (no colliders of its own); cover comes from Tidewater's placements, listed below.
import * as THREE from 'three';
import { PLACEMENTS as BASE } from '../tidewater/props.js';
import { SQ, TERR } from '../tidewater/layout.js';
import { TUN } from './layout.js';

const P = Math.PI;

export function register(D, H) {
  const { shade, TAU, HP, P3, mulberry32 } = H;
  const ns = (m) => H.noShadow(m);
  const C = { white: '#fdf8ee', wood: '#9c6638', woodLt: '#c98f55', woodDk: '#7c4a28', bamboo: '#d9b25f', bambooDk: '#b88a3c', thatch: '#d6a44c', thatchDk: '#a97a2e', lava: '#ff6a2a', rock: '#5b4a55', jungle: '#2f8f4e', jungleLt: '#57b65c', flame: '#ffb02e' };
  const PAINT = ['#ff6f61', '#12c2b2', '#ffc53d', '#3fa9f5', '#ff77b7', '#8fd14f', '#ff9138'];
  const ROOF = ['#e0452c', '#0f9d8f', '#2f6fd6', '#e8862b'];
  const FLOWER = ['#ff2f6d', '#ffd21f', '#ff7a1a', '#ffffff', '#c44bd6'];

  // a hip roof over a w × d footprint, eaves at y, with ridge caps and ribs
  function hip(B, w, d, y, h, color, x = 0, z = 0) {
    const a = w / 2, b = d / 2, r = Math.max(0, a - b), q = Math.max(0, b - a);
    const E = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], R1 = [-r, h, -q], R2 = [r, h, q];
    const faces = w >= d ? [[E[3], E[2], R2, R1], [E[1], E[0], R1, R2], [E[2], E[1], R2], [E[0], E[3], R1]]
      : [[E[2], E[1], R1, R2], [E[0], E[3], R2, R1], [E[3], E[2], R2], [E[1], E[0], R1]];
    const pos = [];
    for (const f of faces) for (let i = 1; i < f.length - 1; i++) pos.push(...f[0], ...f[i], ...f[i + 1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3));
    g.computeVertexNormals();
    B.add('paint', g, color, x, y, z);
    const dk = shade(color, 0.78);
    const line = (p0, p1, rad, c) => B.tube(ns('paint'), c, [[x + p0[0], y + p0[1], z + p0[2]], [x + p1[0], y + p1[1], z + p1[2]]], rad, { radial: 5 });
    line(R1, R2, 0.11, C.white);
    for (const f of faces) { line(f[0], f[f.length - 1], 0.08, C.white); line(f[0], f[1], 0.09, dk); }
    for (const f of faces) for (let i = 1; i < 6; i++) { const t = i / 6, A = f[0], Bq = f[1], T0 = f.length === 4 ? f[3] : f[2], T1 = f[2];
      line([A[0] + (Bq[0] - A[0]) * t, 0.04, A[2] + (Bq[2] - A[2]) * t], [T0[0] + (T1[0] - T0[0]) * t, h + 0.02, T0[2] + (T1[2] - T0[2]) * t], 0.035, dk); }
  }
  // a shaggy thatch cone (tiki / palapa roof)
  function thatch(B, x, y, z, R, h) {
    for (let i = 0; i < 4; i++) { const t = i / 4, r = R * (1 - t * 0.7); B.cyl('thatch', i % 2 ? C.thatchDk : C.thatch, r, h * 0.34, x, y + h * (0.17 + t * 0.74), z, { r2: r * 0.5, seg: 14 }); }
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; B.box(ns('thatch'), i % 2 ? C.thatch : C.thatchDk, R * 0.26, 0.4, 0.04, x + Math.cos(a) * R * 0.97, y - 0.1, z + Math.sin(a) * R * 0.97, { ry: HP - a, rx: 0.3, r: 0.01 }); }
    B.sph('wood', C.woodDk, 0.16, x, y + h * 1.06, z, { ws: 8, hs: 5 });
  }
  const flower = (B, x, y, z, c) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; B.sph(ns('gloss'), c, 0.07, x + Math.cos(a) * 0.07, y, z + Math.sin(a) * 0.07, { ws: 6, hs: 4, sy: 0.45 }); } B.sph(ns('gloss'), '#ffe14a', 0.045, x, y + 0.03, z, { ws: 6, hs: 4 }); };
  function hibiscus(B, x, z, s = 1, k = 0) {
    for (let i = 0; i < 6; i++) B.sph('foliage', i % 2 ? C.jungle : C.jungleLt, B.r(0.3, 0.44) * s, x + B.r(-0.4, 0.4) * s, B.r(0.24, 0.55) * s, z + B.r(-0.4, 0.4) * s, { ws: 8, hs: 6, sy: 0.85 });
    for (let i = 0; i < 8; i++) { const a = B.r(0, TAU), t = B.r(0.3, 0.65) * s; flower(B, x + Math.cos(a) * t, B.r(0.45, 0.85) * s, z + Math.sin(a) * t, FLOWER[(k + (i % 2)) % FLOWER.length]); }
  }
  // big paddle leaves (banana plant)
  function banana(B, x, z, s = 1) {
    for (let k = 0; k < 2; k++) B.cyl('wood', '#8aa83c', 0.1 * s, 1.5 * s, x + k * 0.24 * s, 0.75 * s, z - k * 0.18 * s, { r2: 0.07 * s, seg: 8 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + B.r(-0.2, 0.2), len = B.r(1.1, 1.5) * s, y0 = B.r(1.2, 1.7) * s;
      const pts = [0, 0.33, 0.66, 1].map((t) => [x + Math.cos(a) * len * t, y0 + 0.9 * s * t - 0.95 * s * t * t, z + Math.sin(a) * len * t]);
      B.tube(ns('foliage'), '#5c9a34', pts, 0.028 * s, { radial: 5 });
      for (let j = 1; j < 4; j++) B.sph('foliage', i % 2 ? '#3fae4e' : '#69c24a', 0.3 * s, pts[j][0], pts[j][1], pts[j][2], { ws: 8, hs: 5, sx: j === 3 ? 0.7 : 1, sy: 0.14, sz: j === 3 ? 0.7 : 1 });
    }
  }
  function torch(B, x, z) {
    B.cyl('wood', C.bambooDk, 0.055, 1.9, x, 0.95, z, { seg: 7 });
    for (const y of [0.4, 0.9, 1.4]) B.cyl(ns('wood'), C.woodDk, 0.068, 0.04, x, y, z, { seg: 7 });
    B.cyl('wood', C.woodLt, 0.09, 0.26, x, 1.98, z, { r2: 0.17, seg: 8 });
    B.sph(ns('glow'), C.lava, 0.13, x, 2.2, z, { ws: 8, hs: 6, sy: 1.5 }); B.sph(ns('glow'), C.flame, 0.085, x, 2.33, z, { ws: 8, hs: 6, sy: 1.7 });
  }
  function board(B, x, z, ry, k) {
    B.sph('gloss', PAINT[k % PAINT.length], 1, x, 1.0, z, { ws: 14, hs: 10, sx: 0.3, sy: 1.05, sz: 0.055 });
    B.box(ns('gloss'), C.white, 0.07, 1.9, 0.13, x, 1.0, z, { r: 0.02, ry });
  }

  // ------------------------------------------------------------------------------------------------ houses
  D.paraiso_house = {
    desc: 'Caribbean gingerbread house front (z = 0, faces +Z, pos = bottom centre)', params: { width: 'm', height: 'm', seed: 'n' }, variants: 1, mount: 'wall',
    build(B, o) {
      B.aoBase = null;
      const W = o.width ?? 8, Ht = o.height ?? 5, s = o.seed ?? 0, trim = C.white, body = PAINT[s % PAINT.length], acc = PAINT[(s + 3) % PAINT.length], roof = ROOF[s % ROOF.length];
      if (W < 2.4 || Ht < 2.4) return;
      // clapboard siding + corner trim
      B.box('paint', body, W, Ht, 0.04, 0, Ht / 2, 0.02, { r: 0.01 });
      for (let y = 0.28; y < Ht - 0.1; y += 0.3) B.box(ns('paint'), shade(body, 0.86), W, 0.035, 0.03, 0, y, 0.045);
      for (const k of [-1, 1]) B.box('paint', trim, 0.18, Ht, 0.1, k * (W / 2 - 0.09), Ht / 2, 0.06, { r: 0.02 });
      const n = Math.max(1, Math.round(W / 2.6)), bay = W / n;
      const windowAt = (x, y, w, h) => {
        B.box('paint', trim, w + 0.2, h + 0.2, 0.07, x, y, 0.07, { r: 0.02 });
        B.box(ns('glass'), '#2a5874', w, h, 0.05, x, y, 0.1, { r: 0.01 });
        B.box(ns('paint'), trim, 0.05, h, 0.03, x, y, 0.13); B.box(ns('paint'), trim, w, 0.05, 0.03, x, y, 0.13);
        for (const k of [-1, 1]) { const sx = x + k * (w / 2 + 0.27); B.box('paint', acc, 0.4, h + 0.1, 0.06, sx, y, 0.11, { r: 0.02 }); for (let j = 0; j < 6; j++) B.box(ns('paint'), shade(acc, 0.72), 0.3, 0.045, 0.03, sx, y - h / 2 + 0.14 + j * (h - 0.2) / 5, 0.15, { rx: 0.5 }); }
        // flower box
        B.box('wood', C.woodLt, w + 0.1, 0.16, 0.22, x, y - h / 2 - 0.19, 0.16, { r: 0.03 });
        for (let j = 0; j < 4; j++) { B.sph(ns('foliage'), C.jungleLt, 0.11, x - w * 0.36 + j * w * 0.24, y - h / 2 - 0.08, 0.2, { ws: 6, hs: 4 }); flower(B, x - w * 0.36 + j * w * 0.24, y - h / 2 + 0.02, 0.25, FLOWER[(s + j) % FLOWER.length]); }
      };
      for (let i = 0; i < n; i++) {
        const x = -W / 2 + bay * (i + 0.5), door = i === (n >> 1);
        if (door) {
          B.box('paint', trim, 1.3, 2.3, 0.08, x, 1.15, 0.07, { r: 0.02 }); B.box('paint', acc, 1.05, 2.15, 0.08, x, 1.08, 0.11, { r: 0.02 });
          for (const k of [-1, 1]) for (const y of [0.6, 1.5]) B.box(ns('paint'), shade(acc, 0.8), 0.34, 0.66, 0.03, x + k * 0.24, y, 0.16, { r: 0.02 });
          B.sph('metal', 'mustard', 0.05, x + 0.09, 1.08, 0.19, { ws: 6, hs: 4 });
        } else if (bay >= 2.0) windowAt(x, 1.5, 0.82, 1.1);
        if (Ht >= 5 && bay >= 2.0) windowAt(x, Math.min(Ht - 1.2, 4.1), 0.82, 1.05);
      }
      // porch roof with a fretwork valance on slim posts
      if (Ht >= 3.2) {
        const y = 2.72, dp = 0.95;
        B.box('paint', roof, W + 0.1, 0.07, dp + 0.12, 0, y + 0.12, dp / 2, { rx: 0.22, r: 0.01 });
        for (let x = -W / 2 + 0.2; x <= W / 2 - 0.2; x += 0.34) B.box(ns('paint'), shade(roof, 0.82), 0.05, 0.04, dp + 0.12, x, y + 0.17, dp / 2, { rx: 0.22 });
        B.box('paint', trim, W + 0.1, 0.1, 0.07, 0, y - 0.04, dp, { r: 0.02 });
        for (let x = -W / 2 + 0.3, i = 0; x <= W / 2 - 0.2; x += 0.62, i++) B.bulb(['#ffd88a', '#ff9fc4', '#8fe8ff', '#ffe9b8'][(i + s) % 4], 0.065, x, y - 0.27, dp + 0.05);
        for (let x = -W / 2 + 0.12; x <= W / 2 - 0.1; x += 0.24) { B.cyl(ns('paint'), trim, 0.085, 0.14, x, y - 0.15, dp, { r2: 0.01, seg: 3, rx: P }); B.sph(ns('paint'), trim, 0.035, x + 0.12, y - 0.12, dp, { ws: 5, hs: 4 }); }
        for (let i = 0; i <= n; i++) { const x = -W / 2 + 0.09 + (i / n) * (W - 0.18); B.cyl('paint', trim, 0.055, y, x, y / 2, dp, { seg: 8 }); for (const k of [-1, 1]) B.tor(ns('paint'), trim, 0.22, 0.025, x + k * 0.22, y - 0.28, dp, { ts: 8, rs: 4, arc: 0.25, rz: k > 0 ? HP : 0 }); }
      }
      // corrugated eave + centre gable with fretwork
      const top = Ht;
      B.box('paint', roof, W + 0.4, 0.09, 0.85, 0, top + 0.16, 0.24, { rx: 0.3, r: 0.01 });
      for (let x = -W / 2; x <= W / 2; x += 0.3) B.box(ns('paint'), shade(roof, 0.82), 0.05, 0.05, 0.85, x, top + 0.21, 0.24, { rx: 0.3 });
      B.box('paint', trim, W + 0.4, 0.14, 0.1, 0, top + 0.02, 0.62, { r: 0.02 });
      if (W >= 4) {
        const gw = Math.min(W * 0.55, 3.4), gh = gw * 0.34;
        for (const k of [-1, 1]) { const len = Math.hypot(gw / 2, gh), a = Math.atan2(gh, gw / 2) * -k; B.box('paint', roof, len + 0.2, 0.12, 0.7, k * gw / 4, top + 0.3 + gh / 2, 0.22, { rz: a, r: 0.02 }); B.box('paint', trim, len + 0.2, 0.09, 0.06, k * gw / 4, top + 0.22 + gh / 2, 0.58, { rz: a, r: 0.01 }); }
        for (let i = -3; i <= 3; i++) { const h = gh * (1 - Math.abs(i) / 3.6); B.box(ns('paint'), body, gw / 8, h, 0.05, i * gw / 8, top + 0.2 + h / 2, 0.3); }
        B.sph('paint', trim, 0.11, 0, top + 0.42 + gh, 0.4, { ws: 8, hs: 6 });
        B.tor(ns('paint'), trim, gh * 0.24, 0.035, 0, top + 0.2 + gh * 0.4, 0.34, { ts: 14, rs: 5 });
      }
    },
  };

  D.paraiso_roof = {
    desc: 'Island roof on a big building (pos = top centre)', params: { width: 'm', depth: 'm', seed: 'n' }, variants: 1, mount: 'ground',
    build(B, o) {
      B.aoBase = null;
      const W = o.width ?? 6, Dp = o.depth ?? 5, s = o.seed ?? 0;
      if ((o.pos?.[1] ?? 0) >= 4.4) { hip(B, W + 1.3, Dp + 1.3, (o.y ?? 0) + 0.04, Math.min(2.6, Math.min(W, Dp) * 0.32 + 0.6), ROOF[s % ROOF.length], 0, 0); return; }
      // low roofs are fought on: a thatch parasol or two, nothing that fills the deck
      for (let i = 0; i < Math.max(1, Math.floor(W / 4)); i++) { const x = -W / 2 + 2 + i * 4; B.cyl('wood', C.bambooDk, 0.05, 2.3, x, 1.15, 0, { seg: 6 }); thatch(B, x, 2.2, 0, 1.15, 0.7); }
    },
  };

  // ------------------------------------------------------------------------------------------------ gardens
  D.paraiso_spot = {
    desc: 'Island planting in place of a street prop', params: { kind: 'tall|seat|small', seed: 'n' }, variants: 1, mount: 'ground',
    build(B, o) {
      const k = o.kind ?? 'small', s = o.seed ?? 0;
      B.rng = mulberry32(2027 + s * 91);
      if (k === 'tall') {
        if (o.pos && (o.pos[1] > 1.5 || Math.abs(o.pos[2]) > 27)) { torch(B, 0, 0); hibiscus(B, 0.3, 0.2, 0.7, s); return; }
        if (s % 3 === 2) { banana(B, 0, 0, 1.15); hibiscus(B, 0.4, 0.4, 0.6, s); return; }
        D.tree.build(B, { variant: 1, height: 4.8 + (s % 3) * 0.7 }); hibiscus(B, 0, 0, 0.8, s); return;
      }
      if (k === 'seat') { D.deckchair.build(B, { variant: 1, color: ['coral', 'teal', 'mustard'][s % 3] }); return; }
      if (s % 4 === 0) { torch(B, 0, 0); return; }
      if (s % 4 === 1) { board(B, -0.35, 0, 0, s); board(B, 0.35, 0.04, 0, s + 2); B.box('wood', C.bambooDk, 1.3, 0.09, 0.09, 0, 1.15, -0.1, { r: 0.02 }); return; }
      hibiscus(B, 0, 0, 0.95, s);
    },
  };

  // ------------------------------------------------------------------------------------------------ landmarks
  D.paraiso_grove = { desc: 'Palm, banana and hibiscus clump', params: { seed: 'n' }, variants: 1, mount: 'ground',
    build(B, o) {
      B.aoBase = null; const s = o.seed ?? 1; B.rng = mulberry32(411 + s * 13);
      B.cyl('wood', '#c9a066', 1.35, 0.14, 0, 0.07, 0, { seg: 18 });
      B.col(-0.6, 0, -0.45, 0.65, 2.2, 0.15);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; B.sph('paint', i % 2 ? '#8d8079' : '#a89c92', 0.2, Math.cos(a) * 1.35, 0.14, Math.sin(a) * 1.35, { ws: 7, hs: 5, sy: 0.7 }); }
      B.push(-0.35, 0, -0.2, s); D.tree.build(B, { variant: 1, height: 5.6 }); B.pop();
      B.push(0.4, 0, -0.1, s + 2.4); D.tree.build(B, { variant: 1, height: 4.1 }); B.pop();
      banana(B, 0.3, 0.55, 0.85); hibiscus(B, -0.65, 0.5, 0.75, s); hibiscus(B, 0.8, -0.55, 0.6, s + 1);
    } };

  D.paraiso_tikibar = { desc: 'Hawaiian tiki bar: bamboo counter under a thatch roof', params: {}, variants: 1, mount: 'ground',
    build(B) {
      B.aoBase = null;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.cyl('wood', C.bambooDk, 0.11, 2.7, sx * 1.45, 1.35, sz * 1.05, { seg: 8 });
      B.col(-1.6, 0, 0.85, 1.6, 1.15, 1.35);
      for (const sx of [-1, 1]) B.col(sx * 1.45 - 0.12, 0, -1.17, sx * 1.45 + 0.12, 2.7, -0.93);
      for (let i = 0; i < 18; i++) B.cyl('wood', i % 2 ? C.bamboo : C.bambooDk, 0.085, 1.0, -1.4 + i * 0.165, 0.55, 1.05, { seg: 7 });
      B.box('wood', C.woodDk, 3.2, 0.11, 0.5, 0, 1.12, 1.1, { r: 0.03 });
      thatch(B, 0, 2.65, 0, 2.5, 1.5);
      B.box('wood', C.woodLt, 1.9, 0.42, 0.08, 0, 2.3, 1.42, { r: 0.04 });
      for (let i = 0; i < 4; i++) B.sph(ns('gloss'), PAINT[i + 1], 0.11, -0.6 + i * 0.4, 2.3, 1.48, { ws: 8, hs: 6, sz: 0.35 });
      for (let i = 0; i < 5; i++) { const x = -1.2 + i * 0.6; B.cyl(ns('gloss'), PAINT[i % PAINT.length], 0.09, 0.26, x, 1.31, 1.08, { r2: 0.11, seg: 10 }); B.cyl(ns('paint'), C.white, 0.012, 0.22, x + 0.05, 1.5, 1.08, { seg: 4, rz: -0.3 }); }
      for (const x of [-0.9, 0, 0.9]) { B.cyl('wood', C.woodLt, 0.24, 0.1, x, 0.78, 1.75, { seg: 12 }); B.cyl('metal', 'galv', 0.05, 0.76, x, 0.38, 1.75, { seg: 6 }); }
      hibiscus(B, -1.9, -0.9, 0.9, 1); hibiscus(B, 1.9, -0.9, 0.9, 3); torch(B, -2.2, 1.3); torch(B, 2.2, 1.3);
    } };

  // an original carved post: stacked painted masks and a leaf crown
  D.paraiso_totem = { desc: 'Carved tiki post', params: { seed: 'n' }, variants: 1, mount: 'ground',
    build(B, o) {
      B.aoBase = null; const s = o.seed ?? 0;
      B.cyl('wood', '#8d8079', 0.62, 0.22, 0, 0.11, 0, { seg: 12 });
      B.col(-0.45, 0, -0.45, 0.45, 2.9, 0.45);
      let y = 0.22;
      for (let i = 0; i < 3; i++) {
        const h = 0.9, r = 0.44 - i * 0.03, eye = FLOWER[(s + i) % 3];
        B.cyl('wood', i % 2 ? C.woodDk : C.wood, r, h, 0, y + h / 2, 0, { r2: r * 0.92, seg: 10 });
        for (const k of [-1, 1]) { B.sph(ns('gloss'), C.white, 0.12, k * 0.16, y + 0.6, r * 0.9, { ws: 9, hs: 7, sz: 0.45 }); B.sph(ns('gloss'), '#1c2430', 0.055, k * 0.16, y + 0.59, r * 0.98, { ws: 7, hs: 5 }); B.box(ns('paint'), eye, 0.28, 0.07, 0.08, k * 0.17, y + 0.75, r * 0.92, { rz: k * 0.3, r: 0.02 }); }
        B.box('wood', C.woodLt, 0.14, 0.26, 0.16, 0, y + 0.45, r, { r: 0.04 });
        B.box(ns('paint'), '#3a2418', 0.46, 0.18, 0.08, 0, y + 0.2, r * 0.93, { r: 0.04 });
        for (let j = -2; j <= 2; j++) B.box(ns('paint'), C.white, 0.06, 0.08, 0.03, j * 0.08, y + 0.24, r * 0.98);
        B.tor(ns('paint'), eye, r * 1.0, 0.045, 0, y + h - 0.03, 0, { rx: HP, ts: 18, rs: 6 });
        y += h;
      }
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; B.sph('foliage', i % 2 ? C.jungle : C.jungleLt, 0.42, Math.cos(a) * 0.36, y + 0.22, Math.sin(a) * 0.36, { ws: 8, hs: 5, sy: 0.2, sx: 0.8 }); }
      flower(B, 0, y + 0.4, 0, FLOWER[s % 5]);
    } };

  D.paraiso_canoe = { desc: 'Outrigger canoe on the water', params: { seed: 'n' }, variants: 1, mount: 'ground',
    build(B, o) {
      B.aoBase = null; const s = o.seed ?? 0, c = PAINT[s % PAINT.length];
      B.sph('gloss', c, 1, 0, 0.25, 0, { ws: 20, hs: 12, sx: 2.9, sy: 0.42, sz: 0.55 });
      B.sph(ns('paint'), C.woodDk, 1, 0, 0.5, 0, { ws: 16, hs: 8, sx: 2.3, sy: 0.14, sz: 0.4 });
      B.sph(ns('gloss'), C.white, 1, 0, 0.36, 0, { ws: 20, hs: 8, sx: 2.95, sy: 0.07, sz: 0.57 });
      for (const k of [-1, 1]) B.tube('wood', C.woodLt, [[k * 1.1, 0.55, 0], [k * 1.1, 0.85, 0.9], [k * 1.1, 0.25, 1.75]], 0.06, { radial: 6 });
      B.sph('wood', C.bamboo, 1, 0, 0.16, 1.8, { ws: 14, hs: 8, sx: 1.9, sy: 0.17, sz: 0.17 });
      B.cyl('wood', C.woodLt, 0.05, 2.9, 0.2, 1.8, 0, { seg: 6 });
      B.cyl('paint', FLOWER[(s + 1) % 3], 1.05, 0.04, 0.75, 2.1, 0, { seg: 3, rx: HP, rz: HP });
    } };

  D.paraiso_volcano = { desc: 'Island volcano far out at sea', params: {}, variants: 1, mount: 'ground',
    build(B) {
      B.aoBase = null;
      B.lathe(ns('paint'), '#3d9b58', [[0, 0], [52, 0], [40, 6], [29, 14], [20, 21]], 0, 0, 0, { seg: 26, kind: 4 });
      B.lathe(ns('paint'), '#7a5a5e', [[20, 21], [13, 30], [7.5, 38], [6, 39], [4.5, 36.5], [0, 36.5]], 0, 0, 0, { seg: 26, kind: 4 });
      B.cyl(ns('glow'), C.lava, 4.6, 0.5, 0, 36.9, 0, { seg: 20 });
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.6; B.tube(ns('glow'), C.lava, [[Math.cos(a) * 6.3, 39, Math.sin(a) * 6.3], [Math.cos(a) * 10, 34.4, Math.sin(a) * 10], [Math.cos(a + 0.12) * 15, 28, Math.sin(a + 0.12) * 15]], (t) => 0.75 - t * 0.6, { radial: 6 }); }
      for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; B.sph(ns('foliage'), i % 2 ? C.jungle : C.jungleLt, 3.2 + (i % 3), Math.cos(a) * 46, 2, Math.sin(a) * 46, { ws: 8, hs: 6, sy: 0.6 }); }
      for (let i = 0; i < 22; i++) {   // a leaning plume of overlapping puffs, darker at the crater
        const t = i / 21, a = i * 2.4, r = 2.0 + t * 4.6;
        B.sph(ns('paint'), t < 0.25 ? '#b9a9ac' : t < 0.5 ? '#d8ccd2' : '#f0ebf1', r * (0.8 + 0.35 * Math.abs(Math.sin(i * 1.7))), t * t * 14 + Math.cos(a) * (0.8 + t * 3), 40 + t * 21 + Math.sin(i * 3.1) * 0.8, Math.sin(a) * (0.8 + t * 3), { ws: 12, hs: 9, kind: 3 });
      }
    } };
  // ------------------------------------------------------------------------------------------------ the tunnels
  // dressing for the west tunnel (pos = map centre, y 0; the mirrored copy dresses the east one)
  D.paraiso_tunnel = { desc: 'Pool deck over a fighting tunnel: water ceiling inside, pool on top', params: {}, variants: 1, mount: 'ground',
    build(B) {
      B.aoBase = null;
      const { x0, x1, z0, z1, ceil, top } = TUN, cx = (x0 + x1) / 2, w = x1 - x0, L = z1 - z0;
      // the "glass floor" of the pool seen from below: glowing water, light ripples, frames, floats and fish
      B.box(ns('glow'), '#1796c8', w - 0.9, 0.04, L - 0.5, cx, ceil - 0.02, 0, { r: 0.005 });
      for (let i = 0; i < 26; i++) {
        const z = z0 + 0.6 + (i / 25) * (L - 1.2), ph = i * 1.7;
        B.tube(ns('glow'), i % 2 ? '#7fe8ff' : '#48c6ee', [0, 1, 2, 3, 4, 5].map((k) => [x0 + 0.55 + (k / 5) * (w - 1.1), ceil - 0.06, z + Math.sin(k * 1.9 + ph) * 0.28]), 0.022, { radial: 4 });
      }
      for (let z = z0 + 0.3; z <= z1 - 0.2; z += 2.62) B.box('paint', '#fdf8ee', w - 0.7, 0.13, 0.16, cx, ceil - 0.07, z, { r: 0.03 });
      for (const [x, z, c] of [[cx - 0.9, -6.4, '#ff5a8c'], [cx + 0.8, -3.6, '#ffc21f'], [cx - 0.3, 3.3, '#ff8a1f'], [cx + 0.9, 6.3, '#7c55e8']]) B.tor('gloss', c, 0.42, 0.13, x, ceil - 0.11, z, { rx: HP, ts: 22, rs: 8 });
      for (const [x, z, k] of [[cx + 0.5, -5.2, 0], [cx - 0.6, -2.2, 1], [cx + 0.2, 1.9, 2], [cx - 0.8, 5.0, 0], [cx + 0.6, 7.0, 1]]) {
        const c = ['#ffb02e', '#ff6f61', '#ffe14a'][k];
        B.sph(ns('glow'), c, 0.2, x, ceil - 0.08, z, { ws: 10, hs: 6, sx: 1.6, sy: 0.2, sz: 0.8 });
        B.cyl(ns('glow'), c, 0.2, 0.03, x - 0.42, ceil - 0.08, z, { seg: 3 });
        B.sph(ns('gloss'), '#14303f', 0.04, x + 0.18, ceil - 0.12, z + 0.05, { ws: 6, hs: 4 });
      }
      // glowing strips along the walls + neon waves over the doors and mouths
      for (const x of [x0 + 0.43, x1 - 0.43]) for (const [a, b] of [[z0, -5.4], [-1.4, 1.4], [5.4, z1]]) { B.box(ns('glow'), '#ff4fa0', 0.04, 0.09, b - a - 0.2, x, 2.55, (a + b) / 2, { r: 0.01 }); B.box(ns('glow'), '#4ff0d0', 0.04, 0.09, b - a - 0.2, x, 0.18, (a + b) / 2, { r: 0.01 }); }
      for (const x of [x0 - 0.02, x1 + 0.02]) for (const z of [-3.4, 3.4]) { for (const [y, c] of [[2.84, '#4ff0d0'], [2.6, '#7fe8ff']]) B.tube(ns('glow'), c, Array.from({ length: 25 }, (_, i) => [x, y + Math.sin((i / 24) * Math.PI * 6) * 0.11, z - 1.95 + (i / 24) * 3.9]), 0.045, { radial: 6 }); }
      // on top: coping, a shallow pool down the middle, floats, ladder, parasols
      for (const x of [x0, x1]) B.box('paint', '#ff8a1f', 0.22, 0.18, L, x, top + 0.02, 0, { r: 0.05 });
      B.box(ns('gloss'), '#57d8f5', 2.1, 0.05, 9.5, cx + 0.55, top + 0.02, 0, { r: 0.01 });
      for (const dx of [-1.1, 1.1]) B.box('paint', '#fdf8ee', 0.18, 0.11, 9.8, cx + 0.55 + dx, top + 0.05, 0, { r: 0.03 });
      for (const dz of [-4.85, 4.85]) B.box('paint', '#fdf8ee', 2.4, 0.11, 0.18, cx + 0.55, top + 0.05, dz, { r: 0.03 });
      for (const [z, c] of [[-3.1, '#ffc21f'], [0.4, '#ff5a8c'], [3.4, '#7c55e8']]) B.tor('gloss', c, 0.36, 0.12, cx + 0.55 + Math.sin(z) * 0.4, top + 0.13, z, { rx: HP, ts: 22, rs: 8 });
      for (const z of [z0 + 0.5, z1 - 0.5]) { B.cyl('wood', C.bambooDk, 0.05, 2.4, x1 - 0.4, top + 1.2, z, { seg: 6 }); thatch(B, x1 - 0.4, top + 2.3, z, 1.1, 0.65); }
    } };
}

// ------------------------------------------------------------------------------------------------ set dressing
// Tidewater's cover stays; its clock tower becomes the water park; island pieces are added around the square.
const inTunnel = (it) => { const [x, , z] = it.pos, ax = Math.abs(x); return ax > 12.2 && ax < 17.8 && Math.abs(z) < 15 && !/colonnade|arcadefront|kerb|pier|lifeboat|townhall|balustrade|rampbal|searail/.test(it.type); };
const base = BASE.filter((it) => !inTunnel(it) && !/_clocktower$|_slidetower$|_lazyriver$|_bowlslide$|_mushroom$|bunting$/.test(it.type));
export const PLACEMENTS = [
  { type: 'paraiso_tunnel', pos: [0, 0, 0] },
  { type: 'tidewater_slidetower', pos: [0, TERR.daisTop, 0], rotY: 0, mirror: false },
  { type: 'tidewater_lazyriver', pos: [0, SQ, 0], rotY: 0, mirror: false },
  { type: 'tidewater_bowlslide', pos: [-33, -1.6, -17], rotY: 0 },
  { type: 'tidewater_mushroom', pos: [-6.2, SQ, -32.5] },
  { type: 'tidewater_mushroom', pos: [14.6, SQ, -22] },
  { type: 'paraiso_tikibar', pos: [-23.2, 0, -25], rotY: P / 2 },
  { type: 'paraiso_totem', pos: [-11.4, SQ, -9.6], rotY: -0.7, seed: 0 },
  { type: 'paraiso_totem', pos: [12.2, SQ, -36.4], rotY: -0.4, seed: 1 },
  { type: 'paraiso_grove', pos: [-24.2, 0, -33.5], seed: 2 },
  { type: 'paraiso_grove', pos: [-24.4, 0, -4.2], seed: 5 },
  { type: 'paraiso_grove', pos: [15.6, SQ, -36.2], seed: 3 },
  { type: 'paraiso_canoe', pos: [-33.5, -1.5, 3.5], rotY: 1.3, seed: 1 },
  { type: 'paraiso_canoe', pos: [-30, -1.5, -38], rotY: -0.5, seed: 4 },
  { type: 'paraiso_volcano', pos: [-70, -2, 150], mirror: false },
  { type: 'bunting', pos: [-4.9, SQ, -26.6], rotY: 0, length: 9.8, height: 4.5, posts: false },
  ...base,
];
