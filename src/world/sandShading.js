// Packed beach sand, shared by the level faces (castle walls, stairs, the beach itself) and by the castle's round
// towers (props.js, material 'sand'). World-space, no textures: compaction layers left by the bucket, lumps and pock
// marks, a damp dark foot, pale shell chips and grains that glint near the lens.
// Needs vnoise(vec2) and h21(vec2). Writes albedo / roughness and returns the bump slope along (u = horizontal, v = up).
// second sand (linear rgb + amount): dark volcanic streaks on Volcán Splash, none elsewhere. Set per map (beach.js).
export const SAND2 = { value: [0, 0, 0, 0] };
export const SAND_GLSL = /* glsl */`
uniform vec4 uSand2;
float sandH(vec2 p) { return vnoise(p * 2.3) * 0.06 + vnoise(p * 6.3 + 3.7) * 0.02 + vnoise(p * 17.0 + 9.1) * 0.007; }
// wall: p = (metres along the wall, height)
vec2 sandWall(vec2 p, float px, inout vec3 base, inout float rough) {
  float nearK = 1.0 - smoothstep(0.02, 0.09, px);                       // fine relief only where the pixels can hold it
  float y = p.y + vnoise(p * vec2(0.5, 0.7)) * 0.5 + vnoise(p * vec2(1.7, 1.1) + 4.0) * 0.16;
  float ly = y / 0.62, li = floor(ly), lf = fract(ly);
  float band = h21(vec2(li, 3.0)) - 0.5;
  // layers: soft steps that come and go, never a drawn line
  float seam = (1.0 - smoothstep(0.0, 0.3, lf)) * smoothstep(0.35, 0.75, vnoise(p * vec2(0.9, 0.3) + li * 7.0));
  float e = 0.03;
  float h0 = sandH(p), hx = sandH(p + vec2(e, 0.0)), hy = sandH(p + vec2(0.0, e));
  vec2 slope = vec2(hx - h0, hy - h0) / e * 1.15;
  slope.y += seam * 0.34;
  float pock = smoothstep(0.8, 0.95, vnoise(p * 8.3 + 21.0)) * nearK;
  float cav = smoothstep(0.015, 0.062, h0);
  float l = dot(base, vec3(0.2126, 0.7152, 0.0722));
  base = mix(vec3(l), base, 0.78) * vec3(1.3, 1.22, 1.24);              // pale dry sand instead of mustard
  base *= 1.0 + band * 0.09;
  base *= mix(0.86, 1.06, cav);
  base *= 1.0 - 0.1 * seam - 0.16 * pock;
  base *= 1.0 + ((vnoise(p * 43.0) - 0.5) * 0.17 + (h21(floor(p * 120.0)) - 0.5) * 0.09) * nearK;
  // damp foot: soaks up from the beach with an uneven tide line
  float damp = 1.0 - smoothstep(0.2, 0.6, p.y - vnoise(vec2(p.x * 1.1, 2.0)) * 0.55);
  base *= mix(vec3(1.0), vec3(0.68, 0.63, 0.6), damp * 0.8);
  // shell chips
  vec2 cq = p * 3.4, cc = floor(cq); vec2 co = vec2(h21(cc + 1.7), h21(cc + 8.3)) * 0.7 + 0.15;
  float chip = step(0.88, h21(cc + 4.4)) * (1.0 - smoothstep(0.05, 0.085, length((fract(cq) - co) * vec2(1.0, 1.5)))) * nearK;
  base = mix(base, vec3(0.95, 0.9, 0.84), chip * 0.8);
  rough = mix(mix(0.95, 0.6, damp * 0.8), 0.4, chip);
  return slope * mix(0.35, 1.0, nearK) * (1.0 - 0.4 * damp);
}
// beach: q = world xz. Soft dunes and foot-worn hollows; grains glint toward the sun up close.
vec2 sandBeach(vec2 q, float px, inout vec3 base, inout float rough) {
  float nearK = 1.0 - smoothstep(0.015, 0.06, px);
  float e = 0.06;
  float a = vnoise(q * 1.15) * 0.11 + vnoise(q * 3.3 + 5.0) * 0.045;
  float ax = vnoise((q + vec2(e, 0.0)) * 1.15) * 0.11 + vnoise((q + vec2(e, 0.0)) * 3.3 + 5.0) * 0.045;
  float ay = vnoise((q + vec2(0.0, e)) * 1.15) * 0.11 + vnoise((q + vec2(0.0, e)) * 3.3 + 5.0) * 0.045;
  float l = dot(base, vec3(0.2126, 0.7152, 0.0722));
  base = mix(vec3(l), base, 0.8);
  base *= 0.95 + 0.13 * smoothstep(0.03, 0.12, a);
  if (uSand2.a > 0.0) {                                                 // sorted by wind and waves: soft tongues with a grainy edge
    float d2 = vnoise(q * vec2(0.13, 0.1) + 3.0) * 0.62 + vnoise(q * 0.47 + 8.0) * 0.28 + vnoise(q * 9.0) * 0.1;
    base = mix(base, uSand2.rgb * (0.85 + 0.35 * vnoise(q * 37.0)), smoothstep(0.42, 0.5, d2) * uSand2.a);
  }
  base *= 1.0 + (vnoise(q * 31.0) - 0.5) * 0.16 * nearK;
  vec2 gq = q * 60.0, gc = floor(gq);                                   // a few grains catch the sun, right under the lens
  base += vec3(0.3, 0.27, 0.22) * step(0.985, h21(gc)) * (1.0 - smoothstep(0.1, 0.3, length(fract(gq) - 0.5))) * (1.0 - smoothstep(0.004, 0.014, px));
  return vec2(ax - a, ay - a) / e * 0.5;
}
`;
