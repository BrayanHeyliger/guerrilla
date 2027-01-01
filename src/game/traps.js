// Beach traps and surprise boxes: urchin mine, clam, geyser, soap puddle, and boxes that let out a giant ball, an
// inflatable shark, a spinning octopus or a crab robot. Every device places them the same way (seeded by the stage) and
// only hurts or moves the squidkids it owns, so online needs no extra messages. One merged mesh per thing.
import * as THREE from 'three';
import { G, rng, emit } from '../core/ctx.js';
import { sculpt } from './character-weapons.js';
import { getPlasticMaterial, getInkMaterial } from './character-mats.js';
import { TRAP_MESHES } from './trap-meshes.js';

export const TRAP_KINDS = ['mine', 'clam', 'geyser', 'soap'];
export const BOX_KINDS = ['ball', 'shark', 'octopus', 'crab'];
const WATER = new THREE.Color('#2fb8ff');
const END = { ball: 4, shark: 8, octopus: 6, crab: 11 };
const RESPAWN = { mine: 15, clam: 12, geyser: 3, soap: 0, box: 20 };

// ---- meshes ----------------------------------------------------------------------------------------------------------
// Sculpted pieces (trap-meshes.js) in the weapons' own materials. Parts with their own look: tips (the urchin's lights), film,
// foam and bub (soap), pearl, the clam's lid, and the geyser's column of water.
const GEO = new Map();
const geo = (kind, name = 'body') => {
  const k = kind + ':' + name;
  if (!GEO.has(k)) GEO.set(k, sculpt(TRAP_MESHES[kind], name).build());
  return GEO.get(k);
};
const MATS = {};
const mat = (name) => MATS[name] ||= {
  film: () => new THREE.MeshPhysicalMaterial({ color: '#d4efff', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.5, iridescence: 1, iridescenceIOR: 1.4, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, name: 'wr-soap-film' }),
  bub: bubbleMaterial, jet: jetMaterial, ring: dangerMaterial,
}[name]();
function bubbleMaterial() {
  return new THREE.ShaderMaterial({
    name: 'wr-bubble', transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(position, 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 vN, vV, vP;
      void main(){
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        vec3 film = 0.55 + 0.45 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + f * 1.5 + vP.y * 1.7 + 0.15 * sin(vP.x * 9.0)));
        float gl = smoothstep(0.965, 0.99, dot(normalize(vN), normalize(vec3(-0.4, 0.75, 0.55)))) + 0.5 * smoothstep(0.985, 0.995, dot(normalize(vN), normalize(vec3(0.45, -0.6, 0.6))));
        gl_FragColor = vec4(mix(vec3(0.86, 0.96, 1.0), film, 0.55) + gl, clamp(0.1 + 0.75 * f * f + gl, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
// the geyser's water: streaks that climb the column, foam where it breaks, clear at the edges
function jetMaterial() {
  return new THREE.ShaderMaterial({
    name: 'wr-jet', transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } },
    vertexShader: `uniform float uT; varying vec2 vU; varying vec3 vN, vV;
      void main(){ vU = uv; vec3 p = position; float a = uv.x * 6.283; p.xz *= 1.0 + (0.1 * sin(a * 3.0 + uT * 9.0 - uv.y * 7.0) + 0.06 * sin(a * 5.0 - uT * 13.0)) * smoothstep(0.0, 0.5, uv.y);
        vN = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(p, 1.0); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uT; varying vec2 vU; varying vec3 vN, vV;
      float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      void main(){
        float s = n(vec2(vU.x * 14.0, vU.y * 2.2 - uT * 3.4)) * 0.65 + n(vec2(vU.x * 28.0, vU.y * 5.0 - uT * 5.5)) * 0.35;
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV))), foam = smoothstep(0.52, 0.8, s + vU.y * 0.42);
        vec3 c = mix(vec3(0.1, 0.56, 0.86), vec3(0.45, 0.85, 1.0), s); c = mix(c, vec3(0.96, 1.0, 1.0), foam);
        gl_FragColor = vec4(c, clamp(0.5 + 0.5 * foam + 0.3 * f, 0.0, 0.95) * (1.0 - smoothstep(0.86, 1.0, vU.y + (s - 0.5) * 0.3)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
// the danger circle on the ground (a soft ring that fills while the urchin counts down); uA = strength, uF = fill
function dangerMaterial() {
  return new THREE.ShaderMaterial({
    name: 'wr-danger', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { uA: { value: 0 }, uF: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uA, uF; varying vec2 vP;
      void main(){
        float r = length(vP), e = smoothstep(0.9, 0.94, r) * (1.0 - smoothstep(0.97, 1.0, r)), d = step(0.35, fract(atan(vP.y, vP.x) / 6.283 * 24.0));
        float a = uA * (e * mix(d, 1.0, uF) + 0.28 * (1.0 - smoothstep(uF - 0.03, uF, r)) * step(0.01, uF) + 0.05 * step(r, 0.95));
        gl_FragColor = vec4(mix(vec3(1.0, 0.33, 0.25), vec3(1.0, 0.95, 0.9), e * uF), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
const shadowed = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
/** The piece with everything that moves on it hung from userData (tips, lid, pearl, jet, bubs …). */
export function mesh(kind) {
  const plastic = getPlasticMaterial(null, 'trap_' + kind), g = new THREE.Group(), u = g.userData;
  g.add(shadowed(geo(kind), plastic));
  if (kind === 'mine') {
    u.tips = new THREE.Mesh(geo('mine', 'tips'), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb000', emissiveIntensity: 0.5, roughness: 0.3, name: 'wr-tips' })); g.add(u.tips);
    u.ring = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), mat('ring').clone()); u.ring.position.y = 0.035; u.ring.renderOrder = 2; u.ring.visible = false;
  } else if (kind === 'clam') {   // the lid turns on the hinge behind (0, 0.1, −0.5)
    u.hinge = new THREE.Group(); u.hinge.position.set(0, 0.1, -0.5); const lid = shadowed(geo('clam', 'lid'), plastic); lid.position.set(0, -0.1, 0.5); u.hinge.add(lid); u.hinge.rotation.x = CLAM_OPEN;
    u.pearl = new THREE.Mesh(geo('clam', 'pearl'), new THREE.MeshPhysicalMaterial({ color: '#fff6ec', roughness: 0.16, iridescence: 0.7, iridescenceIOR: 1.5, clearcoat: 1, emissive: '#ffd9b8', emissiveIntensity: 0.12, name: 'wr-pearl' }));
    g.add(u.hinge, u.pearl);
  } else if (kind === 'geyser') {
    g.add(new THREE.Mesh(geo('geyser', 'pool'), plastic));
    u.jet = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.2, 1, 22, 10, true).translate(0, 0.5, 0), mat('jet')); u.jet.position.y = 0.14; u.jet.scale.set(1, 0.3, 1); u.jet.renderOrder = 3; g.add(u.jet);
  } else if (kind === 'soap') {
    const film = new THREE.Mesh(geo('soap', 'film'), mat('film')); film.receiveShadow = true; film.renderOrder = 1; u.bubs = new THREE.Mesh(geo('soap', 'bub'), mat('bub')); u.bubs.renderOrder = 3;
    g.add(film, shadowed(geo('soap', 'foam'), getPlasticMaterial()), u.bubs);
    u.fly = []; for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(BUB ||= new THREE.SphereGeometry(1, 16, 12), mat('bub')); b.renderOrder = 3; u.fly.push(b); g.add(b); }
  } else if (kind === 'box') g.add(shadowed(geo('box', 'mark'), getPlasticMaterial()));
  else if (kind === 'crab') g.add(new THREE.Mesh(geo('crab', 'ink'), getInkMaterial(WATER)));
  return g;
}
let BUB = null;
const CLAM_OPEN = -0.95;

// ---- rules -----------------------------------------------------------------------------------------------------------
const _v = new THREE.Vector3(), _d = new THREE.Vector3();
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const seedOf = (s) => [...String(s)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 17);

export class Traps {
  constructor(match) {
    this.match = match;
    this.items = [];      // fixed traps and boxes
    this.critters = [];   // what came out of the boxes
    this.group = new THREE.Group();
    G.scene.add(this.group);
    this._place();
    for (const k of BOX_KINDS) { geo(k); getPlasticMaterial(null, 'trap_' + k); }   // the surprises are ready before a box opens
  }

  // mirrored pairs on open ground, well away from both bases
  _place() {
    const L = G.level, rand = rng(seedOf(G.game?.mapDef?.id || G.game?.mapDef?.name || 'stage'));
    const pool = (G.nav?.nodes || []).filter((n) => !n.wet && !n.overWater && n.y < 3 && L.spawnPads.every((p) => Math.hypot(n.x - p.x, n.z - p.z) > 13));
    const taken = [];
    const free = (p) => taken.every((q) => flat(p, q) > 5.5);
    const want = ['box', 'mine', 'clam', 'geyser', 'soap', 'mine'];
    let tries = 0;
    for (const kind of want) {
      while (tries++ < 900 && pool.length) {
        const n = pool[(rand() * pool.length) | 0], m = { x: -n.x, z: -n.z };
        const my = L.groundHeight(m.x, m.z, n.y + 0.8);
        if (!(Math.abs(my - n.y) < 0.6) || flat(n, m) < 6 || !free(n) || !free(m)) continue;
        for (const p of [{ x: n.x, y: n.y, z: n.z }, { x: m.x, y: my, z: m.z }]) { taken.push(p); this._add(kind, p); }
        break;
      }
    }
  }

  _add(kind, p) {
    const it = { kind, pos: new THREE.Vector3(p.x, p.y, p.z), cd: 0, arm: -1, t: 0, n: 0, i: this.items.length };
    it.mesh = mesh(kind); it.u = it.mesh.userData;
    it.mesh.position.copy(it.pos);
    this.group.add(it.mesh);
    if (it.u.ring) { it.u.ring.position.add(it.pos); it.u.ring.scale.setScalar(2.8); this.group.add(it.u.ring); }   // (does not shake with the urchin)
    this.items.push(it);
  }

  // squidkids standing on it (any device's), and whether this device may move / hurt one
  _touching(pos, r, skip) {
    return this.match.actors.find((a) => a !== skip && a.alive && !a.superJumpState && Math.abs(a.pos.y - pos.y) < 1.4 && flat(a.pos, pos) < r);
  }
  /** Distance from p to the closest squidkid on its level. */
  _gap(p) { let d = 99; for (const a of this.match.actors) if (a.alive && Math.abs(a.pos.y - p.y) < 1.6) d = Math.min(d, flat(a.pos, p)); return d; }
  _near(a, d = 16) { const l = G.local; return !!l && (a === l || flat(l.pos, a.pos || a) < d); }
  _sound(name, pos, volume = 0.7, pitch) { G.audio?.play?.(name, { pos, volume, pitch }); }

  _burst(pos, radius, damage, owner) {
    _v.copy(pos); _v.y += 0.4;
    G.fx?.explosion(_v, owner ? G.teamColors[owner.team] : WATER, radius);
    this._sound('bomb_explode', pos, 0.6, 1.25);
    emit('shake', { pos: pos.clone(), amount: 0.35 });
    for (const a of this.match.actors) {
      if (!a.alive || a.remote || (owner && a.team === owner.team) || flat(a.pos, pos) > radius || Math.abs(a.pos.y - pos.y) > 2) continue;
      a.damage(damage, owner && owner !== a ? owner : null, 'trap');
    }
  }

  update(dt) {
    if (this.match.state !== 'playing') return;
    for (const it of this.items) this._item(it, dt);
    for (let i = this.critters.length - 1; i >= 0; i--) {
      const c = this.critters[i];
      c.t += dt;
      if (this._critter(c, dt)) {
        if (c.kind !== 'shark') { _v.copy(c.mesh.position); _v.y += 0.4; G.fx?.burst?.(_v, _d.set(0, 1, 0), c.owner.color, { count: 20, speed: 5, size: 0.09, paint: false }); this._sound('splat_big', c.pos, 0.4, 1.5); }   // pops into water
        this.group.remove(c.mesh); this.critters.splice(i, 1); continue;
      }
      const k = Math.min(1, c.t / 0.4), b = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, left = END[c.kind] - c.t, sh = left < 0.9 ? 0.06 * Math.sin(c.t * 50) : 0;   // springs out of the box; shakes before it goes
      c.mesh.scale.set(b * (1 + sh), b * (1 - sh), b * (1 + sh));
    }
  }

  _item(it, dt) {
    it.t += dt;
    if (it.cd > 0) {
      it.cd -= dt;
      if (it.cd <= 0) { it.mesh.visible = true; it.arm = -1; it.pop = 0.35; }
    }
    if (it.pop > 0) { it.pop -= dt; const k = 1 - Math.max(0, it.pop) / 0.35; it.mesh.scale.setScalar(Math.max(0.01, 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2)); }   // back with a little bounce
    const u = it.u, near = this._gap(it.pos), T = it.t;
    switch (it.kind) {
      case 'mine': {
        // the warning: its lights breathe; someone close makes it tremble and draws the splash circle; armed, it swells,
        // flashes and the circle fills until it goes off
        const armed = it.arm >= 0 && !(it.cd > 0), close = it.cd > 0 ? 0 : Math.max(0, Math.min(1, (5 - near) / 2.6)), m = u.tips.material, ring = u.ring.material.uniforms;
        const fl = armed ? (Math.sin(T * 55) > 0 ? 1 : 0) : 0.5 + 0.5 * Math.sin(T * (2.4 + 9 * close));
        m.emissive.set(armed ? '#ff3a24' : '#ffb000'); m.emissiveIntensity = armed ? 0.6 + 3.4 * fl : 0.25 + (0.5 + 1.3 * close) * fl;
        ring.uA.value = armed ? 0.95 : close * (0.3 + 0.25 * fl); ring.uF.value = armed ? 1 - it.arm / 0.45 : 0; u.ring.visible = ring.uA.value > 0.01;
        it.mesh.rotation.z = (armed ? 0.1 : 0.035 * close) * Math.sin(T * 47); it.mesh.rotation.x = (armed ? 0.08 : 0.03 * close) * Math.sin(T * 39 + 1);
        if (it.cd > 0) return;
        if (it.arm < 0) { if (!(it.pop > 0)) it.mesh.scale.setScalar(1 + 0.02 * Math.sin(it.t * 3)); if (this._touching(it.pos, 1.7)) { it.arm = 0.45; this._sound('ui_toggle', it.pos, 0.8, 1.6); } return; }
        it.arm -= dt;
        it.mesh.scale.setScalar(1.08 + 0.3 * (1 - it.arm / 0.45) + 0.05 * Math.sin(it.t * 40));
        if (it.arm <= 0) { this._burst(it.pos, 2.8, 70, null); it.mesh.visible = false; u.ring.visible = false; it.cd = RESPAWN.mine; it.arm = -1; it.mesh.scale.setScalar(1); }
        break;
      }
      case 'clam': {
        // the warning: with someone close the lid quivers and opens wider and the pearl lights up
        const shut = it.cd > RESPAWN.clam - 2, close = it.cd > 0 ? 0 : Math.max(0, Math.min(1, (3.4 - near) / 1.8));
        u.hinge.rotation.x += ((shut ? -0.1 : CLAM_OPEN - 0.16 * close + 0.03 * Math.sin(T * 1.7)) - u.hinge.rotation.x) * Math.min(1, dt * (shut ? 22 : 7));
        u.hinge.rotation.z = 0.035 * close * Math.sin(T * 44); u.pearl.visible = !shut;
        u.pearl.material.emissiveIntensity = 0.12 + close * (0.55 + 0.35 * Math.sin(T * 14));
        if (it.cd > 0) return;
        const a = this._touching(it.pos, 0.95);
        if (!a || a.pos.y > it.pos.y + 0.5) return;   // it bites feet: jump (or fly) over it and it can't reach you
        it.cd = RESPAWN.clam;
        this._sound('splat_big', it.pos, 0.6, 0.7);
        if (!a.remote) { a.trapT = 2; a.pos.x = it.pos.x; a.pos.z = it.pos.z; a.vel.set(0, 0, 0); if (a === G.local) G.hud?.jumpNote('The clam got you!'); }
        break;
      }
      case 'geyser': {
        // the warning: the spout boils and spits higher as someone walks up
        const on = it.cd > RESPAWN.geyser - 0.8, close = it.cd > 0 ? 0 : Math.max(0, Math.min(1, (3.6 - near) / 2));
        const up = on ? 3.4 : 0.26 + 0.07 * Math.sin(T * 9) + close * (0.34 + 0.2 * Math.sin(T * 23));
        u.jet.scale.y += (up - u.jet.scale.y) * Math.min(1, dt * 12); const wd = on ? 1.25 : 0.95 + 0.2 * close; u.jet.scale.x = u.jet.scale.z += (wd - u.jet.scale.x) * Math.min(1, dt * 10);
        mat('jet').uniforms.uT.value = (performance.now() / 1000) % 600;
        if ((on || close > 0.3) && this._near(it, 24) && (it.spit = (it.spit || 0) - dt) <= 0) { it.spit = on ? 0.07 : 0.22; _v.copy(it.pos); _v.y += 0.14 + u.jet.scale.y * 0.9; G.fx?.burst?.(_v, _d.set(0, 1, 0), WATER, { count: on ? 7 : 3, speed: on ? 4.5 : 2, size: 0.06, paint: false }); }
        if (it.cd > 0) return;
        const a = this._touching(it.pos, 0.9);
        if (!a) return;
        it.cd = RESPAWN.geyser;
        this._sound('swim_splash', it.pos, 0.9, 0.8);
        _v.copy(it.pos); _v.y += 0.4; G.fx?.burst?.(_v, _d.set(0, 1, 0), WATER, { count: 22, speed: 8, size: 0.1, paint: false });
        if (!a.remote) { a.vel.y = 15; a.grounded = false; a.coyote = 0; a.character.trigger('jump'); }
        break;
      }
      case 'soap': {
        for (let i = 0; i < u.fly.length; i++) {   // bubbles that leave the foam and rise
          const k = (T * (0.16 + i * 0.025) + i * 0.37) % 1, a = i * 2.4 + Math.floor(T * (0.16 + i * 0.025) + i * 0.37) * 1.7, r = 0.55 + 0.2 * i;
          const b = u.fly[i]; b.position.set(Math.sin(a) * r + 0.12 * Math.sin(T * 1.7 + i), 0.1 + k * 1.5, Math.cos(a) * r); b.scale.setScalar((0.05 + 0.018 * i) * Math.min(1, k * 6) * (k > 0.95 ? 0.001 : 1));
        }
        for (const a of this.match.actors) if (!a.remote && a.alive && a.grounded && Math.abs(a.pos.y - it.pos.y) < 0.6 && flat(a.pos, it.pos) < 1.75) a.slipT = 0.35;
        break;
      }
      case 'box': {
        if (it.cd > 0) return;
        it.mesh.position.y = it.pos.y + 0.12 + 0.08 * Math.sin(it.t * 2.6);
        it.mesh.rotation.y += dt * 0.9; { const c = Math.max(0, Math.min(1, (3.4 - near) / 2)); it.mesh.rotation.z = 0.07 * c * Math.sin(T * 31); if (!(it.pop > 0)) it.mesh.scale.setScalar(1 + 0.04 * c * Math.sin(T * 17)); }   // rattles when someone comes close
        const a = this._touching(it.pos, 1.05);
        if (!a) return;
        it.cd = RESPAWN.box; it.mesh.visible = false;
        // both boxes of a pair hold the same surprise; it changes each time
        this._open(BOX_KINDS[(seedOf(G.game?.mapDef?.name || '') + (it.i >> 1) + it.n++) % BOX_KINDS.length], it.pos, a);
        break;
      }
      default: break;
    }
  }

  _open(kind, pos, owner) {
    const c = { kind, owner, t: 0, cool: 0.6, pos: pos.clone(), yaw: owner.aimYaw ?? owner.yaw ?? 0, hit: new Set(), mesh: mesh(kind) };
    c.mesh.position.copy(c.pos);
    this.group.add(c.mesh);
    this.critters.push(c);
    _v.copy(pos); _v.y += 0.6;
    G.fx?.burst?.(_v, _d.set(0, 1, 0), owner.color, { count: 24, speed: 6, size: 0.1, paint: false });
    this._sound('splat_big', pos, 0.8, 1.3);
    if (owner === G.local) G.hud?.jumpNote({ ball: 'Giant ball!', shark: 'Inflatable shark!', octopus: 'Spinning octopus!', crab: 'Crab robot!' }[kind]);
  }

  _rival(c, range = 99) {
    let best = null, bd = range;
    for (const a of this.match.actors) { if (!a.alive || a.team === c.owner.team) continue; const d = flat(a.pos, c.pos); if (d < bd) { bd = d; best = a; } }
    return best;
  }
  _step(c, speed, dt) {
    const x = c.pos.x + Math.sin(c.yaw) * speed * dt, z = c.pos.z + Math.cos(c.yaw) * speed * dt;
    const y = G.level.groundHeight(x, z, c.pos.y + 0.9);
    if (y === -Infinity) return false;
    c.pos.set(x, c.pos.y + (y - c.pos.y) * Math.min(1, dt * 10), z);
    return true;
  }
  _turnTo(c, p, rate, dt) {
    const want = Math.atan2(p.x - c.pos.x, p.z - c.pos.z);
    const d = Math.atan2(Math.sin(want - c.yaw), Math.cos(want - c.yaw));
    c.yaw += Math.max(-rate * dt, Math.min(rate * dt, d));
  }
  _shoot(c, dir, height, damage) {
    _v.set(c.pos.x, c.pos.y + height, c.pos.z).addScaledVector(dir, 0.8);
    G.projectiles?.fireCustom(c.owner, _v, dir, { type: 'shot', speed: 20, damage, range: 10, straight: 0.3, radius: 0.55, size: 0.13, weaponId: 'trap' });
  }

  // returns true once the thing is gone
  _critter(c, dt) {
    const m = c.mesh;
    switch (c.kind) {
      case 'ball': {
        if (!this._step(c, 9, dt)) c.yaw += Math.PI * 0.73;   // bounce off the edge of the stage
        m.position.set(c.pos.x, c.pos.y + 0.95 + Math.abs(Math.sin(c.t * 7)) * 0.25, c.pos.z);
        m.rotation.set(c.t * 9, c.yaw, 0, 'YXZ');
        for (const a of this.match.actors) {
          if (!a.alive || a.team === c.owner.team || c.hit.has(a) || flat(a.pos, c.pos) > 1.5 || Math.abs(a.pos.y - c.pos.y) > 2) continue;
          c.hit.add(a);
          this._sound('splat_big', a.pos, 0.6);
          if (!a.remote) { a.vel.y = 8; a.grounded = false; a.damage(80, c.owner !== a ? c.owner : null, 'trap'); }
        }
        if ((c.cool -= dt) <= 0) { c.cool = 0.12; G.paint?.splat(_v.copy(c.pos).setY(c.pos.y + 0.3), 0.8, c.owner.team, { seed: Math.random() }); }
        return c.t > 4;
      }
      case 'shark': {
        const a = this._rival(c);
        if (a) this._turnTo(c, a.pos, 3.2, dt);
        this._step(c, 5.6, dt);
        m.position.set(c.pos.x, c.pos.y + 0.75 + Math.sin(c.t * 8) * 0.12, c.pos.z);
        m.rotation.set(0, c.yaw + Math.sin(c.t * 10) * 0.16, 0);
        if ((a && flat(a.pos, c.pos) < 1.2) || c.t > 8) { this._burst(c.pos, 2.4, 75, c.owner); return true; }
        return false;
      }
      case 'octopus': {
        m.position.copy(c.pos); m.rotation.y = c.t * 5;
        if ((c.cool -= dt) <= 0) {
          c.cool = 0.11;
          for (const off of [0, Math.PI]) this._shoot(c, _d.set(Math.sin(c.t * 5 + off), 0.06, Math.cos(c.t * 5 + off)).normalize(), 0.7, 16);
          if (this._near(c, 20)) this._sound('shoot_blaster', c.pos, 0.2, 1.5);
        }
        return c.t > 6;
      }
      case 'crab': {
        const a = this._rival(c, 30);
        if (a) this._turnTo(c, a.pos, 2.4, dt);
        if (!a || flat(a.pos, c.pos) > 4) { if (!this._step(c, 2.6, dt)) c.yaw += Math.PI * 0.8; }
        m.position.set(c.pos.x, c.pos.y + Math.abs(Math.sin(c.t * 9)) * 0.07, c.pos.z);
        m.rotation.set(0, c.yaw, Math.sin(c.t * 9) * 0.06);
        if ((c.cool -= dt) <= 0 && a && flat(a.pos, c.pos) < 10) {
          c.cool = 0.45;
          this._shoot(c, _d.set(a.pos.x - c.pos.x, a.pos.y - c.pos.y + 0.2, a.pos.z - c.pos.z).normalize(), 0.72, 24);
        }
        return c.t > 11;
      }
      default: return true;
    }
  }

  dispose() {
    G.scene.remove(this.group);
    for (const it of this.items) for (const o of [it.u.tips, it.u.ring, it.u.pearl]) o?.material.dispose();
    this.items.length = this.critters.length = 0;
  }
}
