// The surprise suitcase: it shows up on the beach now and then; walk up to it and it offers a random water gun,
// which you take or leave. A taken gun lasts until the round ends or you take another.
// Offline only for now (online proxies would not learn of the weapon change).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, rng } from '../core/ctx.js';
import { WEAPONS } from '../config.js';

const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);
const POOL = ['shooter', 'pinza', 'tiburon', 'rana', 'coco', 'estrella', 'pez', 'caracola', 'twins', 'brolly', 'blaster', 'spinner', 'charger', 'bow', 'roller', 'brush', 'blade', 'mitts', 'bucket'];
const FIRST = 10, AGAIN = 18, NEAR = 2.3;

const col = new THREE.Color();
function part(w, h, d, color, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.deleteAttribute('uv');
  g.translate(x, y, z);
  col.set(color);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
let GEO = null, MAT = null, GLOW = null;
function build() {
  if (!GEO) {
    const base = [part(1.3, 0.42, 0.8, '#1c8fc4', 0, 0.25, 0)];
    for (const x of [-0.42, 0.42]) base.push(part(0.13, 0.46, 0.83, '#ffc62e', x, 0.25, 0));
    for (const x of [-0.62, 0.62]) for (const z of [-0.37, 0.37]) base.push(part(0.14, 0.48, 0.14, '#16305a', x, 0.24, z));
    const lid = [part(1.3, 0.14, 0.8, '#1c8fc4', 0, 0.07, 0.4), part(0.42, 0.07, 0.1, '#16305a', 0, 0.07, 0.84)];
    for (const x of [-0.42, 0.42]) lid.push(part(0.13, 0.18, 0.82, '#ffc62e', x, 0.07, 0.4));
    GEO = { base: mergeGeometries(base), lid: mergeGeometries(lid), glow: new THREE.BoxGeometry(1.14, 0.04, 0.66), bub: new THREE.SphereGeometry(0.05, 8, 6) };
    MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05 });
    GLOW = new THREE.MeshBasicMaterial({ color: '#8ff0ff' });
  }
  const root = new THREE.Group();
  const base = new THREE.Mesh(GEO.base, MAT); base.castShadow = true;
  const lid = new THREE.Mesh(GEO.lid, MAT); lid.position.set(0, 0.47, -0.4); lid.castShadow = true;
  const glow = new THREE.Mesh(GEO.glow, GLOW); glow.position.y = 0.465;
  const bubbles = [];
  for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(GEO.bub, GLOW); bubbles.push(b); root.add(b); }
  root.add(base, lid, glow);
  return { root, lid, bubbles };
}

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export class Maleta {
  constructor(match) {
    this.match = match;
    this.items = [];
    this.t = 0;
    this.next = FIRST;
    this.near = null;
    this.group = new THREE.Group();
    G.scene.add(this.group);
    this._spots();
    this.card = typeof document === 'undefined' ? null : this._card();
    this._key = (e) => {
      if (!this.near || !this._live() || e.repeat) return;
      if (e.code === 'KeyG') this.take(); else if (e.code === 'KeyH') this.leave();
    };
    globalThis.window?.addEventListener('keydown', this._key);
    // the round can pause or end while the card is up, and update() stops running then
    this._watch = setInterval(() => { if (this.card) this.card.hidden = !this.near || !this._live(); }, 150);
  }

  _live() { const g = G.game; return this.match.state === 'playing' && !this.match.paused && !g?.menus?.current; }

  // a mirrored pair on open ground, one for each half
  _spots() {
    const L = G.level, rand = rng(97 + (G.nav?.nodes?.length || 0));
    const pool = (G.nav?.nodes || []).filter((n) => !n.wet && !n.overWater && n.y < 3 && L.spawnPads.every((p) => Math.hypot(n.x - p.x, n.z - p.z) > 15));
    const traps = this.match.traps?.items || [];
    const clear = (p) => traps.every((q) => Math.hypot(p.x - q.pos.x, p.z - q.pos.z) > 4);
    for (let i = 0; i < 900 && pool.length; i++) {
      const n = pool[(rand() * pool.length) | 0], m = { x: -n.x, z: -n.z };
      const my = L.groundHeight(m.x, m.z, n.y + 0.8);
      if (!(Math.abs(my - n.y) < 0.6) || Math.hypot(n.x - m.x, n.z - m.z) < 10 || !clear(n) || !clear(m)) continue;
      for (const p of [[n.x, n.y, n.z], [m.x, my, m.z]]) {
        const it = { pos: new THREE.Vector3(...p), weapon: null, open: 0, ...build() };
        it.root.position.copy(it.pos);
        it.root.rotation.y = Math.atan2(-it.pos.x, -it.pos.z);   // lid at the back, front toward the middle
        it.root.visible = false;
        this.group.add(it.root);
        this.items.push(it);
      }
      break;
    }
  }

  _show(a) {
    for (const it of this.items) {
      const pool = POOL.filter((id) => WEAPONS[id] && id !== a?.weaponId);
      it.weapon = pool[(Math.random() * pool.length) | 0];
      it.root.visible = true;
      it.open = 0;
    }
  }

  _hide() {
    for (const it of this.items) { it.root.visible = false; it.weapon = null; }
    this.near = null;
    if (this.card) this.card.hidden = true;
    this.next = this.t + AGAIN;
  }

  update(dt) {
    if (this.match.state !== 'playing') return;
    this.t += dt;
    const a = this.match.local;
    if (!a) return;
    if (!this.items.some((i) => i.root.visible)) { if (this.t >= this.next) this._show(a); return; }
    let near = null;
    for (const it of this.items) {
      const close = a.alive && !a.specialActive && !a.ride && Math.abs(a.pos.y - it.pos.y) < 1.4 && Math.hypot(a.pos.x - it.pos.x, a.pos.z - it.pos.z) < NEAR;
      if (close) near = it;
      it.open += ((close ? 1 : 0.25) - it.open) * Math.min(1, dt * 6);
      it.lid.rotation.x = -1.9 * it.open;
      it.bubbles.forEach((b, i) => {
        const u = (this.t * 0.45 + i / it.bubbles.length) % 1;
        b.position.set(Math.sin(i * 2.4) * 0.5, 0.5 + u * 1.7, Math.cos(i * 1.7) * 0.28);
        b.scale.setScalar((1 - u) * (0.5 + (i % 3) * 0.4));
      });
    }
    if (near !== this.near) {
      this.near = near;
      if (near) this._fill(near.weapon);
      if (this.card) this.card.hidden = !near || !this._live();
    }
  }

  take() {
    const a = this.match.local, it = this.near;
    if (!a || !it?.weapon || !a.alive || a.specialActive) return;
    a.setWeapon(it.weapon);
    G.audio?.play?.('ui_confirm', { volume: 0.8 });
    this._hide();
  }

  leave() {
    if (!this.near) return;
    G.audio?.play?.('ui_back', { volume: 0.7 });
    this._hide();
  }

  _card() {
    const touch = !!G.game?.touchMode;
    const c = el('div', 'wr-maleta' + (touch ? ' is-touch' : ''));
    c.hidden = true;
    const img = el('img'); img.alt = '';
    const name = el('b', 'wr-maleta__name');
    const stats = el('div', 'wr-maleta__stats');
    this._ui = { img, name, bars: [] };
    for (const [k, label] of [['range', T('Range', 'Alcance')], ['damage', T('Damage', 'Daño')], ['rate', T('Fire rate', 'Cadencia')]]) {
      const bar = el('i');
      for (let i = 0; i < 8; i++) bar.append(el('u'));
      const row = el('div'); row.append(el('span', null, label), bar); stats.append(row);
      this._ui.bars.push([k, bar]);
    }
    const btn = (cls, label, key, fn) => {
      const b = el('button', cls, label); b.type = 'button';
      if (!touch) b.append(el('kbd', null, key));
      b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
      return b;
    };
    const row = el('div', 'wr-maleta__btns');
    row.append(btn('is-take', T('Take it', 'Cogerla'), 'G', () => this.take()), btn('is-leave', T('Leave it', 'Dejarla'), 'H', () => this.leave()));
    c.append(el('small', null, T('SURPRISE GUN', 'ARMA SORPRESA')), img, name, stats, row);
    document.body.append(c);
    return c;
  }

  _fill(id) {
    const w = WEAPONS[id];
    if (!this.card || !w) return;
    this._ui.img.src = `assets/weapons/big/${id}.webp`;
    this._ui.name.textContent = w.name;
    for (const [k, bar] of this._ui.bars) {
      const n = Math.round(Math.max(0, Math.min(1, (w.stats && w.stats[k]) || 0)) * 8);
      [...bar.children].forEach((u, i) => u.classList.toggle('on', i < n));
    }
  }

  dispose() {
    clearInterval(this._watch);
    globalThis.window?.removeEventListener('keydown', this._key);
    this.card?.remove();
    G.scene.remove(this.group);
    this.items.length = 0;
    this.near = null;
  }
}
