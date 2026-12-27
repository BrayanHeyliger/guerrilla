// Playa Caribe's start: each team begins on a tall sand tower and rides a water slide down to the beach.
// Points are team 0's (blue end); team 1's are the same turned 180° about the centre, like the rest of the layout.
import * as THREE from 'three';

export const SLIDE = {
  top: 10,                    // deck height
  z: -39.6,                   // the tower stands over the spawn pad
  path: [[3, 10, -37.6], [7.5, 9, -33.5], [8.5, 7.2, -28.5], [4, 5.6, -25.5], [-2, 4.3, -25.5], [-5.5, 3.3, -22], [-3.8, 2.6, -17.5]],
};

const curves = [];
export function slideCurve(team) {
  if (!curves[team]) {
    const s = team ? -1 : 1;
    curves[team] = new THREE.CatmullRomCurve3(SLIDE.path.map(([x, y, z]) => new THREE.Vector3(x * s, y, z * s)), false, 'catmullrom', 0.5);
  }
  return curves[team];
}
