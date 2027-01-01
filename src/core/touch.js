// On-screen controls for touch devices (phones / tablets), driven entirely by Pointer Events.
//
// How it talks to the rest of the game: it writes into the existing Input snapshot rather than being a parallel
// device. Look deltas land in `mouse.dx/dy` — the same field the map cursors read (src/ui/diorama.js, src/ui/hud.js)
// — so those two UIs work on a phone without knowing touch exists, and the camera reads the same field with its own
// gain (touch deltas are screen-bounded pixels; pointer-lock counts are unbounded). Buttons land in `input.touch.*`
// and are folded into the mouse fields by Input.pollTouch().
//
// Two rules this file exists to respect:
//   * ONE listener layer, with geometric hit-testing. Chrome applies implicit pointer capture to whatever element
//     received `pointerdown`, so listeners spread across buttons + canvas would retarget pointermove as soon as a
//     thumb slides off a button. One layer plus maths keeps every gesture correct and makes zones trivially
//     recomputable on resize. Deliberately no setPointerCapture: it does not stop browser gestures and it would
//     steal events from the menus.
//   * Every control stays clear of the screen edges. Android 10+ gesture navigation owns edge swipes, and it wins:
//     a control within ~32dp of an edge eats a `pointercancel` instead of a tap.
import { G } from './ctx.js';
import { TOUCH, PLAYER } from '../config.js';

// Left share of the screen that owns the movement stick. The rest is look / fire / buttons.
const MOVE_ZONE = 0.44;


// Button art: one icon per action, so the pad reads at a glance and needs no translation.
const I = (d) => `<svg viewBox="0 0 32 32" aria-hidden="true">${d}</svg>`;
const ST = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  fire: I(`<path fill="currentColor" d="M16 3c5 7 9 11.5 9 17a9 9 0 0 1-18 0C7 14.500 11 10 16 3z"/><path d="M11.500 20a4.500 4.500 0 0 0 3.800 4.400" fill="none" stroke="#1f6bff" stroke-width="2.400" stroke-linecap="round"/>`),
  jump: I(`<path ${ST} d="M7 18l9-9 9 9M7 26l9-9 9 9"/>`),
  squid: I(`<path fill="currentColor" d="M27 4C17 5 8 12 4.500 25c-.5 2 1 3.200 2.800 2.500C20 23 27 14 27 4z"/><path d="M10 23C15 19 20 14 23 8.500" fill="none" stroke="#1f6bff" stroke-width="2" stroke-linecap="round"/>`),
  sub: I(`<circle cx="15" cy="19" r="9" fill="currentColor"/><path ${ST} d="M20 10l3-4M23 6l3 1"/>`),
  special: I(`<path fill="currentColor" d="M3 24c0-11 7-18 16-18 5 0 8 3 9 7-3-2.500-8-2-9 2-.8 4 3 7 10 7v4H3z"/>`),
  map: I(`<path ${ST} d="M4 8l8-3 8 3 8-3v19l-8 3-8-3-8 3zM12 5v19M20 8v19"/>`),
  cheer: I(`<path ${ST} d="M5 13v6h5l9 5V8l-9 5zM24 12a6 6 0 0 1 0 8"/>`),
  view: I(`<path ${ST} d="M3 16c4-7 8-10 13-10s9 3 13 10c-4 7-8 10-13 10S7 23 3 16z"/><circle cx="16" cy="16" r="4" fill="currentColor"/>`),
  aim: I(`<circle ${ST} cx="16" cy="16" r="10"/><path ${ST} d="M16 2v7M16 23v7M2 16h7M23 16h7"/>`),
  pause: I(`<path ${ST} d="M11 7v18M21 7v18"/>`),
};

// Button layout, anchored to the bottom-right corner (the right thumb's natural arc). x/y are distances from the
// right / bottom edge in units of the step `u`, r is the radius in the same units, so the whole cluster scales
// together. +x = left, +y = up. Tuned on device — these are the numbers to move.
const LAYOUT = [
  { name: 'fire', x: 1.75, y: 2.15, r: 1.75, cls: 'is-fire' },
  { name: 'jump', x: 5.05, y: 1.30, r: 1.20 },
  { name: 'squid', x: 4.85, y: 3.95, r: 1.25, cls: 'is-surf' },
  { name: 'sub', x: 2.20, y: 5.50, r: 1.15 },
  { name: 'special', x: 5.00, y: 6.70, r: 1.20, cls: 'is-special' },
  { name: 'aim', x: 7.55, y: 2.55, r: 1.15, cls: 'is-aim' },
];
// Top-right row: not thumb-arc controls, so they sit on their own line. `top: true` anchors them to the top edge.
const TOP_LAYOUT = [
  { name: 'pause', x: 0.95, y: 0.95, r: 0.95, cls: 'is-small', top: true },
  { name: 'map', x: 3.05, y: 0.95, r: 0.95, cls: 'is-small', top: true },
  { name: 'cheer', x: 5.15, y: 0.95, r: 0.95, cls: 'is-small', top: true },
  { name: 'view', x: 7.25, y: 0.95, r: 0.95, cls: 'is-small', top: true },
];

// Buttons whose press must also reach the game as a one-frame key edge (the controller reads those via wasPressed).
// Levels must NOT go through that path: a synthesized `KeyM` would open and close the map inside a single frame,
// because the controller reads the map as a HELD key.
// Buttons that carry their own gauge (a ring): water for fire, charge for surf and special, throw cost for the bomb.
const GAUGED = new Set(['fire', 'squid', 'special', 'sub']);

const EDGE_CODES = { cheer: 'KeyC', view: 'KeyV' };

// Controls that are NOT levels, so lifting the finger must not clear them: `map` is a latch (nobody has a thumb free
// to hold a map button while dragging) and `pause` is a one-shot action. Every other button is hold-to-use.
const GESTURES = ['touchstart', 'touchmove', 'gesturestart', 'gesturechange'];
const TOUCH_COUNT = ['touchstart', 'touchend', 'touchcancel'];
const NOT_LEVEL = new Set(['map', 'pause', 'aim']);   // aim is a latch: tap to raise the sight, tap to lower it

// Is the PRIMARY pointer a finger? A touchscreen laptop reports maxTouchPoints > 0 but `pointer: fine`, and it wants
// the mouse path — only a device whose main input is a thumb gets on-screen controls.
export function isTouchDevice() {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && (navigator.maxTouchPoints || 0) > 0;
}

// settings.touchControls: 'on' | 'off' force it, 'auto' decides by device.
export function shouldUseTouch(settings) {
  const mode = settings?.touchControls ?? 'auto';
  if (mode === 'on') return true;
  if (mode === 'off') return false;
  return isTouchDevice();
}

export class TouchControls {
  constructor(input) {
    this.input = input;
    this.roles = new Map();        // pointerId -> 'move' | 'look' | 'fire' | 'btn:<name>'
    this.aimAt = new Map();        // pointerId -> last position, for each finger that aims (look and fire at once)
    this.at = new Map();           // pointerId -> where that finger last was, whatever its job
    this.stale = new Set();        // fingers the touch list no longer shows: let go of on the next frame (see _count)
    this.move = { id: null, ox: 0, oy: 0 };
    this.retired = new Set();       // fingers another finger took over from: never adopt those again
    this.buttons = [];             // { name, el, ux, uy, ur, top, cx, cy, r }
    this.u = TOUCH.minStep;
    this.stickR = 1;
    this.enabled = false;          // the game layer is live (in a match, no menu open)
  }

  // ---- lifecycle -------------------------------------------------------------------------------------------------
  mount(parent) {
    const el = (this.el = document.createElement('div'));
    el.className = 'iw-touch';
    for (const b of [...LAYOUT, ...TOP_LAYOUT]) {
      const d = document.createElement('div');
      d.className = 'iw-touch__btn' + (b.cls ? ' ' + b.cls : '');
      d.dataset.btn = b.name;
      d.innerHTML = (GAUGED.has(b.name) ? '<svg class="iw-touch__ring" viewBox="0 0 100 100" aria-hidden="true"><circle r="46" cx="50" cy="50"/><circle class="v" r="46" cx="50" cy="50" pathLength="100"/></svg>' : '') + (ICONS[b.name] || '');
      el.appendChild(d);
      this.buttons.push({ name: b.name, el: d, ux: b.x, uy: b.y, ur: b.r, top: !!b.top, cx: 0, cy: 0, r: 0 });
    }
    const stick = (this.stick = document.createElement('div'));
    stick.className = 'iw-touch__stick';
    stick.innerHTML = '<i></i>';
    el.appendChild(stick);
    this.knob = stick.firstChild;
    parent.appendChild(el);
    // Portrait gate: CSS shows this only when the viewport is taller than it is wide (styles/touch.css). It is not a
    // suggestion — a portrait 4v4 shooter has no horizontal field of view and nowhere to put two thumbs. Mounted as a
    // SIBLING of the control layer, not a child of it: the layer sits at z-index 15 and the menu layer at 20, so a
    // child can never paint over the menus — and the portrait menu is exactly what the gate exists to replace.
    const rotate = document.createElement('div');
    rotate.className = 'iw-touch-rotate';
    rotate.innerHTML = '<div><i>▭</i><b>Turn your phone</b><span>WATER RUMBLE is played sideways.</span></div>';
    parent.appendChild(rotate);
    this.rotateEl = rotate;

    this._bind();
    this._layout();
    return el;
  }

  dispose() {
    this.releaseAll();
    this.el?.remove();
    this.rotateEl?.remove();
    window.removeEventListener('pointerdown', this._onDown, true);
    window.removeEventListener('pointermove', this._onMove, true);
    window.removeEventListener('pointerup', this._onUp, true);
    window.removeEventListener('pointercancel', this._onUp, true);
    for (const n of TOUCH_COUNT) window.removeEventListener(n, this._onCount, true);
    for (const n of GESTURES) window.removeEventListener(n, this._onGesture, true);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onOrient);
    visualViewport?.removeEventListener?.('resize', this._onResize);
  }

  _bind() {
    this._onDown = (e) => this._down(e);
    this._onMove = (e) => this._move(e);
    this._onUp = (e) => this._up(e);
    this._onResize = () => this._layout();
    this._onOrient = () => { this.releaseAll(); this._layout(); };   // otherwise the zones move under the thumb
    // Listeners live on window but every handler bails on `pointerType !== 'touch'`, so a Bluetooth mouse on a tablet
    // stays on the normal pointer-lock path and menu taps (pointerType touch, no button hit, layer not live) pass
    // straight through — nothing here calls preventDefault outside a live match.
    window.addEventListener('pointerdown', this._onDown, true);
    window.addEventListener('pointermove', this._onMove, true);
    window.addEventListener('pointerup', this._onUp, true);
    window.addEventListener('pointercancel', this._onUp, true);
    this._onCount = (e) => this._count(e);
    for (const n of TOUCH_COUNT) window.addEventListener(n, this._onCount, { passive: true, capture: true });
    // In a live match a finger on the game view belongs to the game: no long-press loupe, selection, callout or pinch
    // zoom, any of which would cancel the other fingers. Real HTML buttons (map list, briefcase) keep their taps.
    this._onGesture = (e) => {
      if (!this.enabled || !e.cancelable) return;
      const t = e.target;
      if (e.type.startsWith('gesture') || t?.tagName === 'CANVAS' || t?.closest?.('.iw-touch')) e.preventDefault();
    };
    for (const n of GESTURES) window.addEventListener(n, this._onGesture, { passive: false, capture: true });
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onOrient);
    visualViewport?.addEventListener?.('resize', this._onResize);
  }

  // ---- geometry --------------------------------------------------------------------------------------------------
  _layout() {
    const w = innerWidth, h = innerHeight;
    // Portrait is playable too (the "turned sideways" hint is only a pill that fades).
    this.portrait = h > w;
    // Step unit: driven by the short edge so the cluster keeps its proportions in landscape. Floored at
    // TOUCH.minStep so targets stay thumb-sized rather than being scaled by the UI's --u, which collapses to under
    // half its design size on a phone.
    // upright the cluster has to share a narrow screen with the stick: keep it to a bit over half the width
    let u = Math.max(TOUCH.minStep, Math.min(TOUCH.maxStep, Math.min(w, h) * TOUCH.stepFrac));
    if (this.portrait) u = Math.min(u, w * 0.088);
    this.u = u;
    this.stickR = u * TOUCH.stickR;
    const m = Math.max(u * 0.9, 20);   // absolute floor: the gesture-nav strip is fixed in dp, not in steps
    const cs = this.el ? getComputedStyle(this.el) : null;
    const inset = (k) => (cs && parseFloat(cs.getPropertyValue(k))) || 0;
    const sr = Math.max(m, inset('padding-right') + 6), sb = Math.max(u * 0.8, inset('padding-bottom') + 6), stp = Math.max(8, inset('padding-top'));
    for (const b of this.buttons) {
      b.cx = w - sr - b.ux * u;
      b.cy = b.top ? stp + (this.portrait ? 48 : Math.max(40, w * 0.05)) + b.uy * u : h - sb - b.uy * u;   // below the team bar, so the row never covers the squad drops
      b.r = b.ur * u;
      b.el.style.width = b.el.style.height = `${(b.r * 2).toFixed(1)}px`;
      b.el.style.translate = `${(b.cx - b.r).toFixed(1)}px ${(b.cy - b.r).toFixed(1)}px`;   // `translate` is not scaled by .is-down's `scale`
    }
    if (this.move.id === null) this._hideStick();
  }

  _btnAt(x, y) {
    for (const b of this.buttons) if (Math.hypot(x - b.cx, y - b.cy) <= b.r) return b;
    return null;
  }

  _taken(role) {
    for (const r of this.roles.values()) if (r === role) return true;
    return false;
  }

  // ---- pointer handling ------------------------------------------------------------------------------------------
  _down(e) {
    if (e.pointerType !== 'touch' || !this.input.touch.active) return;
    // The controls are invisible unless the layer is live, so they must be untouchable too — a hidden control that
    // still fires is how a tap lands on a button nobody can see (and, for the map latch, one that then gets wiped).
    if (!this.enabled) return;
    this.retired.delete(e.pointerId); this.stale.delete(e.pointerId);
    const x = e.clientX, y = e.clientY;
    this.at.set(e.pointerId, [x, y]);
    const b = this._btnAt(x, y);
    if (b) {
      const role = b.name === 'fire' ? 'fire' : 'btn:' + b.name;
      // a control still marked as held by another finger lost its release somewhere: the new finger takes it over
      for (const [id, r] of this.roles) if (r === role) { this.retired.add(id); this._drop(id); }
      this.roles.set(e.pointerId, role);
      b.el.classList.add('is-down');
      // every button of the right-thumb cluster also turns the camera when the finger drags from it (fire at once,
      // the others after a small drift so a plain tap never nudges the view)
      if (!b.top) this.aimAt.set(e.pointerId, [x, y, b.name === 'fire']);
      this._press(b.name);
      e.preventDefault();                                        // also suppresses the synthesized mouse events
      return;
    }
    const inLeft = x < innerWidth * MOVE_ZONE && y > innerHeight * TOUCH.topGuard;
    // The left thumb walks. With the stick already held, only a touch right by it replaces it (a lost release); any
    // other finger, anywhere on the screen, turns the camera.
    const nearStick = this.move.id !== null && Math.hypot(x - this.move.ox, y - this.move.oy) < this.stickR * 2.2;
    if (inLeft && (this.move.id === null || nearStick)) {
      if (this.move.id !== null) { this.retired.add(this.move.id); this.roles.delete(this.move.id); }
      this.input.touch.mx = 0; this.input.touch.mz = 0;
      this.roles.set(e.pointerId, 'move');
      this.move.id = e.pointerId;
      this.move.ox = x; this.move.oy = y;
      this._showStick(x, y, x, y);
    } else {
      this.roles.set(e.pointerId, 'look');                       // several fingers may aim: none can lock the others out
      this.aimAt.set(e.pointerId, [x, y, true]);
    }
    e.preventDefault();
  }

  // The touch list says which fingers are really on the glass, so a release iOS swallowed is caught here. The finger that
  // goes is the one missing from that list, matched by where it was, and only on the next frame: the list can arrive just
  // before the normal release of the finger that lifted. (Dropping the oldest at once let go of the walking thumb each
  // time the other thumb came off fire or jump, and the player stopped dead.)
  _count(e) {
    if (this.roles.size <= e.touches.length) return;
    const left = new Set(this.roles.keys());
    for (const t of e.touches) {
      let best = null, bd = Infinity;
      for (const id of left) { const p = this.at.get(id); const d = p ? Math.hypot(t.clientX - p[0], t.clientY - p[1]) : 1e6; if (d < bd) { bd = d; best = id; } }
      if (best !== null) left.delete(best);
    }
    for (const id of left) this.stale.add(id);
  }

  // A moving finger with no job (its role was wiped, say by a menu opening and closing under it) gets one again,
  // instead of staying dead until it is lifted.
  _adopt(e) {
    const id = e.pointerId;
    if (e.pointerType !== 'touch' || !this.enabled || !this.input.touch.active || this.retired.has(id)) return;
    if (e.target?.closest?.('button')) return;   // dragging a list or a menu button is not aiming
    const x = e.clientX, y = e.clientY;
    if (x < innerWidth * MOVE_ZONE && y > innerHeight * TOUCH.topGuard && this.move.id === null) {
      this.roles.set(id, 'move'); this.move.id = id; this.move.ox = x; this.move.oy = y;
      this._showStick(x, y, x, y);
    } else { this.roles.set(id, 'look'); this.aimAt.set(id, [x, y, true]); }
    this.input.touch.fingers = this.roles.size;
  }

  _move(e) {
    const role = this.roles.get(e.pointerId);
    this.stale.delete(e.pointerId);
    if (role === undefined) { this._adopt(e); return; }
    const at = this.at.get(e.pointerId); if (at) { at[0] = e.clientX; at[1] = e.clientY; } else this.at.set(e.pointerId, [e.clientX, e.clientY]);
    if (role !== 'move') {
      // Raw pixels into the field the camera and both map cursors read. The camera applies the touch gain itself
      // (see player.js), which keeps the map cursors' existing screen-normalized feel intact.
      // Each aiming finger keeps its own last position: holding fire while another thumb aims must not jump.
      const p = this.aimAt.get(e.pointerId); if (!p) return;
      if (!p[2]) { if (Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 10) return; p[2] = true; p[0] = e.clientX; p[1] = e.clientY; }
      this.input.mouse.dx += e.clientX - p[0];
      this.input.mouse.dy += e.clientY - p[1];
      p[0] = e.clientX; p[1] = e.clientY;
      return;
    }
    if (role === 'move') {
      let dx = e.clientX - this.move.ox, dy = e.clientY - this.move.oy;
      let m = Math.hypot(dx, dy); const r = this.stickR;
      // the base follows a thumb that runs past the rim, so turning back answers at once instead of passing through
      // a dead stretch first
      const reach = r * 1.25;
      if (m > reach) { const t = 1 - reach / m; this.move.ox += dx * t; this.move.oy += dy * t; dx -= dx * t; dy -= dy * t; m = reach; }
      const k = m > r ? r / m : 1;                               // the knob stays inside the rim
      // flat out well before the rim: a short push of the thumb already runs, only a light one walks
      const v = Math.min(1, Math.max(0, m / r - TOUCH.stickDead) / (TOUCH.stickFull - TOUCH.stickDead)) / Math.max(m, 1e-3);
      this.move.x = dx * v; this.move.y = dy * v;
      this.input.touch.mx = this.move.x;
      this.input.touch.mz = -this.move.y;                        // screen-up is forward
      this._showStick(this.move.ox, this.move.oy, this.move.ox + dx * k, this.move.oy + dy * k);
    }
  }

  _up(e) { this.retired.delete(e.pointerId); this._drop(e.pointerId); }

  _drop(pointerId) {
    const role = this.roles.get(pointerId);
    if (role === undefined) return;
    this.roles.delete(pointerId);
    this.aimAt.delete(pointerId); this.at.delete(pointerId); this.stale.delete(pointerId);
    if (role === 'move') {
      this.move.id = null;
      this.input.touch.mx = 0; this.input.touch.mz = 0;
      this._hideStick();
    } else if (role === 'fire' || role.startsWith('btn:')) {
      const name = role === 'fire' ? 'fire' : role.slice(4);
      // a latch/one-shot is set on press and only a press changes it (pointercancel lands here too, and is a release)
      if (!NOT_LEVEL.has(name)) this.input.touchUp(name);
      for (const b of this.buttons) if (b.name === name) b.el.classList.remove('is-down');
    }
    this.input.touch.fingers = this.roles.size;
  }

  // Press side effects. `fire` is the only level that must survive past the event (it is polled per frame);
  // the movement values are written in _move. Everything else is a toggle or a one-shot.
  _press(name) {
    this.input.touch.fingers = this.roles.size;
    switch (name) {
      case 'fire': this.input.touchDown('fire'); break;
      case 'map': this.input.touchMapToggle(); this._syncMap(); break;
      case 'aim': this.input.touch.aim = !this.input.touch.aim; this._syncMap(); break;
      case 'pause': this.input.onPause?.(); break;
      default:
        this.input.touchDown(name);
        if (EDGE_CODES[name]) this.input.pressCode(EDGE_CODES[name]);
        break;
    }
  }

  _syncMap() {
    for (const b of this.buttons) if (b.name === 'map' || b.name === 'aim') b.el.classList.toggle('is-on', !!this.input.touch[b.name]);
  }

  // Drop every gesture and every held control. Called whenever the layer is invalidated: menu opened, orientation
  // changed, match ended, app backgrounded.
  releaseAll() {
    for (const b of this.buttons) b.el.classList.remove('is-down');
    this.roles.clear();
    this.aimAt.clear(); this.at.clear(); this.stale.clear();
    this.move.id = null;
    this.input.touch.mx = 0; this.input.touch.mz = 0;
    this.input.touch.fingers = 0;
    this.input.touch.fire = false;
    this.input.touch.aim = false;
    this._syncMap();
    this._hideStick();
  }

  // Force the map latch off — a menu opening must not leave it latched, or it springs back open when the menu closes.
  clearMap() { this.input.touch.map = false; this._syncMap(); }

  _showStick(ox, oy, kx, ky) {
    const st = this.stick, r = this.stickR;
    st.classList.add('is-on');
    st.style.width = st.style.height = `${(r * 2).toFixed(1)}px`;
    st.style.transform = `translate3d(${(ox - r).toFixed(1)}px,${(oy - r).toFixed(1)}px,0)`;
    this.knob.style.transform = `translate3d(${(kx - ox).toFixed(1)}px,${(ky - oy).toFixed(1)}px,0)`;
  }
  _hideStick() { this.stick?.classList.remove('is-on'); }

  // rings on the buttons; quantised to 1 % so a still gauge costs no DOM write
  _gauges() {
    const a = G.match?.local; if (!a) return;
    const cost = (a.sub?.inkCost ?? 70) / PLAYER.inkMax, ink = a.ink / PLAYER.inkMax;
    const sp = a.specialFrac();
    this._ring('fire', ink, ink < 0.15);
    this._ring('squid', a.surfE ?? 1, !!a.surfLock);
    this._ring('sub', Math.min(1, ink / Math.max(0.01, cost)), ink < cost);
    this._ring('special', sp, false, sp >= 1);
  }
  _ring(name, v, low, ready = false) {
    const b = this.buttons.find((x) => x.name === name); if (!b) return;
    const q = Math.round(Math.max(0, Math.min(1, v)) * 100), key = q + (low ? 1000 : 0) + (ready ? 2000 : 0);
    if (b.gk === key) return; b.gk = key;
    b.el.style.setProperty('--v', q);
    b.el.classList.toggle('is-low', low); b.el.classList.toggle('is-ready', ready);
  }

  // ---- per-frame -------------------------------------------------------------------------------------------------
  // Gate: a live match with no menu open. Deliberately NOT match.controller.enabled — that clears when the local
  // player is splatted, which is exactly when the map (and super-jump planning) must still work.
  update() {
    if (this.stale.size) for (const id of [...this.stale]) { this.stale.delete(id); this._drop(id); }
    const live = G.mode === 'match' && !!G.match && !G.menus?.current;
    // Arm the portrait gate only when there is something unusable underneath it — a real menu screen or a match.
    // NOT the loading screen: that is where a player looks to see whether the game is coming up at all, and covering
    // it turns "still loading" into "broken" (which is exactly what an earlier version of this gate did). The title
    // screen is left alone too — it advances on a tap anywhere, which portrait does fine.
    const cur = G.menus?.current;
    const armed = (G.mode === 'match' && !!G.match) || (!!cur && cur !== 'loading' && cur !== 'title');
    // Guarded: this runs before the gate below, so an unguarded toggle here is a DOM write every frame of the match
    // whether or not anything changed. classList.toggle is cheap but it is not free, and it is not on the only path.
    if (armed !== this._armed) { this._armed = armed; this.rotateEl?.classList.toggle('is-armed', armed); }
    if (live) this._gauges();
    if (live === this.enabled) return;
    this.enabled = live;
    this.el.classList.toggle('is-live', live);
    this.releaseAll();
    if (!live) this.clearMap();     // otherwise the map latch survives and springs open on the next match
  }
}
