// The daily missions screen and the little button for it on the main menu. Mixed into Menus.
import { G } from '../core/ctx.js';
import { view, claim, claimGift, GIFT } from '../game/missions.js';

const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);
const saveJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const CSS = `
.iw-screen.wr-mis{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:clamp(8px,2.2vh,18px);
  padding:max(12px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));box-sizing:border-box;overflow-y:auto;
  background:linear-gradient(180deg,rgba(9,30,58,.94),rgba(12,62,104,.94) 62%,rgba(18,104,140,.94));color:#fff;font-family:Rubik,system-ui,sans-serif}
.wr-mis__w{width:min(720px,100%);display:flex;flex-direction:column;gap:clamp(7px,1.8vh,14px)}
@media (min-width:900px) and (min-height:700px){.wr-mis__w{zoom:1.35}}
.wr-mis header{display:flex;align-items:center;gap:12px}
.wr-mis h2{margin:0;flex:1;font:400 clamp(22px,4.4vh,34px)/1.1 "Titan One","Baloo 2",system-ui}
.wr-mis h2 small{display:block;font:600 clamp(12px,2vh,15px)/1.4 Rubik,system-ui;color:#a9d6f2}
.wr-mis button{min-height:44px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.14);color:#fff;font:700 15px Rubik,system-ui;padding:0 18px;cursor:pointer;white-space:nowrap}
.wr-mis button.is-focus{border-color:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.6)}
.wr-mis button.is-ready{background:#ffcd28;border-color:#fff;color:#0c2a4a}
.wr-mis button:disabled{opacity:.55;cursor:default}
.wr-mis__coins{display:flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;border-radius:999px;background:rgba(6,18,36,.7);color:#ffd867;font-weight:800;font-size:17px}
.wr-mis__coins i,.wr-mis__c i{width:14px;height:14px;border-radius:50%;background:radial-gradient(circle,#ffe27a 0 38%,#f0a81d 40% 62%,#ffd04a 64%)}
.wr-mis__row{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:8px 14px;padding:clamp(8px,1.8vh,16px) 18px;border-radius:20px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22)}
.wr-mis__row b{font-size:clamp(15px,2.5vh,19px)}
.wr-mis__bar{display:flex;align-items:center;gap:8px;margin-top:7px;font:700 12px Rubik,system-ui;color:#bfe3fa}
.wr-mis__bar i{flex:1;height:9px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden}
.wr-mis__bar i i{display:block;height:100%;background:linear-gradient(90deg,#38c6f0,#7ef0d8)}
.wr-mis__c{display:flex;align-items:center;gap:6px;font-weight:800;color:#ffd867;min-width:52px;justify-content:flex-end}
.wr-mis__row.is-gift{background:linear-gradient(100deg,rgba(56,198,240,.32),rgba(126,240,216,.22))}
.wr-mis__row button{min-width:112px}
.iw-main.hm .hm-mis{position:absolute;right:calc(var(--sr) + 88 * var(--x));top:calc(env(safe-area-inset-top,0px) + max(74px,128 * var(--y)));display:flex;align-items:center;gap:10px;min-height:48px;padding:6px 18px;border-radius:999px;background:rgba(12,32,60,.78);border:1px solid rgba(170,215,245,.5);color:#fff;font-weight:800;font-size:max(14px,calc(22 * var(--s)));cursor:pointer}
.iw-main.hm .hm-mis.is-focus{border-color:#ffcd28}
.hm-mis em{font-style:normal;min-width:22px;height:22px;border-radius:11px;background:#ff5a4f;display:grid;place-items:center;font-size:13px;padding:0 4px}
.hm-mis small{font:700 max(11px,calc(14 * var(--s))) Rubik,system-ui;color:#a9d6f2}
`;

export function installMissions(Menus, { h, fmtInt }) {
  const style = () => {
    if (document.getElementById('wr-mis-css')) return;
    document.head.append(h('style', { id: 'wr-mis-css' }, CSS));
  };
  const profile = () => G.game?.profile || {};
  const save = () => { if (G.game?.profile) saveJSON('inkwave.profile', G.game.profile); };

  Object.assign(Menus.prototype, {
    // the main menu's way in: how many are done today, and a red count when there are coins to pick up
    _missionsButton() {
      style();
      const v = view(profile()); save();
      const b = h('button', { class: 'hm-mis' }, h('span', null, T('Missions', 'Misiones')), h('small', null, `${v.done}/3`), v.ready ? h('em', null, String(v.ready)) : null);
      this._bind(b, { id: 'missions', accept: () => { this._sfx('ui_confirm'); this._go('missions'); } });
      return b;
    },

    _scr_missions() {
      style();
      const wrap = h('div', { class: 'wr-mis__w' });
      let first = null;
      const paint = (focusId) => {
        const v = view(profile()); save();
        const back = h('button', null, T('‹ Back', '‹ Volver'));
        this._bind(back, { id: 'mis-back', accept: () => { this._sfx('ui_back'); this.show('main', { back: true }); } });
        const coins = h('div', { class: 'wr-mis__coins' }, h('i'), h('span', null, fmtInt(profile().coins || 0)));
        const row = (id, title, sub, coinsN, label, ready, take, cls = '') => {
          const b = h('button', { class: ready ? 'is-ready' : '' }, label);
          if (!ready) b.disabled = true;
          else this._bind(b, { id, accept: () => { const got = take(); if (got) { this._sfx('ui_confirm'); save(); this.toast?.(T(`+${got} coins`, `+${got} monedas`)); paint(); } } });
          return h('div', { class: `wr-mis__row ${cls}` }, h('div', null, h('b', null, title), sub), h('span', { class: 'wr-mis__c' }, h('i'), String(coinsN)), b);
        };
        const gift = row('mis-gift', T('Daily gift', 'Regalo diario'), null, GIFT, v.gift ? T('Taken', 'Recogido') : T('Claim', 'Recoger'), !v.gift, () => claimGift(profile()), 'is-gift');
        const rows = v.list.map((m) => row('mis-' + m.id, T(m.en, m.es),
          h('div', { class: 'wr-mis__bar' }, h('i', null, h('i', { style: `width:${Math.round((m.have / m.goal) * 100)}%` })), h('span', null, `${fmtInt(m.have)} / ${fmtInt(m.goal)}`)),
          m.coins, m.claimed ? T('Taken', 'Recogido') : m.done ? T('Claim', 'Recoger') : T('Pending', 'Pendiente'), m.done && !m.claimed, () => claim(profile(), m.id)));
        wrap.replaceChildren(h('header', null, back, h('h2', null, T('Daily missions', 'Misiones de hoy'), h('small', null, T(`New ones in ${v.hoursLeft} h`, `Nuevas en ${v.hoursLeft} h`))), coins), gift, ...rows);
        first = back;
        if (focusId) this._setFocus?.(back);
      };
      paint();
      const el = h('div', { class: 'iw-screen wr-mis' }, wrap);
      return { el, wrap: true, initial: first, onBack: () => { this._sfx('ui_back'); this.show('main', { back: true }); } };
    },
  });
}
