// The guided first match ("How to play" on the main menu): a solo practice match on the beach that walks through
// every basic with the real controls, shows the traps and the modes, then plays a real match against easy bots with
// short tips as each thing comes up. All of it can be skipped.
import { on } from '../core/ctx.js';
import { PLAYER } from '../config.js';

const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);

const STEPS = [T('Move', 'Moverte'), T('Aim', 'Apuntar'), T('Shoot', 'Disparar'), T('Refill', 'Recargar'), T('Jump', 'Saltar'), T('Bomb', 'Bomba'), T('Special', 'Especial'), T('Match', 'Partida')];

const PLAY = [
  { btn: null, title: T('Move', 'Muévete'), touch: T('Slide your thumb on the left half.', 'Desliza el dedo en la mitad izquierda.'), keys: T('Walk with W A S D.', 'Camina con W A S D.') },
  { btn: null, title: T('Aim', 'Apunta'), touch: T('Slide your other thumb on the right half to look around.', 'Desliza el otro dedo en la mitad derecha para mirar.'), keys: T('Look around with the mouse.', 'Mira con el ratón.') },
  { btn: 'fire', title: T('Tap SHOOT', 'Toca DISPARAR'), keyTitle: T('Click to shoot', 'Haz clic para disparar'), touch: T('Soak the sand. Every shot uses water from your back tank.', 'Moja la arena. Cada disparo gasta el agua del tanque de tu espalda.') },
  { btn: 'squid', title: T('Out of water!', '¡Te quedas sin agua!'), touch: T('Hold SURF on your own water to refill. Standing still refills too, very slowly.', 'Mantén SURF sobre tu agua para llenar el tanque. Sin disparar también se llena, muy lento.'), keys: T('Hold SHIFT on your own water to refill. Standing still refills too, very slowly.', 'Mantén SHIFT sobre tu agua para llenar el tanque. Sin disparar también se llena, muy lento.') },
  { btn: 'jump', title: T('Tap JUMP', 'Toca SALTO'), keyTitle: T('Press SPACE', 'Pulsa ESPACIO'), touch: T('Shoot while in the air to do a trick.', 'Si disparas en el aire, haces una acrobacia.') },
  { btn: 'sub', title: T('Tap BOMB', 'Toca BOMBA'), keyTitle: T('Right click for the bomb', 'Clic derecho para la bomba'), touch: T('It lands where you aim and soaks all around. It uses a lot of water.', 'Cae donde apuntas y moja alrededor. Gasta bastante agua.') },
  { btn: 'special', title: T('Your SPECIAL', 'Tu ESPECIAL'), keyTitle: T('Press F: your special', 'Pulsa F: tu especial'), touch: T('It charges as you soak the ground. When it glows, tap it: it refills your tank too.', 'Se carga mojando el suelo. Cuando brille, tócalo: además te llena el tanque.') },
];

// tips of the match against bots: [id, title, text, when(match, me, seconds) → show it now]
const TIPS = [
  ['win', T('Now against bots!', '¡Ahora contra bots!'), T('The team with more wet ground when time runs out wins.', 'Gana el equipo que moje más suelo cuando se acabe el tiempo.'), (m, a, t) => t > 0.5],
  ['out', T('Soaked out', 'Si te mojan demasiado'), T('You sit out a few seconds and come back at your base.', 'Sales unos segundos y vuelves en tu base.'), (m, a) => !a.alive],
  ['low', T('Low water', 'Poca agua'), T('Surf on your own water to refill before you attack.', 'Surfea sobre tu agua para recargar antes de atacar.'), (m, a) => a.alive && a.ink < PLAYER.inkMax * 0.2],
  ['ready', T('Special ready', 'Especial listo'), T('Tap the glowing button.', 'Toca el botón que brilla.'), (m, a) => a.alive && a.specialReady()],
  ['case', T('A suitcase', 'Una maleta'), T('It holds a random water gun. Walk up and choose: take it or leave it.', 'Trae un arma al azar. Acércate y elige: cogerla o dejarla.'), (m) => !!m.maleta?.items.some((i) => i.weapon)],
  ['wall', T('Climb walls', 'Sube las paredes'), T('Wet a wall with your water and hold SURF to go up.', 'Moja una pared y mantén SURF para subirla.'), (m, a, t) => t > 14],
  ['traps', T('Watch for traps', 'Cuidado con las trampas'), T('Urchins, geysers, soap and clams. Surprise boxes bring you help.', 'Erizos, géiseres, jabón y almejas. Las cajas sorpresa te traen ayuda.'), (m, a, t) => t > 28],
  ['map', T('The map', 'El mapa'), T('Open it to see the battle and jump next to a teammate.', 'Ábrelo para ver la batalla y saltar junto a un compañero.'), (m, a, t) => t > 44],
  ['pause', T('Pause', 'La pausa'), T('Pause any time. Sensitivity and sound are in Settings.', 'Pausa cuando quieras. En Ajustes están la sensibilidad y el sonido.'), (m, a, t) => t > 60],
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
  constructor(game, { touch, battle = false } = {}) {
    this.game = game;
    this.match = game.match;
    this.touch = !!touch;
    this.battle = battle;
    this.i = battle ? PLAY.length + 2 : 0;
    this.reset();
    this.root = el('div', 'wr-guide');
    this.bar = el('ol', 'wr-guide__steps');
    STEPS.forEach((s, i) => { const li = el('li'); li.append(el('b', null, String(i + 1)), el('span', null, s)); this.bar.append(li); });
    this.skip = el('button', 'wr-guide__skip', battle ? T('Hide tips ›', 'Ocultar consejos ›') : T('Skip guide ›', 'Saltar guía ›'));
    this.skip.type = 'button';
    this.skip.addEventListener('click', () => (this.battle ? this.dispose() : this.finish('main')));
    this.card = el('div', 'wr-guide__card');
    this.modal = el('div', 'wr-guide__modal');
    this.root.append(this.bar, this.skip, this.card, this.modal);
    document.body.append(this.root);
    document.body.classList.add('wr-guiding');
    const mine = (e) => e && e.actor === this.match.local;
    this._off = [
      on('actor:jump', (e) => { if (mine(e)) this.jumped = true; }),
      on('weapon:fire', (e) => { if (mine(e)) this.shots++; }),
      on('sub:use', (e) => { if (mine(e)) this.bombed = true; }),
      on('special:use', (e) => { if (mine(e)) this.used = true; }),
    ];
    if (battle) { this.root.classList.add('is-battle'); this.card.hidden = true; this.seen = new Set(); this.t = 0; this.shown = 0; }
    else this.render();
    this.timer = setInterval(() => this.tick(), 100);
  }

  reset() {
    this.got = 0;          // progress inside the current step
    this.shots = 0;
    this.jumped = this.bombed = this.used = false;
    this._last = null;
    this._stepT = 0;
  }

  render() {
    [...this.bar.children].forEach((li, i) => { li.classList.toggle('is-done', i < Math.min(this.i, PLAY.length)); li.classList.toggle('is-now', i === Math.min(this.i, PLAY.length)); });
    this._pulse(null);
    this.card.classList.remove('is-ok');
    this.modal.textContent = '';
    this.root.classList.toggle('is-modal', this.i >= PLAY.length);
    if (this.i < PLAY.length) {
      const s = PLAY[this.i], a = this.match.local;
      // set the scene: an empty tank for the refill lesson, a full one for the bomb, a charged special
      if (a) {
        if (s.btn === 'squid') a.ink = PLAYER.inkMax * 0.08;
        if (s.btn === 'sub') a.ink = PLAYER.inkMax;
        if (s.btn === 'special') a.special = a.specialCost();
      }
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
      el('p', null, traps ? T('Go around them. Surprise boxes free an ally who fights for you.', 'Rodéalas. Las cajas sorpresa sueltan un aliado que pelea por ti.') : T('Next, a match against easy bots.', 'Ahora, una partida contra bots fáciles.')));
    const row = el('div', 'wr-guide__row' + (traps ? '' : ' is-modes'));
    for (const c of traps ? TRAPS : MODES) {
      const d = el('div', 'wr-guide__item');
      if (traps) { const img = el('img'); img.src = `assets/guide/${c[0]}.webp`; img.alt = ''; d.append(img, el('b', null, c[1]), el('span', null, c[2])); }
      else d.append(el('b', null, c[0]), el('span', null, c[1]));
      row.append(d);
    }
    const next = el('button', 'wr-guide__next', traps ? T('Got it ›', 'Entendido ›') : T('Let’s play ›', '¡A jugar! ›'));
    next.type = 'button';
    next.addEventListener('click', () => { if (traps) { this.i++; this.render(); } else this.battleStart(); });
    this.modal.append(row, next);
  }

  _pulse(name) {
    for (const b of document.querySelectorAll('.iw-touch__btn.wr-pulse')) b.classList.remove('wr-pulse');
    if (name) document.querySelector(`.iw-touch__btn[data-btn="${name}"]`)?.classList.add('wr-pulse');
  }

  async battleStart() {
    const g = this.game;
    this.dispose();
    await g.startMatch({ mapId: 'playa', difficulty: 'easy', mode: 'turf', duration: 150 });
    if (g.match && !g.match.practice) g.guide = new Guide(g, { touch: this.touch, battle: true });
  }

  tick() {
    const g = this.game, m = this.match;
    if (g.match !== m) return this.dispose();
    const menu = !!g.menus?.current;
    this.root.hidden = menu;                       // the pause menu takes the whole screen
    if (this.battle) return this.tipTick(menu);
    if (menu || this.i >= PLAY.length || this._wait || m.paused || m.local?.ride) { this._last = null; return; }
    const a = m.local;
    if (!a) return;
    this._stepT += 0.1;
    let done = false;
    const step = this.i;
    if (step === 0) {
      if (this._last) this.got += Math.min(2, Math.hypot(a.pos.x - this._last.x, a.pos.z - this._last.z));
      this._last = { x: a.pos.x, z: a.pos.z };
      done = this.got > 6;
    } else if (step === 1) {
      const yaw = g.rig?.yaw || 0;
      if (this._last != null) this.got += Math.min(0.5, Math.abs(Math.atan2(Math.sin(yaw - this._last), Math.cos(yaw - this._last))));
      this._last = yaw;
      done = this.got > 2;
    } else if (step === 2) done = this.shots >= 8 || a.ink < PLAYER.inkMax * 0.7;
    else if (step === 3) { if (a.submerged || a.surfing) this.got += 0.1; done = this.got > 0.4 && a.ink > PLAYER.inkMax * 0.5; }
    else if (step === 4) done = this.jumped;
    else if (step === 5) { done = this.bombed; if (!done && a.ink < PLAYER.inkMax * 0.8) a.ink = PLAYER.inkMax; }
    else done = this.used;
    // nobody gets stuck on a step: after a while there is a button to move on
    if (!done && this._stepT > 12 && !this.card.querySelector('button')) {
      const b = el('button', 'wr-guide__on', T('Next ›', 'Siguiente ›'));
      b.type = 'button';
      b.addEventListener('click', () => { this.i++; this.reset(); this.render(); });
      this.card.append(b);
    }
    if (!done) return;
    this._pulse(null);
    this.card.classList.add('is-ok');
    this.card.textContent = '';
    this.card.append(el('b', null, T('Great!', '¡Muy bien!')));
    this._wait = setTimeout(() => {
      this._wait = 0; this.i++; this.reset();
      if (this.match === g.match) this.render();
    }, step === 6 ? 2200 : 900);
  }

  // one tip at a time, each once, a few seconds on screen, while the real match goes on
  tipTick(menu) {
    const m = this.match, a = m.local;
    if (m.state === 'intro') return;
    if (m.state !== 'playing') return this.dispose();
    if (menu || m.paused || !a) return;
    this.t += 0.1;
    if (this.shown > 0) { this.shown -= 0.1; if (this.shown <= 0) { this.card.hidden = true; this.gap = 2; } return; }
    if (this.gap > 0) { this.gap -= 0.1; return; }
    const tip = TIPS.find((x) => !this.seen.has(x[0]) && x[3](m, a, this.t));
    if (!tip) return;
    this.seen.add(tip[0]);
    this.card.textContent = '';
    this.card.append(el('b', null, tip[1]), el('p', null, tip[2]));
    this.card.hidden = false;
    this.shown = 6;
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
    document.body.classList.remove('wr-guiding');
    if (this.game.guide === this) this.game.guide = null;
  }
}
