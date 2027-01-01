// The water round the surfer's feet on the main menu: rings running outward, a low splash crown that breathes and
// little arcs of drops. Everything is worked out from the clock, so it costs two draw calls and a handful of drops.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const VERT = `uniform float uT; uniform float uLift; varying vec2 v; varying float h;
void main(){
  v=uv; float a=uv.x*${TAU.toFixed(5)};
  h=.55+.25*sin(a*7.+uT*2.3)+.2*sin(a*13.-uT*3.4);
  vec3 p=position; p.y*=mix(1.,h,uLift); p.xz*=1.+.02*sin(a*5.+uT*2.)*uLift;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;

export function createMenuWater(R = 0.86) {
  const group = new THREE.Group();
  const uT = { value: 0 };
  const shader = (lift, frag) => new THREE.ShaderMaterial({ uniforms: { uT, uLift: { value: lift } }, vertexShader: VERT, fragmentShader: frag,
    transparent: true, depthWrite: false, side: THREE.DoubleSide });

  // the crown: a short flared wall of water, clear at the foot, white along its ragged top
  const wall = new THREE.CylinderGeometry(R * 1.09, R * 0.94, 0.15, 96, 3, true).translate(0, 0.075, 0);
  group.add(new THREE.Mesh(wall, shader(1, `uniform float uT; varying vec2 v; varying float h;
    void main(){
      float s=.5+.5*sin(v.x*260.+sin(v.x*44.)*3.+v.y*5.-uT*4.);
      float lip=smoothstep(.62,.98,v.y);
      float a=(.10+.22*s*v.y+.55*lip)*smoothstep(0.,.18,v.y);
      gl_FragColor=vec4(mix(vec3(.16,.55,.85),vec3(.9,.98,1.),lip),a);
    }`)));

  // rings spreading over the deck
  const flat = new THREE.RingGeometry(R * 0.3, R * 1.06, 96, 6).rotateX(-Math.PI / 2);
  { const p = flat.attributes.position, uv = flat.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.atan2(p.getX(i), p.getZ(i)) / TAU + 1) % 1, (Math.hypot(p.getX(i), p.getZ(i)) / R - 0.3) / 0.76); }
  const rings = new THREE.Mesh(flat, shader(0, `uniform float uT; varying vec2 v;
    void main(){
      float w=sin(v.y*22.-uT*3.2+sin(v.x*31.4+uT)*.7);
      float crest=smoothstep(.72,1.,w);
      float edge=smoothstep(0.,.25,v.y)*smoothstep(1.,.8,v.y);
      gl_FragColor=vec4(mix(vec3(.1,.45,.75),vec3(.85,.97,1.),crest),(.14+.45*crest)*edge);
    }`));
  rings.position.y = 0.004; group.add(rings);

  // little leaps of drops off the rim: no two alike, and never a string of equal beads
  const JETS = 17, PER = 9;
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: '#dff5ff', transparent: true, opacity: 0.72, depthWrite: false }), JETS * PER);
  drops.frustumCulled = false; group.add(drops);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3();

  const update = (t) => {
    uT.value = t;
    let i = 0;
    for (let j = 0; j < JETS; j++) {
      const a = (j / JETS) * TAU + Math.sin(j * 12.9) * 0.18, tall = 0.16 + 0.12 * Math.abs(Math.sin(j * 4.7));
      for (let k = 0; k < PER; k++, i++) {
        const n1 = Math.sin(i * 91.7) * 0.5 + 0.5, n2 = Math.sin(i * 57.3 + 1.1), n3 = Math.sin(i * 23.9 + 2.7);
        const u = (t * (0.75 + 0.2 * Math.sin(j * 2.1)) + (k + n2 * 0.9) / PER + j * 0.37 + 1) % 1;
        const r = R * (0.98 + (0.34 + 0.1 * n3) * u), b = a + n2 * 0.11 * u, top = tall * (0.72 + 0.5 * n1);
        p.set(Math.sin(b) * r, 0.1 + top * 4 * u * (1 - u) - 0.1 * u, Math.cos(b) * r);
        d.set(Math.sin(a) * R * 0.34, tall * 4 * (1 - 2 * u) - 0.1, Math.cos(a) * R * 0.34).normalize();
        const size = (0.004 + 0.011 * n1 * n1) * (1 - 0.5 * u) * Math.min(1, u * 8);
        s.set(size, size * (1.3 + n1), size);
        drops.setMatrixAt(i, m.compose(p, q.setFromUnitVectors(up, d), s));
      }
    }
    drops.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { group, update };
}
