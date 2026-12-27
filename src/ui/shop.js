// The shop screen (game coins only). Mixed into Menus by menus.js; prices and ownership live in game/shop.js.
import { G } from '../core/ctx.js';
import * as LOOK from '../game/character-style.js';
import { SHOP_HELMETS, priceOf, owns } from '../game/shop.js';
import { isAppLayout } from './app.js';

const coin = '<i class="wr-coin"></i>';
const money = (n) => n.toLocaleString('es');
export const SHOP_TABS = [['suit', 'TRAJES'], ['helm', 'CASCOS'], ['clothes', 'ROPA'], ['weapon', 'ARMAS']];
export const shopTabFor = (slot) => (slot === 'pants' || slot === 'top' || slot === 'shoe' ? 'clothes' : slot);

export function installShop(Menus, { h, GLYPHS, weaponIcon }) {
  Object.assign(Menus.prototype, {
    _owns(slot, i) { return owns(G.game?.profile, slot, i); },
    _priceTag(price) { return h('span', { class: 'wr-price', html: coin + money(price) }); },

    _scr_shop() {
      let tab = this._shopTab || 'suit', gen = 0, confirm = null;
      const handles = [];
      const sc = G.game?.showcase;
      const Ws = this._weapons();
      const names = { suit: LOOK.SUIT_NAMES, pants: LOOK.BOTTOM_NAMES, top: LOOK.TOP_NAMES, shoe: LOOK.SHOE_NAMES };
      const range = (slot, n) => Array.from({ length: n - 1 }, (_, k) => ({ slot, i: k + 1, name: slot === 'helm' ? SHOP_HELMETS[k].name : names[slot][k + 1] }));
      const itemsOf = (t) => {
        if (t === 'suit') return range('suit', LOOK.SUITS.length);
        if (t === 'helm') return range('helm', SHOP_HELMETS.length + 1);
        if (t === 'clothes') return [...range('pants', LOOK.BOTTOMS.length), ...range('top', LOOK.TOPS.length), ...range('shoe', LOOK.SHOE_COLORS.length)];
        return this._weaponOrder().filter((id) => Ws[id]).map((id) => ({ slot: 'weapon', i: id, name: Ws[id].name }));
      };
      const worn = (it) => (it.slot === 'weapon' ? this._loadout().weapon === it.i : (this._style()[it.slot] | 0) === it.i);

      const coins = h('div', { class: 'wr-coins' });
      const grid = h('div', { class: 'wr-grid' });
      const paint = (card, it) => {
        const state = card.querySelector('.wr-state');
        const on = worn(it), mine = this._owns(it.slot, it.i);
        card.classList.toggle('is-on', on);
        card.classList.toggle('is-confirm', confirm === card);
        if (confirm === card) state.textContent = '¿COMPRAR?';
        else if (on) state.textContent = 'PUESTO';
        else if (!mine) state.innerHTML = coin + money(priceOf(it.slot, it.i));
        else state.textContent = priceOf(it.slot, it.i) ? 'USAR' : 'GRATIS';
      };
      const cards = [];
      const repaint = () => {
        coins.innerHTML = coin + money(G.game?.profile?.coins || 0);
        for (const [card, it] of cards) paint(card, it);
      };
      const equip = (it) => {
        if (it.slot === 'weapon') { this.api.setLoadout?.({ weapon: it.i }); show(it.i); return; }
        const style = this._style();
        // tapping what you are wearing takes it off again
        const next = { ...style, [it.slot]: (style[it.slot] | 0) === it.i ? 0 : it.i };
        if (it.slot === 'pants' || it.slot === 'top' || it.slot === 'shoe') next.suit = 0;   // the piece has to show
        this._saveStyle(next);
        sc?.setStyle?.(this._style(), it.slot === 'helm' ? 'hair' : 'outfit');
      };
      // your surfer stands beside the shop and wears whatever you touch, before you pay for it
      const teamColor = () => G.teamColors?.[0];
      const show = (weapon) => { try { sc?.showLocker?.(this._style(), teamColor(), weapon || this._loadout().weapon); } catch (e) { console.warn('[shop] surfer', e); } };
      const tryOn = (it) => {
        if (!sc) return;
        if (it.slot === 'weapon') { show(it.i); return; }
        const style = { ...this._style(), [it.slot]: it.i };
        if (it.slot !== 'helm' && it.slot !== 'suit') style.suit = 0;   // a costume would hide the piece being tried
        sc.setStyle?.(style, it.slot === 'helm' ? 'hair' : 'outfit');
      };
      const press = (card, it) => {
        if (this._owns(it.slot, it.i)) { confirm = null; equip(it); this._sfx('ui_confirm'); repaint(); return; }
        // two taps to spend coins, so a stray one never does
        tryOn(it);
        const missing = priceOf(it.slot, it.i) - (G.game?.profile?.coins || 0);
        if (missing > 0) { confirm = null; repaint(); this._sfx('ui_error'); this.toast(`Te faltan ${money(missing)} monedas`); return; }
        if (confirm !== card) { confirm = card; this._sfx('ui_click'); repaint(); return; }
        confirm = null;
        if (this.api.buyItem?.(it.slot, it.i)?.ok) { equip(it); this._sfx('ui_confirm'); this._sfx('splat_small'); }
        repaint();
      };
      const picture = (card, it) => {
        const art = card.querySelector('.wr-art');
        if (it.slot === 'weapon') { const w = Ws[it.i]; art.innerHTML = w.thumb ? `<img src="${w.thumb}" alt="">` : weaponIcon(w.kind || it.i); return; }
        if (!sc?.portrait) return;
        const g = gen, head = it.slot === 'helm';
        const style = { ...this._style(), helm: 0, suit: 0, [it.slot]: it.i };
        const hd = sc.portrait({ style, color: G.teamColors?.[0], kind: head ? 'head' : 'body', size: head ? 176 : 224, weapon: this._loadout().weapon }, (cv) => {
          if (cv && g === gen && card.isConnected) { art.innerHTML = ''; art.appendChild(cv); }
        });
        if (hd) handles.push(hd);
      };
      const cancel = () => { gen++; for (const hd of handles.splice(0)) hd.cancel?.(); };
      const fill = () => {
        cancel(); confirm = null; cards.length = 0; grid.innerHTML = ''; grid.scrollTop = 0;
        show();   // back to what you are really wearing
        for (const it of itemsOf(tab)) {
          const card = h('button', { class: 'wr-item' }, h('span', { class: 'wr-art' }), h('b', null, it.name), h('span', { class: 'wr-state' }));
          this._bind(card, { id: `shop-${it.slot}-${it.i}`, accept: () => press(card, it) });
          cards.push([card, it]); grid.appendChild(card);
        }
        repaint();
        for (const [card, it] of cards) picture(card, it);
      };
      const chips = SHOP_TABS.map(([id, label]) => {
        const b = this._btn({ id: 'shoptab-' + id, label, cls: 'wr-pill' + (id === tab ? ' is-on' : ''), accept: () => { tab = this._shopTab = id; chips.forEach((c) => c.classList.toggle('is-on', c === b)); fill(); } });
        return b;
      });
      const back = this._btn({ id: 'back', label: '‹ VOLVER', cls: 'wr-pill wr-back', accept: () => this._back() });
      const top = h('div', { class: 'wr-top' }, coins, back);
      const card = h('div', { class: 'wr-card' }, h('div', { class: 'wr-head' }, h('h2', null, 'TIENDA'), h('div', { class: 'wr-chips' }, chips)), grid,
        h('p', null, 'Ganas monedas jugando. Sin dinero real.'));
      const el = h('div', { class: 'iw-screen wr-app wr-sub wr-shop' }, isAppLayout() ? this._appShell('shop', top, card) : [top, card]);
      return { el, wrap: true, initial: back, onBack: () => { this._sfx('ui_back'); this.show('main', { back: true }); }, afterMount: fill, destroy: () => { cancel(); if (sc && !['main', 'loadout', 'locker', 'shop'].includes(this.current)) sc.hide?.(); } };
    },
  });
}
