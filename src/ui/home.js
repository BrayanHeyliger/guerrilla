// The main menu, the same on web and iPhone: logo, a glass panel with Play and the other places, who you are and your
// coins, the current loadout, and your own surfer standing on a wooden stand behind it. Mixed into Menus by menus.js.
import { G } from '../core/ctx.js';
import { isAppLayout } from './app.js';

export const LOGO_URL = 'assets/logo/water-rumble-logo.svg';
const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);
const GUN = '<svg viewBox="0 0 64 64"><path fill="currentColor" d="M6 24h34v-6h10v6h8v10H44l-3 6h-9l-4 16H16l4-18H6z"/><path fill="#22446a" d="M10 27h22v3H10z"/><path fill="currentColor" d="M22 10h14a4 4 0 0 1 4 4v8H20v-9a3 3 0 0 1 2-3z"/></svg>';

export function installHome(Menus, { h, GLYPHS, fmtInt, weaponIcon }) {
  Menus.prototype._scr_main = function () {
    const app = isAppLayout();
    const prof = this._profile();
    const lo = this._loadout();
    const W = this._weapons()[lo.weapon];
    const btn = (id, cls, to, ...body) => {
      const b = h('button', { class: cls }, ...body);
      this._bind(b, { id, accept: () => { this._sfx('ui_confirm'); this._go(to); } });
      return b;
    };
    const tile = (id, label, icon, to, tone) => btn(id, `wr-tile wr-tile--${tone}`, to, h('i', { html: icon }), h('span', null, label));

    // "How to play" starts the guided match; the written controls stay under Settings and Pause
    const guideTile = () => {
      const b = h('button', { class: 'wr-tile wr-tile--sun' }, h('i', { html: GLYPHS.question }), h('span', null, T('How to play', 'Cómo jugar')));
      this._bind(b, { id: 'howto', accept: () => { this._sfx('ui_confirm'); if (this.api.startGuide) this.api.startGuide(); else this._go('howto'); } });
      return b;
    };

    const play = btn('play', 'wr-hplay', 'mode', h('i', { class: 'wr-hplay__tri' }),
      h('span', null, h('b', null, T('PLAY', 'JUGAR')),
        h('span', { class: 'wr-hplay__modes' }, h('small', null, T('Soak War · Zone · Tide · Boss', 'Guerra de agua · Zona · Marea · Jefe final')))));
    const panel = h('nav', { class: 'wr-panel wr-glass' }, play,
      tile('loadout', T('Loadout', 'Armas'), GUN, 'loadout', 'sky'),
      tile('locker', T('Locker', 'Vestidor'), GLYPHS.hanger, 'locker', 'aqua'),
      guideTile(),
      tile('settings', T('Settings', 'Ajustes'), GLYPHS.gear, 'settings', 'mint'),
      app ? tile('rooms', T('Online', 'Online'), GLYPHS.users, 'rooms', 'coral') : null,
      app ? tile('ranking', 'Ranking', GLYPHS.crown, 'ranking', 'sand') : null,
      tile('credits', T('Credits', 'Créditos'), GLYPHS.star, 'credits', 'violet' + (app ? '' : ' wr-tile--wide')),
      app ? tile('privacy', T('Privacy', 'Privacidad'), GLYPHS.check, 'privacy', 'violet') : null);

    const avatar = h('span', { class: 'wr-pill__av' });
    this._portraitInto(avatar, { kind: 'head', size: 160 });
    const xpT = Math.max(0, Math.min(1, prof.xp / Math.max(1, prof.xpToNext)));
    const me = h('div', { class: 'wr-pill wr-glass' }, avatar,
      h('div', { class: 'wr-pill__who' }, h('b', null, prof.name),
        h('span', null, `LV. ${prof.level}`), h('small', null, `${fmtInt(prof.xp)} / ${fmtInt(prof.xpToNext)} XP`),
        h('i', { class: 'wr-pill__bar' }, h('i', { style: `width:${(xpT * 100).toFixed(0)}%` }))),
      btn('coins', 'wr-pill__coins', 'locker', h('i'), h('span', null, fmtInt(G.game?.profile?.coins || 0))));
    const kit = btn('kit', 'wr-kit wr-glass', 'loadout', h('small', null, T('CURRENT LOADOUT', 'TU EQUIPO')),
      h('span', null, h('i', { html: weaponIcon(W.model || W.kind || lo.weapon) }), h('b', null, W.name)));

    // bubbles drifting up the beach: left %, size in --u, seconds, delay
    const bubbles = [[47, 3.2, 11, -2], [55, 1.8, 9, -6], [61, 2.6, 13, -9], [78, 4, 12, -4], [86, 2, 10, -7], [93, 2.8, 14, -1], [40, 1.6, 8, -5]]
      .map(([x, s, d, w]) => h('i', { class: 'wr-home__bubble', style: `left:${x}%;width:calc(var(--u) * ${s});height:calc(var(--u) * ${s});animation-duration:${d}s;animation-delay:${w}s` }));
    const el = h('div', { class: 'iw-screen iw-main wr-home' + (app ? ' wr-app' : '') },
      bubbles, h('i', { class: 'wr-home__splash' }),
      h('img', { class: 'wr-logo', src: LOGO_URL, alt: 'Water Rumble', draggable: 'false' }),
      panel, me, kit, h('div', { class: 'wr-ver' }, `v${this._version()}`));
    // your surfer, feet on the stand, behind the menu
    const sc = G.game?.showcase;
    if (sc) setTimeout(() => { if (this.current === 'main') { try { sc.showHome(G.game.profile.style, G.teamColors[0], this._loadout().weapon); } catch (e) { console.warn('[home] surfer', e); } } }, 60);
    return {
      el, wrap: true, initial: play,
      onBack: () => { if (!app) { this._sfx('ui_back'); this.show('title', { back: true }); } },
      destroy: () => { if (sc && !['main', 'loadout', 'locker'].includes(this.current) && sc.mode === 'home') sc.hide(); },
    };
  };
}
