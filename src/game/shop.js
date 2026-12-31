// The shop: what costs coins, what the player owns, and how coins are earned. Game coins only — nothing is sold for
// real money. No rendering here, so it can be tested in node.

/** helmet list, in locker order. style.helm = index + 1 (0 = no helmet). Only ever append. */
export const SHOP_HELMETS = [
  ['moto', 'Moto', 0, 0x2f86ff, 0xffd23c], ['racer', 'Carreras', 0, 0xff4fa8, 0x3fe0d0], ['ears', 'Orejitas', 0, 0x2fd27a, 0xfff04a],
  ['bubble', 'Burbuja', 1500, 0xff7a3c, 0xffffff], ['dome', 'Domo', 1500, 0xa04cff, 0xffc83c],
  ['h_obra', 'Constructor', 0], ['h_helice', 'Hélice', 0], ['h_sandia', 'Sandía', 0],
  ['h_gatito', 'Gatito', 2000], ['h_rana', 'Rana', 2000], ['h_abeja', 'Abeja', 2000], ['h_pinguino', 'Pingüino', 2000],
  ['h_panda', 'Panda', 2500], ['h_calabaza', 'Calabaza', 2500], ['h_santa', 'Santa', 2500], ['h_cangrejo', 'Cangrejo', 2500],
  ['h_futbol', 'Fútbol', 3000], ['h_bombero', 'Bombero', 3000], ['h_dona', 'Dona', 3000],
  ['h_pirata', 'Pirata', 3500], ['h_tiburon', 'Tiburón', 3500], ['h_dino', 'Dinosaurio', 3500],
  ['h_vikingo', 'Vikingo', 4000], ['h_alien', 'Alien', 4000], ['h_robot', 'Robot', 4500], ['h_punk', 'Punk', 4500],
  ['h_buzo', 'Buzo', 5000], ['h_cohete', 'Cohete', 5500], ['h_astro', 'Astronauta', 6000], ['h_unicornio', 'Unicornio', 6500],
  ['h_disco', 'Disco', 7000], ['h_dragon', 'Dragón', 8000], ['h_rey', 'Rey', 10000], ['h_oro', 'Oro', 12000], ['h_cangrejo_pro', 'Cangrejo Pro', 0],
  // the surfers' beach hoods, free, in the order of the old HOODS list (character-style.js maps saved looks onto them)
  ['tiburon', 'Tiburón playero', 0], ['estrella', 'Estrella', 0], ['cangrejo', 'Cangrejo playero', 0], ['fresa', 'Fresa', 0], ['tortuga', 'Tortuga', 0],
  ['naranja', 'Naranja', 0], ['kiwi', 'Kiwi', 0], ['uva', 'Uva', 0], ['aguacate', 'Aguacate', 0], ['concha', 'Concha', 0], ['dona', 'Dona playera', 0],
  ['mango', 'Mango', 0], ['sandia', 'Sandía playera', 0], ['pina', 'Piña', 0], ['coco', 'Coco', 0], ['helado', 'Helado', 0], ['solecito', 'Solecito', 0],
  ['nube', 'Nube', 0], ['paleta', 'Paleta', 0], ['limon', 'Limón', 0],
].map(([id, name, price, c1, c2]) => ({ id, name, price, c1, c2 }));

// clothes are indices into the character-style.js tables
const SUIT_PRICES = [0, 300, 300, 300, 300, 300, 200, 400, 200, 300, 500, 300, 200, 300, 300, 400, 500, 600, 600, 600, 600, 800, 1200, 800, 2000, 1000, 800];
const FLAT = { pants: 150, top: 150, shoe: 100 };
export const WEAPON_PRICES = { pinza: 800, pez: 900, caracola: 1200, bow: 500, blade: 600, mitts: 500 };
export const COINS_WIN = 60, COINS_LOSS = 40;
/** the style fields that can cost coins */
export const PAID_SLOTS = ['helm', 'gorro', 'mask', 'suit', 'pants', 'top', 'shoe'];
/** open beach hats (style.gorro = index + 1, 0 = none). Only ever append. */
export const SHOP_HATS = [
  { id: 'h_g_gorra', name: 'Gorra', price: 200 }, { id: 'h_g_lana', name: 'Gorro de lana', price: 200 }, { id: 'h_g_pescador', name: 'Pescador', price: 250 },
  { id: 'h_g_paja', name: 'De paja', price: 300 }, { id: 'h_g_vaquero', name: 'Vaquero', price: 400 }, { id: 'h_g_marino', name: 'Marinero', price: 400 },
  { id: 'h_g_fiesta', name: 'Fiesta', price: 400 }, { id: 'h_g_flores', name: 'Flores', price: 500 }, { id: 'h_g_helice', name: 'Hélice', price: 600 },
  { id: 'h_g_pirata', name: 'Pirata', price: 800 }, { id: 'h_g_copa', name: 'De copa', price: 900 }, { id: 'h_g_corona', name: 'Corona', price: 1500 },
  { id: 'h_g_visera', name: 'Visera', price: 250 }, { id: 'h_g_boina', name: 'Boina', price: 300 }, { id: 'h_g_panuelo', name: 'Pañuelo', price: 300 },
  { id: 'h_g_audifonos', name: 'Audífonos', price: 600 }, { id: 'h_g_gato', name: 'Orejas de gato', price: 500 }, { id: 'h_g_rana', name: 'Ranita', price: 700 },
  { id: 'h_g_pina', name: 'Piñita', price: 700 }, { id: 'h_g_concha', name: 'Concha', price: 800 },
];

/** water masks, worn on the face (style.mask = index + 1, 0 = none). Only ever append. */
export const SHOP_MASKS = [
  { id: 'm_nado', name: 'Gafas de nado', price: 200 }, { id: 'm_buceo', name: 'Buceo', price: 300 }, { id: 'm_surf', name: 'Gafas surf', price: 400 },
  { id: 'm_snorkel', name: 'Snorkel', price: 500 }, { id: 'm_estrella', name: 'Estrella', price: 600 },
  { id: 'm_redondos', name: 'Redondos', price: 200 }, { id: 'm_sol', name: 'De sol', price: 250 }, { id: 'm_cuadrados', name: 'Cuadrados', price: 250 },
  { id: 'm_aviador', name: 'Aviador', price: 350 }, { id: 'm_gato', name: 'Ojo de gato', price: 400 }, { id: 'm_corazon', name: 'Corazón', price: 500 },
  { id: 'm_3d', name: 'Cine 3D', price: 500 }, { id: 'm_persiana', name: 'Persiana', price: 600 },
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
