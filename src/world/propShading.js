// Surface detail for the merged set-dressing materials (props.js): timber with real boards and grain, palm thatch,
// trunks, sun-worn paint and leaves the light shines through. No textures and no extra draw calls: every merged part
// carries `aP` = its own coordinates in metres with x along its longest side, plus an id, so grain runs along each board
// and no two boards look alike. aP.w = kind + 8 * big + id (0 … 0.9); kinds: 0 plain, 1 thatch, 2 trunk, 3 leave alone, 4 far rock and jungle.
import { NX } from '../core/next.js';

export const KIND = { plain: 0, thatch: 1, trunk: 2, skip: 3, rock: 4 };

const VERT = ['varying vec4 vAP; varying vec3 vWP;\nattribute vec4 aP;\n', `#include <begin_vertex>
  // the id feeds hashes, which blow interpolation error up into per-pixel noise: send a step's middle, read the step
  vec4 ap = aP / 512.0;   // packed in props.js mergeParts
  vAP = vec4(ap.xyz, floor(ap.w + 0.001) + (floor(clamp(fract(ap.w + 0.001), 0.0, 0.98) * 64.0) + 0.5) / 64.0); vWP = (modelMatrix * vec4(position, 1.0)).xyz;`];
const PARS = /* glsl */`
uniform float uNx; varying vec4 vAP; varying vec3 vWP;
float ph(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float pn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(ph(i), ph(i + vec2(1, 0)), u.x), mix(ph(i + vec2(0, 1)), ph(i + vec2(1, 1)), u.x), u.y); }
float gPR = -1.0; float gPH = 0.0; float gPB = 0.0;
// height field (metres) -> bent normal, from screen derivatives: no tangents needed
vec3 pBump(vec3 vp, vec3 n, float h, float face) {
  vec3 sx = dFdx(vp), sy = dFdy(vp); vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1) * face; vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - g);
}`;

const WOOD = /* glsl */`
if (uNx > 0.5) {
  float id = floor(fract(vAP.w) * 64.0) / 64.0 , kw = floor(vAP.w + 0.001), big = step(7.5, kw), kind = kw - 8.0 * big;
  vec3 c = diffuseColor.rgb; float px = length(fwidth(vWP)), nearK = 1.0 - smoothstep(0.012, 0.05, px);
  if (kind < 0.5) {
    vec2 q = vAP.yz; float u = vAP.x;
    vec2 fw = fwidth(q) + 1e-5; float aw = max(fw.x, fw.y), across = fw.x > fw.y * 1.3 ? q.x : q.y;   // biased: a 45 degree bevel would flip pixel by pixel
    float bid = id * 37.0, seam = 0.0;
    if (big > 0.5) {                                                   // a big block is built of boards
      float b = across / 0.235 + id; bid += floor(b); float d = min(fract(b), 1.0 - fract(b)) * 0.235;
      seam = 1.0 - smoothstep(0.006, 0.006 + max(aw, 0.006), d); seam *= 1.0 - smoothstep(0.05, 0.14, aw);
      u += ph(vec2(bid, 3.1)) * 5.0;
    }
    float warp = pn(vec2(u * 0.9, across * 4.0 + bid * 7.0));
    // every octave fades out before it gets finer than a pixel, or it crawls at grazing angles; the broad grain takes over
    float f1 = 1.0 - smoothstep(0.008, 0.022, aw), fine = 1.0 - smoothstep(0.0022, 0.0066, aw);
    float g0 = pn(vec2(u * 0.9 + bid * 5.0, across * 15.0 + warp * 3.0 + bid));
    float g1 = mix(g0, pn(vec2(u * 1.5 + bid * 11.0, across * 46.0 + warp * 5.0 + bid)), f1);
    float g2 = mix(0.5, pn(vec2(u * 5.0 + bid * 3.0, across * 150.0 + bid)), fine);
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    float raw = smoothstep(0.28, 0.5, (c.r - c.b) / max(c.r, 1e-3)) * smoothstep(0.0, 0.04, c.r - c.g) * (1.0 - smoothstep(0.42, 0.62, l));   // bare timber, not paint
    // knots: a few dark eyes the grain runs round
    vec2 kq = vec2(u * 1.1 + bid, across * 4.2); vec2 kc = floor(kq); float kr = length((fract(kq) - 0.5 - (vec2(ph(kc + 2.0), ph(kc + 7.0)) - 0.5) * 0.4) * vec2(0.9, 0.24));
    float knot = step(0.86, ph(kc + bid)) * (1.0 - smoothstep(0.012, 0.05, kr)) * nearK;
    float tone = ph(vec2(bid, 1.7)) - 0.5;
    vec3 tim = c * (1.0 + tone * 0.34) * mix(1.0, 0.68 + 0.56 * g1, 0.75) * mix(1.0, 0.86 + 0.28 * g2, fine) * (1.0 - 0.5 * knot);
    tim = mix(tim, vec3(dot(tim, vec3(0.33))) * vec3(1.06, 1.0, 0.92), 0.16 + 0.12 * tone);        // salt air greys it a little
    // painted timber: the grain shows softly through, worn to the wood in scratches along it
    vec3 pai = c * (1.0 + tone * 0.07) * mix(1.0, 0.93 + 0.12 * g1, 0.9);
    float wear = smoothstep(0.75, 0.86, 0.66 * g1 + 0.34 * pn(vec2(u * 2.3, across * 9.0) + bid)) * nearK;
    pai = mix(pai, vec3(0.5, 0.33, 0.2) * (0.75 + 0.5 * g2), wear * 0.6);
    c = mix(pai, tim, raw) * (1.0 - 0.62 * seam);
    gPR = mix(0.5 + 0.2 * wear, 0.66 + 0.22 * g1, raw); gPH = (g1 * 0.0013 * (1.0 - smoothstep(0.003, 0.01, aw)) + g2 * 0.0003 * (1.0 - smoothstep(0.001, 0.003, aw))) * mix(0.5, 1.0, raw) - seam * 0.006 * (1.0 - smoothstep(0.0015, 0.005, aw)); gPB = 1.0;
  } else if (kind < 1.5) {                                             // palm thatch: overlapping rows of dry leaf strips
    bool flat_ = fwidth(vWP.y) < 0.2 * px;                            // a flat cap is laid in rows from its ridge to both eaves
    float run = flat_ ? -abs(vAP.y) : vWP.y, side = flat_ ? vAP.x : (big > 0.5 && abs(vAP.z) < 0.25 ? vWP.x - vWP.z : atan(vAP.z, vAP.y + 1e-3) * 2.0);
    float row = run / 0.2 + 0.5 * pn(vec2(side * 3.0, run)); float rf = fract(row), ri = floor(row);
    float st = pn(vec2(side * 24.0 + ri * 13.0, run * 2.2)), st2 = mix(pn(vec2(side * 70.0 + ri * 5.0, run * 4.0)), 0.5, smoothstep(0.003, 0.012, px));
    float lip = smoothstep(0.0, 0.3, rf);
    c *= mix(0.55, 1.12, lip) * (0.62 + 0.62 * st) * (0.86 + 0.28 * st2);
    c = mix(c, c * vec3(1.1, 1.02, 0.84), pn(vec2(ri * 3.0, side * 1.5)));
    c = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(1.14, 1.0, 0.74), c, 0.5);   // dry straw, not orange
    gPR = 0.92; gPH = (st * 0.016 * (1.0 - smoothstep(0.008, 0.03, px)) + rf * 0.03 * (1.0 - smoothstep(0.03, 0.12, px))); gPB = 1.0;
  } else if (kind < 2.5) {                                             // trunk: fibrous, ringed, paler on top of each scar
    float v = vWP.y, a = atan(vAP.z, vAP.y);
    float f1 = pn(vec2((vWP.x + vWP.z) * 34.0, v * 2.2)), f2 = pn(vec2((vWP.x - vWP.z) * 80.0, v * 6.0));
    float ring = pn(vec2(v * 9.0, id * 9.0));
    c = mix(vec3(dot(c, vec3(0.33))) * vec3(1.16, 1.02, 0.86), c, 0.55) * (0.72 + 0.5 * f1) * (0.88 + 0.24 * f2) * (0.84 + 0.36 * ring);
    gPR = 0.93; gPH = f1 * 0.006 * (1.0 - smoothstep(0.006, 0.022, px)) + ring * 0.006 * (1.0 - smoothstep(0.02, 0.08, px)); gPB = 1.0;
  }
  diffuseColor.rgb = c;
}`;

// limewashed / painted walls, sheet metal boxes, shutters: trowel marks, sun bleaching, rain streaks, a salty foot
const PAINT = /* glsl */`
if (uNx > 0.5) {
  float id = floor(fract(vAP.w) * 64.0) / 64.0, kw = floor(vAP.w + 0.001), big = step(7.5, kw), kind = kw - 8.0 * big;
  if (kind < 2.5) {
    vec3 c = diffuseColor.rgb; float px = length(fwidth(vWP)), nearK = 1.0 - smoothstep(0.015, 0.06, px);
    vec2 f = fwidth(vWP.xz); float h = f.x > f.y * 1.3 ? vWP.x : vWP.z; bool wall = fwidth(vWP.y) > 0.3 * px;
    vec2 w = wall ? vec2(h, vWP.y) : vWP.xz;
    float m = pn(w * 0.7 + id * 9.0) * 0.6 + pn(w * 2.3 + 4.0) * 0.4, tr = pn(w * vec2(7.0, 9.0) + pn(w * 3.0) * 2.0), gr = pn(w * 60.0);
    float tone = id - 0.45;
    c *= 1.0 + tone * 0.06;
    c = mix(c, mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), 0.22) * 1.13, smoothstep(0.45, 0.8, m) * (0.35 + 0.65 * big));          // sun-bleached areas
    c *= 1.0 - 0.1 * smoothstep(0.55, 0.2, m) * (0.3 + 0.7 * big);
    c *= mix(1.0, 0.93 + 0.13 * tr, big) * mix(1.0, 0.95 + 0.1 * gr, nearK);
    if (wall && big > 0.5) {
      float s = pn(vec2(h * 5.0 + id * 20.0, vWP.y * 0.35)) * pn(vec2(h * 17.0, vWP.y * 0.8 + 3.0));
      c *= 1.0 - 0.3 * smoothstep(0.34, 0.7, s);                       // rain streaks
      float chip = smoothstep(0.765, 0.8, pn(w * 3.1 + id * 30.0) * 0.6 + pn(w * 13.0) * 0.4) * nearK;
      vec3 under = mix(vec3(0.82, 0.74, 0.62), c, 0.15) * (0.86 + 0.22 * gr);
      c = mix(c, under, chip * 0.6); gPH -= chip * 0.004;               // flaked down to the plaster
    }
    gPR = mix(0.62, 0.86, big) - 0.1 * tr; gPH += (tr * 0.0022 * big + gr * 0.00018) * nearK; gPB = 1.0;
    diffuseColor.rgb = c;
  } else if (kind > 3.5) {                                             // a mountain far away: gullies, ash bands, canopy
    vec3 c = diffuseColor.rgb;
    float gully = pn(vec2((vWP.x - vWP.z) * 0.32 + vWP.y * 0.1, vWP.y * 0.07)), fineN = pn(vWP.xz * 0.9 + vWP.y * 0.7);
    float green = smoothstep(0.02, 0.12, c.g - c.r);
    vec3 rock = mix(vec3(0.075, 0.05, 0.05), vec3(0.3, 0.16, 0.12), gully * 0.75 + 0.25 * fineN) * (0.8 + 0.3 * pn(vec2(vWP.y * 0.8, gully * 3.0)));
    vec3 jun = mix(vec3(0.02, 0.1, 0.035), vec3(0.12, 0.3, 0.07), fineN * 0.7 + gully * 0.3);
    float up = smoothstep(12.0, 22.0, vWP.y + (gully - 0.5) * 12.0);
    diffuseColor.rgb = mix(rock, mix(jun, rock, up), green); gPR = 0.95;
  }
}`;

// leaves: every frond its own green, yellowing tips, and sun glowing through them from behind
const LEAF = /* glsl */`
if (uNx > 0.5) {
  float id = floor(fract(vAP.w) * 64.0) / 64.0; vec3 c = diffuseColor.rgb; float l = dot(c, vec3(0.3, 0.55, 0.15));
  float green = smoothstep(0.0, 0.08, c.g - max(c.r, c.b));
  float a = pn(vWP.xz * 1.7 + id * 9.0), b = pn(vWP.xz * 9.0 + vWP.y * 5.0);
  vec3 g = mix(c * vec3(0.72, 0.86, 0.7), c * vec3(1.5, 1.14, 0.72), a) * (0.8 + 0.36 * b);
  diffuseColor.rgb = mix(c * (0.92 + 0.16 * b), g, green); gPR = 0.55; gPB = green;
}`;
const LEAF_LIGHT = /* glsl */`
#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
if (uNx > 0.5) {
  vec3 Lp = directionalLights[0].direction; float back = clamp(-dot(normal, Lp), 0.0, 1.0);
  float thru = pow(clamp(dot(-geometryViewDir, Lp) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(0.95, 1.1, 0.35) * directionalLights[0].color * (0.1 * back + 0.22 * thru) * gPB;
}
#endif`;

export function detailMaterial(m, kind) {
  const body = kind === 'wood' ? WOOD : kind === 'paint' ? PAINT : LEAF;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r);
    sh.uniforms.uNx = NX;
    sh.vertexShader = VERT[0] + sh.vertexShader.replace('#include <begin_vertex>', VERT[1]);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + body)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (gPR >= 0.0) roughnessFactor = gPR;');
    if (kind === 'leaf') sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', LEAF_LIGHT);
    else sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (gPB > 0.5) normal = pBump(-vViewPosition, normal, gPH, faceDirection);');
  };
  m.customProgramCacheKey = () => 'wr-prop-' + kind + '-10';
  return m;
}
