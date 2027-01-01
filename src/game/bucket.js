// Volcán Splash's surprise: the giant bucket on top of the slide tower. It fills through the match, wears the colour of
// whichever side holds more of the plaza, rings its bell, tips, and drops a wall of that side's water on the square: the
// other side is soaked and swept back, your own side is topped up. It turns to the other half every time, so it is fair.
// Offline matches only for now (the wave and the life rings work the same way). One mesh + one sheet of water.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from '../core/ctx.js';
import { GroundHit } from './physics.js';
import { buzz } from './juice.js';

const PIVOT = new THREE.Vector3(0, 18.5, 0), R_TOP = 2.75, DEEP = 4.1, DROP_Z = 12.2, ZONE = 6.6;
const TIME = { first: 24, every: 48, warn: 4.5, tip: 0.75, pour: 1.9, fall: 0.95 };
const UP = new THREE.Vector3(0, 1, 0), FOAM = new THREE.Color('#eefcff');
const v = new THREE.Vector3(), w = new THREE.Vector3(), gh = new GroundHit();
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

function part(geo, color, m) {
  const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
}
const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));

// staves, hoops and a rim; the hoops are their own mesh so they can wear the leading side's colour
function bucketGeo() {
  const H = DEEP, rb = 1.75, y0 = -H * 0.46, body = [];
  const N = 20;
  for (let i = 0; i < N; i++) {   // rounded staves
    const a = (i / N) * Math.PI * 2, g = new THREE.CylinderGeometry(0.455, 0.3, H, 8, 1);
    g.scale(1, 1, 0.42); const tilt = Math.atan2(R_TOP - rb, H), r = (R_TOP + rb) / 2;
    body.push(part(g, i % 2 ? '#ffc42e' : '#ffb51c', new THREE.Matrix4().makeRotationY(a).multiply(at(0, y0 + H / 2, r, tilt))));
  }
  body.push(part(new THREE.CylinderGeometry(rb, rb - 0.1, 0.3, 36), '#e59a12', at(0, y0 + 0.1, 0)));
  const inner = new THREE.CylinderGeometry(R_TOP - 0.18, rb - 0.1, H - 0.2, 36, 1, true); inner.scale(-1, 1, 1); body.push(part(inner, '#e8a016', at(0, y0 + H / 2, 0)));
  body.push(part(new THREE.TorusGeometry(R_TOP + 0.05, 0.2, 12, 48), '#fff6e2', at(0, y0 + H, 0, Math.PI / 2)));
  for (const s of [-1, 1]) body.push(part(new THREE.CylinderGeometry(0.34, 0.34, 0.6, 18), '#f4f6f8', at(s * (R_TOP - 0.1), 0.1, 0, 0, 0, Math.PI / 2)), part(new THREE.SphereGeometry(0.3, 14, 10), '#ff5a4c', at(s * (R_TOP + 0.3), 0.1, 0)));
  const hoops = [0.2, 0.56, 0.86].map((k) => part(new THREE.TorusGeometry(rb + (R_TOP - rb) * k + 0.17, 0.13, 10, 48), '#ffffff', at(0, y0 + H * k, 0, Math.PI / 2)));
  return { body: mergeGeometries(body), hoops: mergeGeometries(hoops), rim: y0 + H };
}
function frameGeo() {
  const out = [], beam = (a, b, r, c) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 10); const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()); out.push(part(g, c, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)))); };
  for (const s of [-1, 1]) { const x = s * (R_TOP + 0.55); for (const z of [-2.7, 2.7]) beam([s * 2.9, -5.9, z], [x, 0.1, 0], 0.17, '#1f7fe0'); beam([s * 2.98, -3.2, -1.45], [s * 2.98, -3.2, 1.45], 0.1, '#f4f6f8'); out.push(part(new THREE.SphereGeometry(0.36, 14, 10), '#f4f6f8', at(x, 0.1, 0))); }
  // the bell on its own little arch
  beam([3.3, 0.1, 0], [3.3, 2.2, 0], 0.07, '#f4f6f8'); beam([3.3, 2.2, 0], [4.1, 2.2, 0], 0.07, '#f4f6f8');
  return mergeGeometries(out);
}

// The falling water: a thick ribbon swept along the throw. uHead / uTail run down it, so it leaves the lip, lands and
// runs dry; the surface is broken by moving folds and streaks, clear in the body and white at the edges and the front.
const SHEET_V = `
  varying vec2 vS; varying vec3 vN2, vP2; uniform float uT; attribute vec2 aS; attribute vec3 aOut;
  float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
  void main(){ vS = aS; float k = aS.y;
    float f = n1(vec2(aS.x * 9.0, k * 7.0 - uT * 5.2)) - 0.5, f2 = n1(vec2(aS.x * 22.0, k * 15.0 - uT * 8.0)) - 0.5;
    vec3 p = position + aOut * (f * (0.25 + k * 1.0) + f2 * (0.1 + 0.35 * k));
    vec4 m = modelMatrix * vec4(p, 1.0); vP2 = m.xyz; vN2 = normalize(mat3(modelMatrix) * (aOut + 0.9 * vec3(f2, f, f2))); gl_Position = projectionMatrix * viewMatrix * m; }`;
const SHEET_F = `
  varying vec2 vS; varying vec3 vN2, vP2; uniform float uT, uHead, uTail, uK; uniform vec3 uCol, uSun, uSunC;
  float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
  void main(){
    float u = vS.x * 26.0, k = vS.y;
    float st = n1(vec2(u * 1.3, k * 5.0 - uT * 5.6)), fine = n1(vec2(u * 4.0, k * 11.0 - uT * 9.0));
    float rag = (n1(vec2(u * 0.9, uT * 2.0)) - 0.5) * 0.16 + (fine - 0.5) * 0.06;
    float head = smoothstep(uHead + rag, uHead + rag - 0.02, k), tail = smoothstep(uTail + rag - 0.02, uTail + rag + 0.03, k);
    float holes = smoothstep(0.1 + 0.28 * k, 0.24 + 0.34 * k, st * 0.65 + fine * 0.35 + 0.16);
    float a = head * tail * mix(1.0, holes, smoothstep(0.35, 1.0, k)); if (a < 0.02) discard;
    vec3 V = normalize(cameraPosition - vP2), N = normalize(vN2); if (dot(N, V) < 0.0) N = -N;
    float fr = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    float white = clamp(smoothstep(0.58, 0.86, fine * 0.55 + st * 0.5 + 0.22 * k) + smoothstep(0.12, 0.0, uHead + rag - k) * 0.9 + smoothstep(0.1, 0.0, k - uTail - rag) * 0.5, 0.0, 1.0);
    vec3 body = mix(uCol * 0.62, mix(uCol, vec3(0.75, 0.96, 1.0), 0.45), 0.35 + 0.65 * st);
    vec3 c = body * (0.5 + 0.5 * clamp(dot(N, uSun) * 0.6 + 0.5, 0.0, 1.0) * uSunC) + vec3(0.55, 0.8, 0.95) * fr * 0.6;
    c = mix(c, vec3(0.97, 1.0, 1.0) * (0.72 + 0.28 * uSunC), white * 0.85);
    vec3 H = normalize(V + uSun); c += uSunC * pow(max(dot(N, H), 0.0), 90.0) * 0.9;
    gl_FragColor = vec4(c, a * mix(0.78, 0.97, white) * uK);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
function sheetGeo() {
  const S = 46, C = 40, pos = [], s2 = [], out = [], idx = [];
  // ballistic throw from the lip to the plaza
  const P = (t) => new THREE.Vector3(0, 17.6 + 1.2 * t - 19.0 * t * t, 2.5 + (DROP_Z - 2.5) * Math.pow(t, 0.82));
  for (let i = 0; i <= S; i++) {
    const t = i / S, p = P(t), d = P(Math.min(1, t + 0.01)).sub(P(Math.max(0, t - 0.01))).normalize(), n = new THREE.Vector3(1, 0, 0).cross(d).normalize();
    const rw = 2.0 + 2.5 * ease(t), rt = 0.42 + 1.9 * t * t;
    for (let j = 0; j <= C; j++) { const a = (j / C) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), o = new THREE.Vector3(x, 0, 0).addScaledVector(n, y);
      pos.push(p.x + x * rw, p.y + n.y * y * rt, p.z + n.z * y * rt); s2.push(j === C ? 0 : j / C, t); out.push(o.x, o.y, o.z); }
  }
  for (let i = 0; i < S; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + C + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s2, 2)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(out, 3)); g.setIndex(idx); return g;
}

export class GiantBucket {
  constructor(say) {
    this.say = say; this.root = new THREE.Group(); this.root.position.copy(PIVOT);
    const g = bucketGeo(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.02 });
    this.hoopMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.02 });
    this.waterMat = new THREE.MeshStandardMaterial({ color: '#7fdcf5', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.9 });
    this.tub = new THREE.Group(); const b = new THREE.Mesh(g.body, mat), h = new THREE.Mesh(g.hoops, this.hoopMat);
    this.water = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), this.waterMat); this.rimY = g.rim;
    const fr = new THREE.Mesh(frameGeo(), mat); for (const m of [b, h, fr]) { m.castShadow = true; m.receiveShadow = true; }
    this.tub.add(b, h, this.water); this.turn = new THREE.Group(); this.turn.add(this.tub); this.root.add(this.turn, fr);
    this.bell = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.16, -0.04], [0.26, -0.2], [0.32, -0.5], [0.48, -0.72], [0.44, -0.76]].map((p) => new THREE.Vector2(...p)), 24), new THREE.MeshStandardMaterial({ color: '#ffd44a', roughness: 0.22, metalness: 0.75, side: THREE.DoubleSide }));
    this.bell.position.set(4.05, 2.15, 0); this.bell.castShadow = true; this.root.add(this.bell);
    this.U = { uT: { value: 0 }, uHead: { value: 0 }, uTail: { value: -1 }, uK: { value: 1 }, uCol: { value: new THREE.Color('#57d8f5') }, uSun: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, uSunC: { value: new THREE.Color(1, 1, 1) } };
    this.sheet = new THREE.Mesh(sheetGeo(), new THREE.ShaderMaterial({ uniforms: this.U, vertexShader: SHEET_V, fragmentShader: SHEET_F, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    this.sheet.visible = false; this.sheet.frustumCulled = false; this.sheet.renderOrder = 4; this.side = new THREE.Group(); this.side.add(this.sheet);
    this.group = new THREE.Group(); this.group.add(this.root, this.side); G.scene.add(this.group);
    G.game?.props?.showTub?.(false);
    this.reset();
  }
  reset() { this.next = TIME.first; this.dir = -1; this.phase = 'fill'; this.t = 0; this.fill = 0; this.lead = -1; this.seen = 0; this.sheet.visible = false; this.turn.rotation.y = Math.PI; this.tub.rotation.x = 0; this.col = new THREE.Color('#7fdcf5'); this.splats = []; }
  dispose() { G.game?.props?.showTub?.(true); G.scene.remove(this.group); this.group.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); }

  // who holds more of the plaza (both landing spots): sampled from the water on the ground, a few points per call
  _leader() {
    let a = 0, b = 0;
    for (let i = 0; i < 48; i++) {
      const s = i % 2 ? 1 : -1, r = Math.sqrt(((i * 0.618) % 1)) * 8, q = i * 2.4; v.set(Math.cos(q) * r, 2.5, s * DROP_Z + Math.sin(q) * r);
      const g = G.physics.groundProbe(v.x, v.y, v.z, 0.1, 4, 0.05, gh, false); if (!g?.hit) continue;
      const k = G.paint.sampleWorld(g.face ?? g.faceId ?? -1, w.set(v.x, g.y, v.z)); if (k === 1) a++; else if (k === 2) b++;
    }
    return a === b ? this.lead : a > b ? 0 : 1;
  }
  get center() { return v.set(0, 0, this.dir * DROP_Z); }

  update(dt, m, t) {
    this.U.uT.value += dt; this.t += dt;
    const s = G.env?.U?.uSunDir?.value; if (s) this.U.uSun.value.copy(s);
    if ((this.seen -= dt) <= 0) { this.seen = 0.6; const l = this._leader(); if (l !== this.lead && this.phase === 'fill') { this.lead = l; } }
    const c = this.lead < 0 ? w.set(0.5, 0.86, 0.96) : w.set(G.teamColors[this.lead].r, G.teamColors[this.lead].g, G.teamColors[this.lead].b);
    const k = 1 - Math.exp(-dt * 4); this.col.r += (c.x - this.col.r) * k; this.col.g += (c.y - this.col.g) * k; this.col.b += (c.z - this.col.b) * k;
    this.hoopMat.color.copy(this.col); this.waterMat.color.copy(this.col).lerp(FOAM, 0.25); this.U.uCol.value.copy(this.col);
    let tilt = Math.sin(this.U.uT.value * 0.9) * 0.02;
    if (this.phase === 'fill') {
      this.fill = Math.min(1, this.fill + dt / (TIME.every - 12));
      if (t >= this.next - TIME.warn) { this.phase = 'warn'; this.t = 0; this.next += TIME.every; this.say?.('GIANT BUCKET!', this.lead < 0 ? 'Get out from under it' : this.lead === (m.local?.team ?? 0) ? 'It falls in your colour' : 'Run: it is theirs', this.lead < 0 ? '#ffd23f' : G.teamHex[this.lead], TIME.warn); this.beat = 0; }
    } else if (this.phase === 'warn') {
      this.fill = Math.min(1, this.fill + dt); tilt += Math.sin(this.t * 9) * 0.05 * ease(this.t / TIME.warn); this.bell.rotation.x = Math.sin(this.t * 13) * 0.6;
      if ((this.beat -= dt) <= 0) { this.beat = 0.75; G.audio?.play('final_count', { pos: w.set(0, 10, this.dir * 6), volume: 0.5, pitch: 1.5 }); }
      G.fx.mark?.(this._floor(), UP, this.col, ZONE, 4, 1, (this.t / 1.5) % 1, 1);   // target on the sand
      if (this.t >= TIME.warn) { this.phase = 'pour'; this.t = 0; this.hit = false; this.bell.rotation.x = 0; G.audio?.play('swim_splash', { volume: 1, pitch: 0.55 }); }
    } else if (this.phase === 'pour') {
      tilt = 2.05 * ease(this.t / TIME.tip); this.fill = Math.max(0, 1 - Math.max(0, this.t - 0.35) / TIME.pour);
      const h = (this.t - 0.42) / TIME.fall; this.sheet.visible = h > 0; this.U.uHead.value = h * h * 0.35 + h * 0.75; this.U.uTail.value = (this.t - 0.42 - TIME.pour) / TIME.fall * 1.1;
      if (this.U.uHead.value >= 1 && !this.hit) { this.hit = true; this._land(m); }
      if (this.hit && this.U.uTail.value < 1) this._churn(dt);
      if (this.U.uTail.value > 1.15) { this.sheet.visible = false; this.phase = 'back'; this.t = 0; }
    } else if (this.phase === 'back') { tilt = 2.05 * (1 - ease(this.t / 1.6)); if (this.t > 1.6) { this.phase = 'turn'; this.t = 0; this.a0 = this.turn.rotation.y; } }
    if (this.phase === 'turn') { tilt = 0; this.turn.rotation.y = this.a0 + Math.PI * ease(this.t / 2); if (this.t > 2) { this.phase = 'fill'; this.dir = -this.dir; } }
    this.tub.rotation.x = tilt; this.side.rotation.y = this.dir > 0 ? 0 : Math.PI;
    const y = -DEEP * 0.42 + (this.rimY + DEEP * 0.42 - 0.45) * this.fill, r = 1.62 + (R_TOP - 0.25 - 1.62) * ((y + DEEP * 0.46) / DEEP);
    this.water.visible = this.fill > 0.02 && Math.abs(tilt) < 0.5; this.water.position.y = y; this.water.scale.setScalar(Math.max(0.1, r));
    while (this.splats.length && this.splats[0].t <= this.U.uT.value) { const e = this.splats.shift(); G.paint.splat(e.p, e.r, e.team, { seed: Math.random() }); }   // spread over frames: no hitch
  }
  _floor() { const g = G.physics.groundProbe(0, 2.5, this.dir * DROP_Z, 0.1, 5, 0.1, gh, false); return v.set(0, (g?.hit ? g.y : 0) + 0.03, this.dir * DROP_Z); }

  _land(m) {
    const team = this.lead, C = this._floor().clone(), now = this.U.uT.value, col = this.col;
    if (team >= 0) for (let i = 0; i < 15; i++) { const a = i * 2.4, r = Math.sqrt(i / 15) * (ZONE - 1); this.splats.push({ t: now + i * 0.035, team, r: 1.9 + Math.random() * 0.7, p: new THREE.Vector3(C.x + Math.cos(a) * r, C.y + 0.15, C.z + Math.sin(a) * r) }); }
    const fx = G.fx, hi = C.clone(); hi.y += 0.5;
    fx._shell(hi, col, 1.6, 6.4, 0.3, 1.05, 1, 0, 1.0, 0.24, UP, 1); fx._shell(hi, FOAM, 1.0, 4.2, 0.24, 0.8, 1, 0, 3.0, 0.3, UP, 0.7);
    fx._ringRaw(C, UP, FOAM, 9.5, 0.9, 0, 0.9, 1); fx.koSplash(hi, col); fx.explosion(hi, col, 5);
    for (let i = 0; i < 70; i++) { const a = Math.random() * 6.283, o = 2 + Math.random() * 7; w.set(C.x + Math.cos(a) * 2.5, C.y + 0.4, C.z + Math.sin(a) * 2.5); fx.drop(w, new THREE.Vector3(Math.cos(a) * o, 5 + Math.random() * 8, Math.sin(a) * o), i % 3 ? col : FOAM, { size: 0.07 + Math.random() * 0.12, life: 1.8, quiet: true }); }
    G.audio?.play('splat_big', { pos: C, volume: 1, pitch: 0.6 }); G.audio?.play('swim_splash', { pos: C, volume: 1, pitch: 0.7 });
    if (m.local) { const d = m.local.pos.distanceTo(C); G.game?.rig?.addShake(Math.max(0, 0.55 - d * 0.018)); if (d < 14) buzz('HEAVY', 90); }
    for (const a of m.actors) {
      if (!a.alive || a.pos.y > C.y + 4.5) continue;
      const dx = a.pos.x - C.x, dz = a.pos.z - C.z, d = Math.hypot(dx, dz); if (d > ZONE + 0.6) continue;
      a.character._wet = 1;
      if (a.team === team) { a.ink = 100; continue; }
      const f = 1 - d / (ZONE + 0.6);
      if (team >= 0) { const by = m.actors.find((o) => o.team === team && o.isLocal) || m.actors.find((o) => o.team === team); a.damage(60 + 110 * f, by, 'bucket'); }
      if (a.alive && a.buffs) { a.vel.set((dx / (d || 1)) * 10, 7, (dz / (d || 1)) * 10); a.grounded = false; }
    }
  }
  _churn(dt) {   // foam and spray boiling where it lands
    this.ch = (this.ch || 0) + dt; if (this.ch < 0.04) return; this.ch = 0; const C = this._floor().clone();
    for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283, r = 1 + Math.random() * 3.8, o = 2 + Math.random() * 5; w.set(C.x + Math.cos(a) * r, C.y + 0.3, C.z + Math.sin(a) * r * 0.7); G.fx.drop(w, new THREE.Vector3(Math.cos(a) * o, 3 + Math.random() * 6, Math.sin(a) * o), i % 2 ? FOAM : this.col, { size: 0.07 + Math.random() * 0.12, life: 1.1, quiet: true }); if (i < 4) { w.y += 0.5; G.fx.mist(w, new THREE.Vector3(Math.cos(a) * 2.2, 1.6, Math.sin(a) * 2.2), FOAM, 1.5 + Math.random() * 1.2, 0.42); } }
    if ((this.rg = (this.rg || 0) + 1) % 5 === 0) G.fx._ringRaw(C, UP, FOAM, 6 + Math.random() * 3, 0.8, 0, 0.7, 1);
  }
}
export const bucketHere = (mapId) => mapId === 'paraiso';
