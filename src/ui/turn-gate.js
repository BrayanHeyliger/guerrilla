// Held upright in a browser: Water Rumble is laid out for a phone on its side (the iPhone app never turns upright), so
// this card covers the menus and the match and turns the screen. On Android one tap goes full screen and lies the game
// down even with the phone's own rotation switched off. Where a browser cannot do that (Safari on iPhone) the card asks
// for the phone to be turned by hand, and "continue like this" stays as the way out for a phone that will not turn.
import { G } from '../core/ctx.js';

const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);

let flight = null;
/** Full screen, then landscape. Call it from a tap's release; resolves true when the screen was locked sideways. */
export function goSideways() {
  return flight || (flight = (async () => {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation.lock('landscape');
      return true;
    } catch { return false; } finally { flight = null; }
  })());
}

/** The card. Whoever mounts it toggles `is-armed` on it; the style sheet shows it only on an upright screen. */
export function makeTurnGate() {
  const el = document.createElement('div');
  el.className = 'wr-turn';
  el.innerHTML = `<div class="wr-turn__card"><i class="wr-turn__phone"><i></i></i>
    <h2>${T('Turn it sideways', 'Ponlo de lado')}</h2><p>${T('Water Rumble is played sideways.', 'Water Rumble se juega de lado.')}</p>
    <button type="button" class="wr-turn__go">${T('TURN THE GAME', 'GIRAR EL JUEGO')}</button>
    <button type="button" class="wr-turn__skip">${T('Continue like this', 'Seguir así')}</button></div>`;
  const text = el.querySelector('p'), upright = () => innerHeight > innerWidth;
  const byHand = () => {
    el.classList.add('is-byhand');
    text.textContent = T('Turn your phone with your hand. If nothing happens, switch off its rotation lock.', 'Gira el teléfono con la mano. Si no pasa nada, quita el bloqueo de giro.');
  };
  if (!screen.orientation?.lock || !document.documentElement.requestFullscreen) byHand();
  el.querySelector('.wr-turn__go').addEventListener('click', async () => {
    const ok = await goSideways();
    setTimeout(() => { if (upright()) byHand(); }, ok ? 1200 : 0);
  });
  el.querySelector('.wr-turn__skip').addEventListener('click', () => el.classList.add('is-off'));
  // turned upright in the middle of a match: pause it, the card hides the play
  addEventListener('resize', () => {
    const g = G.game;
    if (upright() && el.classList.contains('is-armed') && !el.classList.contains('is-off') && G.mode === 'match' && g?.match?.state === 'playing' && !g.match.paused && !G.menus?.current) g.pause();
  });
  return el;
}
