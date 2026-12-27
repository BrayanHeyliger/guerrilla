// The guided first match ("How to play" on the main menu): a solo practice match on the beach that walks through
// moving, jumping, shooting and surfing with the real controls, then shows the traps and the modes.
import { on } from '../core/ctx.js';

const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);

const STEPS = [T('Move', 'Moverte'), T('Jump', 'Saltar'), T('Shoot', 'Disparar'), T('Surf', 'Surfear'), T('Traps', 'Trampas'), T('Modes', 'Modos')];

const PLAY = [
  { btn: null, title: T('Move', 'Muévete'), touch: T('Slide your thumb on the left half. Look around with the right one.', 'Desliza el dedo en la mitad izquierda. Mira con el otro lado.'), keys: T('Walk with W A S D and look with the mouse.', 'Camina con W A S D y mira con el ratón.') },
  { btn: 'jump', title: T('Tap JUMP', 'Toca SALTO'), keyTitle: T('Press SPACE', 'Pulsa ESPACIO'), touch: T('Climb the wall. Shoot in the air to do a trick.', 'Súbete a la muralla. Si disparas en el aire, haces una acrobacia.') },
  { btn: 'fire', title: T('Tap SHOOT', 'Toca DISPARAR'), keyTitle: T('Click to shoot', 'Haz clic para disparar'), touch: T('Soak the sand. Dragging on the button also aims.', 'Moja la arena. Si arrastras sobre el botón, también apuntas.') },
  { btn: 'squid', title: T('Hold SURF', 'Mantén SURF'), keyTitle: T('Hold SHIFT', 'Mantén SHIFT'), touch: T('Ride your board: faster on your water, and it refills your tank.', 'Súbete a la tabla: vas más rápido en tu agua y recargas el tanque.') },
];

const TRAPS = [
  ['mine', T('Urchin mine', 'Mina erizo'), T('Bursts with water', 'Explota en agua')],
  ['geyser', T('Geyser', 'Géiser'), T('Launches you', 'Te lanza arriba')],
  ['soap', T('Soap', 'Jabón'), T('You slip', 'Resbalas')],
  ['clam', T('Clam', 'Almeja'), T('Catches you', 'Te atrapa')],
  ['box', T('Surprise box', 'Caja sorpresa'), T('Frees an ally', 'Suelta un aliado')],
];

const MODES = [
  [T('Soak War', 'Guerra de agua'), T('Cover the most ground with your water.', 'Gana quien moje más suelo.')],
  [T('Zone', 'Zona'), T('Take the zone and hold it.', 'Toma la zona y mantenla.')],
  [T('Tide', 'Marea'), T('The water rises: stay up high.', 'El agua sube: busca las alturas.')],
  [T('Final boss', 'Jefe final'), T('The whole team against a giant.', 'Todo el equipo contra un gigante.')],
];

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export class Guide {
  constructor(game, { touch } = {}) {
    this.game = game;
    this.match = game.match;
    this.touch = !!touch;
    this.i = 0;
    this.got = 0;          // progress inside the current step
    this.shots = 0;
    this.jumped = false;
    this._last = null;
    this.root = el('div', 'wr-guide');
    this.bar = el('ol', 'wr-guide__steps');
    STEPS.forEach((s, i) => { const li = el('li'); li.append(el('b', null, String(i + 1)), el('span', null, s)); this.bar.append(li); });
    this.skip = el('button', 'wr-guide__skip', T('Skip guide ›', 'Saltar guía ›'));
    this.skip.type = 'button';
    this.skip.addEventListener('click', () => this.finish('main'));
    this.card = el('div', 'wr-guide__card');
    this.modal = el('div', 'wr-guide__modal');
    this.root.append(this.bar, this.skip, this.card, this.modal);
    document.body.append(this.root);
    const mine = (e) => e && e.actor === this.match.local;
    this._off = [
      on('actor:jump', (e) => { if (mine(e)) this.jumped = true; }),
      on('weapon:fire', (e) => { if (mine(e)) this.shots++; }),
    ];
    this.render();
    this.timer = setInterval(() => this.tick(), 100);
  }

  render() {
    [...this.bar.children].forEach((li, i) => { li.classList.toggle('is-done', i < this.i); li.classList.toggle('is-now', i === this.i); });
    this._pulse(null);
    this.card.classList.remove('is-ok');
    this.modal.textContent = '';
    this.root.classList.toggle('is-modal', this.i >= PLAY.length);
    if (this.i < PLAY.length) {
      const s = PLAY[this.i];
      this.card.hidden = false;
      this.card.textContent = '';
      this.card.append(el('b', null, (!this.touch && s.keyTitle) || s.title), el('p', null, this.touch ? s.touch : s.keys || s.touch));
      if (this.touch) this._pulse(s.btn);
      return;
    }
    this.card.hidden = true;
    // the info pages stop the match and give the mouse back
    this.match.paused = true;
    this.game.input.exitLock();
    const traps = this.i === PLAY.length;
    this.modal.append(el('h2', null, traps ? T('Watch out for the traps', 'Cuidado con las trampas') : T('Four ways to play', 'Cuatro formas de jugar')),
      el('p', null, traps ? T('Go around them. Surprise boxes free an ally who fights for you.', 'Rodéalas. Las cajas sorpresa sueltan un aliado que pelea por ti.') : T('Pick one after you tap Play.', 'Eliges una al tocar Jugar.')));
    const row = el('div', 'wr-guide__row' + (traps ? '' : ' is-modes'));
    for (const c of traps ? TRAPS : MODES) {
      const d = el('div', 'wr-guide__item');
      if (traps) { const img = el('img'); img.src = `assets/guide/${c[0]}.webp`; img.alt = ''; d.append(img, el('b', null, c[1]), el('span', null, c[2])); }
      else d.append(el('b', null, c[0]), el('span', null, c[1]));
      row.append(d);
    }
    const next = el('button', 'wr-guide__next', traps ? T('Got it ›', 'Entendido ›') : T('Let’s play ›', '¡A jugar! ›'));
    next.type = 'button';
    next.addEventListener('click', () => { if (traps) { this.i++; this.render(); } else this.finish('mode'); });
    this.modal.append(row, next);
  }

  _pulse(name) {
    for (const b of document.querySelectorAll('.iw-touch__btn.wr-pulse')) b.classList.remove('wr-pulse');
    if (name) document.querySelector(`.iw-touch__btn[data-btn="${name}"]`)?.classList.add('wr-pulse');
  }

  tick() {
    const g = this.game, m = this.match;
    if (g.match !== m) return this.dispose();
    const menu = !!g.menus?.current;
    this.root.hidden = menu;                       // the pause menu takes the whole screen
    if (menu || this.i >= PLAY.length || this._wait || m.paused || m.local?.ride) { this._last = null; return; }
    const a = m.local;
    if (!a) return;
    let done = false;
    if (this.i === 0) {
      if (this._last) this.got += Math.min(2, Math.hypot(a.pos.x - this._last.x, a.pos.z - this._last.z));
      this._last = { x: a.pos.x, z: a.pos.z };
      done = this.got > 7;
    } else if (this.i === 1) done = this.jumped;
    else if (this.i === 2) done = this.shots >= 6 || a.ink < 0.75;
    else { if (a.surfing) this.got += 0.1; done = this.got > 0.8; }
    if (!done) return;
    this._pulse(null);
    this.card.classList.add('is-ok');
    this.card.textContent = '';
    this.card.append(el('b', null, T('Great!', '¡Muy bien!')));
    this._wait = setTimeout(() => {
      this._wait = 0; this.i++; this.got = 0; this.shots = 0; this.jumped = false; this._last = null;
      if (this.match === g.match) this.render();
    }, 900);
  }

  finish(screen) {
    this.dispose();
    this.game.quitToMenu(screen);
  }

  dispose() {
    clearInterval(this.timer); clearTimeout(this._wait);
    for (const off of this._off) if (typeof off === 'function') off();
    this._off = [];
    this._pulse(null);
    this.root.remove();
    if (this.game.guide === this) this.game.guide = null;
  }
}
