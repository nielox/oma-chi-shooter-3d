// Three.js 3D weapon visual effects manager for Oma Chi Shooter 3D
import * as THREE from '../lib/three.module.js';

const UP = new THREE.Vector3(0, 1, 0);
const CONFETTI_COLORS = [
  0xff2e93, // hot pink
  0xfacc15, // sunshine yellow
  0x22d3ee, // electric cyan
  0x4ade80, // bright mint green
  0xa855f7, // vivid purple
  0xfb923c, // party orange
  0xf43f5e, // coral red
  0x38bdf8, // sky blue
  0xffffff  // crisp white
];

const CAT_COATS = [
  { coat: 0xf97316, accent: 0xc2410c, eye: 0xfef08a }, // Ginger tabby
  { coat: 0x1f2937, accent: 0xf8fafc, eye: 0xef4444 }, // Angry tuxedo
  { coat: 0xfef3c7, accent: 0xd97706, eye: 0xfef08a }, // Calico cream
  { coat: 0x64748b, accent: 0x1e293b, eye: 0xfb7185 }, // Smoky grey
  { coat: 0xfde68a, accent: 0x451a03, eye: 0x38bdf8 }  // Feisty siamese
];

function toVec3(v, fallback = null) {
  if (v instanceof THREE.Vector3) return v.clone();
  if (v && typeof v.x === 'number') {
    return new THREE.Vector3(v.x || 0, v.y || 0, v.z || 0);
  }
  return fallback ? fallback.clone() : new THREE.Vector3();
}

export class WeaponEffectManager {
  /**
   * @param {THREE.Scene} scene
   * @param {import('./audio.js').SoundEngine} audioEngine
   */
  constructor(scene, audioEngine) {
    this.scene = scene;
    this.audio = audioEngine || null;
    this.effects = [];
    this.targetAnimations = new Map();
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();
    this._tmpVecA = new THREE.Vector3();
    this._tmpVecB = new THREE.Vector3();

    // Shared reusable geometries (never disposed per-effect)
    this._sharedGeo = {
      box: this._markShared(new THREE.BoxGeometry(1, 1, 1)),
      sphere: this._markShared(new THREE.SphereGeometry(1, 14, 10)),
      sphereLow: this._markShared(new THREE.SphereGeometry(1, 8, 6)),
      cone: this._markShared(new THREE.ConeGeometry(1, 1, 6)),
      cylinder: this._markShared(new THREE.CylinderGeometry(1, 1, 1, 8, 1, false)),
      openCylinder: this._markShared(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true)),
      plane: this._markShared(new THREE.PlaneGeometry(1, 1)),
      torus: this._markShared(new THREE.TorusGeometry(1, 0.08, 10, 32)),
      torusThick: this._markShared(new THREE.TorusGeometry(1, 0.14, 10, 32)),
      confettiCard: this._markShared(new THREE.BoxGeometry(0.15, 0.09, 0.015))
    };
  }

  _markShared(geo) {
    geo.userData.shared = true;
    return geo;
  }

  /**
   * Triggers the 3D VFX (and matching sound unless options.skipAudio is true)
   * for any of the 5 guns:
   *   'shotgun' | 'explosion' | 'confetti' | 'show_yourself' | 'cat_revenge'
   *
   * @param {string} gunId
   * @param {THREE.Vector3} origin
   * @param {THREE.Vector3} hitPoint
   * @param {object|null} targetNpc
   * @param {object} options
   */
  triggerShot(gunId, origin, hitPoint, targetNpc = null, options = {}) {
    const start = toVec3(origin);
    const end = toVec3(hitPoint, start.clone().add(new THREE.Vector3(0, 0, -10)));
    const opts = options || {};

    switch (gunId) {
      case 'shotgun':
        this._triggerShotgun(start, end, targetNpc, opts);
        break;
      case 'explosion':
        this._triggerExplosion(start, end, targetNpc, opts);
        break;
      case 'ak47':
        this._triggerAK47(start, end, targetNpc, opts);
        break;
      case 'confetti':
        this._triggerConfetti(start, end, targetNpc, opts);
        break;
      case 'show_yourself':
        this._triggerShowYourself(start, end, targetNpc, opts);
        break;
      case 'gele_mannetje':
        this._triggerGeleMannetje(start, end, targetNpc, opts);
        break;
      case 'cat_revenge':
        this._triggerCatRevenge(start, end, targetNpc, opts);
        break;
      case 'oma_chi_gun':
        this._triggerOmaChiGun(start, end, targetNpc, opts);
        break;
      default:
        this._triggerShotgun(start, end, targetNpc, opts);
        break;
    }
  }

  /**
   * Advances all active weapon effects & target animations.
   * @param {number} dt Delta time in seconds
   */
  update(dt) {
    const step = Math.min(Math.max(Number.isFinite(dt) ? dt : 0, 0), 0.1);
    if (step <= 0) return;

    // Update active target NPC animations
    for (const [npc, anim] of this.targetAnimations.entries()) {
      const alive = anim.update(step);
      if (!alive) {
        if (anim.finish) anim.finish();
        this.targetAnimations.delete(npc);
      }
    }

    // Update visual effects and cleanly dispose expired ones
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      const alive = fx.update(step);
      if (!alive) {
        fx.dispose();
        this.effects.splice(i, 1);
      }
    }
  }

  /**
   * Removes and disposes all active effect meshes & resets target animations.
   */
  clear() {
    for (const anim of this.targetAnimations.values()) {
      if (anim.cancel) anim.cancel();
    }
    this.targetAnimations.clear();

    for (const fx of this.effects) {
      fx.dispose();
    }
    this.effects.length = 0;
  }

  // =========================================================================
  // INTERNAL HELPERS
  // =========================================================================

  _addEffect(root, updateFn, extraCleanup = null) {
    this.scene.add(root);
    const fx = {
      root,
      update: updateFn,
      dispose: () => {
        if (extraCleanup) extraCleanup();
        this.scene.remove(root);
        this._disposeObjectTree(root);
      }
    };
    this.effects.push(fx);
    return fx;
  }

  _disposeObjectTree(obj) {
    obj.traverse((child) => {
      if (child.isInstancedMesh && typeof child.dispose === 'function') {
        child.dispose();
      }
      if (child.geometry && !child.geometry.userData?.shared) {
        child.geometry.dispose();
      }
      if (child.material) {
        if (Array.isArray(child.material)) {
          for (const m of child.material) m.dispose();
        } else {
          child.material.dispose();
        }
      }
    });
  }

  _initInstancedAt(inst, count, pos, scale = 0.001) {
    const dummy = this._dummy;
    dummy.position.copy(pos);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    for (let i = 0; i < count; i++) {
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  _getRestY(targetNpc, fallbackY = 0) {
    if (!targetNpc) return fallbackY;
    if (typeof targetNpc.baseY === 'number') return targetNpc.baseY;
    if (typeof targetNpc._vfxBaseY === 'number') return targetNpc._vfxBaseY;
    const y = targetNpc.group ? targetNpc.group.position.y : fallbackY;
    targetNpc._vfxBaseY = y;
    return y;
  }

  _setTargetAnim(targetNpc, anim) {
    if (!targetNpc || !targetNpc.group) return;
    const prev = this.targetAnimations.get(targetNpc);
    if (prev && prev.cancel) {
      prev.cancel();
    }
    this.targetAnimations.set(targetNpc, anim);
  }

  /**
   * Temporarily tints emissive color on a target NPC's meshes and returns a restore fn.
   */
  _flashTargetEmissive(group, hexColor, intensity = 0.85) {
    const saved = [];
    if (!group) return () => {};
    group.traverse((child) => {
      if (child.isMesh && child.material && !Array.isArray(child.material)) {
        const mat = child.material;
        if (mat.emissive && typeof mat.emissive.getHex === 'function') {
          saved.push({
            mat,
            hex: mat.emissive.getHex(),
            intensity: typeof mat.emissiveIntensity === 'number' ? mat.emissiveIntensity : 1
          });
          mat.emissive.setHex(hexColor);
          if (typeof mat.emissiveIntensity === 'number') {
            mat.emissiveIntensity = intensity;
          }
        }
      }
    });
    let restored = false;
    return () => {
      if (restored) return;
      restored = true;
      for (const s of saved) {
        s.mat.emissive.setHex(s.hex);
        if (typeof s.mat.emissiveIntensity === 'number') {
          s.mat.emissiveIntensity = s.intensity;
        }
      }
    };
  }

  /**
   * Creates a glowing cylinder beam oriented from start to end.
   */
  _createBeamMesh(start, end, radius, color, opacity = 0.9) {
    const delta = this._tmpVecA.subVectors(end, start);
    const len = Math.max(0.05, delta.length());
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(this._sharedGeo.openCylinder, mat);
    mesh.scale.set(radius, len, radius);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    const dir = delta.clone().divideScalar(len);
    mesh.quaternion.setFromUnitVectors(UP, dir);
    return mesh;
  }

  /**
   * Creates a multi-plane starburst muzzle flash + optional dynamic PointLight.
   */
  _createMuzzleFlashGroup(origin, color, lightColor = color, scale = 1.0, lightIntensity = 6.0) {
    const group = new THREE.Group();
    group.position.copy(origin);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const core = new THREE.Mesh(this._sharedGeo.sphereLow, coreMat);
    core.scale.setScalar(0.11 * scale);
    group.add(core);

    const starMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 3; i++) {
      const plane = new THREE.Mesh(this._sharedGeo.plane, starMat);
      plane.scale.set(0.38 * scale, 0.12 * scale, 1);
      plane.rotation.z = (i * Math.PI) / 3;
      plane.rotation.y = (i * Math.PI) / 3;
      group.add(plane);
    }

    const light = new THREE.PointLight(lightColor, lightIntensity, 10 * scale);
    group.add(light);

    return { group, coreMat, starMat, light, baseIntensity: lightIntensity };
  }

  // =========================================================================
  // 1. SHOTGUN EFFECT
  // =========================================================================

  _triggerOmaChiGun(start, end, targetNpc, opts) {
    if (!opts.skipAudio) this.audio?.playOmaChiGun?.();

    const root = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.45 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const webMat = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.85 });

    const dir = new THREE.Vector3().subVectors(end, start);
    const totalDist = Math.max(1.0, dir.length());
    const flightDur = Math.min(0.42, Math.max(0.14, totalDist / 48));

    const spiders = [];
    for (let i = 0; i < 8; i++) {
      const sg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), darkMat);
      body.scale.set(1.0, 0.72, 1.3);
      sg.add(body);
      for (const ex of [-0.045, 0.045]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), redMat);
        eye.position.set(ex, 0.04, 0.14);
        sg.add(eye);
      }
      for (const side of [-1, 1]) {
        for (let l = 0; l < 4; l++) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.28, 5), darkMat);
          leg.position.set(side * 0.15, -0.02, -0.09 + l * 0.06);
          leg.rotation.z = side * -1.1;
          sg.add(leg);
        }
      }
      sg.position.copy(start);
      root.add(sg);

      const ang = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
      spiders.push({
        mesh: sg,
        offset: new THREE.Vector3((Math.random() - 0.5) * 0.55, (Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.55),
        skitterVx: Math.cos(ang) * (2.5 + Math.random() * 3.5),
        skitterVz: Math.sin(ang) * (2.5 + Math.random() * 3.5),
        vy: 2.5 + Math.random() * 3.0,
        spin: (Math.random() - 0.5) * 14
      });
    }

    const flash = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), webMat);
    flash.position.copy(start);
    root.add(flash);

    let elapsed = 0;
    const totalDur = flightDur + 1.65;
    this._addEffect(root, (dt) => {
      elapsed += dt;
      flash.visible = elapsed < 0.12;
      flash.scale.setScalar(1 + elapsed * 8);

      if (elapsed <= flightDur) {
        const u = Math.min(1, elapsed / flightDur);
        for (const sp of spiders) {
          sp.mesh.position.lerpVectors(start, end, u);
          sp.mesh.position.addScaledVector(sp.offset, Math.sin(u * Math.PI));
          sp.mesh.rotation.y += sp.spin * dt;
        }
      } else {
        for (const sp of spiders) {
          sp.vy -= 14 * dt;
          sp.mesh.position.x += sp.skitterVx * dt;
          sp.mesh.position.y = Math.max(0.14, sp.mesh.position.y + sp.vy * dt);
          sp.mesh.position.z += sp.skitterVz * dt;
          sp.mesh.rotation.y += sp.spin * dt;
        }
      }
      return elapsed < totalDur;
    });
  }

  _triggerShotgun(origin, hitPoint, targetNpc, options) {
    if (!options.skipAudio) this.audio?.playShotgun?.();

    const root = new THREE.Group();
    const shotVec = new THREE.Vector3().subVectors(hitPoint, origin);
    const dist = Math.max(0.5, shotVec.length());
    const dir = shotVec.clone().divideScalar(dist);

    // Build orthonormal basis for pellet spread
    const right = new THREE.Vector3().crossVectors(dir, UP);
    if (right.lengthSq() < 0.0001) right.set(1, 0, 0);
    else right.normalize();
    const up = new THREE.Vector3().crossVectors(right, dir).normalize();

    // Bright orange muzzle flash
    const muzzle = this._createMuzzleFlashGroup(origin, 0xff9922, 0xff8800, 1.15, 7.5);
    root.add(muzzle.group);

    // 6 fast golden tracer streaks from origin to spread impact points
    const tracers = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const spreadRadius = (0.08 + Math.random() * 0.24) * Math.min(1.6, dist * 0.12);
      const pelletEnd = hitPoint
        .clone()
        .addScaledVector(right, Math.cos(angle) * spreadRadius)
        .addScaledVector(up, Math.sin(angle) * spreadRadius);

      const pelletDir = new THREE.Vector3().subVectors(pelletEnd, origin);
      const pelletLen = Math.max(0.2, pelletDir.length());
      pelletDir.divideScalar(pelletLen);

      const streakLen = Math.min(pelletLen, 1.8 + Math.random() * 1.1);
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffe066 : 0xffaa22,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(this._sharedGeo.cylinder, mat);
      mesh.position.copy(origin);
      mesh.scale.set(0.016, 0.05, 0.016);
      mesh.quaternion.setFromUnitVectors(UP, pelletDir);
      root.add(mesh);

      tracers.push({
        mesh,
        mat,
        start: origin.clone(),
        end: pelletEnd,
        dir: pelletDir,
        len: pelletLen,
        streakLen,
        duration: 0.11 + Math.random() * 0.05
      });
    }

    // Impact flash ring at hitPoint
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffcc44,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const impactRing = new THREE.Mesh(this._sharedGeo.torus, ringMat);
    impactRing.position.copy(hitPoint);
    impactRing.lookAt(origin);
    impactRing.scale.setScalar(0.15);
    root.add(impactRing);

    // Impact sparks (14 glowing golden sparks)
    const sparkCount = 14;
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sparkInst = new THREE.InstancedMesh(this._sharedGeo.box, sparkMat, sparkCount);
    sparkInst.frustumCulled = false;
    const sparks = [];
    for (let i = 0; i < sparkCount; i++) {
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 6.5,
        1.2 + Math.random() * 4.5,
        (Math.random() - 0.5) * 6.5
      ).addScaledVector(dir, -1.8);
      sparks.push({
        pos: hitPoint.clone(),
        vel,
        life: 0.28 + Math.random() * 0.22,
        scale: 0.04 + Math.random() * 0.045
      });
      this._tmpColor.setHex(i % 2 === 0 ? 0xffe066 : 0xff7722);
      sparkInst.setColorAt(i, this._tmpColor);
    }
    if (sparkInst.instanceColor) sparkInst.instanceColor.needsUpdate = true;
    this._initInstancedAt(sparkInst, sparkCount, hitPoint);
    root.add(sparkInst);

    // Dust puffs (8 warm expanding dust spheres)
    const dustCount = 8;
    const dustMat = new THREE.MeshLambertMaterial({
      color: 0xd6cbb8,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });
    const dustInst = new THREE.InstancedMesh(this._sharedGeo.sphereLow, dustMat, dustCount);
    dustInst.frustumCulled = false;
    const dusts = [];
    for (let i = 0; i < dustCount; i++) {
      dusts.push({
        pos: hitPoint.clone().add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.35,
            (Math.random() - 0.5) * 0.35,
            (Math.random() - 0.5) * 0.35
          )
        ),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 1.9,
          0.6 + Math.random() * 1.2,
          (Math.random() - 0.5) * 1.9
        ).addScaledVector(dir, -0.7),
        baseScale: 0.14 + Math.random() * 0.14
      });
    }
    this._initInstancedAt(dustInst, dustCount, hitPoint);
    root.add(dustInst);

    // Target stagger flash & knockback recoil
    if (targetNpc && targetNpc.group) {
      targetNpc.setHitState?.('stagger');
      const grp = targetNpc.group;
      const restY = this._getRestY(targetNpc, grp.position.y);
      const startPos = grp.position.clone();
      const pushDir = new THREE.Vector3(dir.x, 0, dir.z);
      if (pushDir.lengthSq() < 0.001) pushDir.set(0, 0, 1);
      else pushDir.normalize();
      const restoreFlash = this._flashTargetEmissive(grp, 0xffaa44, 0.9);

      let elapsed = 0;
      const staggerDur = 0.44;
      this._setTargetAnim(targetNpc, {
        update: (dt) => {
          elapsed += dt;
          const t = Math.min(1, elapsed / staggerDur);
          if (elapsed > 0.13) restoreFlash();

          // Punchy pushback ease-out + subtle recoil rock
          const pushCurve = Math.sin(t * Math.PI * 0.5);
          grp.position.x = startPos.x + pushDir.x * 0.55 * pushCurve;
          grp.position.z = startPos.z + pushDir.z * 0.55 * pushCurve;
          grp.position.y = restY + Math.sin(t * Math.PI) * 0.12;
          grp.rotation.x = -Math.sin(t * Math.PI) * 0.32;
          grp.rotation.z = Math.sin(elapsed * 42) * (1 - t) * 0.16;
          return t < 1;
        },
        finish: () => {
          restoreFlash();
          grp.position.y = restY;
          grp.rotation.x = 0;
          grp.rotation.z = 0;
        },
        cancel: () => {
          restoreFlash();
          grp.position.y = restY;
          grp.rotation.x = 0;
          grp.rotation.z = 0;
        }
      });
    }

    let time = 0;
    const maxTime = 0.58;
    const dummy = this._dummy;

    this._addEffect(root, (dt) => {
      time += dt;

      // Muzzle flash fade
      const mFrac = Math.max(0, 1 - time / 0.11);
      muzzle.group.visible = mFrac > 0;
      muzzle.coreMat.opacity = mFrac;
      muzzle.starMat.opacity = mFrac * 0.9;
      muzzle.group.rotation.z += dt * 18;
      muzzle.light.intensity = muzzle.baseIntensity * mFrac;

      // Fast golden tracers
      for (const tr of tracers) {
        const tf = Math.min(1, time / tr.duration);
        if (time > tr.duration + 0.06) {
          tr.mesh.visible = false;
        } else {
          const headDist = tf * tr.len;
          const tailDist = Math.max(0, headDist - tr.streakLen);
          const segLen = Math.max(0.05, headDist - tailDist);
          const midDist = (headDist + tailDist) * 0.5;
          tr.mesh.position.copy(tr.start).addScaledVector(tr.dir, midDist);
          tr.mesh.scale.set(0.018, segLen, 0.018);
          tr.mat.opacity = Math.max(0, 1 - Math.max(0, (time - tr.duration * 0.65) / 0.09));
        }
      }

      // Impact ring
      const rFrac = Math.min(1, time / 0.18);
      impactRing.visible = rFrac < 1;
      impactRing.scale.setScalar(0.15 + rFrac * 0.72);
      ringMat.opacity = (1 - rFrac) * 0.9;

      // Sparks
      for (let i = 0; i < sparkCount; i++) {
        const s = sparks[i];
        const sf = Math.min(1, time / s.life);
        s.vel.y -= 13 * dt;
        s.pos.addScaledVector(s.vel, dt);
        const sc = s.scale * Math.max(0.001, 1 - sf);
        dummy.position.copy(s.pos);
        dummy.rotation.set(time * 9 + i, time * 7, i);
        dummy.scale.set(sc * 0.45, sc * 2.2, sc * 0.45);
        dummy.updateMatrix();
        sparkInst.setMatrixAt(i, dummy.matrix);
      }
      sparkInst.instanceMatrix.needsUpdate = true;
      sparkMat.opacity = Math.max(0, 1 - time / 0.48);

      // Dust puffs
      const dFrac = Math.min(1, time / 0.54);
      for (let i = 0; i < dustCount; i++) {
        const d = dusts[i];
        d.vel.multiplyScalar(Math.max(0, 1 - dt * 3.5));
        d.pos.addScaledVector(d.vel, dt);
        const sc = d.baseScale * (1 + dFrac * 2.2);
        dummy.position.copy(d.pos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        dustInst.setMatrixAt(i, dummy.matrix);
      }
      dustInst.instanceMatrix.needsUpdate = true;
      dustMat.opacity = 0.65 * (1 - dFrac);

      return time < maxTime;
    });
  }

  // =========================================================================
  // 2. EXPLOSION GUN EFFECT
  // =========================================================================

  _triggerExplosion(origin, hitPoint, targetNpc, options) {
    if (!options.skipAudio) this.audio?.playExplosion?.();

    const root = new THREE.Group();
    const shotVec = new THREE.Vector3().subVectors(hitPoint, origin);
    const dist = Math.max(0.5, shotVec.length());
    const dir = shotVec.clone().divideScalar(dist);
    const groundY = this._getRestY(targetNpc, Math.max(0, hitPoint.y - 1.0));

    // Fiery muzzle flare + rocket beam trail from origin to hitPoint
    const muzzle = this._createMuzzleFlashGroup(origin, 0xff5500, 0xff6600, 1.4, 9.0);
    root.add(muzzle.group);

    const beamOuter = this._createBeamMesh(origin, hitPoint, 0.14, 0xff5500, 0.85);
    const beamCore = this._createBeamMesh(origin, hitPoint, 0.055, 0xfff59d, 0.95);
    root.add(beamOuter, beamCore);

    // Fast fiery rocket mesh zipping down the beam (0.0 -> 0.09s)
    const rocketGroup = new THREE.Group();
    const rocketMat = new THREE.MeshBasicMaterial({ color: 0xffdd44 });
    const rocketNose = new THREE.Mesh(this._sharedGeo.cone, rocketMat);
    rocketNose.scale.set(0.11, 0.36, 0.11);
    rocketGroup.add(rocketNose);
    rocketGroup.quaternion.setFromUnitVectors(UP, dir);
    rocketGroup.position.copy(origin);
    root.add(rocketGroup);

    // HUGE expanding fiery orange/yellow explosion sphere + cartoon fireball lobes
    const blastGroup = new THREE.Group();
    blastGroup.position.copy(hitPoint);
    blastGroup.visible = false;
    root.add(blastGroup);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfff7b2,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const coreSphere = new THREE.Mesh(this._sharedGeo.sphere, coreMat);
    blastGroup.add(coreSphere);

    const fireMat = new THREE.MeshBasicMaterial({
      color: 0xff5500,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const fireSphere = new THREE.Mesh(this._sharedGeo.sphere, fireMat);
    blastGroup.add(fireSphere);

    // 6 secondary cartoon billowing fireball lobes
    const lobes = [];
    for (let i = 0; i < 6; i++) {
      const lMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff7700 : 0xffaa00,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const lobe = new THREE.Mesh(this._sharedGeo.sphere, lMat);
      const a = (i / 6) * Math.PI * 2;
      const offset = new THREE.Vector3(Math.cos(a) * 0.9, (i % 3 - 1) * 0.55, Math.sin(a) * 0.9);
      blastGroup.add(lobe);
      lobes.push({ mesh: lobe, mat: lMat, offset });
    }

    const blastLight = new THREE.PointLight(0xff6600, 16, 24);
    blastGroup.add(blastLight);

    // White shockwave torus ring (+ secondary tilted golden ring)
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const shockRing = new THREE.Mesh(this._sharedGeo.torusThick, shockMat);
    shockRing.rotation.x = Math.PI * 0.5;
    blastGroup.add(shockRing);

    const shockMat2 = new THREE.MeshBasicMaterial({
      color: 0xffdd77,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const shockRing2 = new THREE.Mesh(this._sharedGeo.torus, shockMat2);
    shockRing2.rotation.set(Math.PI * 0.32, Math.PI * 0.25, 0);
    blastGroup.add(shockRing2);

    // 50 flying glowing ember & dark smoke 3D cubes (30 embers + 20 smoke = 50!)
    const emberCount = 30;
    const smokeCount = 20;

    const emberMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const emberInst = new THREE.InstancedMesh(this._sharedGeo.box, emberMat, emberCount);
    emberInst.frustumCulled = false;
    emberInst.visible = false;
    const embers = [];
    const emberPalette = [0xfff066, 0xff9900, 0xff4400, 0xffcc22];
    for (let i = 0; i < emberCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.72;
      const speed = 5.5 + Math.random() * 8.5;
      embers.push({
        pos: hitPoint.clone(),
        vel: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          2.8 + Math.cos(phi) * speed * 0.9,
          Math.sin(phi) * Math.sin(theta) * speed
        ),
        rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14
        ),
        scale: 0.09 + Math.random() * 0.14
      });
      this._tmpColor.setHex(emberPalette[i % emberPalette.length]);
      emberInst.setColorAt(i, this._tmpColor);
    }
    if (emberInst.instanceColor) emberInst.instanceColor.needsUpdate = true;
    this._initInstancedAt(emberInst, emberCount, hitPoint);
    root.add(emberInst);

    const smokeMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    const smokeInst = new THREE.InstancedMesh(this._sharedGeo.box, smokeMat, smokeCount);
    smokeInst.frustumCulled = false;
    smokeInst.visible = false;
    const smokes = [];
    const smokePalette = [0x1f1f23, 0x333338, 0x4b4b52, 0x2a1c17];
    for (let i = 0; i < smokeCount; i++) {
      const a = (i / smokeCount) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 3.8;
      smokes.push({
        pos: hitPoint.clone().add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.8,
            (Math.random() - 0.5) * 0.6,
            (Math.random() - 0.5) * 0.8
          )
        ),
        vel: new THREE.Vector3(
          Math.cos(a) * spd,
          2.2 + Math.random() * 3.6,
          Math.sin(a) * spd
        ),
        rot: new THREE.Vector3(Math.random() * 3, Math.random() * 3, Math.random() * 3),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 4
        ),
        baseScale: 0.28 + Math.random() * 0.32
      });
      this._tmpColor.setHex(smokePalette[i % smokePalette.length]);
      smokeInst.setColorAt(i, this._tmpColor);
    }
    if (smokeInst.instanceColor) smokeInst.instanceColor.needsUpdate = true;
    this._initInstancedAt(smokeInst, smokeCount, hitPoint);
    root.add(smokeInst);

    // Blast targetNpc spinning upward & backward dramatically!
    if (targetNpc && targetNpc.group) {
      targetNpc.setHitState?.('exploded');
      const grp = targetNpc.group;
      const restY = this._getRestY(targetNpc, grp.position.y);
      const startPos = grp.position.clone();
      const baseYaw = grp.rotation.y;
      const horizDir = new THREE.Vector3(dir.x, 0, dir.z);
      if (horizDir.lengthSq() < 0.001) horizDir.set(0, 0, -1);
      else horizDir.normalize();
      const restoreFlash = this._flashTargetEmissive(grp, 0xff6600, 1.0);

      let elapsed = 0;
      const flyDur = 1.15;
      const recoverDur = 0.4;
      const totalDur = flyDur + recoverDur;
      const throwDist = 3.5;
      const peakHeight = 3.7;

      this._setTargetAnim(targetNpc, {
        update: (dt) => {
          elapsed += dt;
          if (elapsed > 0.32) restoreFlash();

          if (elapsed <= flyDur) {
            const t = elapsed / flyDur;
            // High dramatic cartoon arc + secondary small bounce at landing
            let arcY;
            if (t < 0.82) {
              const u = t / 0.82;
              arcY = 4 * peakHeight * u * (1 - u);
            } else {
              const b = (t - 0.82) / 0.18;
              arcY = 4 * 0.55 * b * (1 - b);
            }
            grp.position.x = startPos.x + horizDir.x * throwDist * Math.min(1, t * 1.06);
            grp.position.z = startPos.z + horizDir.z * throwDist * Math.min(1, t * 1.06);
            grp.position.y = restY + arcY;

            // Wild spinning somersaults
            grp.rotation.x = t * Math.PI * 5.2;
            grp.rotation.y = baseYaw + t * Math.PI * 6.5;
            grp.rotation.z = t * Math.PI * 3.8;
          } else {
            // Smoothly spring upright
            const r = Math.min(1, (elapsed - flyDur) / recoverDur);
            const ease = 1 - Math.pow(1 - r, 3);
            grp.position.y = restY;
            grp.rotation.x *= (1 - ease);
            grp.rotation.z *= (1 - ease);
          }
          return elapsed < totalDur;
        },
        finish: () => {
          restoreFlash();
          grp.position.y = restY;
          grp.rotation.x = 0;
          grp.rotation.z = 0;
        },
        cancel: () => {
          restoreFlash();
          grp.position.y = restY;
          grp.rotation.x = 0;
          grp.rotation.z = 0;
        }
      });
    }

    let time = 0;
    const rocketDur = 0.085;
    const maxTime = 1.75;
    const dummy = this._dummy;

    this._addEffect(root, (dt) => {
      time += dt;

      // Muzzle flare fade
      const mFrac = Math.max(0, 1 - time / 0.14);
      muzzle.group.visible = mFrac > 0;
      muzzle.coreMat.opacity = mFrac;
      muzzle.starMat.opacity = mFrac * 0.9;
      muzzle.light.intensity = muzzle.baseIntensity * mFrac;

      // Rocket travel & fiery beam trail
      if (time < rocketDur) {
        const rf = time / rocketDur;
        rocketGroup.visible = true;
        rocketGroup.position.lerpVectors(origin, hitPoint, rf);
        blastGroup.visible = false;
        emberInst.visible = false;
        smokeInst.visible = false;
      } else {
        rocketGroup.visible = false;
        blastGroup.visible = true;
        emberInst.visible = true;
        smokeInst.visible = true;
      }

      const beamFade = Math.max(0, 1 - time / 0.38);
      beamOuter.visible = beamFade > 0;
      beamCore.visible = beamFade > 0;
      beamOuter.material.opacity = beamFade * 0.85;
      beamCore.material.opacity = beamFade * 0.95;

      const bt = Math.max(0, time - rocketDur);
      if (bt > 0) {
        // Core plasma sphere
        const cFrac = Math.min(1, bt / 0.42);
        coreSphere.scale.setScalar(0.35 + Math.pow(cFrac, 0.55) * 2.45);
        coreMat.opacity = Math.max(0, 1 - cFrac);

        // Main orange fireball sphere
        const fFrac = Math.min(1, bt / 0.82);
        fireSphere.scale.setScalar(0.45 + Math.pow(fFrac, 0.48) * 3.85);
        fireMat.opacity = Math.max(0, 0.92 * (1 - fFrac * fFrac));
        fireMat.color.setHex(fFrac < 0.4 ? 0xff6600 : 0xcc2200);

        // Cartoon fireball sub-lobes
        for (let i = 0; i < lobes.length; i++) {
          const lb = lobes[i];
          const spread = 0.6 + Math.pow(fFrac, 0.6) * 2.2;
          lb.mesh.position.copy(lb.offset).multiplyScalar(spread);
          lb.mesh.scale.setScalar(0.35 + Math.pow(fFrac, 0.5) * 1.9);
          lb.mat.opacity = Math.max(0, 0.82 * (1 - fFrac));
        }

        // Dynamic explosion light
        blastLight.intensity = 16 * Math.max(0, 1 - bt / 0.72);

        // Expanding white shockwave torus rings
        const sFrac = Math.min(1, bt / 0.65);
        shockRing.visible = sFrac < 1;
        shockRing.scale.setScalar(0.4 + Math.pow(sFrac, 0.62) * 7.2);
        shockMat.opacity = Math.max(0, 0.95 * (1 - sFrac));

        const sFrac2 = Math.min(1, bt / 0.52);
        shockRing2.visible = sFrac2 < 1;
        shockRing2.scale.setScalar(0.3 + Math.pow(sFrac2, 0.6) * 5.2);
        shockRing2.rotation.z += dt * 3.2;
        shockMat2.opacity = Math.max(0, 0.8 * (1 - sFrac2));

        // 30 glowing flying ember cubes
        const eFade = Math.max(0, 1 - bt / 1.45);
        for (let i = 0; i < emberCount; i++) {
          const e = embers[i];
          e.vel.y -= 16.5 * dt;
          e.vel.multiplyScalar(Math.max(0, 1 - dt * 0.55));
          e.pos.addScaledVector(e.vel, dt);
          if (e.pos.y < groundY + 0.06) {
            e.pos.y = groundY + 0.06;
            e.vel.y = Math.abs(e.vel.y) * 0.42;
            e.vel.x *= 0.75;
            e.vel.z *= 0.75;
          }
          e.rot.addScaledVector(e.rotVel, dt);
          const sc = e.scale * Math.max(0.001, eFade);
          dummy.position.copy(e.pos);
          dummy.rotation.set(e.rot.x, e.rot.y, e.rot.z);
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          emberInst.setMatrixAt(i, dummy.matrix);
        }
        emberInst.instanceMatrix.needsUpdate = true;
        emberMat.opacity = eFade;

        // 20 rising billowing dark smoke cubes
        const smFrac = Math.min(1, bt / 1.62);
        for (let i = 0; i < smokeCount; i++) {
          const sm = smokes[i];
          sm.vel.x *= Math.max(0, 1 - dt * 1.4);
          sm.vel.z *= Math.max(0, 1 - dt * 1.4);
          sm.vel.y += 1.4 * dt; // buoyant rise
          sm.pos.addScaledVector(sm.vel, dt);
          sm.rot.addScaledVector(sm.rotVel, dt);
          const sc = sm.baseScale * (0.8 + smFrac * 2.3);
          dummy.position.copy(sm.pos);
          dummy.rotation.set(sm.rot.x, sm.rot.y, sm.rot.z);
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          smokeInst.setMatrixAt(i, dummy.matrix);
        }
        smokeInst.instanceMatrix.needsUpdate = true;
        smokeMat.opacity = 0.78 * (1 - smFrac);
      }

      return time < maxTime;
    });
  }

  // =========================================================================
  // 3. CONFETTI GUN EFFECT (110 confetti cards + rising balloons + Happy Birthday!)
  // =========================================================================

  _triggerConfetti(origin, hitPoint, targetNpc, options) {
    // Festive party popper + unmistakable Happy Birthday song!
    if (!options.skipAudio) this.audio?.playConfetti?.();

    const root = new THREE.Group();
    const groundY = this._getRestY(targetNpc, Math.max(0, hitPoint.y - 1.0));

    // Party popper muzzle flash
    const muzzle = this._createMuzzleFlashGroup(origin, 0xec4899, 0xfacc15, 1.1, 6.0);
    root.add(muzzle.group);

    // Colorful 3-strand party stream from origin to hitPoint
    const streamColors = [0xec4899, 0xfacc15, 0x22d3ee];
    const streams = [];
    for (let i = 0; i < 3; i++) {
      const offset = new THREE.Vector3(
        Math.cos((i * Math.PI * 2) / 3) * 0.08,
        Math.sin((i * Math.PI * 2) / 3) * 0.08,
        0
      );
      const beam = this._createBeamMesh(
        origin.clone().add(offset),
        hitPoint.clone().addScaledVector(offset, 1.8),
        0.045,
        streamColors[i],
        0.88
      );
      root.add(beam);
      streams.push(beam);
    }

    // Bright festive burst flash sphere at hitPoint
    const popMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const popSphere = new THREE.Mesh(this._sharedGeo.sphere, popMat);
    popSphere.position.copy(hitPoint);
    root.add(popSphere);

    // 110 bright multi-colored spinning 3D confetti cards
    const confettiCount = 110;
    const confettiMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.15,
      emissive: 0x222222,
      emissiveIntensity: 0.35
    });
    const confettiInst = new THREE.InstancedMesh(
      this._sharedGeo.confettiCard,
      confettiMat,
      confettiCount
    );
    confettiInst.frustumCulled = false;

    const cards = [];
    for (let i = 0; i < confettiCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const horizSpeed = 1.2 + Math.random() * 5.2;
      cards.push({
        pos: hitPoint.clone().add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 0.35,
            (Math.random() - 0.5) * 0.35,
            (Math.random() - 0.5) * 0.35
          )
        ),
        vel: new THREE.Vector3(
          Math.cos(angle) * horizSpeed,
          3.4 + Math.random() * 5.6,
          Math.sin(angle) * horizSpeed
        ),
        rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14
        ),
        flutterPhase: Math.random() * Math.PI * 2,
        flutterSpeed: 3.5 + Math.random() * 3.5,
        scale: 0.8 + Math.random() * 0.75
      });
      this._tmpColor.setHex(CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
      confettiInst.setColorAt(i, this._tmpColor);
    }
    if (confettiInst.instanceColor) confettiInst.instanceColor.needsUpdate = true;
    this._initInstancedAt(confettiInst, confettiCount, hitPoint);
    root.add(confettiInst);

    // 9 rising colorful glossy 3D party balloons from hitPoint
    const balloonColors = [
      0xff2e93, 0xfacc15, 0x22d3ee, 0x4ade80, 0xa855f7,
      0xfb923c, 0xf43f5e, 0x38bdf8, 0xfde047
    ];
    const balloons = [];
    for (let i = 0; i < balloonColors.length; i++) {
      const bGroup = new THREE.Group();
      const col = balloonColors[i];

      const bodyMat = new THREE.MeshStandardMaterial({
        color: col,
        roughness: 0.22,
        metalness: 0.08,
        emissive: col,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.96
      });
      const body = new THREE.Mesh(this._sharedGeo.sphere, bodyMat);
      body.scale.set(0.24, 0.29, 0.24);
      bGroup.add(body);

      const knot = new THREE.Mesh(this._sharedGeo.cone, bodyMat);
      knot.scale.set(0.055, 0.07, 0.055);
      knot.position.y = -0.3;
      bGroup.add(knot);

      const stringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.75
      });
      const str = new THREE.Mesh(this._sharedGeo.cylinder, stringMat);
      str.scale.set(0.008, 0.62, 0.008);
      str.position.y = -0.63;
      bGroup.add(str);

      const a = (i / balloonColors.length) * Math.PI * 2;
      const startPos = hitPoint.clone().add(
        new THREE.Vector3(Math.cos(a) * 0.45, 0.1 + (i % 3) * 0.18, Math.sin(a) * 0.45)
      );
      bGroup.position.copy(startPos);
      bGroup.scale.setScalar(0.05);
      root.add(bGroup);

      balloons.push({
        group: bGroup,
        bodyMat,
        stringMat,
        baseX: startPos.x,
        baseZ: startPos.z,
        driftX: Math.cos(a) * (0.45 + Math.random() * 0.65),
        driftZ: Math.sin(a) * (0.45 + Math.random() * 0.65),
        riseSpeed: 1.55 + Math.random() * 1.15,
        swayPhase: Math.random() * Math.PI * 2,
        targetScale: 0.85 + Math.random() * 0.35
      });
    }

    // Spins target joyfully with celebratory hops!
    if (targetNpc && targetNpc.group) {
      targetNpc.setHitState?.('confetti');
      const grp = targetNpc.group;
      const restY = this._getRestY(targetNpc, grp.position.y);
      const baseYaw = grp.rotation.y;
      const restoreFlash = this._flashTargetEmissive(grp, 0xfacc15, 0.45);

      let elapsed = 0;
      const spinDur = 2.4;
      this._setTargetAnim(targetNpc, {
        update: (dt) => {
          elapsed += dt;
          if (elapsed > 0.25) restoreFlash();
          const t = Math.min(1, elapsed / spinDur);
          const easeOut = 1 - Math.pow(1 - t, 2.2);
          grp.rotation.y = baseYaw + easeOut * Math.PI * 8; // 4 full joyful twirls
          grp.position.y = restY + Math.abs(Math.sin(t * Math.PI * 5)) * 0.52 * (1 - t * 0.35);
          grp.rotation.z = Math.sin(t * Math.PI * 10) * 0.14 * (1 - t);
          grp.rotation.x = 0;
          return t < 1;
        },
        finish: () => {
          restoreFlash();
          grp.position.y = restY;
          grp.rotation.x = 0;
          grp.rotation.z = 0;
        },
        cancel: () => {
          restoreFlash();
          grp.position.y = restY;
          grp.rotation.x = 0;
          grp.rotation.z = 0;
        }
      });
    }

    let time = 0;
    const maxTime = 4.3;
    const dummy = this._dummy;

    this._addEffect(root, (dt) => {
      time += dt;

      // Muzzle pop
      const mFrac = Math.max(0, 1 - time / 0.12);
      muzzle.group.visible = mFrac > 0;
      muzzle.coreMat.opacity = mFrac;
      muzzle.starMat.opacity = mFrac * 0.9;
      muzzle.light.intensity = muzzle.baseIntensity * mFrac;

      // Party streams fade
      const sFade = Math.max(0, 1 - time / 0.34);
      for (const st of streams) {
        st.visible = sFade > 0;
        st.material.opacity = sFade * 0.88;
      }

      // HitPoint party pop glow
      const pFrac = Math.min(1, time / 0.32);
      popSphere.visible = pFrac < 1;
      popSphere.scale.setScalar(0.2 + pFrac * 1.9);
      popMat.opacity = 0.85 * (1 - pFrac);

      // 110 spinning fluttering 3D confetti cards
      const shrinkFactor = time > 3.2 ? Math.max(0.001, 1 - (time - 3.2) / 0.9) : 1;
      for (let i = 0; i < confettiCount; i++) {
        const c = cards[i];
        // Air drag & gentle confetti gravity
        c.vel.x *= Math.max(0, 1 - dt * 1.85);
        c.vel.z *= Math.max(0, 1 - dt * 1.85);
        c.vel.y = Math.max(-1.65, c.vel.y - 7.8 * dt);

        c.pos.x += (c.vel.x + Math.sin(time * c.flutterSpeed + c.flutterPhase) * 0.85) * dt;
        c.pos.y += c.vel.y * dt;
        c.pos.z += (c.vel.z + Math.cos(time * c.flutterSpeed * 0.85 + c.flutterPhase) * 0.85) * dt;

        if (c.pos.y <= groundY + 0.025) {
          c.pos.y = groundY + 0.025;
          c.vel.set(0, 0, 0);
        } else {
          c.rot.addScaledVector(c.rotVel, dt);
        }

        dummy.position.copy(c.pos);
        dummy.rotation.set(c.rot.x, c.rot.y, c.rot.z);
        dummy.scale.setScalar(c.scale * shrinkFactor);
        dummy.updateMatrix();
        confettiInst.setMatrixAt(i, dummy.matrix);
      }
      confettiInst.instanceMatrix.needsUpdate = true;

      // 9 rising colorful balloons
      const bFade = time > 3.4 ? Math.max(0, 1 - (time - 3.4) / 0.85) : 1;
      for (const b of balloons) {
        const inflate = Math.min(1, time / 0.24);
        const popScale = b.targetScale * (0.1 + 0.9 * inflate) * (0.25 + 0.75 * bFade);
        b.group.scale.setScalar(Math.max(0.001, popScale));
        b.group.position.x = b.baseX + b.driftX * time + Math.sin(time * 2.4 + b.swayPhase) * 0.24;
        b.group.position.z = b.baseZ + b.driftZ * time + Math.cos(time * 2.1 + b.swayPhase) * 0.24;
        b.group.position.y += b.riseSpeed * dt;
        b.group.rotation.z = Math.sin(time * 2.6 + b.swayPhase) * 0.14;
        b.bodyMat.opacity = 0.96 * bFade;
        b.stringMat.opacity = 0.75 * bFade;
      }

      return time < maxTime;
    });
  }

  // =========================================================================
  // 4. SHOW-UR-SELF GUN EFFECT (Occult Spider Transformation!)
  // =========================================================================

  _triggerShowYourself(origin, hitPoint, targetNpc, options) {
    if (!options.skipAudio) this.audio?.playSpiderTransform?.();

    // Immediately burst spider legs out of Oma Chi!
    if (targetNpc) {
      targetNpc.setSpiderMode?.(true);
      targetNpc.setHitState?.('spider');
    }

    const root = new THREE.Group();
    const targetAnchor = targetNpc && targetNpc.group
      ? targetNpc.group.position.clone()
      : hitPoint.clone();
    const groundY = this._getRestY(targetNpc, Math.max(0, hitPoint.y - 1.0));

    // Occult muzzle flash
    const muzzle = this._createMuzzleFlashGroup(origin, 0x9333ea, 0xdc2626, 1.25, 8.0);
    root.add(muzzle.group);

    // Crackling dark-purple & crimson magic beam
    const outerBeam = this._createBeamMesh(origin, hitPoint, 0.13, 0x7c3aed, 0.85);
    const innerBeam = this._createBeamMesh(origin, hitPoint, 0.05, 0xdc2626, 0.95);
    root.add(outerBeam, innerBeam);

    // 2 jagged crackling lightning arcs along the beam
    const arcSegments = 14;
    const arcs = [];
    const arcColors = [0xe879f9, 0xff1e42];
    for (let a = 0; a < 2; a++) {
      const positions = new Float32Array((arcSegments + 1) * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: arcColors[a],
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending
      });
      const line = new THREE.Line(geo, mat);
      root.add(line);
      arcs.push({ line, geo, mat, positions });
    }

    const updateLightningArcs = (endPt, intensity) => {
      for (let a = 0; a < arcs.length; a++) {
        const posArr = arcs[a].positions;
        for (let i = 0; i <= arcSegments; i++) {
          const frac = i / arcSegments;
          const jitter = i === 0 || i === arcSegments ? 0 : Math.sin(frac * Math.PI) * 0.34 * intensity;
          posArr[i * 3] = THREE.MathUtils.lerp(origin.x, endPt.x, frac) + (Math.random() - 0.5) * jitter;
          posArr[i * 3 + 1] = THREE.MathUtils.lerp(origin.y, endPt.y, frac) + (Math.random() - 0.5) * jitter;
          posArr[i * 3 + 2] = THREE.MathUtils.lerp(origin.z, endPt.z, frac) + (Math.random() - 0.5) * jitter;
        }
        arcs[a].geo.attributes.position.needsUpdate = true;
      }
    };
    updateLightningArcs(hitPoint, 1.0);

    // Occult magic glow light at target
    const occultLight = new THREE.PointLight(0x9333ea, 12, 16);
    occultLight.position.set(targetAnchor.x, groundY + 1.2, targetAnchor.z);
    root.add(occultLight);

    // Ground crimson occult sigil ring
    const sigilMat = new THREE.MeshBasicMaterial({
      color: 0xdc2626,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sigilRing = new THREE.Mesh(this._sharedGeo.torus, sigilMat);
    sigilRing.rotation.x = Math.PI * 0.5;
    sigilRing.position.set(targetAnchor.x, groundY + 0.05, targetAnchor.z);
    sigilRing.scale.setScalar(1.35);
    root.add(sigilRing);

    // 5 pulsing occult energy rings rising around target
    const rings = [];
    for (let i = 0; i < 5; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x9333ea : 0xdc2626,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const rMesh = new THREE.Mesh(this._sharedGeo.torus, rMat);
      rMesh.rotation.x = Math.PI * 0.5;
      rMesh.visible = false;
      root.add(rMesh);
      rings.push({
        mesh: rMesh,
        mat: rMat,
        delay: i * 0.16,
        life: 1.15,
        baseRadius: 0.72 + (i % 2) * 0.25
      });
    }

    // 32 swirling dark-purple & crimson smoke puffs bursting around target
    const smokeCount = 32;
    const smokeMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    const smokeInst = new THREE.InstancedMesh(this._sharedGeo.sphereLow, smokeMat, smokeCount);
    smokeInst.frustumCulled = false;
    const smokeColors = [0x3b0764, 0x581c87, 0x7e22ce, 0x7f1d1d, 0x1e1b4b];
    const smokes = [];
    for (let i = 0; i < smokeCount; i++) {
      const a = (i / smokeCount) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 1.5 + Math.random() * 3.1;
      smokes.push({
        pos: new THREE.Vector3(
          targetAnchor.x + Math.cos(a) * 0.3,
          groundY + 0.35 + Math.random() * 1.35,
          targetAnchor.z + Math.sin(a) * 0.3
        ),
        vel: new THREE.Vector3(Math.cos(a) * spd, 0.9 + Math.random() * 2.1, Math.sin(a) * spd),
        baseScale: 0.22 + Math.random() * 0.26,
        swirl: (i % 2 === 0 ? 1 : -1) * (1.8 + Math.random() * 1.6)
      });
      this._tmpColor.setHex(smokeColors[i % smokeColors.length]);
      smokeInst.setColorAt(i, this._tmpColor);
    }
    if (smokeInst.instanceColor) smokeInst.instanceColor.needsUpdate = true;
    this._initInstancedAt(smokeInst, smokeCount, targetAnchor);
    root.add(smokeInst);

    // 18 glowing crimson/magenta energy motes spiraling upward
    const moteCount = 18;
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const moteInst = new THREE.InstancedMesh(this._sharedGeo.box, moteMat, moteCount);
    moteInst.frustumCulled = false;
    const motes = [];
    for (let i = 0; i < moteCount; i++) {
      motes.push({
        angle: (i / moteCount) * Math.PI * 2,
        radius: 0.65 + Math.random() * 0.9,
        height: Math.random() * 0.6,
        riseSpeed: 1.4 + Math.random() * 1.6,
        orbitSpeed: 4.0 + Math.random() * 3.2
      });
      this._tmpColor.setHex(i % 2 === 0 ? 0xe879f9 : 0xff2244);
      moteInst.setColorAt(i, this._tmpColor);
    }
    if (moteInst.instanceColor) moteInst.instanceColor.needsUpdate = true;
    this._initInstancedAt(moteInst, moteCount, targetAnchor);
    root.add(moteInst);

    // Wild spider-scuttle animation on targetNpc!
    if (targetNpc && targetNpc.group) {
      const grp = targetNpc.group;
      const restY = this._getRestY(targetNpc, grp.position.y);
      const startPos = grp.position.clone();
      const baseYaw = grp.rotation.y;
      const restoreFlash = this._flashTargetEmissive(grp, 0x9333ea, 0.95);

      let elapsed = 0;
      const scuttleDur = 2.15;
      this._setTargetAnim(targetNpc, {
        update: (dt) => {
          elapsed += dt;
          if (elapsed > 0.45) restoreFlash();
          const t = Math.min(1, elapsed / scuttleDur);
          const env = Math.sin(t * Math.PI); // ramp in and out smoothly

          // Frantic erratic spider-scuttle zig-zag + twitching crouch
          const scuttleX = Math.sin(elapsed * 11.5) * 0.95 * env;
          const scuttleZ = Math.cos(elapsed * 8.7) * 0.72 * env;
          grp.position.x = startPos.x + scuttleX;
          grp.position.z = startPos.z + scuttleZ;
          grp.position.y = restY + Math.abs(Math.sin(elapsed * 26)) * 0.22 * env;
          grp.rotation.y = baseYaw + Math.sin(elapsed * 15) * 1.15 * env;
          grp.rotation.x = 0.22 * env + Math.sin(elapsed * 34) * 0.09 * env;
          grp.rotation.z = Math.cos(elapsed * 31) * 0.16 * env;
          return t < 1;
        },
        finish: () => {
          restoreFlash();
          grp.position.y = restY;
          grp.rotation.x = 0;
          grp.rotation.z = 0;
        },
        cancel: () => {
          restoreFlash();
          grp.position.y = restY;
          grp.rotation.x = 0;
          grp.rotation.z = 0;
        }
      });
    }

    let time = 0;
    const maxTime = 2.35;
    const dummy = this._dummy;

    this._addEffect(root, (dt) => {
      time += dt;

      // Track target center dynamically as she scuttles!
      const liveCenter = targetNpc && targetNpc.group
        ? targetNpc.group.position
        : targetAnchor;

      // Muzzle fade
      const mFrac = Math.max(0, 1 - time / 0.16);
      muzzle.group.visible = mFrac > 0;
      muzzle.coreMat.opacity = mFrac;
      muzzle.starMat.opacity = mFrac * 0.9;
      muzzle.light.intensity = muzzle.baseIntensity * mFrac;

      // Magic beam + crackling arcs (0 -> 0.85s)
      const beamFade = Math.max(0, 1 - time / 0.85);
      outerBeam.visible = beamFade > 0;
      innerBeam.visible = beamFade > 0;
      outerBeam.material.opacity = beamFade * (0.65 + Math.sin(time * 45) * 0.2);
      innerBeam.material.opacity = beamFade * 0.95;

      const beamEnd = this._tmpVecB.set(liveCenter.x, groundY + 1.1, liveCenter.z);
      for (const arc of arcs) {
        arc.line.visible = beamFade > 0;
        arc.mat.opacity = beamFade;
      }
      if (beamFade > 0) {
        updateLightningArcs(beamEnd, beamFade);
      }

      // Occult light & ground sigil
      occultLight.position.set(liveCenter.x, groundY + 1.2, liveCenter.z);
      occultLight.intensity = 12 * Math.max(0, 1 - time / 1.9) * (0.8 + Math.sin(time * 24) * 0.2);

      const sigFade = Math.max(0, 1 - time / 2.25);
      sigilRing.position.set(liveCenter.x, groundY + 0.05, liveCenter.z);
      sigilRing.rotation.z += dt * 3.8;
      sigilRing.scale.setScalar(1.25 + Math.sin(time * 12) * 0.18);
      sigilMat.opacity = 0.85 * sigFade;

      // 5 rising pulsing occult energy rings
      for (const r of rings) {
        const localT = time - r.delay;
        if (localT <= 0 || localT >= r.life) {
          r.mesh.visible = false;
        } else {
          const frac = localT / r.life;
          r.mesh.visible = true;
          r.mesh.position.set(liveCenter.x, groundY + 0.12 + frac * 2.45, liveCenter.z);
          const pulse = r.baseRadius + Math.sin(frac * Math.PI * 3) * 0.22 + frac * 0.38;
          r.mesh.scale.setScalar(pulse);
          r.mesh.rotation.z = time * 4.2 + r.delay * 5;
          r.mat.opacity = Math.sin(frac * Math.PI) * 0.92;
        }
      }

      // 32 swirling dark-purple smoke puffs
      const smFrac = Math.min(1, time / 2.1);
      for (let i = 0; i < smokeCount; i++) {
        const s = smokes[i];
        s.vel.x *= Math.max(0, 1 - dt * 1.4);
        s.vel.z *= Math.max(0, 1 - dt * 1.4);
        // Subtle tangential swirl around target
        const rx = s.pos.x - liveCenter.x;
        const rz = s.pos.z - liveCenter.z;
        s.pos.x += (s.vel.x - rz * s.swirl * 0.45) * dt;
        s.pos.z += (s.vel.z + rx * s.swirl * 0.45) * dt;
        s.pos.y += s.vel.y * dt;

        const sc = s.baseScale * (0.65 + smFrac * 2.1) * (1 - Math.max(0, (smFrac - 0.65) / 0.35));
        dummy.position.copy(s.pos);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(Math.max(0.001, sc));
        dummy.updateMatrix();
        smokeInst.setMatrixAt(i, dummy.matrix);
      }
      smokeInst.instanceMatrix.needsUpdate = true;
      smokeMat.opacity = 0.82 * (1 - smFrac);

      // 18 spiraling crimson/magenta motes
      const moteFade = Math.max(0, 1 - time / 1.9);
      for (let i = 0; i < moteCount; i++) {
        const m = motes[i];
        m.angle += m.orbitSpeed * dt;
        m.height += m.riseSpeed * dt;
        dummy.position.set(
          liveCenter.x + Math.cos(m.angle) * m.radius,
          groundY + 0.15 + m.height,
          liveCenter.z + Math.sin(m.angle) * m.radius
        );
        dummy.rotation.set(time * 8 + i, time * 6, i);
        dummy.scale.setScalar(0.08 * Math.max(0.001, moteFade));
        dummy.updateMatrix();
        moteInst.setMatrixAt(i, dummy.matrix);
      }
      moteInst.instanceMatrix.needsUpdate = true;
      moteMat.opacity = moteFade;

      return time < maxTime;
    });
  }

  // =========================================================================
  // 5. CAT REVENGE GUN EFFECT (Paw-Beam + 5 Angry Cats + River + Splash!)
  // =========================================================================

  /**
   * Builds a stylized articulated 3D cartoon cat made of boxes & cones
   * with glowing angry eyes, furious eyebrows, pointy ears, wagging tail & 4 legs.
   */
  _createCartoonCat(coatHex, accentHex, eyeHex) {
    const cat = new THREE.Group();

    const coatMat = new THREE.MeshStandardMaterial({
      color: coatHex,
      roughness: 0.65
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.65
    });
    const eyeMat = new THREE.MeshBasicMaterial({
      color: eyeHex
    });
    const darkMat = new THREE.MeshBasicMaterial({
      color: 0x111111
    });
    const pinkMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.5
    });

    // Body
    const body = new THREE.Mesh(this._sharedGeo.box, coatMat);
    body.scale.set(0.28, 0.24, 0.52);
    body.position.set(0, 0.24, 0);
    cat.add(body);

    // Chest/stripe accent
    const stripe = new THREE.Mesh(this._sharedGeo.box, accentMat);
    stripe.scale.set(0.29, 0.14, 0.16);
    stripe.position.set(0, 0.25, 0.04);
    cat.add(stripe);

    // Head
    const head = new THREE.Group();
    head.position.set(0, 0.36, 0.28);
    cat.add(head);

    const skull = new THREE.Mesh(this._sharedGeo.box, coatMat);
    skull.scale.set(0.27, 0.24, 0.25);
    head.add(skull);

    // Pointy cat ears (outer cone + inner pink ear)
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(this._sharedGeo.cone, coatMat);
      ear.scale.set(0.068, 0.15, 0.068);
      ear.position.set(side * 0.09, 0.17, 0.01);
      ear.rotation.z = -side * 0.18;
      head.add(ear);

      const innerEar = new THREE.Mesh(this._sharedGeo.cone, pinkMat);
      innerEar.scale.set(0.038, 0.09, 0.038);
      innerEar.position.set(side * 0.09, 0.16, 0.038);
      innerEar.rotation.z = -side * 0.18;
      head.add(innerEar);

      // Glowing angry eyes
      const eye = new THREE.Mesh(this._sharedGeo.box, eyeMat);
      eye.scale.set(0.062, 0.045, 0.03);
      eye.position.set(side * 0.065, 0.02, 0.122);
      head.add(eye);

      // Slit pupil
      const pupil = new THREE.Mesh(this._sharedGeo.box, darkMat);
      pupil.scale.set(0.018, 0.042, 0.036);
      pupil.position.set(side * 0.065, 0.02, 0.128);
      head.add(pupil);

      // Furious angled "> <" cartoon eyebrows
      const brow = new THREE.Mesh(this._sharedGeo.box, darkMat);
      brow.scale.set(0.085, 0.022, 0.03);
      brow.position.set(side * 0.065, 0.064, 0.13);
      brow.rotation.z = -side * 0.38;
      head.add(brow);
    }

    // Pink nose + whiskers
    const nose = new THREE.Mesh(this._sharedGeo.box, pinkMat);
    nose.scale.set(0.045, 0.032, 0.03);
    nose.position.set(0, -0.025, 0.13);
    head.add(nose);

    for (const side of [-1, 1]) {
      for (const wy of [-0.02, -0.05]) {
        const whisker = new THREE.Mesh(this._sharedGeo.box, darkMat);
        whisker.scale.set(0.12, 0.008, 0.008);
        whisker.position.set(side * 0.15, wy, 0.12);
        whisker.rotation.z = side * (wy === -0.02 ? 0.12 : -0.14);
        head.add(whisker);
      }
    }

    // 4 articulated legs for lively scrambling & pouncing
    const legs = [];
    const legOffsets = [
      [-0.09, 0.12, 0.17],
      [0.09, 0.12, 0.17],
      [-0.09, 0.12, -0.17],
      [0.09, 0.12, -0.17]
    ];
    for (const [lx, ly, lz] of legOffsets) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx, ly + 0.06, lz);
      const legMesh = new THREE.Mesh(this._sharedGeo.box, accentMat);
      legMesh.scale.set(0.075, 0.18, 0.075);
      legMesh.position.y = -0.09;
      legPivot.add(legMesh);
      cat.add(legPivot);
      legs.push(legPivot);
    }

    // Articulated upright bristled tail
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.31, -0.25);
    const tailLower = new THREE.Mesh(this._sharedGeo.box, coatMat);
    tailLower.scale.set(0.065, 0.24, 0.065);
    tailLower.position.set(0, 0.11, -0.04);
    tailLower.rotation.x = -0.35;
    tailPivot.add(tailLower);

    const tailTip = new THREE.Mesh(this._sharedGeo.box, accentMat);
    tailTip.scale.set(0.07, 0.18, 0.07);
    tailTip.position.set(0, 0.27, -0.1);
    tailTip.rotation.x = -0.15;
    tailPivot.add(tailTip);
    cat.add(tailPivot);

    cat.userData.legs = legs;
    cat.userData.tail = tailPivot;
    return cat;
  }

  /**
   * Builds a 3D comic triple claw-slash plane group (bright white & red).
   */
  _createScratchSlashGroup() {
    const group = new THREE.Group();
    const mats = [];
    for (let i = -1; i <= 1; i++) {
      const redMat = new THREE.MeshBasicMaterial({
        color: 0xff2233,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const redSlash = new THREE.Mesh(this._sharedGeo.plane, redMat);
      redSlash.scale.set(1.25 - Math.abs(i) * 0.18, 0.085, 1);
      redSlash.position.set(0, i * 0.17, 0);
      group.add(redSlash);
      mats.push(redMat);

      const whiteMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const whiteCore = new THREE.Mesh(this._sharedGeo.plane, whiteMat);
      whiteCore.scale.set(1.15 - Math.abs(i) * 0.18, 0.032, 1);
      whiteCore.position.set(0, i * 0.17, 0.01);
      group.add(whiteCore);
      mats.push(whiteMat);
    }
    group.userData.mats = mats;
    return group;
  }

  /**
   * Builds a 3D spiky yellow cartoon star burst mesh.
   */
  _createComicStarGroup() {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(this._sharedGeo.box, mat);
      spike.scale.set(0.32, 0.07, 0.04);
      spike.rotation.z = (i * Math.PI) / 4;
      group.add(spike);
    }
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95
    });
    const core = new THREE.Mesh(this._sharedGeo.sphereLow, coreMat);
    core.scale.setScalar(0.08);
    group.add(core);
    group.userData.mat = mat;
    group.userData.coreMat = coreMat;
    return group;
  }

  /**
   * Builds a gorgeous 8m x 3m shimmering blue 3D mini-river strip with flowing foam!
   */
  _createMiniRiverStrip() {
    const river = new THREE.Group();

    // Deep glowing water bed (8m x 3m)
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.15,
      transparent: true,
      opacity: 0.92
    });
    const waterBase = new THREE.Mesh(this._sharedGeo.box, waterMat);
    waterBase.scale.set(8.0, 0.09, 3.0);
    waterBase.position.y = 0.045;
    river.add(waterBase);

    // Shimmering aqua top sheen
    const sheenMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sheen = new THREE.Mesh(this._sharedGeo.plane, sheenMat);
    sheen.rotation.x = -Math.PI * 0.5;
    sheen.scale.set(7.85, 2.8, 1);
    sheen.position.y = 0.105;
    river.add(sheen);

    // Subtle earthy/grassy riverbank borders along both 8m sides
    const bankMat = new THREE.MeshStandardMaterial({
      color: 0x854d0e,
      roughness: 0.9,
      transparent: true,
      opacity: 0.95
    });
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x4d7c0f,
      roughness: 0.85,
      transparent: true,
      opacity: 0.95
    });
    for (const side of [-1, 1]) {
      const bank = new THREE.Mesh(this._sharedGeo.box, bankMat);
      bank.scale.set(8.15, 0.12, 0.24);
      bank.position.set(0, 0.06, side * 1.56);
      river.add(bank);

      const grass = new THREE.Mesh(this._sharedGeo.box, grassMat);
      grass.scale.set(8.2, 0.05, 0.26);
      grass.position.set(0, 0.135, side * 1.58);
      river.add(grass);
    }

    // 8 animated white flowing water-current foam streaks
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    });
    const foams = [];
    for (let i = 0; i < 8; i++) {
      const foam = new THREE.Mesh(this._sharedGeo.plane, foamMat);
      foam.rotation.x = -Math.PI * 0.5;
      foam.scale.set(0.85 + (i % 3) * 0.4, 0.12 + (i % 2) * 0.06, 1);
      foam.position.set(-3.4 + (i / 8) * 6.8, 0.115, ((i % 4) - 1.5) * 0.62);
      river.add(foam);
      foams.push({ mesh: foam, speed: 1.5 + (i % 3) * 0.45 });
    }

    river.userData = {
      waterMat,
      sheenMat,
      bankMat,
      grassMat,
      foamMat,
      foams
    };
    return river;
  }

  _triggerCatRevenge(origin, hitPoint, targetNpc, options) {
    // Plays chorus of angry cats + scratches + rising whistle + HUGE splash at ~1.95s!
    if (!options.skipAudio) this.audio?.playCatRevenge?.();

    const root = new THREE.Group();
    const targetPos = targetNpc && targetNpc.group
      ? targetNpc.group.position.clone()
      : hitPoint.clone();
    const groundY = this._getRestY(targetNpc, Math.max(0, hitPoint.y - 1.0));
    targetPos.y = groundY;

    // Determine gorgeous mini-river placement (options.riverPos or 4.5m to the right of shot line!)
    const horizShot = new THREE.Vector3(hitPoint.x - origin.x, 0, hitPoint.z - origin.z);
    if (horizShot.lengthSq() < 0.001) horizShot.set(0, 0, -1);
    else horizShot.normalize();
    const sideRight = new THREE.Vector3().crossVectors(horizShot, UP).normalize();

    let riverPos;
    if (options.riverPos) {
      riverPos = toVec3(options.riverPos);
      if (typeof options.riverPos.y !== 'number') riverPos.y = groundY;
    } else {
      riverPos = targetPos.clone().addScaledVector(sideRight, 4.5);
      riverPos.y = groundY;
    }
    const riverYaw = typeof options.riverYaw === 'number'
      ? options.riverYaw
      : Math.atan2(horizShot.x, horizShot.z);

    // 1. Golden paw-beam from origin to hitPoint
    const muzzle = this._createMuzzleFlashGroup(origin, 0xf59e0b, 0xfef08a, 1.2, 7.5);
    root.add(muzzle.group);

    const pawBeamOuter = this._createBeamMesh(origin, hitPoint, 0.12, 0xf59e0b, 0.85);
    const pawBeamCore = this._createBeamMesh(origin, hitPoint, 0.05, 0xfef08a, 0.95);
    root.add(pawBeamOuter, pawBeamCore);

    // 3D Golden Cat-Paw Emblem rocketing down the beam
    const pawGroup = new THREE.Group();
    const pawMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.95
    });
    const mainPad = new THREE.Mesh(this._sharedGeo.sphereLow, pawMat);
    mainPad.scale.set(0.18, 0.15, 0.09);
    pawGroup.add(mainPad);
    const toeCoords = [
      [-0.14, 0.13],
      [-0.05, 0.19],
      [0.05, 0.19],
      [0.14, 0.13]
    ];
    for (const [tx, ty] of toeCoords) {
      const toe = new THREE.Mesh(this._sharedGeo.sphereLow, pawMat);
      toe.scale.set(0.06, 0.075, 0.06);
      toe.position.set(tx, ty, 0);
      pawGroup.add(toe);
    }
    pawGroup.position.copy(origin);
    root.add(pawGroup);

    // 2. Spawn 5 animated 3D cartoon cats leaping in from surrounding angles!
    const cats = [];
    for (let i = 0; i < 5; i++) {
      const palette = CAT_COATS[i % CAT_COATS.length];
      const catMesh = this._createCartoonCat(palette.coat, palette.accent, palette.eye);
      const startAngle = (i / 5) * Math.PI * 2 + 0.3;
      const spawnPos = new THREE.Vector3(
        targetPos.x + Math.cos(startAngle) * 4.2,
        groundY,
        targetPos.z + Math.sin(startAngle) * 4.2
      );
      catMesh.position.copy(spawnPos);
      root.add(catMesh);
      cats.push({
        mesh: catMesh,
        startAngle,
        spawnPos,
        orbitAngle: startAngle,
        orbitRadius: 0.82 + (i % 2) * 0.24,
        orbitSpeed: 7.5 + i * 0.65,
        hopPhase: i * 1.25
      });
    }

    // 3. Bright white/red 3D comic scratch-slash planes & yellow star bursts!
    const slashes = [];
    for (let i = 0; i < 6; i++) {
      const s = this._createScratchSlashGroup();
      s.visible = false;
      root.add(s);
      slashes.push({
        group: s,
        startTime: 0.24 + i * 0.145,
        duration: 0.22,
        offset: new THREE.Vector3(
          (Math.random() - 0.5) * 0.8,
          0.55 + Math.random() * 1.05,
          (Math.random() - 0.5) * 0.8
        ),
        rot: new THREE.Euler(
          (Math.random() - 0.5) * 1.2,
          Math.random() * Math.PI * 2,
          (Math.random() - 0.5) * 1.4
        )
      });
    }

    const stars = [];
    for (let i = 0; i < 10; i++) {
      const st = this._createComicStarGroup();
      st.visible = false;
      root.add(st);
      const a = (i / 10) * Math.PI * 2;
      stars.push({
        group: st,
        startTime: 0.22 + i * 0.088,
        duration: 0.34,
        vel: new THREE.Vector3(Math.cos(a) * 2.4, 1.8 + Math.random() * 1.8, Math.sin(a) * 2.4)
      });
    }

    // 4. Shimmering blue 3D mini-river strip (8m x 3m)
    const river = this._createMiniRiverStrip();
    river.position.set(riverPos.x, riverPos.y, riverPos.z);
    river.rotation.y = riverYaw;
    river.scale.set(0.01, 0.01, 0.01);
    river.visible = false;
    root.add(river);

    // 5. Towering 3D water-splash fountain of 45 blue/white droplets + geyser + ripple rings!
    const dropletCount = 45;
    const dropletMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.05,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.94
    });
    const dropletInst = new THREE.InstancedMesh(this._sharedGeo.sphereLow, dropletMat, dropletCount);
    dropletInst.frustumCulled = false;
    dropletInst.visible = false;

    const dropletColors = [0x0284c7, 0x06b6d4, 0x38bdf8, 0xbae6fd, 0xffffff];
    const droplets = [];
    for (let i = 0; i < dropletCount; i++) {
      const a = (i / dropletCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const isCrown = i < 16;
      const radialSpeed = isCrown ? 1.8 + Math.random() * 2.4 : 0.4 + Math.random() * 2.6;
      const upSpeed = isCrown ? 5.8 + Math.random() * 2.6 : 7.0 + Math.random() * 3.4;
      droplets.push({
        pos: new THREE.Vector3(riverPos.x, riverPos.y + 0.12, riverPos.z),
        vel: new THREE.Vector3(
          Math.cos(a) * radialSpeed,
          upSpeed,
          Math.sin(a) * radialSpeed
        ),
        scale: 0.09 + Math.random() * 0.15
      });
      this._tmpColor.setHex(dropletColors[i % dropletColors.length]);
      dropletInst.setColorAt(i, this._tmpColor);
    }
    if (dropletInst.instanceColor) dropletInst.instanceColor.needsUpdate = true;
    root.add(dropletInst);

    // Central towering splash fountain cone
    const geyserMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const geyserMesh = new THREE.Mesh(this._sharedGeo.cone, geyserMat);
    geyserMesh.position.set(riverPos.x, riverPos.y + 0.1, riverPos.z);
    geyserMesh.visible = false;
    root.add(geyserMesh);

    // 3 expanding white water splash ripple rings on river surface
    const ripples = [];
    for (let i = 0; i < 3; i++) {
      const ripMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const ripMesh = new THREE.Mesh(this._sharedGeo.torus, ripMat);
      ripMesh.rotation.x = Math.PI * 0.5;
      ripMesh.position.set(riverPos.x, riverPos.y + 0.13, riverPos.z);
      ripMesh.visible = false;
      root.add(ripMesh);
      ripples.push({ mesh: ripMesh, mat: ripMat, delay: i * 0.16 });
    }

    // Timeline milestones (strictly synchronized with audio.playCatRevenge()!)
    const T_LEAP_END = 0.24;
    const T_FLING_START = 1.10; // ~1.1s cat swarm!
    const T_SPLASH = 1.95;      // 0.85s parabolic arc -> exact match to audio splash at 1.95s!
    const T_TARGET_DONE = 3.55;
    const T_MAX = 4.65;

    // 6. Animate targetNpc: shaken in cat swarm -> lifted & hurled in high parabolic arc -> splashes in river!
    if (targetNpc && targetNpc.group) {
      targetNpc.setHitState?.('cat_revenge');
      const grp = targetNpc.group;
      const restY = this._getRestY(targetNpc, grp.position.y);
      const startX = grp.position.x;
      const startZ = grp.position.z;
      const baseYaw = grp.rotation.y;

      let elapsed = 0;
      let splashed = false;
      this._setTargetAnim(targetNpc, {
        update: (dt) => {
          elapsed += dt;
          if (elapsed < T_FLING_START) {
            // Frantic cartoon scuffle wobble while 5 angry cats swarm her!
            const swarmT = Math.max(0, (elapsed - T_LEAP_END) / (T_FLING_START - T_LEAP_END));
            const liftPreview = swarmT > 0.84 ? ((swarmT - 0.84) / 0.16) * 0.55 : 0;
            grp.position.x = startX + Math.sin(elapsed * 32) * 0.22;
            grp.position.z = startZ + Math.cos(elapsed * 29) * 0.22;
            grp.position.y = restY + liftPreview + Math.abs(Math.sin(elapsed * 18)) * 0.14;
            grp.rotation.y = baseYaw + elapsed * 10.5;
            grp.rotation.z = Math.sin(elapsed * 28) * 0.24;
            grp.rotation.x = Math.cos(elapsed * 24) * 0.14;
          } else if (elapsed < T_SPLASH) {
            // High dramatic parabolic arc hurled straight into the mini-river!
            const u = (elapsed - T_FLING_START) / (T_SPLASH - T_FLING_START);
            const arcHeight = 4.6 * 4 * u * (1 - u) + (1 - u) * 0.55;
            grp.position.x = THREE.MathUtils.lerp(startX, riverPos.x, u);
            grp.position.z = THREE.MathUtils.lerp(startZ, riverPos.z, u);
            grp.position.y = restY + arcHeight;
            grp.rotation.x = u * Math.PI * 4.5;
            grp.rotation.y = baseYaw + u * Math.PI * 5.0;
            grp.rotation.z = u * Math.PI * 2.5;
          } else {
            if (!splashed) {
              splashed = true;
              targetNpc.setHitState?.('river_splash');
            }
            // Splash down & bob comically in the river, then settle upright!
            const sT = Math.min(1, (elapsed - T_SPLASH) / (T_TARGET_DONE - T_SPLASH));
            const bob = Math.sin(sT * Math.PI * 4) * (1 - sT) * 0.35;
            grp.position.x = riverPos.x;
            grp.position.z = riverPos.z;
            grp.position.y = restY + bob;
            grp.rotation.x = Math.sin(sT * Math.PI * 3) * (1 - sT) * 0.45;
            grp.rotation.z = Math.cos(sT * Math.PI * 3) * (1 - sT) * 0.38;
          }
          return elapsed < T_TARGET_DONE;
        },
        finish: () => {
          grp.position.y = restY;
          grp.rotation.x = 0;
          grp.rotation.z = 0;
        },
        cancel: () => {
          grp.position.y = restY;
          grp.rotation.x = 0;
          grp.rotation.z = 0;
        }
      });
    }

    let time = 0;
    let splashTriggered = false;
    const dummy = this._dummy;

    this._addEffect(root, (dt) => {
      time += dt;

      // Muzzle + Golden Paw-Beam (0 -> 0.35s)
      const mFrac = Math.max(0, 1 - time / 0.14);
      muzzle.group.visible = mFrac > 0;
      muzzle.coreMat.opacity = mFrac;
      muzzle.starMat.opacity = mFrac * 0.9;
      muzzle.light.intensity = muzzle.baseIntensity * mFrac;

      const beamFade = Math.max(0, 1 - time / 0.36);
      pawBeamOuter.visible = beamFade > 0;
      pawBeamCore.visible = beamFade > 0;
      pawBeamOuter.material.opacity = beamFade * 0.85;
      pawBeamCore.material.opacity = beamFade * 0.95;

      const pawProg = Math.min(1, time / 0.22);
      pawGroup.visible = time < 0.32;
      pawGroup.position.lerpVectors(origin, hitPoint, pawProg);
      pawGroup.rotation.z += dt * 14;
      pawGroup.rotation.y += dt * 8;
      pawMat.opacity = Math.max(0, 1 - Math.max(0, (time - 0.18) / 0.14));

      // Animate 5 cartoon cats!
      for (let i = 0; i < cats.length; i++) {
        const c = cats[i];
        const legs = c.mesh.userData.legs;
        const tail = c.mesh.userData.tail;

        // Lively running/scratching leg kicks & angry wagging tail
        const kickSpeed = time < T_FLING_START ? 28 : 16;
        for (let l = 0; l < legs.length; l++) {
          legs[l].rotation.x = Math.sin(time * kickSpeed + c.hopPhase + l * Math.PI * 0.5) * 0.72;
        }
        tail.rotation.z = Math.sin(time * 22 + c.hopPhase) * 0.45;

        if (time < T_LEAP_END) {
          // Phase 1: Leap in dramatically from surrounding angles!
          const u = time / T_LEAP_END;
          const destX = targetPos.x + Math.cos(c.startAngle) * c.orbitRadius;
          const destZ = targetPos.z + Math.sin(c.startAngle) * c.orbitRadius;
          c.mesh.position.x = THREE.MathUtils.lerp(c.spawnPos.x, destX, u);
          c.mesh.position.z = THREE.MathUtils.lerp(c.spawnPos.z, destZ, u);
          c.mesh.position.y = groundY + Math.sin(u * Math.PI) * 1.45;
          c.mesh.lookAt(targetPos.x, groundY + 0.5, targetPos.z);
        } else if (time < T_FLING_START) {
          // Phase 2: Swarm & rapidly orbit targetNpc for ~1.1s!
          c.orbitAngle += c.orbitSpeed * dt;
          const tighten = time > T_FLING_START - 0.18
            ? 1 - ((time - (T_FLING_START - 0.18)) / 0.18) * 0.42
            : 1;
          const rad = c.orbitRadius * tighten;
          const cx = targetPos.x + Math.cos(c.orbitAngle) * rad;
          const cz = targetPos.z + Math.sin(c.orbitAngle) * rad;
          const pounceY = Math.abs(Math.sin(time * 13 + c.hopPhase)) * 1.05;
          c.mesh.position.set(cx, groundY + pounceY, cz);
          c.mesh.lookAt(targetPos.x, groundY + 0.9, targetPos.z);
        } else if (time < 2.65) {
          // Phase 3: Heave upward at toss, watch her fly, then leap away triumphantly!
          const afterT = time - T_FLING_START;
          if (afterT < 0.25) {
            // Upward heave toss jump!
            const h = Math.sin((afterT / 0.25) * Math.PI) * 1.1;
            c.mesh.position.y = groundY + h;
            c.mesh.lookAt(riverPos.x, groundY + 1.8, riverPos.z);
          } else if (afterT < 0.95) {
            // Celebrate & watch her splash down!
            c.mesh.position.y = groundY + Math.abs(Math.sin(afterT * 10 + c.hopPhase)) * 0.28;
            c.mesh.lookAt(riverPos.x, groundY + 0.4, riverPos.z);
          } else {
            // Leap away and shrink out cleanly
            const exitU = Math.min(1, (afterT - 0.95) / 0.6);
            const awayX = Math.cos(c.orbitAngle);
            const awayZ = Math.sin(c.orbitAngle);
            c.mesh.position.x += awayX * 5.2 * dt;
            c.mesh.position.z += awayZ * 5.2 * dt;
            c.mesh.position.y = groundY + Math.abs(Math.sin(exitU * Math.PI * 2)) * 0.7;
            c.mesh.lookAt(
              c.mesh.position.x + awayX,
              c.mesh.position.y,
              c.mesh.position.z + awayZ
            );
            c.mesh.scale.setScalar(Math.max(0.001, 1 - exitU));
          }
        } else {
          c.mesh.visible = false;
        }
      }

      // Comic bright white/red 3D scratch-slash planes flashing around target
      for (const s of slashes) {
        const localT = time - s.startTime;
        if (localT < 0 || localT > s.duration) {
          s.group.visible = false;
        } else {
          const sf = localT / s.duration;
          s.group.visible = true;
          s.group.position.copy(targetPos).add(s.offset);
          s.group.rotation.copy(s.rot);
          const sc = 0.5 + Math.sin(sf * Math.PI) * 0.85;
          s.group.scale.set(sc * 1.25, sc, sc);
          const alpha = 1 - sf;
          for (const mat of s.group.userData.mats) {
            mat.opacity = alpha * 0.95;
          }
        }
      }

      // Yellow 3D comic star bursts popping out of the cat brawl
      for (const st of stars) {
        const localT = time - st.startTime;
        if (localT < 0 || localT > st.duration) {
          st.group.visible = false;
        } else {
          const sf = localT / st.duration;
          st.group.visible = true;
          st.group.position
            .copy(targetPos)
            .add(new THREE.Vector3(0, 0.95, 0))
            .addScaledVector(st.vel, localT);
          st.group.rotation.set(time * 9, time * 11, time * 7);
          const sc = Math.sin(sf * Math.PI) * 1.25;
          st.group.scale.setScalar(Math.max(0.001, sc));
          st.group.userData.mat.opacity = 1 - sf;
          st.group.userData.coreMat.opacity = 1 - sf;
        }
      }

      // Shimmering blue 3D mini-river strip appears smoothly at 0.85s and fades gently at 3.85s!
      if (time >= 0.82) {
        river.visible = true;
        const growIn = Math.min(1, (time - 0.82) / 0.28);
        const fadeOut = time > 3.85 ? Math.max(0, 1 - (time - 3.85) / 0.78) : 1;
        const easeGrow = 1 - Math.pow(1 - growIn, 3);
        river.scale.set(easeGrow, 1, easeGrow);

        const rData = river.userData;
        rData.waterMat.opacity = 0.92 * fadeOut;
        rData.sheenMat.opacity = (0.36 + Math.sin(time * 8) * 0.12) * fadeOut;
        rData.bankMat.opacity = 0.95 * fadeOut;
        rData.grassMat.opacity = 0.95 * fadeOut;
        rData.foamMat.opacity = 0.72 * fadeOut;

        // Animate flowing water-foam current along the 8m river strip
        for (const f of rData.foams) {
          f.mesh.position.x += f.speed * dt;
          if (f.mesh.position.x > 3.5) f.mesh.position.x = -3.5;
        }
      }

      // Towering 3D water-splash fountain of 45 blue/white droplets at T_SPLASH (1.95s)!
      if (time >= T_SPLASH) {
        if (!splashTriggered) {
          splashTriggered = true;
          dropletInst.visible = true;
          geyserMesh.visible = true;
        }
        const st = time - T_SPLASH;

        // 45 droplets erupting skyward & splashing back down!
        const dropFade = st > 1.25 ? Math.max(0, 1 - (st - 1.25) / 0.7) : 1;
        for (let i = 0; i < dropletCount; i++) {
          const d = droplets[i];
          d.vel.y -= 17.5 * dt;
          d.pos.addScaledVector(d.vel, dt);
          if (d.pos.y < riverPos.y + 0.08) {
            d.pos.y = riverPos.y + 0.08;
            d.vel.y = Math.abs(d.vel.y) * 0.28;
            d.vel.x *= 0.65;
            d.vel.z *= 0.65;
          }
          const sc = d.scale * Math.max(0.001, dropFade);
          dummy.position.copy(d.pos);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(sc * 0.85, sc * 1.35, sc * 0.85);
          dummy.updateMatrix();
          dropletInst.setMatrixAt(i, dummy.matrix);
        }
        dropletInst.instanceMatrix.needsUpdate = true;
        dropletMat.opacity = 0.94 * dropFade;

        // Central translucent geyser fountain column
        const gFrac = Math.min(1, st / 0.75);
        geyserMesh.visible = gFrac < 1;
        const gHeight = Math.sin(gFrac * Math.PI) * 3.1;
        const gRad = 0.35 + gFrac * 1.15;
        geyserMesh.scale.set(gRad, Math.max(0.05, gHeight), gRad);
        geyserMesh.position.y = riverPos.y + 0.1 + gHeight * 0.45;
        geyserMat.opacity = Math.max(0, 0.82 * (1 - gFrac));

        // 3 expanding white water splash ripple rings
        for (const rip of ripples) {
          const rt = st - rip.delay;
          if (rt <= 0 || rt >= 1.15) {
            rip.mesh.visible = false;
          } else {
            const rf = rt / 1.15;
            rip.mesh.visible = true;
            rip.mesh.scale.setScalar(0.35 + rf * 2.45);
            rip.mat.opacity = 0.9 * (1 - rf);
          }
        }
      }

      return time < T_MAX;
    });
  }

  // =========================================================================

  // =========================================================================
  // 7. GELE MANNETJE GUN (Shoots white squishy filling + "GELE MANNETJE! GELE MANNETJE!")
  // =========================================================================
  _triggerGeleMannetje(origin, hitPoint, targetNpc, opts) {
    if (!opts.skipAudio && this.audio) {
      this.audio.playGeleMannetje?.();
    }

    const root = new THREE.Group();
    const targetPos = targetNpc?.group ? targetNpc.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)) : hitPoint.clone();

    // Thick white squishy foam stream from gun to target
    const dist = Math.max(0.2, origin.distanceTo(hitPoint));
    const streamGeo = new THREE.CylinderGeometry(0.06, 0.14, dist, 10);
    streamGeo.rotateX(Math.PI / 2);
    const streamMat = new THREE.MeshBasicMaterial({ color: 0xfefce8, transparent: true, opacity: 0.95 });
    const stream = new THREE.Mesh(streamGeo, streamMat);
    stream.position.copy(origin).lerp(hitPoint, 0.5);
    stream.lookAt(hitPoint);
    root.add(stream);

    // 48 bouncy white squishy filling globs bursting on impact!
    const count = 48;
    const globGeo = new THREE.SphereGeometry(0.14, 8, 8);
    const globMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef9c3, emissiveIntensity: 0.25, roughness: 0.35 });
    const inst = new THREE.InstancedMesh(globGeo, globMat, count);
    const globs = [];
    for (let i = 0; i < count; i++) {
      globs.push({
        pos: targetPos.clone(),
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 9.5,
          2.5 + Math.random() * 6.5,
          (Math.random() - 0.5) * 9.5
        ),
        scale: 0.55 + Math.random() * 0.95
      });
    }
    root.add(inst);

    // Yellow squishy flash ring
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.85, 24), ringMat);
    ring.position.copy(targetPos);
    ring.rotation.x = -Math.PI / 2;
    root.add(ring);

    if (targetNpc) targetNpc.setHitState?.('stagger');

    let time = 0;
    const dummy = this._dummy;
    this._addEffect(root, (dt) => {
      time += dt;
      streamMat.opacity = Math.max(0, 1 - time / 0.28);
      if (time > 0.28) stream.visible = false;

      ring.scale.setScalar(1 + time * 4.5);
      ringMat.opacity = Math.max(0, 0.9 - time * 1.4);

      const fade = time > 1.3 ? Math.max(0, 1 - (time - 1.3) / 0.7) : 1;
      for (let i = 0; i < count; i++) {
        const g = globs[i];
        g.vel.y -= 15.5 * dt;
        g.pos.addScaledVector(g.vel, dt);
        if (g.pos.y < 0.12) {
          g.pos.y = 0.12;
          g.vel.y = Math.abs(g.vel.y) * 0.35;
          g.vel.x *= 0.6;
          g.vel.z *= 0.6;
        }
        const s = g.scale * Math.max(0.01, fade);
        dummy.position.copy(g.pos);
        // Squish flat slightly when bouncing on the ground!
        dummy.scale.set(s * 1.15, g.pos.y <= 0.15 ? s * 0.45 : s, s * 1.15);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      return time < 2.0;
    });
  }

  // =========================================================================
  // 8. AK-47 (Rapid-fire hot tracer, muzzle flash, brass shell ejection & impact sparks!)
  // =========================================================================
  _triggerAK47(origin, hitPoint, targetNpc, opts) {
    if (!opts.skipAudio && this.audio) {
      this.audio.playAK47?.();
    }

    const root = new THREE.Group();
    const dist = Math.max(0.2, origin.distanceTo(hitPoint));

    // Bright hot golden-orange tracer line
    const tracerGeo = new THREE.CylinderGeometry(0.016, 0.024, dist, 6);
    tracerGeo.rotateX(Math.PI / 2);
    const tracerMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95 });
    const tracer = new THREE.Mesh(tracerGeo, tracerMat);
    tracer.position.copy(origin).lerp(hitPoint, 0.5);
    tracer.lookAt(hitPoint);
    root.add(tracer);

    // Muzzle flash star + dynamic flash light
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.95 });
    const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), flashMat);
    flash.position.copy(origin);
    root.add(flash);

    // Ejecting spinning brass casing!
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.055, 6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 })
    );
    shell.position.copy(origin).add(new THREE.Vector3(0.08, 0.02, 0));
    const shellVel = new THREE.Vector3(1.8 + Math.random(), 2.2 + Math.random(), (Math.random() - 0.5) * 1.2);
    root.add(shell);

    // Impact sparks burst
    const sparks = [];
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.055), sparkMat);
      m.position.copy(hitPoint);
      root.add(m);
      sparks.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 7, 1.5 + Math.random() * 4.5, (Math.random() - 0.5) * 7)
      });
    }

    if (targetNpc) targetNpc.setHitState?.('stagger');

    let time = 0;
    this._addEffect(root, (dt) => {
      time += dt;
      tracerMat.opacity = Math.max(0, 1 - time / 0.11);
      if (time > 0.11) tracer.visible = false;
      flashMat.opacity = Math.max(0, 1 - time / 0.07);
      flash.scale.setScalar(1 + time * 8);
      if (time > 0.07) flash.visible = false;

      shellVel.y -= 14 * dt;
      shell.position.addScaledVector(shellVel, dt);
      shell.rotation.x += dt * 18;
      shell.rotation.z += dt * 14;

      for (const sp of sparks) {
        sp.vel.y -= 16 * dt;
        sp.mesh.position.addScaledVector(sp.vel, dt);
        sp.mesh.scale.setScalar(Math.max(0.01, 1 - time / 0.35));
      }
      return time < 0.42;
    });
  }
}
