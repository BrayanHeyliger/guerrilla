// WATER RUMBLE — which garments each look wears (the shapes are built in garments.js). No imports: the style tables and
// the shaders read this before anything is modelled.
// ---- which garments a look wears -----------------------------------------------------------------------------------
// legs: fit straight | taper | baggy | puffy | tight, hem = height of the trouser hem, end = how it finishes; under = worn under the shorts
const long = (fit, end = 'hem', hem = 0.112, x = {}) => ({ fit, end, hem, ...x });
const SUIT = {
  1: { legs: long('straight'), arms: 'loose', shoe: { kind: 'dress' } },
  2: { legs: long('slim', 'hem', 0.12), arms: 'tight', shoe: { kind: 'sneaker', bones: 1 } },
  3: { legs: long('taper'), arms: null, shoe: { kind: 'boot', top: 0.17, straps: 2 } },
  4: { legs: long('baggy', 'tuck', 0.2), arms: 'loose', shoe: { kind: 'boot', top: 0.215, fur: 1 } },
  5: { legs: long('tight', 'hem', 0.12, { under: 1 }), arms: 'loose', shoe: { kind: 'elf' } },
  6: { legs: null, arms: 'knit', shoe: { kind: 'sneaker' } },
  7: { legs: long('baggy', 'tuck', 0.175), arms: 'loose', shoe: { kind: 'boot', top: 0.2, band: 1 } },
  8: { legs: null, arms: null, shoe: null },
  9: { legs: long('taper', 'torn', 0.23), arms: 'puffy', shoe: { kind: 'boot', top: 0.2, fold: 1 } },
  10: { legs: long('puffy', 'ring', 0.155), arms: 'puffy', shoe: { kind: 'moon' } },
  11: { legs: long('baggy', 'elastic', 0.15), arms: 'puffy', shoe: { kind: 'clown' } },
  12: { legs: null, arms: null, shoe: null },
  13: { legs: long('baggy', 'wrap', 0.19), arms: 'wrap', shoe: { kind: 'tabi' } },
  14: { legs: long('slim', 'hem', 0.125), arms: 'tight', shoe: { kind: 'tabi' } },
  15: { legs: long('baggy', 'elastic', 0.125), arms: 'loose', shoe: { kind: 'paw' } },
  16: { legs: long('tight', 'hem', 0.14, { under: 1 }), arms: 'tight', shoe: { kind: 'boot', top: 0.21, fold: 2 } },
  17: { legs: long('straight'), arms: 'loose', shoe: { kind: 'dress' } },
  18: { legs: long('straight'), arms: 'loose', shoe: { kind: 'dress' } },
  19: { legs: long('straight'), arms: 'loose', shoe: { kind: 'sneaker' } },
  20: { legs: long('straight', 'cuff', 0.125), arms: null, shoe: { kind: 'boot', top: 0.15, toe: 1 } },
  21: { legs: long('straight'), arms: 'loose', shoe: { kind: 'dress' } },
  22: { legs: long('straight', 'ring', 0.15), arms: 'loose', shoe: { kind: 'moon' } },
  23: { legs: long('tight', 'hem', 0.12, { under: 1 }), arms: 'tight', shoe: { kind: 'boot', top: 0.15 } },
  24: { legs: long('baggy', 'tuck', 0.2), arms: 'puffy', shoe: { kind: 'boot', top: 0.215, fold: 2 } },
  25: { legs: long('tight', 'hem', 0.12, { under: 1 }), arms: 'tight', shoe: { kind: 'fin' } },
  26: { legs: long('tight', 'sock', 0.1, { under: 1, top: 0.305 }), arms: null, shoe: { kind: 'stud' } },
  27: { legs: long('tight', 'hem', 0.115, { under: 1 }), arms: 'tight', shoe: null },
};
const BOTTOM = { 7: long('straight', 'cuff', 0.12), 8: long('baggy', 'elastic', 0.13, { cargo: 1 }), 9: long('taper', 'elastic', 0.125), 10: long('taper', 'hem', 0.115), 11: long('tight', 'hem', 0.115, { under: 1 }), 12: long('baggy', 'hem', 0.255) };
export const TOP = { 1: 'tank', 2: 'henley', 3: 'rash', 4: 'tank', 5: 'ringer', 6: 'polo', 7: 'tank' };
const SHOE = { 1: { kind: 'sneaker' }, 2: { kind: 'boot', top: 0.15, straps: 1 }, 3: { kind: 'high' }, 4: { kind: 'clog' }, 5: { kind: 'tabi' }, 6: { kind: 'sneaker', strap: 1 }, 7: { kind: 'sneaker', run: 1 } };

/** The garments of a style, or null for the plain tee, shorts and flip-flops. */
export function garmentSpec(st) {
  if (!st || typeof st !== 'object') return null;
  const su = st.suit | 0, s = SUIT[su], pants = s?.legs ? 0 : st.pants | 0, top = su ? 0 : st.top | 0, shoe = st.shoe | 0;
  if (!s && !pants && !top && !shoe) return null;
  return { key: `${su}.${pants}.${top}.${shoe}`, suit: su, pants, top, legs: s?.legs || BOTTOM[pants] || null, arms: s?.arms || null, shoe: SHOE[shoe] || s?.shoe || null, sleeveless: TOP[top] === 'tank', noCord: (!!s?.legs && !s.legs.under) || [6, 7, 8, 10, 12].includes(pants) };
}
/** The trousers of a style (hem, under …) or null, and whether its shoes cover the foot: what the skin shader follows. */
export const trouserHem = (st) => garmentSpec(st)?.legs || null;
export const longSleeves = (st) => !!garmentSpec(st)?.arms;
export const closedShoes = (st) => !!garmentSpec(st)?.shoe;
