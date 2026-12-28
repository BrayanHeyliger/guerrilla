// Water Rumble — surfer body types. Only the look changes: hit box, speed and aim are the same for everyone.
// A body is the normal kid with its garment/skin vertices pushed out around the bones (rest space = bind space, the
// skeleton binds with identity), so nothing is stretched or sheared and every animation keeps working.
import * as THREE from 'three';
import { BONE_NAMES } from './character-geo.js';

/** h: height · head: head size · sh / hw: shoulder / hip width · f: girth per bone (torso: [width, depth]) */
export const BODY_TYPES = {
  chiqui: { h: 0.82, head: 1.1, sh: 1, hw: 1, f: {} },
  redondo: { h: 0.97, head: 1, sh: 1.22, hw: 1.3, f: { hips: [1.6, 1.75], spine: [1.66, 1.95], chest: [1.32, 1.4], thigh: 1.45, shin: 1.22, uArm: 1.36, fArm: 1.2 } },
  robusto: { h: 1.05, head: 0.97, sh: 1.3, hw: 1.08, f: { hips: [1.06, 1.08], spine: [1.14, 1.16], chest: [1.42, 1.3], thigh: 1.26, shin: 1.16, uArm: 1.55, fArm: 1.34 } },
  alto: { h: 1.08, head: 0.94, sh: 1, hw: 1, f: {} },
};
/** surfer (style.toon) → body: Nico, Zoe · Teo, Maya · Leo · Ivy. Everyone else keeps the classic body. */
export const SURFER_BODY = { 8: 'chiqui', 7: 'chiqui', 4: 'redondo', 3: 'redondo', 10: 'robusto', 11: 'alto' };
export const bodyTypeOf = (style) => BODY_TYPES[SURFER_BODY[style?.toon]] || null;

// bone → the next joint, which gives the axis the girth grows around
const NEXT = { hips: 'spine', spine: 'chest', chest: 'neck', thighL: 'shinL', shinL: 'footL', thighR: 'shinR', shinR: 'footR', uArmL: 'fArmL', fArmL: 'handL', uArmR: 'fArmR', fArmR: 'handR' };
const _cache = new WeakMap();   // source geometry → Map(body type → morphed copy), shared by every kid of that body

/** `geo` reshaped for body type `T`. `rest` = bone rest positions (character-geo getRestPositions). */
export function bodyGeometry(geo, T, rest) {
  if (!T || !Object.keys(T.f).length || !geo?.attributes?.skinIndex) return geo;
  let byType = _cache.get(geo);
  if (!byType) _cache.set(geo, (byType = new Map()));
  if (byType.has(T)) return byType.get(T);
  const info = BONE_NAMES.map((name) => {
    const f = T.f[name] ?? T.f[name.replace(/[LR]$/, '')], next = NEXT[name];
    return f && next ? { a: rest[name], d: rest[next].clone().sub(rest[name]), f } : null;
  });
  const out = geo.clone();
  const pos = out.attributes.position, si = out.attributes.skinIndex, sw = out.attributes.skinWeight;
  const p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i); v.copy(p);
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k); if (!w) continue;
      const o = info[si.getComponent(i, k)]; if (!o) continue;
      const t = THREE.MathUtils.clamp(q.copy(p).sub(o.a).dot(o.d) / o.d.lengthSq(), 0, 1);
      r.copy(p).sub(q.copy(o.a).addScaledVector(o.d, t));
      if (Array.isArray(o.f)) { v.x += w * r.x * (o.f[0] - 1); v.z += w * r.z * (o.f[1] - 1); }
      else v.addScaledVector(r, w * (o.f - 1));
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  byType.set(T, out);
  return out;
}
