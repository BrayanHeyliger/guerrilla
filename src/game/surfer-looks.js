// One look per surfer, so no two share a face, a haircut and a colour. Hair: a style (surfer-hair.js) and its colour.
// The twelve cast kids keep the face painted for them; everyone else gets their own mix of painted eyes, brows,
// nose and mouth, plus marks, and their own head shape.
const face = (eyes, brows, nose, mouth, more = {}) => ({ eyes, brows, nose, mouth, ...more });
const look = (hair, color, extra = {}) => ({ hair, color, ...extra });

export const SURFER_LOOKS = {
  // the cast
  dani: look('sweep', '#2a1a12'), bruno: look('flat', '#141012'), nina: look('afro', '#b5482a'), rocco: look('mohawk', '#1f8f7a'),
  marisol: look('puffs', '#2a1610'), maxi: look('bald', '#1f1a1c'), kiara: look('buns', '#7b3fc4'), tobi: look('curlytop', '#8a5a34'),
  pipo: look('spikes', '#d8641f'), zuri: look('bun', '#171215'), enzo: look('quiff', '#c9a06a'), abril: look('bob', '#3a2418'),
  // the classic surfers
  tito: look('crop', '#1f1a1c', { top: 3, shape: { jaw: 1.06, cheek: 1.08 }, face: face('bruno', 'dani', 'own', 'pipo') }),
  kai: look('quiff', '#1b1618', { top: 4, shape: { jaw: 0.92, h: 1.03 }, face: face('own', 'own', 'dani', 'enzo') }),
  luna: look('long', '#e9e2d0', { top: 7, shape: { jaw: 0.9, chin: -0.006 }, face: face('marisol', 'abril', 'abril', 'kiara', { blush: 0.5 }) }),
  rio: look('spikes', '#2b6fd6', { top: 1, shape: { jaw: 1.1, w: 1.03 }, face: face('maxi', 'bruno', 'zuri', 'zuri', { freckles: 1 }) }),
  maya: look('pony', '#1c1416', { top: 5, shape: { cheek: 1.1, h: 0.97 }, face: face('abril', 'kiara', 'bruno', 'pipo', { mole: 1 }) }),
  teo: look('bowl', '#c4571f', { top: 6, shape: { jaw: 1.12, cheek: 1.1, h: 0.95 }, face: face('tobi', 'tobi', 'nina', 'bruno') }),
  sol: look('twin', '#f2c04e', { top: 2, shape: { jaw: 0.94, cheek: 1.05 }, face: face('nina', 'marisol', 'own', 'nina', { freckles: 1 }) }),
  max: look('afro', '#4a2c17', { top: 4, shape: { w: 1.05, chin: 0.01 }, face: face('rocco', 'maxi', 'enzo', 'rocco') }),
  zoe: look('lob', '#c2305f', { top: 1, shape: { jaw: 0.9, chin: 0.012 }, face: face('zuri', 'zuri', 'abril', 'dani') }),
  nico: look('buzz', '#2a2224', { top: 6, shape: { h: 1.04, jaw: 0.96 }, face: face('dani', 'enzo', 'maxi', 'maxi') }),
  coral: look('long', '#c8522a', { top: 3, shape: { jaw: 0.95, h: 1.02 }, face: face('enzo', 'nina', 'marisol', 'marisol', { freckles: 1 }) }),
  leo: look('curlytop', '#e2b866', { top: 2, shape: { cheek: 1.12, w: 1.04 }, face: face('pipo', 'rocco', 'kiara', 'rocco', { blush: 0.4 }) }),
  ivy: look('bob', '#1f7a5c', { top: 7, shape: { jaw: 0.88, h: 1.04 }, face: face('kiara', 'dani', 'bruno', 'abril') }),
  // the beach snacks
  sandia: look('puffs', '#e0447a', { top: 6, shape: { cheek: 1.09 }, face: face('nina', 'kiara', 'dani', 'kiara') }),
  pina: look('pony', '#f0c24a', { top: 3, shape: { h: 1.05, jaw: 0.94 }, face: face('dani', 'marisol', 'pipo', 'own', { mole: 1 }) }),
  coco: look('buns', '#3a2010', { top: 1, shape: { jaw: 1.04, h: 0.96 }, face: face('marisol', 'bruno', 'maxi', 'bruno') }),
  helado: look('sweep', '#f2a6c0', { top: 7, shape: { cheek: 1.06, chin: -0.005 }, face: face('enzo', 'abril', 'nina', 'pipo', { blush: 0.6 }) }),
  solecito: look('mohawk', '#ffb01f', { top: 5, shape: { w: 1.02, h: 1.02 }, face: face('own', 'pipo', 'rocco', 'pipo', { freckles: 1 }) }),
  nube: look('afro', '#cfe6f7', { top: 2, shape: { jaw: 0.97, cheek: 1.1 }, face: face('tobi', 'abril', 'own', 'tobi', { blush: 0.5 }) }),
  paleta: look('twin', '#8b4fd0', { top: 4, shape: { jaw: 0.92 }, face: face('kiara', 'marisol', 'enzo', 'nina', { stars: 1 }) }),
  limon: look('spikes', '#a9d63a', { top: 1, shape: { jaw: 0.95, chin: 0.015, h: 1.03 }, face: face('zuri', 'pipo', 'zuri', 'zuri') }),
};
