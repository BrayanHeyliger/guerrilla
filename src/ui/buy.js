// Buying with game coins, right where the item is (Locker and Loadout). Prices and ownership live in game/shop.js.
import { G } from '../core/ctx.js';
import { priceOf, owns } from '../game/shop.js';

const coin = '<i class="wr-coin"></i>';
const money = (n) => Math.round(n).toLocaleString('en');

export function installBuy(Menus, { h }) {
  Object.assign(Menus.prototype, {
    _owns(slot, i) { return owns(G.game?.profile, slot, i); },
    _priceTag(price) { return h('span', { class: 'wr-price', html: coin + money(price) }); },

    /** your coins, shown on the screens where you can spend them */
    _coinsPill() {
      const el = h('div', { class: 'wr-coins wr-wallet' });
      el.update = () => { el.innerHTML = coin + money(G.game?.profile?.coins || 0); };
      el.update();
      return el;
    },

    /** the BUY bar. show(slot, i, name, done) offers one item; nothing is spent until BUY itself is pressed. */
    _buyBar(wallet) {
      const name = h('b'), label = h('span'), btn = h('button', { class: 'wr-buy__btn' }, label);
      const el = h('div', { class: 'wr-buy' }, name, btn);
      let item = null;
      const hide = () => { item = null; el.classList.remove('is-on'); };
      const show = (slot, i, title, done) => {
        item = { slot, i, done };
        const price = priceOf(slot, i), missing = price - (G.game?.profile?.coins || 0);
        name.textContent = title;
        el.classList.toggle('is-short', missing > 0);
        label.innerHTML = missing > 0 ? `NEED ${coin}${money(missing)} MORE` : `BUY ${coin}${money(price)}`;
        el.classList.add('is-on');
      };
      this._bind(btn, { id: 'buy', accept: () => {
        if (!item) return;
        const { slot, i, done } = item;
        const r = this.api.buyItem?.(slot, i);
        if (!r?.ok) { this._sfx('ui_error'); this.toast('Win matches to earn more coins'); return; }
        hide(); wallet?.update();
        this._sfx('ui_confirm'); this._sfx('splat_small', 0.06);
        done();
      } });
      return { el, show, hide, get item() { return item; } };
    },
  });
}
