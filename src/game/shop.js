// The shop: what costs coins, what the player owns, and how coins are earned. Game coins only — nothing is sold for
// real money. No rendering here, so it can be tested in node.

/** helmet list, in locker order. style.helm = index + 1 (0 = no helmet). Only ever append. */
export const SHOP_HELMETS = [
  ['moto', 'Motorbike', 0, 0x2f86ff, 0xffd23c], ['racer', 'Racing', 0, 0xff4fa8, 0x3fe0d0], ['ears', 'Little Ears', 0, 0x2fd27a, 0xfff04a],
  ['bubble', 'Bubble Visor', 1500, 0xff7a3c, 0xffffff], ['dome', 'Dome', 1500, 0xa04cff, 0xffc83c],
  ['h_obra', 'Hard Hat', 0], ['h_helice', 'Propeller', 0], ['h_sandia', 'Watermelon', 0],
  ['h_gatito', 'Kitty', 2000], ['h_rana', 'Frog', 2000], ['h_abeja', 'Bee', 2000], ['h_pinguino', 'Penguin', 2000],
  ['h_panda', 'Panda', 2500], ['h_calabaza', 'Pumpkin', 2500], ['h_santa', 'Santa', 2500], ['h_cangrejo', 'Crab', 2500],
  ['h_futbol', 'Football', 3000], ['h_bombero', 'Firefighter', 3000], ['h_dona', 'Doughnut', 3000],
  ['h_pirata', 'Pirate', 3500], ['h_tiburon', 'Shark', 3500], ['h_dino', 'Dinosaur', 3500],
  ['h_vikingo', 'Viking', 4000], ['h_alien', 'Alien', 4000], ['h_robot', 'Robot', 4500], ['h_punk', 'Punk', 4500],
  ['h_buzo', 'Deep Diver', 5000], ['h_cohete', 'Rocket', 5500], ['h_astro', 'Astronaut', 6000], ['h_unicornio', 'Unicorn', 6500],
  ['h_disco', 'Disco', 7000], ['h_dragon', 'Dragon', 8000], ['h_rey', 'King', 10000], ['h_oro', 'Gold', 12000], ['h_cangrejo_pro', 'Crab Pro', 0],
  // the surfers' beach hoods, free, in the order of the old HOODS list (character-style.js maps saved looks onto them)
  ['tiburon', 'Beach Shark', 0], ['estrella', 'Starfish', 0], ['cangrejo', 'Beach Crab', 0], ['fresa', 'Strawberry', 0], ['tortuga', 'Turtle', 0],
  ['naranja', 'Orange', 0], ['kiwi', 'Kiwi', 0], ['uva', 'Grape', 0], ['aguacate', 'Avocado', 0], ['concha', 'Scallop', 0], ['dona', 'Beach Doughnut', 0],
  ['mango', 'Mango', 0], ['sandia', 'Beach Melon', 0], ['pina', 'Pineapple', 0], ['coco', 'Coconut', 0], ['helado', 'Ice Cream', 0], ['solecito', 'Little Sun', 0],
  ['nube', 'Cloud', 0], ['paleta', 'Popsicle', 0], ['limon', 'Lemon', 0],
].map(([id, name, price, c1, c2]) => ({ id, name, price, c1, c2 }));

// clothes are indices into the character-style.js tables
const SUIT_PRICES = [0, 300, 300, 300, 300, 300, 200, 400, 200, 300, 500, 300, 200, 300, 300, 400, 500, 600, 600, 600, 600, 800, 1200, 800, 2000, 1000, 800];
const FLAT = { pants: 150, top: 150, shoe: 100 };
export const WEAPON_PRICES = { pinza: 800, pez: 900, caracola: 1200, bow: 500, blade: 600, mitts: 500, cachalote: 1200, martillo: 900 };
export const COINS_WIN = 60, COINS_LOSS = 40;
/** the style fields that can cost coins */
export const PAID_SLOTS = ['helm', 'gorro', 'mask', 'suit', 'pants', 'top', 'shoe'];
/** open beach hats (style.gorro = index + 1, 0 = none). Only ever append. */
export const SHOP_HATS = [
  { id: 'h_g_gorra', name: 'Baseball Cap', price: 200 }, { id: 'h_g_lana', name: 'Wool Hat', price: 200 }, { id: 'h_g_pescador', name: 'Bucket Hat', price: 250 },
  { id: 'h_g_paja', name: 'Straw Hat', price: 300 }, { id: 'h_g_vaquero', name: 'Cowboy Hat', price: 400 }, { id: 'h_g_marino', name: 'Sailor Hat', price: 400 },
  { id: 'h_g_fiesta', name: 'Party Hat', price: 400 }, { id: 'h_g_flores', name: 'Flower Crown', price: 500 }, { id: 'h_g_helice', name: 'Propeller Cap', price: 600 },
  { id: 'h_g_pirata', name: 'Pirate Hat', price: 800 }, { id: 'h_g_copa', name: 'Top Hat', price: 900 }, { id: 'h_g_corona', name: 'Royal Crown', price: 1500 },
  { id: 'h_g_visera', name: 'Sun Visor', price: 250 }, { id: 'h_g_boina', name: 'Beret', price: 300 }, { id: 'h_g_panuelo', name: 'Bandana', price: 300 },
  { id: 'h_g_audifonos', name: 'Headset', price: 600 }, { id: 'h_g_gato', name: 'Cat Ears', price: 500 }, { id: 'h_g_rana', name: 'Froggy Hat', price: 700 },
  { id: 'h_g_pina', name: 'Pineapple Hat', price: 700 }, { id: 'h_g_concha', name: 'Shell Tiara', price: 800 },
];

/** water masks, worn on the face (style.mask = index + 1, 0 = none). Only ever append. */
export const SHOP_MASKS = [
  { id: 'm_nado', name: 'Swim Goggles', price: 200 }, { id: 'm_buceo', name: 'Dive Mask', price: 300 }, { id: 'm_surf', name: 'Surf Shades', price: 400 },
  { id: 'm_snorkel', name: 'Snorkel', price: 500 }, { id: 'm_estrella', name: 'Star Shades', price: 600 },
  { id: 'm_redondos', name: 'Round Specs', price: 200 }, { id: 'm_sol', name: 'Sunglasses', price: 250 }, { id: 'm_cuadrados', name: 'Square Specs', price: 250 },
  { id: 'm_aviador', name: 'Aviators', price: 350 }, { id: 'm_gato', name: 'Cat-Eye Shades', price: 400 }, { id: 'm_corazon', name: 'Heart Shades', price: 500 },
  { id: 'm_3d', name: '3D Glasses', price: 500 }, { id: 'm_persiana', name: 'Shutter Shades', price: 600 },
];

/** surfers to unlock (style.toon → a player level, or coins): Nico, Zoe · Teo, Maya · Leo · Ivy. The rest are free. */
export const SURFER_LOCKS = { 8: { level: 5 }, 7: { level: 5 }, 4: { coins: 1500 }, 3: { coins: 1500 }, 10: { coins: 2500 }, 11: { level: 15 } };
/** the level still needed for this surfer, or 0 */
export const levelNeeded = (profile, toon) => { const l = SURFER_LOCKS[toon]?.level || 0; return (profile?.level || 1) >= l ? 0 : l; };

/** price of value `i` of a style slot (helm, suit, pants, top, shoe), of a weapon id (slot 'weapon') or of a surfer */
export function priceOf(slot, i) {
  if (slot === 'weapon') return WEAPON_PRICES[i] || 0;
  if (slot === 'surfer') return SURFER_LOCKS[i]?.coins || 0;
  if (!(i > 0)) return 0;
  if (slot === 'helm') return SHOP_HELMETS[i - 1]?.price || 0;
  if (slot === 'gorro') return SHOP_HATS[i - 1]?.price || 0;
  if (slot === 'mask') return SHOP_MASKS[i - 1]?.price || 0;
  if (slot === 'suit') return SUIT_PRICES[i] || 0;
  return FLAT[slot] || 0;
}
// helmets are stored by id, so the list can be re-ordered in the shop without losing purchases
export const itemKey = (slot, i) => `${slot}:${slot === 'helm' ? SHOP_HELMETS[i - 1]?.id : slot === 'gorro' ? SHOP_HATS[i - 1]?.id : slot === 'mask' ? SHOP_MASKS[i - 1]?.id : i}`;
export const owns = (profile, slot, i) => !!profile?.owned?.includes(itemKey(slot, i))
  || (priceOf(slot, i) === 0 && !(slot === 'surfer' && levelNeeded(profile, i)));

/** Buys an item. Returns { ok } or { ok: false, missing } (coins short). The caller saves the profile. */
export function buy(profile, slot, i) {
  if (owns(profile, slot, i)) return { ok: true };
  if (slot === 'surfer' && levelNeeded(profile, i)) return { ok: false, missing: 0 };   // by level, not for sale
  const price = priceOf(slot, i), coins = profile.coins || 0;
  if (coins < price) return { ok: false, missing: price - coins };
  profile.coins = coins - price;
  profile.owned = [...(profile.owned || []), itemKey(slot, i)];
  return { ok: true };
}

/** Coins for a finished match. */
export function earn(profile, won) {
  const n = won ? COINS_WIN : COINS_LOSS;
  profile.coins = (profile.coins || 0) + n;
  return n;
}

/** Once, for a profile from before the shop: what it is already wearing stays its own. */
export function initShop(profile) {
  if (Array.isArray(profile.owned)) return false;
  profile.owned = [];
  profile.coins = profile.coins || 0;
  for (const slot of PAID_SLOTS) { const i = profile.style?.[slot] | 0; if (priceOf(slot, i)) profile.owned.push(itemKey(slot, i)); }
  if (priceOf('weapon', profile.weapon)) profile.owned.push(itemKey('weapon', profile.weapon));
  return true;
}

/** Once, when surfer locks arrive: a player keeps the surfer they already are; a new one starts as Kai (toon 0).
    `played` = the profile existed before. Returns true if the profile changed. */
export function initSurfers(profile, played) {
  if (profile.surfersInit) return false;
  profile.surfersInit = true;
  const toon = profile.style?.toon;
  if (toon == null || owns(profile, 'surfer', toon)) return true;
  if (played) profile.owned = [...(profile.owned || []), itemKey('surfer', toon)];
  else profile.style = { ...profile.style, toon: 0 };
  return true;
}

/** A style with everything the player does not own taken off (shuffle, saved looks). */
export function wearable(profile, style) {
  const out = { ...style };
  for (const slot of PAID_SLOTS) if (!owns(profile, slot, out[slot] | 0)) out[slot] = 0;
  if (out.toon != null && !owns(profile, 'surfer', out.toon)) out.toon = 0;
  return out;
}
