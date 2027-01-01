// The Locker's beach: a street of changing huts, one per choice (surfer, costume, helmet…). You walk along it; a hut
// opens its door once the kid inside is ready, and a padlocked one keeps it shut. The kid you wear stands in front, on
// the stage in the water (drawn by showcase.js over this).
//
// It is cheap on purpose: the light on the huts is baked into one picture (tools/cabins), every kid in a doorway is a
// picture too, and only the eleven huts nearest the camera exist. The colours leave the shader already undone for the
// showcase's tone mapping, so the whole screen goes out in a single composite.
//
// open(list) · close() · goTo(i) · drag / release · update(dt) · layout(W, H, top, bottom) → where the surfer stands
// list: { n, hut(i) → { name, a, b, lock: '' | '1,500' | 'LEVEL 5', coin }, kid(i, cb(image)) → cancel handle }
import * as THREE from 'three';
import { CABIN_GEO } from './cabin-geo.js';

export const GAP = 2.15;
const POOL = 11, EYE = 1.62, FOV = 24, TAN = Math.tan((FOV * Math.PI) / 360);
const STAGE = { y: 0.28, z: 3.7, scale: 1.24 };   // top of the stage in front of the huts, and how much bigger the surfer is there
const ROOF = 3.08, FRONT = 4.75;                  // highest point of a hut; nearest edge of the stage
const DIR = 'assets/cabins/';
const LIGHT_MAX = 2.6;
const HINGE = -0.43, OPEN = -2.32;
const _tint = new THREE.Color();
const mod = (i, n) => ((i % n) + n) % n;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

const OUT = /* glsl */`
  uniform float uExp;
  // what the showcase composite will do to this colour (saturation, neutral tone mapping, exposure), undone beforehand
  vec3 undo(vec3 c) {
    c = clamp(c, 0.0, 0.985);
    float np = max(c.r, max(c.g, c.b));
    if (np >= 0.76) {
      float p = 0.0576 / (1.0 - np) - 0.24 + 0.76, g = 1.0 - 1.0 / (0.15 * (p - np) + 1.0);
      c = max(c - g * np, 0.0) / (1.0 - g) * (p / np);
    }
    float m = min(c.r, min(c.g, c.b)), x = m < 0.04 ? sqrt(m / 6.25) : m + 0.04;
    c = (c + x - m) / uExp;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    return max(l + (c - l) / 1.06, 0.0);
  }
  vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
`;

const U = { exp: { value: 1 }, t: { value: 0 }, pos: { value: 0 }, light: { value: null }, cols: { value: Array.from({ length: POOL * 2 }, () => new THREE.Color()) }, first: { value: 0 }, eye: { value: new THREE.Vector3() } };

function paintMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uExp: U.exp, uL: U.light, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uK: { value: 1 }, uTop: { value: 9 } },
    vertexShader: `attribute vec4 paint; varying vec2 vL; varying vec3 vC; uniform vec3 uA, uB;
      void main() { vL = uv; vC = paint.a > 0.75 ? uB : paint.a > 0.25 ? uA : pow(paint.rgb, vec3(2.2)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `${OUT} uniform sampler2D uL; uniform float uK, uTop; varying vec2 vL; varying vec3 vC;
      void main() { vec3 l = texture2D(uL, vL).rgb; gl_FragColor = vec4(undo(vC * clamp(l * l * ${LIGHT_MAX.toFixed(1)}, vec3(0.16), vec3(uTop)) * uK), 1.0); }`,
    side: THREE.DoubleSide,
  });
}
// flat pictures: premultiplied, decoded here so their edges stay clean
function pictureMaterial(map, { sway = 0, depthTest = true } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uExp: U.exp, uT: U.t, uM: { value: map }, uO: { value: 1 }, uR: { value: new THREE.Vector4(0, 0, 1, 1) }, uK: { value: 1 }, uS: { value: sway }, uP: { value: 0 } },
    vertexShader: `varying vec2 v; uniform vec4 uR; uniform float uT, uS, uP;
      void main() { v = uR.xy + uv * uR.zw; vec3 p = position; p.x += uS * uv.y * uv.y * sin(uT * 0.9 + uP); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `${OUT} uniform sampler2D uM; uniform float uO, uK; varying vec2 v;
      void main() { vec4 t = texture2D(uM, v); float a = t.a * uO; if (a < 0.01) discard;
        gl_FragColor = vec4(undo(lin(t.rgb / max(t.a, 1e-3)) * uK) * a, a); }`,
    transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
}
const WATER = `${OUT} uniform float uT, uPos, uFirst; uniform vec3 uEye; uniform vec3 uCols[${POOL * 2}]; varying vec3 vP;
  // what stands over the water at this point of the huts' wall
  vec3 wall(float x, float y) {
    float s = x / ${GAP.toFixed(2)} + uPos, i = floor(s + 0.5), d = (s - i) * ${GAP.toFixed(2)};
    vec3 sky = mix(vec3(0.62, 0.84, 0.95), vec3(0.24, 0.56, 0.84), clamp((y - 1.0) / 4.0, 0.0, 1.0));
    int k = int(clamp(i - uFirst, 0.0, ${POOL - 1}.0));
    vec3 A = uCols[k * 2], B = uCols[k * 2 + 1];
    float roof = 2.12 + 0.78 * (1.0 - abs(d) / 0.87);
    vec3 c = mix(B, A, step(0.5, fract((d + 0.87) / 0.29)));
    c = mix(c, vec3(0.92, 0.66, 0.36), step(abs(d), 0.43) * step(y, 1.86));
    return mix(sky, c, step(abs(d), 0.87) * step(y, roof));
  }
  void main() {
    float z = vP.z, x = vP.x, w = x + uPos * ${GAP.toFixed(2)};
    float n1 = sin(w * 3.1 + uT * 0.9) * sin(z * 5.3 - uT * 1.3), n2 = sin(w * 7.7 - z * 3.1 + uT * 1.7), n3 = sin(w * 1.3 + z * 9.0 - uT * 2.1 + n2 * 0.6);
    float k = z / max(uEye.z - z, 0.1);
    vec2 r = vec2(0.05 * n1 + 0.035 * n2, 0.10 * n3 + 0.05 * n2);
    vec3 ref = wall(x + (x - uEye.x) * k + r.x, k * uEye.y + r.y);
    float near = clamp((z - 2.6) / 5.0, 0.0, 1.0);
    vec3 c = mix(vec3(0.045, 0.58, 0.74), vec3(0.012, 0.33, 0.62), near);
    c = mix(c, ref * vec3(0.55, 0.88, 1.0), 0.38 - 0.16 * near);
    c += vec3(0.16, 0.24, 0.26) * smoothstep(0.80, 1.0, n3 * 0.55 + n1 * 0.45);
    float edge = z - 2.62 - 0.07 * sin(w * 1.3 + uT * 0.7) - 0.04 * sin(w * 3.1 - uT * 0.9);
    float foam = smoothstep(0.16, 0.02, abs(edge - 0.05)) + 0.6 * smoothstep(0.03, 0.0, abs(edge - 0.42 - 0.05 * n2)) * (0.5 + 0.5 * n1);
    c = mix(c, vec3(0.90, 0.97, 1.0), clamp(foam, 0.0, 0.95));
    gl_FragColor = vec4(undo(c), 1.0);
  }`;
const DECK = `${OUT} uniform sampler2D uM; uniform float uPos; varying vec3 vP;
  void main() {
    float s = vP.x / ${GAP.toFixed(2)} + uPos, d = (fract(s + 0.5) - 0.5) * ${GAP.toFixed(2)};
    vec3 c = lin(texture2D(uM, vec2(s + 0.5, clamp((2.6 - vP.z) / 2.7, 0.02, 0.98))).rgb);
    c *= 1.0 - 0.55 * smoothstep(0.55, 0.05, vP.z) * smoothstep(1.0, 0.8, abs(d));
    c *= vP.y < 0.07 ? 0.55 : 1.0;
    gl_FragColor = vec4(undo(c), 1.0);
  }`;
const WORLD = 'varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }';

function geometry({ n, v, i }) {
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
  const src = new DataView(bytes(v)), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), paint = new Uint8Array(n * 4);
  for (let k = 0; k < n; k++) {
    const o = k * 14;
    for (let j = 0; j < 3; j++) pos[k * 3 + j] = src.getInt16(o + j * 2, true) / 8000;
    for (let j = 0; j < 2; j++) uv[k * 2 + j] = src.getUint16(o + 6 + j * 2, true) / 65535;
    for (let j = 0; j < 4; j++) paint[k * 4 + j] = src.getUint8(o + 10 + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('paint', new THREE.BufferAttribute(paint, 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(i)), 1));
  return g;
}

export class Cabins {
  constructor(renderer) {
    this.r = renderer;
    this.scene = null; this.list = null; this.ready = false; this.loading = false;
    this.pos = 0; this.goal = 0; this.vel = 0; this.held = false; this.still = 0; this.worn = -1; this.onSettle = null; this.onMove = null;
    this.cam = new THREE.PerspectiveCamera(FOV, 1, 0.5, 80);
    this.tex = {}; this.kids = new Map(); this.past = new Set(); this.huts = [];
    this.k01 = 0; this.closing = false; this.aside = 0; this.shift = 0; this.shiftV = 0; this.tint = null; this.room = { top: 60, bottom: 300 };
    this.hero = { x: 0, y: 0, k: 100, side: 80, dist: 8, lift: 1.08 }; this.box = null; this.k = 100; this.D = 14;
  }

  // ------------------------------------------------------------------------------------------ making it
  _load(name, opts = {}) {
    return new Promise((done) => {
      const t = new THREE.TextureLoader().load(`${DIR}${name}.webp`, () => done(t), undefined, () => done(null));
      t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = opts.alpha !== false; t.generateMipmaps = opts.mips !== false; t.minFilter = opts.mips === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
      if (opts.repeat) t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = opts.aniso || 1;
      this.tex[name] = t;
    });
  }

  /** Pictures and shapes, once. Called ahead of time by the showcase, so the first visit does not wait. */
  prepare() {
    if (this.loading) return; this.loading = true;
    Promise.all([document.fonts?.load("800 44px 'Baloo 2'").catch(() => 0).then(() => true) ?? true, this._load('light', { alpha: false }), this._load('sky', { alpha: false, mips: false }), this._load('deck', { alpha: false, repeat: true, aniso: 4 }), this._load('palm'), this._load('lock'), this._load('boards'), this._load('bunting')])
      .then((all) => { if (all.every(Boolean)) { this._build(); this.ready = true; this.warm(); } else this.failed = true; });
  }

  /** Shaders and pictures go to the graphics chip while the home screen is up, a little at a time, so the first look at
   *  the street does not stop. A shader made for the screen is another one than for the showcase's own target. */
  warm() {
    this.cold = false;
    const r = this.r, was = r.getRenderTarget(), to = this.target?.();
    try { if (to) r.setRenderTarget(to); r.compileAsync?.(this.scene, this.cam).catch(() => {}); } catch { /* the first look compiles it then */ } finally { r.setRenderTarget(was); }
    const left = [...Object.values(this.tex)];
    const next = () => { const t = left.shift(); if (!t || this.cold) return; if (!this.k01 && t.image) r.initTexture(t); setTimeout(next, 90); };
    setTimeout(next, 200);
  }

  _build() {
    const sc = this.scene = new THREE.Scene(), T = this.tex, plane = new THREE.PlaneGeometry(1, 1);
    sc.matrixWorldAutoUpdate = true;
    U.light.value = T.light;
    const add = (geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; if (o.order) m.renderOrder = o.order; (o.to || sc).add(m); if (o.at) m.position.set(...o.at); if (o.size) m.scale.set(o.size[0], o.size[1], 1); return m; };
    // sky and sea: a picture that fills the screen, its horizon on the eye line
    this.sky = add(plane, pictureMaterial(T.sky, { depthTest: false }), { order: -10 });
    this.sky.material.transparent = false; this.sky.material.blending = THREE.NoBlending;   // solid, so it goes first of all
    this.palms = Array.from({ length: 7 }, () => { const m = pictureMaterial(T.palm, { sway: 0.05 }); return add(plane, m, { order: -5, size: [5.2, 7.0] }); });
    const world = (frag, uniforms) => new THREE.ShaderMaterial({ uniforms: { uExp: U.exp, uT: U.t, uPos: U.pos, uFirst: U.first, uCols: U.cols, uEye: U.eye, ...uniforms }, vertexShader: WORLD, fragmentShader: frag });
    const flat = (z0, z1, y, mat) => { const g = new THREE.PlaneGeometry(60, z1 - z0).rotateX(-Math.PI / 2); return add(g, mat, { at: [0, y, (z0 + z1) / 2] }); };
    const deck = world(DECK, { uM: { value: T.deck } });
    flat(-0.1, 2.6, 0.075, deck);
    add(new THREE.PlaneGeometry(60, 0.12), deck, { at: [0, 0.015, 2.6] });
    flat(2.58, 13, 0, world(WATER));
    const sand = add(new THREE.PlaneGeometry(90, 26).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uExp: U.exp }, vertexShader: WORLD, fragmentShader: `${OUT} varying vec3 vP; void main() { gl_FragColor = vec4(undo(vec3(0.80, 0.60, 0.33) * (0.96 + 0.04 * sin(vP.z * 9.0 + sin(vP.x * 2.0)))), 1.0); }` }), { at: [0, -0.02, -13.1] });
    sand.renderOrder = -8;
    this.shade = new THREE.CanvasTexture(softDot()); this.shade.premultiplyAlpha = true;
    const geo = { body: geometry(CABIN_GEO.body), door: geometry(CABIN_GEO.door) };
    geo.door.translate(-HINGE, 0, 0);
    for (let j = 0; j < POOL; j++) {
      const g = new THREE.Group(); sc.add(g);
      const body = paintMaterial(), door = paintMaterial();
      door.uniforms.uTop.value = 0.92;   // the lamp inside was baked onto the door while it was shut
      door.uniforms.uA = body.uniforms.uA; door.uniforms.uB = body.uniforms.uB;
      const h = { i: -999, g, body, door, open: 0, kid: null, want: null, ready: false };
      add(geo.body, body, { to: g });
      h.leaf = new THREE.Group(); h.leaf.position.set(HINGE, 0, 0.05); g.add(h.leaf); add(geo.door, door, { to: h.leaf });
      h.pic = add(plane, pictureMaterial(null), { to: g, order: 3 });
      h.dot = add(plane, pictureMaterial(this.shade), { to: g, order: 2, at: [0, 0.085, 0.52], size: [0.95, 0.42] }); h.dot.rotation.x = -Math.PI / 2; h.dot.material.uniforms.uO.value = 0.5;
      h.sign = label(256, 80); add(plane, pictureMaterial(h.sign.map), { to: g, order: 4, at: [0, 2.29, 0.157], size: [1.04, 0.325] });
      h.lock = add(plane, pictureMaterial(T.lock), { to: g, order: 4, at: [0, 0.97, 0.14], size: [1.0, 0.72] });
      h.price = label(256, 84); h.tag = add(plane, pictureMaterial(h.price.map), { to: g, order: 5, at: [0, 0.42, 0.16], size: [0.80, 0.2625] });
      h.board = add(plane, pictureMaterial(T.boards), { to: g, order: 1, at: [GAP / 2, 1.08, 0.1], size: [0.62, 2.05] });
      h.flags = add(plane, pictureMaterial(T.bunting, { sway: 0 }), { to: g, order: 6, at: [GAP / 2, 2.72, 0.33], size: [GAP, 0.717] });
      this.huts.push(h);
    }
  }

  // ------------------------------------------------------------------------------------------ what it shows
  /** A new street. `at`: the choice you wear, `dir`: the side it slides in from. */
  open(list, at = 0, dir = 0) {
    const first = !this.list;
    if (list === this.list) { this.closing = false; this.worn = at; this.relabel(); for (const h of this.huts) if (h.i > -999 && !h.kid) h.fresh = true; if (!this.aside) this.goTo(at); return; }
    this._drop(); this.list = list; this.worn = at; this.closing = false;
    this.goal = at; this.pos = first || !dir ? this.goal : this.goal - dir * 0.9; this.vel = 0; this.held = false; this.still = 0; this._told = this.goal;
  }
  /** The screen is going away: the street stays as it is until it has faded (k reaches 0). */
  close() { for (const h of this.huts) { h.want?.cancel?.(); h.want = null; h.fresh = false; } this.closing = true; }
  /** the look changed: the kids in the doorways are drawn again; each one stays until its new picture is here */
  refresh() { for (const t of this.kids.values()) this.past.add(t); this.kids.clear(); for (const h of this.huts) { h.want?.cancel?.(); h.want = null; h.fresh = h.i > -999 && !!this.list; } }
  /** prices or names changed (something was bought) */
  relabel() { for (const h of this.huts) if (h.i > -999) this._dress(h, h.m); }
  _forget() { for (const t of [...this.kids.values(), ...this.past]) t.dispose(); this.kids.clear(); this.past.clear(); }
  _drop() {
    for (const h of this.huts) { h.want?.cancel?.(); h.want = null; h.i = -999; h.ready = false; h.kid = null; if (h.pic) { h.pic.material.uniforms.uM.value = null; h.pic.visible = false; } }
    this._forget();
  }
  /** a match needs the memory: everything on the graphics card goes, and comes back with the next visit */
  free() { this.cold = this.ready; this._drop(); this.list = null; this.k01 = 0; for (const t of Object.values(this.tex)) t?.dispose?.(); for (const h of this.huts) { h.sign.map.dispose(); h.price.map.dispose(); } }

  /** the street is a loop: it goes round the shorter way */
  goTo(i, jump = false) { if (!this.list) return; const n = this.list.n, a = Math.round(this.pos), d = mod(i - a, n); this.goal = a + (d > n / 2 ? d - n : d); this.still = 0; if (jump) { this.pos = this.goal; this.vel = 0; } }
  press() { if (this.aside) return; this.held = true; this.vel = 0; this.still = 0; }
  drag(dx, dt) {
    if (!this.list) return;
    const d = -dx / (this.k * GAP * 1.12);
    this.pos += d; this.vel = this.vel * 0.6 + (d / Math.max(dt, 0.004)) * 0.4;
  }
  release() { this.held = false; if (!this.list) return; this.still = 0; this.goal = Math.round(this.pos + clamp(this.vel * 0.26, -7, 7)); }
  /** the hut under a point of the screen */
  at(x) { return Math.round(this.pos + (x - this.hero.x) / (this.k * GAP * 1.03)); }

  _dress(h, i) {
    const q = this.list.hut(i);
    h.body.uniforms.uA.value.set(q.a); h.body.uniforms.uB.value.set(q.b);
    h.sign.write(q.name);
    h.locked = !!q.lock; h.lock.visible = h.tag.visible = h.locked;
    if (h.locked) h.price.price(q.lock, q.coin);
    h.board.visible = (i & 1) === 0; h.board.material.uniforms.uR.value.set((((i >> 1) % 3) + 3) % 3 / 3, 0, 1 / 3, 1);
  }
  _call(h) {
    const i = h.m, list = this.list;
    h.fresh = false;
    const put = (t) => { if (this.past.delete(h.kid)) h.kid.dispose(); h.kid = t; h.pic.material.uniforms.uM.value = t; h.ready = true; };
    const have = this.kids.get(i);
    if (have) { this.kids.delete(i); this.kids.set(i, have); put(have); return; }
    h.want = list.kid(i, (img) => {
      if (list !== this.list || h.m !== i) return;
      h.want = null;
      if (!img) { h.ready = true; return; }
      const t = new THREE.Texture(img); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
      this.kids.set(i, t); put(t);
      // the ones left behind make room
      for (const [k, old] of this.kids) { if (this.kids.size <= POOL + 1) break; const d = mod(k - this.pos, list.n); if (Math.min(d, list.n - d) > POOL / 2 + 0.5) { old.dispose(); this.kids.delete(k); } }
    }) || null;
  }

  // ------------------------------------------------------------------------------------------ every frame
  /** Fits the street between the tabs (`top`) and the row of faces (`bottom`); px. */
  /** Where the deck is on the screen, `z` metres in front of the huts (after layout). */
  deckY(z) { return this.horizon + (EYE - 0.075) * this.k * (this.D / (this.D - z)); }
  layout(W, H, top, bottom) {
    this.W = W; this.H = H;
    const sx = this.shift * W;   // the whole street moves over when the shop takes the left side
    let k = 100, D = 14;
    for (let n = 0; n < 12; n++) {
      D = Math.max(FRONT + 3, H / (2 * k * TAN));
      const near = D / (D - FRONT);
      k = Math.min((bottom - top) / (ROOF - EYE + EYE * near), W / (GAP * 4.1));
    }
    const near = D / (D - FRONT), used = k * (ROOF - EYE + EYE * near), horizon = top + (bottom - top - used) * 0.55 + k * (ROOF - EYE);
    this.k = k; this.D = D;
    const c = this.cam; c.aspect = W / H; c.position.set(0, EYE, D); c.rotation.set(0, 0, 0);
    c.setViewOffset(W, H, -sx, H / 2 - horizon, W, H); c.updateMatrixWorld();
    U.eye.value.set(0, EYE, D);
    const ks = (k * D) / (D - STAGE.z);
    this.hero.x = W / 2 + sx; this.hero.y = horizon + (EYE - STAGE.y) * ks; this.hero.k = ks * STAGE.scale; this.hero.side = ks * 1.08; this.hero.dist = (D - STAGE.z) / STAGE.scale; this.hero.lift = (EYE - STAGE.y) / STAGE.scale;
    this.horizon = horizon;
    if (this.sky) {
      // the picture's horizon is at 50 % of its height
      const z = -40, far = (D - z) / (k * D), w = Math.max(W, 1.06 * W) * far, h = Math.max((w * 9) / 16, 2.1 * Math.max(horizon, H - horizon) * far);
      this.sky.scale.set(Math.max(w, (h * 16) / 9), h, 1);
      this.skyRoom = (this.sky.scale.x - W * far) / 2; this.sky.position.set(-sx * far - Math.sin((this.pos / (this.list?.n || 1)) * Math.PI * 2) * Math.min(this.skyRoom, 1.5), EYE, z);
    }
    return this.hero;
  }

  update(dt) {
    if (!this.list) return;
    if (this.closing) { U.t.value += dt; return; }
    const N = this.list.n;
    if (!this.held) {
      // a critically damped spring to the hut you stopped at
      const w = 11, x = this.pos - this.goal, e = Math.exp(-w * dt), v = this.vel, tmp = (v + w * x) * dt;
      this.pos = this.goal + (x + tmp) * e; this.vel = (v - w * tmp) * e;
      if (Math.abs(this.pos - this.goal) < 0.004 && Math.abs(this.vel) < 0.02) { this.pos = this.goal; this.vel = 0; }
      this.still = Math.abs(this.pos - this.goal) < 0.06 ? this.still + dt : 0;
      if (this.still > 0.10 && this._told !== this.goal) { this._told = this.goal; this.onSettle?.(mod(this.goal, N)); }
    }
    {
      const w = 9, x = this.shift - this.aside, e = Math.exp(-w * dt), v = this.shiftV, tmp = (v + w * x) * dt;
      this.shift = this.aside + (x + tmp) * e; this.shiftV = (v - w * tmp) * e;
      if (Math.abs(this.shift - this.aside) < 0.0004) { this.shift = this.aside; this.shiftV = 0; }
    }
    const near = mod(Math.round(this.pos), N);
    if (near !== this._near) { this._near = near; this.onMove?.(near); }
    if (!this.ready) return;
    U.t.value += dt; U.pos.value = this.pos;
    const first = Math.round(this.pos) - (POOL >> 1); U.first.value = first;
    let started = 0;
    for (let n = 0; n < POOL; n++) {
      const i = first + n, h = this.huts[((i % POOL) + POOL) % POOL], m = mod(i, N);
      if (h.i !== i) {
        h.want?.cancel?.(); h.want = null; h.i = i; h.kid = null; h.ready = false; h.open = 0; h.pic.visible = false; h.fresh = true;
        h.m = m; this._dress(h, m);
      }
      const A = U.cols.value[n * 2], B = U.cols.value[n * 2 + 1];
      A.copy(h.body.uniforms.uA.value); B.copy(h.body.uniforms.uB.value);
      if (this.tint && i < this.pos - 0.4) { A.lerp(_tint.set(this.tint), 0.9); B.lerp(_tint.set('#fff6e6'), 0.9); }
      h.g.position.x = (i - this.pos) * GAP;
      const away = Math.abs(i - this.pos);
      if (h.fresh && !h.want && (away < 3.6 || !this.held) && started < 2) { started++; this._call(h); }
      const me = m === this.worn, show = (h.ready || me) && !(h.locked && !me) ? 1 : 0;
      h.open += clamp(show - h.open, -dt * 3.2, dt * 3.2);
      const e = h.open * h.open * (3 - 2 * h.open), over = Math.sin(h.open * Math.PI) * 0.10;
      h.leaf.rotation.y = OPEN * (e + over * (show ? 1 : 0)); h.door.uniforms.uK.value = 1 - 0.18 * e;
      const P = this.list.pose, pic = h.pic;
      // whoever is in the middle has come out to the stage
      const here = clamp((away - 0.3) / 0.35, 0, 1);
      pic.visible = !!h.kid && !me && e > 0.02 && !h.locked && here > 0.01;
      h.dot.visible = pic.visible;
      if (pic.visible) {
        const out = e;
        pic.scale.set(P.w, P.h, 1); pic.position.set(P.x || 0, P.y + P.h / 2, -0.35 + 0.87 * out);
        pic.material.uniforms.uO.value = here;
        pic.material.uniforms.uK.value = 0.72 + 0.28 * out;
      }
    }
    const step = 1.27, p0 = Math.round(this.pos / step);
    this.palms.forEach((m, n) => {
      const j = p0 + n - 3, r = Math.abs(Math.sin(j * 12.9898) * 43758.5453) % 1;
      m.position.set((j * step + (r - 0.5) * 0.5 - this.pos) * GAP, 3.0 + (r - 0.5) * 0.7, -4.2 - r); m.scale.x = 5.2 * (r > 0.5 ? 1 : -1); m.material.uniforms.uP.value = j * 1.9;
    });
  }

  /** into the target the showcase has just cleared */
  render() {
    U.exp.value = this.r.toneMappingExposure;
    this.r.render(this.scene, this.cam);
    this.r.clearDepth();
  }
}

function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(40,20,8,.9)'); g.addColorStop(0.5, 'rgba(40,20,8,.5)'); g.addColorStop(1, 'rgba(40,20,8,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return c;
}
// a small picture with words: the name over the door, or the price hanging on it
function label(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), map = new THREE.CanvasTexture(c);
  map.premultiplyAlpha = true; map.colorSpace = THREE.NoColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;
  const fit = (s, size, room) => { do { x.font = `800 ${size}px 'Baloo 2', 'WR Display', sans-serif`; size -= 2; } while (x.measureText(s).width > room && size > 20); };
  let was = null;
  return {
    map,
    write(s) {
      if (was === s) return; was = s;
      x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#17305c';
      x.font = `800 44px 'Baloo 2', 'WR Display', sans-serif`;
      const words = s.split(' ');
      if (words.length > 1 && x.measureText(s).width > w - 12) {
        // a long name goes on two lines, split where they come out most even
        let best = 1, wide = 1e9;
        for (let n = 1; n < words.length; n++) { const m = Math.max(x.measureText(words.slice(0, n).join(' ')).width, x.measureText(words.slice(n).join(' ')).width); if (m < wide) { wide = m; best = n; } }
        const two = [words.slice(0, best).join(' '), words.slice(best).join(' ')];
        fit(two[x.measureText(two[0]).width > x.measureText(two[1]).width ? 0 : 1], 40, w - 12);
        x.fillText(two[0], w / 2, h * 0.29 + 2); x.fillText(two[1], w / 2, h * 0.73 + 2);
      } else { fit(s, 64, w - 12); x.fillText(s, w / 2, h / 2 + 5); }
      map.needsUpdate = true;
    },
    price(s, coin) {
      const k = s + coin; if (was === k) return; was = k;
      x.clearRect(0, 0, w, h); x.textAlign = 'left'; x.textBaseline = 'middle';
      fit(s, 54, w - (coin ? 92 : 36));
      const tw = x.measureText(s).width, pw = tw + (coin ? 92 : 44), x0 = (w - pw) / 2;
      x.fillStyle = '#ffc93c'; x.beginPath(); x.roundRect(x0, 4, pw, h - 8, (h - 8) / 2); x.fill();
      if (coin) { x.fillStyle = '#f08a1e'; x.beginPath(); x.arc(x0 + 38, h / 2, 20, 0, 7); x.fill(); x.fillStyle = '#ffe79a'; x.beginPath(); x.arc(x0 + 38, h / 2, 12, 0, 7); x.fill(); }
      x.fillStyle = '#3a2600'; x.fillText(s, x0 + (coin ? 68 : 22), h / 2 + 4); map.needsUpdate = true;
    },
  };
}
