// First-person view model: the player's own blaster (same mesh, team colour and skin as the one in the character's
// hand) held in front of the lens, with two gloved hands. Purely visual — shots still leave the character's muzzle
// and fly to the crosshair, so play is identical in both views.
import * as THREE from 'three';
import { G, on, damp, clamp, lerp, angleDiff } from '../core/ctx.js';
import { getWeaponDef } from './character-weapons.js';

// Framing, in screen terms (-1…1 across the width and the height) so it holds on every screen shape and while zoomed:
// the blaster is held right up to the lens, comes out of the lower right corner and points in at the crosshair; aimed,
// it comes to the middle with its top just under the sight. Arms always run off the edge of the screen.
const HIP = { x: 0.5, y: -0.8, d: 0.42, yaw: 0.07, pitch: 0.035 };
const TOUCH = { x: 0.3, y: -0.76 };
const AIM = { top: -0.13, d: 0.38 };
const NEAR_IN = 0.75;   // the whole rig is pulled this much towards the lens (same picture, reaches less far into walls)
const UP = new THREE.Vector3(0, 1, 0), _w = new THREE.Vector3(), _e = new THREE.Vector3();
// forearm: a tapered sleeve of length 1 starting at the wrist, with a white band; stretched to the elbow every frame
const FOREARM = new THREE.LatheGeometry([[0, 0], [0.032, 0.004], [0.036, 0.05], [0.05, 0.6], [0.062, 1], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 18);
const BAND = new THREE.CylinderGeometry(0.0395, 0.0375, 0.045, 18, 1, true).translate(0, 0.075, 0);

export class ViewModel {
  constructor() {
    this.root = new THREE.Group(); this.root.name = 'viewmodel'; this.root.visible = false;
    this.arm = new THREE.Group(); this.root.add(this.arm);
    this.key = '';
    this.t = 0; this.bob = 0; this.kick = 0; this.ads = 0; this.sway = { x: 0, y: 0 }; this._yaw = 0; this._pitch = 0;
    this.fit = null; this.limbs = [];
    this.sprint = 0;   // 0 ready … 1 lowered while running
    this._off = on('weapon:fire', (e) => { if (e?.actor && e.actor === this.actor) this.kick = Math.min(1, this.kick + 0.55); });
  }

  // gloves, fingers and sleeves are made per blaster: give them back to the GPU (the blaster's own pieces are shared)
  _free() {
    for (const l of this.limbs) {
      l.hand.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      l.mesh.traverse((o) => { if (o.isMesh) o.material.dispose(); }); l.mesh.removeFromParent();
    }
    this.arm.clear();
  }

  _build(actor) {
    const ch = actor.character, held = ch?.weapon; if (!held) return false;
    const key = `${ch.weaponKind}:${actor.color.getHexString?.() ?? ''}:${ch._gunSkin ? JSON.stringify(ch._gunSkin) : ''}:${actor.id ?? actor.team}`;
    if (key === this.key) return true;
    this.key = key;
    this._free();
    this.limbs = []; this.spins = []; this.drums = [];
    const d = getWeaponDef(ch.weaponKind);
    // reuse the materials of the gun the character is holding (team colour + skin already set up)
    const mats = [];
    held.pivot.traverse((o) => { if (o.isMesh && o.material) mats.push([o.geometry, o.material]); });
    const matFor = (geo, fallback) => mats.find(([g]) => g === geo)?.[1] ?? fallback;
    const bodyMat = matFor(d.body, mats[0]?.[1]), inkMat = matFor(d.ink, mats[1]?.[1]);
    const gun = () => {
      const g = new THREE.Group();
      for (const [geo, mat] of [[d.body, bodyMat], [d.ink, inkMat]]) if (geo && mat) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m); }
      // moving pieces live apart from the shell: the spinning barrels, the roller's drum
      if (d.spin) {
        const sp = new THREE.Group(); sp.position.copy(d.spinAt);
        const m = new THREE.Mesh(d.spin, matFor(d.spin, bodyMat)); m.position.copy(d.spinAt).negate(); m.frustumCulled = false; sp.add(m); g.add(sp); this.spins.push(sp);
      }
      if (d.drum) {
        const dr = new THREE.Group(); dr.position.copy(d.drumAt); g.add(dr); this.drums.push(dr);
        for (const geo of [d.drum, d.drumCaps]) if (geo) { const m = new THREE.Mesh(geo, matFor(geo, geo === d.drum ? inkMat : bodyMat)); m.frustumCulled = false; dr.add(m); }
      }
      if (d.glow && held.coil) { const m = new THREE.Mesh(d.glow, held.coil); m.frustumCulled = false; g.add(m); }   // the charge gauge
      return g;
    };
    const skin = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });   // swim gloves
    const sleeve = new THREE.MeshStandardMaterial({ color: actor.color.clone(), roughness: 0.7 });
    const band = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const hand = (grip, side) => {
      const g = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), skin); palm.scale.set(1, 1.12, 1.25); g.add(palm);
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.04, 4, 8), skin); thumb.position.set(-0.033 * side, 0.038, 0.03); thumb.rotation.x = 1.1; g.add(thumb);
      for (let i = 0; i < 3; i++) {                                                   // fingers wrapped round the grip
        const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.034, 4, 8), skin); f.position.set(0.03 * side, 0.012 - i * 0.03, 0.036); f.rotation.z = Math.PI / 2; g.add(f);
      }
      g.position.copy(grip); g.scale.setScalar(0.82);
      for (const m of g.children) m.frustumCulled = false;
      return g;
    };
    const limb = (on, screenRight) => {
      const mesh = new THREE.Group();
      for (const [geo, mat] of [[FOREARM, sleeve], [BAND, band]]) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; mesh.add(m); }
      this.root.add(mesh); this.limbs.push({ mesh, hand: on, right: screenRight });
    };
    const origin = d.gripR.pos;
    const main = gun(); main.position.copy(origin).negate();
    const h1 = hand(origin, -1); main.add(h1); limb(h1, true);
    this.dual = !!(d.dual || d.mirrorDual);
    if (!this.dual && d.gripL) {
      // the support hand holds from underneath, so its arm stays short and hidden behind the blaster (never a pole across it)
      const h2 = hand(_e.set(d.gripL.pos.x, Math.min(d.gripL.pos.y, origin.y - 0.015), d.gripL.pos.z), 1); main.add(h2); limb(h2, false);
    }
    const right = new THREE.Group(); right.add(main); right.rotation.y = Math.PI;       // gun space is +Z forward
    this.arm.add(right);
    this.left = null;
    if (this.dual) {
      const l = gun(); l.position.copy(origin).negate(); const h2 = hand(origin, 1); l.add(h2); limb(h2, false);
      this.left = new THREE.Group(); this.left.add(l); this.left.rotation.y = Math.PI;
      this.arm.add(this.left);
    }
    // how big this blaster is around its grip (metres): every kind is scaled and placed from its own shape
    const box = new THREE.Box3();
    for (const geo of [d.body, d.ink, d.spin]) if (geo) { geo.computeBoundingBox(); box.union(geo.boundingBox); }
    if (d.drum) { d.drum.computeBoundingBox(); box.union(d.drum.boundingBox.clone().translate(d.drumAt)); }
    const front = box.max.z - origin.z, back = Math.max(0, origin.z - box.min.z), top = box.max.y - origin.y;
    const half = Math.max(box.max.x, -box.min.x);
    this.fit = { s: clamp(0.42 / (front + back), 0.72, 1.18), front, back, top, half };
    return true;
  }

  update(dt, actor, camera, k, aiming) {
    this.actor = actor;
    if (!actor || k < 0.5 || !this._build(actor) || !this.fit) { this.root.visible = false; return; }
    this.root.visible = true;
    this.t += dt;
    this.ads = damp(this.ads, aiming ? 1 : 0, 14, dt);
    this.kick = Math.max(0, this.kick - dt * 7);
    const a = this.ads, hs = Math.hypot(actor.vel.x, actor.vel.z);
    this.bob += dt * (actor.grounded ? clamp(hs, 0, 7) * 1.55 : 0);
    const bobK = clamp(hs / 6, 0, 1) * (1 - a * 0.85);
    // running with the trigger free drops the blaster and turns it aside; firing or aiming brings it back much faster
    const it = actor.intent, busy = aiming || this.kick > 0 || it?.fire || it?.sub;
    const run = hs > 3.5 && actor.grounded && !busy ? 1 : 0;
    this.sprint = damp(this.sprint, run, run ? 9 : 26, dt);
    const sp = this.sprint, walk = clamp(hs / 6, 0, 1) * (1 - a * 0.9), half = this.bob * 0.5;
    // sway: the gun lags a little behind the look
    const yaw = Math.atan2(-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10]);
    const pitch = Math.asin(clamp(-camera.matrixWorld.elements[9], -1, 1));
    const dy = angleDiff(this._yaw, yaw), dp = pitch - this._pitch; this._yaw = yaw; this._pitch = pitch;
    this.sway.x = damp(this.sway.x, clamp(dy * 0.5, -0.04, 0.04), 10, dt);
    this.sway.y = damp(this.sway.y, clamp(dp * 0.5, -0.03, 0.03), 10, dt);
    // hip → aimed, from this blaster's shape and the lens as it is right now
    const tx = 1 / camera.projectionMatrix.elements[0], ty = 1 / camera.projectionMatrix.elements[5];   // half view at depth 1
    const { s, back, top, half: wide } = this.fit;
    const hd = Math.max(HIP.d, s * back + 0.22);
    // aimed: far enough that even a wide body leaves the sides of the screen clear
    const ad = Math.max(AIM.d, s * back + 0.2, (s * wide) / (0.32 * tx));
    // on a phone the buttons live in that corner: hold the blaster a little in from them
    const touch = !!G.input?.touch?.active;
    const hx = (touch ? TOUCH.x : HIP.x) * tx * hd, hy = (touch ? TOUCH.y : HIP.y) * ty * hd;
    const ax = this.dual ? hx * 0.82 : 0, ay = AIM.top * ty * ad - s * top;
    const x = lerp(hx, ax, a), y = lerp(hy, this.dual ? lerp(hy, ay, 0.5) : ay, a), z = -lerp(hd, ad, a);
    const q = NEAR_IN;
    this.arm.position.set(
      (x + Math.sin(this.bob) * 0.012 * bobK + Math.sin(half) * 0.016 * walk - 0.05 * sp + this.sway.x * (1 - a * 0.7)) * q,
      (y + Math.abs(Math.cos(this.bob)) * 0.014 * bobK + Math.abs(Math.sin(this.bob)) * 0.02 * walk * (0.4 + sp) - 0.1 * sp - this.sway.y * (1 - a * 0.7) + Math.sin(this.t * 1.7) * 0.002) * q,
      (z + this.kick * 0.035 + 0.02 * sp) * q);
    this.arm.rotation.set(
      HIP.pitch * (1 - a) + this.kick * 0.07 + (actor.grounded ? 0 : clamp(actor.vel.y * 0.006, -0.06, 0.06)) - 0.46 * sp,
      (this.dual ? HIP.yaw * 0.4 : HIP.yaw) * (1 - a) + 0.62 * sp,
      0.42 * sp + Math.sin(half) * 0.05 * walk);
    // a blaster that zooms the lens while charging (the Pulpo) must not swell on screen: held from the hip it keeps its size
    const unzoomed = Math.tan(((camera.fov + 0.8 * (G.rig?.zoom || 0)) * Math.PI) / 360);
    const sz = s * lerp(Math.min(1, Math.tan((camera.fov * Math.PI) / 360) / unzoomed), 1, a);
    this.arm.scale.setScalar(sz * q);
    if (this.left) this.left.position.x = -(2 * x) / sz;
    const spin = actor.character?.weapon?.spin;
    for (const sp2 of this.spins) sp2.rotation.z = spin?.rotation?.z ?? 0;
    const drum = actor.character?.weapon?.drum;
    if (drum) for (const q of this.drums) q.rotation.copy(drum.rotation);
    this.root.position.copy(camera.position);
    this.root.quaternion.copy(camera.quaternion);
    // arms: from each wrist to an elbow that is always off screen
    this.root.updateMatrixWorld(true);
    for (const l of this.limbs) {
      l.hand.getWorldPosition(_w); this.root.worldToLocal(_w);
      const d = 0.46 * q, side = l.right ? 1 : -1;
      _e.set((l.right ? 0.98 : this.dual ? -0.62 : 0.06) * tx * d + side * 0.02 * sp, -1.8 * ty * d, -d);
      l.mesh.position.copy(_w);
      _e.sub(_w);
      const len = _e.length();
      l.mesh.quaternion.setFromUnitVectors(UP, _e.divideScalar(len || 1));
      l.mesh.scale.set(sz * q, len, sz * q);
    }
  }

  dispose() { this._off?.(); this.root.removeFromParent(); this.arm.clear(); this.limbs.forEach((l) => l.mesh.removeFromParent()); }
}
