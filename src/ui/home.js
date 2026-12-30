// The main menu, the same on web and iPhone, laid out after Brayan's picture: navy panel with the logo, Play and the
// other places; who you are, your coins and loadout over the beach; your own surfer on the painted stand. Mixed into Menus.
import { G } from '../core/ctx.js';
import { isAppLayout } from './app.js';

export const LOGO_URL = 'assets/menu/logo.webp';
const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);
const GUN = '<svg viewBox="0 0 64 64"><path fill="currentColor" d="M6 24h34v-6h10v6h8v10H44l-3 6h-9l-4 16H16l4-18H6z"/><path fill="#22446a" d="M10 27h22v3H10z"/><path fill="currentColor" d="M22 10h14a4 4 0 0 1 4 4v8H20v-9a3 3 0 0 1 2-3z"/></svg>';

export function installHome(Menus, { h, GLYPHS, fmtInt, weaponIcon }) {
  Menus.prototype._scr_main = function () {
    const app = isAppLayout();
    // an iPad gets the same places as the iPhone (Online, Ranking, and the privacy policy Apple wants inside the app)
    const full = app || (document.documentElement.classList.contains('is-touchui') && innerWidth > innerHeight);
    const prof = this._profile();
    const lo = this._loadout();
    const W = this._weapons()[lo.weapon];
    const btn = (id, cls, to, ...body) => {
      const b = h('button', { class: cls }, ...body);
      this._bind(b, { id, accept: () => { this._sfx('ui_confirm'); this._go(to); } });
      return b;
    };
    let n = 0;
    const tileBody = (label, icon) => [h('i', { html: icon }), h('span', null, label)];
    const tile = (id, label, icon, to, tone) => { const b = btn(id, `hm-tile is-${tone}`, to, ...tileBody(label, icon)); b.style.setProperty('--i', n++); return b; };
    // "How to play" starts the guided match; the written controls stay under Settings and Pause
    const guideTile = () => {
      const b = h('button', { class: 'hm-tile is-sky' }, ...tileBody(T('How to play', 'Cómo jugar'), GLYPHS.question));
      b.style.setProperty('--i', n++);
      this._bind(b, { id: 'howto', accept: () => { this._sfx('ui_confirm'); if (this.api.startGuide) this.api.startGuide(); else this._go('howto'); } });
      return b;
    };

    const play = btn('play', 'hm-play', 'mode', h('i', { class: 'hm-play__tri' }),
      h('span', null, h('b', null, T('PLAY', 'JUGAR')), h('small', null, T('Soak War · Zone · Tide · Boss', 'Guerra de agua · Zona · Marea · Jefe final'))));
    const tiles = h('div', { class: 'hm-tiles' + (full ? '' : ' is-five') },
      tile('loadout', T('Loadout', 'Armas'), GUN, 'loadout', 'sky'),
      tile('locker', T('Locker', 'Vestidor'), GLYPHS.hanger, 'locker', 'coral'),
      full ? tile('rooms', T('Online', 'Online'), GLYPHS.users, 'rooms', 'sky') : null,
      full ? tile('ranking', 'Ranking', GLYPHS.crown, 'ranking', 'gold') : null,
      guideTile(),
      tile('settings', T('Settings', 'Ajustes'), GLYPHS.gear, 'settings', 'sky'),
      tile('credits', T('Credits', 'Créditos'), GLYPHS.star, 'credits', 'sky'),
      full ? tile('privacy', T('Privacy', 'Privacidad'), GLYPHS.check, 'privacy', 'sky') : null);
    const panel = h('nav', { class: 'hm-panel' },
      h('i', { class: 'hm-panel__rings' }), h('i', { class: 'hm-panel__wave' }),
      h('img', { class: 'hm-logo', src: LOGO_URL, alt: 'Water Rumble', draggable: 'false' }), play, tiles);

    const avatar = h('span', { class: 'hm-me__av' });
    this._portraitInto(avatar, { kind: 'head', size: 160 });
    const xpT = Math.max(0, Math.min(1, prof.xp / Math.max(1, prof.xpToNext)));
    const me = h('div', { class: 'hm-me' }, avatar,
      h('div', { class: 'hm-me__who' }, h('b', { translate: 'no' }, prof.name),
        h('span', null, h('span', null, `LV. ${prof.level}`), h('small', null, `${fmtInt(prof.xp)} / ${fmtInt(prof.xpToNext)} XP`)),
        h('i', { class: 'hm-me__bar' }, h('i', { style: `width:${(xpT * 100).toFixed(0)}%` }))),
      btn('coins', 'hm-me__coins', 'locker', h('i'), h('span', null, fmtInt(G.game?.profile?.coins || 0))));
    const kit = btn('kit', 'hm-kit', 'loadout', h('i', { html: weaponIcon(W.model || W.kind || lo.weapon) }),
      h('span', null, h('small', null, T('CURRENT LOADOUT', 'TU EQUIPO')), h('b', null, W.name)));

    // La Plaza: the fair you walk around in (a card of its own, over the beach, so the menu grid keeps its two rows)
    const plaza = btn('plaza', 'hm-plaza', 'main', h('i', { html: GLYPHS.star }),
      h('span', null, h('b', null, T('THE PLAZA', 'LA PLAZA')), h('small', null, T('Walk around the water fair', 'Pasea por la feria'))));
    this._bind(plaza, { id: 'plaza', accept: () => { this._sfx('ui_confirm'); this.api.openPlaza?.(); } });

    const EDGE = '<svg viewBox="0 0 100 640" preserveAspectRatio="none"><polygon class="hm-edge__cyan" points="88,0 78,120 96,108 66,270 80,262 46,420 62,410 26,640 34,640 70,404 56,412 90,252 76,260 100,100 86,110 96,0"/><polygon class="hm-edge__coral" points="80,0 68,130 86,118 56,280 70,272 36,430 52,420 14,640 26,640 62,414 46,424 80,262 66,270 96,108 78,120 92,0"/></svg>';
    const el = h('div', { class: 'iw-screen iw-main hm' + (app ? ' wr-app' : '') },
      panel, h('i', { class: 'hm-edge', html: EDGE }), me, this._missionsButton(), plaza, kit, h('div', { class: 'hm-ver' }, `v${this._version()}`));
    // your surfer, standing on the stand painted in the picture
    const sc = G.game?.showcase;
    if (sc) setTimeout(() => { if (this.current === 'main') { try { sc.showHome(G.game.profile.style, G.teamColors[0], this._loadout().weapon); } catch (e) { console.warn('[home] surfer', e); } } }, 60);
    return {
      el, wrap: true, initial: play,
      onBack: () => { if (!app) { this._sfx('ui_back'); this.show('title', { back: true }); } },
      destroy: () => { if (sc && !['main', 'loadout', 'locker'].includes(this.current) && sc.mode === 'home') sc.hide(); },
    };
  };
}
