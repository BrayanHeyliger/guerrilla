// La Plaza: the single-player lobby, a water fair by the sea that the player walks around in. It is its own small
// scene (no match, no physics engine): flat ground, circle colliders, a follow camera and a few locals strolling.
// main.js hands it the frame while it is open; closing it frees every geometry, texture and kid it made.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, clamp, damp } from '../core/ctx.js';
import { isTouchDevice } from '../core/touch.js';

const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);
const TAU = Math.PI * 2;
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
    this._sea();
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
    // late afternoon: the horizon sits about a third of the way down the screen with this camera
    this.scene.background = this._keep(canvasTexture(4, 512, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 512);
      gr.addColorStop(0, '#3b5fc4'); gr.addColorStop(0.14, '#6f8fe0'); gr.addColorStop(0.24, '#f2a9b4'); gr.addColorStop(0.31, '#ffd49a'); gr.addColorStop(1, '#ffd49a');
      g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
    }));
    this.scene.fog = new THREE.Fog('#f4c3ae', 60, 230);
    this.scene.add(new THREE.HemisphereLight('#eef2ff', '#d6a579', 2.5));
    const sun = new THREE.DirectionalLight('#ffe2b0', 2.2); sun.position.set(-11, 12, 9); this.scene.add(sun);   // same side as the baked shadows
  }

  // the ocean under the pier (all in the shader: rolling swell, foam flecks, a warm glitter) and hills across the bay
  _sea() {
    const mat = this._keep(new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uFog: { value: new THREE.Color('#f4c3ae') } },
      vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: `uniform float uT; uniform vec3 uFog; varying vec3 w;
        void main(){
          vec2 p=w.xz;
          float a=sin(p.x*.35+p.y*.22+uT*1.1), b=sin(p.x*-.19+p.y*.47+uT*.8), c=sin(p.x*.9+p.y*.75-uT*1.7+a*1.5);
          float h=a*.4+b*.4+c*.2;
          vec3 col=mix(vec3(.004,.10,.22), vec3(.02,.33,.45), smoothstep(-.8,.8,h));
          col+=vec3(1.,.62,.3)*smoothstep(.72,.95,c*.6+b*.4)*.55;
          float foam=smoothstep(.86,.99,sin(p.y*1.3+sin(p.x*.25+uT)*2.-uT*1.4))*smoothstep(8.,0.,abs(p.y-24.));
          col=mix(col, vec3(.85,.92,.95), foam);
          float d=distance(cameraPosition.xz,p);
          col=mix(col,uFog,smoothstep(55.,230.,d));
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`,
    }));
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), mat);
    sea.position.y = -3.6; this.scene.add(sea);
    this.spinners.push((dt, t) => { mat.uniforms.uT.value = t; });
    const H = new Batch();
    for (let i = 0; i < 34; i++) {
      const a = Math.PI * 0.45 + (i / 34) * Math.PI * 1.55, d = 190 + (i % 3) * 14, h = 9 + ((i * 7) % 11);
      H.add(new THREE.ConeGeometry(24 + (i % 4) * 6, h, 7), i % 2 ? '#8b6f9e' : '#a5809f', Math.sin(a) * d, h / 2 - 4, Math.cos(a) * d, 0, i);
    }
    this.scene.add(H.mesh(this._keep(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))));
  }

  _solid(x, z, r) { this.colliders.push({ x, z, r }); }
  _zone(x, z, r, label, go) { this.zones.push({ x, z, r, label, go }); }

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

  // what you can bump into and walk up to; the things themselves are in assets/plaza/pier.glb (tools/plaza_model.py)
  _fair() {
    this._solid(0, 0, 3.4);
    this._zone(0, 0, 4.8, T('Fountain', 'La fuente'), { note: T('The fountain fills as you win back the water.', 'La fuente se llena al recuperar el agua.') });
    this._solid(0, -23, 2.4);
    this._sign(T('LIGHTHOUSE', 'FARO'), 0, 11.8, -23, 6);
    this._zone(0, -20, 3.4, T('Lighthouse', 'Faro'), { note: T('The light of the water fair.', 'La luz de la feria del agua.') });
    for (const x of [-4.6, 4.6]) this._solid(x, -9, 0.6);
    this._sign(T('WATER FAIR', 'FERIA DEL AGUA'), 0, 6.75, -8.5, 5.6);
    for (const [x, z] of [[-12, 3], [12, 3], [-8, -16.5], [18, 12]]) this._solid(x, z, 1.9);
    this._sign(T('BLASTERS', 'ARMAS'), -12, 4.7, 3, 2.8); this._zone(-12, 3, 3.6, T('Blasters', 'Armas'), { screen: 'loadout' });
    this._sign(T('LOCKER', 'VESTIDOR'), 12, 4.7, 3, 2.8); this._zone(12, 3, 3.6, T('Locker', 'Vestidor'), { screen: 'locker' });
    this._sign(T('LEMONADE', 'LIMONADA'), -8, 4.7, -16.5, 2.8);
    this._sign(T('ICE CREAM', 'HELADOS'), 18, 4.7, 12, 2.8);
    for (let i = 0; i < 4; i++) this._solid(7.6 + i * 1.7, 11.4 - i * 0.2, 0.5);
    this._sign(T('PRACTICE', 'PRÁCTICA'), 10.1, 3.4, 11, 3.2);
    this._zone(10.1, 13.4, 3.4, T('Practice', 'Práctica'), { practice: true });
    for (const x of [-13.4, -8.6]) this._solid(x, 14, 0.5);
    this._sign(T('PLAY', 'JUGAR'), -11, 6.3, 14, 3);
    this._zone(-11, 14, 2.8, T('Play', 'Jugar'), { screen: 'mode' });
    // shops along the sides, the open carousel house, poles, benches and planters
    for (const [x, z, r] of [[-23.5, 6, 2.6], [-23.5, 10, 2.6], [-23.5, -4.2, 2.6], [-23.5, 0.2, 2.6], [23.5, 4, 2.6], [23.5, 8, 2.6], [21.5, -19.5, 3], [-6.5, -25, 3], [14.5, -8, 5.5]]) this._solid(x, z, r);
    for (const [x, z] of [[-7, -6], [7, -6], [-7, 8], [7, 8]]) this._solid(x, z, 0.25);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; this._solid(Math.sin(a) * 5.4, Math.cos(a) * 5.4, 0.95); }
    for (const [x, z] of [[-20, 17], [20, 20], [-4.6, 19], [4.6, 19], [-19, -24], [10, -24], [-17, 4], [17, 3], [-6.2, -9.6], [6.2, -9.6], [-14.5, 9]]) this._solid(x, z, 0.7);
    for (const [x, z, r] of [[-3.6, 9, 0.32], [6.2, 9.4, 0.26], [-9, -1.5, 0.3], [8.4, -5, 0.34]]) this._solid(x, z, r);
    for (const d of [-3, 0, 3]) { const f = Math.atan2(15, 13); this._solid(-15 + Math.cos(f) * d, -13 - Math.sin(f) * d, 1.8); }
    this._sign(T('CAROUSEL', 'CARRUSEL'), 14.5, 10.4, -8, 3.6);

    // falling water around the fountain
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), this._keep(new THREE.MeshBasicMaterial({ color: '#d6f4ff' })), 144);
    this.scene.add(drops); this.drops = drops;
    this._pier();
  }

  async _pier() {
    let gltf;
    try { gltf = await new GLTFLoader().loadAsync('assets/plaza/pier.glb'); } catch (e) { console.error('[plaza] pier', e); return; }
    const part = {};
    gltf.scene.traverse((o) => { if (o.isMesh) part[o.name] = o; });
    if (this.dead) { for (const m of Object.values(part)) m.geometry.dispose(); return; }
    const solid = this._keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    const glow = this._keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
    for (const [name, m] of Object.entries(part)) { m.material.dispose(); m.material = /glow/.test(name) ? glow : solid; m.position.set(0, 0, 0); }
    this.scene.add(part.static, part.glow);

    const spin = new THREE.Group(); spin.position.set(14.5, 0, -8); spin.add(part.spin); this.scene.add(spin);
    const rides = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU, m = i ? part.ride.clone() : part.ride;
      m.position.set(Math.sin(a) * 3, 0, Math.cos(a) * 3); m.rotation.y = a; spin.add(m); rides.push(m);
    }
    const cy = 8.8, rad = 6.6;
    const root = new THREE.Group(); root.position.set(-15, 0, -13); root.rotation.y = Math.atan2(15, 13); this.scene.add(root);
    const wheel = new THREE.Group(); wheel.position.y = cy; wheel.add(part.wheel, part.wheelglow); root.add(wheel);
    const cars = [];
    for (let i = 0; i < 12; i++) { const m = i ? part.car.clone() : part.car; root.add(m); cars.push(m); }
    const place = () => cars.forEach((m, i) => { const a = wheel.rotation.z + (i / 12) * TAU; m.position.set(Math.cos(a) * rad, cy + Math.sin(a) * rad, 0); });
    place();
    this.spinners.push((dt, t) => {
      spin.rotation.y += dt * 0.45;
      rides.forEach((m, i) => { m.position.y = Math.sin(t * 2.2 + i * 1.7) * 0.22; });
      wheel.rotation.z += dt * 0.14; place();
    });
  }

  // strings of fair bulbs between the poles, the arch and the stalls
  _lights() {
    const runs = [[[-7, 5.7, -6], [-7, 5.7, 8]], [[7, 5.7, -6], [7, 5.7, 8]], [[-7, 5.7, 8], [7, 5.7, 8]],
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
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU; im.setMatrixAt(i, _m.makeTranslation(14.5 + Math.sin(a) * 6.22, 4.74, -8 + Math.cos(a) * 6.22)); im.setColorAt(i, off); }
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
    p.x = clamp(p.x, -26.2, 26.2);
    p.z = clamp(p.z, -28.2, 24.4);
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
    this.dead = true;
    this._unbind?.();
    this.el.root.remove();
    document.documentElement.classList.remove('wr-in-plaza');
    for (const p of [this.player, ...this.locals]) { this.scene.remove(p.c.root); try { p.c.dispose(); } catch (e) { console.warn('[plaza] kid', e); } }
    this.scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh || o.isLine) o.geometry?.dispose(); });
    for (const o of this.owned) o.dispose?.();
    this.scene.clear();
  }
}
