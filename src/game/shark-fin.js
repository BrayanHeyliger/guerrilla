// The shark fin a diving player shows instead of a body: team colour, with a foam V where it cuts the water.
import * as THREE from 'three';

let _fin = null, _foam = null, _foamMat = null;

function finGeometry() {
  if (_fin) return _fin;
  const H = 0.46, N = 14, M = 8, pos = [], idx = [];
  // rows from the base to the tip; each section runs leading edge -> trailing edge on one side and back on the other
  for (let j = 0; j <= N; j++) {
    const h = j / N, lead = 0.24 - 0.40 * Math.pow(h, 1.7), trail = -0.22 + 0.06 * h + 0.11 * Math.sin(Math.PI * h) * (1 - 0.3 * h);
    for (let i = 0; i < M * 2; i++) {
      const s = i < M ? i / M : (2 * M - i) / M, side = i < M ? 1 : -1;
      const th = 0.055 * (1 - 0.9 * h) * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(0.96, Math.max(0.04, s)))));
      pos.push(side * th, h * H - 0.03, lead + (trail - lead) * s);
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < M * 2; i++) {
    const a = j * M * 2 + i, b = j * M * 2 + ((i + 1) % (M * 2)), c = a + M * 2, d = b + M * 2;
    idx.push(a, c, b, b, c, d);
  }
  _fin = new THREE.BufferGeometry();
  _fin.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  _fin.setIndex(idx); _fin.computeVertexNormals();
  return _fin;
}

function foamGeometry() {
  if (_foam) return _foam;
  // a V of foam: from the nose of the fin back along both sides
  const pos = [], idx = [], N = 10;
  for (const side of [1, -1]) {
    const start = pos.length / 3;
    for (let j = 0; j <= N; j++) {
      const k = j / N, x = side * (0.02 + 0.30 * k), z = 0.30 - 0.78 * k, w = 0.055 * Math.sin(Math.PI * (0.1 + 0.9 * k));
      pos.push(x - side * w, 0.025, z, x + side * w, 0.025, z);
    }
    for (let j = 0; j < N; j++) { const a = start + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  _foam = new THREE.BufferGeometry();
  _foam.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  _foam.setIndex(idx); _foam.computeVertexNormals();
  return _foam;
}

export function makeSharkFin(color) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, emissive: color, emissiveIntensity: 0.18 });
  _foamMat ||= new THREE.MeshBasicMaterial({ color: 0xf2feff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
  const fin = new THREE.Mesh(finGeometry(), mat); fin.castShadow = true;
  const foam = new THREE.Mesh(foamGeometry(), _foamMat);
  group.add(fin, foam); group.visible = false;
  return { group, fin, foam, mat };
}
