// Match results, laid out after Brayan's own picture: navy panel on the left (title, map, both teams, level and XP),
// the sunset stage behind, your four surfers on cards, the rival table and two pill buttons.
import { h, clamp, toHex, fmtInt, pct, safeCall, restartAnim, prefersReducedMotion, easeOutCubic } from './ui-util.js';
import { GLYPHS, SPLAT_ICON, DEATH_ICON, weaponIcon } from './ui-icons.js';
import { TEAM_PALETTES, PROGRESSION, TEAM_NAMES, ZONES } from '../config.js';
import { computeAwards, computeBossAwards, awardBadge, awardIcon } from './menu-art.js';
import { BOSS_NAME } from './boss-art.js';
import { ES } from './i18n.js';
import { G } from '../core/ctx.js';

const WAVE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 22c3-9 9-14 17-13 6 1 8 5 8 8-2-3-6-4-8-2-3 2-2 7 3 8 2 1 5 0 6-1-2 5-8 7-13 5-3-1-5-1-7 0s-4 0-6-5z" fill="currentColor"/></svg>';
const RING = 2 * Math.PI * 42, ARC = Math.PI * 50;

export function installResults(Menus, { MODE_INFO, ZONE_REASON }) {
  Menus.prototype._scr_results = function () {
    const d = this._results || this._demoResults();
    const boss = d.mode === 'boss';
    const zd = d.mode === 'zones' && d.zones ? d.zones : null;
    const resMode = boss ? 'boss' : zd ? 'zones' : d.mode === 'tide' ? 'tide' : 'turf';
    const colors = (d.colors || [TEAM_PALETTES[0].a, TEAM_PALETTES[0].b]).map((c) => toHex(c));
    const [pa, pb] = pct(...(d.percents || [50, 50]));
    const names = d.teamNames || TEAM_NAMES;
    const win = !!d.win, reduced = prefersReducedMotion();
    const raw = d.players || [];
    const awards = boss ? computeBossAwards(raw) : computeAwards(raw, { win, percents: [pa, pb] });
    const all = raw.map((p, i) => ({ ...p, _aw: awards.byPlayer[i] || [] }));
    const self = all.find((p) => p.isSelf) || null;
    const mine = self ? self.team : 0, foe = 1 - mine;
    const score = (p) => (boss ? p.damage : p.turf) || 0;
    const sorted = all.slice().sort((a, b) => score(b) - score(a));
    // your card goes last (as in the picture); the other three of your four before it
    let squad = boss ? sorted.slice(0, 4) : sorted.filter((p) => p.team === mine).slice(0, 4);
    if (self) squad = [...squad.filter((p) => p !== self).slice(0, 3), self];
    const others = boss ? sorted.filter((p) => !squad.includes(p)).slice(0, 4) : sorted.filter((p) => p.team === foe);

    // ---- left panel: title, stage and mode
    const title = !win && ES
      ? h('img', { class: 'rs-title rs-title--img', src: 'assets/results/derrota.webp', alt: 'DERROTA' })
      : h('div', { class: 'rs-title rs-title--text' }, win ? 'VICTORY!' : 'DEFEAT');
    const ribbon = h('div', { class: 'rs-ribbon' }, h('i', { class: 'rs-ribbon__ico', html: WAVE }),
      h('span', { class: 'rs-ribbon__txt' }, h('span', null, d.mapName || MODE_INFO[resMode].name), h('b', null, '•'), h('span', null, MODE_INFO[resMode].name)));

    // ---- the score ring
    const counts = zd ? zd.counts.map((c) => Math.max(0, Math.ceil(c - 1e-6))) : null;
    const ZC = ZONES.count || 100;
    const B = boss ? { defeated: win, hpLeft: win ? 0 : 1, ...(d.boss || {}) } : null;
    const hp = boss ? Math.round(clamp(+B.hpLeft || 0) * 100) : 0;
    const values = boss ? [100 - hp, hp] : zd ? [counts[mine], counts[foe]] : [[pa, pb][mine], [pa, pb][foe]];
    const share = boss ? (100 - hp) / 100 : zd ? (ZC - counts[mine]) / Math.max(1, 2 * ZC - counts[0] - counts[1]) : values[0] / Math.max(1, values[0] + values[1]);
    const labels = boss ? ['Damage', String(B.name || BOSS_NAME)] : [names[mine] || TEAM_NAMES[mine], names[foe] || TEAM_NAMES[foe]];
    const fmtV = (v) => (zd ? String(Math.round(v)) : boss ? `${Math.round(v)}%` : `${v.toFixed(1)}%`);
    const nums = [h('b', null, fmtV(0)), h('b', null, fmtV(0))];
    const ring = h('div', { class: 'rs-ring', html: `<svg viewBox="0 0 100 100"><circle class="rs-ring__bg" cx="50" cy="50" r="42"/><circle class="rs-ring__b" cx="50" cy="50" r="42" stroke-dasharray="0 ${RING}"/><circle class="rs-ring__a" cx="50" cy="50" r="42" stroke-dasharray="0 ${RING}"/></svg><span>VS</span>` });
    const arcA = ring.querySelector('.rs-ring__a'), arcB = ring.querySelector('.rs-ring__b');
    const setScore = (k) => {
      nums.forEach((n, i) => { n.textContent = fmtV(values[i] * k); });
      const a = RING * share * k, b = RING * (1 - share) * k;
      arcA.setAttribute('stroke-dasharray', `${Math.max(0, a - 1.5)} ${RING}`);
      arcB.setAttribute('stroke-dasharray', `${Math.max(0, b - 1.5)} ${RING}`);
      arcB.setAttribute('stroke-dashoffset', String(-a));
    };
    let tag = null;
    if (zd) tag = { label: (ZONE_REASON[zd.reason] || ZONE_REASON.time)[win ? 0 : 1], value: '' };
    else if (boss) tag = { label: B.defeated ? `${B.name || BOSS_NAME} SUNK` : 'IT GOT AWAY', value: '' };
    else tag = awards.match[0] || null;
    const vs = h('div', { class: 'rs-vs' },
      h('div', { class: 'rs-vs__side is-a' }, nums[0], h('span', null, labels[0])), ring,
      h('div', { class: 'rs-vs__side is-b' }, nums[1], h('span', null, labels[1])),
      tag ? h('div', { class: 'rs-tag' }, h('i', { html: WAVE }), h('span', null, tag.label), tag.value ? h('span', null, tag.value) : null) : null);

    // ---- level and XP
    const xp = { gained: 0, levelBefore: 1, levelAfter: 1, xpBefore: 0, xpAfter: 0, xpToNextBefore: 1000, xpToNextAfter: 1000, ...(d.xp || {}) };
    const bd = [];
    if (self && Array.isArray(xp.parts)) { for (const [label, v] of xp.parts) if (v > 0) bd.push([label, v]); }
    else if (self) {
      const base = win ? PROGRESSION.xpWin : PROGRESSION.xpLose;
      const tx = Math.round((self.turf || 0) * PROGRESSION.xpPerTurfPoint), sx = Math.round((self.splats || 0) * PROGRESSION.xpPerSplat);
      const dx = boss ? Math.round((self.damage || 0) * 0.04) : 0;
      if (Math.abs(base + tx + sx + dx - xp.gained) <= 2) { bd.push([win ? 'WIN BONUS' : 'MATCH', base]); if (dx) bd.push(['DAMAGE', dx]); bd.push(['SPLASH', tx]); if (sx) bd.push(['SOAKS', sx]); }
    }
    const lvlNum = h('b', null, String(xp.levelBefore));
    const gain = h('b', { class: 'rs-xp__gain' }, '+0 XP');
    const next = h('div', { class: 'rs-xp__next' });
    const gauge = h('div', { class: 'rs-xp__gauge', html: '<svg viewBox="0 0 120 66"><path class="rs-arc__bg" d="M10 62 A50 50 0 0 1 110 62"/><path class="rs-arc" d="M10 62 A50 50 0 0 1 110 62"/></svg>' },
      h('div', { class: 'rs-xp__in' }, gain, bd.slice(0, 3).map(([l, v]) => h('small', null, h('span', null, `+${fmtInt(v)}`), h('span', null, l)))));
    const arc = gauge.querySelector('.rs-arc');
    const bar = h('div', { class: 'rs-xp__bar' }, h('i'));
    const card = h('div', { class: 'rs-xp' }, h('div', { class: 'rs-xp__head' }, h('span', { class: 'rs-xp__lv' }, h('span', null, 'Level '), lvlNum), h('span', { class: 'rs-xp__up' }, 'LEVEL UP!')), gauge, bar, next);
    const setBar = (v, max) => {
      const k = clamp(v / Math.max(1, max));
      bar.firstChild.style.width = `${(k * 100).toFixed(1)}%`;
      arc.style.strokeDasharray = `${(ARC * k).toFixed(1)} ${ARC}`;
      next.textContent = `${fmtInt(Math.max(0, max - v))} XP to next level`;
    };

    // ---- your four cards, with the surfers you really played with
    const sc = G.game && G.game.showcase;
    const portrait = (host, p, kind, size, pose) => {
      if (!sc || !sc.portrait) return;
      safeCall(() => sc.portrait({ style: p.style || this._style(), color: colors[p.team] || colors[0], kind, size, yaw: pose != null ? [-0.3, 0.12, -0.12, 0.34][pose] : undefined, pose: pose != null ? { d: 'card_' + pose, t: 1.2 } : undefined, weapon: p.weapon }, (cv) => {
        if (cv && host.isConnected) { host.textContent = ''; host.appendChild(cv); host.classList.add('has-pic'); }
      }));
    };
    const W = this._weapons();
    const icon = (p) => weaponIcon((W[p.weapon] || {}).model || (W[p.weapon] || {}).kind || p.weapon);
    const stat = (cls, html, v) => h('span', { class: `rs-stat ${cls}` }, h('i', { html }), h('b', null, String(v || 0)));
    const counters = [], portraits = [];
    const points = (p) => {
      const n = h('b', null, '0');
      counters.push({ n, v: score(p), last: -1 });
      return h('span', { class: 'rs-pts' }, n, h('small', null, 'p'));
    };
    const TONES = ['teal', 'blue', 'purple'];
    let tone = 0;
    const cards = squad.map((p, i) => {
      const pic = h('div', { class: 'rs-card__pic', html: icon(p) });
      portraits.push([pic, p, 'body', 512, i % 4]);
      const mvp = p._aw.some((a) => a.id === 'mvp');
      return h('div', { class: 'rs-card ' + (p.isSelf ? 'is-self' : 'is-' + TONES[tone++ % 3]), style: { '--i': i } },
        h('div', { class: 'rs-card__bg' }),
        pic,
        mvp ? h('span', { class: 'rs-mvp rs-card__mvp' }, h('i', { html: GLYPHS.crown }), 'MVP') : null,
        h('span', { class: 'rs-card__badge', html: icon(p) }),
        h('div', { class: 'rs-card__foot' },
          h('div', { class: 'rs-card__name' }, h('span', { translate: 'no' }, p.name), p.isSelf ? h('em', null, 'YOU') : null),
          h('div', { class: 'rs-card__stats' }, points(p), stat('is-splat', SPLAT_ICON, p.splats), stat('is-death', DEATH_ICON, p.deaths))));
    });

    // ---- the rival table (in a boss fight: the rest of your squad)
    const rows = others.map((p, i) => {
      const av = h('span', { class: 'rs-row__av', html: icon(p) });
      portraits.push([av, p, 'head', 128]);
      const aw = p._aw.find((a) => a.id !== 'mvp');
      return h('div', { class: 'rs-row', style: { '--i': i } }, av,
        h('span', { class: 'rs-row__name' }, h('span', { translate: 'no' }, p.name),
          p._aw.some((a) => a.id === 'mvp') ? h('span', { class: 'rs-mvp' }, h('i', { html: GLYPHS.crown }), 'MVP') : aw ? awardBadge(aw) : null),
        points(p), stat('is-splat', SPLAT_ICON, p.splats), stat('is-death', DEATH_ICON, p.deaths));
    });
    const table = rows.length ? h('div', { class: 'rs-table' },
      h('div', { class: 'rs-table__head' }, h('i', { class: 'rs-table__dot' }),
        h('span', { class: 'rs-table__team' }, boss ? 'Squad' : names[foe] || TEAM_NAMES[foe]),
        boss ? null : h('span', { class: 'rs-chip' + (win ? ' is-lose' : '') }, win ? 'DEFEAT' : 'VICTORY'),
        !boss && !win ? h('i', { class: 'rs-table__crown', html: GLYPHS.crown }) : null),
      h('div', { class: 'rs-table__cols' }, h('i', { html: GLYPHS.drop }), h('i', { html: SPLAT_ICON }), h('i', { html: DEATH_ICON })),
      rows) : null;

    // ---- buttons
    const online = !!(d.online || G.netm || (G.net && (G.net.state === 'match' || G.net.state === 'starting')));
    const backIn = online ? 12 : 0;
    const secs = h('b', null, String(backIn));
    const pill = online ? h('div', { class: 'rs-lobby' }, h('small', null, 'BACK TO THE ROOM IN'), secs) : null;
    const hostBack = online && G.net && G.net.isHost && typeof this.api.netBackToLobby === 'function';
    const rematch = hostBack
      ? this._btn({ id: 'toroom', label: 'TO THE ROOM', icon: GLYPHS.users, cls: 'rs-btn rs-btn--coral', sound: 'ui_confirm', accept: () => safeCall(() => this.api.netBackToLobby()) })
      : online ? null : this._btn({ id: 'rematch', label: 'REMATCH', icon: GLYPHS.reset, cls: 'rs-btn rs-btn--coral', sound: 'ui_confirm', accept: () => safeCall(() => this.api.rematch && this.api.rematch()) });
    const home = online
      ? this._btn({ id: 'leave', label: 'LEAVE ROOM', icon: GLYPHS.exit, cls: 'rs-btn rs-btn--blue', sound: 'ui_click', accept: () => this._openModal({
        title: 'LEAVE ROOM?', danger: true, text: 'You\u2019ll head back to the main menu. Your friends stay in the room.',
        buttons: [
          { label: 'STAY', accept: () => this._closeModal(), sound: null },
          { label: 'LEAVE', cls: 'iw-btn--danger', sound: 'ui_confirm', accept: () => { this._closeModal(true); safeCall(() => this.api.quitMatch && this.api.quitMatch()); } },
        ],
      }) })
      : this._btn({ id: 'home', label: 'MAIN MENU', icon: GLYPHS.back, cls: 'rs-btn rs-btn--blue', sound: 'ui_click', accept: () => {
        safeCall(() => this.api.toMainMenu && this.api.toMainMenu());
        if (this.current === 'results') this.show('main', { wipe: true });
      } });

    const el = h('div', { class: 'iw-screen iw-rs' + (win ? ' is-win' : ' is-lose') },
      h('div', { class: 'rs-panel' }, h('i', { class: 'rs-panel__deco' }),
        h('div', { class: 'rs-kicker' }, 'MATCH SUMMARY'), title, ribbon, vs, card),
      h('i', { class: 'rs-edge' }),
      h('div', { class: 'rs-squad' }, h('div', { class: 'rs-cards' }, cards), table),
      h('div', { class: 'rs-btns' }, pill, rematch, home));

    // ---- count-ups: score, points, then XP (any press skips them)
    const segs = [];
    {
      const lb = xp.levelBefore | 0, la = Math.max(lb, xp.levelAfter | 0);
      if (la > lb) {
        segs.push({ lv: lb, from: xp.xpBefore, to: xp.xpToNextBefore, max: xp.xpToNextBefore, up: true });
        for (let l = lb + 1; l < la; l++) { const m = PROGRESSION.xpForLevel(l); segs.push({ lv: l, from: 0, to: m, max: m, up: true }); }
        segs.push({ lv: la, from: 0, to: xp.xpAfter, max: xp.xpToNextAfter, up: false });
      } else segs.push({ lv: lb, from: xp.xpBefore, to: xp.xpAfter, max: xp.xpToNextBefore, up: false });
    }
    const total = segs.reduce((a, s) => a + Math.max(0, s.to - s.from), 0) || 1;
    let T = 0, si = 0, cur = segs[0].from, filled = 0, pause = 0, tickT = 0, done = false, asked = false, lobbyT = 0;
    const setPoints = (k) => { for (const c of counters) { const v = Math.round(c.v * k); if (v !== c.last) { c.last = v; c.n.textContent = fmtInt(v); } } };
    const finish = () => {
      if (done) return;
      done = true;
      setScore(1); setPoints(1);
      const last = segs[segs.length - 1];
      lvlNum.textContent = String(last.lv);
      if (segs.length > 1) card.classList.add('is-levelup');
      setBar(last.to, last.max);
      gain.textContent = `+${fmtInt(xp.gained)} XP`;
      el.classList.add('is-done');
    };
    setBar(cur, segs[0].max);
    if (reduced) finish();
    el.addEventListener('pointerdown', (e) => { if (!done && !e.target.closest('[data-nav]')) finish(); });
    return {
      el, initial: rematch || home,
      onNav: (dir) => {
        if (dir === 'accept' && !done) { finish(); this._sfx('ui_click'); return true; } // first press skips the count-ups
        return dir === 'back';
      },
      tick: (dt) => {
        if (!asked && el.isConnected) { asked = true; for (const a of portraits) portrait(...a); }
        if (pill && pill.isConnected) {
          lobbyT += dt;
          const left = Math.max(0, backIn - lobbyT), sec = Math.ceil(left);
          if (sec > 0 && String(sec) !== secs.textContent) secs.textContent = String(sec);
          if (left <= 0 && !pill.classList.contains('is-due')) { pill.classList.add('is-due'); pill.querySelector('small').textContent = 'HEADING BACK'; secs.textContent = '\u2026'; }
        }
        if (done) return;
        T += dt;
        if (T < 0.35) return;
        const k = easeOutCubic(clamp((T - 0.35) / 0.9));
        setScore(k); setPoints(k);
        tickT += dt;
        if (tickT > 0.075) { tickT = 0; this._sfx('xp_tick', 0.05); }
        if (T < 1.4) return;
        if (pause > 0) { pause -= dt; return; }
        const s = segs[si];
        const step = Math.min(Math.max(total / 1.7, 300) * dt, s.to - cur);
        cur += step; filled += step;
        setBar(cur, s.max);
        gain.textContent = `+${fmtInt(Math.min(xp.gained, (filled / total) * xp.gained))} XP`;
        if (cur >= s.to - 1e-6) {
          if (s.up) {
            si++;
            lvlNum.textContent = String(segs[si].lv);
            restartAnim(card, 'is-levelup');
            this._sfx('level_up', 0.1);
            cur = segs[si].from; setBar(cur, segs[si].max);
            pause = 0.6;
          } else if (si >= segs.length - 1) finish();
          else si++;
        }
      },
    };
  };
}
