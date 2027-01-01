// The "loading" screen of the menus while the game opens. Nothing of its own: what you see is #boot (index.html, moved by
// dive.js), which is up before the menus exist.
export function installLoading(Menus, { h }) {
  Menus.prototype._scr_loading = () => ({ el: h('div', { class: 'iw-screen' }), noCursor: true, covers: () => true });
}
