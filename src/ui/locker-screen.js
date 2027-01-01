// The Locker: who you are and what you wear. Surfers live in the street of beach huts (game/cabins.js, drawn in 3D behind
// this screen); clothes, helmets, hats and masks are on the shelves of the beach shop. Mixed into Menus.
import { G } from '../core/ctx.js';
import * as LOOK from '../game/character-style.js';
import { castPresets } from '../game/cast.js';
import { wearable, priceOf, levelNeeded } from '../game/shop.js';
import { es, ES } from './i18n.js';
import { pickLook } from './tile-look.js';
import { shelves, shopPlace, TINTS } from './shelves.js';

// the two colours of each surfer's hut
const PAINT = { dani: ['#16b5b0', '#fff1d6'], bruno: ['#ff6a4d', '#fff1d6'], nina: ['#ff5d52', '#ffe3d6'], rocco: ['#3aa6ff', '#eaf6ff'], marisol: ['#ffb52e', '#fff1d6'], maxi: ['#35b56a', '#f0ffe3'], kiara: ['#ff5f9a', '#ffe3ee'], tobi: ['#2f7df0', '#ffe169'], pipo: ['#ff8f3a', '#fff1d6'], zuri: ['#16b5b0', '#fff1d6'], enzo: ['#e9573f', '#eaf6ff'], abril: ['#ffc23f', '#fff6d8'], tito: ['#5f8cff', '#eaf0ff'],
  kai: ['#1fa2e0', '#fff1d6'], luna: ['#8d63e0', '#e7dcff'], rio: ['#2f7df0', '#fff1d6'], maya: ['#8d63e0', '#e7dcff'], teo: ['#2aa889', '#dcfff2'], sol: ['#3aa6ff', '#ffe169'], max: ['#ff8f3a', '#eaf6ff'], zoe: ['#ff5f9a', '#fff1d6'], nico: ['#35b56a', '#fff1d6'], coral: ['#ff6f5b', '#ffe3d6'], leo: ['#ffb52e', '#ffe9c0'], ivy: ['#4f9a5b', '#e6f7d8'],
  sandia: ['#35b56a', '#ff6a7c'], pina: ['#ffc23f', '#5dbb63'], coco: ['#9a6a42', '#fff1d6'], helado: ['#ff8fb8', '#fff1d6'], solecito: ['#ffc23f', '#ff8a3c'], nube: ['#7cc6f2', '#ffffff'], paleta: ['#ff6a7c', '#ffe169'], limon: ['#f2d53a', '#eaffc0'] };
const FACE = { file: 'assets/cabins/faces.webp', cols: 11, rows: 3 };
const SIX = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2" y="2" width="16" height="16" rx="4" fill="#fff"/><g fill="#2479d8"><circle cx="6.5" cy="6.5" r="1.6"/><circle cx="13.5" cy="6.5" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="6.5" cy="13.5" r="1.6"/><circle cx="13.5" cy="13.5" r="1.6"/></g></svg>';
const ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 4 6.5 10l6 6"/></svg>';
const TICK = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5 8 15l8.500-9.500"/></svg>';
const say = (s) => (ES && es(s)) || s;

// tint: the colour of the shop's awning · rows: shelves (big screens get more) · wide: one place on a phone, in px
const few = (a, b) => (big) => (big ? b : a);
export const LOCKER_TABS = [
  { id: 'kids', label: 'SURFERS', sections: [] },
  { id: 'suit', label: 'COSTUMES', sections: ['suit'], tint: 'blue', rows: (big, px) => (big ? (px > 430 ? 3 : 2) : 2), wide: 62, tall: true },
  { id: 'outfit', label: 'OUTFIT', sections: ['pants', 'top', 'shoe'], tint: 'sun', rows: few(3, 3), wide: 66 },
  { id: 'helm', label: 'HELMETS', sections: ['helm'], tint: 'coral', rows: (big, px) => (big ? Math.max(3, Math.min(5, Math.floor(px / 98))) : 3), wide: 65 },
  { id: 'gorro', label: 'HATS', sections: ['gorro'], tint: 'green', rows: few(3, 3), wide: 70 },
  { id: 'mask', label: 'MASKS', sections: ['mask'], tint: 'violet', rows: few(2, 3), wide: 92 },
];

/** The street behind this screen and the Loadout: one hut per surfer. */
export const surferStreet = (presets, locked, profile) => ({
  n: presets.length,
  pose: { w: 0.92, h: 1.84, x: 0, y: -0.045 },
  hut: (i) => {
    const p = presets[i], toon = p.style.toon, [a, b] = PAINT[p.id] || ['#16b5b0', '#fff1d6'], lv = levelNeeded(profile(), toon);
    return { name: say(p.name), a, b, lock: !locked(i) ? '' : lv ? say(`LEVEL ${lv}`) : priceOf('surfer', toon).toLocaleString('en'), coin: !lv };
  },
  kid: (i, cb) => {
    let live = true;
    const img = new Image(); img.src = `assets/cabins/kids/${presets[i].id}.webp`;
    img.decode().then(() => { if (live) cb(img); }, () => { if (live) cb(null); });
    return { cancel: () => { live = false; } };
  },
});
export const surferPresets = () => [...castPresets(), ...LOOK.PRESETS].filter((p) => p && p.style);

export function installLocker(Menus, { h, clamp, safeCall, restartAnim, prefersReducedMotion }) {
  Object.assign(Menus.prototype, {
    /** The street of surfers behind the Locker and the Loadout. One list for both, so going from one to the other redraws nothing. */
    _openStreet(street, at) {
      const presets = surferPresets(), profile = () => G.game?.profile;
      const list = (this._street ||= surferStreet(presets, (i) => !this._owns('surfer', presets[i].style.toon), profile));
      if (at == null) { const st = this._style(); at = Math.max(0, presets.findIndex((p) => p.style.toon === st.toon && (p.style.char || 'kai') === (st.char || 'kai'))); }
      street.open(list, at);
      return list;
    },

    _scr_locker() {
      const slots = this._lockerSlots();
      const presets = surferPresets();
      const resolve = (st) => { try { return LOOK.resolveStyle({ ...st }, 0); } catch (e) { return { ...st }; } };
      const same = (a, b) => { for (const k in a) if (a[k] !== b[k]) return false; for (const k in b) if (a[k] !== b[k]) return false; return true; };
      const sc = G.game && G.game.showcase, street = sc?.cabins;
      const teamColor = () => (G.teamColors && G.teamColors[0]) || this._accent()[0];
      const profile = () => G.game?.profile;
      let style = this._style();
      // picking a surfer keeps the clothes and water gun you chose
      const dressed = (st) => ({ ...st, top: style.top | 0, shoe: style.shoe | 0, gun: style.gun | 0, guns: style.guns, suit: style.suit | 0, pants: style.pants | 0,
        // a bare-headed surfer keeps no hood; picking a hooded one gives that surfer's own hood back
        hood: st.hood === LOOK.NO_HOOD ? LOOK.NO_HOOD : style.hood === LOOK.NO_HOOD ? 0 : style.hood | 0, helm: style.helm | 0, gorro: style.gorro | 0, mask: style.mask | 0 });
      const wornKid = () => {
        return presets.findIndex((p) => same(resolve(dressed(p.style)), style));
      };
      // the hut the street opens at: yours, or the nearest to a look that is nobody's (the one a new player starts with)
      const homeKid = () => {
        const i = wornKid();
        return i >= 0 ? i : Math.max(0, presets.findIndex((p) => p.id === (style.char || 'kai')));
      };

      // ---- top row: back · tabs · coins
      const tabs = LOCKER_TABS.filter((t) => t.sections.every((k) => slots[k]?.count > 0));
      let tabIdx = 0;
      const back = h('button', { class: 'wr-lk__back', type: 'button', 'aria-label': say('Back'), html: ARROW });
      this._bind(back, { id: 'back', accept: () => this._back() });
      const tabBtns = tabs.map((t, i) => {
        const b = h('button', { class: 'wr-lk__tab' }, h('span', null, t.label));
        this._bind(b, { id: 'ltab-' + t.id, type: 'tab', accept: () => selectTab(i, true) });
        return b;
      });
      const wallet = this._coinsPill();
      const top = h('div', { class: 'wr-lk__top iw-in iw-in--down' }, back, h('div', { class: 'wr-lk__tabs' }, tabBtns), wallet);

      // ---- beside the stage: your name on one side, the surfer on the other
      const nameRow = this._nameRow();
      const who = h('b'), line = h('span'), card = h('div', { class: 'wr-lk__card' }, who, line);
      const bar = this._buyBar(wallet);

      // ---- bottom row: shuffle · faces · done
      const dice = h('button', { class: 'wr-lk__btn wr-lk__dice', 'aria-label': say('SHUFFLE') }, h('i', { html: SIX }), h('span', null, 'Shuffle'));
      this._bind(dice, { id: 'shuffle', accept: () => randomise() });
      const done = h('button', { class: 'wr-lk__btn wr-lk__done' }, h('i', { html: TICK }), h('span', null, 'Done'));
      this._bind(done, { id: 'done', accept: () => { this._sfx('ui_confirm'); this._back(); } });
      const strip = h('div', { class: 'wr-lk__strip' });
      const itName = h('b'), itText = h('span'), info = h('div', { class: 'wr-lk__info' }, itName, itText);
      const bottom = h('div', { class: 'wr-lk__bottom iw-in iw-in--up' }, dice, strip, info, done);
      const shop = shelves(this, h, { pick: (it, t) => tryOn(it, t) });
      const el = h('div', { class: 'iw-screen wr-lk' }, shop.el, top, nameRow, card, bar.el, bottom);

      // ---- the faces: a shortcut to any hut
      let faces = [];
      const locked = (i) => !this._owns('surfer', presets[i].style.toon);
      const fill = () => {
        faces = presets.map((p, i) => {
          const at = `${(i % FACE.cols) / (FACE.cols - 1) * 100}% ${Math.floor(i / FACE.cols) / (FACE.rows - 1) * 100}%`;
          const b = h('button', { class: 'wr-lk__face' + (locked(i) ? ' is-locked' : ''), 'aria-label': p.name }, h('i', { style: { backgroundPosition: at } }));
          b._i = i; b.dataset.cur = 'own';
          this._bind(b, { id: 'face-' + p.id, type: 'face', accept: () => { this._sfx('ui_click'); walkTo(i); } });
          return b;
        });
        strip.replaceChildren(...faces);
      };
      const centre = (i, smooth) => {
        const f = faces[i]; if (!f || !strip.clientWidth) return;
        strip.scrollTo({ left: f.offsetLeft + f.offsetWidth / 2 - strip.clientWidth / 2, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
      };

      // ---- the street
      let list = null, shown = -1, peek = false, mounted = false;
      // the hut in the middle of the screen, while the street moves
      const pass = (i) => {
        if (i === shown) return; shown = i;
        faces.forEach((f, k) => f.classList.toggle('is-on', k === i));
        who.textContent = presets[i].name; line.textContent = presets[i].blurb || '';
        restartAnim(card, 'is-swap');
        if (mounted) { centre(i, true); this._sfx('ui_hover', 0.05); }
      };
      const walkTo = (i, jump) => { i = clamp(i, 0, presets.length - 1); if (i === shown) meet(i); else if (street?.list && street.list === list) { street.goTo(i, jump || prefersReducedMotion()); pass(i); } else { pass(i); meet(i); } };

      // ---- what you wear
      const show = (st, cause) => { if (sc?.setStyle) safeCall(() => sc.setStyle(st, cause)); };
      const untry = () => { if (!bar.item && !peek) return; peek = false; bar.hide(); el.classList.remove('is-buying'); show(style, 'outfit'); };
      const apply = (next, cause) => {
        bar.hide(); el.classList.remove('is-buying'); peek = false;
        next = resolve(next); show(next, cause);
        if (same(next, style)) return false;
        style = next; this._saveStyle(style);
        this._sfx('ui_confirm'); this._sfx('splat_small', 0.06);
        return true;
      };
      // you stopped at a hut: that surfer comes out to the stage
      const meet = (i) => {
        const p = presets[i], toon = p.style.toon, look = dressed(p.style);
        pass(i);
        if (!locked(i)) { apply(look, 'preset'); if (street) street.worn = i; return; }
        // locked: try it on; coins are spent only with the BUY button
        const lv = levelNeeded(profile(), toon);
        show(resolve(look), 'preset');
        if (lv) { bar.hide(); el.classList.remove('is-buying'); peek = true; line.textContent = `Opens at level ${lv}`; return; }
        el.classList.add('is-buying');
        bar.show('surfer', toon, p.name, () => {
          apply(dressed(p.style), 'preset'); faces[i].classList.remove('is-locked');
          if (street) { street.worn = i; street.relabel(); }
        });
      };
      const randomise = () => {
        this._sfx('ui_toggle'); restartAnim(dice, 'is-roll');
        if (tabs[tabIdx].sections.length) {
          // in the shop: clothes of yours, the same surfer
          const roll = wearable(profile(), LOOK.randomStyle(Math.random)), next = { ...style };
          for (const k of ['suit', 'pants', 'top', 'shoe', 'helm', 'gorro', 'mask']) next[k] = roll[k] | 0;
          apply(next, 'random'); shop.refresh();
          const on = shop.tiles.find((t) => worn(t._item)); if (on) { shop.mark(on._item); shop.reveal(on); tell(on._item, on._item.i ? 'You are wearing it.' : ''); }
          return;
        }
        // another surfer of yours, and a walk to their hut
        const mine = presets.map((_, i) => i).filter((i) => !locked(i) && i !== shown);
        const i = mine[(Math.random() * mine.length) | 0];
        if (i == null) return;
        const roll = wearable(profile(), LOOK.randomStyle(Math.random)), keep = {};
        for (const k of ['suit', 'pants', 'top', 'shoe', 'helm', 'gorro', 'mask']) keep[k] = roll[k] | 0;
        style = resolve({ ...style, ...keep }); this._saveStyle(style);
        walkTo(i);
      };

      // ---- the shop: everything on shelves, tried on the surfer on the stage
      const goods = (tab) => tab.sections.flatMap((key, row) => Array.from({ length: slots[key].count }, (_, i) => ({
        id: `${key}-${i}`, key, i, name: say(slots[key].names?.[i] || ''), short: i || row ? '' : say(tab.sections.length > 1 ? '' : 'Nothing'), price: this._owns(key, i) ? 0 : priceOf(key, i),
        img: i || ['suit', 'pants', 'top', 'shoe'].includes(key) ? `assets/shop/${key}-${i}.webp` : '', ...(tab.sections.length > 1 ? { row, at: i } : {}),
      })));
      const worn = (it) => (style[it.key] | 0) === it.i;
      const tell = (it, text) => { itName.textContent = slots[it.key].names?.[it.i] || ''; itText.textContent = text; restartAnim(info, 'is-swap'); };
      const buying = (on) => { el.classList.toggle('is-buying', on); if (on) info.append(bar.el); };
      const tryOn = (it, t) => {
        const cause = slots[it.key].cause, look = pickLook(it.key, it.i, style);
        shop.mark(it); shop.reveal(t); restartAnim(t, 'is-pick');
        if (!this._owns(it.key, it.i)) {
          // not yours yet: see how it looks; coins are spent only with the BUY button
          this._sfx('ui_click'); show(resolve(look), cause);
          bar.show(it.key, it.i, '', () => { it.price = 0; apply(pickLook(it.key, it.i, style), cause); shop.refresh(); tell(it, 'You are wearing it.'); });
          buying(true); tell(it, 'This is how it looks on you.');
          return;
        }
        if (!apply(look, cause)) this._sfx('ui_click');
        shop.refresh(); tell(it, it.i ? 'You are wearing it.' : '');
      };

      // ---- tabs
      const selectTab = (i, sound) => {
        if (i < 0 || i >= tabs.length) { if (sound) this._sfx('ui_error', 0.15); return false; }
        if (i === tabIdx && mounted) return false;
        untry();
        const tab = tabs[i], kids = !tab.sections.length;
        tabIdx = i; this._lockerTab = i;
        tabBtns.forEach((b, k) => b.classList.toggle('is-sel', k === i));
        el.classList.toggle('is-shop', !kids);
        if (kids) { el.append(bar.el); if (street) { street.aside = 0; street.tint = null; } }
        else {
          if (street) street.tint = TINTS[tab.tint];
          const list = goods(tab);
          place(); shop.show(list, { ...tab, worn });
          restartAnim(shop.el, 'is-in');
          const on = list.find(worn) || list[0];
          tell(on, on.i ? 'You are wearing it.' : '');
        }
        place();
        if (sound) this._sfx('ui_toggle');
        return true;
      };
      fill();

      // arrows along the shelves; off the last one, to the buttons below
      const shopNav = (dir, f) => {
        const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir]; if (!d) return false;
        const c = +f.style.gridColumn.split(' ')[0] + d[0], r = +f.style.gridRow.split(' ')[0] + d[1];
        const to = shop.tiles.find((t) => +t.style.gridColumn.split(' ')[0] === c && +t.style.gridRow.split(' ')[0] === r);
        if (to) { this._moveFocus(to, dir); shop.reveal(to); return true; }
        if (dir === 'up') { this._setFocus(tabBtns[tabIdx]); return true; }
        if (dir === 'down') { this._setFocus(bar.item ? bar.el.querySelector('button') : done); return true; }
        return true;
      };
      // where the street fits between the two rows, and where the cards go beside the stage
      const place = () => {
        if (!el.isConnected || !street) return;
        const W = innerWidth, H = innerHeight, t = top.offsetTop + top.offsetHeight, b = bottom.offsetTop;
        street.room.top = t + 4; street.room.bottom = b - 4;
        const o = street.layout(W, H, street.room.top, street.room.bottom);
        if (el.classList.contains('is-shop')) { shop.place(shopPlace(street, W, H, { left: top.offsetLeft, right: W - top.offsetLeft - top.offsetWidth, top: t })); }
        el.style.setProperty('--stage', `${Math.round(o.side)}px`); el.style.setProperty('--deck', `${Math.round(o.y)}px`);
      };
      const onSize = () => { place(); centre(shown, false); };

      return {
        el, noCursor: true,
        initial: () => (tabs[tabIdx].sections.length ? shop.tiles.find((t) => worn(t._item)) || shop.tiles[0] : faces[homeKid()]),
        afterMount: () => {
          if (sc?.showLocker) safeCall(() => sc.showLocker(style, teamColor(), this._loadout().weapon));
          const at = homeKid(), mine = wornKid();
          if (street) { street.onMove = pass; street.onSettle = meet; list = this._openStreet(street, at); street.worn = mine; }
          place(); pass(at); centre(at, false);
          if (mine < 0) { who.textContent = 'Your surfer'; line.textContent = 'The one you have now.'; }
          selectTab(clamp(this._lockerTab || 0, 0, tabs.length - 1)); mounted = true;
          if (street) street.shift = street.aside;   // straight there, no walk, when it opens on the shop
          addEventListener('resize', onSize);
        },
        onNav: (dir) => {
          if (dir === 'tab_prev' || dir === 'tab_next') { if (selectTab(tabIdx + (dir === 'tab_next' ? 1 : -1), true)) this._setFocus(tabs[tabIdx].sections.length ? shop.tiles.find((t) => worn(t._item)) || shop.tiles[0] : faces[shown]); return true; }
          if (dir === 'alt') { randomise(); return true; }
          const f = this._focus;
          if ((dir === 'left' || dir === 'right') && f?._i != null) {
            const at = street?.list && street.list === list ? street.goal : shown, to = at + (dir === 'right' ? 1 : -1);
            if (to < 0 || to >= presets.length) return false;   // on to the buttons beside the faces
            walkTo(to); this._setFocus(faces[to]); return true;
          }
          if (f?._item) return shopNav(dir, f);
          if (dir === 'down' && f && f._i == null && f !== dice && f !== done && tabs[tabIdx].sections.length) { this._setFocus(shop.tiles.find((t) => worn(t._item)) || shop.tiles[0]); return true; }
          if (dir === 'down' && f && f._i == null && f !== dice && f !== done) { this._setFocus(faces[shown] || dice); return true; }
          if (dir === 'up' && f?._i != null && bar.item) { this._setFocus(bar.el.querySelector('button')); return true; }
          return false;
        },
        destroy: () => {
          removeEventListener('resize', onSize);
          untry();
          if (street) { street.onMove = street.onSettle = null; street.tint = null; street.close(); }
          const inp = nameRow._input;
          if (document.activeElement === inp) inp.blur();
          // the loadout / online hub keep the kid on the pedestal; the lobby takes the stage back itself
          if (sc && !['loadout', 'online', 'lobby'].includes(this.current)) safeCall(() => sc.hide());
        },
      };
    },
  });
}
