// The two loading screens, both made of water (styles in index.html for the first, styles/dive.css for the second):
//  · opening the game: the page starts under the sea and the waterline comes down to the beach of the main menu (#boot is
//    written in index.html, so it is on screen before any of this has loaded);
//  · entering a match: the water of both teams rises on each side and meets in the middle, over a picture of the stage.
// The level is the real progress. Each step of a load is timed and the times are kept (wr.loadT): the next load moves the
// water at this device's own pace. The water only moves with CSS transforms, so it keeps going while the main thread is
// busy building the stage, when nothing that runs in JavaScript could.
import { h } from './ui-util.js';
import { MAPS } from '../config.js';
import { BOSS_NAME } from './boss-art.js';
import { CAST } from '../game/cast.js';
import { PRESETS } from '../game/character-style.js';

const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);
const calm = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const frame = () => new Promise((r) => { const t = setTimeout(r, 250); requestAnimationFrame(() => { clearTimeout(t); r(); }); });   // (a hidden page gets no frames)
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const KEY = 'wr.loadT';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };

/** Turns the steps of a load into one level from 0 to 1. `steps`: { name: first guess in ms }, in order. */
class Meter {
  constructor(kind, steps, view, t0 = performance.now()) {
    const was = load()[kind] || {};
    this.kind = kind; this.view = view; this.names = Object.keys(steps);
    this.est = Object.fromEntries(this.names.map((n) => [n, Math.max(30, was[n] ?? steps[n])]));
    this.took = {}; this.done = 0; this.cur = null; this.at = t0; this.shown = 0; this.over = false;
    const tick = () => { if (this.over) return; this._show(); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  get total() { return this.names.reduce((s, n) => s + this.est[n], 0); }
  step(name) {
    this._close();
    this.cur = name;
    this.done = this.names.slice(0, this.names.indexOf(name)).reduce((s, n) => s + this.est[n], 0);
    this.view.level((this.done + this.est[name]) / this.total, this.est[name]);
    this._show();
  }
  /** part k (0..1) of the running step is done */
  part(k) { if (this.cur) this.at = Math.min(this.at, performance.now() - this.est[this.cur] * k); this._show(); }
  _close() { const t = performance.now(); if (this.cur) this.took[this.cur] = Math.round(t - this.at); this.at = t; }
  _show() {
    const k = this.cur ? Math.min(1, (performance.now() - this.at) / this.est[this.cur]) * this.est[this.cur] : 0;
    this.shown = Math.max(this.shown, Math.min(0.99, (this.done + k) / this.total));
    this.view.number(this.shown);
  }
  finish(ms = 260) {
    this._close(); this.over = true;
    this.view.level(1, ms); this.view.number(1);
    const all = load(), was = all[this.kind] || {};
    // a first visit downloads the game and a hidden page waits: neither says anything about the next time
    for (const n of this.names) this.took[n] = Math.min(this.took[n] ?? this.est[n], n === 'page' ? 2500 : 15000);
    for (const n of this.names) was[n] = was[n] == null ? this.took[n] : Math.round(was[n] * 0.4 + this.took[n] * 0.6);
    all[this.kind] = was;
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* private mode */ }
  }
}

const slide = (el, pct, ms, ease = 'linear') => { el.style.transition = ms > 0 ? `transform ${Math.round(ms)}ms ${ease}` : 'none'; el.style.transform = `translate3d(0, ${pct.toFixed(2)}%, 0)`; };

// ------------------------------------------------------------------------------------------------ opening the game
// guesses for the first time ever, in ms; the page script uses the same first step before this module exists
const BOOT = { page: 900, parts: 500, stage: 2600, sea: 500, water: 500, menu: 1200 };

export class BootDive {
  constructor() {
    const el = (this.el = document.getElementById('boot'));
    this.on = !!el;
    if (!el) return;
    this.lv = el.querySelector('.bo-level'); this.inn = el.querySelector('.bo-in'); this.n = el.querySelector('.bo-n');
    const pin = new URLSearchParams(location.search).get('introp');   // ?introp=0..1 holds the water there (pictures for review)
    this.pin = pin == null ? null : Math.max(0, Math.min(1, +pin));
    this.meter = new Meter('boot', BOOT, this, 0);
    this.meter.cur = 'page';
  }
  // from just over the top of the screen to where the sea of the menu begins
  level(p, ms, ease) { if (!this.on) return; if (this.pin != null) { p = this.pin; ms = 0; } const y = -6 + 80 * p; slide(this.lv, y, ms, ease); slide(this.inn, -y, ms, ease); }
  number(p) {
    if (!this.on) return;
    const v = Math.round((this.pin ?? p) * 100);
    if (v === this.v) return;
    this.v = v; this.n.textContent = v; this.el.classList.add('has-n'); this.el.setAttribute('aria-valuenow', v);
  }
  step(name) { if (this.on) this.meter.step(name); }
  /** The menu is drawn underneath: let the water out and hand over. */
  async out() {
    if (!this.on || this.pin != null) return;
    const el = this.el, root = document.documentElement;
    this.meter.finish(300);
    this.on = false;
    await wait(320);
    root.classList.remove('is-boot');   // the buttons of the menu come in now
    const logo = document.querySelector('.hm-logo');
    if (logo) logo.style.animation = 'hm-bob 5s ease-in-out .6s infinite';   // it is already there
    el.classList.add('is-out');
    if (!calm()) { const go = [820, 'cubic-bezier(.45, 0, .75, .6)']; slide(this.lv, 118, ...go); slide(this.inn, -118, ...go); }
    await wait(calm() ? 420 : 900);
    el.remove();
  }
  drop() { this.on = false; if (this.meter) this.meter.over = true; this.el?.remove(); document.documentElement.classList.remove('is-boot'); }
}

// ------------------------------------------------------------------------------------------------ entering a match
const MATCH = { stage: 1800, sky: 200, teams: 700, shaders: 900, first: 500 };
const MODE = { turf: T('Soak War', 'Guerra de agua'), zones: T('Zone Control', 'Control de zona'), tide: T('Tide War', 'Guerra de olas'), boss: T('Boss Battle', 'Jefe final') };
const LABEL = { practice: T('Practice', 'Práctica'), guide: T('How to play', 'Cómo jugar') };
// one waterline for both teams, with the splash where they meet
const WAVE = 'M0 62C60 52 120 50 180 58S300 72 360 60C410 50 440 30 462 12C476 2 490 0 500 0S524 2 538 12C560 30 590 50 640 60S760 72 820 58 940 52 1000 62V100H0Z';
const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a, b, k) => `rgb(${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k)).join(',')})`;

const mixHex = (a, b) => '#' + rgb(a).map((v, i) => Math.round((v + rgb(b)[i]) / 2).toString(16).padStart(2, '0')).join('');

/** The picture the huts use for this surfer, or null. */
const surferId = (st) => (st?.char && (CAST[st.char] || PRESETS.some((p) => p.id === st.char)) ? st.char : PRESETS.find((p) => p.style.toon === st?.toon)?.id) || null;
const own = { key: '', cv: null };   // your own surfer as dressed in the Locker, drawn ahead of time by the showcase
const ownKey = (style, weapon) => JSON.stringify([style, weapon]);
/** Called while the menus are idle, so entering a match does not wait for it. */
export function drawOwn(showcase, style, weapon, color) {
  const key = ownKey(style, weapon);
  if (!showcase?.portrait || own.key === key) return;
  own.key = key; own.cv = null;
  showcase.portrait({ style, color, kind: 'body', size: 320, weapon, smile: false }, (cv) => { if (cv && own.key === key) own.cv = cv; else if (own.key === key) own.key = ''; });
}

export class MatchDive {
  /** o: { map, mode, time, label, colors: [hex, hex], teams: [[style, ...], [style, ...]], me: style, weapon } */
  constructor(o) {
    const solo = !o.teams[1].length, [a, b] = solo ? [o.colors[0], o.colors[0]] : o.colors;
    const map = MAPS.find((m) => m.id === o.map) || { name: '' }, id = 'dv' + Math.random().toString(36).slice(2, 7);
    const kid = (st, i, n, side) => {
      let pic = null;
      if (st === o.me && own.cv && own.key === ownKey(o.me, o.weapon)) { pic = h('canvas', { width: own.cv.width, height: own.cv.height }); pic.getContext('2d').drawImage(own.cv, 0, 0); pic.className = 'is-own'; }
      else { const f = surferId(st); if (f) { pic = h('img', { src: `assets/cabins/kids/${f}.webp`, alt: '', draggable: 'false' }); pic.addEventListener('error', () => pic.remove()); } }
      const gap = n > 1 ? i / (n - 1) : 0.5, x = side ? 65 + 25.5 * gap : 9.5 + 25.5 * gap;
      return pic && h('span', { class: 'dv-kid' + (side ? ' is-b' : ''), style: { left: `${n > 1 ? x : 26}%`, '--i': i } }, pic);
    };
    // the Boss Battle has one squad of eight: four on each side of the splash
    const rows = solo && o.teams[0].length > 4 ? [o.teams[0].slice(0, 4), o.teams[0].slice(4)] : o.teams;
    const [a1, a2] = [mix(a, '#22b6f2', 0.5), mix(a, '#0668c8', 0.56)], [b1, b2] = solo ? [a1, a2] : [mix(b, '#a98dff', 0.45), mix(b, '#4a1fb0', 0.5)];
    const mid = solo ? mix(a, '#ffffff', 0.55) : '#bfe9ff', mid2 = solo ? a2 : mix(mixHex(a, b), '#9fd8ff', 0.45);
    const body = h('div', { class: 'dv-water', style: { '--a1': a1, '--a2': a2, '--b1': b1, '--b2': b2, '--m1': mid, '--m2': mid2 } });
    body.innerHTML = `<svg class="dv-crest" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}"><stop offset="0" stop-color="${a1}"/><stop offset=".4" stop-color="${a1}"/><stop offset=".5" stop-color="${mid}"/><stop offset=".6" stop-color="${b1}"/><stop offset="1" stop-color="${b1}"/></linearGradient></defs>
      <path d="${WAVE}" fill="url(#${id})"/><path d="${WAVE.replace(/V100H0Z$/, '')}" fill="none" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><i class="dv-body"><i class="dv-rays"></i></i><i class="dv-foam"></i>`;
    this.n = h('b', { translate: 'no' }, '0'); this.water = body;
    this.kids = h('div', { class: 'dv-kids' }, ...rows.flatMap((t, s) => t.map((st, i) => kid(st, i, t.length, s))).filter(Boolean));
    const night = o.time === 'dusk' || o.time === 'night' ? o.time : 'day';
    this.el = h('div', { class: 'dv' + (solo ? ' is-solo' : ''), id: 'dive', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': T('Loading the match', 'Cargando la partida') },
      h('img', { class: 'dv-map', src: `assets/stages/${o.map}-${night}-sm.webp`, alt: '', draggable: 'false' }), h('i', { class: 'dv-shade' }),
      h('i', { class: 'dv-level' }, this.kids, h('img', { class: 'dv-splash', src: 'assets/boot/splash.webp', alt: '', draggable: 'false' }), body),
      h('div', { class: 'dv-title' }, h('em', null, LABEL[o.label] || MODE[o.mode] || ''), h('b', { translate: 'no' }, map.name), o.mode === 'boss' ? h('em', null, T(`Everyone against ${BOSS_NAME}`, `Todos contra ${BOSS_NAME}`)) : null),
      h('div', { class: 'dv-foot' }, h('span', null, o.teams[0].length > 1 ? T('Your team', 'Tu equipo') : ''), h('strong', null, this.n, h('i', null, '%')), h('span', null, solo ? '' : T('Rivals', 'Rivales'))));
    this.splash = this.el.querySelector('.dv-splash');
    this.meter = new Meter('match', MATCH, this);
  }
  // the surfers and the splash ride the water: 27 vh from the first step to the last, each in % of its own height
  level(p, ms, ease) { const y = 27 * (1 - p); slide(this.water, y / 1.5, ms, ease); slide(this.kids, y, ms, ease); slide(this.splash, y / 0.86, ms, ease); }
  number(p) { const v = Math.round(p * 100); if (v === this.v) return; this.v = v; this.n.textContent = v; this.el.setAttribute('aria-valuenow', v); }
  /** resolves once the water has set off, before the work that holds the thread */
  async step(name) { this.meter.step(name); await frame(); await frame(); }
  part(k) { this.meter.part(k); }
  /** The water comes up over the menu. Resolves once it covers the screen. */
  async enter() {
    document.getElementById('dive')?.remove();
    document.body.appendChild(this.el);
    this.level(0, 0);
    await frame(); await frame();
    this.el.classList.add('is-in');
    await wait(calm() ? 220 : 460);
  }
  /** The two waves break over the screen and drain, with the match underneath; `open` is called as it starts to show. */
  async out(open) {
    this.meter.finish(240);
    await wait(260);
    const el = this.el;
    if (calm()) { open?.(); el.classList.add('is-gone'); await wait(320); el.remove(); return; }
    el.classList.add('is-break');        // up, over everything
    await wait(400);
    open?.();
    el.classList.add('is-drain');        // the match shows as it goes down
    await wait(640);
    el.remove();
  }
  drop() { this.meter.over = true; this.el.remove(); }
}
