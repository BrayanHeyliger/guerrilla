// Flat drawings of the clothes for the locker cards, so each one shows the piece itself.
import * as LOOK from '../game/character-style.js';

const EDGE = 'stroke="#fff" stroke-width="3" stroke-linejoin="round"';
let uid = 0;

const print = (n, a, c) => {
  const r = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  let s = `<rect width="100" height="100" fill="${a}"/>`;
  if (n === 1) for (let x = 0; x < 100; x += 16) s += r(x, 0, 8, 100);
  if (n === 2) { for (let x = 8; x < 100; x += 26) s += r(x, 0, 6, 100); for (let y = 14; y < 100; y += 24) s += r(0, y, 100, 5); }
  if (n === 3) for (const [x, y] of [[24, 28], [70, 24], [46, 52], [80, 62], [22, 70]]) {
    for (let k = 0; k < 5; k++) s += `<circle cx="${(x + Math.cos(k * 1.257) * 6).toFixed(1)}" cy="${(y + Math.sin(k * 1.257) * 6).toFixed(1)}" r="5.5" fill="${c}"/>`;
    s += `<circle cx="${x}" cy="${y}" r="3.5" fill="#ffdc46"/>`;
  }
  if (n === 4) for (const [x, y, f] of [[20, 24, c], [62, 18, '#3e4626'], [84, 42, c], [40, 48, '#3e4626'], [18, 68, c], [70, 66, '#3e4626'], [50, 82, c]]) s += `<ellipse cx="${x}" cy="${y}" rx="14" ry="8" fill="${f}"/>`;
  if (n === 5) for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if ((x + y) % 2) s += r(x * 13, y * 13, 13, 13);
  if (n === 6) s += '<path d="M50 14V46M24 16q0 16 18 14M76 16q0 16 -18 14" fill="none" stroke="#e3a944" stroke-width="2.5"/>';
  return s;
};

const clip = (path, inside) => {
  const id = 'wrg' + (++uid);
  return `<svg viewBox="0 0 100 100"><clipPath id="${id}"><path d="${path}"/></clipPath><g clip-path="url(#${id})">${inside}</g><path d="${path}" fill="none" ${EDGE}/></svg>`;
};

function bottoms(i) {
  const b = LOOK.BOTTOMS[i];
  if (!b) return clip('M22 24H78L86 76H57L50 46L43 76H14Z', '<rect width="100" height="100" fill="#8a9bb5"/>');
  const long = !!b.legs, hem = b.hem > 0.3 ? 80 : 90;
  const path = long ? `M26 12H74L80 ${hem}H58L50 40L42 ${hem}H20Z` : 'M22 24H78L86 76H57L50 46L43 76H14Z';
  let s = print(b.print || 0, b.shorts, b.c2);
  if (b.lp === 1) s += `<path d="M50 14V40" stroke="${b.legs2}" stroke-width="2.5"/>`;
  if (b.lp === 6) s += '<path d="M24 52h14v14H24zM62 52h14v14H62z" fill="none" stroke="#6f5f3c" stroke-width="3"/>';
  if (b.lp === 7) s += `<path d="M27 14L23 ${hem}M73 14L77 ${hem}" stroke="${b.legs2}" stroke-width="5"/>`;
  if (b.lp === 2) for (let y = 44; y < hem; y += 12) s += `<rect y="${y}" width="100" height="6" fill="${b.legs2}"/>`;
  return clip(path, s + `<rect width="100" height="${long ? 20 : 32}" fill="#000" opacity=".22"/>`);
}

function top(i) {
  const t = LOOK.TOPS[i];
  if (!t) return bottoms(0);
  const path = t.kind === 'tee' ? 'M32 14H42Q50 24 58 14H68L92 32L82 46L72 40V88H28V40L18 46L8 32Z' : 'M30 12H40Q40 34 50 34T60 12H70Q68 36 76 44V88H24V44Q32 36 30 12Z';
  let s = `<rect width="100" height="100" fill="${t.a}"/>`;
  if (t.b) for (let y = 40; y < 90; y += 14) s += `<rect y="${y}" width="100" height="6" fill="${t.b}"/>`;
  return clip(path, s);
}

function shoe(i) {
  const c = LOOK.SHOE_COLORS[i] || '#8a9bb5';
  return `<svg viewBox="0 0 100 100"><path d="M12 40H40Q46 56 66 60T92 74V80H12Z" fill="${c}" ${EDGE}/><path d="M10 80H94V88H10Z" fill="#f4f1ea" ${EDGE}/><path d="M40 48l12 2M42 57l13 0" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
}

export const GARMENTS = { pants: bottoms, top, shoe };
