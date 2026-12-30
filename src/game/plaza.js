// La Plaza: the single-player lobby, a water fair by the sea that the player walks around in. It is its own small
// scene (no match, no physics engine): flat ground, circle colliders, a follow camera and a few locals strolling.
// main.js hands it the frame while it is open; closing it frees every geometry, texture and kid it made.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, clamp, damp } from '../core/ctx.js';
import { isTouchDevice } from '../core/touch.js';

const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);
const TAU = Math.PI * 2;
const R_WALK = 25;                       // how far from the fountain the player may go (m)
const C = { wood: '#d59a5b', woodD: '#8d5f38', sand: '#f2d190', white: '#fbf8f0', red: '#e8474a', yellow: '#ffc83d', blue: '#2b86d8', teal: '#17a794',
  coral: '#ff7a6b', purple: '#7b5cd6', navy: '#173a5e', water: '#35c4ee', pink: '#ff5c9d', green: '#46b86a', stone: '#f3ead8' };
const PARTY = [C.red, C.yellow, C.blue, C.teal, C.pink, C.purple];

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();

// ---- static geometry: every part is painted by vertex colour and merged into one mesh (one draw call)
class Batch {
  constructor() { this.parts = []; }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    geo.dispose();
    g.deleteAttribute('uv');
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(1, 1, 1));
    g.applyMatrix4(_m);
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
  }
  box(w, h, d, color, x, y, z, ry = 0) { this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, 0, ry); }
  cyl(rt, rb, h, color, x, y, z, seg = 16) { this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z); }
  ball(r, color, x, y, z) { this.add(new THREE.SphereGeometry(r, 14, 10), color, x, y, z); }
  mesh(mat) {
    const g = mergeGeometries(this.parts, false);
    for (const p of this.parts) p.dispose();
    this.parts.length = 0;
    return new THREE.Mesh(g, mat);
  }
}

// a striped cone roof (tents, stalls, carousel)
function stripedRoof(B, r, h, x, y, z, a, b, seg = 16) {
  for (let i = 0; i < seg; i++) B.add(new THREE.ConeGeometry(r, h, 2, 1, true, (i / seg) * TAU, TAU / seg), i % 2 ? a : b, x, y + h / 2, z);
  for (let i = 0; i < seg; i++) { const t = ((i + 0.5) / seg) * TAU; B.ball(r * 0.075, i % 2 ? b : a, x + Math.sin(t) * r * 0.98, y, z + Math.cos(t) * r * 0.98); }
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export class Plaza {
  constructor({ CharacterClass, style, weapon, coins, onExit, onGo }) {
    this.onExit = onExit; this.onGo = onGo; this.coins = coins;
    this.t = 0;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.3, 400);
    this.colliders = [];
    this.zones = [];
    this.spinners = [];
    this.signs = [];
    this.owned = [];                      // textures and materials to free
    this.mat = this._keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide }));
    this._sky();
    this._ground();
    this._fair();
    this._lights();
    this._bulbs();
    this._balloons();
    this._people(CharacterClass, style, weapon);
    this.yaw = 0;                         // camera looks toward -z (the lighthouse) at yaw 0
    this.camPos = new THREE.Vector3(0, 5, 20);
    this.move = { x: 0, y: 0 };
    this.keys = new Set();
    this.near = null;
    this._ui();
  }

  _keep(o) { this.owned.push(o); return o; }

  _sky() {
    this.scene.background = this._keep(canvasTexture(4, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, '#2f6fd6'); gr.addColorStop(0.3, '#6fb4f0'); gr.addColorStop(0.5, '#ffd9b0'); gr.addColorStop(1, '#ffc79a');
      g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    }));
    this.scene.fog = new THREE.Fog('#bfe2f6', 70, 190);
    this.scene.add(new THREE.HemisphereLight('#dff1ff', '#c99a62', 1.5));
    const sun = new THREE.DirectionalLight('#fff0d4', 2.0); sun.position.set(12, 22, 14); this.scene.add(sun);
  }

  _horizon(B) {
    for (const [a, d, r] of [[0.5, 120, 16], [2.3, 135, 22], [3.9, 110, 12], [5.3, 140, 18]]) {
      const x = Math.sin(a) * d, z = Math.cos(a) * d;
      B.add(new THREE.SphereGeometry(r, 18, 8, 0, TAU, 0, Math.PI * 0.22), '#3f9a63', x, -r * 0.78, z);
      B.add(new THREE.CylinderGeometry(r * 0.66, r * 0.72, 0.8, 18), C.sand, x, 0, z);
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.35, x = Math.sin(a) * 150, z = Math.cos(a) * 150, y = 16 + (i % 3) * 7;
      for (const [dx, dy, r] of [[-6, 0, 4.5], [0, 1.6, 6.5], [6.5, 0, 5]]) B.add(new THREE.SphereGeometry(r, 12, 8), '#fff6ee', x + Math.cos(a) * dx, y + dy, z - Math.sin(a) * dx);
    }
  }

  // tiled ring around the fountain, painted paths to each stand and bunting: the deck stops reading as one empty floor
  _deck(B) {
    const flat = (geo, color, y, x = 0, z = 0, ry = 0) => B.add(geo.rotateX(-Math.PI / 2), color, x, y, z, 0, ry);
    for (let i = 0; i < 32; i++) flat(new THREE.RingGeometry(3.3, 6.9, 3, 1, (i / 32) * TAU, TAU / 32), i % 2 ? '#2b86d8' : '#f6efe0', 0.012);
    flat(new THREE.RingGeometry(6.9, 7.25, 64), C.yellow, 0.014);
    for (const [x, z] of [[0, -20], [-12, 3], [12, 3], [10.1, 13], [-11, 14], [0, 17]]) {
      const d = Math.hypot(x, z), len = d - 7.2, a = Math.atan2(x, z), m = 7.2 + len / 2;
      flat(new THREE.PlaneGeometry(2.5, len), '#f2d190', 0.008, Math.sin(a) * m, Math.cos(a) * m, a);
      for (const s of [-1.33, 1.33]) flat(new THREE.PlaneGeometry(0.16, len), C.white, 0.01, Math.sin(a) * m + Math.cos(a) * s, Math.cos(a) * m - Math.sin(a) * s, a);
    }
    for (const [x, z, r, a] of [[-3.6, 9, 0.32, C.red], [6.2, 9.4, 0.26, C.blue], [-9, -1.5, 0.3, C.teal], [8.4, -5, 0.34, C.pink]]) {
      for (let i = 0; i < 6; i++) B.add(new THREE.SphereGeometry(r, 6, 10, (i / 6) * TAU, TAU / 6), i % 2 ? a : C.white, x, r, z);
      this._solid(x, z, r);
    }
  }

  _ground() {
    const planks = this._keep(canvasTexture(512, 512, (g) => {
      const tones = ['#d59a5b', '#c98c4e', '#dea76a', '#d09455'];
      for (let row = 0; row < 16; row++) {
        let x = -((row * 137) % 200);
        let k = row;
        while (x < 512) {
          const len = 140 + ((k * 89) % 120);
          g.fillStyle = tones[k % 4]; g.fillRect(x, row * 32, len, 32);
          g.fillStyle = 'rgba(70,40,15,.38)'; g.fillRect(x, row * 32, 2, 32); g.fillRect(x, row * 32 + 30, len, 2);
          x += len; k++;
        }
      }
    }));
    planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set(7, 7);
    const flat = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.y = y; this.scene.add(m); return m; };
    const std = (o) => this._keep(new THREE.MeshStandardMaterial(o));
    flat(new THREE.CircleGeometry(27, 72), std({ map: planks, roughness: 0.75 }), 0);
    flat(new THREE.RingGeometry(27, 33, 72), std({ color: C.sand, roughness: 0.95 }), -0.04);
    flat(new THREE.RingGeometry(33, 33.6, 72), std({ color: C.white, roughness: 0.5 }), -0.06);
    flat(new THREE.PlaneGeometry(900, 900), std({ color: '#1f9fd0', roughness: 0.2 }), -0.35);
  }

  _solid(x, z, r) { this.colliders.push({ x, z, r }); }
  _zone(x, z, r, label, go) { this.zones.push({ x, z, r, label, go }); }

  // a market stall with a counter, striped roof and a painted sign
  _stall(B, x, z, color, sign) {
    const ry = Math.atan2(-x, -z);
    const at = (lx, lz) => [x + Math.cos(ry) * lx + Math.sin(ry) * lz, z - Math.sin(ry) * lx + Math.cos(ry) * lz];
    let p = at(0, 0.7); B.box(3.2, 1.0, 0.6, color, p[0], 0.5, p[1], ry);
    p = at(0, 0.75); B.box(3.4, 0.12, 0.85, C.white, p[0], 1.06, p[1], ry);
    p = at(0, -0.8); B.box(3.2, 2.4, 0.15, C.navy, p[0], 1.2, p[1], ry);
    for (const [lx, lz] of [[-1.55, 0.9], [1.55, 0.9], [-1.55, -0.8], [1.55, -0.8]]) { p = at(lx, lz); B.cyl(0.07, 0.07, 2.8, C.white, p[0], 1.4, p[1], 8); }
    stripedRoof(B, 2.5, 1.1, x, 2.75, z, color, C.white);
    B.cyl(0.04, 0.04, 0.8, C.woodD, x, 4.1, z, 6); B.box(0.6, 0.32, 0.03, C.yellow, x + 0.3, 4.34, z);
    for (let i = 0; i < 9; i++) { p = at(-1.25 + (i % 5) * 0.62, -0.62); B.ball(0.2, PARTY[i % PARTY.length], p[0], 1.45 + Math.floor(i / 5) * 0.55, p[1]); }
    if (sign) this._sign(sign, x, 4.9, z, 2.8);
    this._solid(x, z, 1.9);
  }

  _sign(text, x, y, z, w) {
    const tex = this._keep(canvasTexture(512, 128, (g) => {
      g.fillStyle = C.navy; g.beginPath(); g.roundRect(4, 4, 504, 120, 56); g.fill();
      g.lineWidth = 8; g.strokeStyle = C.yellow; g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      let px = 66; do { g.font = `${px}px "Titan One", "Baloo 2", system-ui`; px -= 2; } while (g.measureText(text).width > 450);
      g.fillText(text, 256, 68);
    }));
    const s = new THREE.Sprite(this._keep(new THREE.SpriteMaterial({ map: tex, fog: false })));
    s.position.set(x, y, z); s.scale.set(w, w / 4, 1); this.scene.add(s); this.signs.push(s);
  }

  _fair() {
    const B = new Batch();
    // fountain: the story's water meter
    B.cyl(3.0, 3.1, 0.5, C.stone, 0, 0.25, 0, 40); B.cyl(2.7, 2.7, 0.52, C.water, 0, 0.27, 0, 40);
    B.cyl(0.35, 0.45, 1.8, C.stone, 0, 1.2, 0); B.cyl(1.3, 0.5, 0.35, C.stone, 0, 2.1, 0, 28); B.cyl(1.18, 1.18, 0.37, C.water, 0, 2.11, 0, 28);
    B.cyl(0.13, 0.13, 0.9, C.stone, 0, 2.7, 0, 10); B.ball(0.45, C.water, 0, 3.35, 0); B.add(new THREE.ConeGeometry(0.37, 0.75, 14), C.water, 0, 3.92, 0);
    this._solid(0, 0, 3.3);
    this._zone(0, 0, 4.6, T('Fountain', 'La fuente'), { note: T('The fountain fills as you win back the water.', 'La fuente se llena al recuperar el agua.') });

    // lighthouse: the door to the story
    for (let k = 0; k < 6; k++) B.cyl(1.7 - 0.14 * (k + 1), 1.7 - 0.14 * k, 1.35, k % 2 ? C.red : C.white, 0, 0.68 + k * 1.35, -23, 24);
    B.cyl(1.35, 1.35, 0.22, C.navy, 0, 8.2, -23, 24); B.cyl(0.7, 0.7, 1.0, '#ffe98a', 0, 8.8, -23, 16); B.add(new THREE.ConeGeometry(1.05, 1.0, 24), C.red, 0, 9.8, -23);
    B.box(1.1, 1.8, 0.2, C.woodD, 0, 0.9, -21.33);
    this._solid(0, -23, 1.9);
    this._sign(T('LIGHTHOUSE', 'FARO'), 0, 11.2, -23, 6);
    this._zone(0, -20.5, 3.2, T('Lighthouse', 'Faro'), { note: T('The light of the water fair.', 'La luz de la feria del agua.') });

    // fair entrance arch
    for (const x of [-4.6, 4.6]) { B.cyl(0.28, 0.34, 4.6, C.blue, x, 2.3, -9, 14); B.ball(0.45, C.yellow, x, 4.85, -9); this._solid(x, -9, 0.45); }
    for (let i = 0; i <= 20; i++) { const a = Math.PI * (i / 20); B.ball(0.3, PARTY[i % PARTY.length], -4.6 * Math.cos(a), 4.6 + Math.sin(a) * 1.5, -9); }
    this._sign(T('WATER FAIR', 'FERIA DEL AGUA'), 0, 5.2, -8.7, 6);

    // stalls
    this._stall(B, -12, 3, C.red, T('BLASTERS', 'ARMAS'));
    this._zone(-12, 3, 3.6, T('Blasters', 'Armas'), { screen: 'loadout' });
    this._stall(B, 12, 3, C.teal, T('LOCKER', 'VESTIDOR'));
    this._zone(12, 3, 3.6, T('Locker', 'Vestidor'), { screen: 'locker' });
    this._stall(B, -8, -16.5, C.yellow, T('LEMONADE', 'LIMONADA'));
    this._stall(B, 18, 12, C.pink, T('ICE CREAM', 'HELADOS'));

    // shooting gallery
    for (let i = 0; i < 4; i++) {
      const x = 7.6 + i * 1.7, z = 11.4 - i * 0.2;
      B.cyl(0.07, 0.07, 1.3, C.woodD, x, 0.65, z, 8);
      [[0.62, C.red], [0.42, C.white], [0.2, C.red]].forEach(([r, c], k) => B.add(new THREE.CylinderGeometry(r, r, 0.08 + k * 0.03, 24), c, x, 1.75, z, Math.PI / 2));
      this._solid(x, z, 0.5);
    }
    this._sign(T('PRACTICE', 'PRÁCTICA'), 10.1, 3.4, 11, 3.2);
    this._zone(10.1, 13.4, 3.4, T('Practice', 'Práctica'), { practice: true });

    // the way into the battles
    for (const x of [-13.4, -8.6]) { B.cyl(0.34, 0.4, 4.8, C.purple, x, 2.4, 14, 14); this._solid(x, 14, 0.5); }
    B.box(5.6, 0.6, 0.6, C.yellow, -11, 5.0, 14);
    B.cyl(2.2, 2.2, 0.06, C.water, -11, 0.035, 14, 32);
    this._sign(T('PLAY', 'JUGAR'), -11, 6.1, 14, 3);
    this._zone(-11, 14, 2.8, T('Play', 'Jugar'), { screen: 'mode' });

    // circus tents, palms and the string-light poles
    for (const [x, z, a, r] of [[-22, 9, C.purple, 3], [21, -15, C.red, 3.4], [-6, -20, C.blue, 2.4], [8, -20, C.pink, 2.6]]) {
      B.cyl(r * 0.92, r * 0.92, 2.2, C.white, x, 1.1, z, 18);
      for (let i = 0; i < 9; i++) { const t = (i / 9) * TAU; B.box(0.45, 2.22, 0.1, a, x + Math.sin(t) * r * 0.91, 1.1, z + Math.cos(t) * r * 0.91, t); }
      stripedRoof(B, r * 1.15, r * 0.8, x, 2.2, z, a, C.white);
      this._solid(x, z, r);
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + 0.2, x = Math.sin(a) * 29.5, z = Math.cos(a) * 29.5, lean = i % 2 ? 0.12 : -0.12;
      for (let k = 0; k < 8; k++) B.cyl(0.2 - k * 0.012, 0.23 - k * 0.012, 0.6, k % 2 ? '#8d6238' : '#7a532f', x + lean * k * k * 0.1, 0.3 + k * 0.56, z, 8);
      const tx = x + lean * 4.9;
      for (let k = 0; k < 8; k++) B.add(new THREE.ConeGeometry(0.42, 2.9, 4), k % 2 ? '#2f9a4a' : '#3fb35a', tx + Math.sin((k / 8) * TAU) * 1.25, 4.55, z + Math.cos((k / 8) * TAU) * 1.25, Math.cos((k / 8) * TAU) * 1.75, 0, -Math.sin((k / 8) * TAU) * 1.75);
    }
    for (const [x, z] of [[-7, -6], [7, -6], [-7, 8], [7, 8]]) { B.cyl(0.09, 0.11, 5.8, C.woodD, x, 2.9, z, 8); B.ball(0.18, C.yellow, x, 5.85, z); this._solid(x, z, 0.25); }
    // benches by the fountain
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2, x = Math.sin(a) * 5.4, z = Math.cos(a) * 5.4;
      B.box(1.8, 0.12, 0.5, C.woodD, x, 0.5, z, a); B.box(1.8, 0.5, 0.1, C.woodD, x + Math.sin(a) * 0.3, 0.85, z + Math.cos(a) * 0.3, a);
      for (const s of [-0.7, 0.7]) B.box(0.12, 0.5, 0.4, C.navy, x + Math.cos(a) * s, 0.25, z - Math.sin(a) * s, a);
      this._solid(x, z, 0.95);
    }
    this._carousel(B, 14.5, -8);
    this._wheel(B, -15, -13);
    this._deck(B);
    this._horizon(B);
    this.scene.add(B.mesh(this.mat));

    // falling water around the fountain
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), this._keep(new THREE.MeshBasicMaterial({ color: '#d6f4ff' })), 144);
    this.scene.add(drops); this.drops = drops;
  }

  _carousel(B, x, z) {
    B.cyl(4.2, 4.4, 0.4, C.navy, x, 0.2, z, 36); B.cyl(4.0, 4.0, 0.42, C.yellow, x, 0.22, z, 36);
    this._solid(x, z, 4.5);
    const R = new Batch();
    R.cyl(0.55, 0.55, 3.8, C.white, 0, 2.3, 0, 16);
    for (let i = 0; i < 6; i++) R.ball(0.14, C.yellow, Math.sin((i / 6) * TAU) * 0.57, 2.3, Math.cos((i / 6) * TAU) * 0.57);
    stripedRoof(R, 4.6, 1.8, 0, 4.0, 0, C.red, C.white, 20);
    R.cyl(0.05, 0.05, 0.9, C.woodD, 0, 6.2, 0, 6); R.box(0.8, 0.4, 0.03, C.blue, 0.4, 6.45, 0);
    const spin = new THREE.Group(); spin.position.set(x, 0, z); this.scene.add(spin);
    spin.add(R.mesh(this.mat));
    const rides = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU, col = PARTY[i], D = new Batch();
      // a rubber duck to ride
      D.cyl(0.035, 0.035, 3.4, C.yellow, 0, 2.3, 0, 8);
      D.ball(0.55, col, 0, 1.2, 0); D.ball(0.36, col, 0.42, 1.75, 0); D.add(new THREE.ConeGeometry(0.15, 0.36, 8), '#ff9a2e', 0.85, 1.7, 0, 0, 0, -Math.PI / 2);
      D.ball(0.06, C.navy, 0.66, 1.86, 0.22); D.ball(0.06, C.navy, 0.66, 1.86, -0.22); D.add(new THREE.ConeGeometry(0.3, 0.5, 8), col, -0.55, 1.45, 0, 0, 0, 0.9);
      const m = D.mesh(this.mat); m.position.set(Math.sin(a) * 3, 0, Math.cos(a) * 3); m.rotation.y = a; spin.add(m); rides.push(m);
    }
    this.spinners.push((dt, t) => { spin.rotation.y += dt * 0.45; rides.forEach((m, i) => { m.position.y = Math.sin(t * 2.2 + i * 1.7) * 0.22; }); });
    this._sign(T('CAROUSEL', 'CARRUSEL'), x, 7.4, z, 3.4);
  }

  _wheel(B, x, z) {
    const cy = 8.2, rad = 6.4, face = Math.atan2(-x, -z);
    const root = new THREE.Group(); root.position.set(x, 0, z); root.rotation.y = face; this.scene.add(root);
    const legs = new Batch();
    for (const s of [-1.1, 1.1]) for (const d of [-1, 1]) legs.add(new THREE.CylinderGeometry(0.16, 0.22, 8.9, 10), C.white, d * 1.75, cy / 2, s, 0, 0, d * 0.4);
    legs.add(new THREE.CylinderGeometry(0.35, 0.35, 2.6, 16), C.navy, 0, cy, 0, Math.PI / 2);
    legs.box(8.6, 0.3, 3.4, C.purple, 0, 0.15, 0);
    root.add(legs.mesh(this.mat));
    const W = new Batch();
    for (const s of [-0.75, 0.75]) {
      W.add(new THREE.TorusGeometry(rad, 0.13, 8, 64), C.red, 0, 0, s); W.add(new THREE.TorusGeometry(rad * 0.62, 0.07, 6, 48), C.yellow, 0, 0, s);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; W.add(new THREE.BoxGeometry(0.09, rad, 0.09), C.white, -Math.sin(a) * rad / 2, Math.cos(a) * rad / 2, s, 0, 0, a); }
    }
    for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; W.ball(0.14, i % 2 ? '#fff6a8' : C.white, Math.cos(a) * rad, Math.sin(a) * rad, 0.9); }
    const wheel = W.mesh(this.mat); wheel.position.y = cy; root.add(wheel);
    const cars = [];
    for (let i = 0; i < 12; i++) {
      const col = PARTY[i % PARTY.length], D = new Batch();
      D.cyl(0.05, 0.05, 1.25, C.navy, 0, -0.6, 0, 6); D.cyl(0.7, 0.55, 0.7, col, 0, -1.45, 0, 14); D.add(new THREE.ConeGeometry(0.82, 0.42, 14), C.white, 0, -0.55, 0);
      const m = D.mesh(this.mat); root.add(m); cars.push(m);
    }
    const place = () => cars.forEach((m, i) => { const a = wheel.rotation.z + (i / 12) * TAU; m.position.set(Math.cos(a) * rad, cy + Math.sin(a) * rad, 0); });
    place();
    this.spinners.push((dt) => { wheel.rotation.z += dt * 0.14; place(); });
    for (const d of [-3, 0, 3]) this._solid(x + Math.cos(face) * d, z - Math.sin(face) * d, 1.8);
    B.cyl(1.0, 1.0, 0.04, C.water, x + Math.sin(face) * 3.6, 0.03, z + Math.cos(face) * 3.6, 24);
  }

  // strings of fair bulbs between the poles, the arch and the stalls
  _lights() {
    const runs = [[[-7, 5.7, -6], [7, 5.7, -6]], [[-7, 5.7, -6], [-7, 5.7, 8]], [[7, 5.7, -6], [7, 5.7, 8]], [[-7, 5.7, 8], [7, 5.7, 8]],
      [[-7, 5.7, 8], [-18, 4.6, 8]], [[7, 5.7, 8], [18, 4.6, 8]], [[-7, 5.7, -6], [-4.6, 5.4, -9]], [[7, 5.7, -6], [4.6, 5.4, -9]]];
    const pts = [];
    for (const [a, b] of runs) {
      const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), n = Math.ceil(A.distanceTo(Bv) / 0.55);
      for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().lerp(Bv, t); p.y -= Math.sin(t * Math.PI) * 0.55; pts.push(p); }
    }
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), this._keep(new THREE.MeshBasicMaterial({ toneMapped: false })), pts.length);
    const cols = ['#fff2a0', '#ff8f8f', '#8fd8ff', '#9dffc0'].map((c) => new THREE.Color(c));
    pts.forEach((p, i) => { im.setMatrixAt(i, _m.makeTranslation(p.x, p.y, p.z)); im.setColorAt(i, cols[i % 4]); });
    this.scene.add(im);
    const wire = new THREE.BufferGeometry().setFromPoints(runs.flatMap(([a, b]) => {
      const out = [], A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
      for (let i = 0; i < 12; i++) for (const t of [i / 12, (i + 1) / 12]) { const p = A.clone().lerp(Bv, t); p.y += 0.09 - Math.sin(t * Math.PI) * 0.55; out.push(p); }
      return out;
    }));
    this.scene.add(new THREE.LineSegments(wire, this._keep(new THREE.LineBasicMaterial({ color: C.navy }))));
  }

  _bulbs() {
    // chasing lights round the carousel roof
    const n = 30, im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), this._keep(new THREE.MeshBasicMaterial({ toneMapped: false })), n);
    const on = new THREE.Color('#fff6b0'), off = new THREE.Color('#b9752a');
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; im.setMatrixAt(i, _m.makeTranslation(14.5 + Math.sin(a) * 4.62, 3.92, -8 + Math.cos(a) * 4.62)); im.setColorAt(i, off); }
    this.scene.add(im);
    let step = -1;
    this.spinners.push((dt, t) => {
      const s = Math.floor(t * 6) % 3;
      if (s === step) return;
      step = s;
      for (let i = 0; i < n; i++) im.setColorAt(i, i % 3 === s ? on : off);
      im.instanceColor.needsUpdate = true;
    });
  }

  _balloons() {
    const spots = [[-4.6, 5.3, -9], [4.6, 5.3, -9], [-7, 5.2, 8], [7, 5.2, 8], [-20, 3.6, 8], [20, 3.6, 8], [-15, 3.2, 14], [6, 3.2, 15]];
    const per = 6, n = spots.length * per;
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.36, 14, 10), this._keep(new THREE.MeshStandardMaterial({ roughness: 0.25 })), n);
    const base = [], lines = [];
    let i = 0;
    for (const [x, y, z] of spots) for (let k = 0; k < per; k++, i++) {
      const p = new THREE.Vector3(x + Math.sin(k * 2.4) * 0.42, y + 0.55 + (k % 3) * 0.36, z + Math.cos(k * 2.4) * 0.42);
      base.push(p); lines.push(new THREE.Vector3(x, y - 0.5, z), p);
      im.setColorAt(i, new THREE.Color(PARTY[(i + k) % PARTY.length]));
    }
    this.scene.add(im);
    this.scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), this._keep(new THREE.LineBasicMaterial({ color: C.white }))));
    this.spinners.push((dt, t) => {
      for (let k = 0; k < n; k++) { const p = base[k]; im.setMatrixAt(k, _m.compose(_v.set(p.x, p.y + Math.sin(t * 1.4 + k) * 0.07, p.z), _q.identity(), _s.set(1, 1.22, 1))); }
      im.instanceMatrix.needsUpdate = true;
    });
  }

  _people(CharacterClass, style, weapon) {
    const blob = this._keep(new THREE.MeshBasicMaterial({ color: '#3a2410', transparent: true, opacity: 0.28, depthWrite: false }));
    const blobGeo = new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2);
    this.owned.push(blobGeo);
    const make = (name, st, color, gun, x, z, yaw) => {
      const c = new CharacterClass({ name, style: st || {} });
      c.setColor?.(new THREE.Color(color));
      if (gun) c.setWeapon?.(gun);
      this.scene.add(c.root);
      const sh = new THREE.Mesh(blobGeo, blob); this.scene.add(sh);
      if (name !== (G.game?.profile?.name || 'Player')) c.setLod?.('game');   // locals use the lighter body
      return { c, sh, x, z, yaw, speed: 0, wait: Math.random() * 2, tx: x, tz: z };
    };
    this.player = make(G.game?.profile?.name || 'Player', style, '#1fb8ff', weapon || 'shooter', 0, 10.5, Math.PI);
    const locals = [['Luna', '#ff4f8b'], ['Rio', '#38d17a'], ['Maya', '#ff7a2e'], ['Teo', '#8a4fe0'], ['Sol', '#ffc13d'], ['Nico', '#19b7c9']];
    const spots = [[-6, 5], [6, 6], [-9, -5], [9, -2], [3, 12], [-3, -13]];
    // fewer kids on a phone: each one costs memory and frame time
    this.locals = locals.slice(0, isTouchDevice() ? 4 : 6).map(([n, col], i) => make(n, {}, col, null, spots[i][0], spots[i][1], Math.random() * TAU));
  }

  _push(p) {
    for (const k of this.colliders) {
      const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz), min = k.r + 0.4;
      if (d < min && d > 1e-4) { p.x = k.x + (dx / d) * min; p.z = k.z + (dz / d) * min; }
    }
    const r = Math.hypot(p.x, p.z);
    if (r > R_WALK) { p.x *= R_WALK / r; p.z *= R_WALK / r; }
  }

  _step(p, dt, vx, vz) {
    const px = p.x, pz = p.z;
    p.x += vx * dt; p.z += vz * dt;
    this._push(p);
    const sp = Math.hypot(p.x - px, p.z - pz) / Math.max(dt, 1e-4);
    p.speed = damp(p.speed, sp, 12, dt);
    if (Math.hypot(vx, vz) > 0.2) {
      const want = Math.atan2(vx, vz);
      p.yaw += Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)) * Math.min(1, dt * 12);
    }
  }

  _pose(p, dt) {
    p.c.root.position.set(p.x, 0, p.z); p.c.root.rotation.y = p.yaw;
    p.sh.position.set(p.x, 0.015, p.z);
    p.c.update(dt, { speed: p.speed, grounded: true, form: 'kid', firing: false, aimPitch: 0, vy: 0, hp: 100, ink: 1, yaw: p.yaw });
  }

  update(dt) {
    this.t += dt;
    const t = this.t, k = this.keys, P = this.player;
    // player: stick or keys, relative to where the camera looks
    let mx = this.move.x + (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let my = this.move.y + (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), V = 5.2;
    this._step(P, dt, (fx * my - fz * mx) * V, (fz * my + fx * mx) * V);
    this._pose(P, dt);
    for (const n of this.locals) {
      let vx = 0, vz = 0;
      if (n.wait > 0) n.wait -= dt;
      else {
        const dx = n.tx - n.x, dz = n.tz - n.z, d = Math.hypot(dx, dz);
        n.stuck = n.speed < 0.3 ? (n.stuck || 0) + dt : 0;
        if (d < 0.4 || n.stuck > 1.2) { n.wait = 1 + Math.random() * 4; n.stuck = 0; const a = Math.random() * TAU, r = 4 + Math.random() * 15; n.tx = Math.sin(a) * r; n.tz = Math.cos(a) * r; }
        else { vx = (dx / d) * 1.7; vz = (dz / d) * 1.7; }
      }
      this._step(n, dt, vx, vz);
      this._pose(n, dt);
    }
    for (const f of this.spinners) f(dt, t);
    let i = 0;
    for (let a = 0; a < 12; a++) for (let j = 0; j < 12; j++, i++) {
      const u = (j / 12 + t * 0.55) % 1, r = 0.15 + 2.0 * u, an = (a / 12) * TAU;
      this.drops.setMatrixAt(i, _m.makeTranslation(Math.cos(an) * r, Math.max(0.5, 3.0 + 1.5 * u - 4.2 * u * u), Math.sin(an) * r));
    }
    this.drops.instanceMatrix.needsUpdate = true;

    // follow camera
    const cv = G.renderer.domElement, aspect = cv.clientWidth / Math.max(1, cv.clientHeight);
    if (Math.abs(this.camera.aspect - aspect) > 0.001) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }
    const wide = aspect > 1, D = wide ? 4.0 : 5.8, side = wide ? 0.55 : 0.25;
    const rx = Math.cos(this.yaw) * side, rz = -Math.sin(this.yaw) * side;      // over the right shoulder
    _v.set(P.x + rx + Math.sin(this.yaw) * D, wide ? 2.4 : 2.9, P.z + rz + Math.cos(this.yaw) * D);
    if (!this._camSet) { this.camPos.copy(_v); this._camSet = true; }
    this.camPos.lerp(_v, 1 - Math.exp(-10 * dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(P.x + rx, 1.65, P.z + rz);
    // a sign right in front of the lens would cover the screen: it fades as the camera comes up to it
    for (const s of this.signs) s.material.opacity = clamp((s.position.distanceTo(this.camera.position) - 5) / 3, 0, 1);

    // what is within reach
    let near = null, best = 1;
    for (const z of this.zones) { const q = Math.hypot(P.x - z.x, P.z - z.z) / z.r; if (q < best) { best = q; near = z; } }
    if (near !== this.near) {
      this.near = near;
      this.el.go.hidden = !near;
      if (near) this.el.go.textContent = near.label;
    }
    if (this.noteT > 0 && (this.noteT -= dt) <= 0) this.el.note.hidden = true;
  }

  render() {
    const r = G.renderer;
    r.setRenderTarget(null);
    r.render(this.scene, this.camera);
  }

  _use() {
    const z = this.near;
    if (!z) return;
    G.audio?.play('ui_confirm');
    if (z.go.note) { this.el.note.textContent = z.go.note; this.el.note.hidden = false; this.noteT = 3; return; }
    this.onGo(z.go);
  }

  // ---- on-screen controls
  _ui() {
    const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
    const root = el('div', 'wr-plaza');
    const style = el('style', '');
    style.textContent = `
.wr-plaza{position:fixed;inset:0;z-index:60;touch-action:none;user-select:none;-webkit-user-select:none;font-family:"Titan One","Baloo 2",system-ui}
.wr-plaza [hidden]{display:none!important}
html.wr-in-plaza .iw-cursor{display:none!important}
.wr-plaza button,.wr-plaza .pz-pill{position:absolute;border:2px solid rgba(255,255,255,.55);color:#fff;background:rgba(9,40,70,.55);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-radius:999px;font:inherit;font-size:16px;min-height:44px;padding:0 20px;display:flex;align-items:center;gap:8px}
.wr-plaza .pz-back{left:max(16px,env(safe-area-inset-left));top:max(12px,env(safe-area-inset-top));cursor:pointer}
.wr-plaza .pz-coins{right:max(16px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top))}
.wr-plaza .pz-go{right:max(20px,env(safe-area-inset-right));bottom:max(24px,env(safe-area-inset-bottom));min-height:64px;padding:0 30px;font-size:20px;background:#ffcd28;color:#0c2a4a;border-color:#fff;cursor:pointer}
.wr-plaza .pz-note{left:50%;top:max(68px,env(safe-area-inset-top));transform:translateX(-50%);max-width:80vw;text-align:center;justify-content:center;padding:8px 20px}
.wr-plaza .pz-stick{position:absolute;left:max(24px,env(safe-area-inset-left));bottom:max(20px,env(safe-area-inset-bottom));width:112px;height:112px;border-radius:50%;background:rgba(9,40,70,.35);border:2px solid rgba(255,255,255,.7)}
.wr-plaza .pz-stick i{position:absolute;left:32px;top:32px;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.92)}`;
    const back = el('button', 'pz-back', '‹ ' + T('Menu', 'Menú'));
    const coins = el('div', 'pz-pill pz-coins', '💧 ' + this.coins);
    const go = el('button', 'pz-go'); go.hidden = true;
    const note = el('div', 'pz-pill pz-note'); note.hidden = true;
    const stick = el('div', 'pz-stick'); const knob = el('i', ''); stick.append(knob);
    root.append(style, stick, back, coins, go, note);
    document.body.append(root);
    document.documentElement.classList.add('wr-in-plaza');
    this.el = { root, go, note };

    let sid = null, lid = null, lx = 0;
    const steer = (e) => {
      const b = stick.getBoundingClientRect();
      let x = (e.clientX - b.left - b.width / 2) / 44, y = (e.clientY - b.top - b.height / 2) / 44;
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      this.move.x = x; this.move.y = -y;
      knob.style.transform = `translate(${x * 32}px,${y * 32}px)`;
    };
    root.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const b = stick.getBoundingClientRect();
      // the whole lower-left corner grabs the stick; anywhere else turns the camera
      if (sid === null && e.clientX < b.right + 50 && e.clientY > b.top - 50) { sid = e.pointerId; steer(e); }
      else if (lid === null) { lid = e.pointerId; lx = e.clientX; }
    });
    const move = (e) => {
      if (e.pointerId === sid) steer(e);
      else if (e.pointerId === lid) { this.yaw -= (e.clientX - lx) * 0.006; lx = e.clientX; }
    };
    const up = (e) => {
      if (e.pointerId === sid) { sid = null; this.move.x = this.move.y = 0; knob.style.transform = ''; }
      if (e.pointerId === lid) lid = null;
    };
    const keyDown = (e) => {
      e.stopPropagation();
      if (e.code === 'Escape') this.onExit();
      else if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) this._use();
      else this.keys.add(e.code);
    };
    const keyUp = (e) => this.keys.delete(e.code);
    const blur = () => { this.keys.clear(); sid = lid = null; this.move.x = this.move.y = 0; knob.style.transform = ''; };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', keyDown, true);
    window.addEventListener('keyup', keyUp, true);
    window.addEventListener('blur', blur);
    back.addEventListener('click', (e) => { e.preventDefault(); G.audio?.play('ui_back'); this.onExit(); });
    go.addEventListener('click', (e) => { e.preventDefault(); this._use(); });
    this._unbind = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', keyDown, true); window.removeEventListener('keyup', keyUp, true); window.removeEventListener('blur', blur);
    };
  }

  dispose() {
    this._unbind?.();
    this.el.root.remove();
    document.documentElement.classList.remove('wr-in-plaza');
    for (const p of [this.player, ...this.locals]) { this.scene.remove(p.c.root); try { p.c.dispose(); } catch (e) { console.warn('[plaza] kid', e); } }
    this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh || o.isLine) o.geometry?.dispose(); });
    for (const o of this.owned) o.dispose?.();
    this.scene.clear();
  }
}
