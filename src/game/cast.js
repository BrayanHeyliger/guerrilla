// The cast: twelve kids with their own face, head shape, hair, body and clothes. A look with `style.char` is one of
// them. Their clothes come with them (a costume picked in the shop still goes on top); hoods and helmets use the
// plain head shape so the face always sits well inside.
const kid = (id, name, blurb, look, shape, extra = {}) => ({ id, name, blurb, look, shape, ...extra });
// look: the style the locker preset sets · suit: their own outfit · body: body-types.js · puff: deforms the curly puff
// (with look.hair = 8) · bald: shaved
export const CAST = Object.fromEntries([
  kid('dani', 'Dani', 'The leader.', { hair: 4, hairCol: 2, skin: 5, outfit: 0 }, { jaw: 0.88, chin: 0.008, cheek: 0.95 }, { suit: 8 }),
  kid('bruno', 'Bruno', 'Strong and kind.', { hair: 8, hairCol: 2, skin: 3, outfit: 1 }, { jaw: 1.14, cheek: 1.08, w: 1.04, h: 0.97 }, { suit: 7, body: 'robusto', puff: { sy: 0.55, sx: 1.12, flat: 1.405 } }),
  kid('nina', 'Nina', 'Always curious.', { hair: 8, hairCol: 3, skin: 0, outfit: 2 }, { jaw: 0.93, chin: -0.007, cheek: 1.06, h: 0.96 }, { suit: 16, body: 'chiqui', puff: { sx: 1.28, sy: 1.16, sz: 1.18 } }),
  kid('rocco', 'Rocco', 'Up to something.', { hair: 8, hairCol: 0, skin: 2, outfit: 3 }, { jaw: 0.9, chin: 0.012, cheek: 0.94 }, { suit: 9, puff: { sx: 0.42, sy: 1.5, sz: 1.05 } }),
  kid('marisol', 'Marisol', 'Pure joy.', { hair: 8, hairCol: 7, skin: 9, outfit: 4 }, { jaw: 1.04, cheek: 1.1, chin: -0.004 }, { suit: 12, body: 'redondo', puff: { sx: 1.45, sy: 1.26, sz: 1.3 } }),
  kid('maxi', 'Maxi', 'Plays to win.', { hair: 8, hairCol: 2, skin: 8, outfit: 5 }, { jaw: 1.04, chin: 0.015, cheek: 0.94, h: 1.03 }, { suit: 14, body: 'alto', bald: true }),
  kid('kiara', 'Kiara', 'The artist.', { hair: 8, hairCol: 5, skin: 6, outfit: 6 }, { jaw: 0.91, cheek: 1.03, chin: 0.004 }, { suit: 3, puff: { sx: 1.2, sy: 1.35, sz: 1.1 } }),
  kid('tobi', 'Tobi', 'Still half asleep.', { hair: 8, hairCol: 1, skin: 1, outfit: 7 }, { jaw: 1.08, cheek: 1.12, chin: -0.006 }, { suit: 15, body: 'redondo', puff: { sx: 1.35, sy: 0.85, sz: 1.3 } }),
  kid('pipo', 'Pipo', 'Makes everyone laugh.', { hair: 1, hairCol: 3, skin: 4, outfit: 8 }, { jaw: 0.95, cheek: 1.08, w: 1.03 }, { suit: 11 }),
  kid('zuri', 'Zuri', 'Never backs down.', { hair: 6, hairCol: 2, skin: 8, outfit: 9 }, { jaw: 0.95, cheek: 0.96, chin: 0.006 }, { suit: 13 }),
  kid('enzo', 'Enzo', 'Looking good.', { hair: 7, hairCol: 6, skin: 1, outfit: 2 }, { jaw: 0.94, chin: 0.014, cheek: 0.95, h: 1.02 }, { suit: 1, body: 'alto' }),
  kid('abril', 'Abril', 'Quiet, big heart.', { hair: 3, hairCol: 7, skin: 4, outfit: 5 }, { jaw: 0.94, chin: -0.007, cheek: 1.07, h: 0.97 }, { suit: 6, body: 'chiqui' }),
].map((k) => [k.id, k]));
export const CAST_IDS = Object.keys(CAST);
export const castStyle = (id) => ({ toon: 0, hat: 0, eyes: 1, brows: 0, hood: 0, helm: 0, ...CAST[id].look, char: id });
export const castPresets = () => CAST_IDS.map((id) => ({ id, name: CAST[id].name, blurb: CAST[id].blurb, style: castStyle(id) }));
