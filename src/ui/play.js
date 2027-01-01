// Mode and stage select, laid out after Brayan's pictures: four tall cards, then the chosen stage full screen with the
// match options, the stage strip and START. Same choices and saved settings as before.
import { h, clamp, safeCall, restartAnim } from './ui-util.js';
import { GLYPHS, weaponIcon } from './ui-icons.js';
import { MATCH } from '../config.js';
import { TIDE } from '../game/tide.js';
import { BOSS_NAME } from './boss-art.js';

const ES = typeof navigator !== 'undefined' && /^es/i.test(navigator.language || '');
const T = (en, es) => (ES ? es : en);
const BACK = '<svg viewBox="0 0 32 32"><path d="M20 7 L11 16 L20 25" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function installPlay(Menus, { modeOf, stageArt, BOSS_DURATIONS }) {
  const backBtn = (menu) => {
    const b = h('button', { class: 'pl-back', type: 'button', tabindex: '-1', 'aria-label': T('Back', 'Atrás'), html: BACK });
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => menu._back());
    return b;
  };

  // Mode select: the four modes as a list, the chosen one large beside it with PLAY next to it.
  Menus.prototype._scr_mode = function () {
    const s = this._settings();
    const st = this._setup || (this._setup = { times: {} });
    let cur = modeOf(st.mode || s.lastMode);
    const MODES = [
      { id: 'turf', map: s.lastStage || 'tidewater', kicker: T('CLASSIC', 'CLÁSICO'), name: T('Soak War', 'Guerra de agua'), blurb: T('Two teams of four. Soak the most ground before the whistle.', 'Dos equipos de cuatro. Moja más suelo antes del silbato.') },
      { id: 'zones', map: 'terraces', kicker: T('RANKED RULES', 'REGLAS DE RANKING'), name: T('Zone Control', 'Control de zona'), blurb: T('Take the zone and hold it: your count ticks down from 100. The zone moves!', 'Toma la zona y aguántala: tu cuenta baja desde 100. ¡La zona se mueve!') },
      { id: 'tide', map: TIDE.mapId, kicker: T('NEW!', '¡NUEVO!'), name: T('Tide War', 'Guerra de olas'), blurb: T('Shoot the giant wave to push it. Flood the rival castle!', 'Dispara a la ola gigante para empujarla. ¡Inunda el castillo rival!') },
      { id: 'boss', map: 'kelpline', kicker: T('CO-OP', 'EN EQUIPO'), name: T('Boss Battle', 'Jefe final'), blurb: T(`One big squad against ${BOSS_NAME}, a giant crab. Sink it before time runs out!`, `Todo el equipo contra ${BOSS_NAME}, un cangrejo gigante. ¡Húndelo antes de que acabe el tiempo!`) },
    ];
    let going = false;
    const art = h('div', { class: 'pl-view__art' });
    const kicker = h('em'), name = h('b'), blurb = h('p');
    const show = (m) => {
      cur = m.id;
      rows.forEach((x) => { x.classList.toggle('is-sel', x._mode === m.id); x.setAttribute('aria-pressed', String(x._mode === m.id)); });
      kicker.textContent = m.kicker; name.textContent = m.name; blurb.textContent = m.blurb;
      const src = `assets/menu/panel-${m.id}.webp`;   // action art: what each mode is, not where it's played
      if (art._src === src) return;
      art._src = src;
      const img = h('img', { src, alt: '', draggable: 'false' });
      const swap = () => { img.classList.add('is-on'); const olds = [...art.children].filter((c) => c !== img); setTimeout(() => olds.forEach((o) => o.remove()), 450); };
      img.addEventListener('load', () => requestAnimationFrame(swap), { once: true });
      art.appendChild(img);
    };
    const play = () => {
      if (going) return;
      going = true;
      st.mode = cur;
      this._setSetting('lastMode', cur);
      this._sfx('ui_confirm'); this._sfx('splat_small', 0.06);
      setTimeout(() => { going = false; if (this.current === 'mode') this._go('setup'); }, 160);
    };
    const rows = MODES.map((m, i) => {
      const c = h('button', { class: 'pl-row', style: { '--i': i } },
        h('img', { src: `assets/menu/mode-${m.id}.webp`, alt: '', draggable: 'false' }),
        h('span', null, h('b', null, m.name), h('em', null, m.kicker)));
      c._mode = m.id;
      // first tap shows the mode, a second tap (or PLAY) goes on
      this._bind(c, { id: 'mode-' + m.id, accept: () => { if (cur === m.id) play(); else { this._sfx('ui_click'); show(m); } } });
      return c;
    });
    const go = h('button', { class: 'pl-go' }, T('PLAY!', '¡JUGAR!'));
    this._bind(go, { id: 'mode-go', accept: play });
    const el = h('div', { class: 'iw-screen pl pl-modes' },
      h('header', { class: 'pl-head' }, backBtn(this), h('h1', null, T('PLAY', 'JUGAR'))),
      h('div', { class: 'pl-pick' },
        h('div', { class: 'pl-list' }, rows),
        h('div', { class: 'pl-view' }, art, h('div', { class: 'pl-view__foot' }, h('div', null, kicker, name, blurb), go))));
    const graph = new Map(rows.map((c, i) => [c, { up: rows[i - 1] || null, down: rows[i + 1] || null, right: go }]));
    graph.set(go, { left: () => rows.find((c) => c._mode === cur) });
    show(MODES.find((m) => m.id === cur) || MODES[0]);
    return {
      el, initial: rows.find((c) => c._mode === cur) || rows[0],
      covers: () => performance.now() - this._shownAt > 700,   // its own painted ground, edge to edge, once it has come in
      onFocus: (f) => { if (f && f._mode && this._navFocus) show(MODES.find((m) => m.id === f._mode)); },
      onNav: (dir) => this._graphNav(graph, dir),
    };
  };

  Menus.prototype._scr_setup = function () {
    const s = this._settings();
    const diffs = this._diffs();
    const st = this._setup || (this._setup = { times: {} });
    st.mode = modeOf(st.mode || s.lastMode);
    // online-only stages live in the online lobby's picker; Tide War only plays on the two-castle beach
    const maps = this._maps().filter((m) => (st.mode === 'tide' ? m.id === TIDE.mapId : !m.onlineOnly));
    const byId = (id) => maps.find((m) => m.id === id);
    const boss = st.mode === 'boss', zones = st.mode === 'zones';
    const durations = boss ? BOSS_DURATIONS : (MATCH.durations || [90, 180]);
    st.times = { ...(s.stageTimes || {}), ...(st.times || {}) };
    if (!byId(st.mapId)) st.mapId = byId(s.lastStage) ? s.lastStage : maps[0].id;
    st.difficulty = diffs[s.difficulty] ? s.difficulty : 'normal';
    st.duration = boss ? (durations.includes(s.bossLength) ? s.bossLength : 240) : durations.includes(s.matchLength) ? s.matchLength : (MATCH.defaultDuration || 180);
    const save = (o) => safeCall(() => this.api.setSettings && this.api.setSettings(o));
    const timeOf = (id) => this._stageTime(id);

    const art = h('div', { class: 'pl-art' });
    let covered = false;   // the map's picture fills the screen: main.js need not draw the 3D world under it
    const showArt = () => {
      const img = h('img', { src: stageArt(st.mapId, timeOf(st.mapId)), alt: '', draggable: 'false' });
      const swap = () => { img.classList.add('is-on'); const olds = [...art.children].filter((c) => c !== img); setTimeout(() => { olds.forEach((o) => o.remove()); covered = true; }, 450); };
      img.addEventListener('load', () => requestAnimationFrame(swap), { once: true });
      art.appendChild(img);
    };

    // one pill of choices: every choice is its own button
    const seg = (name, cls, opts, value, onPick) => {
      const btns = opts.map(([v, label, icon]) => {
        const b = h('button', { class: 'pl-opt' }, icon ? h('i', { html: icon }) : null, h('span', null, label));
        b._v = v;
        this._bind(b, { id: `${name}-${v}`, accept: () => { this._sfx('ui_toggle'); set(v); onPick(v); } });
        return b;
      });
      const set = (v) => btns.forEach((b) => { b.classList.toggle('is-on', b._v === v); b.setAttribute('aria-pressed', String(b._v === v)); });
      set(value);
      return { el: h('div', { class: 'pl-seg ' + cls, role: 'group' }, btns), btns, set };
    };
    const diffSeg = seg('diff', 'is-coral', Object.values(diffs).map((d) => [d.id, d.name]), st.difficulty, (v) => { st.difficulty = v; save({ difficulty: v }); });
    // Zone Control always runs 5:00 (+ overtime): shown locked, the saved length is left alone
    const lenSeg = zones
      ? seg('len', 'is-coral', [[0, T('5:00 + OVERTIME', '5:00 + PRÓRROGA')]], 0, () => {})
      : seg('len', 'is-coral', durations.map((d) => [d, d < 120 ? `${d} S` : `${Math.round(d / 60)} MIN`]), st.duration, (v) => { st.duration = v; save(boss ? { bossLength: v } : { matchLength: v }); });
    const setTime = (t) => {
      if (timeOf(st.mapId) === t) return;
      st.times[st.mapId] = t;
      this._setSetting('stageTimes', { ...st.times });
      timeSeg.set(t); showArt();
    };
    const timeSeg = seg('time', 'is-white', [['day', T('DAY', 'DÍA'), GLYPHS.sun], ['dusk', T('DUSK', 'ATARDECER'), GLYPHS.sunset], ['night', T('NIGHT', 'NOCHE'), GLYPHS.moon]], timeOf(st.mapId), (v) => setTime(v));

    const mapNum = h('span');
    const nameEl = h('h2');
    const blurbEl = h('p');
    const tiles = maps.map((m) => {
      const c = h('button', { class: 'pl-map' },
        h('img', { src: stageArt(m.id, timeOf(m.id), true), alt: '', draggable: 'false' }), h('span', { translate: 'no' }, m.name));
      c._mid = m.id;
      this._bind(c, { id: 'map-' + m.id, accept: () => { this._sfx('ui_click'); select(m.id); } });
      return c;
    });
    const renderStage = () => {
      const m = byId(st.mapId), i = maps.indexOf(m);
      mapNum.textContent = T(`${i + 1} OF ${maps.length}`, `${i + 1} DE ${maps.length}`);
      nameEl.textContent = m.name;
      blurbEl.textContent = m.blurb || '';
      tiles.forEach((t) => t.classList.toggle('is-sel', t._mid === st.mapId));
      timeSeg.set(timeOf(st.mapId));
    };
    const select = (id) => {
      if (st.mapId === id) return;
      st.mapId = id;
      this._setSetting('lastStage', id);
      renderStage(); showArt();
      restartAnim(info, 'is-in');
    };

    const lo = this._loadout();
    const W = this._weapons()[lo.weapon];
    const weapon = h('button', { class: 'pl-weapon' }, h('i', { html: weaponIcon(W.model || W.kind || lo.weapon) }),
      h('span', null, h('small', null, T('WEAPON', 'ARMA')), h('b', null, W.name)));
    this._bind(weapon, { id: 'weapon', accept: () => { this._sfx('ui_click'); this._go('loadout'); } });
    const start = h('button', { class: 'pl-start iw-btn--start' }, h('i', { html: GLYPHS.play }), h('span', null, T('START!', '¡EMPEZAR!')));
    this._bind(start, { id: 'start', accept: () => { this._sfx('ui_confirm'); this._startMatch(); } });

    const info = h('div', { class: 'pl-info' },
      h('div', { class: 'pl-count' }, h('b', null, T('MAP', 'MAPA')), mapNum,
        boss ? h('em', null, `${T('BOSS', 'JEFE')}: ${BOSS_NAME}`) : null),
      nameEl, blurbEl,
      h('div', { class: 'pl-opts' }, diffSeg.el, lenSeg.el, timeSeg.el));
    const title = { turf: T('SOAK WAR', 'GUERRA DE AGUA'), zones: T('ZONE CONTROL', 'CONTROL DE ZONA'), tide: T('TIDE WAR', 'GUERRA DE OLAS'), boss: T('BOSS BATTLE', 'JEFE FINAL') }[st.mode];
    const strip = h('div', { class: 'pl-strip' }, tiles);
    const el = h('div', { class: 'iw-screen pl pl-setup' },
      art, h('i', { class: 'pl-shade' }),
      h('header', { class: 'pl-head' }, backBtn(this), h('h1', null, title)),
      weapon, info, strip, start);

    // pad / keyboard: weapon, then the options row, then the stages with START at the end
    const opts = [...diffSeg.btns, ...lenSeg.btns, ...timeSeg.btns];
    const selTile = () => tiles.find((t) => t._mid === st.mapId) || tiles[0];
    const graph = new Map([[weapon, { down: opts[0] }]]);
    opts.forEach((b, i) => graph.set(b, { left: opts[i - 1] || null, right: opts[i + 1] || null, up: weapon, down: selTile }));
    const row = [...tiles, start];
    row.forEach((b, i) => graph.set(b, { left: row[i - 1] || null, right: row[i + 1] || null, up: opts[0], down: null }));

    renderStage();
    showArt();
    let placed = false;
    return {
      el, initial: selTile(),
      covers: () => covered,
      onFocus: (f) => {
        if (!f._mid) return;
        if (this._navFocus) select(f._mid);
        f.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
      },
      tick: () => {   // once on screen: bring the chosen stage fully into the strip
        if (placed || !strip.clientWidth) return;
        placed = true;
        const t = selTile();
        strip.scrollLeft = Math.max(0, t.offsetLeft - strip.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2);
      },
      onNav: (dir) => {
        if (dir === 'tab_prev' || dir === 'tab_next') { const o = ['day', 'dusk', 'night'], i = o.indexOf(timeOf(st.mapId)) + (dir === 'tab_prev' ? -1 : 1); if (o[i]) setTime(o[i]); return true; }
        if (dir === 'alt') { this._sfx('ui_back'); this._go('mode'); return true; }
        return this._graphNav(graph, dir);
      },
    };
  };
}
