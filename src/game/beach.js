// Beach backdrop behind the main menu, the Locker and the results screen: flat pre-rendered layers (the lens blur is baked
// into the pictures) drawn straight to the canvas under the showcase surfers. Only palms, boat and birds move, so it costs
// a handful of textured quads; while it covers the screen the arena behind is not drawn at all.
import * as THREE from 'three';

const DIR = 'assets/beach/';
const DW = 1280, DH = 720;              // design size of the backdrop pictures
// x, y, w, h in design pixels; px, py: the point a palm sways around
const DAY = {
  bg: { file: 'bg', x: 0, y: 0, w: 1280, h: 720 },
  boat: { file: 'boat', x: 773, y: 241, w: 104, h: 133 },
  birds: { file: 'birds', x: 215, y: 90, w: 475, h: 84 },
  palmL: { file: 'palmL', x: 0, y: 51, w: 438, h: 169, px: 169, py: 133 },
  palmR: { file: 'palmR', x: 916, y: 31, w: 364, h: 167, px: 1148, py: 111 },
};
// The menu and the Locker are Brayan's own pictures: a lit beach with the stand already painted in. `edge` is where the
// navy panel ends at the top (fraction of the screen, and the same spot in the picture); `feet`/`tall` place the surfer.
export const SCENES = {
  home: { file: 'assets/menu/bg.webp', w: 1493, h: 640, edge: [0.5, 745], feet: [980, 503], tall: 372 },
  locker: { file: 'assets/menu/locker.webp', w: 1493, h: 640, edge: [0.7, 1055], feet: [1192, 578], tall: 436 },
};
/** Where that picture sits on a W×H screen, and where the surfer's feet and height fall. */
export function sceneFrame(mode, W, H) {
  const d = SCENES[mode];
  const s = Math.max(H / d.h, (W * (1 - d.edge[0])) / (d.w - d.edge[1]), W / d.w);
  const ox = Math.min(0, Math.max(W - d.w * s, W * d.edge[0] - d.edge[1] * s)), oy = (H - d.h * s) / 2;
  return { s, ox, oy, x: ox + d.feet[0] * s, y: oy + d.feet[1] * s, tall: d.tall * s };
}
const WIN = {
  bg: { file: 'win-bg', x: 0, y: 0, w: 1280, h: 720 },
  palmL: { file: 'win-palmL', x: 0, y: 0, w: 405, h: 162, px: 181, py: 113 },
  palmR: { file: 'win-palmR', x: 863, y: 0, w: 417, h: 145, px: 1092, py: 101 },
};
// sand castles, anchored at a 3D point of the showcase stage: ax, ay = where that point is inside the picture,
// ppm = picture pixels per metre
const CASTLE = {
  locker: { file: 'castle', ax: 344, ay: 61, ppm: 215 },
  results: { file: 'win-castle', ax: 695, ay: -67, ppm: 215.3 },   // point = (0, 1.27, 0), above the top tower
};
const HORIZON_WIN = 240, HORIZON_BELOW = 0.248;   // results: the horizon sits this many metres under the anchor point

export class Beach {
  constructor() {
    this.cam = new THREE.OrthographicCamera(0, 1, 0, -1, -1, 1);
    this.tex = new Map();
    this.plane = new THREE.PlaneGeometry(1, 1);
    this.sets = { day: this._set(DAY), win: this._set(WIN) };
    this.scenes = {};
    for (const [k, d] of Object.entries(SCENES)) this.scenes[k] = this._quad(d.file);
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

  _set(def) {
    const out = {};
    for (const [k, d] of Object.entries(def)) out[k] = { ...d, ...this._quad(d.file) };
    return out;
  }

  /** Pictures for this screen are in (until then the arena stays behind, as before). */
  ready(mode) {
    if (this.scenes[mode]) return this.scenes[mode].t.ready;
    const set = mode === 'results' ? this.sets.win : this.sets.day;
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
      const f = sceneFrame(mode, W, H), d = SCENES[mode];
      this._draw(r, q, f.ox, f.oy, d.w * f.s, d.h * f.s, alpha);
      return;
    }
    const win = mode === 'results', set = win ? this.sets.win : this.sets.day;
    let s = Math.max(W / DW, H / DH), ox, oy;
    if (win && anchor) {
      // put the horizon just behind the winners, keeping the screen covered
      const hz = anchor.y + HORIZON_BELOW * anchor.k;
      s = Math.max(s, hz / HORIZON_WIN, (H - hz) / (DH - HORIZON_WIN));
      oy = hz - HORIZON_WIN * s;
    } else oy = (H - DH * s) * 0.6;
    ox = (W - DW * s) / 2;
    const put = (q, dx = 0, dy = 0, a = 0) => this._draw(r, q, ox + (q.x + dx) * s, oy + (q.y + dy) * s, q.w * s, q.h * s, alpha, a,
      a ? ox + q.px * s : 0, a ? oy + q.py * s : 0);
    put(set.bg);
    if (set.boat) put(set.boat, 14 * Math.sin(t * 0.11), 1.4 * Math.sin(t * 1.3));
    if (set.birds) put(set.birds, ((t * 7) % 900) - 250, 3 * Math.sin(t * 0.8));
    put(set.palmL, 0, 0, 0.018 * Math.sin((t * Math.PI * 2) / 6));
    put(set.palmR, 0, 0, 0.016 * Math.sin((t * Math.PI * 2) / 6 + 1.8));
    const c = this.castles[mode];
    if (c && anchor && c.t.ready) {
      const m = anchor.k / c.ppm, img = c.t.map.image;
      this._draw(r, c, anchor.x - c.ax * m, anchor.y - c.ay * m, img.width * m, img.height * m, alpha);
    }
  }
}
