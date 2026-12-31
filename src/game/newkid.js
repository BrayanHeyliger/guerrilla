// The new Water Rumble kid: one Blender head (ears, fade, curly puff) with a painted face, worn on the game's rig so
// every outfit, weapon, animation, body type and hood keeps working. It replaces the old procedural head and eyes.
import * as THREE from 'three';
import { BONE_NAMES } from './character-geo.js';
import { isTouchDevice } from '../core/touch.js';
import { NK_MESH, NK_FACE, NK_SHUT, NK_FADE } from './newkid-data.js';
import { CAST, CAST_IDS } from './cast.js';
import { CAST_FACES } from './cast-data.js';
import { SURFER_LOOKS } from './surfer-looks.js';
import { haircut } from './surfer-hair.js';

const S = 0.00217;                                   // model px → metres
const CX = 462, CHIN_PY = 383, D0 = 453.5;           // model px: centre line, chin, head centre depth
const CHIN_Y = 1.055, Z0 = 0.011;                    // where those land on the rig
const NECK_DROP = 0.016;                             // the head sits this much lower: the neck matches the reference
const HEAD_K = 0.87;                                 // head size against the body, measured on the reference's front view
const PIVOT_Y = CHIN_Y - NECK_DROP;                  // the chin stays where it is
export const headScale = (g, k = HEAD_K, tall = true) => { g.translate(0, -PIVOT_Y, -Z0); g.scale(k, tall ? k : 1, k); g.translate(0, PIVOT_Y, Z0); return g; };
const BASE = [154, 74, 63];                          // the skin colour the face was painted on
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const BONE = (n) => BONE_NAMES.indexOf(n);

// Brayan's own cut: a short, round afro made of little curls that follow the skull, with a clean hairline.
function shortAfro() {
  const C = [0, 1.262, 0.004], A = [0.124, 0.128, 0.128];
  const ball = new THREE.IcosahedronGeometry(1, 1), bp = ball.attributes.position;
  const uniq = [], ids = [], seen = new Map();          // weld the ball so each curl shades round
  for (let i = 0; i < bp.count; i++) {
    const v = [bp.getX(i), bp.getY(i), bp.getZ(i)], key = v.map((n) => n.toFixed(3)).join();
    if (!seen.has(key)) { seen.set(key, uniq.length); uniq.push(v); }
    ids.push(seen.get(key));
  }
  const pos = [], nor = [], idx = [];
  const N = 620;
  for (let k = 0; k < N; k++) {
    const dy = 1 - 2 * (k + 0.5) / N, q = Math.sqrt(1 - dy * dy), t = k * 2.399963;
    const dx = q * Math.cos(t), dz = q * Math.sin(t);
    const line = -0.04 + 0.6 * sstep(0.1, 0.8, dz) + 0.3 * sstep(0.2, 0.9, -dz) * 0;   // higher on the forehead than at the sides and back
    if (dy < line) continue;
    const skull = 1 / Math.hypot(dx / A[0], dy / A[1], dz / A[2]);
    const edge = sstep(line, line + 0.22, dy);           // small curls at the hairline, fuller on top
    const rad = (0.0115 + 0.006 * edge) * (1 + 0.14 * Math.sin(k * 7.3));
    const out = skull + 0.004 + 0.013 * edge + 0.008 * sstep(0.55, 1, dy);
    const base = pos.length / 3;
    for (const [x, y, z] of uniq) {
      pos.push(C[0] + dx * out + x * rad, C[1] + dy * out + y * rad - NECK_DROP, C[2] + dz * out + z * rad);
      nor.push(x, y, z);
    }
    for (const i of ids) idx.push(base + i);
  }
  const n = pos.length / 3, g = new THREE.BufferGeometry();
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), head = BONE('head');
  for (let i = 0; i < n; i++) { si[i * 4] = head; sw[i * 4] = 1; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('aPaint', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex(idx);
  headScale(g);
  g.computeBoundingSphere();
  return g;
}

// a surfer's haircut, skinned to the head and sized with it
function cutHair(name, hat = false) {
  if (name === 'crop' && !hat) return shortAfro();
  const src = haircut(hat && (name === 'crop' || name === 'bald') ? 'buzz' : name);
  if (!src) return null;
  const P = src.attributes.position, n = P.count, pos = new Float32Array(P.array);
  if (hat) for (let i = 0; i < n; i++) {   // everything above the brim lies flat on the skull, under the hat
    const x = pos[i * 3], y = pos[i * 3 + 1] - 1.262, z = pos[i * 3 + 2] - 0.004;
    if (y < 0.004) continue;
    const k = Math.min(1, 1.02 / Math.hypot(x / 0.124, y / 0.128, z / 0.128));
    pos.set([x * k, 1.262 + y * k, 0.004 + z * k], i * 3);
  }
  for (let i = 0; i < n; i++) pos[i * 3 + 1] -= NECK_DROP;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), head = BONE('head');
  for (let i = 0; i < n; i++) { si[i * 4] = head; sw[i * 4] = 1; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', src.attributes.normal);
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('aPaint', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex([...Array(n).keys()]);
  headScale(g);
  g.computeBoundingSphere();
  return g;
}

function build(name, { shade = null } = {}) {
  const M = NK_MESH[name], P = new Int16Array(bytes(M.p)), N = new Int8Array(bytes(M.n)), I = new Uint16Array(bytes(M.i));
  const n = P.length / 3, U = M.u ? new Uint16Array(bytes(M.u)) : null;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
  const pw = new Float32Array(n), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const head = BONE('head'), neck = BONE('neck'), chest = BONE('chest');
  for (let i = 0; i < n; i++) {
    const px = P[i * 3] / 32, py = P[i * 3 + 1] / 32, d = P[i * 3 + 2] / 32;
    const x = (px - CX) * S, y = CHIN_Y + (CHIN_PY - py) * S, z = Z0 + (D0 - d) * S;
    pos.set([x, y - NECK_DROP, z], i * 3);
    const nx = N[i * 3] / 127, ny = N[i * 3 + 1] / 127, nz = N[i * 3 + 2] / 127;
    nor.set([nx, ny, nz], i * 3);
    if (U) uv.set([U[i * 2] / 65535, U[i * 2 + 1] / 65535], i * 2);
    pw[i] = U ? 1 : 0;                               // the head wears the painting, wrapped all the way round
    const c = shade ? shade(px, py, d, ny) : 1;
    col.set(Array.isArray(c) ? c : [c, c, c], i * 3);
    // same split as the old head: the neck base follows the chest, the neck the neck bone, everything else the head
    const w1 = sstep(0.975, 1.02, y);
    const w2 = Math.max(sstep(1.05, 1.1, y), sstep(0.05, 0.078, Math.hypot(x, z + 0.012)) * sstep(1.0, 1.05, y));
    si.set([head, neck, chest, 0], i * 4);
    sw.set([w1 * w2, w1 * (1 - w2), 1 - w1, 0], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aPaint', new THREE.BufferAttribute(pw, 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  if (name === 'neck') headScale(g, 0.93, false); else headScale(g);
  g.computeBoundingSphere();
  return g;
}

/** A cast kid's own head shape: gentle widths and lengths, so the painted face moves with it and never stretches. */
function shaped(geo, C) {
  const g = headScale(geo.clone(), 1 / HEAD_K), p = g.attributes.position, H = {};
  // half the difference the look asks for: faces differ, the approved head proportions stay
  for (const [k, v] of Object.entries(C.shape || {})) H[k] = k === 'chin' ? v * 0.5 : 1 + (v - 1) * 0.5;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i) + NECK_DROP, z = p.getZ(i);
    const low = 1 - sstep(1.11, 1.19, y), head = sstep(1.03, 1.07, y);
    x *= (1 + ((H.jaw ?? 1) - 1) * low * head) * (1 + ((H.cheek ?? 1) - 1) * Math.exp(-(((y - 1.13) / 0.035) ** 2))) * (1 + ((H.w ?? 1) - 1) * head);
    if (y < 1.12 && y > 1.04 && z > 0.02) y -= (H.chin ?? 0) * (1 - sstep(1.08, 1.12, y)) * sstep(0.02, 0.08, z);
    y = 1.06 + (y - 1.06) * (1 + ((H.h ?? 1) - 1) * head);
    p.setXYZ(i, x, y - NECK_DROP, z);
  }
  headScale(g); g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}

let _geo = null, _own = null;
const _cast = new Map();
/** Shared meshes of the new head (`char` = a cast kid's own shape). */
export function newKidGeometry(char) {
  const L = SURFER_LOOKS[char];
  if (!L) return _own || (_own = { ...baseGeometry(), hair: shortAfro() });
  let g = _cast.get(char);
  if (!g) {
    const C = CAST[char] || L, b = baseGeometry();
    g = {};
    for (const k in b) if (k !== 'hair') g[k] = shaped(b[k], C);
    const cut = cutHair(L.hair);
    g.hair = cut && shaped(cut, C);                  // null = shaved
    const under = cutHair(L.hair, true);
    g.hatHair = under && shaped(under, C);
    _cast.set(char, g);
  }
  return g;
}
function baseGeometry() {
  return _geo || (_geo = {
    head: build('head'),
    // the neck matches the painted skin, shaded under the chin
    neck: build('neck', { shade: (px, py) => { const k = 0.8 + 0.2 * sstep(378, 396, py); return [0.945 * k, 0.892 * k, 0.926 * k]; } }),
    // ears a touch rosier than the face, darker inside the bowl
    ears: build('ears', { shade: (px, py) => { const q = 1 - 0.3 * Math.exp(-(((py - 331) / 9) ** 2)); return [1.22 * q, 0.78 * q, 0.76 * q]; } }),
    hair: build('hair'),
  });
}

const _hooded = new WeakMap();
/** Under a hood or helmet the face sits centred in the opening, a little smaller, with room round it. */
export function hoodFit(geo, neck = false) {
  let g = _hooded.get(geo);
  if (!g) {
    g = geo.clone();
    if (!neck) headScale(g, 1 / HEAD_K);              // hoods and helmets keep their own fit
    g.translate(0, NECK_DROP, 0);
    if (neck) { g.translate(0, -0.99, 0); g.scale(0.95, 1.3, 0.95); g.translate(0, 0.99, 0.045); }   // reaches up to the raised chin
    else {
      g.translate(0, -1.135, -0.011); g.scale(1.06, 1.06, 1.0); g.translate(0, 1.186, 0.07);   // close to the window, behind the rim
      const P = g.attributes.position;                // the forehead tucks under the top of the hood
      for (let i = 0; i < P.count; i++) {
        const over = P.getY(i) - 1.27;
        if (over > 0) { P.setY(i, 1.27 + over * 0.45); P.setZ(i, P.getZ(i) - over * 0.55); }
      }
    }
    _hooded.set(geo, g);
  }
  return g;
}

/** The head's skin without the old procedural head (neck base, arms, legs, hands and feet stay). */
const _body = new WeakMap();
export function stripOldHead(geo) {
  let out = _body.get(geo);
  if (out) return out;
  const P = geo.attributes.position, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, I = geo.index.array;
  const face = new Set(['head', 'jaw', 'cheekL', 'cheekR', 'neck'].map(BONE).filter((b) => b >= 0));
  const gone = new Uint8Array(P.count);
  for (let i = 0; i < P.count; i++) {
    let dom = 0, best = -1;
    for (let k = 0; k < 4; k++) if (SW.getComponent(i, k) > best) { best = SW.getComponent(i, k); dom = SI.getComponent(i, k); }
    // everything above the neck base goes (skin, lashes, ears), plus the mouth cavity, teeth and tongue below it
    if (P.getY(i) > (face.has(dom) ? 1.035 : 1.07) || (face.has(dom) && dom !== BONE('neck'))) gone[i] = 1;
  }
  const keep = [];
  for (let t = 0; t < I.length; t += 3) if (!gone[I[t]] && !gone[I[t + 1]] && !gone[I[t + 2]]) keep.push(I[t], I[t + 1], I[t + 2]);
  out = geo.clone();
  out.setIndex(keep);
  _body.set(geo, out);
  return out;
}

// ---- textures: the painted face, re-tinted per skin tone, open and blinking ----------------------------------------
// decoded as soon as the game loads, so portraits taken on the first frame already have a face
const load = (src) => { if (typeof Image === 'undefined') return null; const i = new Image(); i.src = src; return i; };
const _img = { open: load(NK_FACE), shut: load(NK_SHUT) };
let _fade = null;
function fadeTexture() {
  if (_fade) return _fade;
  const img = load(NK_FADE);
  _fade = new THREE.Texture(img); _fade.colorSpace = THREE.NoColorSpace; _fade.anisotropy = 4;
  const ready = () => { _fade.needsUpdate = true; };
  if (img?.complete && img.naturalWidth) ready(); else img?.addEventListener('load', ready, { once: true });
  return _fade;
}
const _tex = new Map();

function texOf(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// decoded with the game, like the main face: a portrait taken on the first frame must not come out blank
const _castImg = Object.fromEntries(CAST_IDS.map((id) => [id, { open: load(CAST_FACES[id].open), shut: load(CAST_FACES[id].shut) }]));
// ---- a surfer's own face: eyes, brows, nose and mouth picked from the painted faces (all on the same skin) --------
const PARTS = {                                         // [centre x, centre y, half width, half height] on 768 x 384
  brows: [[323, 168, 62, 24], [445, 168, 62, 24]],
  eyes: [[331, 210, 46, 26], [437, 210, 46, 26]],
  nose: [[384, 242, 42, 18]],
  mouth: [[384, 274, 52, 22]],
};
const PLAIN = 'dani';                                   // no marks on it: the base under every mix
const faceImage = (id, key) => (CAST[id] ? _castImg[id][key] : _img[key]);

function mixFace(F, key) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 384;
  const g = c.getContext('2d');
  g.drawImage(faceImage(PLAIN, key), 0, 0, 768, 384);
  const patch = document.createElement('canvas'), pg = patch.getContext('2d');
  for (const part of ['nose', 'mouth', 'eyes', 'brows']) for (const [x, y, rx, ry] of PARTS[part]) {
    // the base feature goes first (plain skin from the forehead), then the new one with a soft edge
    for (const [img, sx, sy] of [[faceImage(PLAIN, key), x, 128], [faceImage(F[part], key), x, y]]) {
      patch.width = rx * 2; patch.height = ry * 2;
      pg.drawImage(img, sx - rx, sy - ry, rx * 2, ry * 2, 0, 0, rx * 2, ry * 2);
      const m = pg.createRadialGradient(0, 0, 0.72, 0, 0, 1);
      m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
      pg.globalCompositeOperation = 'destination-in';
      pg.setTransform(rx, 0, 0, ry, rx, ry); pg.fillStyle = m; pg.fillRect(-1, -1, 2, 2);
      pg.setTransform(1, 0, 0, 1, 0, 0); pg.globalCompositeOperation = 'source-over';
      g.drawImage(patch, x - rx, y - ry);
    }
  }
  const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (F.blush) for (const x of [305, 463]) {
    const r = g.createRadialGradient(x, 243, 0, x, 243, 24);
    r.addColorStop(0, `rgba(196,52,84,${F.blush})`); r.addColorStop(1, 'rgba(196,52,84,0)');
    g.fillStyle = r; g.fillRect(x - 24, 219, 48, 48);
  }
  if (F.freckles) for (let i = 0; i < 26; i++) {
    const s = i % 2 ? 1 : -1, x = 384 + s * (30 + ((i * 17) % 62)), y = 234 + ((i * 7) % 19);
    dot(x, y, 1.6 + (i % 3) * 0.5, 'rgba(72,28,20,0.65)');
  }
  if (F.mole) dot(428, 268, 3.6, '#2a100c');
  if (F.stars) for (const s of [-1, 1]) { dot(384 + s * 70, 238, 5, '#ffd34a'); dot(384 + s * 84, 248, 4, '#5ad6e6'); dot(384 + s * 66, 252, 3.5, '#ff6fa8'); }
  return c;
}

function faceTextures(skinHex, char) {
  const mix = SURFER_LOOKS[char]?.face;
  const key0 = skinHex + (SURFER_LOOKS[char] ? char : '');
  let T = _tex.get(key0);
  if (T) return T;
  // the cast paints smaller on phones: up to twelve more faces may be alive at once
  const W = isTouchDevice() ? (SURFER_LOOKS[char] ? 384 : 512) : 768, H = W / 2;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = skinHex; g.fillRect(0, 0, W, H); return c; };
  const tone = [1, 3, 5].map((i) => parseInt(skinHex.slice(i, i + 2), 16));
  const k = tone.map((v, c) => v / [163, 83, 68][c]);
  const br = BASE[0] / (BASE[0] + BASE[1] + BASE[2]), bg = BASE[1] / (BASE[0] + BASE[1] + BASE[2]);
  const canvases = { open: mk(), shut: mk() };
  T = { open: texOf(canvases.open), shut: texOf(canvases.shut) };
  _tex.set(key0, T);
  for (const key of ['open', 'shut']) {
    const sources = mix ? [PLAIN, mix.eyes, mix.brows, mix.nose, mix.mouth] : [CAST[char] ? char : 'own'];
    const need = [...new Set(sources)].map((id) => faceImage(id, key));
    const paint = () => {
      if (!need.every((i) => i?.complete && i.naturalWidth)) return;
      const g = canvases[key].getContext('2d', { willReadFrequently: true });
      g.drawImage(mix ? mixFace(mix, key) : need[0], 0, 0, W, H);
      const D = g.getImageData(0, 0, W, H), a = D.data;
      if (!CAST[char] && !mix) expression(a, W, H);    // Brayan's kid: bigger eyes and a half smile
      for (let p = 0; p < a.length; p += 4) {
        const r = a[p], gg = a[p + 1], b = a[p + 2], s = r + gg + b || 1;
        const w = (1 - sstep(0.07, 0.15, Math.hypot(r / s - br, gg / s - bg))) * sstep(38, 80, r);   // skin only: not eyes or brows
        a[p] = r * (1 + w * (k[0] - 1)); a[p + 1] = gg * (1 + w * (k[1] - 1)); a[p + 2] = b * (1 + w * (k[2] - 1));
      }
      g.putImageData(D, 0, 0);
      T[key].needsUpdate = true;
    };
    paint();
    for (const i of need) if (i && !(i.complete && i.naturalWidth)) i.addEventListener('load', paint, { once: true });
  }
  return T;
}

// Warps the painted face in place (coordinates on the 768 x 384 painting): each eye grows from its centre, and the
// mouth corners lift, a little more on one side. Soft falloffs, so brows, nose and skin never show a seam.
function expression(a, W, H) {
  const src = a.slice(), s = W / 768;
  const at = (x, y, c) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, i = (y0 * W + x0) * 4 + c, r = W * 4;
    return (src[i] * (1 - fx) + src[i + 4] * fx) * (1 - fy) + (src[i + r] * (1 - fx) + src[i + r + 4] * fx) * fy;
  };
  const put = (x, y, sx, sy) => { const p = (y * W + x) * 4; for (let c = 0; c < 3; c++) a[p + c] = at(sx, sy, c); };
  for (const cx of [333.5, 434.5]) {                   // eyes: rounder and more open, outer corners lifted
    const Cx = cx * s, Cy = 209.5 * s, rx = 46 * s, ry = 31 * s, side = cx > 383.5 ? 1 : -1;
    for (let y = Math.floor(Cy - ry); y <= Cy + ry; y++) for (let x = Math.floor(Cx - rx); x <= Cx + rx; x++) {
      const r2 = ((x - Cx) / rx) ** 2 + ((y - Cy) / ry) ** 2;
      if (r2 >= 1) continue;
      const k = 1 - sstep(0.45, 1, r2), u = side * (x - Cx) / rx;   // u > 0 towards the temple
      put(x, y, Cx + (x - Cx) * (1 - 0.2 * k), Cy + (y - Cy) * (1 - 0.3 * k) + 11 * s * u * Math.abs(u) * k);
    }
  }
  const Mx = 383.5 * s, My = 268 * s;                  // mouth
  for (let y = Math.floor(My - 22 * s); y <= My + 22 * s; y++) for (let x = Math.floor(Mx - 44 * s); x <= Mx + 44 * s; x++) {
    const u = (x - Mx) / (25 * s), v = (y - My) / (10 * s);
    const w = Math.exp(-v * v) * (1 - sstep(1.1, 1.75, Math.abs(u)));
    const lift = ((u > 0 ? 11.5 : 8.5) * Math.min(1.2, u * u) - 1) * s * w;
    put(x, y, x, y + lift);
  }
}

// soft fill so the face reads like the drawing: no hard terminator across cheek and nose
const FILL = 0.3;
const TRUE_HUE = `
  { vec3 lw = vec3(0.3, 0.59, 0.11); float l = dot(outgoingLight, lw), a = max(dot(diffuseColor.rgb, lw), 1e-4);
    outgoingLight = mix(outgoingLight, diffuseColor.rgb * (l / a), HUE_K); }
`;
function trueHue(m, k, key) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', TRUE_HUE.replace('HUE_K', k.toFixed(2)) + '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => key;
  return m;
}
// a soft drawn edge round the silhouette, as in the reference drawing (no extra meshes or draw calls)
function inkEdge(m, depth, key) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
      `outgoingLight *= mix(${(1 - depth).toFixed(2)}, 1.0, smoothstep(0.16, 0.42, abs(dot(normalize(vNormal), normalize(vViewPosition)))));\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
function soften(m) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' +
      ` reflectedLight.directDiffuse *= ${(1 - FILL).toFixed(2)}; reflectedLight.indirectDiffuse += diffuseColor.rgb * ${FILL.toFixed(2)};`);
  };
  return m;
}

function skinMat(skinHex, extra = {}) {
  return new THREE.MeshPhysicalMaterial({ color: skinHex, roughness: 0.62, metalness: 0, vertexColors: true, specularIntensity: 0.3,
    sheen: 0.7, sheenRoughness: 0.85, sheenColor: new THREE.Color('#ffd2c0'), ...extra });
}

/** Per-kid materials. `blink` is the kid's own { value } (0 open … 1 shut). */
export function newKidMaterials(skinHex, hairHex, blink, char) {
  const T = faceTextures(skinHex, char);
  const head = skinMat(skinHex);
  const own = SURFER_LOOKS[char]?.color;
  const hair = new THREE.Color(own || hairHex).multiplyScalar(own ? 0.8 : 0.55);
  const crop = hair.clone().lerp(new THREE.Color('#2b100b'), 0.65);   // the cropped hair painted on the head
  head.onBeforeCompile = (sh) => {
    sh.uniforms.uFaceA = { value: T.open }; sh.uniforms.uFaceB = { value: T.shut }; sh.uniforms.uBlink = blink; sh.uniforms.uFade = { value: fadeTexture() }; sh.uniforms.uHairC = { value: crop };
    sh.vertexShader = 'attribute float aPaint; varying float vPaint; varying vec2 vFaceUv;\n' +
      sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vPaint = aPaint; vFaceUv = uv;');
    sh.fragmentShader = 'uniform sampler2D uFaceA; uniform sampler2D uFaceB; uniform sampler2D uFade; uniform vec3 uHairC; uniform float uBlink; varying float vPaint; varying vec2 vFaceUv;\n' +
      sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' +
        ' if (vPaint > 0.001) { vec3 f = mix(texture2D(uFaceA, vFaceUv).rgb, texture2D(uFaceB, vFaceUv).rgb, step(0.5, uBlink)); diffuseColor.rgb = mix(diffuseColor.rgb, f, vPaint); diffuseColor.rgb = mix(diffuseColor.rgb, uHairC, texture2D(uFade, vFaceUv).r); }')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n float nkCrop = vPaint > 0.001 ? max(texture2D(uFade, vFaceUv).r, 1.0 - smoothstep(0.02, 0.07, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)))) : 0.0; material.sheenColor *= 1.0 - nkCrop; material.specularColor *= 1.0 - 0.85 * nkCrop; material.specularF90 *= 1.0 - 0.85 * nkCrop;');
  };
  soften(head);
  inkEdge(trueHue(head, 0.65, 'nkFace'), 0.5, 'nkFaceInk');
  return {
    nkFace: head,
    nkSkin: inkEdge(trueHue(soften(skinMat(skinHex)), 0.65, 'nkSoft'), 0.5, 'nkSoftInk'),
    nkHair: inkEdge(trueHue(new THREE.MeshStandardMaterial({ color: hair, roughness: 0.78, metalness: 0, vertexColors: true, envMapIntensity: 0.4 }), 0.85, 'nkPuff'), 0.6, 'nkPuffInk'),
  };
}
