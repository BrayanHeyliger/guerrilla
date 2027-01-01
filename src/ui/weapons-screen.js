// The Loadout: every water gun hangs in the beach shop (shelves.js); the one you touch goes to your surfer's hands on the
// stage, with its numbers, its colour, your bomb and your special beside it. Mixed into Menus.
import { G } from '../core/ctx.js';
import * as LOOK from '../game/character-style.js';
import { priceOf } from '../game/shop.js';
import { es, ES } from './i18n.js';
import { shelves, shopPlace, TINTS } from './shelves.js';

const say = (s) => (ES && es(s)) || s;
const STATS = [['range', 'Range'], ['damage', 'Damage'], ['rate', 'Fire rate'], ['mobility', 'Mobility'], ['paint', 'Area']];
const ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12.500 4 6.500 10l6 6"/></svg>';
const PLAY = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="#fff"><path d="M5 3.200v13.600a1 1 0 0 0 1.500.900l11-6.800a1 1 0 0 0 0-1.800l-11-6.800A1 1 0 0 0 5 3.200Z"/></svg>';
const SWAP = '<svg viewBox="0 0 12 20" aria-hidden="true" fill="none" stroke="#8ff0e0" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7.500 6 3.500l4 4M2 12.500l4 4 4-4"/></svg>';

export function installWeapons(Menus, { h, clamp, safeCall, restartAnim, KIT_LINES, SUB_ICONS, specialIcon }) {
  Menus.prototype._scr_loadout = function (opts = {}) {
    const inPractice = !!safeCall(() => this.api.isPractice && this.api.isPractice());
    const Ws = this._weapons(), order = this._weaponOrder().filter((id) => Ws[id]);
    const sc = G.game?.showcase, street = sc?.cabins;
    let equipped = this._loadout().weapon, shown = equipped;
    // "NEW" stickers for weapons the player hasn't looked at yet (the original four count as seen)
    const s0 = this._settings();
    const seen = new Set(Array.isArray(s0.seenWeapons) ? s0.seenWeapons : ['shooter', 'roller', 'charger', 'blaster']);
    const markSeen = (id) => { if (seen.has(id)) return; seen.add(id); this._setSetting('seenWeapons', [...seen]); };
    const hold = (id, style) => safeCall(() => sc?.showLoadout?.(id, G.teamColors?.[0], style || G.game?.profile?.style));

    // ---- top row
    const back = h('button', { class: 'wr-lk__back', 'aria-label': say('Back'), html: ARROW });
    this._bind(back, { id: 'back', accept: () => this._back() });
    const wallet = this._coinsPill(), bar = this._buyBar(wallet), buyBtn = bar.el.querySelector('button');
    const top = h('div', { class: 'wr-lk__top iw-in iw-in--down' }, back, h('h2', { class: 'wr-ar__title' }, 'LOADOUT'), wallet);

    // ---- the chosen gun: name, numbers, colour
    const badge = h('span', { class: 'wr-ar__eq' }), name = h('b', { class: 'wr-ar__name' });
    const stats = STATS.map(([k, label]) => { const fill = h('u'), was = h('s'); return { k, fill, was, row: [h('span', null, label), h('i', null, was, fill)] }; });
    const COLS = LOOK.GUN_SKINS, paint = (i) => (COLS[i] ? COLS[i].a : '#f3e7c9');
    const colorOf = (id) => { const st = this._style(); return (st.guns?.[id] ?? st.gun) | 0; };
    const swatches = COLS.map((_, i) => {
      const b = h('button', { class: 'wr-ar__sw', 'aria-label': say(LOOK.GUN_SKIN_NAMES[i]) }, h('i', { style: { background: paint(i) } }), h('span', null, LOOK.GUN_SKIN_NAMES[i]));
      this._bind(b, { id: 'col-' + i, accept: () => {
        const st = this._style(), next = { ...st, guns: { ...(st.guns || {}), [shown]: i } };   // every gun remembers its own colour
        this._saveStyle(next); this._sfx('ui_confirm'); restartAnim(b, 'is-pick'); tick(); hold(shown, next);
      } });
      return b;
    });
    const tick = () => swatches.forEach((b, i) => b.classList.toggle('is-on', i === colorOf(shown)));
    const colorText = h('b', null, 'Color');
    const colorBtn = h('button', { class: 'wr-ar__color' }, h('span', null, [1, 2, 3, 4].map((i) => h('i', { style: { background: paint(i) } }))), colorText);
    const coloring = (on) => { panel.classList.toggle('is-coloring', on); colorText.textContent = on ? 'Done' : 'Color'; if (on) tick(); };
    this._bind(colorBtn, { id: 'colorbtn', accept: () => { this._sfx('ui_click'); coloring(!panel.classList.contains('is-coloring')); } });
    const panel = h('div', { class: 'wr-ar__panel iw-in' }, badge, name, h('div', { class: 'wr-ar__stats' }, stats.flatMap((s) => s.row)), h('div', { class: 'wr-ar__sws' }, swatches), colorBtn, bar.el);

    // ---- bomb and special: a touch goes on to the next one
    const kit = (id, all, now, icon, set) => {
      const ic = h('i'), nm = h('b'), ln = h('span');
      const el = h('button', { class: 'wr-ar__kit' }, ic, h('span', { class: 'wr-ar__kt' }, nm, ln), h('em', { html: SWAP }));
      const draw = () => { const x = now(); ic.innerHTML = icon(x.id); nm.textContent = x.name; ln.textContent = KIT_LINES[x.id] || ''; };
      const step = (d) => { const i = all.indexOf(now().id); safeCall(() => this.api.setLoadout?.({ [set]: all[(i + d + all.length) % all.length] })); this._sfx('ui_toggle'); draw(); restartAnim(el, 'is-pick'); };
      this._bind(el, { id, type: 'row', accept: () => step(1) });
      el._step = step; draw();
      return el;
    };
    const subBtn = kit('subpick', this.api.subOrder || ['bomb'], () => this._sub(), (id) => SUB_ICONS[id] || SUB_ICONS.bomb, 'sub');
    const spBtn = kit('specialpick', this.api.specialOrder || Object.keys(this._specials()), () => this._special(), (id) => specialIcon(id), 'special');

    // ---- practice: from the menu it starts a solo session; mid-practice it drops you back in
    const goPractice = () => {
      if (this._starting) return;
      if (inPractice) { this._resume(); return; }
      this._starting = true; this._sfx('splat_big');
      this._runWipe(() => { this._starting = false; safeCall(() => this.api.startPractice?.()); if (this.current === 'loadout') this.show(null, { instantLeave: true }); });
    };
    const practice = h('button', { class: 'wr-lk__btn wr-lk__done' }, h('i', { html: PLAY }), h('span', null, inPractice ? 'Back to practice' : 'Practice'));
    this._bind(practice, { id: 'practice', accept: () => { this._sfx('ui_confirm'); goPractice(); } });
    const bottom = h('div', { class: 'wr-lk__bottom iw-in iw-in--up' }, subBtn, spBtn, h('div', { class: 'wr-ar__gap' }), practice);

    // ---- the shelves
    const goods = order.map((id) => ({ id, name: say(Ws[id].name), img: `assets/shop/gun-${id}.webp`, price: this._owns('weapon', id) ? 0 : priceOf('weapon', id), isNew: !seen.has(id) }));
    const render = () => {
      const w = Ws[shown], eq = Ws[equipped], mine = this._owns('weapon', shown), on = shown === equipped;
      name.textContent = w.name; badge.textContent = on ? 'Equipped' : `vs ${say(eq.name)}`; badge.classList.toggle('is-vs', !on);
      for (const s of stats) { s.fill.style.width = `${clamp(w.stats?.[s.k] || 0) * 100}%`; s.was.hidden = on; s.was.style.width = `${clamp(eq.stats?.[s.k] || 0) * 100}%`; }
      colorBtn.hidden = !mine; coloring(false); markSeen(shown);
    };
    const choose = (it, t) => {
      shown = it.id; shop.mark(it); shop.reveal(t); restartAnim(t, 'is-pick'); t.querySelector('.wr-sh__new')?.remove();
      if (!this._owns('weapon', it.id)) {
        // see it in your surfer's hands; coins are spent only with the BUY button
        this._sfx('ui_click'); render(); hold(it.id);
        bar.show('weapon', it.id, '', () => { it.price = 0; choose(it, t); });
        return;
      }
      bar.hide();
      if (equipped !== it.id) { equipped = it.id; safeCall(() => this.api.setLoadout?.({ weapon: it.id })); this._sfx('ui_confirm'); this._sfx('splat_small'); } else { this._sfx('ui_click'); hold(it.id); }
      shop.refresh(); render();
    };
    const shop = shelves(this, h, { pick: choose });
    const el = h('div', { class: 'iw-screen wr-lk wr-arms' }, shop.el, top, panel, bottom);

    const place = () => {
      if (!el.isConnected || !street) return;
      const W = innerWidth, H = innerHeight, t = top.offsetTop + top.offsetHeight, e = top.offsetLeft;
      street.room.top = t + 4; street.room.bottom = bottom.offsetTop - 4;
      street.layout(W, H, street.room.top, street.room.bottom);
      const pw = Math.round(H >= 600 ? Math.min(330, W * 0.25) : Math.min(212, W * 0.27));
      const b = shopPlace(street, W, H, { left: e, right: e, top: t });
      b.panel = pw + (H >= 600 ? 22 : 10) - b.post;   // the closed part of the front, behind the numbers
      shop.place(b);
      panel.style.width = `${pw}px`; panel.style.top = `${b.y + b.roof * 0.5}px`; panel.style.maxHeight = `${b.h - b.roof * 0.5 - 4}px`;
    };
    const near = () => shop.tiles.find((t) => t._item.id === shown) || shop.tiles[0];
    return {
      el, noCursor: true,
      initial: () => near(),
      // opened straight from practice play (L / View): back goes back into the game
      onBack: opts.quick ? () => { if (performance.now() - this._shownAt > 200) this._resume(); } : undefined,
      afterMount: () => {
        if (street) { street.onMove = street.onSettle = null; this._openStreet(street); street.tint = TINTS.teal; }
        place();
        shop.show(goods, { tint: 'teal', rows: (big, px) => (big ? Math.max(3, Math.min(5, Math.floor(px / 98))) : 3), wide: 80, worn: (it) => it.id === equipped });
        render();
        if (street && !street.k01) street.shift = street.aside;
        addEventListener('resize', place);
      },
      onNav: (dir) => {
        if (dir === 'alt') { this._press(practice); goPractice(); return true; }
        const f = this._focus;
        if (f?._item) {
          const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir]; if (!d) return false;
          const c = parseInt(f.style.gridColumn, 10) + d[0], r = parseInt(f.style.gridRow, 10) + d[1];
          const to = shop.tiles.find((t) => parseInt(t.style.gridColumn, 10) === c && parseInt(t.style.gridRow, 10) === r);
          if (to) { this._moveFocus(to, dir); shop.reveal(to); return true; }
          if (dir === 'left') { this._setFocus(bar.item ? buyBtn : colorBtn); return true; }
          if (dir === 'up') { this._setFocus(back); return true; }
          if (dir === 'down') { this._setFocus(subBtn); return true; }
          return true;
        }
        if (dir === 'down' && f === back) { this._setFocus(near()); return true; }
        if (dir === 'right' && (f === buyBtn || f === colorBtn)) { this._setFocus(near()); return true; }
        if (dir === 'up' && (f === practice || f === subBtn || f === spBtn)) { this._setFocus(near()); return true; }
        return false;
      },
      destroy: () => {
        removeEventListener('resize', place);
        if (street) { street.tint = null; street.close(); }
      },
    };
  };
}
