// WATER RUMBLE — layered match music: each map has its own short loops (calm / rhythm / fight / last minute) that play
// locked together and fade in and out with the match, plus short cues (start, streak, soaked, last minute, win, lose).
//
// music.js owns the public API and asks this module first; when a map's files are missing or fail to load, play() falls
// through to the recordings in songs/ or the synthesized score, so there is always music.
//
//   music.loadMap('playa')        // start loading a stage's set (and let go of the previous one). null → none
//   music.play('battle')          // the three locked loops, calm first
//   music.setLevel(0 | 1 | 2)     // calm | + rhythm | + fight: changes land on the beat grid
//   music.play('battle_final')    // one bar of build-up, then the faster last-minute loop
//   music.cue('racha')            // a short cue over the music → true when it could play
//   music.underwater(true)        // the player is soaked: the music sinks (low-pass) until they are back
//   music.dip(0.25, 0.1)          // make room for a shot or a blast
//
// Memory: only one set is held at a time (menu or the current map, ~25-35 MB decoded); a set that is let go stays alive
// only while its last notes fade.

import { G, on } from '../core/ctx.js';
import { SETS, SAME_AS, LAYERS, CUES, PAD, GAIN } from './music-sets.js';

const UP = 1 / GAIN;
const LEVELS = [{ calma: 1, ritmo: 0, pelea: 0 }, { calma: 0.75, ritmo: 1, pelea: 0 }, { calma: 0.5, ritmo: 1, pelea: 1 }];
const MENU_LEVELS = [{ base: 1, ritmo: 0 }, { base: 0.85, ritmo: 1 }];
const FINAL_LEVEL = 0.84, OPEN_HZ = 20000, SUNK_HZ = 450;
const CUE_HIT = 0.36;                 // the start cue's downbeat (s): the calm loop comes in on it
export const setIdFor = (mapId) => { const id = SAME_AS[mapId] || mapId; return SETS[id] && id !== 'menu' ? id : null; };

// ---- one map's (or the menu's) decoded files
export class LayerSet {
  constructor(ctx, id) {
    this.id = id; this.def = SETS[id]; this.buf = {}; this.failed = false; this.loaded = false;
    const need = id === 'menu' ? ['base', 'ritmo'] : [...LAYERS, 'ultimo'];
    const load = (n) => fetch(`assets/music/${id}/${n}.mp3`).then((r) => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.arrayBuffer(); })
      .then((a) => ctx.decodeAudioData(a)).then((b) => { this.buf[n] = b; });
    // the loops decide whether the set works; a missing cue is only a missing cue
    this.ready = Promise.all(need.map(load)).then(() => {
      for (const n of need) { const b = this.buf[n], want = this.loopLen(n) + PAD; if (!(b && b.duration >= want)) throw new Error(`${n}: cut short`); }
      this.loaded = true;
    }).catch((e) => { this.failed = true; this.buf = {}; throw e; });
    this.ready.catch((e) => console.warn(`[music] layers '${id}' unavailable:`, e && e.message));
    if (id !== 'menu') for (const n of CUES) load(n).catch(() => {});
  }
  bpm(name) { return name === 'ultimo' ? this.def.bpmFinal : this.def.bpm; }
  loopLen(name) { return (this.def.beats * 60) / this.bpm(name); }
}

// ---- loops of one set playing in step (same start, same length); what music.js keeps as `current`
export class LayerTrack {
  constructor(eng, id, set, names, gains) {
    this.eng = eng; this.id = id; this.set = set; this.names = names; this.stopped = false; this.want = false;
    this.nodes = null; this.pos = 0; this.rate = 1; this.t0 = 0; this.target = gains;
    const ctx = eng.ctx;
    this.out = ctx.createGain(); this.out.gain.value = UP; this.out.connect(eng.layerIn);
    this.g = {};
    for (const n of names) { const g = ctx.createGain(); g.gain.value = gains[n] ?? 1; g.connect(this.out); this.g[n] = g; }
    this.beat = 60 / set.bpm(names[0]);
  }
  // delay: seconds from now to the first note (a cue leads in)
  start(now, fade = 0.02, delay = 0) {
    const g = this.out.gain;
    g.cancelScheduledValues(now); g.setValueAtTime(0, now + delay); g.linearRampToValueAtTime(UP, now + delay + Math.max(0.01, fade));
    this.pos = -delay;
    this.asked = now;
    this.want = true;
    if (this.set.loaded) this._go();
    else this.set.ready.then(() => {
      // files that took longer than the lead-in start at once, from the top
      this.pos = Math.min(0, this.pos + (this.eng.ctx.currentTime - this.asked));
      if (this.want) this._go();
    }, () => this.eng._layersFailed(this));
  }
  _go() {
    if (this.stopped || this.nodes) return;
    const ctx = this.eng.ctx, now = ctx.currentTime + 0.01;
    const at = now + Math.max(0, -this.pos) / this.rate, from = Math.max(0, this.pos);
    this.t0 = now - this.pos / this.rate;
    this.nodes = this.names.map((n) => {
      const s = ctx.createBufferSource(), len = this.set.loopLen(n);
      s.buffer = this.set.buf[n]; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + len; s.playbackRate.value = this.rate;
      s.connect(this.g[n]); s.start(at, PAD + (from % len));
      return s;
    });
  }
  _where(t = this.eng.ctx.currentTime) { return (t - this.t0) * this.rate; }
  // next point of the grid (every `beats` beats), never closer than 30 ms
  next(beats) {
    const now = this.eng.ctx.currentTime;
    if (!this.nodes) return now;
    const step = this.beat * beats, p = this._where(now + 0.03);
    return this.t0 + (Math.max(0, Math.ceil(p / step)) * step) / this.rate;
  }
  // louder layers come in on the next half bar; layers that leave wait for the bar line and fade
  setGains(target) {
    if (this.stopped) return;
    const now = this.eng.ctx.currentTime;
    for (const n of this.names) {
      const v = target[n] ?? 0, was = this.target[n] ?? 0;
      if (v === was) continue;
      const up = v > was, p = this.g[n].gain;
      p.cancelScheduledValues(now);
      p.setTargetAtTime(v, this.next(up ? 2 : 4), up ? 0.012 : 0.3);
    }
    this.target = target;
  }
  setRate(r) {
    if (r === this.rate) return;
    if (this.nodes) { const at = this._where(); this.t0 = this.eng.ctx.currentTime - at / r; for (const s of this.nodes) s.playbackRate.value = r; }
    this.rate = r;
  }
  _halt() { if (!this.nodes) return; for (const s of this.nodes) { try { s.stop(); } catch (e) { /* not started */ } s.disconnect(); } this.nodes = null; }
  pause() { this.want = false; if (this.nodes) { this.pos = this._where(); this._halt(); } }
  resume() { if (this.stopped || this.want) return; this.want = true; if (this.set.loaded) this._go(); }
  fadeOut(now, dur) {
    if (this.stopped) return;
    this.stopped = true;
    const g = this.out.gain;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + dur);
    setTimeout(() => this.dispose(), (dur + 0.1) * 1000);
  }
  dispose() {
    this.stopped = true; this.want = false; this._halt();
    for (const g of Object.values(this.g)) g.disconnect();
    this.out.disconnect(); this.set = null;
  }
}

// ---- methods music.js mixes into MusicEngine
export const layerMethods = {
  _initLayers() {
    const ctx = this.ctx;
    this.layerIn = ctx.createGain();
    this.lowpass = ctx.createBiquadFilter(); this.lowpass.type = 'lowpass'; this.lowpass.Q.value = 0.8; this.lowpass.frequency.value = Math.min(OPEN_HZ, ctx.sampleRate / 2 - 100);
    this.dipG = ctx.createGain();
    this.layerIn.connect(this.lowpass); this.lowpass.connect(this.dipG); this.dipG.connect(this.fileOut);
    this._nodes.push(this.layerIn, this.lowpass, this.dipG);
    if (this._wantMap !== undefined) { const id = this._wantMap; this._wantMap = undefined; this.loadMap(id); }
  },
  // the stage whose music the next match uses (null: none, e.g. Boss Battle has its own score). → true when it has a set
  loadMap(mapId) {
    const id = mapId ? setIdFor(mapId) : null;
    if (!this.ctx) { this._wantMap = mapId; return !!id; }
    this.level = 0; this._sunk = false; this._openFilter(0.01); this._hushCue();
    if (!id) { this.set = null; return false; }
    if (!this.set || this.set.id !== id || this.set.failed) this.set = new LayerSet(this.ctx, id);
    return true;
  },
  // → a LayerTrack for this request, or null (no set / failed set: the caller uses its usual sources)
  _layerTrack(id) {
    if (this.offline) return null;
    if (id === 'menu') {
      if (!this.set || this.set.id !== 'menu' || this.set.failed) { if (this._menuFailed) return null; this.set = new LayerSet(this.ctx, 'menu'); }
      this._sunk = false; this._openFilter(0.01); this._hushCue();
      return new LayerTrack(this, id, this.set, ['base', 'ritmo'], MENU_LEVELS[this.menuLevel || 0]);
    }
    if (!this.set || this.set.id === 'menu' || this.set.failed) return null;
    if (id === 'battle') return new LayerTrack(this, id, this.set, LAYERS, LEVELS[this.level || 0]);
    if (id === 'battle_final') return new LayerTrack(this, id, this.set, ['ultimo'], { ultimo: FINAL_LEVEL });
    return null;
  },
  _startLayers(t, cur) {
    const now = this.ctx.currentTime;
    if (t.id === 'battle_final') {
      // one bar of build-up over the end of the old loops, then the fast one
      const lead = this.cue('ultimo-minuto') ? (4 * 60) / t.set.bpm('ultimo') : 0;
      if (cur) cur.fadeOut(now, lead ? 0.35 : 0.1);
      t.start(now, 0.01, lead);
    } else {
      const lead = t.id === 'battle' && !cur && this.cue('inicio') ? CUE_HIT : 0;
      if (cur) cur.fadeOut(now, 0.8);
      t.start(now, t.id === 'menu' ? 0.8 : 0.02, lead);
    }
  },
  // a set that could not load: hand the same request to the old sources
  _layersFailed(t) {
    if (t.id === 'menu') this._menuFailed = true;
    if (this.current !== t) return;
    const id = t.id, wanted = t.want;
    t.dispose(); this.current = null;
    this.play(id, { fade: 0.4 });
    if (!wanted) this.pause();
  },
  setLevel(n) {
    this.level = n;
    const c = this.current;
    if (c instanceof LayerTrack && c.id === 'battle') c.setGains(LEVELS[n]);
  },
  setMenuLevel(n) {
    this.menuLevel = n;
    const c = this.current;
    if (c instanceof LayerTrack && c.id === 'menu') c.setGains(MENU_LEVELS[n]);
  },
  cue(name, vol = 1) {
    const b = this.ctx && this.set && !this.set.failed && this.set.buf[name];
    if (!b) return false;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b; g.gain.value = UP * vol; s.connect(g); g.connect(this.fileOut);
    s.onended = () => { s.disconnect(); g.disconnect(); if (this._cue && this._cue.s === s) this._cue = null; };
    s.start();
    this._cue = { s, g };
    return true;
  },
  // leaving for the menu or another match: the last cue does not ring over it
  _hushCue() {
    const c = this._cue;
    if (!c) return;
    this._cue = null;
    const now = this.ctx.currentTime;
    c.g.gain.setTargetAtTime(0, now, 0.12); c.s.stop(now + 0.7);
  },
  _openFilter(tau) {
    const f = this.lowpass.frequency, now = this.ctx.currentTime;
    f.cancelScheduledValues(now); f.setTargetAtTime(Math.min(OPEN_HZ, this.ctx.sampleRate / 2 - 100), now, tau);
  },
  underwater(onoff) {
    if (!this.ctx || !this.lowpass || this._sunk === !!onoff) return;
    this._sunk = !!onoff;
    if (!onoff) { this._openFilter(0.18); return; }
    const f = this.lowpass.frequency, now = this.ctx.currentTime;
    f.cancelScheduledValues(now); f.setTargetAtTime(SUNK_HZ, now, 0.07);
  },
  dip(amount, hold = 0.1) {
    if (!this.ctx || !this.dipG) return;
    const g = this.dipG.gain, now = this.ctx.currentTime;
    // a small dip never cuts a bigger one short
    if (this._dip && now < this._dip.until && amount < this._dip.amount) return;
    this._dip = { amount, until: now + hold };
    g.cancelScheduledValues(now); g.setTargetAtTime(1 - amount, now, 0.012); g.setTargetAtTime(1, now + hold, 0.13);
  },
};

/* ------------------------------------------------------------------------------------------------------------
 * Director: reads the match through its events and moves the music. Only things the player can already see or hear count
 * (their own shots, hits, shots fired close by), never a hidden rival getting near: the music must not give them away.
 * ----------------------------------------------------------------------------------------------------------*/
// a round opens calm, and watering the floor only brings the rhythm in once it has gone on for a moment
const OPEN_S = 8, RUN_S = 1.5, RUN_GAP = 1.2, ACT_S = 4.5, FIGHT_S = 6, HOLD_S = 4, NEAR = 15, STREAK_GAP = 12;
let installed = false;
export function installMusicDirector() {
  if (installed) return;
  installed = true;
  const M = () => G.music;
  const st = { act: -99, shot: -99, shot0: 0, open: 0, fight: -99, rose: -99, level: 0, kills: [], run: 0, cueT: -99, dipT: -99 };
  const live = () => { const m = G.match; return !!(m && !m.attract && m.state === 'playing' && m.mode !== 'boss'); };
  const me = () => G.match && G.match.local;
  const near = (p, r = NEAR) => { const l = me(); return !!(l && p && l.pos && l.pos.distanceToSquared(p) < r * r); };
  const update = () => {
    if (!live()) return;
    const t = G.time, want = t - st.fight < FIGHT_S ? 2 : t - st.act < ACT_S ? 1 : 0;
    if (want === st.level || (want < st.level && t - st.rose < HOLD_S)) return;
    if (want > st.level) st.rose = t;
    st.level = want; M()?.setLevel?.(want);
  };
  const fight = () => { st.fight = st.act = G.time; update(); };
  on('match:state', ({ state, match }) => {
    if (!match || match.attract) return;
    if (state === 'intro' || state === 'playing') { Object.assign(st, { act: -99, shot: -99, shot0: 0, open: 0, fight: -99, rose: -99, level: 0, kills: [], run: 0, cueT: -99, dipT: -99 }); st.open = G.time + OPEN_S; M()?.setLevel?.(0); }
    if (state === 'finish' || state === 'judge' || state === 'results') M()?.underwater?.(false);
  });
  on('weapon:fire', ({ actor }) => {
    if (!actor || !live()) return;
    const l = me();
    if (actor === l) {
      if (G.time - st.shot > RUN_GAP) st.shot0 = G.time;
      st.shot = G.time;
      if (G.time > st.open && G.time - st.shot0 > RUN_S) st.act = G.time;
      if (G.time - st.dipT > 0.07) { st.dipT = G.time; M()?.dip?.(0.24, 0.1); }
      if (st.level === 0) update();
    } else if (l && l.alive && actor.team !== l.team && near(actor.pos)) fight();
  });
  on('damage', ({ victim, attacker }) => {
    const l = live() && me();
    if (l && attacker && attacker !== victim && (victim === l || attacker === l)) fight();
  });
  on('hit', ({ attacker }) => { const l = live() && me(); if (l && attacker === l) fight(); });
  on('special:use', ({ actor }) => { if (live() && actor && (actor === me() || near(actor.pos))) { fight(); M()?.dip?.(0.45, 0.6); } });
  on('bomb:explode', ({ pos }) => { if (live() && near(pos)) M()?.dip?.(0.45, 0.3); });
  on('splatted', ({ victim, attacker }) => {
    const l = live() && me();
    if (!l) return;
    if (victim === l) { st.run = 0; st.kills.length = 0; M()?.cue?.('noqueado', 1.5); M()?.underwater?.(true); return; }
    if (attacker !== l) return;
    const t = G.time;
    M()?.dip?.(0.35, 0.25);
    st.kills = st.kills.filter((k) => t - k < 4.2); st.kills.push(t); st.run++;
    // same moments the HUD calls out: two or more at once, or every other one from the third without falling
    if ((st.kills.length >= 2 || (st.run >= 3 && st.run % 2 === 1)) && t - st.cueT > STREAK_GAP) { st.cueT = t; M()?.cue?.('racha'); }
  });
  on('respawn', ({ actor }) => { if (actor && actor === me()) M()?.underwater?.(false); });
  setInterval(update, 250);
}
