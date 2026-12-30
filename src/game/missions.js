// Daily missions and the daily gift. Game coins only, nothing is sold for real money. No rendering here, so it runs
// in node too. The day is the phone's own calendar day; everything resets at its midnight.

export const GIFT = 50;

// id, what counts, goal, coins, English, Spanish. `count` reads one finished match.
const POOL = {
  play: [
    { id: 'play3', goal: 3, coins: 80, en: 'Play 3 matches', es: 'Juega 3 partidas', count: () => 1 },
    { id: 'play2', goal: 2, coins: 60, en: 'Play 2 matches', es: 'Juega 2 partidas', count: () => 1 },
  ],
  skill: [
    { id: 'soak8', goal: 8, coins: 100, en: 'Soak 8 rivals', es: 'Empapa a 8 rivales', count: (m) => m.splats },
    { id: 'ground', goal: 1500, coins: 100, en: 'Wet 1,500 points of ground', es: 'Moja 1.500 puntos de suelo', count: (m) => m.turf },
    { id: 'soak5', goal: 5, coins: 80, en: 'Soak 5 rivals', es: 'Empapa a 5 rivales', count: (m) => m.splats },
  ],
  goal: [
    { id: 'win1', goal: 1, coins: 120, en: 'Win a match', es: 'Gana una partida', count: (m) => (m.won ? 1 : 0) },
    { id: 'zones', goal: 1, coins: 90, en: 'Play Zone Control', es: 'Juega Control de zona', count: (m) => (m.mode === 'zones' ? 1 : 0) },
    { id: 'tide', goal: 1, coins: 90, en: 'Play Tide War', es: 'Juega Marea', count: (m) => (m.mode === 'tide' ? 1 : 0) },
    { id: 'boss', goal: 1, coins: 120, en: 'Play the final boss', es: 'Juega contra el jefe final', count: (m) => (m.mode === 'boss' ? 1 : 0) },
  ],
};
const BY_ID = new Map(Object.values(POOL).flat().map((d) => [d.id, d]));

export const dayKey = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const dayNumber = (key) => Math.floor(Date.parse(`${key}T00:00:00Z`) / 864e5);

/** Today's three missions (one of each kind), made fresh when the day changes. Returns profile.daily. */
export function today(profile, now = new Date()) {
  const key = dayKey(now);
  const d = profile.daily;
  if (d && d.day === key && Array.isArray(d.list) && d.list.every((m) => BY_ID.has(m.id))) return d;
  const n = dayNumber(key);
  const pick = (kind, k) => POOL[kind][(((n + k) % POOL[kind].length) + POOL[kind].length) % POOL[kind].length];
  profile.daily = { day: key, gift: false, list: [pick('play', 0), pick('skill', 1), pick('goal', 2)].map((m) => ({ id: m.id, have: 0, claimed: false })) };
  return profile.daily;
}

/** What the screen shows. */
export function view(profile, now = new Date()) {
  const d = today(profile, now);
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const list = d.list.map((m) => { const def = BY_ID.get(m.id); return { ...def, have: Math.min(def.goal, m.have), done: m.have >= def.goal, claimed: m.claimed }; });
  return { list, gift: d.gift, hoursLeft: Math.max(1, Math.ceil((midnight - now) / 36e5)), done: list.filter((m) => m.done).length,
    ready: list.filter((m) => m.done && !m.claimed).length + (d.gift ? 0 : 1) };
}

/** A match ended: { won, splats, turf, mode }. */
export function record(profile, match, now = new Date()) {
  for (const m of today(profile, now).list) m.have += Math.max(0, Math.round(BY_ID.get(m.id).count(match) || 0));
}

/** Take the coins of a finished mission. Returns the coins paid (0 if not finished or already taken). */
export function claim(profile, id, now = new Date()) {
  const m = today(profile, now).list.find((x) => x.id === id);
  if (!m || m.claimed || m.have < BY_ID.get(id).goal) return 0;
  m.claimed = true;
  profile.coins = (profile.coins || 0) + BY_ID.get(id).coins;
  return BY_ID.get(id).coins;
}

export function claimGift(profile, now = new Date()) {
  const d = today(profile, now);
  if (d.gift) return 0;
  d.gift = true;
  profile.coins = (profile.coins || 0) + GIFT;
  return GIFT;
}
