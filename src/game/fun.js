// Closer, livelier Soak War matches against bots (offline only; online rules are untouched):
//   the tube    under the clock: how the stage is split right now, and a call when the lead changes hands
//   final tide  the last stretch: short waits and specials that charge twice as fast, for both teams
//   easy        one rival at a time on the player, a full life never goes in one hit, a hand until their first soak
//   special     one that was ready when you were soaked is still ready when you come back
import { G } from '../core/ctx.js';
import { PLAYER } from '../config.js';
import { Actor } from './actor.js';
import { BotBrain } from './bots.js';
import { ES } from '../ui/i18n.js';

const FINAL = { secs: 30, wait: 2.5, charge: 2 };
const HIDE = 10;          // the tube goes cloudy for the last seconds: the count at the end is still a surprise
const MARGIN = 0.012;     // a lead this small is a tie: no call (share of the stage)
const say = (en, es) => (ES ? es : en);

const offline = () => { const m = G.match; return !!m && !m.attract && !m.practice && !G.netm && m.mode === 'turf'; };
const easy = () => offline() && G.match.opts.difficulty === 'easy';

export function initFun(game) {
  const base = { wait: PLAYER.respawnTime, charge: PLAYER.specialChargeRate };

  // ---- special
  const splat = Actor.prototype.splat;
  Actor.prototype.splat = function (by, cause) {
    const ready = this.alive && offline() && this.specialReady();
    splat.call(this, by, cause);
    if (ready) this.special = this.specialCost();
  };

  // ---- easy
  const damage = Actor.prototype.damage;
  Actor.prototype.damage = function (amount, by, source) {
    if (by && by !== this && easy()) {
      const me = G.match.local;
      if (this === me) amount = Math.min(amount * 0.7, this.hp > PLAYER.hp * 0.7 ? this.hp * 0.65 : amount);
      else if (by === me && by.team !== this.team && !me.stats.splats) amount *= 1.35;
    }
    return damage.call(this, amount, by, source);
  };
  const perceive = BotBrain.prototype._perceive;
  BotBrain.prototype._perceive = function () {
    const had = this.target;
    perceive.call(this);
    const me = G.match?.local;
    if (!me || this.target !== me || this.a.team === me.team || !easy()) return;
    const busy = G.actors.some((o) => o !== this.a && o.team === this.a.team && o.alive && o.bot?.target === me);
    if (had !== me && busy && this.a.lastDamage > 1.5) { this.target = null; this.seeTimer = 0; return; }   // someone is on them already
    if (had !== me) this.react += 0.45;   // the first look takes longer: time to see them coming
  };

  // ---- the tube
  const el = document.createElement('div'); el.className = 'wr-lead';
  el.innerHTML = '<div class="wr-lead__tube"><i class="a"></i><i class="b"></i><svg class="w" viewBox="0 0 20 24" preserveAspectRatio="none"><path/></svg><em></em></div><b class="wr-lead__call"></b>';
  const tube = el.firstChild, A = tube.children[0], B = tube.children[1], W = tube.children[2], wave = W.firstChild, call = el.lastChild;
  let share = 0.5, shown = 0.5, side = 0, T = 0, next = 0, callT = 0, match = null, pulse = 0, rush = false;
  const shout = (txt, cls, secs = 1.7, sub = '') => { call.textContent = txt; if (sub) { const t = document.createElement('small'); t.textContent = sub; call.appendChild(t); } call.className = 'wr-lead__call is-on ' + cls; callT = secs; };
  const reset = () => { share = shown = 0.5; side = 0; next = 0; callT = 0; call.className = 'wr-lead__call'; rush = false; PLAYER.respawnTime = base.wait; PLAYER.specialChargeRate = base.charge; el.classList.remove('is-on', 'is-rush', 'is-hidden'); };

  return {
    get share() { return share; },
    update(dt) {
      const m = game.match, live = offline() && m.state === 'playing';
      if (m !== match) { match = m; reset(); }
      if (!live) { if (rush || el.classList.contains('is-on')) reset(); return; }
      if (m.paused) return;
      T += dt;
      // final stretch
      if (!rush && m.time <= FINAL.secs) {
        rush = true; PLAYER.respawnTime = FINAL.wait; PLAYER.specialChargeRate = base.charge * FINAL.charge;
        for (const a of m.actors) if (!a.alive) a.respawnTimer = Math.min(a.respawnTimer, FINAL.wait);
        el.classList.add('is-rush');
        shout(say('FINAL TIDE!', '¡MAREA FINAL!'), 'is-rush', 3, say('Quick returns, double specials', 'Vuelves rápido, especial al doble'));
        G.audio?.play('go_horn', { volume: 0.55, pitch: 1.2 });
      }
      if (!el.isConnected) document.querySelector('.iw-hud .iw-timer')?.appendChild(el);
      el.classList.add('is-on');
      if (callT > 0 && (callT -= dt) <= 0) call.classList.remove('is-on');
      const mine = m.local?.team ?? 0;
      if (T >= next) {
        next = T + 0.25;
        const c = G.paint.coverage(), a = c[mine], b = c[1 - mine];
        share = a + b < 0.01 ? 0.5 : a / (a + b);
        const s = a - b > MARGIN ? 1 : b - a > MARGIN ? -1 : 0, hidden = m.time <= HIDE;
        el.classList.toggle('is-hidden', hidden);
        if (s && s !== side && (hidden || !document.querySelector('.iw-call'))) {   // a soak call-out is up: this one waits for it
          const was = side; side = s;
          if (!hidden && m.duration - m.time > 6) {
            pulse = 1;
            if (s > 0) { shout(was ? say('YOU TAKE THE LEAD!', '¡PASAN ADELANTE!') : say('YOU LEAD!', '¡VAN GANANDO!'), 'is-up'); G.audio?.play('ui_confirm', { volume: 0.7 }); }
            else { shout(was ? say('THEY PASSED YOU!', '¡LOS PASARON!') : say('THEY LEAD!', '¡VAN PERDIENDO!'), 'is-down'); G.audio?.play('ally_splatted', { volume: 0.5 }); }
          }
        }
      }
      shown += (share - shown) * (1 - Math.exp(-4 * dt)); pulse = Math.max(0, pulse - dt * 1.6);
      const p = el.classList.contains('is-hidden') ? 50 : 6 + shown * 88;
      A.style.background = G.teamHex[mine]; B.style.background = G.teamHex[1 - mine];
      A.style.width = p + '%'; W.style.left = p + '%'; wave.setAttribute('fill', G.teamHex[mine]);
      // the two waters meet in a moving swell
      const k = Math.sin(T * 5) * 3, q = Math.cos(T * 3.7) * 3;
      wave.setAttribute('d', `M0 0 H${8 + k} C${14 + q} 6 ${4 - k} 11 ${10 + k} 15 C${14 - q} 19 ${7 + q} 21 ${8 - k} 24 H0 Z`);
      tube.style.scale = String(1 + 0.16 * Math.sin(pulse * Math.PI));
    },
  };
}
