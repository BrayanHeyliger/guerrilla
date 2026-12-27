// Beach traps and surprise boxes: urchin mine, clam, geyser, soap puddle, and boxes that let out a giant ball, an
// inflatable shark, a spinning octopus or a crab robot. Every device places them the same way (seeded by the stage) and
// only hurts or moves the squidkids it owns, so online needs no extra messages. One merged mesh per thing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, rng, emit } from '../core/ctx.js';

export const TRAP_KINDS = ['mine', 'clam', 'geyser', 'soap'];
export const BOX_KINDS = ['ball', 'shark', 'octopus', 'crab'];
const WATER = new THREE.Color('#2fb8ff');
const RESPAWN = { mine: 15, clam: 12, geyser: 3, soap: 0, box: 20 };

// ---- meshes ----------------------------------------------------------------------------------------------------------
const col = new THREE.Color();
function part(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.scale(sx, sy, sz);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  col.set(color);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
const ball = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
const cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
const cyl = (a, b, h, s = 20) => new THREE.CylinderGeometry(a, b, h, s);
const eyes = (out, y, z, s = 0.11) => { for (const x of [-1, 1]) out.push(part(ball(s), '#ffffff', x * s * 1.25, y, z), part(ball(s * 0.5), '#111418', x * s * 1.25, y, z + s * 0.78)); return out; };

const SHAPES = {
  mine() {
    const out = [part(ball(0.34), '#4a2480', 0, 0.34, 0), part(new THREE.TorusGeometry(0.5, 0.035, 6, 32), '#ff5d5d', 0, 0.06, 0, 1, 1, 1, Math.PI / 2)];
    for (let i = 0; i < 22; i++) {
      const y = 1 - (i / 21) * 1.5, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).normalize();
      if (d.z > 0.75 && d.y < 0.5) continue;   // leave the face clear
      const g = cone(0.055, 0.22, 6), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      g.applyQuaternion(q);
      out.push(part(g, '#6b3fb0', d.x * 0.42, 0.34 + d.y * 0.42, d.z * 0.42), part(ball(0.035, 6, 5), '#ffd23f', d.x * 0.54, 0.34 + d.y * 0.54, d.z * 0.54));
    }
    return eyes(out, 0.4, 0.3);
  },
  clamBase() {
    const out = [part(ball(0.11), '#ffffff', 0, 0.2, 0)];
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; out.push(part(ball(0.17, 10, 8), i % 2 ? '#ff7fb2' : '#ffb3d1', Math.sin(a) * 0.42, 0.09, Math.cos(a) * 0.42, 0.75, 0.55, 1.6, 0, a)); }
    return out;
  },
  geyser() {
    const out = [part(cyl(0.5, 0.72, 0.14), '#e8c47a', 0, 0.07, 0), part(new THREE.TorusGeometry(0.4, 0.09, 8, 28), '#f3d493', 0, 0.15, 0, 1, 1, 1, Math.PI / 2), part(cyl(0.32, 0.32, 0.04), '#1f8fe0', 0, 0.15, 0)];
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; out.push(part(ball(0.07, 8, 6), '#c99a4e', Math.sin(a) * 0.62, 0.1, Math.cos(a) * 0.62)); }
    return out;
  },
  jet() {
    const out = [part(cyl(0.16, 0.24, 1, 12), '#3fc4ff', 0, 0.5, 0)];
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; out.push(part(ball(0.11, 8, 6), '#bdeeff', Math.sin(a) * 0.3, 0.98 + (i % 3) * 0.07, Math.cos(a) * 0.3)); }
    out.push(part(ball(0.2, 10, 8), '#e8faff', 0, 1.05, 0));
    return out;
  },
  soap() {
    const out = [part(cyl(1.7, 1.8, 0.03, 36), '#cdeeff', 0, 0.02, 0)];
    const r = rng(7);
    for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 1.45, s = 0.07 + r() * 0.13; out.push(part(ball(s, 8, 6), i % 3 ? '#ffffff' : '#a9dcff', Math.sin(a) * d, 0.05 + s * 0.5, Math.cos(a) * d)); }
    out.push(part(new THREE.BoxGeometry(0.62, 0.22, 0.36), '#ff9ac2', 0, 0.2, 0, 1, 1, 1, 0, 0.5));
    return eyes(out, 0.35, 0.16, 0.08);
  },
  box() {
    const out = [part(new THREE.BoxGeometry(0.8, 0.8, 0.8), '#1d2a55', 0, 0.4, 0)];
    for (const [x, z, w, d, c] of [[0, 0.41, 0.58, 0.02, '#35d6c4'], [0, -0.41, 0.58, 0.02, '#35d6c4'], [0.41, 0, 0.02, 0.58, '#ffd23f'], [-0.41, 0, 0.02, 0.58, '#ffd23f']]) {
      out.push(part(new THREE.BoxGeometry(w, 0.58, d), c, x, 0.4, z));
      for (const [dx, dy, s] of [[-0.09, 0.56, 0.07], [0.02, 0.6, 0.07], [0.1, 0.52, 0.07], [0.02, 0.42, 0.07], [0, 0.22, 0.08]]) {   // a "?" of dots
        const front = w > d;
        out.push(part(ball(s, 8, 6), '#ffffff', x + (front ? dx : Math.sign(x) * 0.02), dy, z + (front ? Math.sign(z) * 0.02 : dx)));
      }
    }
    return out;
  },
  ball() {
    const out = [], c = ['#ff4d55', '#ffffff', '#2f8fff', '#ffffff', '#ffc93c', '#ffffff'];
    for (let i = 0; i < 6; i++) out.push(part(new THREE.SphereGeometry(0.95, 8, 16, (i / 6) * Math.PI * 2, Math.PI / 3), c[i]));
    return out;
  },
  shark() {
    const out = [part(ball(0.5, 18, 14), '#2f86e0', 0, 0, 0, 0.85, 0.8, 1.7), part(ball(0.46, 16, 12), '#f4fbff', 0, -0.12, 0.08, 0.82, 0.62, 1.62),
      part(cone(0.24, 0.5), '#2f86e0', 0, 0.55, -0.05, 0.4, 1, 1, -0.45), part(cone(0.3, 0.55), '#2f86e0', 0, 0.12, -1.02, 0.3, 1, 1, -1.0), part(cone(0.22, 0.45), '#2f86e0', 0, -0.2, -0.96, 0.3, 1, 1, -2.2)];
    for (const s of [-1, 1]) out.push(part(cone(0.2, 0.55), '#2f86e0', s * 0.52, -0.14, 0.1, 1, 1, 0.3, 0, 0, -s * 1.9), part(ball(0.11), '#ffffff', s * 0.3, 0.13, 0.62), part(ball(0.055), '#111418', s * 0.34, 0.13, 0.71));
    for (let i = -2; i <= 2; i++) out.push(part(cone(0.045, 0.11, 5), '#ffffff', i * 0.11, -0.2, 0.78 - Math.abs(i) * 0.05, 1, 1, 1, Math.PI));
    return out;
  },
  octopus() {
    const out = [part(ball(0.46, 18, 14), '#a455e0', 0, 0.62, 0, 1, 1.1, 1)];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      for (let k = 0; k < 4; k++) { const d = 0.38 + k * 0.2; out.push(part(ball(0.15 - k * 0.022, 8, 6), k === 3 ? '#ffd23f' : '#b76ae8', Math.sin(a) * d, 0.3 - k * 0.05 + (k === 3 ? 0.1 : 0), Math.cos(a) * d)); }
    }
    return eyes(out, 0.68, 0.38, 0.13);
  },
  crab() {
    const out = [part(ball(0.48, 18, 12), '#ff5a45', 0, 0.52, 0, 1.25, 0.7, 0.9), part(new THREE.BoxGeometry(0.5, 0.1, 0.1), '#26324a', 0, 0.44, 0.43)];
    for (const s of [-1, 1]) {
      out.push(part(cyl(0.035, 0.035, 0.3, 8), '#9aa7bd', s * 0.18, 0.92, 0.12), part(ball(0.13), '#ffffff', s * 0.18, 1.1, 0.12), part(ball(0.065), '#111418', s * 0.18, 1.1, 0.23));
      out.push(part(ball(0.22), '#ff5a45', s * 0.78, 0.72, 0.2, 1, 1.15, 1), part(cyl(0.08, 0.1, 0.22, 12), '#26324a', s * 0.78, 0.72, 0.43, 1, 1, 1, Math.PI / 2));
      for (let k = 0; k < 3; k++) out.push(part(cyl(0.045, 0.045, 0.55, 8), '#9aa7bd', s * 0.7, 0.24, -0.25 + k * 0.24, 1, 1, 1, 0, 0, s * 0.75));
    }
    return out;
  },
};
let MAT = null;
const GEO = new Map();
function mesh(name) {
  if (!GEO.has(name)) GEO.set(name, mergeGeometries(SHAPES[name]()));
  MAT ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05 });
  const m = new THREE.Mesh(GEO.get(name), MAT);
  m.castShadow = true;
  return m;
}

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
    it.mesh = mesh(kind === 'clam' ? 'clamBase' : kind);
    it.mesh.position.copy(it.pos);
    this.group.add(it.mesh);
    if (kind === 'clam') {   // the lid is the same shell, flipped open behind
      it.lid = mesh('clamBase'); it.hinge = new THREE.Group(); it.hinge.position.set(0, 0.1, -0.5); it.lid.position.set(0, -0.1, 0.5);
      it.lid.scale.y = -1; it.hinge.add(it.lid); it.mesh.add(it.hinge); it.hinge.rotation.x = -1.2;
    }
    if (kind === 'geyser') { it.jet = mesh('jet'); it.mesh.add(it.jet); }
    this.items.push(it);
  }

  // squidkids standing on it (any device's), and whether this device may move / hurt one
  _touching(pos, r, skip) {
    return this.match.actors.find((a) => a !== skip && a.alive && !a.superJumpState && Math.abs(a.pos.y - pos.y) < 1.4 && flat(a.pos, pos) < r);
  }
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
      if (this._critter(c, dt)) { this.group.remove(c.mesh); this.critters.splice(i, 1); }
    }
  }

  _item(it, dt) {
    it.t += dt;
    if (it.cd > 0) {
      it.cd -= dt;
      if (it.cd <= 0) { it.mesh.visible = true; it.arm = -1; if (it.hinge) it.hinge.rotation.x = -1.2; }
    }
    switch (it.kind) {
      case 'mine': {
        if (it.cd > 0) return;
        if (it.arm < 0) { it.mesh.scale.setScalar(1 + 0.03 * Math.sin(it.t * 3)); if (this._touching(it.pos, 1.7)) { it.arm = 0.45; this._sound('ui_toggle', it.pos, 0.8, 1.6); } return; }
        it.arm -= dt;
        it.mesh.scale.setScalar(1.2 + 0.2 * Math.sin(it.t * 40));
        if (it.arm <= 0) { this._burst(it.pos, 2.8, 70, null); it.mesh.visible = false; it.cd = RESPAWN.mine; it.arm = -1; it.mesh.scale.setScalar(1); }
        break;
      }
      case 'clam': {
        if (it.cd > 0) { it.hinge.rotation.x += ((it.cd > RESPAWN.clam - 2 ? -0.12 : -1.2) - it.hinge.rotation.x) * Math.min(1, dt * 14); return; }
        const a = this._touching(it.pos, 0.95);
        if (!a) return;
        it.cd = RESPAWN.clam;
        this._sound('splat_big', it.pos, 0.6, 0.7);
        if (!a.remote) { a.trapT = 2; a.pos.x = it.pos.x; a.pos.z = it.pos.z; a.vel.set(0, 0, 0); if (a === G.local) G.hud?.jumpNote('The clam got you!'); }
        break;
      }
      case 'geyser': {
        const up = it.cd > RESPAWN.geyser - 0.8 ? 3.2 : 0.3 + 0.08 * Math.sin(it.t * 9);
        it.jet.scale.y += (up - it.jet.scale.y) * Math.min(1, dt * 12);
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
        for (const a of this.match.actors) if (!a.remote && a.alive && a.grounded && Math.abs(a.pos.y - it.pos.y) < 0.6 && flat(a.pos, it.pos) < 1.75) a.slipT = 0.35;
        break;
      }
      case 'box': {
        if (it.cd > 0) return;
        it.mesh.position.y = it.pos.y + 0.12 + 0.08 * Math.sin(it.t * 2.6);
        it.mesh.rotation.y += dt * 0.9;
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
    this.items.length = this.critters.length = 0;
  }
}
