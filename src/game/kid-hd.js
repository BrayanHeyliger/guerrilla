// High-definition kids: what the painted head needs to hold up close and in play. Everything here sits on the approved
// head (same outline, same features in the same place):
//   • face: a close window of the painting redrawn hair by hair (kid-hd-data.js), with relief and gloss
//   • eyes: the iris lies behind a clear cornea (it shifts as you move round it) and mirrors the sky
//   • skin: light softens into it (red travels furthest), pores and fine lines up close, ears glow against the sun
//   • hair: real coils over a curled under-layer, in three levels of detail
import * as THREE from 'three';
import { BONE_NAMES } from './character-geo.js';
import { HD_FACES, HD_COIL } from './kid-hd-data.js';
import { HD_CAST } from './kid-hd-cast.js';
import { NX } from '../core/next.js';
import { isTouchDevice } from '../core/touch.js';

/** ?antes=1 builds the kids as in 1.0; __khd(0|1) sets it for kids built from then on. */
export const KHD = { on: NX.value === 1 };
if (typeof window !== 'undefined') window.__khd = (v) => { KHD.on = !!v; };
/** What a kid's painted face is made of up close: Brayan's is inlined, everyone else's is a small file, read when they appear. */
export const hdFace = (char) => (KHD.on ? (char ? HD_CAST[char] && { key: char, ...HD_CAST[char] } : HD_FACES.own) || null : null);

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const load = (src) => { if (typeof Image === 'undefined') return null; const i = new Image(); i.src = src; return i; };
const whenReady = (img, fn) => { if (!img) return; if (img.complete && img.naturalWidth) fn(); else img.addEventListener('load', fn, { once: true }); };
const _img = Object.fromEntries(Object.entries(HD_FACES).map(([k, v]) => [k, { color: load(v.color), relief: load(v.relief) }]));
const _coilImg = load(HD_COIL);
const faceUrl = (id, k) => new URL(`../../assets/kids/${id}-${k}.webp`, import.meta.url).href;
const faceImages = (id) => { const s = id.endsWith('~') ? 's' : '', f = s ? id.slice(0, -1) : id; return _img[id] || (_img[id] = { color: load(faceUrl(f, 'c' + s)), relief: load(faceUrl(f, 'n' + s)) }); };   // 'nina~' = the half-size pair
/** Reads the faces ahead of the screens that show many kids at once (small files; nothing goes to the GPU yet). */
export const warmFaces = (ids) => { if (KHD.on) for (const id of ids) if (HD_CAST[id]) { faceImages(id); if (isTouchDevice()) faceImages(id + '~'); } };
/** Decodes one kid's close-up pictures off the main thread; the returned check says when they are ready to draw. */
export function readFace(char, small) {
  const F = hdFace(char); if (!F) return () => true;
  const im = F.key === undefined || F.key === 'own' ? _img.own : faceImages(F.key + (small ? '~' : '')), list = [im?.color, im?.relief].filter((i) => i?.decode);
  let left = list.length; const one = () => { left--; };
  for (const i of list) i.decode().then(one, one);
  return () => left <= 0;
}
const _tex = new Map();

function texture(key, img, srgb) {
  let t = _tex.get(key);
  if (!t) {
    t = new THREE.Texture(img); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
    _tex.set(key, t); whenReady(img, () => { t.needsUpdate = true; });
  }
  return t;
}
// Only the faces in use stay on the graphics card: past this many, the one asked for longest ago is let go (three
// uploads it again by itself if that kid is still around).
const LIVE = 12, _live = [];
function faceTextures(id) {
  const im = id === 'own' ? _img.own : faceImages(id), a = texture('a' + id, im.color, true), n = texture('n' + id, im.relief, false);
  const i = _live.indexOf(id); if (i >= 0) _live.splice(i, 1); _live.push(id);
  if (_live.length > LIVE) { const old = _live.shift(); for (const k of 'an') _tex.get(k + old)?.dispose(); }
  const on = { value: 0 }, check = () => { if (im.color?.naturalWidth && im.relief?.naturalWidth) on.value = 1; };
  whenReady(im.color, check); whenReady(im.relief, check);
  return { a, n, on };
}
/** The curl tile: height map → slopes (rg) + height (b), once. */
function coilTexture() {
  let t = _tex.get('coil');
  if (t) return t;
  const c = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (!c) return null;
  const N = 512; c.width = c.height = N;
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, N, N);
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  _tex.set('coil', t);
  whenReady(_coilImg, () => {
    g.drawImage(_coilImg, 0, 0, N, N);
    const D = g.getImageData(0, 0, N, N), a = D.data, h = new Float32Array(N * N), M = N - 1;
    for (let i = 0; i < h.length; i++) h[i] = a[i * 4];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const p = y * N + x, dx = h[y * N + ((x + 1) & M)] - h[y * N + ((x - 1) & M)], dy = h[((y + 1) & M) * N + x] - h[((y - 1) & M) * N + x];
      a[p * 4] = 128 - Math.max(-127, Math.min(127, dx * 1.6)); a[p * 4 + 1] = 128 + Math.max(-127, Math.min(127, dy * 1.6)); a[p * 4 + 2] = h[p]; a[p * 4 + 3] = 255;
    }
    g.putImageData(D, 0, 0); t.needsUpdate = true;
  });
  return t;
}

/** The light on HD skin is set for Brayan's tone; every other tone keeps the rosier cast it had. */
export const kidWarm = (hex) => (String(hex).toLowerCase() === '#a35344' ? new THREE.Vector3(1, 1, 1) : new THREE.Vector3(1.08, 0.91, 0.91));

// ---- arms, hands, legs and feet (added to the body skin in character-mats.js) -------------------------------------------
export const KID_SKIN = {
  pars: '',   // filled below, from the shared noise
  color: /* glsl */`
    float khLimb = iwSub < 0.5 && hl < 0.5 ? 1.0 - iwCloth : 0.0;
    if (khLimb > 0.01) {
      vec3 sk0 = diffuseColor.rgb; float dark = 1.0 - smoothstep(0.25, 0.6, dot(sk0, vec3(0.3, 0.59, 0.11)));
      sk0 *= vec3(0.90, 1.00, 0.93) * uKidWarm;
      float blot = khN(vBindPos * 46.0).w - 0.5, blot2 = khN(vBindPos * 120.0 + 3.0).w - 0.5;
      sk0 *= 1.0 + vec3(0.05, 0.09, 0.09) * blot + 0.05 * blot2;
      if (vIwUv.x > 0.25) {                                               // hands: paler palms, darker creased knuckles
        float fing = step(0.95, vIwUv.x), back = fing * smoothstep(-0.15, 0.55, vIwUv.y), palm = mix(vIwUv.y, 1.0 - smoothstep(-0.45, 0.30, vIwUv.y), fing);
        sk0 = mix(sk0, sk0 * vec3(1.22, 1.38, 1.40) + vec3(0.035, 0.022, 0.02), palm * mix(0.35, 0.95, dark));
        float a = vIwUv.x - 1.5, b = vIwUv.x - 1.75, near = 1.0 - smoothstep(0.02, 0.06, fwidth(vIwUv.x));
        float kn = fing * (exp(-a * a / 0.0045) + 0.8 * exp(-b * b / 0.002) + 0.7 * exp(-pow(vIwUv.x - 1.1, 2.0) / 0.004));
        float wv = 0.010 * sin(vIwUv.y * 9.0);
        float ln = fing * near * (exp(-pow(a + wv, 2.0) / 0.00012) + 0.8 * exp(-pow(a + 0.045 - wv, 2.0) / 0.00012) + 0.8 * exp(-pow(a - 0.045 + wv, 2.0) / 0.00012) + 0.8 * exp(-pow(b + wv, 2.0) / 0.0001) + 0.6 * exp(-pow(b - 0.03, 2.0) / 0.0001));
        sk0 *= 1.0 - back * kn * mix(0.06, 0.24, dark); sk0 *= 1.0 - ln * (0.05 + 0.09 * back); iwH -= ln * 0.00022; iwH += back * kn * 0.0004;
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, sk0, khLimb); vKidPk = khLimb;
    }`,
  normal: /* glsl */`
    { float khPx = length(fwidth(vBindPos)), khNear = (1.0 - smoothstep(0.0005, 0.0014, khPx)) * vKidPk;
      if (khNear > 0.01) { vec4 a = khN(vBindPos * vec3(900.0, 520.0, 900.0)), b = khN(vBindPos * 380.0 + 7.0);
        normal = khBump(normal, (a.xyz * 0.040 + b.xyz * 0.036) * khNear, -vViewPosition); roughnessFactor = clamp(roughnessFactor + (b.w - 0.5) * 0.16 * khNear, 0.05, 1.0); } }`,
};

// ---- shared shader pieces -------------------------------------------------------------------------------------------
const PARS = /* glsl */`
varying vec3 vKidP;
float khH(vec3 p){ p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
// value noise with its gradient (xyz = slope, w = value)
vec4 khN(vec3 x){ vec3 i = floor(x), f = fract(x), u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  float a = khH(i), b = khH(i + vec3(1,0,0)), c = khH(i + vec3(0,1,0)), d = khH(i + vec3(1,1,0)), e = khH(i + vec3(0,0,1)), g = khH(i + vec3(1,0,1)), h = khH(i + vec3(0,1,1)), k = khH(i + vec3(1,1,1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
  return vec4(du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y),
    a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z); }
// tilt the normal by a height field given its slope in bind space (metres per metre)
vec3 khBump(vec3 n, vec3 slope, vec3 pos){
  vec3 dx = dFdx(pos), dy = dFdy(pos), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
  vec3 g = sign(det) * (dot(slope, dFdx(vKidP)) * r1 + dot(slope, dFdy(vKidP)) * r2);
  return abs(det) > 1e-14 ? normalize(abs(det) * n - g) : n; }
float khSSS = 1.0; float khThin = 0.0; float khAO = 1.0;
`;
KID_SKIN.pars = PARS.replace('varying vec3 vKidP;', 'uniform vec3 uKidWarm; float vKidPk = 0.0;').replace(/vKidP\b/g, 'vBindPos');
// light through skin: each colour wraps past the shadow line by its own amount; thin parts glow when lit from behind
const LIGHT = /* glsl */`#include <lights_physical_pars_fragment>
void RE_Direct_Kid(const in IncidentLight L, const in vec3 gp, const in vec3 N, const in vec3 V, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r) {
  vec3 dd = r.directDiffuse;
  RE_Direct_Physical(L, gp, N, V, cn, m, r);
  if (khSSS > 0.001) {
    float d = dot(N, L.direction), soft = dot(normalize(vNormal), L.direction);      // the deep light follows the form, not the pores
    vec3 w = vec3(0.50, 0.25, 0.17) * khSSS;
    vec3 wrap = clamp((vec3(mix(d, soft, 0.55)) + w) / (1.0 + w), 0.0, 1.0); wrap *= wrap * 0.35 + 0.65;
    vec3 base = L.color * BRDF_Lambert(m.diffuseContribution);
    float band = exp(-soft * soft * 14.0) * khSSS;
    r.directDiffuse = dd + base * mix(vec3(clamp(d, 0.0, 1.0)), wrap * (1.0 + vec3(0.42, 0.02, -0.05) * band), 0.92);
    float back = pow(clamp(dot(V, -L.direction), 0.0, 1.0), 2.0);
    r.directDiffuse += L.color * m.diffuseContribution * vec3(1.0, 0.34, 0.2) * khThin * (back * 0.5 + 0.14 * clamp(0.4 - d, 0.0, 1.0));
  }
}
#undef RE_Direct
#define RE_Direct RE_Direct_Kid`;
// pores + fine skin grain: only where a pixel can show them
const GRAIN = /* glsl */`
  { float khPx = length(fwidth(vKidP)); float khNear = (1.0 - smoothstep(0.0005, 0.0014, khPx)) * khSkin;
    if (khNear > 0.01) {
      vec4 a = khN(vKidP * 980.0), b = khN(vKidP * 430.0 + 7.0);
      float pit = smoothstep(0.62, 0.9, a.w);
      normal = khBump(normal, (a.xyz * 980.0 * 0.000050 + b.xyz * 430.0 * 0.000090) * khNear, -vViewPosition);
      roughnessFactor = clamp(roughnessFactor + (b.w - 0.5) * 0.16 * khNear, 0.05, 1.0); diffuseColor.rgb *= 1.0 - 0.07 * pit * khNear;
    } }`;
const OUT = (edge, hue) => /* glsl */`
  { vec3 kv = normalize(vViewPosition); float nv = clamp(dot(normalize(vNormal), kv), 0.0, 1.0);
    vec3 lw = vec3(0.3, 0.59, 0.11); float l = dot(outgoingLight, lw), a = max(dot(diffuseColor.rgb, lw), 1e-4);
    outgoingLight = mix(outgoingLight, diffuseColor.rgb * (l / a), ${hue.toFixed(2)} * khSkinOut);
    outgoingLight *= mix(${(1 - edge).toFixed(2)}, 1.0, smoothstep(0.05, 0.34, nv)); }
`;
function inject(m, key, { vPars = '', vBegin = '', pars = '', color = '', normal = '', lights = '', emissive = '', ao = true, fill = 0.25, edge = 0.16, hue = 0.3, sss = true, strands = false, uniforms = {} }) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKidP;\n' + vPars).replace('#include <begin_vertex>', '#include <begin_vertex>\nvKidP = position;\n' + vBegin);
    let f = sh.fragmentShader;
    f = f.replace('#include <common>', '#include <common>\n' + PARS + pars)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat khSkin = 1.0, khSkinOut = 1.0; vec3 khGlint = vec3(0.0);\n' + color)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += khGlint;\n' + emissive)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + lights)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n reflectedLight.directDiffuse *= ${(1 - fill).toFixed(2)}; reflectedLight.indirectDiffuse += diffuseColor.rgb * ${fill.toFixed(2)};`)
      .replace('#include <opaque_fragment>', OUT(edge, hue) + '#include <opaque_fragment>');
    if (ao) f = f.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= khAO; reflectedLight.indirectSpecular *= khAO * khAO; reflectedLight.directDiffuse *= mix(1.0, khAO, 0.6);');
    if (sss || strands) f = f.replace('#include <lights_physical_pars_fragment>', strands ? STRANDS : LIGHT);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key;
  return m;
}
const skinBase = (hex, o = {}) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(hex).multiply(new THREE.Color().setFromVector3(kidWarm(hex))), roughness: 0.56, metalness: 0, vertexColors: true, specularIntensity: 0.72, ...o });

const FACE_PARS = /* glsl */`
uniform sampler2D uFaceA, uFaceB, uFade, uHdA, uHdN; uniform vec3 uHairC, uTone, uWarm, uIrisIn, uIrisOut; uniform float uBlink; uniform vec4 uIris[2]; uniform vec4 uOpen; uniform vec2 uPupil, uEyeR; uniform float uHdOn;
varying float vPaint; varying vec2 vFaceUv;
vec3 khT, khB; vec2 khSl = vec2(0.0); float khEye = 0.0, khGloss = 0.34, khCrop = 0.0, khPupil = 0.0;
`;
const FACE_COLOR = /* glsl */`
  vec2 e = vec2(vFaceUv.x * 768.0, (1.0 - vFaceUv.y) * 384.0);                       // painting px, y down
  { // the painting's own axes on the surface
    vec3 n0 = normalize(vNormal), q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(e), s1 = dFdy(e);
    vec3 a = cross(q1, n0), b = cross(n0, q0); khT = normalize(a * s0.x + b * s1.x + 1e-9); khB = normalize(a * s0.y + b * s1.y + 1e-9);
    if (dot(cross(q0, q1), n0) < 0.0) { khT = -khT; khB = -khB; } }
  vec2 w = vec2((e.x - 264.0) / 240.0, 1.0 - (e.y - 150.0) / 150.0);
  float inW = smoothstep(0.0, 0.07, w.x) * smoothstep(0.0, 0.07, 1.0 - w.x) * smoothstep(0.0, 0.08, w.y) * smoothstep(0.0, 0.08, 1.0 - w.y) * vPaint * uHdOn;
  vec2 eb = e.x < 384.0 ? uOpen.xy : uOpen.zw; float nearE = 1.0 - smoothstep(0.82, 1.0, length((e - eb) / uEyeR));
  float shut = step(0.5, uBlink) * nearE; inW *= 1.0 - shut;
  vec3 f = mix(texture2D(uFaceA, vFaceUv).rgb, texture2D(uFaceB, vFaceUv).rgb, shut);
  vec4 hn = vec4(0.5, 0.5, 0.34, 0.0);
  if (inW > 0.002) {
    vec3 ha = texture2D(uHdA, w).rgb; hn.rgb = texture2D(uHdN, w).rgb;
    // the detail is painted on one skin; every tone multiplies the skin part of it
    vec3 sr = pow(ha, vec3(1.0 / 2.2)); float sm = sr.r + sr.g + sr.b + 1e-4;
    float sk = (1.0 - smoothstep(0.07, 0.15, distance(sr.rg / sm, vec2(0.529, 0.254)))) * smoothstep(0.15, 0.31, sr.r);
    ha *= mix(vec3(1.0), uTone, sk);
    f = mix(f, ha, inW);
    vec2 s = hn.rg * 2.0 - 1.0; khSl = s * (1.0 + s * s * 0.5) * 0.85 * inW;
    khEye = smoothstep(0.76, 0.97, hn.b) * inW; khGloss = mix(0.34, min(hn.b, 0.7), inW * (1.0 - khEye));
  }
  if (khEye > 0.003) {
    vec4 I = e.x < 384.0 ? uIris[0] : uIris[1];
    vec3 V = normalize(vViewPosition); float vn = max(dot(V, normalize(vNormal)), 0.35); vec2 vt = vec2(dot(V, khT), dot(V, khB)) / vn;
    vec2 p = e - clamp(vt, -1.3, 1.3) * 2.7, q = (p - I.xy) / I.zw; float r = length(q); vec2 dir = q / max(r, 1e-3);
    float px = max(fwidth(r), 0.004);
    float fib = 0.6 * khN(vec3(dir * 9.0, r * 1.6)).w + 0.4 * khN(vec3(dir * 21.0, r * 2.6 + 5.0)).w;
    vec3 c = mix(uIrisIn, uIrisOut, smoothstep(0.50, 0.96, r)) * (0.42 + 1.15 * fib);
    c *= 1.0 + 0.55 * exp(-pow((r - 0.62) / 0.09, 2.0));                               // the bright collar round the pupil
    c *= 0.62 + 1.05 * smoothstep(-0.35, 0.95, q.y + 0.18 * q.x);                       // light gathers low in the iris
    c *= mix(1.0, 0.10, smoothstep(0.80, 1.0, r));                                      // dark outer ring
    float pr = length((p - I.xy + vec2(0.0, 1.2)) / uPupil); c *= smoothstep(0.90, 1.10 + px, pr);
    float shade = clamp(f.g * 1.5, 0.25, 1.0);                                          // the lid's shadow, from the white
    float ir = 1.0 - smoothstep(0.97 - px, 1.03 + px, r);
    vec2 is = I.zw / vec2(17.0, 20.3);
    vec2 h = (e - clamp(vt, -1.0, 1.0) * -2.2 - I.xy - vec2(-6.2, -8.8) * is) / (vec2(4.3, 5.0) * is), h2 = (e - clamp(vt, -1.0, 1.0) * -1.0 - I.xy - vec2(6.6, 8.0) * is) / (vec2(2.0, 2.3) * is);
    float g1 = 1.0 - smoothstep(0.80, 1.06, pow(pow(abs(h.x), 2.6) + pow(abs(h.y), 2.6), 0.385)), g2 = 1.0 - smoothstep(0.55, 1.1, length(h2));
    khPupil = khEye * ir * (1.0 - smoothstep(0.95, 1.1, pr));
    f = mix(f, c * shade, ir * khEye); khGlint = (vec3(0.90, 0.95, 1.0) * g1 + vec3(0.55, 0.47, 0.40) * g2 * 0.55) * khEye;
    f *= 1.0 - khEye * g1;
    // the eyeball and its cornea bend the reflection
    vec2 ball = (e - eb) / vec2(40.0, 30.0) * 0.42; khSl = mix(khSl, vec2(ball.x, -ball.y) + vec2(q.x, -q.y) * 0.62 * (1.0 - smoothstep(0.9, 1.25, r)), khEye);
  }
  f *= mix(vec3(1.0), vec3(0.97, 1.12, 1.06) * uWarm, 1.0 - khEye);                            // a touch browner, as in the approved side view
  diffuseColor.rgb = mix(diffuseColor.rgb, f, vPaint);
  // shaved sides: short stubble that thins out towards the skin instead of a painted edge
  float n1 = khN(vKidP * 1250.0).w, n2 = khN(vKidP * 300.0).w, hp = length(fwidth(vKidP));
  float tl = log2(max(length(fwidth(vFaceUv) * vec2(textureSize(uFade, 0))), 1e-5));   // the same softness at any distance, never softer than a pixel needs
  float fd = (texture2D(uFade, vFaceUv, max(0.6 - tl, 0.0)).r * 0.35 + texture2D(uFade, vFaceUv, max(1.6 - tl, 0.0)).r * 0.40 + texture2D(uFade, vFaceUv, max(2.6 - tl, 0.0)).r * 0.25) * step(0.001, vPaint);
  float near = 1.0 - smoothstep(0.0005, 0.0013, hp), hs = khN(vec3(vKidP.x * 1500.0, vKidP.y * 420.0, vKidP.z * 1500.0)).w - 0.5;   // short hairs lie along the skull
  khCrop = smoothstep(0.10, 0.86, fd + (hs * 0.42 + (n1 - 0.5) * 0.22) * near * smoothstep(0.02, 0.35, fd) * (1.0 - 0.7 * smoothstep(0.7, 1.0, fd)));
  diffuseColor.rgb = mix(diffuseColor.rgb, uHairC * (0.86 + 0.28 * n2) * (1.0 + hs * 1.1 * near * (1.0 - 0.75 * smoothstep(0.05, 0.4, uHairC.g))), khCrop);
  khSkin = (1.0 - khEye) * (1.0 - khCrop) * vPaint; khSkinOut = khSkin; khSSS = khSkin; khGloss = mix(khGloss, 0.22, khCrop);
  // soft contact shade: under the curls, behind the jaw, under the chin
  khAO = mix(0.72, 1.0, smoothstep(0.0, 0.05, distance(vKidP.xz, vec2(0.0, 0.01)) - 0.05)) ; khAO = mix(khAO, 1.0, smoothstep(1.05, 1.075, vKidP.y));
`;
const FACE_NORMAL = /* glsl */`
  roughnessFactor = mix(0.80 - khGloss * 0.72, 0.07, khEye);
  normal = normalize(normal + khT * khSl.x - khB * khSl.y);
` + GRAIN + `
  if (khCrop > 0.02) { vec4 st = khN(vKidP * vec3(1250.0, 700.0, 1250.0)); normal = khBump(normal, st.xyz * 0.16 * khCrop * (1.0 - smoothstep(0.0006, 0.0016, hp)), -vViewPosition); }
`;

// hair: aPaint says what each piece is (0 a coil, 1 a tight curled surface, 2..3 combed strands: 2 + half the way along
// them); uv = where a strand sits across the lock, in metres, so the same strand keeps its shade from root to tip
const HAIR_PARS = /* glsl */`
uniform sampler2D uCoil; varying float vPaint; varying vec3 vKidN; varying vec2 vHuv; vec3 khHs = vec3(0.0), khTan = vec3(0.0); vec2 khHg = vec2(0.0); float khShell = 0.0, khStr = 0.0, khJit = 0.0;
vec3 khTilt(vec3 n, vec2 h, vec3 pos){                                                     // tilt by a height given its change per pixel
  vec3 dx = dFdx(pos), dy = dFdy(pos), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
  return abs(det) > 1e-14 ? normalize(abs(det) * n - sign(det) * (h.x * r1 + h.y * r2)) : n; }`;
const HAIR_COLOR = /* glsl */`
  khAO = vColor.r; diffuseColor.rgb = diffuse; khShell = step(0.5, vPaint) * (1.0 - step(1.5, vPaint)); khStr = step(1.5, vPaint);
  if (khShell > 0.5) {                                                                 // curls from three sides
    vec3 kw = pow(abs(normalize(vKidN)), vec3(5.0)); kw /= kw.x + kw.y + kw.z; vec3 u = vKidP * 17.5;
    vec3 x = texture2D(uCoil, u.zy).rgb, y = texture2D(uCoil, u.xz).rgb, z = texture2D(uCoil, u.xy).rgb;
    float hh = x.b * kw.x + y.b * kw.y + z.b * kw.z; khAO *= 0.25 + 1.15 * hh;
    vec2 sx = x.rg * 2.0 - 1.0, sy = y.rg * 2.0 - 1.0, sz = z.rg * 2.0 - 1.0;
    khHs = -(vec3(0.0, sx.y, sx.x) * kw.x + vec3(sy.x, 0.0, -sy.y) * kw.y * vec3(1.0, 1.0, -1.0) + vec3(sz.x, sz.y, 0.0) * kw.z);
  }
  if (khStr > 0.5) {                                                                   // combed hair: fine strands in soft locks
    float al = (vPaint - 2.0) * 2.0; vec2 ax = dFdx(vHuv), ay = dFdy(vHuv); float px = length(vec2(length(ax), length(ay)));
    float k1 = 1.0 - smoothstep(0.25, 0.8, px * 1500.0), k2 = 1.0 - smoothstep(0.25, 0.8, px * 480.0);
    vec4 a = khN(vec3(vHuv * 1500.0, al * 5.0)), b = khN(vec3(vHuv * 480.0 + 31.0, al * 4.0)), c = khN(vec3(vHuv * 130.0 + 7.0, al * 3.0));
    float s = 0.5 + (a.w - 0.5) * 0.62 * k1 + (b.w - 0.5) * 0.62 * k2 + (c.w - 0.5) * 0.45;
    khJit = b.w - 0.5;
    vec2 g = a.xy * 0.16 * k1 + b.xy * 0.42 * k2 + c.xy * 0.55; g *= 0.0011;           // metres of relief per noise step
    khHg = vec2(dot(g, ax * 900.0), dot(g, ay * 900.0));
    vec2 al2 = vec2(dFdx(al), dFdy(al)); vec3 p0 = dFdx(-vViewPosition), p1 = dFdy(-vViewPosition), n0 = normalize(vNormal), r1 = cross(p1, n0), r2 = cross(n0, p0);
    khTan = sign(dot(p0, r1)) * (al2.x * r1 + al2.y * r2); khTan = khTan / max(length(khTan), 1e-9);
    diffuseColor.rgb *= (0.50 + 0.92 * s) * (0.42 + 0.66 * khAO);
  } else diffuseColor.rgb *= mix(0.55 + 0.85 * khAO, 0.22 + 0.5 * khAO, khShell);`;
// combed hair catches the light in a band across the strands: a clear one and, lower, one with the hair's own colour
const STRANDS = /* glsl */`#include <lights_physical_pars_fragment>
void RE_Direct_Hair(const in IncidentLight L, const in vec3 gp, const in vec3 N, const in vec3 V, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r) {
  vec3 sp = r.directSpecular; RE_Direct_Physical(L, gp, N, V, cn, m, r);
  if (khStr > 0.5) {
    r.directSpecular = sp + (r.directSpecular - sp) * 0.3; vec3 H = normalize(L.direction + V), sm = normalize(vNormal);
    float t1 = dot(normalize(khTan + sm * (0.06 + 0.16 * khJit)), H), t2 = dot(normalize(khTan - sm * (0.10 + 0.20 * khJit)), H);
    float nl = clamp(dot(mix(sm, N, 0.5), L.direction) * 0.8 + 0.2, 0.0, 1.0) * khAO;
    r.directSpecular += L.color * nl * (vec3(0.016) * pow(max(1.0 - t1 * t1, 0.0), 45.0) + (m.diffuseContribution * 0.16 + 0.004) * pow(max(1.0 - t2 * t2, 0.0), 12.0));
  }
}
#undef RE_Direct
#define RE_Direct RE_Direct_Hair`;

/** Face, soft skin (neck), ears and hair of an HD kid. Same keys as newKidMaterials. */
export function hdMaterials({ F, skinHex, hair, crop, tone, blink, open, shut, fade, small = false }) {
  const X = faceTextures((F.key || 'own') + (small && F.key ? '~' : '')), v4 = (k) => new THREE.Vector4(...F.iris.slice(k, k + 4));
  const head = skinBase(skinHex);
  inject(head, 'khFace1', {
    vPars: 'attribute float aPaint; varying float vPaint; varying vec2 vFaceUv;', vBegin: 'vPaint = aPaint; vFaceUv = uv;',
    pars: FACE_PARS, color: FACE_COLOR, normal: FACE_NORMAL,
    lights: 'material.specularColor *= (1.0 + 0.25 * khEye) * (1.0 - 0.6 * khPupil) * (1.0 - 0.75 * khCrop); material.specularColorBlended *= (1.0 - 0.75 * khCrop); material.specularF90 *= (1.0 - 0.8 * khCrop) * (1.0 - 0.55 * khEye);',
    uniforms: { uFaceA: { value: open }, uFaceB: { value: shut }, uFade: { value: fade }, uHdA: { value: X.a }, uHdN: { value: X.n }, uHdOn: X.on, uEyeR: { value: new THREE.Vector2(...(F.eye || [43, 30])) },
      uHairC: { value: crop }, uTone: { value: tone }, uWarm: { value: kidWarm(skinHex) }, uIrisIn: { value: new THREE.Color(F.inner) }, uIrisOut: { value: new THREE.Color(F.outer) }, uBlink: blink, uIris: { value: [v4(0), v4(4)] }, uOpen: { value: new THREE.Vector4(...F.open) }, uPupil: { value: new THREE.Vector2(...F.pupil) } },
  });
  const neck = inject(skinBase(skinHex), 'khNeck1', { normal: GRAIN, color: 'float kl = smoothstep(0.25, 0.7, diffuse.g); khAO = mix(mix(0.80, 0.94, kl), 1.0, 1.0 - smoothstep(1.0, 1.06, vKidP.y)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vec3(0.96, 0.90, 0.90), kl * 0.7) * vec3(0.93, 1.03, 1.0);' });
  const ears = inject(skinBase(skinHex), 'khEar1', { normal: GRAIN, color: 'khThin = 1.0; diffuseColor.rgb *= vec3(0.95, 1.02, 1.0); khAO = clamp(vColor.g * 1.15, 0.3, 1.0);' });
  const puff = inject(new THREE.MeshPhysicalMaterial({ color: hair, roughness: 0.52, metalness: 0, vertexColors: true, specularIntensity: 0.55, envMapIntensity: 0.7 }), 'khCurl2', {
    sss: false, strands: true, edge: 0.0, hue: 0, fill: 0.05, ao: true, vPars: 'attribute float aPaint; varying float vPaint; varying vec3 vKidN; varying vec2 vHuv;', vBegin: 'vPaint = aPaint; vKidN = normal; vHuv = uv;',
    pars: HAIR_PARS, uniforms: { uCoil: { value: coilTexture() } }, color: HAIR_COLOR,
    normal: 'if (khShell > 0.5) normal = khBump(normal, khHs * 2.2, -vViewPosition); else if (khStr > 0.5) normal = khTilt(normal, khHg, -vViewPosition);',
    lights: 'float ks = khAO * mix(mix(0.42, 0.8, khShell), 0.5, khStr); material.specularColor *= ks; material.specularColorBlended *= ks; material.specularF90 *= 0.28 * ks;',
  });
  return { nkFace: head, nkSkin: neck, nkEar: ears, nkHair: puff };
}

// ---- hair: a short afro of coils --------------------------------------------------------------------------------------
const HEAD_BONE = () => BONE_NAMES.indexOf('head');
export function finish(pos, nor, col, paint, idx, uv = null) {
  const n = pos.length / 3, g = new THREE.BufferGeometry(), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), b = HEAD_BONE();
  for (let i = 0; i < n; i++) { si[i * 4] = b; sw[i * 4] = 1; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv ? Float32Array.from(uv) : new Float32Array(n * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aPaint', new THREE.Float32BufferAttribute(paint, 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex(idx); return g;
}
export const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const _c = Array.from({ length: 7 }, () => new THREE.Vector3());
/** One spring of hair from `o` along `ax`; `f` = how full the hair is there, `add` takes a vertex, `idx` the triangles. */
export function coil(add, idx, count, o, ax, big, f, perTurn, sides, rnd) {
  const [u, w, q, q1, T, n1, n2] = _c;
  u.crossVectors(ax, Math.abs(ax.y) < 0.9 ? n2.set(0, 1, 0) : n2.set(1, 0, 0)).normalize(); w.crossVectors(ax, u);
  const turns = 1.3 + 0.8 * rnd(), ph = rnd() * 6.283, hand = rnd() < 0.5 ? 1 : -1;
  const Rk = 0.0056 * big, len = (0.007 + 0.009 * f) * big, rt = 0.0029 * big, S = Math.max(5, Math.round(turns * perTurn));
  const at = (t, v) => { const th = ph + hand * t * turns * 6.283, r = Rk * (0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.7))) * (1 - 0.5 * sstep(0.7, 1, t)); return v.copy(o).addScaledVector(ax, t * len).addScaledVector(u, Math.cos(th) * r).addScaledVector(w, Math.sin(th) * r); };
  const base = count();
  for (let i = 0; i <= S; i++) {
    const t = i / S; at(t, q); at(t + 0.01, q1); T.subVectors(q1, q).normalize();
    n1.crossVectors(T, ax).normalize(); n2.crossVectors(T, n1);
    const r = rt * (1 - 0.55 * t * t) * (i === S ? 0.25 : 1), shade = (0.42 + 0.75 * t) * (0.7 + 0.3 * f);
    for (let j = 0; j < sides; j++) { const b = (j / sides) * 6.283, cb = Math.cos(b), sb = Math.sin(b), nx = n1.x * cb + n2.x * sb, ny = n1.y * cb + n2.y * sb, nz = n1.z * cb + n2.z * sb; add(q.x + nx * r, q.y + ny * r, q.z + nz * r, nx, ny, nz, Math.min(1.15, shade), 0); }
  }
  for (let i = 0; i < S; i++) for (let j = 0; j < sides; j++) { const a0 = base + i * sides + j, a1 = base + i * sides + (j + 1) % sides; idx.push(a0, a1, a0 + sides, a1, a1 + sides, a0 + sides); }
}
/** Detail per tier: coils, segments per turn, sides, under-layer columns. The far one is the under-layer alone. */
const AFRO = { hero: [760, 8, 3, 56], game: [300, 6, 3, 36], far: [0, 0, 0, 20] };
export function hdAfro(tier, drop) {
  const [N, perTurn, sides, cols] = AFRO[tier] || AFRO.game;
  const C = [0, 1.262, 0.004], A = [0.124, 0.128, 0.128];
  const skull = (x, y, z) => 1 / Math.hypot(x / A[0], y / A[1], z / A[2]);
  const line = (z) => -0.06 + 0.555 * sstep(0.1, 0.8, z);                 // hairline: higher on the forehead
  const full = (y, l) => sstep(l - 0.02, l + 0.34, y);                    // thin at the edge, full on top
  const pos = [], nor = [], col = [], paint = [], idx = [];
  const add = (x, y, z, nx, ny, nz, c, p) => { pos.push(C[0] + x, C[1] + y - drop, C[2] + z); nor.push(nx, ny, nz); col.push(c, c, c); paint.push(p); };
  // the under-layer: a lumpy shell
  const rows = Math.round(cols * 0.42), v = new THREE.Vector3(), P = [];
  for (let i = 0; i <= cols; i++) {
    const az = (i / cols) * Math.PI * 2, s = Math.sin(az), c = Math.cos(az);
    let lo = 0.02, hi = Math.PI - 0.05;
    for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (Math.cos(m) >= line(Math.sin(m) * c) - 0.03) lo = m; else hi = m; }
    for (let j = 0; j <= rows; j++) {
      const t = (j / rows) * lo, x = Math.sin(t) * s, y = Math.cos(t), z = Math.sin(t) * c, f = full(y, line(z));
      const lump = Math.sin(x * 23 + 1) * Math.sin(y * 21 + 2) * Math.sin(z * 22) * 0.0035;
      const r = skull(x, y, z) + (j === rows ? -0.004 : 0.003 + (tier === 'hero' ? 0.013 : 0.017) * f + 0.006 * sstep(0.55, 1, y) + lump * f);
      P.push(v.set(x * r, y * r, z * r).clone());
    }
  }
  const R = rows + 1, shell = new THREE.BufferGeometry().setFromPoints(P), si = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = i * R + j, b = a + R; if (j > 0) si.push(a, a + 1, b); si.push(b, a + 1, b + 1); }
  shell.setIndex(si); shell.computeVertexNormals();
  const sn = shell.attributes.normal;
  for (let j = 0; j <= rows; j++) { const a = j, b = cols * R + j; v.set(sn.getX(a) + sn.getX(b), sn.getY(a) + sn.getY(b), sn.getZ(a) + sn.getZ(b)).normalize(); sn.setXYZ(a, v.x, v.y, v.z); sn.setXYZ(b, v.x, v.y, v.z); }
  for (let i = 0; i <= cols; i++) sn.setXYZ(i * R, 0, 1, 0);
  for (let i = 0; i < P.length; i++) { const p = P[i]; add(p.x, p.y, p.z, sn.getX(i), sn.getY(i), sn.getZ(i), (tier === 'hero' ? 0.95 : 1.0) * (0.65 + 0.35 * sstep(-0.05, 0.14, p.y)), 1); }
  idx.push(...si);
  // the coils: each springs from the scalp, leans a little its own way and closes at the tip
  const rnd = seeded(11), ax = new THREE.Vector3(), d = new THREE.Vector3(), n1 = new THREE.Vector3(), o = new THREE.Vector3();
  const tot = Math.round(N / 0.66);
  for (let k = 0; k < tot; k++) {
    const y0 = 1 - 2 * (k + 0.5) / tot, rr = Math.sqrt(1 - y0 * y0), a = k * 2.399963;
    d.set(rr * Math.cos(a) + (rnd() - 0.5) * 0.09, y0 + (rnd() - 0.5) * 0.09, rr * Math.sin(a) + (rnd() - 0.5) * 0.09).normalize();
    const l = line(d.z) - 0.045; if (d.y < l) { rnd(); rnd(); rnd(); continue; }
    const f = full(d.y, l), big = (tier === 'hero' ? 1 : 1.3) * (0.62 + 0.38 * f) * (0.85 + 0.3 * rnd());
    ax.copy(d).addScaledVector(n1.set(rnd() - 0.5, rnd() - 0.5 - 0.25 * (1 - f), rnd() - 0.5), 1.5).normalize();
    coil(add, idx, () => pos.length / 3, o.copy(d).multiplyScalar(skull(d.x, d.y, d.z) + 0.003 + 0.012 * f + 0.006 * sstep(0.55, 1, d.y)), ax, big, f, perTurn, sides, rnd);
  }
  return finish(pos, nor, col, paint, idx);
}

// ---- ears: rim, inner fold, bowl and lobe, one closed piece ----------------------------------------------------------------
/** In the head's model px (see newkid.js build): returns points, normals, shade and index for both ears. */
export function hdEars(rings = 16, seg = 40) {
  const out = { p: [], c: [], i: [] }, gs = (v, m, w) => Math.exp(-(((v - m) / w) ** 2));
  for (const side of [-1, 1]) {
    const ub = [side * 0.8, 0, -0.6], nr = [side * 0.6, 0, 0.8], cx = side * 53, cy = -18.5, cz = -16, base = out.p.length / 3;
    const ring = (R, T, back) => {
      const s = Math.sin(T), c = Math.cos(T), k = sstep(-0.35, 0.35, s), up = R * s * 17, bk = R * c * (13 + 4 * k) + 0.2 * up;
      const X = R * c, Y = R * s;
      let h, sh = 1;
      if (back) h = -3.8 + 3.9 * sstep(0.7, 1, R);
      else {
        const rim = gs(R, 0.86, 0.10) * (0.35 + 0.65 * sstep(-0.9, -0.2, Y + 0.25 * X)) * sstep(-0.95, -0.45, X);                       // helix, fading into the lobe
        const anti = gs(Math.hypot(X + 0.10, Y + 0.02), 0.52, 0.10) * sstep(-0.35, 0.1, X + 0.15) * sstep(-0.75, -0.35, Y);   // inner fold
        const bowl = gs(Math.hypot(X + 0.16, Y + 0.10), 0, 0.30), scapha = gs(R, 0.70, 0.07) * sstep(-0.2, 0.3, Y + X * 0.4);
        const tragus = gs(Math.hypot(X + 0.56, Y + 0.10), 0, 0.15), lobe = gs(Math.hypot(X + 0.05, Y + 0.72), 0, 0.26);
        h = 1.5 - 3.4 * sstep(-0.35, -0.95, X) * sstep(0.15, 0.6, Y) + 3.6 * rim + 2.5 * anti - 4.0 * bowl - 1.0 * scapha + 2.6 * tragus + 1.5 * lobe - 2.0 * sstep(0.92, 1, R);
        sh = 1 - 0.62 * bowl - 0.30 * scapha + 0.06 * rim;
      }
      out.p.push(cx + bk * ub[0] + h * nr[0], cy + up, cz + bk * ub[2] + h * nr[2]); out.c.push(sh);
    };
    const total = rings * 2;                                              // front centre → rim → back centre
    for (let r = 0; r <= total; r++) for (let t = 0; t < seg; t++) ring(r <= rings ? Math.sin((r / rings) * Math.PI / 2) : Math.sin(((total - r) / rings) * Math.PI / 2), (t / seg) * Math.PI * 2, r > rings);
    for (let r = 0; r < total; r++) for (let t = 0; t < seg; t++) {
      const a = base + r * seg + t, b = base + r * seg + (t + 1) % seg, flip = side < 0;
      if (flip) out.i.push(a, b, a + seg, b, b + seg, a + seg); else out.i.push(a, a + seg, b, b, a + seg, b + seg);
    }
  }
  return out;
}
