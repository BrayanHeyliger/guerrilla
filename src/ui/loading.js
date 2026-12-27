// Loading screen: the sunset cover (our surfers on the beach) with a real progress bar (styles/water.css, .wr-load).
// ?introp=0..1 pins the progress (screenshots).
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const PIN = Q.has('introp') ? Math.max(0, Math.min(1, +Q.get('introp'))) : null;

export function installLoading(Menus, { h }) {
  Object.assign(Menus.prototype, {
    _scr_loading() {
      const fill = h('i', { class: 'wr-load__fill' });
      const bar = h('div', { class: 'wr-load__bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': this._loading.label }, fill);
      const img = h('img', { class: 'wr-load__img', src: 'assets/brand/cover-sunset.jpg', alt: 'WATER RUMBLE', width: '2000', height: '924', draggable: 'false' });
      const el = h('div', { class: 'iw-screen wr-load' }, h('div', { class: 'wr-load__frame' }, img, bar));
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
