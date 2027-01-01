// Loading screen, after Brayan's layout: his beach picture full screen; logo and label top left, bar with a lifebuoy that
// follows the real loading progress bottom left, one tip next to it, two navy corners (styles/boot.css).
// ?introp=0..1 pins the progress (screenshots).
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const PIN = Q.has('introp') ? Math.max(0, Math.min(1, +Q.get('introp'))) : null;
const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);
const TIP_LIST = [
  ['Keep moving and work as a team to soak more ground!', '¡Mantente en movimiento y trabaja en equipo para mojar más terreno!'],
  ['Take the giant sand castle and use the piers to get behind the other team!', '¡Toma el castillo de arena gigante y usa los muelles para flanquear al equipo rival!'],
  ['Ride your own water to move faster and refill your tank.', 'Deslízate por tu agua para ir más rápido y recargar el tanque.'],
  ['In Soak War, the team that covers more ground wins.', 'En Guerra de agua gana el equipo que moje más suelo.'],
  ['In Zone Control the zone moves: keep up with it.', 'En Control de zona la zona se mueve: no la pierdas.'],
];

export function installLoading(Menus, { h }) {
  Object.assign(Menus.prototype, {
    _scr_loading() {
      const fill = h('i', { class: 'bt-fill' }), buoy = h('i', { class: 'bt-buoy' });
      const pct = h('span', { class: 'bt-pct', translate: 'no' }, '0%');
      const bar = h('div', { class: 'bt-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': this._loading.label }, h('span', { class: 'bt-track' }, fill), buoy);
      const tip = TIP_LIST[Math.floor(Math.random() * TIP_LIST.length)];
      const el = h('div', { class: 'iw-screen bt' },
        h('img', { class: 'bt-art', src: 'assets/brand/boot-beach.webp', alt: '', draggable: 'false' }),
        h('i', { class: 'bt-corner bt-corner--tl' }), h('i', { class: 'bt-corner bt-corner--br' }),
        h('div', { class: 'bt-brand' }, h('img', { src: 'assets/menu/logo.webp', alt: 'Water Rumble', draggable: 'false' }),
          h('b', null, T('LOADING MATCH • SOAK WAR', 'CARGANDO PARTIDA • GUERRA DE AGUA'))),
        h('div', { class: 'bt-load' }, h('div', { class: 'bt-row' }, h('span', null, T('LOADING…', 'CARGANDO…')), pct), bar),
        h('div', { class: 'bt-tip' }, h('p', null, h('b', null, T('TIP:', 'CONSEJO:')), ' ', T(...tip))));
      let last = -1;
      return {
        el, noCursor: true,
        setLabel: (t) => { bar.setAttribute('aria-label', t); },
        tick: () => {
          const pr = Math.round((PIN ?? this._loading.shown) * 100);
          if (pr === last) return;
          last = pr;
          fill.style.width = `${pr}%`;
          buoy.style.left = `${pr}%`;
          pct.textContent = `${pr}%`;
          bar.setAttribute('aria-valuenow', String(pr));
        },
      };
    },
  });
}
