// The beach shop: a hut with its front open and everything on shelves, so many things are in view at once. It is plain
// DOM: the browser itself scrolls it, which is as smooth as an iPhone gets, and each thing is one small picture
// (assets/shop) made ahead of time, so no surfer has to be built just to show a helmet.
//   const shop = shelves(menus, h, { pick(item) }) → { el, show(items, { tint, rows, tall, worn }), place(box), mark(item), worn(fn), refresh() }
//   item: { id, name, img, price, lock, row? }   row: fixed shelf (clothes keep one shelf per kind)
import { es, ES } from './i18n.js';

const say = (s) => (ES && es(s)) || s;
const money = (n) => Math.round(n).toLocaleString('en');
export const TINTS = { coral: '#ff6a58', blue: '#2f7df0', teal: '#12b0aa', sun: '#ffb52e', green: '#35b56a', violet: '#8d63e0' };
const GO = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
// nothing on: an empty wooden stand
const NONE = '<svg viewBox="0 0 60 60" aria-hidden="true"><defs><radialGradient id="wrst" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#ffe3b8"/><stop offset=".6" stop-color="#e2b27c"/><stop offset="1" stop-color="#b9814a"/></radialGradient></defs><rect x="27" y="38" width="6" height="18" fill="#b9814a"/><rect x="16" y="54" width="28" height="5" rx="2.500" fill="#a8713d"/><ellipse cx="30" cy="24" rx="16" ry="19" fill="url(#wrst)"/></svg>';

export function shelves(menus, h, { pick }) {
  const grid = h('div', { class: 'wr-sh__grid' });
  const scroll = h('div', { class: 'wr-sh__scroll' }, grid);
  const back = h('div', { class: 'wr-sh__back' });
  const arrow = (d, cls, label, path) => h('button', { class: 'wr-sh__go ' + cls, type: 'button', tabindex: '-1', 'aria-label': say(label), html: GO(path), onclick: () => { menus._sfx('ui_click'); scroll.scrollBy({ left: d * scroll.clientWidth * 0.9, behavior: 'smooth' }); } });
  const prev = arrow(-1, 'is-prev', 'Back', 'M12.500 4 6.500 10l6 6'), next = arrow(1, 'is-next', 'More', 'M7.500 4l6 6-6 6');
  const el = h('div', { class: 'wr-sh' }, h('div', { class: 'wr-sh__front' }), h('div', { class: 'wr-sh__in' }, back, scroll, h('div', { class: 'wr-sh__shade' })), h('div', { class: 'wr-sh__roof' }), prev, next);
  let items = [], tiles = [], rows = 3, cols = 1, opt = {}, box = null, isWorn = () => false;

  const ends = () => {
    const left = scroll.scrollLeft, max = scroll.scrollWidth - scroll.clientWidth;
    prev.classList.toggle('is-off', left < 8); next.classList.toggle('is-off', left > max - 8);
  };
  scroll.addEventListener('scroll', ends, { passive: true });
  // a mouse wheel moves the shelves sideways
  scroll.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) scroll.scrollLeft += e.deltaY; }, { passive: true });

  const label = (t) => {
    const it = t._item, worn = isWorn(it), name = h('b', null, it.short || it.name);
    t._label.className = 'wr-sh__lb' + (worn ? ' is-worn' : it.price ? ' is-price' : '');
    t._label.replaceChildren(name, ...(it.price && !worn ? [h('em', { html: `<i class="wr-coin"></i>${money(it.price)}` })] : []));
    t.classList.toggle('is-worn', worn);
  };
  // a name that does not fit keeps its first word; the whole name is always in the bar below
  const fit = () => {
    for (const t of tiles) {
      const b = t._label.firstChild; if (!b) continue;
      b.style.fontSize = '';
      const room = () => b.clientWidth / b.scrollWidth;
      if (b.scrollWidth <= b.clientWidth + 1) continue;
      const w = b.textContent.split(' '); if (room() < 0.78 && w.length > 1 && w[0].length > 3) b.textContent = w[0];
      if (b.scrollWidth > b.clientWidth + 1) b.style.fontSize = `${Math.max(9, parseFloat(getComputedStyle(b).fontSize) * room() - 0.3).toFixed(1)}px`;
    }
  };

  const layout = () => {
    if (!box || !opt.rows) return;
    const big = box.H >= 600, panel = box.panel || 0, inW = box.w - box.post * 2 - panel, inH = box.h - box.roof;
    rows = opt.rows(big, inH); if (!big && rows > 2 && inH / rows < 50) rows = 2;   // a browser with its bar on show: fewer and bigger
    const rh = inH / rows, lanes = tiles.every((t) => (t._item.row ?? 0) < rows), want = opt.wide * (big ? 1.55 : 1);
    const fitN = Math.max(3, Math.round(inW / Math.max(want, 52)));
    cols = fitN;
    const st = el.style;
    st.left = `${box.x}px`; st.top = `${box.y}px`; st.width = `${box.w}px`; st.height = `${box.h}px`;
    st.setProperty('--post', `${box.post}px`); st.setProperty('--roof', `${box.roof}px`); st.setProperty('--rh', `${rh}px`); st.setProperty('--cw', `${inW / cols}px`);
    st.setProperty('--panel', `${panel}px`); st.setProperty('--rail', `${big ? 44 : 19}px`);
    el.classList.toggle('is-big', big);
    back.replaceChildren(...Array.from({ length: rows }, () => h('div', { class: 'wr-sh__row' })));
    grid.style.gridTemplateRows = `repeat(${rows}, ${rh}px)`;
    tiles.forEach((t, i) => { const r = lanes ? t._item.row : null; t.style.gridRow = r != null ? r + 1 : (i % rows) + 1; t.style.gridColumn = r != null ? t._item.at + 1 : Math.floor(i / rows) + 1; });
    requestAnimationFrame(() => { fit(); ends(); });
  };

  return {
    el, scroll, get tiles() { return tiles; }, get rows() { return rows; },
    /** new things on the shelves. opts: tint, rows(big, height) → n, wide: width of one place on a phone, worn(item) */
    show(list, o) {
      items = list; opt = o; isWorn = o.worn;
      el.dataset.tint = o.tint; el.classList.toggle('is-tall', !!o.tall);
      tiles = items.map((it) => {
        const t = h('button', { class: 'wr-sh__it', 'aria-label': it.name }, it.img ? h('img', { src: it.img, alt: '', decoding: 'async', draggable: 'false' }) : h('span', { class: 'wr-sh__none', html: NONE }), h('span', { class: 'wr-sh__lb' }));
        t._item = it; t._label = t.lastChild; t.dataset.cur = 'own'; label(t);
        if (it.isNew) t.appendChild(h('span', { class: 'wr-sh__new', 'aria-label': say('NEW!') }));
        menus._bind(t, { id: `sh-${it.id}`, type: 'item', accept: () => pick(it, t) });
        return t;
      });
      grid.replaceChildren(...tiles); scroll.scrollLeft = 0;
      layout();
      const on = tiles.find((t) => isWorn(t._item)); this.mark(on?._item || items[0], false); this.reveal(on, false);
    },
    place(b) { box = b; layout(); },
    mark(it) { for (const t of tiles) t.classList.toggle('is-on', t._item === it); },
    /** bring a thing into view */
    reveal(t, smooth = true) {
      if (!t) return;
      const l = t.offsetLeft, r = l + t.offsetWidth, a = scroll.scrollLeft, w = scroll.clientWidth;
      if (l < a + 4 || r > a + w - 4) scroll.scrollTo({ left: l + t.offsetWidth / 2 - w / 2, behavior: smooth ? 'smooth' : 'auto' });
      ends();
    },
    refresh() { tiles.forEach(label); requestAnimationFrame(fit); },
    tile: (it) => tiles.find((t) => t._item === it),
  };
}

/** Where the shop stands: left of the surfer, from under the top row down to the deck. Also moves the street over. */
export function shopPlace(street, W, H, { left, right, top }) {
  const big = H >= 600, side = street.hero.side, hx = W - right - side * (big ? 1.25 : 1.04);
  street.aside = (hx - W / 2) / W;
  const x = left, w = Math.round(hx - side * (big ? 1.12 : 1.0) - x), y = top + (big ? 8 : 4), b = street.deckY(big ? 1.9 : 2.1);
  return { x, y, w, h: Math.round(b - y), H, post: big ? 30 : 15, roof: big ? 38 : 21 };
}
