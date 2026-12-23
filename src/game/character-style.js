// Character style catalog (owner: appearance stream). Everything a squidkid can look like: skin tones, hair styles
// (built by character-geo.js getHairStyle(i)), outfits, eye colours, headgear, brows and named preset looks. The
// Character constructor resolves a style through resolveStyle(); the locker menu lists the same tables.
//
// APPEND-ONLY: never reorder, remove or restyle an existing entry — saved profiles and bots store indices.
// Every table has a parallel *_NAMES list (same length, same order) for the locker UI.
//
// A style is { hair, skin, outfit, eyes, hat, brows }, all integer indices. Missing fields: the original four derive
// from the character's name seed (so rolled bots vary); the newer optional ones (hat, brows) default to 0 = none /
// classic, so looks saved before those fields existed never change. `randomStyle(rng)` rolls a complete look.

// ---- skin: natural tones with deliberate undertones (the skin shader adds warmth/sheen from the base colour) --------
export const SKIN_TONES = [
  '#ffd9c2', // 0 fair, rosy
  '#eab48e', // 1 light warm (freckled)
  '#b37a52', // 2 tan
  '#6e4429', // 3 deep brown
  '#f9e1d3', // 4 porcelain, cool pink undertone
  '#d9a577', // 5 honey, golden undertone
  '#c29a72', // 6 olive, green-gold undertone
  '#8f5a3a', // 7 chestnut, warm red undertone
  '#4a2c20', // 8 ebony, deep cool undertone
];
export const SKIN_NAMES = ['Rosy', 'Peach', 'Tan', 'Cocoa', 'Porcelain', 'Honey', 'Olive', 'Chestnut', 'Ebony'];

// ---- outfits: tee cut, graphic language (pattern → cloth shader), coordinated colourway. Base colours stay in the
// neutral / earth family so every team ink (orange, cobalt, pink, mint, lemon, grape, aqua, cherry, lime, magenta)
// reads as the accent without clashing.
export const OUTFITS = [
  // surf wardrobe: bright, luminous rash-guards + board shorts + neon sneakers
  { shirt: '#19d3ff', shorts: '#ff3d8b', shoe: '#fff04a', sole: '#ffffff', sock: '#ffffff', strap: '#0b3a7a', pattern: 0 },
  { shirt: '#ff5a3c', shorts: '#14c4ff', shoe: '#ffffff', sole: '#ffd23c', sock: '#ffffff', strap: '#7a1f12', pattern: 1 },
  { shirt: '#b6ff3c', shorts: '#2a5bff', shoe: '#ff4fa8', sole: '#ffffff', sock: '#ffffff', strap: '#1a4a12', pattern: 2 },
  { shirt: '#ffe23c', shorts: '#00b5a5', shoe: '#ff6a2a', sole: '#ffffff', sock: '#ffffff', strap: '#6a5a00', pattern: 3 },
  { shirt: '#ffffff', shorts: '#ff4f9a', shoe: '#19d3ff', sole: '#ffffff', sock: '#ffffff', strap: '#1a3a7a', pattern: 4 },
  { shirt: '#9b5cff', shorts: '#3cffd0', shoe: '#fff04a', sole: '#ffffff', sock: '#ffffff', strap: '#3a1a7a', pattern: 5 },
  { shirt: '#ff9a1f', shorts: '#2f6bff', shoe: '#b6ff3c', sole: '#ffffff', sock: '#ffffff', strap: '#7a3a00', pattern: 6 },
  { shirt: '#3cffb0', shorts: '#ff5a5a', shoe: '#ffffff', sole: '#19d3ff', sock: '#ffffff', strap: '#0a5a4a', pattern: 7 },
  { shirt: '#2a6bff', shorts: '#ffe23c', shoe: '#ff4fa8', sole: '#ffffff', sock: '#ffffff', strap: '#0a1f6a', pattern: 8 },
  { shirt: '#ff4fa8', shorts: '#19e0d0', shoe: '#ffffff', sole: '#ff9a1f', sock: '#ffffff', strap: '#6a0a3a', pattern: 9 },
];
export const OUTFIT_NAMES = ['Aqua Guard', 'Sunset Trunks', 'Lime Rider', 'Banana Boardie', 'Pink Splash', 'Violet Wave', 'Mango Surf', 'Mint Tide', 'Blue Barrel', 'Flamingo Fit'];

// ---- eyes: iris gradient [top, bottom] ---------------------------------------------------------------------------
export const IRIS = [
  ['#ffcf3a', '#ff7a00'], // 0 amber
  ['#4ff0dc', '#0b7fb0'], // 1 lagoon
  ['#c9a2ff', '#5b2ad6'], // 2 violet
  ['#a8f56a', '#1d9a4a'], // 3 lime
  ['#ffa3cf', '#d0246e'], // 4 rose
  ['#e6b36a', '#6b3a14'], // 5 hazel
  ['#e4f4ff', '#4f7fc4'], // 6 frost
  ['#ff8f6b', '#b3121c'], // 7 ember
];
export const IRIS_NAMES = ['Amber', 'Lagoon', 'Violet', 'Lime', 'Rose', 'Hazel', 'Frost', 'Ember'];

// ---- hair: built by character-geo.js (STYLES, same order). Tentacle hair always takes the team ink colour. ----------
export const HAIR_STYLE_NAMES = ['Tide', 'Spike', 'Twin', 'Bob', 'Pony', 'Crest', 'Knot', 'Swoop'];
export const HAIR_STYLES = HAIR_STYLE_NAMES.length;

// ---- headgear (optional, `hat`): built into the hair mesh by character-geo.js (HAT_KINDS, same order). Every style's
// tentacles are re-rooted under the rim so nothing clips; styles whose shape sits on top switch to a hat variant
// (low ponytail, low bun, lower twin ties, back flicks). 0 = none.
export const HATS = ['none', 'cap', 'beanie', 'bucket'];
export const HAT_NAMES = ['None', 'Snapback', 'Beanie', 'Bucket Hat'];

// ---- brows (optional, `brows`): shape of the painted-ink brow strokes. 0 = classic.
export const BROWS = ['classic', 'bold', 'arched', 'straight'];
export const BROW_NAMES = ['Classic', 'Bold', 'Arched', 'Straight'];

// ---- named full looks ("characters") the locker can offer one-click -----------------------------------------------
export const PRESETS = [
  { id: 'rookie', name: 'Rookie', blurb: 'Fresh off the ferry, ringer tee and long tentacles.', style: { hair: 0, skin: 0, outfit: 0, eyes: 0, hat: 0, brows: 0 } },
  { id: 'dash', name: 'Dash', blurb: 'Track-top sprinter with a spiky quiff.', style: { hair: 1, skin: 5, outfit: 9, eyes: 1, hat: 0, brows: 1 } },
  { id: 'pip', name: 'Pip', blurb: 'Twin tails, breton stripes, always first to the ferry deck.', style: { hair: 2, skin: 4, outfit: 4, eyes: 4, hat: 0, brows: 2 } },
  { id: 'coral', name: 'Coral', blurb: 'Dip-dyed and unbothered.', style: { hair: 3, skin: 3, outfit: 7, eyes: 5, hat: 0, brows: 0 } },
  { id: 'marlo', name: 'Marlo', blurb: 'Ponytail up, jersey on, game face.', style: { hair: 4, skin: 1, outfit: 8, eyes: 7, hat: 0, brows: 1 } },
  { id: 'riptide', name: 'Riptide', blurb: 'Mohawk crest and a splatter tee. Loud.', style: { hair: 5, skin: 7, outfit: 5, eyes: 3, hat: 0, brows: 3 } },
  { id: 'nori', name: 'Nori', blurb: 'Low bun under a bucket hat, splat camo, very patient charger main.', style: { hair: 6, skin: 6, outfit: 6, eyes: 2, hat: 3, brows: 3 } },
  { id: 'suki', name: 'Suki', blurb: 'Side-swept and too cool for the lobby.', style: { hair: 7, skin: 8, outfit: 1, eyes: 6, hat: 0, brows: 2 } },
  { id: 'kelp', name: 'Kelp', blurb: 'Beanie season, all season.', style: { hair: 3, skin: 2, outfit: 2, eyes: 3, hat: 2, brows: 0 } },
  { id: 'skipper', name: 'Skipper', blurb: 'Snapback, raglan, harbour regular.', style: { hair: 0, skin: 5, outfit: 3, eyes: 0, hat: 1, brows: 1 } },
];

const wrap = (v, n) => ((Math.round(v) % n) + n) % n;
/** Normalise a (possibly partial / out-of-range) style to valid indices; unspecified fields derive from the seed. */
export function resolveStyle(st = {}, seed = 0) {
  const hair = wrap(st.hair ?? seed % HAIR_STYLES, HAIR_STYLES);
  const skin = wrap(st.skin ?? (seed >> 3) % SKIN_TONES.length, SKIN_TONES.length);
  const outfit = wrap(st.outfit ?? (hair + skin + (seed >> 6)) % OUTFITS.length, OUTFITS.length);
  const eyes = wrap(st.eyes ?? (seed >> 9) % IRIS.length, IRIS.length);
  const hat = wrap(st.hat ?? ((seed >> 2) % 3 === 0 ? 0 : 1 + ((seed >> 4) % 3)), HATS.length);   // surfers: sun hats / caps / beanies, some bare-headed
  const brows = wrap(st.brows ?? 0, BROWS.length);
  return { ...st, hair, skin, outfit, eyes, hat, brows };
}

/** A complete random look (bots, "shuffle" in the locker). rng() → [0, 1). About a third of rolls wear headgear. */
export function randomStyle(rng = Math.random) {
  const pick = (n) => Math.min(n - 1, (rng() * n) | 0);
  return {
    hair: pick(HAIR_STYLES), skin: pick(SKIN_TONES.length), outfit: pick(OUTFITS.length), eyes: pick(IRIS.length),
    hat: rng() < 0.34 ? 1 + pick(HATS.length - 1) : 0, brows: pick(BROWS.length),
  };
}

/** Swatch colours for UI chips: { skin, eyes: [a, b], shirt, shorts, ... } of a (resolved) style. */
export function styleSwatch(st) {
  const s = resolveStyle(st);
  const o = OUTFITS[s.outfit];
  return { skin: SKIN_TONES[s.skin], eyes: IRIS[s.eyes], shirt: o.shirt, shorts: o.shorts, shoe: o.shoe, sock: o.sock, strap: o.strap };
}

/**
 * Write a resolved style's colours into a character uniform bundle (makeCharUniforms()): outfit colourway + pattern,
 * iris gradient, and the optional face uniforms. The Character constructor calls this (see docs/HALYARD.md request).
 */
export function applyStyleUniforms(u, st) {
  const o = OUTFITS[st.outfit] || OUTFITS[0];
  u.uShirt.value.set(o.shirt); u.uShorts.value.set(o.shorts); u.uShoe.value.set(o.shoe);
  u.uSole.value.set(o.sole); u.uSock.value.set(o.sock); u.uStrap.value.set(o.strap); u.uPattern.value = o.pattern;
  if (globalThis.__BAREFOOT !== false) {   // surfer look: bare feet (shoe, sole and socks take the skin tone)
    const sk = SKIN_TONES[st.skin] || SKIN_TONES[0];
    const c = Array.isArray(sk) ? sk[0] : (sk.base || sk);
    u.uShoe.value.set(c); u.uSole.value.set(c); u.uSock.value.set(c);
  }
  const ir = IRIS[st.eyes] || IRIS[0];
  u.uIris.value.set(ir[0]); u.uIris2.value.set(ir[1]);
}
