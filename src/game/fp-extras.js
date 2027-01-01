// Two small additions around first person: the mark on the rival under your sight, and coming back early when soaked.
import * as THREE from 'three';
import { G } from '../core/ctx.js';
import { PLAYER } from '../config.js';
import { Hit } from './physics.js';

const chest = new THREE.Vector3(), top = new THREE.Vector3(), foot = new THREE.Vector3(), dir = new THREE.Vector3();
const hit = new Hit();

// clip-space → screen pixels; null behind the lens
const screen = (v) => { v.project(G.camera); return v.z < 1 ? [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight] : null; };

/** While aiming in first person: corners and a name on the rival closest to the sight, only if you can really see them. */
export class AimMark {
  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'wr-mark';
    this.el.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
    this.el.hidden = true;
    this.name = this.el.lastChild;
    document.getElementById('ui-root').appendChild(this.el);
  }

  update(m) {
    const me = m && !m.attract && m.state === 'playing' && !m.paused ? m.local : null;
    if (!me?.alive) { if (!this.el.hidden) this.el.hidden = true; return; }   // (reading the window's height makes the browser lay the page out: not in the menus)
    const rig = G.game.rig;
    let best = null, bestD = innerHeight * 0.22;
    if (rig.aiming && rig.fpK > 0.5 && rig.mode === 'follow') {
      for (const a of m.actors) {
        if (a.team === me.team || !a.alive || a.form !== 'kid') continue;   // swimmers stay hidden
        const p = a.visualPos ? a.visualPos(chest) : chest.copy(a.pos);
        foot.copy(p); top.copy(p); top.y += 1.9; chest.y += 0.9;
        dir.copy(chest).sub(G.camera.position);
        const far = dir.length();
        const wall = G.physics.raycast(G.camera.position, dir.normalize(), far, hit, true);
        if (wall.hit && wall.dist < far - 0.6) continue;
        const c = screen(chest), t = screen(top), f = screen(foot);
        if (!c || !t || !f) continue;
        const d = Math.hypot(c[0] - innerWidth / 2, c[1] - innerHeight / 2);
        if (d < bestD) { bestD = d; best = { a, c, t, f }; }
      }
    }
    this.el.hidden = !best;
    if (!best) return;
    const h = Math.max(48, best.f[1] - best.t[1]), w = h * 0.62;
    this.el.style.transform = `translate(${best.c[0] - w / 2}px, ${best.t[1]}px)`;
    this.el.style.width = w + 'px'; this.el.style.height = h + 'px';
    this.name.textContent = best.a.name;
    best.a.character?.flashHit?.(0.28);
  }
}

const EARLY = 3;        // seconds soaked before you may come back (the full wait is PLAYER.respawnTime)
const DOUBLE = 600;     // ms between the two taps / presses

/** Soaked: after EARLY seconds a button appears; two taps (Space twice, A twice on a pad) bring you back at once. */
export class Comeback {
  constructor(game) {
    this.game = game;
    this.el = null;
    this.last = 0;
    this.ready = false;
  }

  _press() {
    if (!this.ready) return;
    const now = performance.now();
    if (now - this.last < DOUBLE) { const me = this.game.match?.local; if (me && !me.alive) me.respawnTimer = 0; this._hide(); return; }
    this.last = now;
    this.el?.classList.add('is-tapped');
    setTimeout(() => this.el?.classList.remove('is-tapped'), 180);
  }

  _show() {
    const touch = this.game.input.touch.active;
    const el = this.el = document.createElement('button');
    el.type = 'button'; el.className = 'wr-back';
    el.textContent = touch ? 'Tap twice to come back' : 'Press Space twice to come back';
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this._press(); });
    document.getElementById('ui-root').appendChild(el);
  }

  _hide() { this.el?.remove(); this.el = null; this.ready = false; this.last = 0; }

  update(m) {
    const me = m && !m.attract && m.state === 'playing' && !m.paused ? m.local : null;
    const can = !!me && !me.alive && m.canRespawn() && me.respawnTimer > 0 && PLAYER.respawnTime - me.respawnTimer >= EARLY
      && !this.game.menus?.current && !((this.game.rig.mapK ?? 0) > 0.05);
    if (!can) { if (this.el) this._hide(); return; }
    this.ready = true;
    if (!this.el) this._show();
    const inp = this.game.input;
    if (inp.wasPressed('Space') || inp.padPressed.has(0)) this._press();
  }
}
