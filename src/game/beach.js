// What is behind the main menu and the results screen (the Locker has its own street, cabins.js): pre-rendered pictures with
// the lens blur baked in, drawn straight to the canvas under the showcase surfers. While one covers the screen the arena
// behind is not drawn at all.
import * as THREE from 'three';

const DIR = 'assets/beach/';
const DW = 1280, DH = 720;              // design size of the backdrop pictures
// The main menu: the same street of huts as the Locker, seen from the water beside the float (tools/cabins/home.py). One
// picture for every screen: a phone shows its middle band, a computer nearly all of it, an iPad loses the sides. `feet` is
// the spot of the picture where the float is.
// The mask says what moves: red is water, green is what the wind pushes (palms, bunting), blue how near it is.
export const SCENES = {
  home: { file: 'assets/menu/home.webp', mask: 'assets/menu/home-mask.webp', w: 1920, h: 1180, feet: [1375, 977] },
};
const KID = 1.62, NEAR = 0.62;   // height of a surfer (showcase.js CHAR_H); how near the float is, in the mask's blue
/** Where that picture sits on a W×H screen, and where the surfer's feet and height fall. */
export function sceneFrame(mode, W, H) {
  const d = SCENES[mode];
  const s = Math.max(H / d.h, W / d.w), tall = Math.min(H * 0.73, W * 0.37), k = tall / KID;
  const fit = (v, min) => Math.min(0, Math.max(min, v));
  const ox = fit(W * 0.715 - d.feet[0] * s, W - d.w * s), low = H * 0.085, oy = fit(H - k * 0.43 - 4 + low - d.feet[1] * s, H - d.h * s);
  return { s, ox, oy, x: ox + d.feet[0] * s, y: oy + d.feet[1] * s - low, tall, k };   // `low`: more sky, less water, on a wide screen
}
const HOME_FRAG = /* glsl */`
  uniform sampler2D uMap, uMask; uniform float uT, uO, uAspect; uniform vec2 uCam; uniform vec4 uStand; varying vec2 v;
  void main() {
    vec2 uv = v, p = vec2(v.x * uAspect, v.y);
    vec3 m = texture2D(uMask, v).rgb;
    // the camera breathes: near things move one way and far things the other, the float stays
    uv += uCam * (m.b - ${NEAR.toFixed(2)});
    // wind
    uv += m.g * vec2(0.0024 * sin(uT * 1.15 + p.x * 7.0 + p.y * 5.0) + 0.0009 * sin(uT * 2.7 + p.x * 31.0), 0.0016 * sin(uT * 1.6 + p.x * 19.0));
    // water
    float n = sin(p.x * 13.0 + uT * 0.6);
    uv += m.r * vec2(0.0026 * sin(p.y * 118.0 + uT * 1.7 + n * 1.3), 0.0019 * sin(p.x * 58.0 - p.y * 84.0 + uT * 2.1));
    vec3 c = texture2D(uMap, uv).rgb;
    // glints: short flat streaks that come and go
    float g = sin(p.x * 27.0 + uT * 0.9 + 2.2 * sin(p.y * 31.0 + uT * 0.3)) * sin(p.y * 163.0 + uT * 1.9 + 1.5 * sin(p.x * 9.0)) * (0.62 + 0.38 * sin(p.x * 5.0 - p.y * 17.0 + uT * 0.7));
    c += m.r * m.r * smoothstep(0.74, 1.0, g) * vec3(0.17, 0.21, 0.22);
    // the float darkens the water under it and pushes small rings out
    vec2 q = (v - uStand.xy) / uStand.zw; float d = length(q);
    c *= 1.0 - 0.40 * smoothstep(1.12, 0.55, d);
    c += smoothstep(0.95, 1.05, d) * smoothstep(2.1, 1.0, d) * (0.3 + 0.7 * m.r) * 0.085 * sin(d * 21.0 - uT * 2.6);
    gl_FragColor = vec4(c, uO);
  }`;
const WIN = {
  bg: { file: 'win-bg', x: 0, y: 0, w: 1280, h: 720 },
  palmL: { file: 'win-palmL', x: 0, y: 0, w: 405, h: 162, px: 181, py: 113 },
  palmR: { file: 'win-palmR', x: 863, y: 0, w: 417, h: 145, px: 1092, py: 101 },
};
// sand castles, anchored at a 3D point of the showcase stage: ax, ay = where that point is inside the picture,
// ppm = picture pixels per metre
const CASTLE = {
  results: { file: 'win-castle', ax: 695, ay: -67, ppm: 215.3 },   // point = (0, 1.27, 0), above the top tower
};
const HORIZON_WIN = 240, HORIZON_BELOW = 0.248;   // results: the horizon sits this many metres under the anchor point

export class Beach {
  constructor() {
    this.cam = new THREE.OrthographicCamera(0, 1, 0, -1, -1, 1);
    this.tex = new Map();
    this.plane = new THREE.PlaneGeometry(1, 1);
    this.push = 0;      // 0…1, how far the menu's picture has come nearer on the way to the huts
    this.look = 0;      // -1…1, a mouse moving over the menu turns the view a little
    this.still = false; // less movement asked for
    this.sets = { win: this._set(WIN) };
    this.scenes = {};
    for (const [k, d] of Object.entries(SCENES)) this.scenes[k] = this._scene(d);
    this.castles = {};
    for (const [k, c] of Object.entries(CASTLE)) this.castles[k] = { ...c, ...this._quad(c.file) };
  }

  _texture(file) {
    let t = this.tex.get(file);
    if (!t) {
      t = { ready: false, map: null };
      t.map = new THREE.TextureLoader().load(file.includes('/') ? file : `${DIR}${file}.webp`, () => { t.ready = true; });
      t.map.colorSpace = THREE.SRGBColorSpace;
      this.tex.set(file, t);
    }
    return t;
  }

  // menu pictures leave the chip while a match runs; three.js uploads them again the next time one is drawn
  freeTextures() { for (const t of this.tex.values()) t.map.dispose(); }

  _quad(file) {
    const t = this._texture(file);
    const mat = new THREE.MeshBasicMaterial({ map: t.map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(this.plane, mat);
    mesh.frustumCulled = false;
    const scene = new THREE.Scene(); scene.add(mesh);
    return { t, mat, mesh, scene };
  }

  _scene(d) {
    const t = this._texture(d.file), m = this._texture(d.mask);
    for (const q of [t, m]) { q.map.colorSpace = THREE.NoColorSpace; q.map.generateMipmaps = false; q.map.minFilter = THREE.LinearFilter; }
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: t.map }, uMask: { value: m.map }, uT: { value: 0 }, uO: { value: 1 }, uAspect: { value: d.w / d.h }, uCam: { value: new THREE.Vector2() }, uStand: { value: new THREE.Vector4(0, 0, 1, 1) } },
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: HOME_FRAG, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    });
    const mesh = new THREE.Mesh(this.plane, mat); mesh.frustumCulled = false;
    const scene = new THREE.Scene(); scene.add(mesh);
    return { t, m, mat, mesh, scene };
  }

  _set(def) {
    const out = {};
    for (const [k, d] of Object.entries(def)) out[k] = { ...d, ...this._quad(d.file) };
    return out;
  }

  /** Pictures for this screen are in (until then the arena stays behind, as before). */
  ready(mode) {
    const q = this.scenes[mode];
    if (q) return q.t.ready && q.m.ready;
    const set = this.sets.win;
    if (!set.bg.t.ready) return false;
    const c = this.castles[mode];
    return !c || c.t.ready;
  }

  // one picture, top-left at (x, y) in CSS pixels (y down), turned by `a` around (px, py)
  _draw(r, q, x, y, w, h, alpha, a = 0, px = 0, py = 0) {
    if (!q.t.ready) return;
    let cx = x + w / 2, cy = y + h / 2;
    if (a) {
      const s = Math.sin(a), c = Math.cos(a), dx = cx - px, dy = cy - py;
      cx = px + dx * c - dy * s; cy = py + dx * s + dy * c;
    }
    q.mesh.position.set(cx, -cy, 0);
    q.mesh.scale.set(w, h, 1);
    q.mesh.rotation.z = -a;
    q.mat.opacity = alpha;
    r.render(q.scene, this.cam);
  }

  /** anchor: { x, y, k } = screen position (CSS px) and pixels per metre of the castle's anchor point, or null. */
  render(r, mode, W, H, t, alpha, anchor) {
    if (this.cam.right !== W || this.cam.bottom !== -H) { this.cam.right = W; this.cam.bottom = -H; this.cam.updateProjectionMatrix(); }
    const q = this.scenes[mode];
    if (q) {
      const f = sceneFrame(mode, W, H), d = SCENES[mode], U = q.mat.uniforms, w = d.w * f.s, h = d.h * f.s, z = 1 + 0.10 * this.push;
      if (!q.t.ready || !q.m.ready) return;
      // on the way to the huts the picture comes nearer, held at the float
      const x = f.x - (f.x - f.ox) * z, y = f.y - (f.y - f.oy) * z;
      q.mesh.position.set(x + (w * z) / 2, -(y + (h * z) / 2), 0); q.mesh.scale.set(w * z, h * z, 1);
      const e = this.still ? 0 : 1, on = Math.max(0.02, 1 - 3 * this.push);   // the surfer leaves with the float
      U.uT.value = t; U.uO.value = alpha;
      U.uCam.value.set(e * 0.011 * Math.sin(t * 0.41) + this.look * 0.012, e * 0.004 * Math.sin(t * 0.33 + 1));
      U.uStand.value.set((f.x - f.ox) / w, 1 - (f.y + f.k * 0.235 - f.oy) / h, (f.k * 0.90 * on) / w, (f.k * 0.185 * on) / h);
      r.render(q.scene, this.cam);
      return;
    }
    const set = this.sets.win;
    let s = Math.max(W / DW, H / DH), ox, oy;
    if (anchor) {
      // put the horizon just behind the winners, keeping the screen covered
      const hz = anchor.y + HORIZON_BELOW * anchor.k;
      s = Math.max(s, hz / HORIZON_WIN, (H - hz) / (DH - HORIZON_WIN));
      oy = hz - HORIZON_WIN * s;
    } else oy = (H - DH * s) * 0.6;
    ox = (W - DW * s) / 2;
    const put = (b, a = 0) => this._draw(r, b, ox + b.x * s, oy + b.y * s, b.w * s, b.h * s, alpha, a, a ? ox + b.px * s : 0, a ? oy + b.py * s : 0);
    put(set.bg);
    put(set.palmL, 0.018 * Math.sin((t * Math.PI * 2) / 6));
    put(set.palmR, 0.016 * Math.sin((t * Math.PI * 2) / 6 + 1.8));
    const c = this.castles[mode];
    if (c && anchor && c.t.ready) {
      const m = anchor.k / c.ppm, img = c.t.map.image;
      this._draw(r, c, anchor.x - c.ax * m, anchor.y - c.ay * m, img.width * m, img.height * m, alpha);
    }
  }
}
