// The main menu, the same on web, iPhone and iPad: your own surfer large on the float, the huts out of focus behind
// (game/beach.js draws them), one big Play and a row of glass buttons. Mixed into Menus.
import { G } from '../core/ctx.js';
import { isAppLayout } from './app.js';

export const LOGO_URL = 'assets/menu/logo.webp';
const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);
const GUN = '<svg viewBox="0 0 64 64"><path fill="currentColor" d="M6 24h34v-6h10v6h8v10H44l-3 6h-9l-4 16H16l4-18H6z"/><path fill="currentColor" d="M22 9h14a4 4 0 0 1 4 4v7H20v-8a3 3 0 0 1 2-3z"/></svg>';
const WHEEL = '<svg viewBox="0 0 64 64"><g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="32" cy="28" r="20" stroke-width="5"/><path d="M32 8V48M12 28H52M18 14L46 42M46 14L18 42" stroke-width="3"/><path d="M32 28L20 58M32 28L44 58" stroke-width="5"/></g></svg>';
const ASK = '<svg viewBox="0 0 64 64"><path d="M21 24Q21 11 32.500 11Q44 11 44 22.500Q44 30 35.500 33.500Q32 35 32 41" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><circle cx="32" cy="54" r="5" fill="currentColor"/></svg>';
// two swells, each drawn twice side by side so they can run without a seam
const swell = (cls, d) => `<svg class="${cls}" viewBox="0 0 800 60" preserveAspectRatio="none"><path fill="currentColor" d="${d}"/></svg>`;
const WATER = swell('hm-play__w1', 'M0 22C50 6 100 6 150 20S250 36 300 22 370 12 400 22 500 6 550 20 650 36 700 22 770 12 800 22V60H0Z') + swell('hm-play__w2', 'M0 30C40 20 90 18 130 30S230 42 280 30 360 22 400 30 490 18 530 30 630 42 680 30 760 22 800 30V60H0Z');

export function installHome(Menus, { h, GLYPHS, fmtInt, weaponIcon }) {
  Menus.prototype._scr_main = function () {
    const app = isAppLayout();
    // an iPad gets the same places as the iPhone (Online and Ranking)
    const full = app || (document.documentElement.classList.contains('is-touchui') && innerWidth > innerHeight);
    const prof = this._profile();
    const lo = this._loadout();
    const W = this._weapons()[lo.weapon];
    const make = (id, cls, accept, ...body) => { const b = h('button', { class: cls }, ...body); this._bind(b, { id, accept: () => { this._sfx('ui_confirm'); accept(); } }); return b; };
    const btn = (id, cls, to, ...body) => make(id, cls, () => this._go(to), ...body);

    const play = btn('play', 'hm-play', 'mode', h('i', { class: 'hm-play__water', html: WATER }), h('i', { class: 'hm-play__tri' }),
      h('span', null, h('b', null, T('PLAY', 'JUGAR')), h('small', null, T('Soak War · Zone · Tide · Boss', 'Guerra de agua · Zona · Marea · Jefe'))));
    const place = (id, label, icon, to) => (typeof to === 'function' ? make : btn)(id, 'hm-dk', to, h('i', { html: icon }), h('span', null, label));
    const dock = h('nav', { class: 'hm-dock' },
      place('loadout', T('Loadout', 'Armas'), GUN, 'loadout'),
      place('locker', T('Locker', 'Vestidor'), GLYPHS.hanger, 'locker'),
      place('plaza', T('The Plaza', 'La Plaza'), WHEEL, () => this.api.openPlaza?.()),   // the fair you walk around in
      full ? place('rooms', 'Online', GLYPHS.users, 'rooms') : null,
      full ? place('ranking', 'Ranking', GLYPHS.crown, 'ranking') : null);
    [...dock.children].forEach((b, n) => b.style.setProperty('--i', n));

    const avatar = h('span', { class: 'hm-me__av' });
    this._portraitInto(avatar, { kind: 'head', size: 160 });
    const xpT = Math.max(0, Math.min(1, prof.xp / Math.max(1, prof.xpToNext)));
    const me = h('div', { class: 'hm-me', title: `${fmtInt(prof.xp)} / ${fmtInt(prof.xpToNext)} XP` }, avatar,
      h('div', { class: 'hm-me__who' }, h('div', null, h('b', { translate: 'no' }, prof.name), h('small', null, `LV. ${prof.level}`)),
        h('i', { class: 'hm-me__bar' }, h('i', { style: `width:${(xpT * 100).toFixed(0)}%` }))));
    const round = (id, label, icon, go) => { const b = make(id, 'hm-rb', go, h('i', { html: icon })); b.setAttribute('aria-label', label); b.title = label; return b; };
    const top = h('div', { class: 'hm-top' },
      round('settings', T('Settings', 'Ajustes'), GLYPHS.gear, () => this._go('settings')),
      // starts the guided match; the written controls stay under Settings and Pause
      round('howto', T('How to play', 'Cómo jugar'), ASK, () => { if (this.api.startGuide) this.api.startGuide(); else this._go('howto'); }),
      me, btn('coins', 'hm-coins', 'locker', h('i'), h('span', null, fmtInt(G.game?.profile?.coins || 0))));
    const side = h('div', { class: 'hm-side' }, this._missionsButton(),
      btn('kit', 'hm-kit', 'loadout', h('i', { html: weaponIcon(W.model || W.kind || lo.weapon) }), h('span', null, h('small', null, T('Your gear', 'Tu equipo')), h('b', null, W.name))));

    const el = h('div', { class: 'iw-screen iw-main hm' + (app ? ' wr-app' : '') },
      h('img', { class: 'hm-logo', src: LOGO_URL, alt: 'Water Rumble', draggable: 'false' }), play, dock, top, side, h('div', { class: 'hm-ver' }, `v${this._version()}`));
    const sc = G.game?.showcase;
    if (sc) setTimeout(() => { if (this.current === 'main') { try { sc.showHome(G.game.profile.style, G.teamColors[0], this._loadout().weapon); } catch (e) { console.warn('[home] surfer', e); } } }, 60);
    return {
      el, wrap: true, initial: play,
      onBack: () => {},   // this is the first screen
      destroy: () => { if (sc && !['main', 'loadout', 'locker'].includes(this.current) && sc.mode === 'home') sc.hide(); },
    };
  };
}
