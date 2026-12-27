// Loading screen: one of two painted covers with a real progress bar. They take turns: one launch shows A, the next B
// (styles/water.css, .wr-load). Only the cover being shown is downloaded and decoded.
// ?introp=0..1 pins the progress and ?cover=a|b pins the picture (screenshots).
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const PIN = Q.has('introp') ? Math.max(0, Math.min(1, +Q.get('introp'))) : null;
const KEY = 'wr.cover';   // the cover the last launch showed

let cover = null;         // chosen once per launch
function pickCover() {
  if (cover) return cover;
  if (Q.get('cover') === 'a' || Q.get('cover') === 'b') return (cover = Q.get('cover'));
  let last = null; try { last = localStorage.getItem(KEY); } catch (e) { /* private mode: always A */ }
  cover = last === 'a' ? 'b' : 'a';
  try { localStorage.setItem(KEY, cover); } catch (e) { /* nothing to remember with */ }
  return cover;
}

export function installLoading(Menus, { h }) {
  Object.assign(Menus.prototype, {
    _scr_loading() {
      const c = pickCover();
      const fill = h('i', { class: 'wr-load__fill' });
      const bar = h('div', { class: 'wr-load__bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': this._loading.label }, fill);
      const img = h('img', { class: 'wr-load__img', src: `assets/brand/cover-${c}.jpg`, alt: 'WATER RUMBLE', width: '2000', height: '924', draggable: 'false' });
      const el = h('div', { class: `iw-screen wr-load wr-load--${c}` }, h('div', { class: 'wr-load__frame' }, img, bar));
      let last = -1;
      return {
        el, noCursor: true,
        setLabel: (t) => { bar.setAttribute('aria-label', t); },
        tick: () => {
          const pr = Math.round((PIN ?? this._loading.shown) * 100);
          if (pr === last) return;
          last = pr;
          fill.style.transform = `scaleX(${pr / 100})`;
          bar.setAttribute('aria-valuenow', String(pr));
        },
      };
    },
  });
}
