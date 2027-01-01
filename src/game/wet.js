// Wet kids: clothes soak up water, hair and skin shine, beads cling and run down, then everything dries off.
// withWet() wraps a body material the way withRim does: one extra block at the end of the shader, skipped while dry.
// uWet = (wetness 0..1, time, seed, how much the enemy's colour still tints a soaked kid: 1 = the look before this idea).
import * as THREE from 'three';
import { G } from '../core/ctx.js';
import { PLAYER } from '../config.js';

// One small tiling texture holds everything the shader needs (made once, 256 px): R round drops, G thin streams, B soft
// patches. Sampling it costs far less on a phone than computing noise per pixel.
let _tex = null;
function wetTexture() {
  if (_tex) return _tex;
  const N = 256, px = new Uint8Array(N * N * 4), bead = new Float32Array(N * N), run = new Float32Array(N * N);
  let sd = 9173; const rnd = () => { sd = (sd + 0x6d2b79f5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const W = (v) => ((v % N) + N) % N;
  const drops = [];
  for (let k = 0; k < 900 && drops.length < 230; k++) {
    const r = 2.6 + 7.5 * Math.pow(rnd(), 2.6), x = rnd() * N, y = rnd() * N;
    if (drops.some((d) => { const dx = Math.min(Math.abs(d[0] - x), N - Math.abs(d[0] - x)), dy = Math.min(Math.abs(d[1] - y), N - Math.abs(d[1] - y)); return Math.hypot(dx, dy) < d[2] + r + 1; })) continue;
    drops.push([x, y, r]);
    for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) {
      const fy = j > 0 ? j * 0.82 : j, h = 1 - (i * i + fy * fy) / (r * r); if (h <= 0) continue;
      const q = W(Math.round(y + j)) * N + W(Math.round(x + i)); bead[q] = Math.max(bead[q], Math.sqrt(h) * Math.min(1, 0.12 + r / 9));
    }
  }
  for (let k = 0; k < 16; k++) {   // streams: wandering vertical threads, thicker at the head
    const len = 70 + rnd() * 120, y0 = rnd() * N; let x = rnd() * N; const ph = rnd() * 6.28;
    for (let t = 0; t < len; t++) { x += Math.sin(t * 0.07 + ph) * 0.35; const w = 1.1 + 2.1 * Math.pow(1 - t / len, 2), a = Math.min(1, (len - t) / 50);
      for (let i = -4; i <= 4; i++) { const h = 1 - (i * i) / (w * w); if (h > 0) { const q = W(Math.round(y0 + t)) * N + W(Math.round(x + i)); run[q] = Math.max(run[q], h * a); } } }
  }
  const G1 = (c) => { const g = Array.from({ length: c * c }, rnd), sm = (f) => f * f * (3 - 2 * f); return (x, y) => { const u = x / N * c, v = y / N * c, i = Math.floor(u), j = Math.floor(v), fx = sm(u - i), fy = sm(v - j), at = (a, b) => g[(b % c) * c + (a % c)]; return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy; }; };
  const n1 = G1(6), n2 = G1(17);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = y * N + x; px[q * 4] = bead[q] * 255; px[q * 4 + 1] = run[q] * 255; px[q * 4 + 2] = (n1(x, y) * 0.68 + n2(x, y) * 0.32) * 255; px[q * 4 + 3] = 255; }
  _tex = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  _tex.wrapS = _tex.wrapT = THREE.RepeatWrapping; _tex.magFilter = THREE.LinearFilter; _tex.minFilter = THREE.LinearMipmapLinearFilter; _tex.generateMipmaps = true; _tex.anisotropy = 4; _tex.needsUpdate = true;
  return _tex;
}

const PARS = /* glsl */`
uniform vec4 uWet; uniform sampler2D uWetTex; varying vec3 vWetP; varying vec3 vWetN;
vec3 wtBump(vec3 n, float h, vec3 pos){ vec3 dx = dFdx(pos), dy = dFdy(pos); vec3 r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return abs(det) > 1e-14 ? normalize(abs(det) * n - g) : n; }
`;

const BLOCK = (dark, film, bead, runs) => `
      if (uWet.x > 0.004) {
        vec3 wp = vWetP; float wk = clamp(uWet.x, 0.0, 1.0);
        // flat projection on the side the surface faces (rest pose, so the drops stay put on the body)
        vec3 an = abs(vWetN); vec2 wuv = an.x > an.z && an.x > an.y ? wp.zy : an.y > an.z ? wp.xz : wp.xy;
        float wn = texture2D(uWetTex, wuv * 1.3 + uWet.z).b;
        float wm = smoothstep(0.0, 0.2, wn - (0.86 - 1.15 * wk));                      // soaks in from patches to the whole body
        float b1 = texture2D(uWetTex, wuv * 1.3 + uWet.z).r, b2 = texture2D(uWetTex, wuv.yx * 3.4 + uWet.z * 1.7).r;
        float px = length(fwidth(wp));
        float bd = max(smoothstep(0.42, 0.9, b1), 0.5 * smoothstep(0.55, 0.95, b2) * smoothstep(0.0035, 0.0015, px)) * wm * ${bead.toFixed(2)};      // a few fat drops, some small ones
        float run = ${runs ? 'smoothstep(0.1, 0.9, texture2D(uWetTex, wuv * vec2(2.1, 0.95) + vec2(uWet.z, uWet.y * 0.11)).g) * wm' : '0.0'};   // streams running down cloth (on a forehead they read as a crack)
        vec3 wV = normalize(vViewPosition);
        vec3 wF = wtBump(normal, wn * wm * 0.006 + run * 0.0011, -vViewPosition);      // the film follows the cloth, gently uneven
        vec3 wN = wtBump(normal, bd * 0.0062 + run * 0.0012, -vViewPosition);
        float lit = clamp(dot(outgoingLight, vec3(0.34)) / max(dot(diffuseColor.rgb, vec3(0.34)), 0.05), 0.0, 1.0);
        vec3 wc = outgoingLight * mix(1.0, ${(1 - dark).toFixed(2)}, wm);
        float wl = dot(wc, vec3(0.3, 0.59, 0.11)); wc = max(mix(vec3(wl), wc, 1.0 + 0.4 * ${dark.toFixed(2)} * wm), 0.0);   // wet cloth: darker and deeper
        vec3 wUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        float filmK = wm * ${film.toFixed(2)}, amb = 0.4 + 0.6 * lit;
        // the film mirrors the sky at a glancing angle and a soft patch of it from above, then the sun as a tight glint
        float fr = 0.03 + 0.97 * pow(1.0 - clamp(dot(wF, wV), 0.0, 1.0), 3.2);
        vec3 wR = reflect(-wV, wF); float up = dot(wR, wUp);
        vec3 sky = mix(vec3(0.42, 0.36, 0.27), vec3(0.74, 0.92, 1.08), smoothstep(-0.25, 0.35, up));
        wc = mix(wc, sky * amb, clamp(fr * filmK * 0.62, 0.0, 0.75));
        wc += vec3(0.8, 0.94, 1.0) * filmK * amb * 0.25 * smoothstep(0.80, 0.97, dot(wR, normalize(wUp + vec3(-0.35, 0.1, 0.55))));
        #if NUM_DIR_LIGHTS > 0
          vec3 wH = normalize(directionalLights[0].direction + wV); float sunK = smoothstep(0.2, 0.55, lit);
          wc += vec3(1.0, 0.97, 0.9) * sunK * filmK * (pow(max(dot(wF, wH), 0.0), 46.0) * 0.6);
        #endif
        // a drop: dark edge above, light gathered below, one small window of sky
        float be = smoothstep(0.0, 0.3, bd), low = clamp(-dot(wN - normal, wUp) * 2.4, -1.0, 1.0);
        wc *= 1.0 - 0.28 * be * clamp(-low, 0.0, 1.0);
        wc += (diffuseColor.rgb * 0.35 + vec3(0.24, 0.3, 0.33)) * lit * be * clamp(low, 0.0, 1.0);
        wc += vec3(0.9, 1.0, 1.05) * amb * be * bd * 0.95 * smoothstep(0.90, 0.98, dot(wN, normalize(wUp * 0.75 + vec3(-0.4, 0.0, 0.75))));
        wc *= 1.0 - 0.1 * run;
        outgoingLight = wc;
      }
`;

// dark: how much the soaked surface darkens · film: strength of the water film's shine · bead: strength of the drops
export function withWet(m, u, { dark = 0.5, film = 1, bead = 1, runs = false }) {
  const prev = m.onBeforeCompile, key = (m.customProgramCacheKey ? m.customProgramCacheKey() : '') + `|wet${dark},${film},${bead},${runs}`;
  m.onBeforeCompile = function (sh, r) {
    if (prev) prev.call(this, sh, r);
    if (!sh.fragmentShader.includes('#include <opaque_fragment>')) return;
    sh.uniforms.uWet = u.uWet; sh.uniforms.uWetTex = { value: wetTexture() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWetP; varying vec3 vWetN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWetP = position; vWetN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS)
      .replace('#include <opaque_fragment>', BLOCK(dark, film, bead, runs) + '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => key;
  return m;
}

/** Per-frame wetness of one kid: soaked by hits, dives, waves and puddles; dries in the sun. Visual only. */
export function wetStep(actor, dt) {
  const ch = actor.character, W = ch.u?.uWet?.value; if (!W) return;
  let w = ch._wet || 0;
  const hurt = actor.hp < PLAYER.hp ? 1 - actor.hp / PLAYER.hp : 0;
  const goal = Math.max(actor.form === 'squid' ? 0.75 : 0, actor.groundTeam && actor.grounded ? 0.28 : 0, hurt * 1.35, actor.hurtFlash * 1.2, actor.pos.y < PLAYER.waterY + 0.2 ? 1 : 0);
  if (goal > w) w = Math.min(goal, w + dt * 5); else w = Math.max(0, w - dt / 11);
  ch._wet = w;
  W.x = w; W.y = (G.time || 0) % 1000; W.w = 0;
  if (w < 0.3 || !G.fx || actor.form === 'squid' || !actor.grounded) return;
  // drops falling off elbows, hem and hair
  ch._dripW = (ch._dripW || 0) + dt * (0.5 + w * 1.3);
  if (ch._dripW > 0.1) {
    ch._dripW = 0;
    if (!actor.isLocal && !actor._nearCamera?.()) return;
    const a = Math.random() * 6.283, r = 0.16 + Math.random() * 0.14, h = Math.random() < 0.3 ? 1.15 : 0.45 + Math.random() * 0.4;
    _p.set(actor.pos.x + Math.cos(a) * r, actor.pos.y + h, actor.pos.z + Math.sin(a) * r);
    G.fx.drop(_p, _v.set(actor.vel.x * 0.5, -0.4, actor.vel.z * 0.5), CLEAR, { size: 0.045 + Math.random() * 0.03, life: 0.7 });
  }
}
const _p = new THREE.Vector3(), _v = new THREE.Vector3(), CLEAR = new THREE.Color('#bfeaf7');
