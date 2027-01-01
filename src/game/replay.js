// Final replay: the soaking that closed the match, seen again in slow motion from a camera beside the action.
// Kids are not re-simulated: while a match runs, the pose of everything on screen is sampled 30 times a second into a
// short ring (plain numbers). Water shots are sampled too, and every splash effect is remembered as the call that made
// it, so slow motion replays the effect itself instead of a stretched recording. Offline only; a tap skips it.
// Memory: poses are 16-bit numbers, samples are recycled, and it only records during the last LATE seconds of a match;
// everything is let go as soon as the clip has been shown.
import * as THREE from 'three';
import { G, on, clamp } from '../core/ctx.js';
import { Hit } from './physics.js';
import { ES } from '../ui/i18n.js';

const HZ = 30, PRE = 1.5, POST = 0.95, KEEP = Math.ceil((PRE + POST + 0.3) * HZ), LATE = 20, W = 11, UP = 4000, UQ = 32767, US = 8000, SH = 7;
const i16 = (v) => (v > 32767 ? 32767 : v < -32767 ? -32767 : Math.round(v));   // local offsets reach ±8 m (0.25 mm steps), scales ±4
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _hit = new Hit();
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const copyArg = (a) => (a?.isVector3 || a?.isColor ? a.clone() : a);

export class Replay {
  constructor(game) {
    this.game = game; this.ring = []; this.fxLog = []; this.acc = 0; this.clip = null; this.pending = null; this.seen = new Map(); this.lists = []; this.on = false; this.depth = 0;
    this.offs = [on('splatted', (e) => this._ko(e)), on('match:state', ({ state, match }) => { if (match?.attract || (match === game.match && (state === 'intro' || state === 'init'))) this.reset(); })];
    this._tapFx();
  }
  reset() { this.ring.length = 0; this.fxLog.length = 0; this.clip = this.pending = null; this.seen = new Map(); this.lists = []; }
  live() {
    const m = this.game.match;
    return !!(m && !m.attract && !m.practice && !m.boss && m.mode !== 'boss' && !G.netm && !m.paused && (m.state === 'finish' || (m.state === 'playing' && (m.time < LATE || m.mode === 'tide'))));   // (a tide match can end at any moment)
  }

  // remember the splash effects (outermost call only: an effect that calls another is logged once)
  _tapFx() {
    const fx = G.fx, self = this;
    if (!fx || fx._tapped) return; fx._tapped = true;
    for (const k of Object.getOwnPropertyNames(Object.getPrototypeOf(fx))) {
      if (k[0] === '_' || ['constructor', 'update', 'clear', 'setLighting', 'setCollider', 'stats', 'triangles', 'dispose', 'mark', 'pillar', 'laserDot'].includes(k) || typeof fx[k] !== 'function') continue;
      const f = fx[k];
      fx[k] = function (...a) {
        if (self.depth === 0 && !self.on && self.live()) self.fxLog.push({ t: G.time, k, a: a.map(copyArg) });
        self.depth++; try { return f.apply(fx, a); } finally { self.depth--; }
      };
    }
  }

  _ko({ victim, attacker }) {
    if (!this.live() || !attacker || attacker === victim || this.game.match.state !== 'playing') return;
    const m = this.game.match, near = Math.min(m.time, 99);
    // the last soaking wins, but one of yours in the final ten seconds is kept over a later one by somebody else
    const mine = attacker.isLocal && near < 10;
    if (this.clip?.mine && !mine) return;
    this.pending = { t: G.time, victim, attacker, mine, name: attacker.name, vname: victim.name, color: G.teamHex[attacker.team], vp: victim.pos.clone(), ap: attacker.pos.clone() };
  }

  // one sample of the whole cast, after the frame has posed everybody
  record(dt) {
    if (this.on || !this.live()) return;
    this.acc += dt;
    if (this.acc >= 1 / HZ || !this.ring.length) {
      this.acc = 0;
      const S = (this.ring.length >= KEEP ? this.ring.shift() : null) || { kids: [], shots: [], sd: new Float32Array(SH * 24) };
      S.t = G.time;
      for (let i = 0; i < G.actors.length; i++) {
        const a = G.actors[i], K = S.kids[i] || (S.kids[i] = { o: null, d: null, x: 0, y: 0, z: 0 });
        // the list of a kid's objects is shared by every sample until something is added or removed (a new weapon piece)
        let o = this.lists[i], n = 0, same = !!o; a.character.root.traverse((x) => { if (same && o[n] !== x) same = false; n++; });
        if (!same || o.length !== n) { o = []; a.character.root.traverse((x) => o.push(x)); this.lists[i] = o; }
        K.o = o;
        if (!K.d || K.d.length < n * W) K.d = new Int16Array(n * W + 110);
        const d = K.d, R = o[0].position; K.x = R.x; K.y = R.y; K.z = R.z;
        for (let j = 0, p = 0; j < n; j++, p += W) {
          const x = o[j], P = x.position, Q = x.quaternion, C = x.scale;
          if (j) { d[p] = i16(P.x * UP); d[p + 1] = i16(P.y * UP); d[p + 2] = i16(P.z * UP); }
          d[p + 3] = i16(Q.x * UQ); d[p + 4] = i16(Q.y * UQ); d[p + 5] = i16(Q.z * UQ); d[p + 6] = i16(Q.w * UQ); d[p + 7] = i16(C.x * US); d[p + 8] = i16(C.y * US); d[p + 9] = i16(C.z * US);
          d[p + 10] = x.isSkinnedMesh || x.userData.iwMat ? 2 : x.visible ? 1 : 0;   // detail tiers pick their own meshes
        }
        K.wet = a.character._wet || 0; K.hurt = a.character.hurt || 0;
      }
      // shots in the air: where each one is now, beside one copy of its looks kept for as long as it flies
      const L = G.projectiles.list; S.shots.length = 0; if (S.sd.length < L.length * SH) S.sd = new Float32Array(L.length * SH * 2);
      L.forEach((p, i) => {
        let c = this.seen.get(p); if (!c || c.x !== p.start.x || c.z !== p.start.z || p.age < c.age) { c = { x: p.start.x, z: p.start.z, copy: { ...p, pos: new THREE.Vector3(), vel: new THREE.Vector3(), start: p.start.clone() } }; this.seen.set(p, c); } c.age = p.age; c.t = G.time;   // (shots are pooled: same object, new start = new shot)
        S.shots.push(c); S.sd.set([p.pos.x, p.pos.y, p.pos.z, p.vel.x, p.vel.y, p.vel.z, p.age], i * SH);
      });
      for (const [k, c] of this.seen) if (c.t < G.time - 0.2) this.seen.delete(k);
      this.ring.push(S);
      while (this.fxLog.length && this.fxLog[0].t < G.time - PRE - POST - 0.4) this.fxLog.shift();
    }
    const c = this.pending;
    if (c && G.time >= c.t + POST) this._cut(c);
  }
  _cut(c) {
    this.pending = null;
    const s = this.ring.filter((x) => x.t >= c.t - PRE - 0.05);
    if (s.length < 20) return;
    this.clip = { ...c, s, fx: this.fxLog.filter((e) => e.t >= s[0].t) };
    this.ring.length = 0; this.seen = new Map();
  }

  ready() { if (this.pending) this._cut(this.pending); return !!(this.clip && !G.netm); }

  // ---- playback
  play() {
    const c = this.clip, g = this.game;
    return new Promise((res) => {
      this.ring.length = 0; this.on = true; this.t = c.s[0].t; this.i = 0; this.fi = 0; this.wall = 0; this.rate = 1; this.res = res; this.end = Math.min(c.s[c.s.length - 1].t, c.t + POST);
      this.back = G.time; G.time = this.t;
      g.match.replaying = true;
      g.screenfx?.reset?.();
      G.fx.clear(); G.projectiles.list.length = 0; G.projectiles.clear(); g._clearDeathMarks?.();
      for (const a of G.actors) a.character.setVisible(true);
      this._camera(c);
      g.rig.mode = 'replay'; g.rig.replay = this; g.rig.blend && (g.rig.blend.active = false);
      g.hud?.setVisible(false);
      const el = (this.el = document.createElement('div')); el.className = 'wr-replay';
      const you = c.attacker.isLocal, me = c.victim.isLocal;
      const T = ES ? ['REPETICIÓN', you ? 'Empapaste a' : me ? 'te empapó' : 'empapó a', 'Toca para saltar'] : ['REPLAY', you ? 'You soaked' : me ? 'soaked you' : 'soaked', 'Tap to skip'];
      document.documentElement.classList.add('is-replay');
      const b = document.createElement('div'); b.className = 'wr-replay__tag'; b.innerHTML = '<i></i>'; b.append(T[0]);
      const n = document.createElement('div'); n.className = 'wr-replay__who'; const w1 = document.createElement('b'), w2 = document.createElement('b'); w1.textContent = c.name; w2.textContent = c.vname; (you ? w2 : w1).style.color = `color-mix(in srgb, ${you ? G.teamHex[c.victim.team] : c.color} 45%, #fff)`; n.append(...(you ? [T[1] + ' ', w2] : me ? [w1, ' ' + T[1]] : [w1, ' ' + T[1] + ' ', w2]));
      const k = document.createElement('div'); k.className = 'wr-replay__skip'; k.textContent = T[2];
      el.append(b, n, k); document.getElementById('ui-root').appendChild(el);
      this.skip = (e) => { if (this.wall > 0.4) { e?.stopPropagation?.(); this.stop(); } };
      window.addEventListener('pointerdown', this.skip, true); window.addEventListener('keydown', this.skip, true);
      G.audio?.play?.('ready', { volume: 0.5 });
    });
  }
  stop() {
    if (!this.on) return;
    this.on = false; window.removeEventListener('pointerdown', this.skip, true); window.removeEventListener('keydown', this.skip, true);
    this.el?.remove(); this.el = null; document.documentElement.classList.remove('is-replay'); G.time = this.back;
    const m = this.game.match; if (m) m.replaying = false;
    G.projectiles.list.length = 0; G.fx.clear();
    for (const a of G.actors) { a.character.setVisible(a.alive); a.character.feetValid = false; }
    this.game.rig.replay = null; this.reset(); this.res?.();
  }

  // the side with the clearest view of both kids, a little above the water line
  _camera(c) {
    const dx = c.vp.x - c.ap.x, dz = c.vp.z - c.ap.z, L = Math.hypot(dx, dz) || 1, base = Math.atan2(dx / L, dz / L);
    let best = null;
    for (const off of [1.05, -1.05, 1.5, -1.5, 0.65, -0.65, 2.1, -2.1, 2.7]) for (const r of [3.2, 2.7, 2.2]) {
      const a = base + Math.PI - off; let sc = -Math.abs(Math.abs(off) - 1.05) * 0.8 + r * 0.25;
      for (const sweep of [-0.3, 0, 0.3]) {
        _v.set(c.vp.x + Math.sin(a + sweep) * r, c.vp.y + 1.5, c.vp.z + Math.cos(a + sweep) * r);
        _v2.set(c.vp.x, c.vp.y + 0.9, c.vp.z); if (G.physics.segment(_v2, _v, _hit, true).hit) sc -= 5;
      }
      _v2.set(c.ap.x, c.ap.y + 1, c.ap.z); _v.set(c.vp.x + Math.sin(a) * r, c.vp.y + 1.5, c.vp.z + Math.cos(a) * r);
      if (G.physics.segment(_v2, _v, _hit, true).hit) sc -= 1.5;
      if (!best || sc > best.sc) best = { sc, a, r, s: Math.sign(off) };
    }
    this.cam = { ...best, toA: Math.atan2(-dx, -dz), L };
  }

  /** Advances the clip by real seconds; returns the slowed time step for the water, the splashes and the sea. */
  step(dt) {
    const c = this.clip, k = this.t - c.t;
    this.wall += dt;
    const want = k < -0.42 ? 1 : k < 0.34 ? 0.2 : k < 0.6 ? 0.34 : 0.6;
    this.rate += (want - this.rate) * (1 - Math.exp(-dt * (want < this.rate ? 16 : 6)));
    const d = dt * this.rate; this.t += d;
    if (this.t >= this.end) { this.stop(); return dt; }
    return d;
  }
  /** Poses the cast, the shots and the effects for the current clip time. */
  apply() {
    const c = this.clip, s = c.s; if (!this.on) return;
    while (this.i < s.length - 2 && s[this.i + 1].t <= this.t) this.i++;
    const A = s[this.i], B = s[this.i + 1] || A, f = clamp((this.t - A.t) / Math.max(1e-4, B.t - A.t), 0, 1);
    for (let n = 0; n < G.actors.length; n++) {
      const a = G.actors[n], K = A.kids[n], K2 = B.kids[n]; if (!K) continue;
      const same = K2 && K2.o.length === K.o.length && K2.d, o = K.o, d = K.d, e = same ? K2.d : d;
      const jump = same && (K.x - K2.x) ** 2 + (K.z - K2.z) ** 2 > 4;
      for (let j = 0, p = 0; j < o.length; j++, p += W) {
        const x = o[j], g = same && !jump && K2.o[j] === x ? f : 0;
        if (j) x.position.set((d[p] + (e[p] - d[p]) * g) / UP, (d[p + 1] + (e[p + 1] - d[p + 1]) * g) / UP, (d[p + 2] + (e[p + 2] - d[p + 2]) * g) / UP);
        else x.position.set(K.x + (K2 ? K2.x - K.x : 0) * g, K.y + (K2 ? K2.y - K.y : 0) * g, K.z + (K2 ? K2.z - K.z : 0) * g);
        x.quaternion.copy(_q.set(d[p + 3], d[p + 4], d[p + 5], d[p + 6]).normalize().slerp(_q2.set(e[p + 3], e[p + 4], e[p + 5], e[p + 6]).normalize(), g));
        x.scale.set((d[p + 7] + (e[p + 7] - d[p + 7]) * g) / US, (d[p + 8] + (e[p + 8] - d[p + 8]) * g) / US, (d[p + 9] + (e[p + 9] - d[p + 9]) * g) / US);
        if (d[p + 10] < 2) x.visible = d[p + 10] === 1;
      }
      const u = a.character.u; if (u?.uWet) { u.uWet.value.x = K.wet; u.uWet.value.y = this.t % 1000; } if (u?.uHurt) u.uHurt.value.w = K.hurt;
      a.character._updateLod?.(1 / 60);
    }
    const P = G.projectiles, l = P.list; l.length = 0;
    const h = this.t - A.t, D = A.sd;
    A.shots.forEach((q, i) => {
      if (h > 0.02 && !B.shots.includes(q)) return;   // it lands before the next sample
      const p = q.copy, k = i * SH; p.pos.set(D[k] + D[k + 3] * h, D[k + 1] + D[k + 4] * h, D[k + 2] + D[k + 5] * h); p.vel.set(D[k + 3], D[k + 4], D[k + 5]); p.age = D[k + 6] + h; l.push(p);
    });
    P._draw(); l.length = 0;
    while (this.fi < c.fx.length && c.fx[this.fi].t <= this.t) { const e = c.fx[this.fi++]; try { G.fx[e.k](...e.a.map(copyArg)); } catch (err) { /* an effect that needs live state */ } }
  }
  /** Camera (called by the rig): starts wide beside the shooter, leans in on the soaking, drifts round it. */
  view(cam) {
    const c = this.clip, C = this.cam; if (!c) return 50;
    const k = clamp((this.t - c.t + 1.1) / 1.1, 0, 1), w = this.wall, e = ease(k);
    const ang = C.a + C.s * (0.34 - w * 0.1), r = C.r + (1 - e) * Math.min(2.6, C.L * 0.3);
    cam.position.set(c.vp.x + Math.sin(ang) * r, c.vp.y + 1.25 + (1 - e) * 0.5, c.vp.z + Math.cos(ang) * r);
    const share = (1 - e) * 0.45;   // first both kids, then the one who gets soaked
    cam.up.set(0, 1, 0); cam.lookAt(c.vp.x + (c.ap.x - c.vp.x) * share, c.vp.y + 0.95, c.vp.z + (c.ap.z - c.vp.z) * share);
    return 46 - 7 * e;
  }
}
