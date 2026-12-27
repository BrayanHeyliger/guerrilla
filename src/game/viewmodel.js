// First-person view model: the player's own blaster (same mesh, team colour and skin as the one in the character's
// hand) held in front of the lens, with two gloved hands. Purely visual — shots still leave the character's muzzle
// and fly to the crosshair, so play is identical in both views.
import * as THREE from 'three';
import { G, on, damp, clamp, lerp, angleDiff } from '../core/ctx.js';
import { getWeaponDef } from './character-weapons.js';

const SCALE = 0.72;
const HIP = new THREE.Vector3(0.105, -0.145, -0.4);   // where the grip sits from the hip (camera space)

export class ViewModel {
  constructor() {
    this.root = new THREE.Group(); this.root.name = 'viewmodel'; this.root.visible = false;
    this.arm = new THREE.Group(); this.root.add(this.arm);
    this.key = '';
    this.t = 0; this.bob = 0; this.kick = 0; this.ads = 0; this.sway = { x: 0, y: 0 }; this._yaw = 0; this._pitch = 0;
    this.sightY = 0.12;
    this._off = on('weapon:fire', (e) => { if (e?.actor && e.actor === this.actor) this.kick = Math.min(1, this.kick + 0.55); });
  }

  _build(actor) {
    const ch = actor.character, held = ch?.weapon; if (!held) return false;
    const key = `${ch.weaponKind}:${actor.color.getHexString?.() ?? ''}:${ch._gunSkin ? JSON.stringify(ch._gunSkin) : ''}:${actor.id ?? actor.team}`;
    if (key === this.key) return true;
    this.key = key;
    this.arm.clear();
    const d = getWeaponDef(ch.weaponKind);
    // reuse the materials of the gun the character is holding (team colour + skin already set up)
    const mats = [];
    held.pivot.traverse((o) => { if (o.isMesh && o.material) mats.push([o.geometry, o.material]); });
    const matFor = (geo, fallback) => mats.find(([g]) => g === geo)?.[1] ?? fallback;
    const bodyMat = matFor(d.body, mats[0]?.[1]), inkMat = matFor(d.ink, mats[1]?.[1]);
    const gun = () => {
      const g = new THREE.Group();
      for (const [geo, mat] of [[d.body, bodyMat], [d.ink, inkMat]]) if (geo && mat) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m); }
      return g;
    };
    const skin = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });   // swim gloves
    const sleeve = new THREE.MeshStandardMaterial({ color: actor.color.clone(), roughness: 0.7 });
    const up = new THREE.Vector3(0, 1, 0);
    const hand = (grip, side) => {
      const g = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), skin); palm.scale.set(1, 1.12, 1.25); g.add(palm);
      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.04, 4, 8), skin); thumb.position.set(-0.035 * side, 0.04, 0.03); thumb.rotation.x = 1.1; g.add(thumb);
      const dir = new THREE.Vector3(0.45 * side, -0.55, -0.75).normalize();             // the forearm runs back and down
      const cuff = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.04, 4, 12), skin); cuff.position.copy(dir).multiplyScalar(0.07); cuff.quaternion.setFromUnitVectors(up, dir); g.add(cuff);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.26, 4, 14), sleeve); arm.position.copy(dir).multiplyScalar(0.27); arm.quaternion.setFromUnitVectors(up, dir); g.add(arm);
      g.position.copy(grip);
      for (const m of g.children) m.frustumCulled = false;
      return g;
    };
    const origin = d.gripR.pos;
    const main = gun(); main.position.copy(origin).negate(); main.add(hand(origin, -1));
    this.dual = !!(d.dual || d.mirrorDual);
    if (!this.dual && d.gripL) main.add(hand(d.gripL.pos, 1));
    const right = new THREE.Group(); right.add(main); right.rotation.y = Math.PI;       // gun space is +Z forward
    this.arm.add(right);
    this.left = null;
    if (this.dual) {
      const l = gun(); l.position.copy(origin).negate(); l.add(hand(origin, 1));
      this.left = new THREE.Group(); this.left.add(l); this.left.rotation.y = Math.PI; this.left.position.x = -(HIP.x * 2) / SCALE;
      this.arm.add(this.left);
    }
    d.body.computeBoundingBox();
    this.sightY = (d.body.boundingBox.max.y - origin.y) * SCALE;
    return true;
  }

  update(dt, actor, camera, k, aiming) {
    this.actor = actor;
    if (!actor || k < 0.5 || !this._build(actor)) { this.root.visible = false; return; }
    this.root.visible = true;
    this.t += dt;
    this.ads = damp(this.ads, aiming ? 1 : 0, 14, dt);
    this.kick = Math.max(0, this.kick - dt * 7);
    const a = this.ads, hs = Math.hypot(actor.vel.x, actor.vel.z);
    this.bob += dt * (actor.grounded ? clamp(hs, 0, 7) * 1.55 : 0);
    const bobK = clamp(hs / 6, 0, 1) * (1 - a * 0.85);
    // sway: the gun lags a little behind the look
    const yaw = Math.atan2(-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10]);
    const pitch = Math.asin(clamp(-camera.matrixWorld.elements[9], -1, 1));
    const dy = angleDiff(this._yaw, yaw), dp = pitch - this._pitch; this._yaw = yaw; this._pitch = pitch;
    this.sway.x = damp(this.sway.x, clamp(dy * 0.5, -0.04, 0.04), 10, dt);
    this.sway.y = damp(this.sway.y, clamp(dp * 0.5, -0.03, 0.03), 10, dt);
    // hip → aimed: centred, with the top of the gun just under the crosshair
    const x = lerp(HIP.x, this.dual ? HIP.x * 0.8 : 0, a), y = lerp(HIP.y, -this.sightY - 0.07, a), z = lerp(HIP.z, -0.42, a);
    this.arm.position.set(
      x + Math.sin(this.bob) * 0.012 * bobK + this.sway.x * (1 - a * 0.7),
      y + Math.abs(Math.cos(this.bob)) * 0.014 * bobK - this.sway.y * (1 - a * 0.7) + Math.sin(this.t * 1.7) * 0.002,
      z + this.kick * 0.035);
    this.arm.rotation.set(this.kick * 0.07 + (actor.grounded ? 0 : clamp(actor.vel.y * 0.006, -0.06, 0.06)), 0, 0);
    this.arm.scale.setScalar(SCALE);
    if (this.left) this.left.position.x = -(HIP.x * 2 * lerp(1, 0.8, a)) / SCALE;
    this.root.position.copy(camera.position);
    this.root.quaternion.copy(camera.quaternion);
  }

  dispose() { this._off?.(); this.root.removeFromParent(); this.arm.clear(); }
}
