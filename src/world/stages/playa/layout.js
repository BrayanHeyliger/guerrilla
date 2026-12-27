// Playa Caribe — the first stage made for GUERRILLA (not inherited): a Caribbean beach between two piers.
//   • spawn: the terrace of the turquoise house on the malecón — a row of painted balcony houses is the back wall; a
//     wide stair straight at the sand, a side ramp down to the promenade
//   • centre "La Arena": open sand and, in the middle of the map, the great sand castle you go into: ground hall,
//     windowed first floor, battlemented terrace and a lookout, ramps between them (Tide War keeps the old low deck)
//   • right lane (−X for Alpha) "Surf club": a palenque with a roof deck (2.8 m) — stairs from base and from mid
//   • left lane (+X) "El Muelle": a timber pier over the sea with the fruit kiosk in the way; a crosswalk links it to the
//     lifeguard deck. The water between pier and sand can be jumped on a board
import { SLIDE } from '../../slide.js';
import { PATTERN, B, R } from '../../mapkit.js';
import { SURF } from './surfaces.js';

const K = {
  sand: '#f6d896', malecon: '#efd59c', ramp: '#e2b46c', wood: '#d6a56e', woodDk: '#a9764a', spawn: '#f4ead6', stone: '#e9d8bd',
  yellow: '#ffc83d', pink: '#ff7d8d', turquoise: '#2fc4b8', orange: '#ff8f45', blue: '#4a90f0', white: '#fbf5ea', club: '#ffb347', castle: '#ebbd75',
};
const sand = (o = {}) => ({ color: K.sand, pattern: SURF.sand, ...o });
const pier = (o = {}) => ({ color: K.wood, pattern: PATTERN.planks, ...o });
const TIDE = { onlyIn: 'tide' };
const cas = (x0, x1, y0, y1, z0, z1, tag, o = {}) => B(x0, x1, y0, y1, z0, z1, { tag, color: K.castle, pattern: SURF.sand, notIn: 'tide', ...o });
const ramp = (lo, hi, w, o) => R(lo, hi, w, { tag: 'castle-stair', color: K.ramp, pattern: SURF.sand, notIn: 'tide', ...o });
const house = (x0, x1, h, c) => B(x0, x1, 0, h, -44, -41.6, { tag: 'house', roof: true, color: c, pattern: PATTERN.render });

export const LAYOUT = {
  id: 'playa',
  bounds: { minX: -26, maxX: 26, minZ: -44, maxZ: 44 },
  spawnPads: [[0, 2.4, -39.6], [0, 2.4, 39.6]],
  spawnBarrier: 4.2,
  slide: SLIDE,             // start on a tower, ride down (not in Tide War)
  intro: { from: [15, 9, 12], lookFrom: [0, 2.5, 0], toBack: 3.0 },
  art: { from: [30, 17, -40], look: [-3, 0, -6], fov: 56 },
  single: [
    // ---- the isthmus, with the great sand castle on it (Tide War keeps the low lifeguard deck: its wave crosses here)
    B(-10, 10, -2, 0, -8, 8, sand({ tag: 'isthmus' })),
    B(-3.6, 3.6, 0, 2.4, -3.4, 3.4, pier({ tag: 'guard-deck', ...TIDE })),
    B(-1.2, 1.2, 2.4, 4.5, -1.2, 1.2, { tag: 'guard-hut', roof: true, color: K.white, pattern: PATTERN.weatherboard, ...TIDE }),
    // first floor, middle span
    cas(-4.5, 4.5, 3.0, 3.2, -5.5, 5.5, 'castle-floor1'),
    // roof terrace, middle band
    cas(-7, 7, 6.0, 6.2, -3.6, 3.6, 'castle-terrace'),
    // the lookout on four posts
    cas(-2.6, 2.6, 8.4, 8.6, -2, 2, 'castle-lookout'),
  ],
  half: [
    // ================= the great sand castle (this half; the other is its mirror)
    // ground hall: an arched way in on each side
    cas(-1.6, 1.6, 2.45, 3.0, -6, -5.5, 'castle-lintel'),
    // front wall with a window each side of the door (light inside, and a spot to shoot from)
    ...[-1, 1].flatMap((s) => { const X = (a, b) => (s < 0 ? [-b, -a] : [a, b]); return [
      cas(...X(1.6, 3.2), 0, 3.0, -6, -5.5, 'castle-wall'), cas(...X(5.2, 7), 0, 3.0, -6, -5.5, 'castle-wall'),
      cas(...X(3.2, 5.2), 0, 1.0, -6, -5.5, 'castle-sill'), cas(...X(3.2, 5.2), 2.3, 3.0, -6, -5.5, 'castle-head')]; }),
    cas(-7, -6.5, 0, 3.0, -5.5, 2.6, 'castle-wall'), cas(-7, -6.5, 0, 3.0, 4.8, 5.5, 'castle-wall'), cas(-7, -6.5, 2.45, 3.0, 2.6, 4.8, 'castle-lintel'),
    // ramp up to the first floor, along the side wall
    ramp([-5.5, 0, -4.6], [-5.5, 3.2, 1.6], 2, { thin: true, thickness: 0.35 }),
    cas(-6.5, -4.5, 3.0, 3.2, -5.5, -2.6, 'castle-floor1'), cas(-6.5, -4.5, 3.0, 3.2, 1.6, 5.5, 'castle-floor1'),
    // first floor: windows all round
    cas(-7, 7, 3.0, 4.1, -6, -5.5, 'castle-sill'), cas(-7, 7, 5.35, 6.0, -6, -5.5, 'castle-head'),
    ...[-7, -3.9, -0.45, 3.0, 6.1].map((x) => cas(x, x + 0.9, 4.1, 5.35, -6, -5.5, 'castle-post')),
    cas(-7, -6.5, 3.0, 4.1, -5.5, 5.5, 'castle-sill'), cas(-7, -6.5, 5.35, 6.0, -5.5, 5.5, 'castle-head'),
    ...[-3.2, -0.45, 2.3].map((z) => cas(-7, -6.5, 4.1, 5.35, z, z + 0.9, 'castle-post')),
    // ramp up to the roof terrace
    ramp([4.3, 3.2, -4.55], [-2, 6.2, -4.55], 1.9, { thin: true, thickness: 0.3 }),
    cas(-7, 7, 6.0, 6.2, -6, -5.5, 'castle-terrace'), cas(-7, -2, 6.0, 6.2, -5.5, -3.6, 'castle-terrace'), cas(2.6, 7, 6.0, 6.2, -5.5, -3.6, 'castle-terrace'),
    // battlements
    cas(-7, 7, 6.2, 7.0, -6, -5.6, 'castle-parapet'), cas(-7, -6.6, 6.2, 7.0, -5.6, 5.6, 'castle-parapet'),
    ...[-5.4, -3.2, -1, 1.2, 3.4].map((x) => cas(x, x + 0.9, 7.0, 7.45, -6, -5.6, 'castle-merlon')),
    ...[-3.9, -1.5, 0.9, 3.3].map((z) => cas(-7, -6.6, 7.0, 7.45, z, z + 0.9, 'castle-merlon')),
    // up to the lookout
    ramp([4.8, 6.2, -2.9], [-1, 8.6, -2.9], 1.7, { thin: true, thickness: 0.3 }),
    cas(-2.6, -1, 8.4, 8.6, -3.75, -2, 'castle-landing'),
    cas(-2.5, -2.1, 6.2, 8.4, -1.9, -1.5, 'castle-post'), cas(2.1, 2.5, 6.2, 8.4, -1.9, -1.5, 'castle-post'),
    cas(-2.6, -2.35, 8.6, 9.3, -2, 2, 'castle-parapet'),
    // corner towers
    cas(-8.2, -6.4, 0, 8.0, -7.2, -5.4, 'castle-tower', { roof: true }), cas(6.4, 8.2, 0, 8.0, -7.2, -5.4, 'castle-tower', { roof: true }),

    // ================= ground
    B(-26, 26, -2, 0, -44, -31, sand({ tag: 'malecon', color: K.malecon })),
    B(-26, 10, -2, 0, -31, -8, sand({ tag: 'beach' })),
    B(10, 26, -2, 0, -31, -25, sand({ tag: 'beach-east' })),
    // ================= the painted houses (back wall, out of play)
    house(-26, -17.5, 5.2, K.orange), house(-17.5, -8.6, 6.4, K.pink), house(-8.6, 8.6, 7.4, K.turquoise), house(8.6, 17.5, 5.8, K.yellow), house(17.5, 26, 6.6, K.blue),
    // ================= spawn terrace
    B(-7.4, 7.4, 0, 2.2, -41.6, -35.4, { tag: 'terrace-body', color: K.white, pattern: PATTERN.render }),
    B(-7.4, 7.4, 2.2, 2.4, -41.6, -35.4, { tag: 'terrace', color: K.spawn, pattern: PATTERN.spawn }),
    R([0, 0, -29.6], [0, 2.4, -35.4], 6.4, { tag: 'terrace-stair', color: K.castle, pattern: PATTERN.stonestep }),
    R([13.4, 0, -38.4], [7.4, 2.4, -38.4], 3, { tag: 'terrace-ramp', color: K.wood, pattern: PATTERN.rampboard }),
    B(-7.4, -3.6, 2.4, 3.1, -35.9, -35.4, { tag: 'parapet', color: K.white, pattern: PATTERN.render }),
    B(3.6, 7.4, 2.4, 3.1, -35.9, -35.4, { tag: 'parapet', color: K.white, pattern: PATTERN.render }),

    // ================= centre: the sand castle and the ramp onto the lifeguard deck
    B(-3.2, 3.2, 0, 1.2, -23, -17.4, sand({ onlyIn: 'tide', tag: 'castle', color: K.castle })),
    B(-1.5, 1.5, 1.2, 2.9, -21.3, -19, { onlyIn: 'tide', tag: 'castle-keep', roof: true, color: K.castle, pattern: SURF.sand }),
    R([0, 0, -26.4], [0, 1.2, -23], 2.6, sand({ onlyIn: 'tide', tag: 'castle-ramp', color: K.castle })),
    R([0, 0, -9.4], [0, 2.4, -3.4], 2.8, { onlyIn: 'tide', tag: 'guard-ramp', color: K.wood, pattern: PATTERN.rampboard }),

    // ================= right lane: the surf club with its roof deck
    B(-22.4, -13.4, 0, 2.6, -25.6, -17.2, { tag: 'club', color: K.club, pattern: PATTERN.weatherboard }),
    B(-22.4, -13.4, 2.6, 2.8, -25.6, -17.2, pier({ tag: 'club-deck' })),
    R([-20.6, 0, -32.2], [-20.6, 2.8, -25.6], 2.2, { tag: 'club-stair', color: K.woodDk, pattern: PATTERN.rampboard }),
    R([-15.4, 0, -10.6], [-15.4, 2.8, -17.2], 2.2, { tag: 'club-stair', color: K.woodDk, pattern: PATTERN.rampboard }),
    B(-19.6, -16.4, 2.8, 3.9, -22.2, -20.6, { tag: 'club-bar', color: K.turquoise, pattern: PATTERN.weatherboard }),
    

    // ================= left lane: El Muelle (runs from this beach to the other team's)
    B(14, 20.6, -0.9, 0, -25, 8, pier({ tag: 'muelle' })),
    B(10, 14, -0.9, 0, -1.7, 1.7, pier({ tag: 'crosswalk' })),
    B(10, 14, -0.9, 0, -16.4, -14.2, pier({ tag: 'crosswalk-near' })),
    B(16.1, 18.5, 0, 2.5, -14.4, -11.4, { tag: 'fruit-kiosk', roof: true, color: K.pink, pattern: PATTERN.weatherboard }),
    
  ],
  zones: {
    center: [{ poly: [[-4, -4], [4, -4], [4, 4], [-4, 4]], y0: -0.3, y1: 0.4 }],
    side: { poly: [[-22.4, -25.6], [-13.4, -25.6], [-13.4, -17.2], [-22.4, -17.2]], y0: 2.5, y1: 3.1 },
  },
  decor: {
    lamps: [[-24.8, -32], [24.8, -32], [-11, -32], [15.6, -32]],
    palms: [[-24.4, -29], [-10.6, -28.6], [23.6, -28.4], [-24.6, -15.4], [6.6, -29.4], [8.4, -11.4], [-8.6, -13.4], [24.2, -36.6]],
    flags: [[-6.8, 2.4, -36.6], [6.8, 2.4, -36.6]],
  },
};
