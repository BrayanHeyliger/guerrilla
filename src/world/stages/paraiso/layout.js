// Volcán Splash — extra water-park map. Tidewater's lanes plus two raised pool decks over fighting tunnels (one per side
// of the terrace): covered passages at square level with side doors, ramps up to the pool deck on top.
import { LAYOUT as BASE, SQ } from '../tidewater/layout.js';
import { PATTERN, B, R } from '../../mapkit.js';

// the west tunnel (the east one is its 180° mirror)
export const TUN = { x0: -17.3, x1: -12.6, z0: -8, z1: 8, ceil: 3.15, top: 3.7, ramp: [-17.2, -14.8], foot: 14.6 };

const wall = (x, z0, z1) => B(x - 0.2, x + 0.2, SQ, TUN.ceil, z0, z1, { tag: 'tunnel-deck-wall', color: '#12c2b2', pattern: PATTERN.render ?? 23 });
const rx = (TUN.ramp[0] + TUN.ramp[1]) / 2, rw = TUN.ramp[1] - TUN.ramp[0];
const tunnel = [
  B(TUN.x0, TUN.x1, TUN.ceil, TUN.top, TUN.z0, TUN.z1, { tag: 'pool-deck', color: '#e8f6f8', pattern: PATTERN.stonestep }),
  // side walls with two wide doors each
  ...[TUN.x0 + 0.2, TUN.x1 - 0.2].flatMap((x) => [wall(x, TUN.z0, -5.4), wall(x, -1.4, 1.4), wall(x, 5.4, TUN.z1)]),
  // a pillar inside to fight round
  B(-15.5, -14.4, SQ, TUN.ceil, -0.55, 0.55, { tag: 'tunnel-deck-wall', color: '#ff6f61', pattern: 23 }),
  // ramps up to the deck from both ends; the rest of each end stays open as a tunnel mouth
  R([rx, SQ, -TUN.foot], [rx, TUN.top, TUN.z0], rw, { tag: 'pool-ramp', color: '#c98f55', pattern: PATTERN.stonestep }),
  R([rx, SQ, TUN.foot], [rx, TUN.top, TUN.z1], rw, { tag: 'pool-ramp', color: '#c98f55', pattern: PATTERN.stonestep }),
];

export const LAYOUT = { ...BASE, id: 'paraiso', half: [...BASE.half, ...tunnel] };
