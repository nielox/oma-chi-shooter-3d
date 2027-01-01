// 3D Level Runtime: builds every level 1..100, handles physics, collisions, 3s scan AI, spider mutation, chair pranks, world toys & cutscenes
import * as THREE from '../lib/three.module.js';
import { PET_MAP } from './constants.js';
import {
  getProceduralTextures,
  createNameTagSprite,
  createSpeechBubbleSprite,
  createArrowSignTexture,
  createTutorialSignTexture,
  withTextureRepeat
} from './textures.js';
import {
  createOmaChi,
  createOpaRuud,
  createDog,
  createCat,
  createStork,
  createFish,
  createNeighbor,
  createCar,
  createBed,
  createStaircase,
  createTombstone,
  createTree,
  createPond,
  createBucket,
  createKitchenCounterWithWormChocolate,
  createVentGrate,
  createCage,
  createPrankProp,
  createChair,
  createTrampoline,
  createExplosiveBarrel,
  createDistractionRadio,
  createBonusCoin,
  createFountain,
  createMiniSpider,
  createSkyEnvironment,
  createRichProp,
  createGardenShed,
  createGeleMannetjeDecoy,
  createGiantOven,
  createPetModel,
  createFriendPlayer,
  createCloneDecoy
} from './models.js';

const PRANK_TYPE_TO_MODEL = {
  banana_peel: 'banana',
  whoopee_cushion: 'whoopee',
  glitter_bomb: 'gift',
  fake_spider: 'spider',
  airhorn: 'airhorn',
  paint_trap: 'paint'
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function dist2D(ax, az, bx, bz) {
  return Math.hypot(ax - bx, az - bz);
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// 2D line segment vs AABB intersection for true cover/stealth line-of-sight!
function segmentIntersectsBox2D(x1, z1, x2, z2, box) {
  let tmin = 0;
  let tmax = 1;
  const dx = x2 - x1;
  const dz = z2 - z1;

  if (Math.abs(dx) < 1e-6) {
    if (x1 < box.minX || x1 > box.maxX) return false;
  } else {
    let tx1 = (box.minX - x1) / dx;
    let tx2 = (box.maxX - x1) / dx;
    if (tx1 > tx2) [tx1, tx2] = [tx2, tx1];
    tmin = Math.max(tmin, tx1);
    tmax = Math.min(tmax, tx2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dz) < 1e-6) {
    if (z1 < box.minZ || z1 > box.maxZ) return false;
  } else {
    let tz1 = (box.minZ - z1) / dz;
    let tz2 = (box.maxZ - z1) / dz;
    if (tz1 > tz2) [tz1, tz2] = [tz2, tz1];
    tmin = Math.max(tmin, tz1);
    tmax = Math.min(tmax, tz2);
    if (tmin > tmax) return false;
  }

  return tmax >= 0 && tmin <= 1;
}

export class LevelRuntime {
  constructor(scene, audio, weaponEffects, ui, callbacks) {
    this.scene = scene;
    this.audio = audio;
    this.weaponEffects = weaponEffects;
    this.ui = ui;
    // callbacks: { onWin, onFail, onHeldItemChange, onPlayerTeleport, onPlayerLaunch, onBonusCoin, onCameraOverride }
    this.callbacks = callbacks || {};

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.config = null;
    this.textures = null;
    this.equippedOutfit = 'default';
    this.attempts = 1;

    this._resetState();
  }

  _resetState() {
    this.time = 0;
    this.ended = false;
    this.cutsceneActive = false;
    this.isLanGuest = false;
    this.isPlayerSpectating = false;
    this._latestWorldSnap = null;
    this.act = 1;
    this.timer = null;
    this.lastTickSecond = -1;
    this.noGunOverride = null;
    this.heldItem = null; // null | 'empty' | 'screwdriver' | 'chocolate' | 'cat'
    this.inVent = false;
    this.stealthValue = 0;
    this.stealthVisible = false;
    this.laughTimer = 4.5;
    this.scanWarningText = '';
    this.spiderAlert = false;

    // Colliders & Walkable surfaces
    this.colliders = []; // { minX, maxX, minY, maxY, minZ, maxZ, blocksSight, tag }
    this.walkables = []; // { type:'flat'|'ramp', minX, maxX, minZ, maxZ, topY, yStart, yEnd, dir }
    this.shootables = []; // { mesh } with userData.npc | userData.barrel | userData.miniSpider
    this.interactables = []; // { id, pos, radius, label, clickMesh, canUse(), onUse() }
    this.updaters = [];

    // Entities & Interactive World Toys
    this.npcs = [];
    this.dogs = [];
    this.trampolines = [];
    this.barrels = [];
    this.radios = [];
    this.bonusCoins = [];
    this.miniSpiders = [];
    this.geleDecoys = [];
    this.playerHp = 4;
    this.playerMaxHp = 4;
    this.playerHitCooldown = 0;
    this.activePet = null;
    this.petLastStandActive = false;
    this.lureTarget = null; // { x, z, timer, radio }
    this.prankSequence = null; // { phase: 'walking'|'sitting'|'sprung', chairPos, chairYaw, seatY, propMesh, prankType, timer, oma }

    this.car = null;
    this.isDriving = false;
    this.carSpeed = 0;
    this.carYaw = 0;
    this.escapeGateMesh = null;
    this.ambientLight = null;
    this.dirLight = null;
    this.hemiLight = null;
    this.alarmLight = null;

    // Mode-specific flags
    this.flags = {
      chocolatePickedUp: false,
      chocolateDelivered: false,
      catRescued: false,
      catReturnedToNeighbor: false,
      prankPlanted: false,
      prankTriggered: false,
      prankChoiceOpen: false,
      fishFedCount: 0,
      fishTotal: 0,
      hasFishFood: false,
      hasScrewdriver: false,
      ventUnscrewed: false,
      opaCaptured: false,
      lookBackTimer: 0,
      isLookingBack: false,
      lookBackWarning: false,
      act1Timer: 0
    };

    this.currentObjective = '';
    this.currentSubObjective = '';
    this.currentActText = '';
    this.currentInteractText = '';
    this._lastPlayerPos = null;
  }

  clear() {
    this.audio.stopAllLoops();
    this.weaponEffects.clear();
    this.ui.setHorrorMode(false);
    this.ui.hideSubtitle();
    this.callbacks.onCameraOverride?.(null);

    while (this.root.children.length > 0) {
      this.root.remove(this.root.children[0]);
    }
    this._resetState();
  }

  loadLevel(config, { outfitId = 'default', equippedPet = null, attempts = 1, useCustomFace = false } = {}) {
    this._levelSessionId = (this._levelSessionId || 0) + 1;
    this.clear();
    this.config = config;
    this.equippedOutfit = outfitId;
    this.attempts = attempts;
    this.useCustomFace = useCustomFace;
    this.textures = getProceduralTextures();

    this.timer = (config.timeLimit && config.timeLimit > 0) ? config.timeLimit : null;
    if (config.mode === 'opa_ruud_escape') {
      this.timer = null;
    }

    this._applyTheme(config.theme, config.horrorMode || config.nightMode);
    this._buildSkyBackdrop(config);
    this._buildArenaShell(config);
    this._buildLevelGeometry(config);
    this._buildRichWorldToys(config);
    this._buildEntities(config);
    this._setupModeSpecifics(config);

    if (config.horrorMode || config.mode === 'spider_stealth') {
      this.ui.setHorrorMode(true);
    }
    if (config.mode === 'graveyard_finale') {
      this.audio.startHorrorAmbience();
      this.laughTimer = 3.0;
    }

    if (config.noGun) {
      this._setHeldItem('empty');
    } else {
      this._setHeldItem(null);
    }

    this.playerHp = 4;
    this.playerMaxHp = 4;
    this.playerHitCooldown = 0;
    this.petLastStandActive = false;
    this.activePet = null;
    this.ui.setPlayerHp?.(this.playerHp, this.playerMaxHp);

    // Spawn player's equipped Combat Pet companion!
    if (equippedPet && PET_MAP[equippedPet] && config.mode !== 'barber_salon') {
      const petMeta = PET_MAP[equippedPet];
      const petCtrl = createPetModel(petMeta.id, petMeta);
      const sp = config.spawn || { x: 0, y: 0, z: 10 };
      petCtrl.group.position.set(sp.x + 1.8, sp.y || 0, sp.z - 1.2);
      this.root.add(petCtrl.group);
      this.activePet = {
        id: petMeta.id,
        meta: petMeta,
        controller: petCtrl,
        group: petCtrl.group,
        hp: petMeta.maxHp,
        maxHp: petMeta.maxHp,
        alive: true,
        attackTimer: 0.4,
        hitCooldown: 0
      };
    }

    this._refreshObjectives();
  }

  setOmaOutfit(outfitId) {
    this.equippedOutfit = outfitId;
    for (const npc of this.npcs) {
      if (npc.role === 'omaChi' && !npc.forcedOutfit) {
        npc.controller.setOutfit(outfitId);
      }
    }
  }

  isNoGun() {
    if (this.noGunOverride !== null) return this.noGunOverride;
    return Boolean(this.config?.noGun);
  }

  _setHeldItem(itemId) {
    this.heldItem = itemId;
    this.callbacks.onHeldItemChange?.(itemId);
  }

  _applyTheme(theme, isDark) {
    this.scene.background = new THREE.Color(theme.skyColor);
    this.scene.fog = new THREE.Fog(theme.fogColor, theme.fogNear, theme.fogFar);

    this.ambientLight = new THREE.AmbientLight(0xffffff, theme.ambientIntensity);
    this.root.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(
      theme.skyColor,
      theme.groundColor,
      isDark ? 0.25 : 0.48
    );
    this.root.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(theme.sunColor, isDark ? 0.45 : 1.05);
    this.dirLight.position.set(18, 32, 16);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 95;
    const d = 32;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.root.add(this.dirLight);
  }

  _buildSkyBackdrop(config) {
    const isInterior = config.biome === 'house' || config.biome === 'salon' || config.biome === 'haunted_manor';
    if (isInterior && config.mode !== 'opa_ruud_escape' && config.mode !== 'push_stairs') return;
    const sky = createSkyEnvironment(config.biome, Boolean(config.nightMode), Boolean(config.horrorMode));
    this.root.add(sky.group);
    this.updaters.push((dt, t) => sky.update(dt, t));
  }

  _addColliderBox(x, y, z, w, h, d, { blocksSight = true, walkable = false, tag = '' } = {}) {
    const halfW = w * 0.5;
    const halfD = d * 0.5;
    const box = {
      minX: x - halfW,
      maxX: x + halfW,
      minY: y,
      maxY: y + h,
      minZ: z - halfD,
      maxZ: z + halfD,
      blocksSight,
      tag
    };
    this.colliders.push(box);
    if (walkable) {
      this.walkables.push({
        type: 'flat',
        minX: box.minX - 0.15,
        maxX: box.maxX + 0.15,
        minZ: box.minZ - 0.15,
        maxZ: box.maxZ + 0.15,
        topY: box.maxY
      });
    }
    return box;
  }

  _pickGroundTexture(biome) {
    switch (biome) {
      case 'backyard':
      case 'pond_garden':
      case 'forest':
      case 'jungle_temple':
        return this.textures.grass;
      case 'house':
        return this.textures.wood;
      case 'salon':
      case 'museum_gallery':
        return this.textures.tile;
      case 'neighborhood':
      case 'rooftop':
      case 'warehouse':
      case 'skate_park':
        return this.textures.asphalt;
      case 'beach':
        return this.textures.sand;
      case 'carnival':
      case 'candy_land':
        return this.textures.candy;
      case 'volcano_island':
        return this.textures.lava;
      case 'snowy_alps':
        return this.textures.snow;
      case 'neon_arcade':
      case 'cyber_city':
        return this.textures.neonGrid;
      case 'space_station':
        return this.textures.spaceMetal;
      case 'ancient_ruins':
        return this.textures.sandstone;
      case 'haunted_manor':
        return this.textures.stone;
      case 'graveyard':
        return this.textures.graveSoil;
      default:
        return this.textures.grass;
    }
  }

  _pickWallTexture(kind, biome) {
    if (kind === 'brick_wall' || kind === 'garden_wall' || kind === 'colosseum_wall') return this.textures.brick;
    if (kind === 'house_wall' || kind === 'salon') return this.textures.wallpaper;
    if (kind === 'hedge' || kind === 'bush') return this.textures.grass;
    if (kind === 'tree_trunk') return this.textures.bark;
    if (kind === 'boulder_wall' || kind === 'pillar' || kind === 'marble_wall' || kind === 'tombstone' || kind === 'crypt') return this.textures.stone;
    if (kind === 'container' || kind === 'vent_housing' || kind === 'parapet') return this.textures.ventMetal;
    if (kind === 'picket_fence' || kind === 'bamboo_wall' || kind === 'garden_fence' || kind === 'dresser' || kind === 'bookshelf' || kind === 'wardrobe') return this.textures.wood;
    if (biome === 'house') return this.textures.wallpaper;
    return this.textures.brick;
  }

  _buildArenaShell(config) {
    const { width, depth } = config.arenaSize;
    const halfW = width * 0.5;
    const halfD = depth * 0.5;

    const groundTex = withTextureRepeat(this._pickGroundTexture(config.biome), width / 4, depth / 4);
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      color: config.biome === 'graveyard' ? 0x3b444f : 0xffffff,
      roughness: 0.92
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(width + 2, depth + 2), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.root.add(ground);

    const isInterior = config.biome === 'house' || config.biome === 'salon' || config.biome === 'haunted_manor';
    const isGraveyard = config.biome === 'graveyard';
    const borderH = isInterior ? 5.2 : isGraveyard ? 3.2 : 2.8;
    const borderThick = 1.0;

    const borderTex = withTextureRepeat(
      isInterior ? this.textures.wallpaper : isGraveyard ? this.textures.stone : this.textures.brick,
      width / 4,
      1.5
    );
    const borderMat = new THREE.MeshStandardMaterial({
      map: borderTex,
      color: isGraveyard ? 0x262d38 : config.theme.wallColor,
      roughness: 0.85
    });

    const addBorder = (x, z, w, d) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, borderH, d), borderMat);
      mesh.position.set(x, borderH * 0.5, z);
      this.root.add(mesh);
      this._addColliderBox(x, 0, z, w, borderH + 8, d, { blocksSight: true, tag: 'perimeter' });
    };

    addBorder(0, -halfD - borderThick * 0.5, width + borderThick * 2, borderThick);
    addBorder(0, halfD + borderThick * 0.5, width + borderThick * 2, borderThick);
    addBorder(-halfW - borderThick * 0.5, 0, borderThick, depth + borderThick * 2);
    addBorder(halfW + borderThick * 0.5, 0, borderThick, depth + borderThick * 2);

    if (isInterior && config.mode !== 'opa_ruud_escape' && config.mode !== 'push_stairs') {
      const ceilMat = new THREE.MeshStandardMaterial({
        color: config.nightMode ? 0x1e293b : 0xfef3c7,
        roughness: 0.9,
        side: THREE.DoubleSide
      });
      const ceil = new THREE.Mesh(new THREE.PlaneGeometry(width + 1, depth + 1), ceilMat);
      ceil.rotation.x = Math.PI / 2;
      ceil.position.y = borderH;
      this.root.add(ceil);
    }

    if (isGraveyard) {
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.7, roughness: 0.4 });
      for (let x = -halfW; x <= halfW; x += 2.2) {
        for (const z of [-halfD, halfD]) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.7, 5), ironMat);
          spike.position.set(x, borderH + 0.35, z);
          this.root.add(spike);
        }
      }
    }
  }

  _buildLevelGeometry(config) {
    // 1. Water Zones
    for (const wz of config.waterZones || []) {
      const waterTex = withTextureRepeat(this.textures.water, Math.max(1, (wz.w || 8) / 4), Math.max(1, (wz.d || 8) / 4));
      const waterMat = new THREE.MeshStandardMaterial({
        map: waterTex,
        color: 0x38bdf8,
        emissive: 0x0369a1,
        emissiveIntensity: 0.25,
        roughness: 0.2,
        metalness: 0.15,
        transparent: true,
        opacity: 0.88
      });

      if (wz.shape === 'circle') {
        const pond = createPond(wz.radius || 5.5);
        pond.position.set(wz.x, 0.02, wz.z);
        this.root.add(pond);
        if (pond.userData?.update) {
          this.updaters.push((dt, t) => pond.userData.update(dt, t));
        }
        const fishColors = [0xff6b2b, 0xfacc15, 0xf97316, 0xef4444];
        for (let i = 0; i < 6; i++) {
          const fish = createFish(fishColors[i % fishColors.length]);
          const orbitR = (wz.radius || 5) * (0.28 + (i % 3) * 0.2);
          const angle0 = (i / 6) * Math.PI * 2;
          const speed = i % 2 === 0 ? 0.58 : -0.46;
          this.root.add(fish.group);
          this.updaters.push((dt, t) => {
            const ang = angle0 + t * speed;
            fish.group.position.set(wz.x + Math.cos(ang) * orbitR, 0.12, wz.z + Math.sin(ang) * orbitR);
            fish.group.rotation.y = -ang + (speed > 0 ? 0 : Math.PI);
            fish.update(dt, t);
          });
        }
      } else {
        const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(wz.w, wz.d), waterMat);
        waterMesh.rotation.x = -Math.PI / 2;
        waterMesh.position.set(wz.x, 0.04, wz.z);
        this.root.add(waterMesh);
        this.updaters.push((dt) => {
          waterTex.offset.y += dt * 0.28;
        });
      }
    }

    // 2. Platforms
    for (const p of config.platforms || []) {
      const tex = withTextureRepeat(
        p.kind?.includes('wood') || p.kind?.includes('bridge') || p.kind?.includes('tree') || p.kind?.includes('loft')
          ? this.textures.wood
          : this.textures.stone,
        Math.max(1, p.w / 3),
        Math.max(1, p.d / 3)
      );
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        color: p.kind === 'stepping_stone' ? 0x94a3b8 : 0xe2d5c4,
        roughness: 0.78
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, p.h, p.d), mat);
      mesh.position.set(p.x, p.y + p.h * 0.5, p.z);
      this.root.add(mesh);

      if (p.h <= 0.55) {
        this.walkables.push({
          type: 'flat',
          minX: p.x - p.w * 0.5 - 0.15,
          maxX: p.x + p.w * 0.5 + 0.15,
          minZ: p.z - p.d * 0.5 - 0.15,
          maxZ: p.z + p.d * 0.5 + 0.15,
          topY: p.y + p.h
        });
      } else {
        this._addColliderBox(p.x, p.y, p.z, p.w, p.h, p.d, {
          blocksSight: p.h > 1.8,
          walkable: true,
          tag: 'platform'
        });
      }
    }

    // 3. Ramps
    for (const r of config.ramps || []) {
      const steps = 10;
      const dh = (r.yEnd - r.yStart) / steps;
      const dd = r.length / steps;
      const mat = new THREE.MeshStandardMaterial({
        map: this.textures.wood,
        color: 0xd6b588,
        roughness: 0.8
      });
      if (config.mode !== 'push_stairs') {
        for (let i = 0; i < steps; i++) {
          const frac = (i + 0.5) / steps;
          const stepTop = r.yStart + dh * (i + 1);
          const zOffset = r.dir === 'south'
            ? -r.length * 0.5 + frac * r.length
            : r.length * 0.5 - frac * r.length;
          const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(r.w, stepTop, dd + 0.04), mat);
          stepMesh.position.set(r.x, stepTop * 0.5, r.z + zOffset);
          this.root.add(stepMesh);
        }
      }

      this.walkables.push({
        type: 'ramp',
        minX: r.x - r.w * 0.5 - 0.15,
        maxX: r.x + r.w * 0.5 + 0.15,
        minZ: r.z - r.length * 0.5 - 0.2,
        maxZ: r.z + r.length * 0.5 + 0.2,
        yStart: r.yStart,
        yEnd: r.yEnd,
        dir: r.dir
      });
    }

    // 4. Walls, Tombstones, Trees, Houses, Furniture
    for (let wi = 0; wi < (config.walls || []).length; wi++) {
      const w = config.walls[wi];
      if (w.kind === 'tombstone') {
        const tomb = createTombstone(wi % 4);
        tomb.position.set(w.x, w.y, w.z);
        tomb.scale.set(1.25, 1.35, 1.25);
        this.root.add(tomb);
        this._addColliderBox(w.x, w.y, w.z, w.w, w.h, w.d, { blocksSight: true, tag: 'tombstone' });
        continue;
      }

      if (w.kind === 'tree_trunk') {
        const tree = createTree(config.biome === 'forest' || config.mode === 'big_cat_heist' ? 'pine' : 'oak');
        tree.position.set(w.x, w.y, w.z);
        tree.scale.set(1.25, 1.3, 1.25);
        this.root.add(tree);
        this._addColliderBox(w.x, w.y, w.z, Math.min(w.w, 2.2), w.h, Math.min(w.d, 2.2), { blocksSight: true, tag: 'tree' });
        continue;
      }

      const wallTex = withTextureRepeat(
        this._pickWallTexture(w.kind, config.biome),
        Math.max(1, Math.max(w.w, w.d) / 2.5),
        Math.max(1, w.h / 2.5)
      );
      let tint = 0xffffff;
      if (w.kind === 'hedge') tint = 0x15803d;
      else if (w.kind === 'parked_car') tint = wi % 2 === 0 ? 0xef4444 : 0x3b82f6;
      else if (w.kind === 'cabana') tint = wi % 2 === 0 ? 0xf97316 : 0x06b6d4;
      else if (w.kind === 'booth') tint = wi % 2 === 0 ? 0xec4899 : 0xfacc15;
      else if (w.kind === 'crypt') tint = 0x4b5563;
      else if (w.kind === 'sofa') tint = 0x9333ea;
      else if (w.kind === 'house_building') tint = wi % 2 === 0 ? 0xfef3c7 : 0xfbcfe8;

      const mat = new THREE.MeshStandardMaterial({ map: wallTex, color: tint, roughness: 0.78 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w.w, w.h, w.d), mat);
      mesh.position.set(w.x, w.y + w.h * 0.5, w.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.root.add(mesh);

      // Realistic architectural wall cap / baseboard trim for grounded depth!
      if (w.h >= 1.8 && w.kind !== 'parked_car' && w.kind !== 'house_building') {
        const capMat = new THREE.MeshStandardMaterial({ color: config.theme.trimColor || 0xe2e8f0, roughness: 0.72 });
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w.w + 0.14, 0.14, w.d + 0.14), capMat);
        cap.position.set(w.x, w.y + w.h + 0.05, w.z);
        cap.castShadow = true;
        cap.receiveShadow = true;
        this.root.add(cap);
      }

      if (w.kind === 'house_building') {
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 });
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w.w, w.d) * 0.72, 3.2, 4), roofMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(w.x, w.y + w.h + 1.6, w.z);
        this.root.add(roof);
        // Warm glowing house windows & front door
        const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        for (const wzOff of [-2.4, 2.4]) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), winMat);
          win.position.set(w.x + (w.x < 0 ? w.w * 0.5 + 0.04 : -w.w * 0.5 - 0.04), w.y + 3.6, w.z + wzOff);
          win.rotation.y = w.x < 0 ? Math.PI / 2 : -Math.PI / 2;
          this.root.add(win);
        }
      }

      this._addColliderBox(w.x, w.y, w.z, w.w, w.h, w.d, {
        blocksSight: w.h >= 1.5,
        walkable: w.h <= 2.2,
        tag: w.kind || 'wall'
      });
    }

    // 5. Jumpable Crates (with realistic shadow casting!)
    const crateMat = new THREE.MeshStandardMaterial({ map: this.textures.crate, roughness: 0.72 });
    for (const c of config.crates || []) {
      const s = c.size || 1.45;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateMat);
      mesh.position.set(c.x, (c.y || 0) + s * 0.5, c.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.root.add(mesh);
      this._addColliderBox(c.x, c.y || 0, c.z, s, s, s, { blocksSight: true, walkable: true, tag: 'crate' });
    }

    // 5b. Realistic scattered ground details (3D grass tufts / pebbles on outdoor biomes!)
    const isOutdoor = config.biome !== 'house' && config.biome !== 'salon' && config.biome !== 'museum_gallery' && config.biome !== 'space_station';
    if (isOutdoor && config.mode !== 'opa_ruud_escape') {
      const pebbleMat = new THREE.MeshStandardMaterial({
        color: config.biome === 'snowy_alps' ? 0xe0f2fe : config.biome === 'volcano_island' ? 0x44403c : 0x64748b,
        roughness: 0.9
      });
      const tuftMat = new THREE.MeshStandardMaterial({
        color: config.biome === 'graveyard' ? 0x1e293b : config.biome === 'candy_land' ? 0xf472b6 : 0x16a34a,
        roughness: 0.88
      });
      const hw = config.arenaSize.width * 0.44;
      const hd = config.arenaSize.depth * 0.44;
      for (let i = 0; i < 28; i++) {
        const ang = (i * 137.5 * Math.PI) / 180;
        const r = ((i * 7 + (config.seed || 1)) % 100) / 100;
        const gx = Math.cos(ang) * hw * (0.25 + r * 0.72);
        const gz = Math.sin(ang) * hd * (0.25 + r * 0.72);
        const isTuft = i % 2 === 0;
        const detail = new THREE.Mesh(
          isTuft ? new THREE.ConeGeometry(0.24, 0.34, 5) : new THREE.DodecahedronGeometry(0.18, 0),
          isTuft ? tuftMat : pebbleMat
        );
        detail.position.set(gx, isTuft ? 0.16 : 0.08, gz);
        detail.scale.set(1 + (i % 3) * 0.25, isTuft ? 1 : 0.55, 1);
        detail.receiveShadow = true;
        this.root.add(detail);
      }
    }

    // 6. Decorative Props
    for (const pr of config.props || []) {
      this._spawnDecorProp(pr, config);
    }

    // 7. Tutorial signs (Level 1)
    for (const sign of config.tutorialSigns || []) {
      this._spawnTutorialSign(sign);
    }
  }

  _buildRichWorldToys(config) {
    // 1. Rich Biome Props (fountains, bookshelves, TVs, couches, flower gardens, streetlights, gnomes, picnic tables, chairs!)
    for (const rp of config.richProps || []) {
      const y = rp.y || 0;
      let obj = null;
      if (rp.type === 'fountain') {
        obj = createFountain();
        this._addColliderBox(rp.x, y, rp.z, 3.0, 2.2, 3.0, { blocksSight: false, tag: 'fountain' });
      } else if (rp.type === 'bench' || rp.type === 'armchair' || rp.type === 'beach_chair' || rp.type === 'throne') {
        const ch = createChair(rp.type);
        obj = ch.group;
        this._addColliderBox(rp.x, y, rp.z, 1.5, 1.1, 1.4, { blocksSight: false, walkable: true, tag: 'chair_decor' });
      } else {
        obj = createRichProp(rp.type);
        if (rp.type === 'bookshelf' || rp.type === 'couch' || rp.type === 'picnic_table') {
          this._addColliderBox(rp.x, y, rp.z, 1.9, 1.5, 1.4, {
            blocksSight: rp.type === 'bookshelf',
            walkable: rp.type !== 'bookshelf',
            tag: rp.type
          });
        }
      }
      if (!obj) continue;
      obj.position.set(rp.x, y, rp.z);
      if (typeof rp.yaw === 'number') obj.rotation.y = rp.yaw;
      this.root.add(obj);
      if (obj.userData?.update) {
        this.updaters.push((dt, t) => obj.userData.update(dt, t));
      }
    }

    // 2. Bouncy 3D Trampolines!
    for (const tr of config.trampolines || []) {
      const tramp = createTrampoline();
      tramp.position.set(tr.x, tr.y || 0, tr.z);
      this.root.add(tramp);
      const tag = createNameTagSprite('🦘 JUMP PAD', { borderColor: '#22d3ee' });
      tag.position.set(0, 1.25, 0);
      tramp.add(tag);
      this.updaters.push((dt, t) => tramp.userData?.update?.(dt, t));
      this.trampolines.push({
        group: tramp,
        x: tr.x,
        y: tr.y || 0,
        z: tr.z,
        power: tr.power || 13.5,
        cooldown: 0
      });
    }

    // 3. Shootable Explosive Firework/Soda Barrels!
    for (const b of config.explosiveBarrels || []) {
      const barrel = createExplosiveBarrel();
      barrel.position.set(b.x, b.y || 0, b.z);
      this.root.add(barrel);
      this.updaters.push((dt, t) => barrel.userData?.update?.(dt, t));

      const barrelObj = {
        group: barrel,
        pos: new THREE.Vector3(b.x, b.y || 0, b.z),
        exploded: false
      };
      const hitbox = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58, 0.58, 1.35, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 0.65;
      hitbox.userData.barrel = barrelObj;
      barrel.add(hitbox);
      this.shootables.push(hitbox);
      this.barrels.push(barrelObj);
    }

    // 4. Interactive Distraction Radios!
    for (let ri = 0; ri < (config.distractionRadios || []).length; ri++) {
      const r = config.distractionRadios[ri];
      const radio = createDistractionRadio();
      radio.position.set(r.x, r.y || 0, r.z);
      this.root.add(radio);
      const tag = createNameTagSprite('📻 Distraction Radio [E]', { borderColor: '#f59e0b' });
      tag.position.set(0, 1.4, 0);
      radio.add(tag);
      this.updaters.push((dt, t) => radio.userData?.update?.(dt, t));

      const radioObj = { group: radio, pos: new THREE.Vector3(r.x, r.y || 0, r.z), cooldown: 0 };
      this.radios.push(radioObj);

      this.interactables.push({
        id: `radio_${ri}`,
        pos: radioObj.pos,
        radius: 3.4,
        label: '[E / Click] Play Radio to Lure Oma chi!',
        clickMesh: radio,
        canUse: () => radioObj.cooldown <= 0 && !this.cutsceneActive,
        onUse: () => this._activateRadio(radioObj)
      });
    }

    // 5. Collectible Spinning 3D Golden Bonus Coins!
    for (const c of config.bonusCoins || []) {
      const coin = createBonusCoin();
      coin.position.set(c.x, c.y || 1.15, c.z);
      this.root.add(coin);
      this.updaters.push((dt, t) => {
        if (coin.visible) coin.userData?.update?.(dt, t);
      });
      this.bonusCoins.push({
        group: coin,
        pos: new THREE.Vector3(c.x, c.y || 1.15, c.z),
        value: c.value || 100,
        collected: false
      });
    }

    // 6. Patrolling Glowing-Eyed Mini Spiders!
    for (const ms of config.miniSpiders || []) {
      const sp = createMiniSpider();
      sp.group.position.set(ms.x, 0, ms.z);
      this.root.add(sp.group);
      const spObj = {
        controller: sp,
        group: sp.group,
        alive: true,
        speed: ms.speed || 3.4,
        patrolPoints: ms.patrolPoints || [{ x: ms.x, z: ms.z }],
        patrolIdx: 0,
        biteCooldown: 0
      };
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.75, 0.95),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = 0.35;
      hitbox.userData.miniSpider = spObj;
      sp.group.add(hitbox);
      this.shootables.push(hitbox);
      this.miniSpiders.push(spObj);
    }
  }

  _activateRadio(radioObj) {
    radioObj.cooldown = 8.5;
    radioObj.group.userData?.setPlaying?.(true);
    this.audio.playRadioLure();
    this.ui.showToast('📻 Music blasting! Oma chi is going to check out the radio!', 'success');
    this.lureTarget = { x: radioObj.pos.x, z: radioObj.pos.z, timer: 5.5, radio: radioObj };

    const oma = this.npcs.find(n => n.isOmaChi && n.alive && !n.enragedSpider);
    if (oma) {
      // Distracting her resets her 3-second search scan!
      oma.scanTimer = 0;
      oma.isScanning = false;
      oma.scanWarned = false;
      if (oma.visionCone && !this._isAlwaysStealthMode()) oma.visionCone.visible = false;
      this.ui.showSubtitle('Oma chi', 'Hey! Who turned on that loud radio?! Let me turn it off!', 3.6);
    }
  }

  _explodeBarrel(barrelObj, origin) {
    if (barrelObj.exploded) return;
    barrelObj.exploded = true;
    barrelObj.group.visible = false;

    this.audio.playBarrelBoom();
    this.weaponEffects.triggerShot('explosion', origin || barrelObj.pos, barrelObj.pos, null, { skipAudio: true });
    this.ui.showToast('💥 KABOOM!! Explosive Barrel detonated!', 'success');

    // Damage & blast nearby NPCs!
    for (const npc of this.npcs) {
      if (!npc.alive || npc.cfg.invincibleAct1 || npc.cfg.friendlyUntilFed) continue;
      const d = dist2D(barrelObj.pos.x, barrelObj.pos.z, npc.group.position.x, npc.group.position.z);
      if (d < 8.0) {
        this._damageNpc(npc, 2, 'explosion');
      }
    }
    // Pop nearby Mini Spiders!
    for (const sp of this.miniSpiders) {
      if (!sp.alive) continue;
      if (dist2D(barrelObj.pos.x, barrelObj.pos.z, sp.group.position.x, sp.group.position.z) < 8.0) {
        sp.alive = false;
        sp.group.visible = false;
      }
    }
    // Chain reaction to adjacent barrels!
    for (const other of this.barrels) {
      if (!other.exploded && dist2D(barrelObj.pos.x, barrelObj.pos.z, other.pos.x, other.pos.z) < 5.5) {
        setTimeout(() => this._explodeBarrel(other, barrelObj.pos), 180);
      }
    }
  }

  _spawnDecorProp(pr, config) {
    const y = pr.y || 0;
    switch (pr.type) {
      case 'tree':
      case 'palm': {
        const style = config.biome === 'forest' ? 'pine' : 'oak';
        const t = createTree(style);
        t.position.set(pr.x, y, pr.z);
        this.root.add(t);
        break;
      }
      case 'dead_tree': {
        const t = createTree('dead');
        t.position.set(pr.x, y, pr.z);
        t.scale.set(1.2, 1.3, 1.2);
        this.root.add(t);
        break;
      }
      case 'bed': {
        if (config.mode === 'opa_ruud_escape') break;
        const bed = createBed(false);
        bed.position.set(pr.x, y, pr.z);
        this.root.add(bed);
        break;
      }
      case 'rug': {
        const rug = new THREE.Mesh(
          new THREE.BoxGeometry(4.6, 0.04, 3.6),
          new THREE.MeshStandardMaterial({ map: this.textures.carpet, color: 0xf472b6, roughness: 0.95 })
        );
        rug.position.set(pr.x, y + 0.02, pr.z);
        this.root.add(rug);
        break;
      }
      case 'lantern':
      case 'dim_lantern': {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.11, 2.2, 6),
          new THREE.MeshStandardMaterial({ color: 0x1f2937 })
        );
        post.position.set(pr.x, y + 1.1, pr.z);
        this.root.add(post);
        const bulbColor = pr.type === 'dim_lantern' ? 0xfef08a : 0xfbbf24;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: bulbColor }));
        bulb.position.set(pr.x, y + 2.25, pr.z);
        this.root.add(bulb);
        if (config.nightMode || config.horrorMode) {
          const pl = new THREE.PointLight(bulbColor, pr.type === 'dim_lantern' ? 2.8 : 2.2, 10);
          pl.position.set(pr.x, y + 2.3, pr.z);
          this.root.add(pl);
        }
        break;
      }
      case 'flowerbed':
      case 'bush': {
        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.15, 0),
          new THREE.MeshStandardMaterial({ color: pr.type === 'flowerbed' ? 0x22c55e : 0x166534, roughness: 0.9 })
        );
        bush.scale.set(1.2, 0.75, 1.2);
        bush.position.set(pr.x, y + 0.65, pr.z);
        this.root.add(bush);
        break;
      }
      case 'road_strip': {
        const road = new THREE.Mesh(
          new THREE.PlaneGeometry(7.2, 74),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
        );
        road.rotation.x = -Math.PI / 2;
        road.position.set(pr.x, 0.03, pr.z);
        this.root.add(road);
        const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        for (let sz = -28; sz <= 42; sz += 5.5) {
          const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 2.4), stripeMat);
          dash.rotation.x = -Math.PI / 2;
          dash.position.set(pr.x, 0.04, sz);
          this.root.add(dash);
        }
        break;
      }
      case 'table': {
        const top = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 0.12, 1.4),
          new THREE.MeshStandardMaterial({ map: this.textures.wood, color: 0x92400e })
        );
        top.position.set(pr.x, y + 0.85, pr.z);
        this.root.add(top);
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.14, 0.85, 8),
          new THREE.MeshStandardMaterial({ color: 0x78350f })
        );
        leg.position.set(pr.x, y + 0.42, pr.z);
        this.root.add(leg);
        break;
      }
      case 'mailbox': {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.7), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
        m.position.set(pr.x, y + 1.15, pr.z);
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), new THREE.MeshStandardMaterial({ color: 0x78350f }));
        p.position.set(pr.x, y + 0.55, pr.z);
        this.root.add(m, p);
        break;
      }
      default: {
        const rp = createRichProp(pr.type === 'tv' ? 'tv_stand' : pr.type === 'sofa' ? 'couch' : 'gnome');
        rp.position.set(pr.x, y, pr.z);
        this.root.add(rp);
        if (rp.userData?.update) this.updaters.push((dt, t) => rp.userData.update(dt, t));
        break;
      }
    }
  }

  _spawnTutorialSign(sign) {
    const group = new THREE.Group();
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.5, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x78350f })
    );
    post.position.y = 0.75;
    group.add(post);

    const tex = createTutorialSignTexture(sign.title, [sign.text]);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.45, 0.12),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })
    );
    board.position.y = 1.9;
    group.add(board);

    group.position.set(sign.x, sign.y || 0, sign.z);
    this.root.add(group);
  }

  _createVisionConeMesh(range, halfAngle, color = 0xff2244) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    const segs = 16;
    for (let i = 0; i <= segs; i++) {
      const a = -halfAngle + (i / segs) * (halfAngle * 2);
      shape.lineTo(Math.sin(a) * range, Math.cos(a) * range);
    }
    shape.closePath();

    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.08;
    return mesh;
  }

  _createEscapeGate(gateCfg, isHorror = false) {
    const group = new THREE.Group();
    const w = gateCfg.width || 4.4;
    const h = 3.8;
    const pillarMat = new THREE.MeshStandardMaterial({
      color: isHorror ? 0x1f2937 : 0x334155,
      metalness: 0.5,
      roughness: 0.5
    });

    const leftP = new THREE.Mesh(new THREE.BoxGeometry(0.45, h, 0.45), pillarMat);
    leftP.position.set(-w * 0.5, h * 0.5, 0);
    const rightP = new THREE.Mesh(new THREE.BoxGeometry(0.45, h, 0.45), pillarMat);
    rightP.position.set(w * 0.5, h * 0.5, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.45, 0.5), pillarMat);
    topBar.position.set(0, h, 0);
    group.add(leftP, rightP, topBar);

    const portalColor = isHorror ? 0xffffff : 0x22c55e;
    const portalMat = new THREE.MeshBasicMaterial({
      color: portalColor,
      transparent: true,
      opacity: isHorror ? 0.52 : 0.42,
      side: THREE.DoubleSide
    });
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.3, h - 0.2), portalMat);
    portal.position.set(0, h * 0.5, 0);
    group.add(portal);

    const light = new THREE.PointLight(portalColor, isHorror ? 5.5 : 4.0, 16);
    light.position.set(0, 2.2, 0.8);
    group.add(light);

    const tag = createNameTagSprite(isHorror ? '✨ ESCAPE GATE ✨' : '🚪 SAFE EXIT', {
      borderColor: isHorror ? '#ffffff' : '#4ade80'
    });
    tag.position.set(0, h + 0.85, 0);
    group.add(tag);

    group.position.set(gateCfg.x, gateCfg.y || 0, gateCfg.z);
    this.root.add(group);
    this.escapeGateMesh = group;

    this.updaters.push((dt, t) => {
      portalMat.opacity = (isHorror ? 0.45 : 0.34) + Math.sin(t * 4.5) * 0.14;
    });
    return group;
  }

  _isAlwaysStealthMode() {
    const m = this.config?.mode;
    return (
      m === 'spider_stealth' ||
      m === 'graveyard_finale' ||
      m === 'dog_sneak' ||
      m === 'dog_mission' ||
      m === 'big_cat_heist' ||
      (m === 'stork_and_spider_night' && this.act === 2)
    );
  }

  _buildEntities(config) {
    for (const tCfg of config.targets || []) {
      const isOma = tCfg.role === 'omaChi';
      let controller;
      if (isOma) {
        const chosenOutfit = tCfg.outfit || config.bossOutfit || this.equippedOutfit;
        const startSpider = Boolean(tCfg.spider || (config.spiderOma && config.mode !== 'stork_and_spider_night'));
        const startCreepy = Boolean(tCfg.creepySmile || config.creepySmile || startSpider);
        const startRedLights = Boolean(tCfg.redGlowAura || config.redGlowAura || config.mode === 'graveyard_finale');
        controller = createOmaChi({
          outfitId: chosenOutfit,
          spiderMode: startSpider,
          creepy: startCreepy,
          redLights: startRedLights,
          lyingInBed: Boolean(tCfg.sleepingInBed),
          useCustomFace: Boolean(this.useCustomFace && !startCreepy)
        });
      } else {
        controller = createOpaRuud({
          angry: config.mode === 'opa_ruud_escape'
        });
      }

      const startPos = new THREE.Vector3(tCfg.x, tCfg.y || 0, tCfg.z);
      if (config.mode === 'opa_ruud_escape' && tCfg.role === 'opaRuud') {
        startPos.set(0, 0, 7.2);
      }

      controller.group.position.copy(startPos);
      if (typeof tCfg.yaw === 'number') {
        controller.group.rotation.y = tCfg.yaw;
      }
      // Apply Giant Oma chi / Tiny Oma chi gameplay modifier scale!
      if (isOma && config.modifierData?.omaScale) {
        controller.group.scale.setScalar(config.modifierData.omaScale);
      }
      this.root.add(controller.group);

      const maxHp = Math.max(1, tCfg.hp || (config.mode === 'boss_arena' ? 3 : 1));
      controller.setHpBar?.(maxHp, maxHp);

      const npc = {
        id: tCfg.id,
        role: tCfg.role,
        isOmaChi: isOma,
        forcedOutfit: Boolean(tCfg.outfit || config.bossOutfit),
        cfg: tCfg,
        controller,
        group: controller.group,
        baseY: startPos.y,
        alive: true,
        hp: maxHp,
        maxHp,
        patrol: Boolean(tCfg.patrol),
        patrolPoints: tCfg.patrolPoints ? tCfg.patrolPoints.map(p => ({ ...p })) : [],
        patrolIdx: 0,
        speed: tCfg.speed || 3.2,
        visionRange: tCfg.visionRange || (config.mode === 'graveyard_finale' ? 16.5 : 14.5),
        visionHalfAngle: config.mode === 'graveyard_finale' ? 0.60 : 0.56,
        visionCone: null,
        stealthActive: false,
        // 3-second search scan & spider transformation state!
        scanTimer: 0,
        isScanning: false,
        scanWarned: false,
        scanBaseYaw: 0,
        enragedSpider: false,
        enragedChaseSpeed: Math.max(5.3, (tCfg.speed || 3.6) * 1.48),
        dodgePhase: Math.random() * Math.PI * 2,
        prankSpinTimer: 0,
        prankLaunchTimer: 0,
        stunTimer: 0,
        setSpiderMode: (b) => controller.setSpiderMode?.(b),
        setHitState: (state) => {
          controller.setHitFlash?.();
          if (state === 'spider' && isOma) controller.setSpiderMode?.(true);
        }
      };

      // Attach vision cone to Oma chi for stealth modes AND 3-second search scans!
      const needsCone = isOma && (
        this._isAlwaysStealthMode() ||
        config.mode === 'underwater_cat' ||
        config.mode === 'stork_and_spider_night' ||
        Boolean(config.scanInterval)
      );
      if (needsCone) {
        const coneColor = (config.mode === 'graveyard_finale' || config.mode === 'spider_stealth')
          ? 0xff1133
          : 0xfacc15;
        npc.visionCone = this._createVisionConeMesh(npc.visionRange, npc.visionHalfAngle, coneColor);
        const alwaysOn = this._isAlwaysStealthMode();
        npc.visionCone.visible = alwaysOn;
        npc.stealthActive = alwaysOn;
        controller.group.add(npc.visionCone);
      }

      // Tighter, skill-rewarding hitbox! (horizontal box when sleeping in bed)
      const isSleeping = Boolean(tCfg.sleepingInBed);
      const hitbox = new THREE.Mesh(
        isSleeping ? new THREE.BoxGeometry(1.85, 1.15, 2.05) : new THREE.BoxGeometry(0.92, 2.05, 0.85),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitbox.position.y = isSleeping ? 0.45 : 1.02;
      hitbox.userData.npc = npc;
      controller.group.add(hitbox);
      this.shootables.push(hitbox);

      this.npcs.push(npc);
    }
  }

  _setupModeSpecifics(config) {
    switch (config.mode) {
      case 'tutorial': {
        this.ui.showSubtitle('Oma chi', 'Hehehe! Walk behind this wall and try to hit me!', 5.0);
        break;
      }

      case 'bedroom_sneak': {
        const catCfg = config.talkingCat;
        const cat = createCat({
          color: 0xf97316,
          label: 'Cat',
          speechText: catCfg.line
        });
        cat.group.position.set(catCfg.x, 0, catCfg.z);
        cat.group.rotation.y = 0.5;
        this.root.add(cat.group);
        this.updaters.push((dt, t) => cat.update(dt, t, false));

        const oma = this.npcs.find(n => n.isOmaChi);
        if (oma) {
          oma.controller.setLying(true);
          oma.group.position.set(config.bedPos.x, 0.72, config.bedPos.z);
          const zzz = createSpeechBubbleSprite('Zzz... 🕷️ Zzz...');
          zzz.position.set(0, 1.5, 0);
          oma.group.add(zzz);
          oma.zzzSprite = zzz;
          this.updaters.push((dt, t) => {
            if (zzz.visible) zzz.position.y = 1.45 + Math.sin(t * 2.2) * 0.18;
          });
        }

        this.ui.showSubtitle('Cat', catCfg.line, 7.5);
        this.audio.playCatMeow();
        this.audio.speakLine(catCfg.line, { pitch: 1.35, rate: 1.04 });
        break;
      }

      case 'push_stairs': {
        const sc = config.staircase;
        const stepH = (sc.topY - sc.bottomY) / sc.steps;
        const stepD = Math.abs(sc.endZ - sc.startZ) / sc.steps;
        const stairs = createStaircase(sc.steps, sc.width, stepH, stepD);
        stairs.position.set(0, 0, sc.endZ);
        this.root.add(stairs);

        const oma = this.npcs.find(n => n.isOmaChi);
        if (oma) {
          oma.group.rotation.y = Math.PI;
          this.interactables.push({
            id: 'push_oma',
            pos: oma.group.position,
            radius: 3.3,
            label: '[E / Click] PUSH Oma chi down the stairs!',
            clickMesh: this.shootables[0],
            canUse: () => oma.alive && !this.cutsceneActive,
            onUse: () => this._triggerStairsPushCutscene(oma)
          });
        }
        this.ui.showSubtitle('Oma chi', 'Hmph! Who left dust on my upstairs landing?!', 5.0);
        break;
      }

      case 'worm_chocolate': {
        const counter = createKitchenCounterWithWormChocolate();
        counter.position.set(config.kitchenPos.x, 0, config.kitchenPos.z - 1.1);
        this.root.add(counter);
        if (counter.userData?.update) {
          this.updaters.push((dt, t) => counter.userData.update(dt, t));
        }

        const chocPos = new THREE.Vector3(config.kitchenPos.x, 1.05, config.kitchenPos.z - 1.1);
        this.interactables.push({
          id: 'pickup_chocolate',
          pos: chocPos,
          radius: 4.8,
          label: '[E / Click] Grab Worm Chocolate!',
          clickMesh: counter.userData?.chocolate || counter,
          canUse: () => {
            const oma = this.npcs.find(n => n.isOmaChi);
            return oma && !oma.alive && !this.flags.chocolatePickedUp;
          },
          onUse: () => {
            this.flags.chocolatePickedUp = true;
            if (counter.userData?.chocolate) counter.userData.chocolate.visible = false;
            this._setHeldItem('chocolate');
            this.audio.playCoin();
            this.ui.showSubtitle('You', config.dialogue.pickupChocolate, 4.5);
            this._refreshObjectives();
          }
        });

        const opa = this.npcs.find(n => n.role === 'opaRuud');
        if (opa) {
          this.interactables.push({
            id: 'give_chocolate',
            pos: opa.group.position,
            radius: 5.2,
            label: '[E / Click] Give Worm Chocolate to Opa Ruud!',
            clickMesh: this.shootables.find(s => s.userData.npc === opa),
            canUse: () => this.flags.chocolatePickedUp && !this.flags.chocolateDelivered && !this.cutsceneActive,
            onUse: () => this._triggerWormChocolateSpitCutscene(opa)
          });
        }
        this.ui.showSubtitle('Oma chi', config.dialogue.omaCooking, 5.0);
        break;
      }

      case 'stork_and_spider_night': {
        const stork = createStork();
        stork.group.position.set(config.birdPos.x, 0.05, config.birdPos.z);
        this.root.add(stork.group);
        this.updaters.push((dt, t) => stork.update(dt, t, this.act === 2));

        const gate = this._createEscapeGate(config.escapeGate, false);
        gate.visible = false;

        this.currentActText = 'ACT 1: SAVE THE STORK';
        this.ui.showSubtitle('Oma chi', 'SHOO!! That stork is eating our pond fish! Get it, Opa Ruud!', 5.0);
        this.audio.playStorkSquawk();
        break;
      }

      case 'big_cat_heist': {
        const neighbor = createNeighbor();
        neighbor.group.position.set(config.neighborPos.x, 0, config.neighborPos.z);
        neighbor.setSpeech('Please find my cat in the forest!');
        this.root.add(neighbor.group);
        this.updaters.push((dt, t) => neighbor.update(dt, t));

        const car = createCar();
        car.group.position.set(config.carPos.x, 0, config.carPos.z);
        car.group.rotation.y = Math.PI;
        this.carYaw = Math.PI;
        this.root.add(car.group);
        this.car = car;

        const cage = createCage();
        cage.position.set(config.catPos.x, 0, config.catPos.z);
        this.root.add(cage);
        const cat = createCat({ color: 0xf59e0b, label: "Neighbor's Cat", speechText: 'Meow! Help me!' });
        cat.group.position.set(config.catPos.x, 0.05, config.catPos.z);
        this.root.add(cat.group);
        this.updaters.push((dt, t) => cat.update(dt, t, false));

        this.interactables.push(
          {
            id: 'drive_car',
            pos: car.group.position,
            radius: 4.2,
            label: '[E] Drive Your Car',
            canUse: () => !this.isDriving && !this.cutsceneActive,
            onUse: () => this._enterCar()
          },
          {
            id: 'rescue_forest_cat',
            pos: cat.group.position,
            radius: 3.8,
            label: "[E] Rescue Neighbor's Cat!",
            canUse: () => !this.flags.catRescued && !this.isDriving,
            onUse: () => {
              this.flags.catRescued = true;
              cat.group.visible = false;
              cage.visible = false;
              this._setHeldItem('cat');
              this.audio.playCatMeow();
              this.audio.playCoin();
              this.ui.showSubtitle('Cat', config.dialogue.catFound, 5.5);
              this._refreshObjectives();
            }
          },
          {
            id: 'return_cat_neighbor',
            pos: neighbor.group.position,
            radius: 4.6,
            label: '[E] Return Cat & Expose Oma chi & Opa Ruud!',
            canUse: () => this.flags.catRescued && !this.flags.catReturnedToNeighbor && !this.isDriving,
            onUse: () => {
              this.flags.catReturnedToNeighbor = true;
              this._setHeldItem(null);
              cat.group.visible = true;
              cat.group.position.set(config.neighborPos.x + 1.4, 0, config.neighborPos.z + 0.5);
              cat.setSpeech('Purrr! Thank you!');
              neighbor.setSpeech('Oma chi & Opa Ruud STOLE my cat?! Get them!');
              this.audio.playVictory();
              this.ui.showSubtitle('Neighbor', config.dialogue.neighborExposed, 6.0);

              const oma = this.npcs.find(n => n.isOmaChi);
              if (oma) {
                oma.patrol = false;
                oma.stealthActive = false;
                if (oma.visionCone) oma.visionCone.visible = false;
                oma.group.position.set(config.omaYardPos.x - 1.5, 0, config.omaYardPos.z - 1.5);
              }
              this._refreshObjectives();
            }
          }
        );

        this.ui.showSubtitle('Neighbor', config.dialogue.neighborIntro, 6.5);
        break;
      }

      case 'bucket_prank': {
        const waterBucket = createBucket('water');
        waterBucket.position.set(config.buckets.water.x, 0.92, config.buckets.water.z);
        this.root.add(waterBucket);

        const slimeBucket = createBucket('slime');
        slimeBucket.position.set(config.buckets.slime.x, 0.92, config.buckets.slime.z);
        this.root.add(slimeBucket);

        const waterTag = createNameTagSprite('💧 WATER BUCKET', { borderColor: '#38bdf8' });
        waterTag.position.set(0, 1.0, 0);
        waterBucket.add(waterTag);

        const slimeTag = createNameTagSprite('🟢 SLIME BUCKET', { borderColor: '#4ade80' });
        slimeTag.position.set(0, 1.0, 0);
        slimeBucket.add(slimeTag);

        const oma = this.npcs.find(n => n.isOmaChi);
        this.interactables.push(
          {
            id: 'bucket_water',
            pos: waterBucket.position,
            radius: 3.2,
            label: '[E / Click] Throw Water Bucket 💧',
            clickMesh: waterBucket,
            canUse: () => !this.cutsceneActive,
            onUse: () => this.handlePrankChoice('water')
          },
          {
            id: 'bucket_slime',
            pos: slimeBucket.position,
            radius: 3.2,
            label: '[E / Click] Throw Slime Bucket 🟢',
            clickMesh: slimeBucket,
            canUse: () => !this.cutsceneActive,
            onUse: () => this.handlePrankChoice('slime')
          },
          {
            id: 'prank_choice_oma',
            pos: oma.group.position,
            radius: 4.5,
            label: '[E / Click] Choose Bucket Prank on Oma chi!',
            clickMesh: this.shootables[0],
            canUse: () => !this.cutsceneActive && !this.flags.prankChoiceOpen,
            onUse: () => {
              this.flags.prankChoiceOpen = true;
              this.ui.showScreen('prank');
            }
          }
        );

        this.ui.showSubtitle('Oma chi', 'Ah, my living room floor is SO spotless! Nobody better spill anything!', 5.0);
        break;
      }

      case 'dog_sneak':
      case 'dog_mission': {
        this._spawnDogs(config);
        this._spawnDogTargetMarker(config.dogTarget);
        this.stealthVisible = true;
        this.ui.showSubtitle('Ozzy & Pepper', 'Woof! Lead us quietly to the target spot without Oma chi seeing!', 5.5);
        this.audio.playDogBark(1.0);
        setTimeout(() => this.audio.playDogBark(1.28), 220);
        break;
      }

      case 'underwater_cat': {
        const cat = createCat({ color: 0xf97316, label: 'Help! Cat Underwater!', speechText: 'Blub... Meow!!' });
        cat.group.position.set(config.catPos.x, 0.08, config.catPos.z);
        this.root.add(cat.group);

        const bubbles = [];
        const bMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.8 });
        for (let i = 0; i < 8; i++) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), bMat);
          b.position.set(
            config.catPos.x + (Math.random() - 0.5) * 1.1,
            0.1 + Math.random() * 1.2,
            config.catPos.z + (Math.random() - 0.5) * 1.1
          );
          this.root.add(b);
          bubbles.push(b);
        }

        const oma = this.npcs.find(n => n.isOmaChi);
        const opa = this.npcs.find(n => n.role === 'opaRuud');
        if (oma) {
          oma.group.rotation.y = Math.PI;
          oma.visionRange = 26;
          oma.visionHalfAngle = 0.68;
        }
        if (opa) opa.group.rotation.y = Math.PI;

        this.updaters.push((dt, t) => {
          cat.group.position.y = this.flags.catRescued ? 0.5 : 0.02 + Math.sin(t * 7) * 0.14;
          cat.update(dt, t, false);
          for (const b of bubbles) {
            b.position.y += dt * 1.4;
            if (b.position.y > 1.5) b.position.y = 0.1;
          }
        });

        this.interactables.push({
          id: 'rescue_underwater_cat',
          pos: cat.group.position,
          radius: 4.5,
          label: '[E] Pull Cat Out of Water!',
          canUse: () => this.npcs.every(n => !n.alive) && !this.flags.catRescued,
          onUse: () => {
            this.flags.catRescued = true;
            this.audio.playCatMeow();
            this._winLevel();
          }
        });

        this.stealthVisible = true;
        this.ui.showSubtitle('Oma chi', 'Hold still, kitty! Wait... I will check behind me every 3 seconds!', 5.0);
        break;
      }

      case 'opa_ruud_escape': {
        this._buildLevel99VentsAndRoom(config);
        this.currentActText = 'ACT 1: OPA RUUD IS FURIOUS!';
        this.audio.playOpaAngry();
        this.ui.showSubtitle('Opa Ruud', config.dialogue.chaseLine, 5.5);
        this.audio.speakLine(config.dialogue.chaseLine, { pitch: 0.72, rate: 1.05, interrupt: true });
        break;
      }

      case 'graveyard_finale': {
        this._createEscapeGate(config.escapeGate, true);
        this.stealthVisible = true;
        this.ui.showSubtitle('Oma chi', 'Hehehehehe... no gun left! Hide behind the tombstones if you dare!', 6.0);
        this.audio.playCreepyLaugh();
        break;
      }

      // === Campaign Modes for Levels 10..97 ===
      case 'save_cat':
      case 'boss_arena': {
        if (config.catPos) this._spawnCageCat(config.catPos);
        if (config.birdPos) this._spawnProtectedBird(config.birdPos, config.birdType);
        if (config.prankChair || config.prankPos) this._spawnChairPrankSpot(config.prankChair, config.prankPos, config.prankType);
        break;
      }

      case 'save_bird': {
        if (config.birdPos) this._spawnProtectedBird(config.birdPos, config.birdType);
        break;
      }

      case 'feed_fish': {
        this._spawnFishFeedingSpots(config.fishSpots || []);
        break;
      }

      case 'prank_setup': {
        if (config.prankChair || config.prankPos) this._spawnChairPrankSpot(config.prankChair, config.prankPos, config.prankType);
        break;
      }

      case 'spider_stealth': {
        this._createEscapeGate(config.escapeGate, false);
        this.stealthVisible = true;
        this.ui.showSubtitle('Oma chi', 'Sssskitter... hide behind the walls or I will catch you!', 4.5);
        break;
      }

      case 'oven_finale': {
        // LEVEL 101 GRAND FINALE: PUT OMA CHI IN THE GIANT KITCHEN OVEN!
        const op = config.ovenPos || { x: 0, y: 0, z: -21.0 };
        const oven = createGiantOven();
        oven.group.position.set(op.x, op.y, op.z);
        this.root.add(oven.group);
        this.giantOven = oven;
        this._addColliderBox(op.x, op.y, op.z, 3.6, 3.5, 2.6, { blocksSight: true, tag: 'giant_oven' });

        // Dizzy spinning stars halo above Oma chi once she's stunned!
        const dizzyRing = new THREE.Group();
        const starMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        for (let s = 0; s < 5; s++) {
          const ang = (s / 5) * Math.PI * 2;
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), starMat);
          star.position.set(Math.cos(ang) * 0.55, 0, Math.sin(ang) * 0.55);
          dizzyRing.add(star);
        }
        dizzyRing.visible = false;
        this.root.add(dizzyRing);

        const omaNpc = this.npcs.find(n => n.isOmaChi);
        const pickupInter = {
          id: 'pickup_oma',
          pos: omaNpc ? omaNpc.group.position.clone() : new THREE.Vector3(0, 1, -8),
          radius: 4.2,
          label: '[E / X] Pick Up Stunned Oma chi!',
          canUse: () => Boolean(this.flags.omaStunned && !this.flags.carryingOma && !this.flags.omaInOven),
          onUse: () => {
            this.flags.carryingOma = true;
            dizzyRing.visible = false;
            this.audio.playCoin();
            this.ui.showSubtitle('Oma chi', "HEY!! PUT ME DOWN!! DON'T PUT ME IN THE OVEN!!", 4.5);
            this.ui.showToast('🔥 Carrying Oma chi! Run to the GIANT OVEN and press [E]!', 'success');
            this._refreshObjectives();
          }
        };
        this.interactables.push(pickupInter);

        const ovenClickBox = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 3.4, 2.8),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        ovenClickBox.position.set(op.x, 1.7, op.z + 0.5);
        this.root.add(ovenClickBox);

        this.interactables.push({
          id: 'shove_oven',
          pos: new THREE.Vector3(op.x, 1.4, op.z + 2.2),
          radius: 4.8,
          label: '[E / Click Oven] SHOVE OMA CHI IN THE OVEN!! 🔥',
          clickMesh: ovenClickBox,
          canUse: () => !this.flags.omaInOven,
          onUse: () => {
            if (!this.flags.carryingOma) {
              this.audio.playError();
              this.ui.showToast(
                this.flags.omaStunned
                  ? '💫 Walk up to stunned Oma chi and press [E] to pick her up first!'
                  : '🔫 Shoot Oma chi to stun her first, then pick her up and shove her in!',
                'warn'
              );
              return;
            }
            // SHOVE OMA CHI INTO THE OVEN & START 10-SECOND BAKE COUNTDOWN!! (Player stays free to watch!)
            this.flags.carryingOma = false;
            this.flags.omaInOven = true;
            this.flags.ovenBakeTimer = 10.0;
            this.flags.ovenBakeDone = false;
            this.flags.ashWinTimer = null;
            this.flags.lastBakeSec = 10;
            if (omaNpc) {
              omaNpc.group.position.set(op.x, 0.45, op.z + 0.05);
              omaNpc.group.rotation.set(0, 0, 0);
              omaNpc.controller.setSitting?.(true);
            }
            oven.setDoorOpen(false);
            oven.setShake(1.25);
            this.audio.playOvenSlam();
            this.ui.showSubtitle('Oma chi', "NOOOO!! IT'S TOO HOT IN HERE!! 10 SECONDS TILL ASH!! 🔥", 3.5);
            this.ui.showToast('🔥 SLAM!! Baking Oma chi... 10 seconds!', 'success');
            this._refreshObjectives();
          }
        });

        // 3D Pile of Ash (revealed inside the open oven after 10 seconds!)
        const ashGroup = new THREE.Group();
        const ashMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.96, metalness: 0.05 });
        const ashLightMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.95 });
        const ashMound = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.52, 14), ashMat);
        ashMound.position.set(0, 0.26, 0);
        const ashBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.14, 16), ashLightMat);
        ashBase.position.set(0, 0.07, 0);
        ashGroup.add(ashMound, ashBase);
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + (a % 3) * 0.04, 0), a % 2 === 0 ? ashMat : ashLightMat);
          lump.position.set(Math.cos(ang) * 0.55, 0.12, Math.sin(ang) * 0.55);
          ashGroup.add(lump);
        }
        const ashTag = createNameTagSprite('💨 PILE OF ASH (OMA CHI)', { borderColor: '#9ca3af' });
        ashTag.position.set(0, 1.35, 0.35);
        ashGroup.add(ashTag);
        ashGroup.position.set(op.x, 0.48, op.z + 0.15);
        ashGroup.visible = false;
        this.root.add(ashGroup);

        let smokeTimer = 0;
        this.updaters.push((dt, t) => {
          oven.update(dt, t);
          if (omaNpc && this.flags.omaStunned && !this.flags.carryingOma && !this.flags.omaInOven) {
            dizzyRing.visible = true;
            dizzyRing.position.set(omaNpc.group.position.x, omaNpc.group.position.y + 2.15, omaNpc.group.position.z);
            dizzyRing.rotation.y = t * 5.2;
            pickupInter.pos.copy(omaNpc.group.position);
          }
          if (omaNpc && this.flags.carryingOma && this._lastPlayerPos) {
            const yaw = this._lastPlayerYaw || 0;
            const fx = -Math.sin(yaw);
            const fz = -Math.cos(yaw);
            omaNpc.group.position.set(
              this._lastPlayerPos.x + fx * 1.65,
              this._lastPlayerPos.y + 0.65 + Math.sin(t * 14) * 0.08,
              this._lastPlayerPos.z + fz * 1.65
            );
            omaNpc.group.rotation.y = yaw + Math.sin(t * 18) * 0.35;
          }
          if (this.flags.omaInOven && !this.flags.ovenBakeDone) {
            this.flags.ovenBakeTimer = Math.max(0, (this.flags.ovenBakeTimer ?? 10) - dt);
            const sec = Math.ceil(this.flags.ovenBakeTimer);
            if (sec !== this.flags.lastBakeSec && sec > 0) {
              this.flags.lastBakeSec = sec;
              this.audio.playBombTick?.(sec <= 3);
              if (sec === 5) {
                this.audio.speakLine('FIVE SECONDS LEFT! TURN IT OFF!', { pitch: 1.45, rate: 1.2, interrupt: true });
                this.ui.showSubtitle('Oma chi', `🔥 ${sec}s LEFT!! TURN IT OFF!!`, 2.2);
              } else {
                this.ui.showSubtitle('Giant Oven', `🔥 Baking Oma chi... ${sec}s left!`, 1.4);
              }
            }
            smokeTimer -= dt;
            if (smokeTimer <= 0) {
              smokeTimer = 0.18;
              this._spawnSplashParticles(new THREE.Vector3(op.x, 5.5, op.z - 0.6), 0x94a3b8, 8);
            }
            if (this.flags.ovenBakeTimer <= 0) {
              // 10 SECONDS UP! OMA CHI TURNS INTO A PILE OF ASH!
              this.flags.ovenBakeDone = true;
              this.flags.ashWinTimer = 3.0; // Show victory screen exactly 3 seconds after turning to ash!
              oven.setShake(0);
              oven.setDoorOpen(true);
              if (omaNpc) {
                omaNpc.alive = false;
                omaNpc.group.visible = false;
              }
              ashGroup.visible = true;
              this.audio.playOvenDing();
              this._spawnSplashParticles(new THREE.Vector3(op.x, 1.4, op.z + 0.5), 0x6b7280, 38);
              this._spawnSplashParticles(new THREE.Vector3(op.x, 5.4, op.z - 0.5), 0xfef08a, 24);
              this.ui.showSubtitle('Oven Timer', '🔔 DING!! OMA CHI IS NOW JUST A PILE OF ASH!! YOU WIN!! 💨', 3.5);
              this.ui.showToast('💨 DING!! Oma chi turned into ash!!', 'success');
            }
          } else if (this.flags.ovenBakeDone) {
            // Gentle wisps of ash smoke rising off the pile of ash + guaranteed 3-second victory transition!
            smokeTimer -= dt;
            if (smokeTimer <= 0) {
              smokeTimer = 0.35;
              this._spawnSplashParticles(new THREE.Vector3(op.x, 1.0, op.z + 0.15), 0x9ca3af, 4);
            }
            if (this.flags.ashWinTimer !== null) {
              this.flags.ashWinTimer -= dt;
              if (this.flags.ashWinTimer <= 0) {
                this.flags.ashWinTimer = null;
                this._winLevel();
              }
            }
          }
        });

        this.ui.showSubtitle('Oma chi', "YOU'LL NEVER PUT ME IN THE OVEN!! HEHEHEHE!!", 4.5);
        break;
      }

      default:
        break;
    }

    // SPECIAL LEVEL 40: THE MYSTERY CLONE LEVEL!
    // Everyone looks identical (identical 2/2 HP bar, no name tags) — including Oma chi & Opa Ruud!
    if (config.number === 40) {
      const oma40 = this.npcs.find(n => n.isOmaChi);
      if (oma40) {
        oma40.peaceful = true;
        oma40.noSpider = true;
        oma40.stealthActive = false;
        oma40.hp = 2;
        oma40.maxHp = 2;
        oma40.group.position.set((Math.random() - 0.5) * 16, 0, -2 + (Math.random() - 0.5) * 14);
        oma40._geleAngle = Math.random() * Math.PI * 2;
        oma40._geleTimer = 1.6;
        if (oma40.controller?.nameTag) oma40.controller.nameTag.visible = false;
        if (oma40.controller?.setHpBar) oma40.controller.setHpBar(2, 2);
        if (oma40.visionCone) oma40.visionCone.visible = false;
      }

      const opa40 = this.npcs.find(n => n.role === 'opaRuud');
      if (opa40) {
        opa40.peaceful = true;
        opa40.noSpider = true;
        opa40.stealthActive = false;
        opa40.hp = 2;
        opa40.maxHp = 2;
        opa40.group.position.set((Math.random() - 0.5) * 16, 0, -2 + (Math.random() - 0.5) * 14);
        opa40._geleAngle = Math.random() * Math.PI * 2;
        opa40._geleTimer = 1.9;
        opa40.controller?.setCloneDisguise?.(true);
        opa40.controller?.setHpBar?.(2, 2);
        if (opa40.visionCone) opa40.visionCone.visible = false;
      }

      const hw40 = config.arenaSize.width * 0.38;
      const hd40 = config.arenaSize.depth * 0.36;
      for (let i = 0; i < 14; i++) {
        const dec = createCloneDecoy();
        const ang = (i / 14) * Math.PI * 2;
        const rx = Math.cos(ang) * hw40 * (0.4 + (i % 3) * 0.25);
        const rz = -2 + Math.sin(ang) * hd40 * (0.4 + ((i + 1) % 3) * 0.22);
        dec.group.position.set(rx, 0, rz);
        this.root.add(dec.group);

        const decoyObj = {
          controller: dec,
          group: dec.group,
          alive: true,
          isMysteryClone: true,
          hp: 2,
          maxHp: 2,
          phase: i * 1.1,
          speed: 3.1 + (i % 4) * 0.65,
          dirAngle: ang + 1.2,
          turnTimer: 1.5 + (i % 3)
        };
        const hitbox = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 2.0, 0.95),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitbox.position.y = 1.0;
        hitbox.userData.geleDecoy = decoyObj;
        dec.group.add(hitbox);
        this.shootables.push(hitbox);
        this.geleDecoys.push(decoyObj);
      }

      this.updaters.push((dt, t) => {
        for (const d of this.geleDecoys) {
          if (!d.alive) continue;
          d.turnTimer -= dt;
          if (d.turnTimer <= 0) {
            d.turnTimer = 1.4 + Math.random() * 2.2;
            d.dirAngle += (Math.random() - 0.5) * 2.6;
          }
          let nx = d.group.position.x + Math.sin(d.dirAngle) * d.speed * dt;
          let nz = d.group.position.z + Math.cos(d.dirAngle) * d.speed * dt;
          if (Math.abs(nx) >= hw40 || Math.abs(nz) >= hd40) {
            nx = clamp(nx, -hw40 + 0.5, hw40 - 0.5);
            nz = clamp(nz, -hd40 + 0.5, hd40 - 0.5);
            d.dirAngle = Math.atan2(-nx, -2 - nz) + (Math.random() - 0.5) * 0.9;
          }
          d.group.position.x = nx;
          d.group.position.z = nz;
          d.group.rotation.y = d.dirAngle;
          d.controller.update(dt, t, d.phase);
        }
      });

      const cloneLyrics = '🎵 WHO IS REAL • WHO IS FAKE • FIND OMA CHI & OPA RUUD! 🎵';
      this.ui.showSubtitle('Mystery Clone Anthem', cloneLyrics, 5.5);
      this.audio.startCloneAnthemSong(() => {
        if (!this.ended) {
          this.ui.showSubtitle('Mystery Clone Anthem', cloneLyrics, 5.5);
        }
      });
    }

    // SPECIAL LEVEL 47: THE GELE MANNETJE LEVEL!
    // Pure yellow & white world! Oma chi is 100% disguised as a Gele Mannetje (no name tag, no spider, no killing) with 14 identical HP-bar decoys!
    if (config.number === 47) {
      const oma = this.npcs.find(n => n.isOmaChi);
      if (oma) {
        oma.peaceful = true;
        oma.noSpider = true;
        oma.stealthActive = false;
        oma.hp = 2;
        oma.maxHp = 2;
        // Start Oma chi right inside the crowd of Gele Mannetjes so she blends in 100%!
        oma.group.position.set((Math.random() - 0.5) * 14, 0, -2 + (Math.random() - 0.5) * 12);
        oma._geleAngle = Math.random() * Math.PI * 2;
        oma._geleTimer = 1.6;
        if (oma.controller?.nameTag) oma.controller.nameTag.visible = false;
        if (oma.controller?.setHpBar) oma.controller.setHpBar(2, 2);
        if (oma.visionCone) oma.visionCone.visible = false;
      }

      const opa47 = this.npcs.find(n => n.role === 'opaRuud');
      if (opa47) {
        opa47.peaceful = true;
        opa47.noSpider = true;
        opa47.stealthActive = false;
        opa47.hp = 2;
        opa47.maxHp = 2;
        opa47.group.position.set((Math.random() - 0.5) * 16, 0, -2 + (Math.random() - 0.5) * 14);
        opa47._geleAngle = Math.random() * Math.PI * 2;
        opa47._geleTimer = 1.9;
        opa47.controller?.setGeleDisguise?.(true);
        opa47.controller?.setHpBar?.(2, 2);
        if (opa47.visionCone) opa47.visionCone.visible = false;
      }

      // Recolor all walls & ground in Level 47 to pure vibrant Yellow & White!
      this.root.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        // Skip characters, decoys, sprites, hitboxes
        let p = obj;
        while (p) {
          if (p.name === 'OmaChi' || p.name === 'OpaRuud' || p.name === 'GeleMannetjeDecoy') return;
          p = p.parent;
        }
        if (obj.material.visible === false) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.color) {
            const isGround = obj.geometry?.type === 'PlaneGeometry' && Math.abs(obj.rotation.x + Math.PI * 0.5) < 0.2;
            m.map = null;
            m.color.setHex(isGround ? 0xfde047 : 0xffffff);
            m.needsUpdate = true;
          }
        }
      });

      const hw = config.arenaSize.width * 0.38;
      const hd = config.arenaSize.depth * 0.36;
      for (let i = 0; i < 14; i++) {
        const dec = createGeleMannetjeDecoy();
        const ang = (i / 14) * Math.PI * 2;
        const rx = Math.cos(ang) * hw * (0.4 + (i % 3) * 0.25);
        const rz = -2 + Math.sin(ang) * hd * (0.4 + ((i + 1) % 3) * 0.22);
        dec.group.position.set(rx, 0, rz);
        this.root.add(dec.group);

        const decoyObj = {
          controller: dec,
          group: dec.group,
          alive: true,
          hp: 2,
          maxHp: 2,
          phase: i * 1.1,
          speed: 2.8 + (i % 4) * 0.7,
          dirAngle: ang + 1.2,
          turnTimer: 1.5 + (i % 3)
        };
        const hitbox = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 2.0, 0.95),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitbox.position.y = 1.0;
        hitbox.userData.geleDecoy = decoyObj;
        dec.group.add(hitbox);
        this.shootables.push(hitbox);
        this.geleDecoys.push(decoyObj);
      }

      this.updaters.push((dt, t) => {
        for (const d of this.geleDecoys) {
          if (!d.alive) continue;
          d.turnTimer -= dt;
          if (d.turnTimer <= 0) {
            d.turnTimer = 1.4 + Math.random() * 2.2;
            d.dirAngle += (Math.random() - 0.5) * 2.8;
          }
          const nx = d.group.position.x + Math.sin(d.dirAngle) * d.speed * dt;
          const nz = d.group.position.z + Math.cos(d.dirAngle) * d.speed * dt;
          if (Math.abs(nx) < hw && Math.abs(nz) < hd) {
            d.group.position.x = nx;
            d.group.position.z = nz;
            d.group.rotation.y = d.dirAngle;
          } else {
            d.dirAngle += Math.PI * 0.75;
          }
          d.controller.update(dt, t, d.phase);
        }
      });

      const songLyrics = '🎵 Gele mannetje, Geile mannetje, Gele mannetje — Oma chi is een gele geile mannetje! 🎵';
      this.ui.showSubtitle('Gele Mannetje Song', songLyrics, 5.0);
      this.audio.startGeleMannetjeSong(() => {
        if (!this.ended) {
          this.ui.showSubtitle('Gele Mannetje Song', songLyrics, 4.8);
        }
      });
    }
  }

  _spawnDogs(config) {
    for (const dCfg of config.dogs || []) {
      const dog = createDog(dCfg.id);
      dog.group.position.set(config.spawn.x + dCfg.offsetX, 0, config.spawn.z + dCfg.offsetZ);
      this.root.add(dog.group);
      this.dogs.push({
        id: dCfg.id,
        controller: dog,
        group: dog.group,
        offsetX: dCfg.offsetX,
        offsetZ: dCfg.offsetZ,
        isPeeing: false
      });
    }
  }

  _spawnDogTargetMarker(target) {
    if (!target) return;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.0, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(target.x, 0.08, target.z);
    this.root.add(ring);

    const tag = createNameTagSprite(`🐾 ${target.label || "Oma chi's Room Rug"}`, { borderColor: '#facc15' });
    tag.position.set(target.x, 1.8, target.z);
    this.root.add(tag);

    this.updaters.push((dt, t) => {
      const s = 1 + Math.sin(t * 4) * 0.08;
      ring.scale.set(s, s, 1);
    });

    this.dogGoalPos = new THREE.Vector3(target.x, 0, target.z);
    this.dogGoalRadius = target.radius || 3.0;
  }

  _spawnCageCat(pos) {
    const cage = createCage();
    cage.position.set(pos.x, pos.y || 0, pos.z);
    this.root.add(cage);

    const cat = createCat({ color: 0xf59e0b, label: 'Trapped Cat', speechText: 'Meow! Unlock me!' });
    cat.group.position.set(pos.x, (pos.y || 0) + 0.05, pos.z);
    this.root.add(cat.group);
    this.updaters.push((dt, t) => cat.update(dt, t, false));

    this.interactables.push({
      id: 'unlock_cat_cage',
      pos: cat.group.position,
      radius: 3.8,
      label: '[E] Unlock Cage & Rescue Cat!',
      canUse: () => !this.flags.catRescued,
      onUse: () => {
        this.flags.catRescued = true;
        cage.visible = false;
        cat.setSpeech('Meow! I am free!!');
        this.audio.playCatMeow();
        this.audio.playCoin();
        this.ui.showToast('🐱 Cat rescued!', 'success');
        this._refreshObjectives();
        this._checkStandardWin();
      }
    });
  }

  _spawnProtectedBird(pos, birdType = 'stork') {
    const stork = createStork();
    stork.group.position.set(pos.x, pos.y || 0, pos.z);
    if (birdType && birdType !== 'stork') {
      stork.nameTag?.userData?.setText?.(birdType[0].toUpperCase() + birdType.slice(1));
    }
    this.root.add(stork.group);
    this.updaters.push((dt, t) => stork.update(dt, t, this.npcs.every(n => !n.alive)));
  }

  _spawnFishFeedingSpots(spots) {
    this.flags.fishTotal = spots.length;
    this.flags.fishFedCount = 0;
    this.flags.hasFishFood = false;

    // Spawn the Garden Shed with a CLOSED HINGED DOOR — player must open the door to walk inside & grab the Fish Food!
    const shedPos = this.config.shedPos || { x: -11.5, y: 0, z: 12.0, yaw: Math.PI * 0.5 };
    const shed = createGardenShed();
    shed.position.set(shedPos.x, shedPos.y || 0, shedPos.z);
    shed.rotation.y = shedPos.yaw ?? 0;
    this.root.add(shed);
    if (shed.userData?.update) {
      this.updaters.push((dt, t) => shed.userData.update(dt, t));
    }

    // Solid shed perimeter walls + closed front door collider!
    const sy = shedPos.yaw ?? 0;
    const toWorld = (lx, lz) => ({
      x: shedPos.x + lx * Math.cos(sy) + lz * Math.sin(sy),
      z: shedPos.z - lx * Math.sin(sy) + lz * Math.cos(sy)
    });
    const backW = toWorld(0, -1.4);
    const leftW = toWorld(-1.62, 0);
    const rightW = toWorld(1.62, 0);
    const doorW = toWorld(0, 1.4);
    const bagW = toWorld(0, -0.5);
    const isRotated = Math.abs(Math.sin(sy)) > 0.5;
    this._addColliderBox(backW.x, 0, backW.z, isRotated ? 0.35 : 3.4, 2.8, isRotated ? 3.4 : 0.35, { blocksSight: true, tag: 'shed_wall' });
    this._addColliderBox(leftW.x, 0, leftW.z, isRotated ? 3.0 : 0.35, 2.8, isRotated ? 0.35 : 3.0, { blocksSight: true, tag: 'shed_wall' });
    this._addColliderBox(rightW.x, 0, rightW.z, isRotated ? 3.0 : 0.35, 2.8, isRotated ? 0.35 : 3.0, { blocksSight: true, tag: 'shed_wall' });
    const shedDoorCollider = this._addColliderBox(doorW.x, 0, doorW.z, isRotated ? 0.45 : 3.4, 2.8, isRotated ? 3.4 : 0.45, { blocksSight: true, tag: 'shed_door' });

    this.flags.shedDoorOpen = false;

    this.interactables.push({
      id: 'open_shed_door',
      pos: new THREE.Vector3(doorW.x, 0, doorW.z),
      radius: 3.4,
      label: '[E / Click] Open Shed Door 🚪',
      clickMesh: shed.userData?.doorPivot || shed,
      canUse: () => !this.flags.shedDoorOpen,
      onUse: () => {
        this.flags.shedDoorOpen = true;
        shed.userData?.setDoorOpen?.(true);
        const idx = this.colliders.indexOf(shedDoorCollider);
        if (idx >= 0) this.colliders.splice(idx, 1);
        this.audio.playShedDoorOpen?.();
        this.ui.showToast('🚪 Shed door opened! Walk inside to grab the Fish Food!', 'info');
        this._refreshObjectives();
      }
    });

    this.interactables.push({
      id: 'grab_fish_food',
      pos: new THREE.Vector3(bagW.x, 0, bagW.z),
      radius: 2.8,
      label: '[E / Click] Grab Fish Food from Inside Shed!',
      clickMesh: shed.userData?.fishFoodBag || shed,
      canUse: () => this.flags.shedDoorOpen && !this.flags.hasFishFood,
      onUse: () => {
        this.flags.hasFishFood = true;
        if (shed.userData?.fishFoodBag) shed.userData.fishFoodBag.visible = false;
        this.audio.playCoin();
        this.ui.showToast('🥫 Got the Fish Food! Now walk to the Pond Edge to feed the fish!', 'success');
        this.ui.showSubtitle('You', 'Got the Fish Food from the shed! Time to feed the fish by the pond!', 4.0);
        this._refreshObjectives();
      }
    });

    spots.forEach((spot, idx) => {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.4, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(spot.x, 0.09, spot.z);
      this.root.add(ring);

      const tag = createNameTagSprite(`🐟 Pond Feed Spot (${idx + 1}/${spots.length})`, { borderColor: '#38bdf8' });
      tag.position.set(spot.x, 1.5, spot.z);
      this.root.add(tag);

      let fed = false;
      this.updaters.push((dt, t) => {
        if (!fed) {
          const s = 1 + Math.sin(t * 4.5 + idx) * 0.1;
          ring.scale.set(s, s, 1);
        }
      });

      this.interactables.push({
        id: `feed_fish_${idx}`,
        pos: new THREE.Vector3(spot.x, 0, spot.z),
        radius: spot.radius || 2.5,
        label: '[E] Sprinkle Fish Food into Pond!',
        canUse: () => !fed,
        onUse: () => {
          if (!this.flags.hasFishFood) {
            this.audio.playError();
            this.ui.showToast('🏚️ You need Fish Food first! Go to the Garden Shed [E]!', 'warn');
            return;
          }
          fed = true;
          this.flags.fishFedCount++;
          ringMat.color.setHex(0x22c55e);
          ringMat.opacity = 0.35;
          tag.visible = false;
          this.audio.playCoin();
          this.audio.playWaterSplash();
          // Golden fish-food pellet splash into the pond!
          this._spawnSplashParticles(new THREE.Vector3(spot.x, 0.45, spot.z), 0xfacc15, 18);
          this.ui.showToast(`🐟 Fed pond fish ${this.flags.fishFedCount}/${this.flags.fishTotal}!`, 'success');
          this._refreshObjectives();
          this._checkStandardWin();
        }
      });
    });
  }

  // NEW CHAIR-SITTING PRANK SYSTEM! Never in middle of room — Oma chi walks over & SITS ON IT!
  _spawnChairPrankSpot(prankChair, fallbackPos, prankType = 'whoopee_cushion') {
    const chairCfg = prankChair || {
      x: fallbackPos?.x ?? 9.5,
      y: 0,
      z: fallbackPos?.z ?? -6.0,
      yaw: -Math.PI / 2,
      style: 'armchair'
    };

    const chair = createChair(chairCfg.style || 'armchair');
    chair.group.position.set(chairCfg.x, chairCfg.y || 0, chairCfg.z);
    chair.group.rotation.y = chairCfg.yaw ?? 0;
    this.root.add(chair.group);

    // Subtle glowing ring around Oma chi's corner chair
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.55, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(chairCfg.x, 0.08, chairCfg.z);
    this.root.add(ring);

    const chairLabel = chairCfg.style === 'bench'
      ? "Oma chi's Bench"
      : chairCfg.style === 'beach_chair'
        ? "Oma chi's Beach Chair"
        : chairCfg.style === 'throne'
          ? "Oma chi's Throne"
          : "Oma chi's Armchair";
    const tag = createNameTagSprite(`🪑 ${chairLabel} — Plant Prank [E]`, { borderColor: '#facc15' });
    tag.position.set(chairCfg.x, 2.05, chairCfg.z);
    this.root.add(tag);

    this.updaters.push((dt, t) => {
      if (!this.flags.prankPlanted) {
        const s = 1 + Math.sin(t * 4.5) * 0.08;
        ring.scale.set(s, s, 1);
      }
    });

    const chairPos = new THREE.Vector3(chairCfg.x, chairCfg.y || 0, chairCfg.z);
    this.interactables.push({
      id: 'plant_chair_prank',
      pos: chairPos,
      radius: 3.6,
      label: `[E / Click] Plant Prank on ${chairLabel}!`,
      clickMesh: chair.group,
      canUse: () => !this.flags.prankPlanted,
      onUse: () => {
        this.flags.prankPlanted = true;
        ring.visible = false;
        tag.visible = false;

        // Place the 3D prank prop right ON THE CHAIR SEAT CUSHION!
        const modelKind = PRANK_TYPE_TO_MODEL[prankType] || 'whoopee';
        const propMesh = createPrankProp(modelKind);
        propMesh.position.set(chairCfg.x, (chair.seatY || 0.56) + 0.03, chairCfg.z);
        this.root.add(propMesh);

        this.audio.playCoin();
        this.ui.showToast(`🎭 Prank planted on ${chairLabel}! Watch Oma chi SIT on it!`, 'success');

        const oma = this.npcs.find(n => n.isOmaChi && n.alive);
        if (oma) {
          // Stop any spider/scan temporarily so the comedy chair-sit plays out hilariously!
          oma.enragedSpider = false;
          oma.controller.setEnragedSpider?.(false);
          oma.isScanning = false;
          if (oma.visionCone) oma.visionCone.visible = false;
          this.spiderAlert = false;
          this.scanWarningText = '';

          this.ui.showSubtitle('Oma chi', `Ooh, my feet are tired! Let me go sit down on my comfy chair...`, 4.2);
          this.prankSequence = {
            phase: 'walking',
            chairPos: chairPos.clone(),
            chairYaw: chairCfg.yaw ?? 0,
            seatY: chair.seatY || 0.56,
            propMesh,
            prankType,
            timer: 0,
            oma
          };
        } else {
          // If Oma chi was somehow already defeated, mark prank complete
          this.flags.prankTriggered = true;
          this._checkStandardWin();
        }
        this._refreshObjectives();
      }
    });
  }

  _updateChairPrankSequence(dt) {
    const seq = this.prankSequence;
    if (!seq) return;
    const oma = seq.oma;
    if (!oma || !oma.alive) {
      this.prankSequence = null;
      return;
    }

    if (seq.phase === 'walking') {
      // Guide Oma chi straight to the front of her chair!
      const dx = seq.chairPos.x - oma.group.position.x;
      const dz = seq.chairPos.z - oma.group.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.35) {
        const spd = 4.6;
        oma.group.position.x += (dx / d) * Math.min(d, spd * dt);
        oma.group.position.z += (dz / d) * Math.min(d, spd * dt);
        oma.group.rotation.y = Math.atan2(dx, dz);
        oma.controller.update(dt, this.time, true, spd);
      } else {
        // Arrived! Turn around & SIT DOWN directly on the prank cushion!
        seq.phase = 'sitting';
        seq.timer = 0;
        oma.group.position.set(seq.chairPos.x, 0, seq.chairPos.z);
        oma.group.rotation.y = seq.chairYaw;
        oma.controller.setSitting(true);
        this.ui.showSubtitle('Oma chi', 'Ahhhh, finally sitting down... WAIT WHAT IS UNDER MY BUTT?!', 2.2);
      }
    } else if (seq.phase === 'sitting') {
      seq.timer += dt;
      oma.controller.update(dt, this.time, false, 0);
      if (seq.timer >= 0.45) {
        // PRANK SPRUNG RIGHT UNDER HER!!
        seq.phase = 'sprung';
        seq.timer = 0;
        this.flags.prankTriggered = true;
        seq.propMesh.visible = false;
        oma.controller.setSitting(false);

        this.audio.playWhoopeeFart();
        this.audio.playScream();
        if (seq.prankType === 'paint_trap' || seq.prankType === 'glitter_bomb') {
          this.audio.playSlimeSplat();
        }
        // Giant comic puff/glitter/slime burst from the chair seat!
        const burstColor = seq.prankType === 'glitter_bomb'
          ? 0xf472b6
          : seq.prankType === 'paint_trap'
            ? 0x22d3ee
            : seq.prankType === 'banana_peel'
              ? 0xfacc15
              : 0x84cc16;
        this._spawnSplashParticles(seq.chairPos.clone().add(new THREE.Vector3(0, 0.75, 0)), burstColor, 40);

        this.ui.showSubtitle('Oma chi', 'PFFFFFTTT!! MY BUTT!! WHO PUT THAT ON MY CHAIR?! AAAAAHHH!!', 4.5);
        this.ui.showToast('😂 SHE SAT RIGHT ON IT!! Shoot her while she freaks out!!', 'success');
        oma.controller.setHitFlash();
        oma.prankLaunchTimer = 2.6;
        oma.prankLaunchStart = seq.chairPos.clone();
        this.prankSequence = null;
        this._refreshObjectives();
        this._checkStandardWin();
      }
    }
  }

  _buildLevel99VentsAndRoom(config) {
    // Richly furnished Opa Ruud's locked room — NO hint anywhere that the screwdriver is under the bed!
    const roomFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(11.2, 11.2),
      new THREE.MeshStandardMaterial({ map: withTextureRepeat(this.textures.wood, 3, 3), roughness: 0.82 })
    );
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.set(0, 0.03, 0);
    roomFloor.receiveShadow = true;
    this.root.add(roomFloor);

    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.04, 3.4),
      new THREE.MeshStandardMaterial({ map: this.textures.carpet, color: 0x991b1b, roughness: 0.95 })
    );
    rug.position.set(0.2, 0.04, 0.4);
    this.root.add(rug);

    // Add pitched 3D house roof & exterior brick chimney over Opa Ruud's room so you can watch the whole house EXPLODE from the garden!
    const houseRoofGroup = new THREE.Group();
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.78 });
    const roofCone = new THREE.Mesh(new THREE.ConeGeometry(8.6, 3.6, 4), roofMat);
    roofCone.rotation.y = Math.PI * 0.25;
    roofCone.position.set(0, 5.95, 0);
    const chimneyMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, 1.1), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 }));
    chimneyMesh.position.set(-2.6, 6.4, -2.0);
    houseRoofGroup.add(roofCone, chimneyMesh);
    this.root.add(houseRoofGroup);
    this._lv99HouseRoof = houseRoofGroup;

    const bed = createBed(false);
    bed.position.set(config.bedPos.x, 0, config.bedPos.z);
    this.root.add(bed);

    // Helper to build extra chunky bedroom furniture (Closet, Dresser, Desk, Nightstand, Coffee Table!)
    const woodDark = new THREE.MeshStandardMaterial({ map: this.textures.wood, color: 0x78350f, roughness: 0.75 });
    const woodMid = new THREE.MeshStandardMaterial({ map: this.textures.wood, color: 0x92400e, roughness: 0.72 });
    const knobGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.25 });
    const makeCloset = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.6, 0.85), woodDark);
      body.position.y = 1.3;
      const k1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), knobGold);
      k1.position.set(-0.12, 1.3, 0.45);
      const k2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), knobGold);
      k2.position.set(0.12, 1.3, 0.45);
      g.add(body, k1, k2);
      return g;
    };
    const makeDresser = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 0.72), woodMid);
      body.position.y = 0.6;
      g.add(body);
      for (const dy of [0.3, 0.65, 0.98]) {
        const k = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.06), knobGold);
        k.position.set(0, dy, 0.38);
        g.add(k);
      }
      return g;
    };
    const makeTable = (w, h, d) => {
      const g = new THREE.Group();
      const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), woodMid);
      top.position.y = h;
      g.add(top);
      for (const [lx, lz] of [[-w * 0.42, -d * 0.4], [w * 0.42, -d * 0.4], [-w * 0.42, d * 0.4], [w * 0.42, d * 0.4]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, 0.1), woodDark);
        leg.position.set(lx, h * 0.5, lz);
        g.add(leg);
      }
      return g;
    };

    // Pack Opa Ruud's room VERY FULL of furniture — Screwdriver hides in a RANDOM spot EVERY run!
    const roomSpots = [
      { id: 'search_bed', type: 'bed_ref', x: config.bedPos.x, z: config.bedPos.z, yaw: 0, label: 'Search Under the Bed', radius: 3.8, placeName: 'under the Bed' },
      { id: 'search_closet', type: 'closet', x: -4.4, z: -0.4, yaw: Math.PI * 0.5, label: 'Search Tall Closet', radius: 3.0, placeName: 'on the Closet' },
      { id: 'search_shelf', type: 'bookshelf', x: -4.4, z: 2.8, yaw: Math.PI * 0.5, label: 'Search Bookshelf', radius: 3.0, placeName: 'behind the Bookshelf' },
      { id: 'search_tv', type: 'tv_stand', x: 2.4, z: 4.1, yaw: Math.PI, label: 'Search TV Cabinet', radius: 3.0, placeName: 'on the TV Cabinet' },
      { id: 'search_couch', type: 'couch', x: -1.6, z: 4.1, yaw: Math.PI, label: 'Search Couch Cushions', radius: 3.0, placeName: 'under the Couch' },
      { id: 'search_chair', type: 'armchair', x: 3.6, z: 1.0, yaw: -Math.PI * 0.7, label: 'Search Armchair', radius: 2.9, placeName: 'under the Armchair' },
      { id: 'search_dresser', type: 'dresser', x: 1.2, z: -4.4, yaw: 0, label: 'Search Dresser Drawers', radius: 2.9, placeName: 'in the Dresser' },
      { id: 'search_desk', type: 'desk', x: 3.8, z: 3.2, yaw: -Math.PI * 0.5, label: 'Search Wooden Desk', radius: 2.9, placeName: 'on the Desk' },
      { id: 'search_coffee', type: 'coffee_table', x: 0.2, z: 0.5, yaw: 0, label: 'Search Coffee Table', radius: 2.8, placeName: 'under the Coffee Table' },
      { id: 'search_nightstand', type: 'nightstand', x: -1.2, z: -4.4, yaw: 0, label: 'Search Nightstand', radius: 2.8, placeName: 'in the Nightstand' },
      { id: 'search_lamp', type: 'lamp_post', x: -4.4, z: -4.4, yaw: 0, label: 'Check Corner Lamp', radius: 2.8, placeName: 'by the Corner Lamp' },
      { id: 'search_gnome', type: 'gnome', x: 3.2, z: -4.5, yaw: 0.3, label: 'Inspect Shelf Decor', radius: 2.8, placeName: 'behind the Shelf Decor' }
    ];

    // Randomly pick which furniture hides the Screwdriver THIS run!
    const secretIdx = Math.floor(Math.random() * roomSpots.length);

    roomSpots.forEach((rp, idx) => {
      let clickObj;
      if (rp.type === 'bed_ref') {
        clickObj = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 2.8), new THREE.MeshBasicMaterial({ visible: false }));
        clickObj.position.set(rp.x, 0.7, rp.z);
        this.root.add(clickObj);
      } else {
        let obj;
        if (rp.type === 'closet') obj = makeCloset();
        else if (rp.type === 'dresser') obj = makeDresser();
        else if (rp.type === 'desk') obj = makeTable(1.6, 0.9, 0.85);
        else if (rp.type === 'coffee_table') obj = makeTable(1.5, 0.52, 0.95);
        else if (rp.type === 'nightstand') obj = makeTable(0.75, 0.68, 0.68);
        else if (rp.type === 'armchair') obj = createChair('armchair').group;
        else obj = createRichProp(rp.type);
        obj.position.set(rp.x, 0, rp.z);
        obj.rotation.y = rp.yaw;
        this.root.add(obj);
        if (obj.userData?.update) this.updaters.push((dt, t) => obj.userData.update(dt, t));
        clickObj = obj;
      }

      const isSecret = idx === secretIdx;
      this.interactables.push({
        id: rp.id,
        pos: new THREE.Vector3(rp.x, 0.75, rp.z),
        radius: rp.radius,
        label: `[Click / E] ${rp.label}`,
        clickMesh: clickObj,
        canUse: () => this.act === 2 && !this.flags.hasScrewdriver,
        onUse: () => {
          if (isSecret) {
            this.flags.hasScrewdriver = true;
            this._setHeldItem('screwdriver');
            this.audio.playCoin();
            this.ui.showSubtitle('You', config.dialogue.grabScrewdriver, 4.0);
            this.ui.showToast(`🪛 Found the Screwdriver ${rp.placeName}!! Unscrew the Air Vent!`, 'success');
            this._refreshObjectives();
          } else {
            this.audio.playError();
            this.ui.showToast('🔍 Nothing here! Keep searching the room!', 'info');
          }
        }
      });
    });

    const bombGroup = new THREE.Group();
    const bombBox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.3), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    const bombLed = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    bombLed.position.set(0, 0, 0.18);
    bombGroup.add(bombBox, bombLed);
    bombGroup.position.set(0, 1.7, -5.1);
    this.root.add(bombGroup);

    const bombTag = createNameTagSprite('💣 HOUSE BOMB', { borderColor: '#ef4444' });
    bombTag.position.set(0, 2.5, -5.0);
    this.root.add(bombTag);

    this.alarmLight = new THREE.PointLight(0xff1111, 0, 16);
    this.alarmLight.position.set(0, 3.3, 0);
    this.root.add(this.alarmLight);

    this.updaters.push((dt, t) => {
      if (this.act === 2) {
        const pulse = Math.sin(t * (this.timer && this.timer < 10 ? 16 : 7)) > 0;
        bombLed.material.color.setHex(pulse ? 0xff2222 : 0x450a0a);
        this.alarmLight.intensity = pulse ? 4.2 : 0.6;
      }
    });

    // Heavy grounded metallic duct entrance frame bolted flush into the east room wall (y = 0..1.85, z = -4.55..-2.15)
    const ventFrameMat = new THREE.MeshStandardMaterial({
      map: withTextureRepeat(this.textures.ventMetal, 2, 1),
      color: 0x64748b,
      metalness: 0.6,
      roughness: 0.42
    });
    const addEntranceTrim = (x, y, z, w, h, d) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ventFrameMat);
      mesh.position.set(x, y, z);
      mesh.receiveShadow = true;
      this.root.add(mesh);
    };
    // Grounded floor sill, top header, and left/right jambs anchored to the room wall
    addEntranceTrim(5.32, 0.04, -3.35, 0.56, 0.08, 2.52);
    addEntranceTrim(5.32, 1.88, -3.35, 0.56, 0.14, 2.52);
    addEntranceTrim(5.32, 0.94, -4.58, 0.56, 1.92, 0.14);
    addEntranceTrim(5.32, 0.94, -2.12, 0.56, 1.92, 0.14);

    // Full-size removable vent grate fitted flush inside the wall frame (ZERO floating!)
    const ventGrate = createVentGrate();
    ventGrate.rotation.y = -Math.PI / 2;
    ventGrate.scale.set(2.14, 2.02, 1.0);
    ventGrate.position.set(5.22, 0.925, -3.35);
    this.root.add(ventGrate);

    const ventTag = createNameTagSprite('🔧 Air Vent (Needs Screwdriver)', { borderColor: '#38bdf8' });
    ventTag.position.set(4.85, 2.25, -3.35);
    this.root.add(ventTag);

    const ventBlocker = this._addColliderBox(5.5, 0, -3.35, 0.7, 1.9, 2.4, { blocksSight: true, tag: 'vent_grate' });

    const ventClickBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.9, 2.4),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    ventClickBox.position.set(5.15, 0.95, -3.35);
    this.root.add(ventClickBox);

    this.interactables.push({
      id: 'open_vent',
      pos: new THREE.Vector3(5.1, 0.9, -3.35),
      radius: 3.8,
      label: '[Click Vent / E] Unscrew Air Vent!',
      clickMesh: ventClickBox,
      canUse: () => this.act === 2 && !this.flags.ventUnscrewed,
      onUse: () => {
        if (!this.flags.hasScrewdriver) {
          this.audio.playError();
          this.ui.showToast('🪛 Locked tight! Search the room to find a screwdriver first!', 'warn');
          return;
        }
        this.flags.ventUnscrewed = true;
        ventGrate.visible = false;
        ventTag.visible = false;
        const idx = this.colliders.indexOf(ventBlocker);
        if (idx >= 0) this.colliders.splice(idx, 1);

        this.audio.playVentUnscrew();
        this.ui.showSubtitle('You', config.dialogue.ventOpened, 4.5);
        this.ui.showToast('💨 Vent open! Crawl inside & follow the green arrows!', 'success');
        this._refreshObjectives();
      }
    });

    const ductMat = new THREE.MeshStandardMaterial({
      map: withTextureRepeat(this.textures.ventMetal, 3, 1),
      color: 0x94a3b8,
      metalness: 0.45,
      roughness: 0.55
    });

    const addDuctWall = (x, y, z, w, h, d, collide = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ductMat);
      m.position.set(x, y + h * 0.5, z);
      this.root.add(m);
      if (collide) this._addColliderBox(x, y, z, w, h, d, { blocksSight: true, tag: 'vent_wall' });
    };

    // 100% WATERTIGHT, ZERO-HOLE, SMOOTH 3D METALLIC AIR VENT TUNNEL (1.85m tall x 2.2m wide clear interior!)
    const ductH = 1.85;
    const wallT = 0.55;
    const addBox = (xMin, xMax, yMin, yMax, zMin, zMax, collide = true) => {
      const w = xMax - xMin;
      const h = yMax - yMin;
      const d = zMax - zMin;
      const cx = (xMin + xMax) * 0.5;
      const cy = (yMin + yMax) * 0.5;
      const cz = (zMin + zMax) * 0.5;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ductMat);
      m.position.set(cx, cy, cz);
      m.receiveShadow = true;
      this.root.add(m);
      if (collide) this._addColliderBox(cx, yMin, cz, w, h, d, { blocksSight: true, tag: 'vent_wall' });
    };

    // Sealed room ceiling + collar overlapping the east room wall
    addBox(-5.8, 5.8, 3.95, 4.35, -5.8, 5.8, false);
    addBox(5.1, 6.0, ductH, 2.2, -4.85, -1.85, false);

    // 4 Overlapping Sealed Floor & Ceiling Slabs
    addBox(5.1, 13.7, -0.20, 0.04, -5.0, -1.7, false);
    addBox(5.1, 13.7, ductH, ductH + 0.45, -5.0, -1.7, false);
    addBox(10.3, 13.7, -0.20, 0.04, -14.2, -1.7, false);
    addBox(10.3, 13.7, ductH, ductH + 0.45, -14.2, -1.7, false);
    addBox(10.3, 20.2, -0.20, 0.04, -14.2, -10.8, false);
    addBox(10.3, 20.2, ductH, ductH + 0.45, -14.2, -10.8, false);
    addBox(16.8, 20.2, -0.20, 0.04, -19.8, -10.8, false);
    addBox(16.8, 20.2, ductH, ductH + 0.45, -19.8, -10.8, false);

    // Exact Watertight Side Walls
    addBox(5.2, 13.7, -0.15, ductH + 0.4, -2.25, -2.25 + wallT, true);
    addBox(5.2, 10.9, -0.15, ductH + 0.4, -4.45 - wallT, -4.45, true);
    addBox(13.1, 13.1 + wallT, -0.15, ductH + 0.4, -11.4, -1.7, true);
    addBox(10.9 - wallT, 10.9, -0.15, ductH + 0.4, -14.2, -4.45, true);
    addBox(13.1, 20.2, -0.15, ductH + 0.4, -11.4, -11.4 + wallT, true);
    addBox(10.3, 17.4, -0.15, ductH + 0.4, -13.6 - wallT, -13.6, true);
    addBox(19.6, 19.6 + wallT, -0.15, ductH + 0.4, -19.8, -10.8, true);
    addBox(17.4 - wallT, 17.4, -0.15, ductH + 0.4, -19.8, -13.6, true);

    // LUSH OUTDOOR 3D GARDEN RIGHT AT THE END OF THE VENT (z = -19.8 .. -32.0)!
    // So when you crawl down the final vent tunnel you literally SEE the sunny green garden waiting outside!
    const gardenLawn = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 14),
      new THREE.MeshStandardMaterial({ map: withTextureRepeat(this.textures.grass, 6, 4), roughness: 0.9 })
    );
    gardenLawn.rotation.x = -Math.PI / 2;
    gardenLawn.position.set(18.5, 0.05, -26.2);
    gardenLawn.receiveShadow = true;
    this.root.add(gardenLawn);

    const gardenTrees = [[12.5, -23.5], [24.2, -23.5], [13.5, -29.5], [23.8, -29.5], [18.5, -31.0]];
    for (const [tx, tz] of gardenTrees) {
      const tr = createTree('oak');
      tr.position.set(tx, 0, tz);
      this.root.add(tr);
    }
    const gardenFlowers = [[15.5, -22.5], [21.5, -22.5], [15.5, -26.5], [21.5, -26.5]];
    for (const [fx, fz] of gardenFlowers) {
      const fl = createRichProp('flower_garden');
      fl.position.set(fx, 0, fz);
      this.root.add(fl);
    }
    const gardenFountain = createFountain();
    gardenFountain.position.set(18.5, 0, -26.8);
    this.root.add(gardenFountain);
    if (gardenFountain.userData?.update) this.updaters.push((dt, t) => gardenFountain.userData.update(dt, t));
    const gardenBench = createChair('bench').group;
    gardenBench.position.set(14.8, 0, -25.0);
    gardenBench.rotation.y = Math.PI * 0.4;
    this.root.add(gardenBench);

    const addArrow = (x, y, z, rotY, dir = 'forward') => {
      const tex = createArrowSignTexture(dir);
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 0.72),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      plane.position.set(x, y, z);
      plane.rotation.y = rotY;
      this.root.add(plane);

      const light = new THREE.PointLight(0x4ade80, 2.2, 6);
      light.position.set(x, y + 0.2, z);
      this.root.add(light);
    };

    addArrow(7.2, 0.85, -2.38, Math.PI, 'right');
    addArrow(13.0, 0.85, -3.4, -Math.PI / 2, 'left');
    addArrow(11.0, 0.85, -8.5, Math.PI / 2, 'forward');
    addArrow(12.0, 0.85, -13.5, 0, 'right');
    addArrow(19.5, 0.85, -12.5, -Math.PI / 2, 'left');
    addArrow(18.5, 1.15, -19.2, 0, 'exit');

    this._createEscapeGate({ x: 18.5, y: 0, z: -20.2, width: 3.6 }, false);
  }

  // === Collision & Support Height Queries ===
  getSupportHeight(x, z, feetY) {
    let bestY = 0;
    for (const w of this.walkables) {
      if (x >= w.minX && x <= w.maxX && z >= w.minZ && z <= w.maxZ) {
        let surfaceY = 0;
        if (w.type === 'flat') {
          surfaceY = w.topY;
        } else if (w.type === 'ramp') {
          const t = clamp((z - w.minZ) / Math.max(0.001, w.maxZ - w.minZ), 0, 1);
          surfaceY = w.dir === 'south'
            ? w.yStart + t * (w.yEnd - w.yStart)
            : w.yEnd - t * (w.yEnd - w.yStart);
        }
        if (surfaceY <= feetY + 0.65 && surfaceY > bestY) {
          bestY = surfaceY;
        }
      }
    }
    return bestY;
  }

  resolvePlayerHorizontal(pos, radius, feetY) {
    const playerTop = feetY + (this.inVent ? 0.9 : 1.75);
    for (const box of this.colliders) {
      if (feetY >= box.maxY - 0.12 || playerTop <= box.minY + 0.05) continue;

      const closestX = clamp(pos.x, box.minX, box.maxX);
      const closestZ = clamp(pos.z, box.minZ, box.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const d = Math.sqrt(distSq);
          const overlap = radius - d;
          pos.x += (dx / d) * overlap;
          pos.z += (dz / d) * overlap;
        } else {
          const penLeft = Math.abs(pos.x - box.minX);
          const penRight = Math.abs(box.maxX - pos.x);
          const penBack = Math.abs(pos.z - box.minZ);
          const penFront = Math.abs(box.maxZ - pos.z);
          const m = Math.min(penLeft, penRight, penBack, penFront);
          if (m === penLeft) pos.x = box.minX - radius;
          else if (m === penRight) pos.x = box.maxX + radius;
          else if (m === penBack) pos.z = box.minZ - radius;
          else pos.z = box.maxZ + radius;
        }
      }
    }
  }

  hasLineOfSight(ax, az, bx, bz) {
    for (const box of this.colliders) {
      if (!box.blocksSight) continue;
      if (box.maxY < 1.35) continue;
      if (segmentIntersectsBox2D(ax, az, bx, bz, box)) return false;
    }
    return true;
  }

  // === Shooting & Interaction ===
  handleShot(gunId, origin, raycaster) {
    if (this.ended || this.cutsceneActive || this.isDriving) return false;
    this.root.updateMatrixWorld(true);

    if (this.isNoGun()) {
      return this.tryClickInteract(raycaster);
    }

    const activeShootables = this.shootables.filter((s) => {
      if (s.userData.npc) return s.userData.npc.alive;
      if (s.userData.barrel) return !s.userData.barrel.exploded;
      if (s.userData.miniSpider) return s.userData.miniSpider.alive;
      if (s.userData.geleDecoy) return s.userData.geleDecoy.alive;
      return false;
    });
    const hits = raycaster.intersectObjects(activeShootables, false);

    let hitPoint;
    let targetNpc = null;
    let hitBarrel = null;
    let hitSpider = null;
    let hitDecoy = null;

    if (hits.length > 0 && hits[0].distance < 75) {
      hitPoint = hits[0].point.clone();
      const ud = hits[0].object.userData;
      const distToHit = dist2D(origin.x, origin.z, hitPoint.x, hitPoint.z);

      if (distToHit <= 1.2 || this.hasLineOfSight(origin.x, origin.z, hitPoint.x, hitPoint.z)) {
        targetNpc = ud.npc || null;
        hitBarrel = ud.barrel || null;
        hitSpider = ud.miniSpider || null;
        hitDecoy = ud.geleDecoy || null;
      } else {
        hitPoint = origin.clone().addScaledVector(raycaster.ray.direction, Math.min(distToHit * 0.6, 12));
      }
    } else {
      hitPoint = origin.clone().addScaledVector(raycaster.ray.direction, 32);
    }

    this.weaponEffects.triggerShot(gunId, origin, hitPoint, targetNpc);
    if (gunId === 'gele_mannetje') {
      const geleLine = this.audio.lastGeleMannetjeLine || 'gele mannetje!';
      this.ui.showSubtitle('Gele Mannetje', geleLine, 2.2);
    } else if (gunId === 'oma_chi_gun') {
      this.ui.showSubtitle(
        'Oma Chi Gun',
        'Oma chi OMa chi Oma chi Oma chi Oma pi Oma chi Oma li Oma ki Oma ruud Oma stuut Oma mees Oma kees No Oma CHIII!',
        4.2
      );
    }

    if (hitBarrel) {
      this.ui.showHitmarker('#f97316');
      this._explodeBarrel(hitBarrel, origin);
    } else if (hitSpider) {
      this.ui.showHitmarker('#a855f7');
      hitSpider.alive = false;
      hitSpider.group.visible = false;
      this.audio.playCoin();
      this.ui.showToast('🕷️ Squashed a Mini Spider!', 'success');
    } else if (hitDecoy) {
      this.ui.showHitmarker('#facc15');
      const heavyGun = gunId === 'explosion' || gunId === 'cat_revenge';
      hitDecoy.hp = Math.max(0, (hitDecoy.hp ?? 2) - (heavyGun ? 2 : 1));
      if (hitDecoy.controller?.setHpBar) {
        hitDecoy.controller.setHpBar(hitDecoy.hp, hitDecoy.maxHp || 2);
      }
      this._spawnSplashParticles(hitPoint, 0xffffff, hitDecoy.hp <= 0 ? 26 : 10);
      if (hitDecoy.hp <= 0) {
        hitDecoy.alive = false;
        hitDecoy.group.visible = false;
        if (hitDecoy.isMysteryClone) {
          this.ui.showToast('🦸 Nope! Just a clone decoy! Keep looking for Oma chi & Opa Ruud!', 'info');
        } else {
          this.ui.showToast('💛 Nope! Just a decoy Gele Mannetje! Keep looking for Oma chi!', 'info');
        }
      }
    } else if (targetNpc) {
      const isHeadshot = Boolean(hitPoint && (hitPoint.y - targetNpc.group.position.y >= 1.44));
      this._onNpcShot(targetNpc, gunId, origin, isHeadshot, hitPoint);
    }
    return true;
  }

  tryClickInteract(raycaster) {
    this.root.updateMatrixWorld(true);
    const clickMeshes = [];
    const meshToInter = new Map();
    for (const inter of this.interactables) {
      if (inter.clickMesh && inter.canUse()) {
        clickMeshes.push(inter.clickMesh);
        meshToInter.set(inter.clickMesh, inter);
      }
    }
    if (clickMeshes.length > 0) {
      const hits = raycaster.intersectObjects(clickMeshes, true);
      if (hits.length > 0 && hits[0].distance < 8.5) {
        let obj = hits[0].object;
        while (obj) {
          if (meshToInter.has(obj)) {
            meshToInter.get(obj).onUse();
            return true;
          }
          obj = obj.parent;
        }
      }
    }
    return this.tryInteract(this._lastPlayerPos);
  }

  tryInteract(playerPos) {
    if (this.ended || this.cutsceneActive) return false;
    if (this.isDriving) {
      this._exitCar();
      return true;
    }
    if (!playerPos) return false;

    let best = null;
    let bestD = Infinity;
    for (const inter of this.interactables) {
      if (!inter.canUse()) continue;
      const d = dist2D(playerPos.x, playerPos.z, inter.pos.x, inter.pos.z);
      if (d <= inter.radius && d < bestD) {
        best = inter;
        bestD = d;
      }
    }
    if (best) {
      best.onUse();
      return true;
    }
    return false;
  }

  _onNpcShot(npc, gunId, origin = null, isHeadshot = false, hitPoint = null) {
    if (this.config.mode === 'opa_ruud_escape' && npc.cfg.invincibleAct1) {
      this.ui.showHitmarker('#ef4444');
      this.ui.showSubtitle('Opa Ruud', 'HAHAHA! YOUR GUN CANNOT STOP ME!!', 2.5);
      return;
    }

    if (this.config.mode === 'worm_chocolate' && npc.role === 'opaRuud') {
      this.ui.showToast('Feed Opa Ruud the worm chocolate instead of shooting him!', 'warn');
      return;
    }

    if (this.config.mode === 'big_cat_heist' && !this.flags.catReturnedToNeighbor) {
      this.ui.showToast('Rescue the cat & tell the Neighbor first!', 'warn');
      return;
    }

    this.flags.playerEngagedCombat = true;
    const baseDmg = (gunId === 'explosion' || gunId === 'cat_revenge' || gunId === 'oma_chi_gun') && npc.maxHp >= 3 ? 2 : 1;
    const dmg = isHeadshot ? baseDmg * 2 : baseDmg;
    if (isHeadshot) {
      this.ui.showHitmarker('#ef4444');
      this.audio.playHeadshot?.();
      if (hitPoint) this._spawnSplashParticles(hitPoint, 0xfef08a, 14);
      this.ui.showToast(`🎯 HEADSHOT!! -${dmg} HP!`, 'success');
    } else {
      this.ui.showHitmarker(gunId === 'confetti' ? '#f472b6' : '#facc15');
    }
    this._damageNpc(npc, dmg, gunId, origin);
  }

  _damageNpc(npc, dmg, gunId, origin = null) {
    if (!npc.alive || npc.stunned || npc.dancingDeath || npc.cfg?.friendlyUntilFed) return;
    npc.hp = Math.max(0, npc.hp - dmg);
    npc.controller.setHpBar?.(npc.hp, npc.maxHp);

    if (npc.hp > 0) {
      this.ui.showToast(`💥 Hit ${npc.isOmaChi ? 'Oma chi' : 'Opa Ruud'}! (${npc.hp}/${npc.maxHp} HP left)`, 'info');
      if (npc.isOmaChi && this.config.spiderOnSpot && !npc.enragedSpider && !this.prankSequence) {
        this._enrageOmaIntoSpider(npc, 'OW!! YOU SHOT ME!! SPIDER MODE ACTIVATED!!', false);
      }
      return;
    }

    // LEVEL 47: When you defeat Oma chi, she DANCES wildly for 2.2s and THEN dies!
    if (this.config.number === 47 && npc.isOmaChi && !npc.danceCompleted) {
      npc.dancingDeath = true;
      npc.danceTimer = 2.2;
      npc.danceGunId = gunId;
      npc.danceOrigin = origin ? origin.clone() : null;
      this.audio.playCoin?.();
      this.ui.showSubtitle('Oma chi', '💃 GELE MANNETJE DANCE!! WAIT... OH NO!! 💃', 2.4);
      this.ui.showToast('💃 You found Oma chi! Watch her dance before she dies!', 'success');
      return;
    }

    // LEVEL 101 OVEN FINALE: Stunning Oma chi lets you pick her up & shove her in the oven!
    if (this.config.mode === 'oven_finale' && npc.isOmaChi) {
      npc.stunned = true;
      npc.enragedSpider = false;
      npc.stealthActive = false;
      if (npc.visionCone) npc.visionCone.visible = false;
      npc.controller.setSpiderMode?.(false);
      npc.controller.setSitting?.(true);
      this.flags.omaStunned = true;
      this.audio.playPrankTrigger();
      this.ui.showSubtitle('Oma chi', 'Ooooh... my head is spinning... 💫', 4.5);
      this.ui.showToast('💫 Oma chi is stunned! Run up and press [E] to PICK HER UP!', 'success');
      this._refreshObjectives();
      return;
    }

    // Defeated! Launch REAL ARTICULATED 3D RAGDOLL PHYSICS (unless Cat Revenge has its own flying sequence!)
    npc.alive = false;
    npc.stealthActive = false;
    npc.enragedSpider = false;
    npc.isScanning = false;
    if (npc.visionCone) npc.visionCone.visible = false;
    if (npc.isOmaChi) {
      this.spiderAlert = false;
      this.scanWarningText = '';
      // If Oma chi died while Opa Ruud is STILL ALIVE (except Worm Chocolate level where you feed him!) -> Opa Ruud gets FURIOUS and grabs his AK-47!!
      const aliveOpa = this.npcs.find(n => n.role === 'opaRuud' && n.alive && !n.cfg?.friendlyUntilFed);
      if (this.config.mode !== 'worm_chocolate' && aliveOpa && !aliveOpa.armedAk47) {
        aliveOpa.peaceful = false;
        aliveOpa.armedAk47 = true;
        aliveOpa.akShootTimer = 1.05;
        aliveOpa.speed = Math.max(aliveOpa.speed || 4.0, 5.8);
        if (this.config.number === 47 || this.config.number === 40) {
          aliveOpa.hp = 10;
          aliveOpa.maxHp = 10;
          aliveOpa.controller.setHpBar?.(10, 10);
        }
        aliveOpa.controller.setArmedAk47?.(true);
        this.audio.speakLine('YOU KILLED OMA CHI! NOW MEET MY AK 47!', { pitch: 0.72, rate: 1.06, interrupt: true });
        this.ui.showSubtitle('Opa Ruud', '💢 YOU KILLED OMA CHI!! NOW MEET MY AK-47!! 🔫', 4.8);
        this.ui.showToast('⚠️ OPA RUUD IS FURIOUS AND GRABBED AN AK-47!! TAKE COVER!', 'warn');
      }
    }

    if (gunId !== 'cat_revenge' && npc.controller.startRagdoll) {
      const knockDir = new THREE.Vector3();
      if (origin) {
        knockDir.subVectors(npc.group.position, origin);
        knockDir.y = 0;
      }
      if (knockDir.lengthSq() < 0.01) knockDir.set(0, 0, -1);
      knockDir.normalize();

      const isBoom = gunId === 'explosion';
      const isConfetti = gunId === 'confetti';
      const horizSpeed = isBoom ? 13.5 : isConfetti ? 7.5 : 8.8;
      const upSpeed = isBoom ? 11.5 : isConfetti ? 8.5 : 4.8;
      const impulse = new THREE.Vector3(
        knockDir.x * horizSpeed + (Math.random() - 0.5) * 2.0,
        upSpeed,
        knockDir.z * horizSpeed + (Math.random() - 0.5) * 2.0
      );
      const spin = new THREE.Vector3(
        (isBoom ? 11 : 6.5) * (Math.random() < 0.5 ? 1 : -1),
        (isConfetti ? 14 : 5.0) * (Math.random() < 0.5 ? 1 : -1),
        (isBoom ? 8 : 4.5) * (Math.random() < 0.5 ? 1 : -1)
      );
      const grav = 19.5 * (this.config.modifierData?.gravityScale || 1.0);
      npc.controller.startRagdoll(impulse, spin, {
        gravity: grav,
        bounciness: isBoom ? 0.52 : 0.42,
        spiderTwitch: gunId === 'show_yourself' || npc.isOmaChi
      });
    }

    const delayMs = gunId === 'cat_revenge'
        ? 2500
        : gunId === 'confetti'
          ? 2300
          : gunId === 'show_yourself'
            ? 1950
            : 1650;

    if (this.config.mode === 'stork_and_spider_night' && this.act === 1) {
      if (this.npcs.every(n => !n.alive)) {
        this.cutsceneActive = true;
        this.ui.showSubtitle('Stork', 'SQUAWK!! Thank you!! Wait... why is the sky turning black?!', 3.0);
        this.audio.playStorkSquawk();
        setTimeout(() => this._startLevel6Act2(), Math.max(1800, delayMs));
      }
      this._refreshObjectives();
      return;
    }

    if (this.config.mode === 'worm_chocolate' && npc.isOmaChi) {
      this.ui.showSubtitle('You', 'Got Oma chi! Now grab the Worm Chocolate from the kitchen counter!', 4.5);
      this._refreshObjectives();
      return;
    }

    if (this.config.mode === 'underwater_cat') {
      if (this.npcs.every(n => !n.alive)) {
        this.stealthVisible = false;
        this.ui.showSubtitle('You', 'Both villains down! Run to the water and pull the cat out NOW!', 4.0);
      }
      this._refreshObjectives();
      return;
    }

    this._refreshObjectives();
    this._checkStandardWin(delayMs);
  }

  _enrageOmaIntoSpider(oma, line = 'AHA!! I FOUND YOU!! NOW MEET SPIDER OMA CHI!!', grantCarapace = true) {
    if (!oma || !oma.alive || oma.enragedSpider) return;
    oma.enragedSpider = true;
    oma.isScanning = false;
    oma.scanWarned = false;
    if (oma.zzzSprite) oma.zzzSprite.visible = false;
    if (oma.cfg.sleepingInBed) {
      oma.controller.setLying(false);
      oma.group.position.y = 0;
    }
    // When she spots you cleanly, spider carapace boosts 1-HP Oma chi up to 2 HP so you have to fight!
    if (grantCarapace && oma.hp < 2) {
      oma.hp = 2;
      oma.maxHp = Math.max(oma.maxHp, 2);
    }
    oma.controller.setHpBar?.(oma.hp, oma.maxHp);
    oma.controller.setEnragedSpider(true);
    if (oma.visionCone) oma.visionCone.visible = false;

    this.spiderAlert = true;
    this.scanWarningText = '🕷️ SPOTTED! SPIDER OMA CHI IS HUNTING YOU!';
    this.audio.playSpiderScreech();
    this.audio.playSpiderTransform();
    this.ui.showSubtitle('Oma chi', line, 4.0);
  }

  _checkStandardWin(delayMs = 1100) {
    if (this.ended) return;
    const mode = this.config.mode;

    if (mode === 'save_cat' && !this.flags.catRescued) return;
    if (mode === 'feed_fish' && this.flags.fishFedCount < this.flags.fishTotal) return;
    if (mode === 'prank_setup' && !this.flags.prankTriggered) return;
    if (mode === 'boss_arena') {
      if (this.config.bossBonus === 'save_cat' && !this.flags.catRescued) return;
      if (this.config.bossBonus === 'prank' && !this.flags.prankTriggered) return;
    }

    const shootTargets = this.npcs.filter(n => !n.cfg.friendlyUntilFed);
    if (shootTargets.length > 0 && shootTargets.every(n => !n.alive)) {
      this.cutsceneActive = true;
      const sid = this._levelSessionId;
      setTimeout(() => {
        if (this._levelSessionId === sid && !this.ended) this._winLevel();
      }, delayMs);
    }
  }

  // === Scripted Cutscenes & Special Mechanics ===
  _triggerStairsPushCutscene(oma) {
    this.cutsceneActive = true;
    oma.alive = false;
    this.audio.playPush();
    this.audio.playStairTumble();
    this.ui.showSubtitle('Oma chi', 'WHOA— OOF! BONK! OW! MY BACK!!', 3.5);

    // TRUE multi-limb Ragdoll Physics tumbling down all 18 steps of the staircase!
    if (oma.controller.startRagdoll) {
      oma.controller.startRagdoll(
        new THREE.Vector3((Math.random() - 0.5) * 1.4, 2.2, -7.8),
        new THREE.Vector3(-8.5, 2.4, 3.2),
        { gravity: 18.5, bounciness: 0.46 }
      );
      setTimeout(() => this._winLevel(), 2450);
      return;
    }
    setTimeout(() => this._winLevel(), 1800);
  }

  _triggerWormChocolateSpitCutscene(opa) {
    this.cutsceneActive = true;
    this.flags.chocolateDelivered = true;
    this._setHeldItem(null);
    this.ui.showSubtitle('Opa Ruud', 'Mmm, fresh chocolate! *CHOMP* ... wait why is it squirming?!', 2.2);

    setTimeout(() => {
      if (this.ended) return;
      opa.controller.setSpitting(true);
      this.audio.playSpitOut();
      this.ui.showSubtitle('Opa Ruud', this.config.dialogue.opaSpitOut, 3.5);
      this.audio.speakLine('Blech! Are those worms?! Disgusting!', { pitch: 0.8, rate: 1.15 });

      const origin = opa.group.position.clone().add(new THREE.Vector3(0, 1.55, 0));
      const fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), opa.group.rotation.y);
      const parts = [];
      for (let i = 0; i < 24; i++) {
        const isWorm = i % 3 === 0;
        const m = new THREE.Mesh(
          isWorm ? new THREE.CylinderGeometry(0.03, 0.03, 0.24, 5) : new THREE.BoxGeometry(0.11, 0.11, 0.11),
          new THREE.MeshStandardMaterial({ color: isWorm ? 0xf472b6 : 0x5c3317 })
        );
        m.position.copy(origin);
        this.root.add(m);
        parts.push({
          mesh: m,
          vel: fwd.clone().multiplyScalar(3.5 + Math.random() * 4.5)
            .add(new THREE.Vector3((Math.random() - 0.5) * 2.5, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 2.5))
        });
      }
      this.updaters.push((dt) => {
        for (const p of parts) {
          p.vel.y -= 12 * dt;
          p.mesh.position.addScaledVector(p.vel, dt);
          p.mesh.rotation.x += dt * 7;
        }
      });

      setTimeout(() => this._winLevel(), 1900);
    }, 1100);
  }

  _startLevel6Act2() {
    if (this.ended) return;
    this.act = 2;
    this.cutsceneActive = false;
    this.noGunOverride = true;
    this._setHeldItem('empty');
    this.stealthVisible = true;
    this.stealthValue = 0;
    this.spiderAlert = false;
    this.scanWarningText = '';
    this.currentActText = 'ACT 2: MIDNIGHT SPIDER STEALTH';

    const t2 = this.config.act2Theme;
    this.scene.background = new THREE.Color(t2.skyColor);
    this.scene.fog = new THREE.Fog(t2.fogColor, t2.fogNear, t2.fogFar);
    if (this.ambientLight) this.ambientLight.intensity = 0.22;
    if (this.dirLight) this.dirLight.intensity = 0.35;
    this.ui.setHorrorMode(true);
    this.audio.playSpiderScreech();
    this.audio.startHorrorAmbience();

    const oma = this.npcs.find(n => n.isOmaChi);
    if (oma) {
      oma.alive = true;
      oma.hp = 1;
      oma.enragedSpider = false;
      oma.patrol = true;
      oma.patrolPoints = oma.cfg.act2PatrolPoints.map(p => ({ ...p }));
      oma.patrolIdx = 0;
      oma.speed = oma.cfg.act2Speed || 4.9;
      oma.visionRange = oma.cfg.act2VisionRange || 15.5;
      oma.group.position.set(0, 0, -4);
      oma.group.rotation.set(0, 0, 0);
      oma.controller.setSpiderMode(true);
      oma.controller.setCreepy(true, true);
      oma.stealthActive = true;
      if (oma.visionCone) oma.visionCone.visible = true;
    }

    const opa = this.npcs.find(n => n.role === 'opaRuud');
    if (opa) opa.group.visible = false;
    if (this.escapeGateMesh) this.escapeGateMesh.visible = true;

    this.callbacks.onPlayerTeleport?.(new THREE.Vector3(0, 0, 19), 0);
    this.ui.showSubtitle('Oma chi', 'NIGHT HAS FALLEN!! Now meet SPIDER OMA CHI! Hide behind walls!!', 5.5);
    this._refreshObjectives();
  }

  handlePrankChoice(choice) {
    this.flags.prankChoiceOpen = false;
    this.ui.showScreen('playing');
    if (this.cutsceneActive || this.ended) return;
    this.cutsceneActive = true;

    const oma = this.npcs.find(n => n.isOmaChi);
    if (!oma) return;

    if (choice === 'water') {
      this.audio.playWaterSplash();
      this.ui.showSubtitle('Oma chi', 'YOU SPLASHED MY FLOOR?! COME HERE! I WILL MOP THE FLOOR WITH YOU!!', 4.0);
      this.audio.speakLine('You splashed my floor! I am going to clean the floor with you!', { pitch: 1.25, rate: 1.1 });
      this._spawnSplashParticles(oma.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0x38bdf8, 30);

      let elapsed = 0;
      this.callbacks.onCameraOverride?.((cam, dt) => {
        elapsed += dt;
        if (elapsed < 0.7) {
          oma.group.position.z += dt * 7;
          cam.lookAt(oma.group.position.x, 1.4, oma.group.position.z);
        } else {
          const mopT = elapsed - 0.7;
          cam.position.set(Math.sin(mopT * 10) * 3.6, 0.38, -1.5 + Math.cos(mopT * 5) * 2.2);
          cam.rotation.set(-0.35, Math.sin(mopT * 10) * 0.5, Math.sin(mopT * 12) * 0.45);
          oma.group.position.set(cam.position.x, 0, cam.position.z - 1.3);
          if (Math.random() < dt * 8) this.audio.playWaterSplash();
        }
      });

      setTimeout(() => {
        this.callbacks.onCameraOverride?.(null);
        this._failLevel({
          emoji: '🧽',
          title: 'Mopped the Floor!',
          reason: this.config.buckets.water.message
        });
      }, 3000);
    } else {
      this.audio.playSlimeSplat();
      this.audio.playScream();
      this.audio.playSpiderTransform();
      oma.controller.setSlimeMode(true);
      this._spawnSplashParticles(oma.group.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0x22c55e, 45);
      this.ui.showSubtitle('Oma chi', 'EEEEEEK!! GREEN SLIME!! GET IT OFF!! AAAAAHHHHH!!', 4.5);

      let vx = 14;
      let vz = 11;
      this.updaters.push((dt) => {
        oma.group.position.x += vx * dt;
        oma.group.position.z += vz * dt;
        if (Math.abs(oma.group.position.x) > 7.2) {
          vx *= -1;
          oma.group.position.x = clamp(oma.group.position.x, -7.2, 7.2);
          this.audio.playScream();
        }
        if (oma.group.position.z < -9 || oma.group.position.z > 6.5) {
          vz *= -1;
          oma.group.position.z = clamp(oma.group.position.z, -9, 6.5);
        }
        oma.group.rotation.y = Math.atan2(vx, vz);
        oma.controller.update(dt, this.time, true, 16);
      });

      setTimeout(() => this._winLevel(), 3100);
    }
  }

  _spawnSplashParticles(origin, colorHex, count = 30) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const parts = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), mat);
      m.position.copy(origin);
      this.root.add(m);
      parts.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6.5,
          2.2 + Math.random() * 5.2,
          (Math.random() - 0.5) * 6.5
        )
      });
    }
    this.updaters.push((dt) => {
      for (const p of parts) {
        p.vel.y -= 14 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        if (p.mesh.position.y < 0.08) p.mesh.position.y = 0.08;
      }
    });
  }

  _triggerLevel7RiverThrow() {
    if (this.cutsceneActive || this.ended) return;
    this.cutsceneActive = true;
    if (this.isDriving) this._exitCar();

    this.audio.playScream();
    this.ui.showSubtitle('Oma chi', 'CAUGHT YOU IN THE FOREST!! INTO THE RIVER YOU GO!!', 3.5);

    const start = this._lastPlayerPos ? this._lastPlayerPos.clone() : new THREE.Vector3(0, 1.6, -28);
    const river = new THREE.Vector3(this.config.riverThrowPos.x, 0.3, this.config.riverThrowPos.z);
    let elapsed = 0;
    const dur = 1.6;
    let splashed = false;

    this.callbacks.onCameraOverride?.((cam, dt) => {
      elapsed += dt;
      const t = clamp(elapsed / dur, 0, 1);
      cam.position.lerpVectors(start, river, t);
      cam.position.y += Math.sin(t * Math.PI) * 9.5;
      cam.rotation.z = t * Math.PI * 3;
      if (t >= 0.95 && !splashed) {
        splashed = true;
        this.audio.playWaterSplash();
        this._spawnSplashParticles(river.clone().add(new THREE.Vector3(0, 0.5, 0)), 0x38bdf8, 45);
      }
    });

    setTimeout(() => {
      this.callbacks.onCameraOverride?.(null);
      this._failLevel({
        emoji: '🌊',
        title: 'Thrown in the River!',
        reason: this.config.dialogue.thrownInRiver
      });
    }, 2200);
  }

  _triggerLevel99Capture() {
    if (this.flags.opaCaptured || this.ended) return;
    this.flags.opaCaptured = true;
    this.cutsceneActive = true;

    this.audio.playOpaAngry();
    this.ui.showSubtitle('Opa Ruud', 'GOTCHA!! I AM TAKING YOUR GUN!!', 2.0);
    this.audio.speakLine('Gotcha! I am taking your gun!', { pitch: 0.72, rate: 1.08, interrupt: true });

    setTimeout(() => {
      if (this.ended) return;
      this.act = 2;
      this.cutsceneActive = false;
      this.noGunOverride = true;
      this._setHeldItem('empty');
      this.timer = this.config.bombCountdown || 30;
      this.lastTickSecond = 31;
      this.currentActText = 'ACT 2: 30 SECONDS TILL BOOM!';
      this.ui.setHorrorMode(true);

      const opa = this.npcs.find(n => n.role === 'opaRuud');
      if (opa) opa.group.visible = false;

      this.callbacks.onPlayerTeleport?.(new THREE.Vector3(this.config.act2Spawn.x, 0, this.config.act2Spawn.z), 0);
      this.ui.showSubtitle('Opa Ruud', this.config.dialogue.lockLine, 4.5);
      this.audio.speakLine('30 seconds till... BOOM!', { pitch: 0.7, rate: 0.95, interrupt: true });
      this._refreshObjectives();
    }, 1800);
  }

  _enterCar() {
    if (!this.car) return;
    this.isDriving = true;
    this.carSpeed = 0;
    this.ui.showToast('🚗 Driving Car! WASD to drive, SPACE to honk, E to exit', 'info');
  }

  _exitCar() {
    if (!this.car) return;
    this.isDriving = false;
    this.carSpeed = 0;
    const exitPos = this.car.group.position.clone().add(new THREE.Vector3(-2.6, 0, 0));
    this.callbacks.onPlayerTeleport?.(exitPos, this.carYaw);
  }

  // === Main Per-Frame Update ===
  update(dt, playerPos, playerYaw, isCrouching, inputState) {
    if (this.ended) return;
    this.time += dt;
    this._lastPlayerPos = playerPos.clone();
    this._lastPlayerYaw = playerYaw;

    for (let i = 0; i < this.updaters.length; i++) {
      this.updaters[i](dt, this.time);
    }

    if (this.playerHitCooldown > 0) this.playerHitCooldown = Math.max(0, this.playerHitCooldown - dt);

    // Update Combat Pet companion (walks loyally beside you; ONLY attacks when you engage in combat, an enemy gets close, or during Pet Last Stand!)
    if (this.activePet && this.activePet.alive && !this.cutsceneActive) {
      const pet = this.activePet;
      if (pet.hitCooldown > 0) pet.hitCooldown = Math.max(0, pet.hitCooldown - dt);
      if (pet.attackTimer > 0) pet.attackTimer = Math.max(0, pet.attackTimer - dt);

      const nonCombatMode = this.config.noGun ||
        this.config.mode === 'prank_choice' ||
        this.config.mode === 'stairs_push' ||
        this.config.mode === 'graveyard_finale' ||
        this.config.mode === 'opa_ruud_escape' ||
        this.config.mode === 'spider_stealth' ||
        this.config.mode === 'dog_mission' ||
        this.config.number === 40 ||
        this.config.number === 47;

      // Only engage enemies if: Pet Last Stand, OR combat level where player already attacked/triggered an enemy OR enemy is dangerously close (< 8.5m)!
      let bestTarget = null;
      if (!nonCombatMode) {
        const playerEngaged = Boolean(this.flags.playerEngagedCombat || this.petLastStandActive);
        let bestDist = this.petLastStandActive ? 999 : (playerEngaged ? 20 : 8.5);
        for (const n of this.npcs) {
          if (!n.alive || n.stunned || n.peaceful || n.cfg?.invincibleAct1 || n.cfg?.friendlyUntilFed) continue;
          if (this.config.mode === 'big_cat_heist' && !this.flags.catReturnedToNeighbor) continue;
          const isHostileActive = n.enragedSpider || n.armedAk47 || playerEngaged;
          const dPlayer = dist2D(playerPos.x, playerPos.z, n.group.position.x, n.group.position.z);
          if (!isHostileActive && dPlayer > 8.5) continue;
          const d = dist2D(pet.group.position.x, pet.group.position.z, n.group.position.x, n.group.position.z);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = n;
          }
        }
      }

      let petMoving = false;
      if (bestTarget) {
        const dx = bestTarget.group.position.x - pet.group.position.x;
        const dz = bestTarget.group.position.z - pet.group.position.z;
        const d = Math.hypot(dx, dz);
        pet.group.rotation.y = Math.atan2(dx, dz);
        if (d > 1.85) {
          const spd = pet.meta.speed || 7.2;
          pet.group.position.x += (dx / d) * spd * dt;
          pet.group.position.z += (dz / d) * spd * dt;
          petMoving = true;
        } else if (pet.attackTimer <= 0) {
          pet.attackTimer = 1.15;
          this._spawnSplashParticles(
            new THREE.Vector3(bestTarget.group.position.x, 1.2, bestTarget.group.position.z),
            pet.id === 'star_dragon' ? 0xfef08a : pet.id === 'thunder_horse' ? 0x38bdf8 : 0xf97316,
            10
          );
          this.audio.playHitmarker?.();
          this._damageNpc(bestTarget, pet.meta.damage, 'pet', pet.group.position.clone());
        }
        if (d < 2.25 && pet.hitCooldown <= 0 && bestTarget.alive) {
          pet.hitCooldown = 1.45;
          pet.hp = Math.max(0, pet.hp - 1);
          pet.controller.setHpBar(pet.hp, pet.maxHp);
          this._spawnSplashParticles(new THREE.Vector3(pet.group.position.x, 0.9, pet.group.position.z), 0xef4444, 8);
          if (pet.hp <= 0) {
            pet.alive = false;
            pet.group.visible = false;
            this.ui.showToast(`💔 ${pet.meta.name} was knocked out until the next level!`, 'warn');
            if (this.petLastStandActive) {
              this.petLastStandActive = false;
              this._failLevel({
                emoji: '💀',
                title: 'Defeated!',
                reason: `Both you and ${pet.meta.name} were knocked out! Try again!`
              });
              return;
            }
          }
        }
      } else if (!this.petLastStandActive) {
        const goalX = playerPos.x + Math.cos(playerYaw) * 1.7;
        const goalZ = playerPos.z - Math.sin(playerYaw) * 1.7;
        const dx = goalX - pet.group.position.x;
        const dz = goalZ - pet.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 1.2) {
          const spd = Math.min(pet.meta.speed || 7.2, d * 3.5);
          pet.group.position.x += (dx / d) * spd * dt;
          pet.group.position.z += (dz / d) * spd * dt;
          pet.group.rotation.y = Math.atan2(dx, dz);
          petMoving = true;
        }
      }
      pet.controller.update(dt, this.time, petMoving);
    }

    // Update Interactive World Toys (Trampolines, Radios, Bonus Coins, Mini Spiders)
    this._updateWorldToys(dt, playerPos);

    // Update Chair-Sitting Prank Sequence
    if (this.prankSequence) {
      this._updateChairPrankSequence(dt);
    }

    // Driving car controls (Level 7)
    if (this.isDriving && this.car) {
      this._updateCarDriving(dt, inputState, playerPos);
    }

    // Countdown Timer
    if (this.timer !== null && !this.cutsceneActive) {
      this.timer = Math.max(0, this.timer - dt);
      const sec = Math.ceil(this.timer);
      if (sec !== this.lastTickSecond && sec > 0) {
        this.lastTickSecond = sec;
        if (this.config.mode === 'opa_ruud_escape' || sec <= 10) {
          this.audio.playBombTick(sec <= 10);
        }
      }
      if (this.timer <= 0) {
        if (this.config.mode === 'opa_ruud_escape') {
          this.audio.playHouseBoom();
          this._failLevel({
            emoji: '💥',
            title: 'BOOM!! House Exploded!',
            reason: "Time ran out before you escaped Opa Ruud's vents! Search the room faster to find the screwdriver!"
          });
        } else {
          this._failLevel({
            emoji: '⏱️',
            title: "Time's Up!",
            reason: this.config.mode === 'underwater_cat'
              ? 'The 30 seconds ran out before you rescued the cat!'
              : 'You ran out of time! Try again!'
          });
        }
        return;
      }
    }

    // Level 99 Act 1: Furious Opa Ruud hunts & grabs you
    if (this.config.mode === 'opa_ruud_escape' && this.act === 1 && !this.cutsceneActive) {
      this.flags.act1Timer += dt;
      const opa = this.npcs.find(n => n.role === 'opaRuud');
      if (opa) {
        const dx = playerPos.x - opa.group.position.x;
        const dz = playerPos.z - opa.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.2) {
          const spd = (opa.speed || 9.6) + this.flags.act1Timer * 1.1;
          opa.group.position.x += (dx / d) * spd * dt;
          opa.group.position.z += (dz / d) * spd * dt;
          opa.group.rotation.y = Math.atan2(dx, dz);
          opa.controller.update(dt, this.time, true, spd);
        }
        if (d < 1.9 || this.flags.act1Timer >= 5.2) {
          this._triggerLevel99Capture();
        }
      }
    }

    // Level 99 Act 2: Enter vents & escape outside
    if (this.config.mode === 'opa_ruud_escape' && this.act === 2 && !this.cutsceneActive) {
      const nowInVent = this.flags.ventUnscrewed && (
        (playerPos.x > 4.1 && playerPos.z < -2.0 && playerPos.z > -4.8) ||
        (playerPos.x > 5.2 && playerPos.z > -19.2)
      );
      if (nowInVent !== this.inVent) {
        this.inVent = nowInVent;
        if (this.inVent) this.audio.playVentCrawl();
      }
      const esc = this.config.escapeZone;
      if (dist2D(playerPos.x, playerPos.z, esc.x, esc.z) < esc.radius || playerPos.z <= -19.3) {
        this.cutsceneActive = true;
        this.inVent = false;
        this.audio.playHouseBoom();
        this.ui.showSubtitle('You', this.config.dialogue.escapeLine, 4.0);

        // CINEMATIC 3D EXPLODING HOUSE CUTSCENE VIEWED FROM THE GARDEN!!
        const boomGroup = new THREE.Group();
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
        const fireMat = new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 });
        const redMat = new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.72 });
        const shockMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
        const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12), coreMat);
        const fireSphere = new THREE.Mesh(new THREE.SphereGeometry(3.5, 16, 12), fireMat);
        const redSphere = new THREE.Mesh(new THREE.SphereGeometry(4.6, 16, 12), redMat);
        const shockRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 3.2, 28), shockMat);
        shockRing.rotation.x = -Math.PI * 0.5;
        shockRing.position.y = 0.6;
        boomGroup.add(coreSphere, fireSphere, redSphere, shockRing);
        boomGroup.position.set(0, 2.8, 0);
        this.root.add(boomGroup);

        // 36 flying 3D wooden planks, roof shingles & brick chunks blasting into the sky!
        const debris = [];
        const dColors = [0x991b1b, 0x78350f, 0xd97706, 0x334155, 0xf97316];
        for (let i = 0; i < 36; i++) {
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(0.6 + (i % 3) * 0.45, 0.25 + (i % 2) * 0.35, 0.6 + ((i + 1) % 3) * 0.45),
            new THREE.MeshStandardMaterial({ color: dColors[i % dColors.length], roughness: 0.75 })
          );
          m.position.set((Math.random() - 0.5) * 6, 2.0 + Math.random() * 3.5, (Math.random() - 0.5) * 6);
          const ang = Math.random() * Math.PI * 2;
          const spd = 7 + Math.random() * 14;
          debris.push({
            mesh: m,
            vx: Math.cos(ang) * spd,
            vy: 11 + Math.random() * 13,
            vz: Math.sin(ang) * spd,
            rx: (Math.random() - 0.5) * 9,
            rz: (Math.random() - 0.5) * 9
          });
          this.root.add(m);
        }

        if (this._lv99HouseRoof) this._lv99HouseRoof.visible = false;
        this._spawnSplashParticles(new THREE.Vector3(0, 4.5, 0), 0x1f2937, 45);
        this._spawnSplashParticles(new THREE.Vector3(0, 3.2, 0), 0xf97316, 40);

        let boomT = 0;
        const sid = this._levelSessionId;
        this.callbacks.onCameraOverride?.((cam, dtCam) => {
          boomT += dtCam;
          const shake = Math.max(0, 1 - boomT / 1.4) * 0.45;
          cam.position.set(
            15.5 + (Math.random() - 0.5) * shake,
            4.2 + (Math.random() - 0.5) * shake,
            -22.0 + (Math.random() - 0.5) * shake
          );
          cam.lookAt(0, 3.2, 0);

          const sc = 1 + boomT * 3.2;
          coreSphere.scale.setScalar(sc * 0.85);
          fireSphere.scale.setScalar(sc * 1.1);
          redSphere.scale.setScalar(sc * 1.35);
          shockRing.scale.setScalar(1 + boomT * 6.5);
          const fade = Math.max(0, 1 - boomT / 2.4);
          coreMat.opacity = fade;
          fireMat.opacity = fade * 0.85;
          redMat.opacity = fade * 0.7;
          shockMat.opacity = Math.max(0, 1 - boomT / 1.4);

          for (const d of debris) {
            d.vy -= 18 * dtCam;
            d.mesh.position.x += d.vx * dtCam;
            d.mesh.position.y = Math.max(0.2, d.mesh.position.y + d.vy * dtCam);
            d.mesh.position.z += d.vz * dtCam;
            d.mesh.rotation.x += d.rx * dtCam;
            d.mesh.rotation.z += d.rz * dtCam;
          }
        });

        setTimeout(() => {
          if (this._levelSessionId === sid && !this.ended) {
            this.callbacks.onCameraOverride?.(null);
            this._winLevel();
          }
        }, 3200);
      }
    }

    // Level 98: Oma chi looks behind her every 3 seconds!
    if (this.config.mode === 'underwater_cat' && !this.cutsceneActive) {
      const oma = this.npcs.find(n => n.isOmaChi);
      if (oma && oma.alive && !oma.enragedSpider) {
        this.flags.lookBackTimer += dt;
        const interval = this.config.lookBackInterval || 3.0;
        const lookDur = this.config.lookBackDuration || 1.45;
        const cycle = interval + lookDur;
        const phase = this.flags.lookBackTimer % cycle;

        if (phase >= interval - 0.5 && phase < interval) {
          if (!this.flags.lookBackWarning) {
            this.flags.lookBackWarning = true;
            this.audio.playLookWarning();
            this.scanWarningText = '👀 OMA CHI IS ABOUT TO LOOK BACK! HIDE!';
          }
        } else if (phase >= interval) {
          this.flags.isLookingBack = true;
          this.flags.lookBackWarning = false;
          this.scanWarningText = '👀 OMA CHI IS LOOKING! STAY BEHIND COVER!';
          oma.group.rotation.y = 0;
          oma.stealthActive = true;
          if (oma.visionCone) oma.visionCone.visible = true;
        } else {
          this.flags.isLookingBack = false;
          this.flags.lookBackWarning = false;
          this.scanWarningText = '';
          oma.group.rotation.y = Math.PI;
          oma.stealthActive = false;
          if (oma.visionCone) oma.visionCone.visible = false;
        }
      }
    }

    // Level 100: Periodic eerie graveyard laugh!
    if (this.config.mode === 'graveyard_finale' && !this.cutsceneActive) {
      this.laughTimer -= dt;
      if (this.laughTimer <= 0) {
        this.audio.playCreepyLaugh();
        this.laughTimer = 4.5 + Math.random() * 4.0;
      }
    }

    // === LAN CO-OP HOST-AUTHORITATIVE GUEST SYNC (Oma chi, Opa Ruud, Mini Spiders & Car at EXACT same place on both devices!) ===
    if (this.isLanGuest && this._latestWorldSnap) {
      this._applyWorldSyncSnapshot(this._latestWorldSnap, dt);
    }

    // Update NPCs: 3-second search scan, spider hunt, weaving patrols & stealth detection!
    let maxStealthGain = 0;
    let scanningAny = false;
    let enragedAny = false;

    // Keep ticking ragdoll physics smoothly even after death!
    const ragdollCallbacks = {
      getSupportHeight: (x, z, y) => this.getSupportHeight(x, z, y),
      resolveWallBounce: (pos, vel, radius) => {
        const prevX = pos.x;
        const prevZ = pos.z;
        this.resolvePlayerHorizontal(pos, radius, Math.max(0, pos.y - 0.35));
        if (Math.abs(pos.x - prevX) > 0.005) vel.x *= -0.52;
        if (Math.abs(pos.z - prevZ) > 0.005) vel.z *= -0.52;
      },
      onBounce: (impactSpeed) => {
        if (impactSpeed > 2.2) {
          this.audio.playRagdollThud?.(Math.min(1.2, impactSpeed / 9));
        }
      }
    };

    for (const npc of this.npcs) {
      if (!npc.alive) {
        if (npc.controller.isRagdoll?.()) {
          npc.controller.updateRagdoll(dt, ragdollCallbacks);
        } else {
          npc.controller.update(dt, this.time, false, 0);
        }
        continue;
      }

      // On LAN Guest, Host drives NPC positions, scans & spider state so both screens match 100%!
      if (this.isLanGuest && this._latestWorldSnap) {
        npc.controller.update(dt, this.time, Boolean(npc._netMoving), npc.speed);
        if (npc.enragedSpider) {
          enragedAny = true;
          const d = dist2D(playerPos.x, playerPos.z, npc.group.position.x, npc.group.position.z);
          if (d < 1.68 && !this.isPlayerSpectating && !this.cutsceneActive) {
            this._triggerSpiderHuntJumpscare();
            return;
          }
        }
        if (npc.stealthActive && !this.cutsceneActive && !this.isPlayerSpectating) {
          const gain = this._evaluateNpcSight(npc, playerPos, isCrouching);
          if (gain > maxStealthGain) maxStealthGain = gain;
        }
        continue;
      }

      // LEVEL 47 OMA CHI DEATH DANCE (spins & bounces wildly for 2.2s, then collapses!)
      if (npc.dancingDeath) {
        npc.danceTimer -= dt;
        npc.group.rotation.y += dt * 11.5;
        npc.group.position.y = Math.abs(Math.sin(this.time * 15)) * 0.75;
        npc.controller.update(dt, this.time, true, 8.0);
        if (npc.danceTimer <= 0) {
          npc.dancingDeath = false;
          npc.danceCompleted = true;
          npc.group.position.y = 0;
          this._damageNpc(npc, 1, npc.danceGunId || 'shotgun', npc.danceOrigin);
        }
        continue;
      }

      // Skip normal AI while Oma chi is stunned or being carried to the oven in Level 101!
      if (npc.stunned) {
        npc.controller.update(dt, this.time, false, 0);
        continue;
      }

      // Skip normal AI while Oma chi is walking to / sitting on a prank chair!
      if (this.prankSequence && this.prankSequence.oma === npc) {
        continue;
      }

      // Hilarious launch animation right after sitting on a prank chair!
      if (npc.prankLaunchTimer > 0) {
        npc.prankLaunchTimer -= dt;
        const frac = clamp(1 - npc.prankLaunchTimer / 2.6, 0, 1);
        const arcY = Math.max(0, Math.sin(frac * Math.PI * 2.2) * 3.3 * (1 - frac * 0.5));
        npc.group.position.y = arcY;
        npc.group.rotation.y += dt * 13;
        npc.controller.update(dt, this.time, true, 10);
        if (npc.prankLaunchTimer <= 0) npc.group.position.y = 0;
        continue;
      }

      // PRO-SHOOTER JUMP-SHOTTING OPA RUUD WITH AK-47 (targets BOTH Players AND Pets!)
      if (npc.role === 'opaRuud' && npc.armedAk47 && !this.cutsceneActive) {
        const petAlive = Boolean(this.activePet?.alive);
        const dPlayer = dist2D(npc.group.position.x, npc.group.position.z, playerPos.x, playerPos.z);
        const dPet = petAlive ? dist2D(npc.group.position.x, npc.group.position.z, this.activePet.group.position.x, this.activePet.group.position.z) : 9999;
        const targetIsPet = petAlive && (this.petLastStandActive || dPet < dPlayer * 0.85);
        const aimPos = targetIsPet ? this.activePet.group.position : playerPos;
        const dx = aimPos.x - npc.group.position.x;
        const dz = aimPos.z - npc.group.position.z;
        const d = Math.hypot(dx, dz);
        npc.group.rotation.y = Math.atan2(dx, dz);

        // Pro-shooter strafing + aggressive positioning + dynamic JUMP-SHOTS!
        const dirX = dx / Math.max(0.01, d);
        const dirZ = dz / Math.max(0.01, d);
        const strafeDir = Math.sin(this.time * 3.4 + (npc.dodgePhase || 0)) >= 0 ? 1 : -1;
        const strafeX = -dirZ * strafeDir;
        const strafeZ = dirX * strafeDir;
        const approach = d > 11 ? 0.85 : d < 5.5 ? -0.55 : 0.15;
        const spd = Math.max(npc.speed || 5.8, 6.4);
        const nextPos = new THREE.Vector3(
          npc.group.position.x + (dirX * approach + strafeX * 0.85) * spd * dt,
          0,
          npc.group.position.z + (dirZ * approach + strafeZ * 0.85) * spd * dt
        );
        this.resolvePlayerHorizontal(nextPos, 0.55, 0);
        npc.group.position.x = nextPos.x;
        npc.group.position.z = nextPos.z;

        // Pro-Shooter Jump Physics (leaps into the air every 1.7s to jump-shot!)
        npc.proJumpTimer = (npc.proJumpTimer ?? 1.4) - dt;
        npc.proVelY = npc.proVelY ?? 0;
        if (npc.proJumpTimer <= 0 && npc.group.position.y <= 0.02) {
          npc.proVelY = 8.8;
          npc.proJumpTimer = 1.55 + Math.random() * 0.9;
        }
        npc.proVelY -= 20.5 * dt;
        npc.group.position.y = Math.max(0, npc.group.position.y + npc.proVelY * dt);
        if (npc.group.position.y <= 0) npc.proVelY = 0;

        // Rapid accurate Pro-Shooter AK-47 shots (faster mid-air jump-shots!)
        npc.akShootTimer = (npc.akShootTimer ?? 0.7) - dt;
        if (npc.akShootTimer <= 0 && d < 40) {
          const midAir = npc.group.position.y > 0.35;
          npc.akShootTimer = midAir ? 0.56 : 0.78;
          const muzzle = new THREE.Vector3(npc.group.position.x, npc.group.position.y + 1.4, npc.group.position.z);
          const targetPt = new THREE.Vector3(aimPos.x, 1.15, aimPos.z);
          this.audio.playAk47Shot?.();
          this.weaponEffects?.triggerShot('ak47', muzzle, targetPt, null, { skipAudio: true });
          if (this.hasLineOfSight(npc.group.position.x, npc.group.position.z, aimPos.x, aimPos.z)) {
            if (targetIsPet && this.activePet?.alive) {
              if (this.activePet.hitCooldown <= 0) {
                this.activePet.hitCooldown = 0.85;
                this.activePet.hp = Math.max(0, this.activePet.hp - 1);
                this.activePet.controller.setHpBar(this.activePet.hp, this.activePet.maxHp);
                this._spawnSplashParticles(new THREE.Vector3(aimPos.x, 0.9, aimPos.z), 0xef4444, 8);
                if (this.activePet.hp <= 0) {
                  this.activePet.alive = false;
                  this.activePet.group.visible = false;
                  this.ui.showToast(`💔 Pro-Shooter Opa Ruud knocked out ${this.activePet.meta.name}!`, 'warn');
                  if (this.petLastStandActive) {
                    this.petLastStandActive = false;
                    this._failLevel({
                      emoji: '🔫',
                      title: "Pro-Shooter Opa Ruud!",
                      reason: 'Pro-Shooter Opa Ruud jump-shotted both you and your pet with his AK-47!'
                    });
                    return;
                  }
                }
              }
            } else {
              this._damagePlayer(1, "Pro-Shooter Opa Ruud's AK-47", {
                emoji: '🔫',
                title: "Pro-Shooter Opa Ruud!",
                reason: 'Pro-Shooter Opa Ruud jump-shotted you with his AK-47! Use walls for cover!'
              });
            }
          }
        }
        npc.controller.update(dt, this.time, true, spd);
        continue;
      }

      // === ENRAGED SPIDER HUNT MODE (targets BOTH Players AND Pets!) ===
      if (npc.enragedSpider && !this.cutsceneActive) {
        enragedAny = true;
        const petAlive = Boolean(this.activePet?.alive);
        const dPlayer = dist2D(npc.group.position.x, npc.group.position.z, playerPos.x, playerPos.z);
        const dPet = petAlive ? dist2D(npc.group.position.x, npc.group.position.z, this.activePet.group.position.x, this.activePet.group.position.z) : 9999;
        const chasePet = petAlive && (this.petLastStandActive || dPet < dPlayer * 0.85);
        const targetPos = chasePet ? this.activePet.group.position : playerPos;
        const dx = targetPos.x - npc.group.position.x;
        const dz = targetPos.z - npc.group.position.z;
        const d = Math.hypot(dx, dz);

        if (chasePet && d < 1.85 && this.activePet?.alive) {
          if (this.activePet.hitCooldown <= 0) {
            this.activePet.hitCooldown = 1.25;
            this.activePet.hp = Math.max(0, this.activePet.hp - 1);
            this.activePet.controller.setHpBar(this.activePet.hp, this.activePet.maxHp);
            this._spawnSplashParticles(new THREE.Vector3(targetPos.x, 0.9, targetPos.z), 0xef4444, 10);
            if (this.activePet.hp <= 0) {
              this.activePet.alive = false;
              this.activePet.group.visible = false;
              this.ui.showToast(`💔 Spider Oma chi knocked out ${this.activePet.meta.name}!`, 'warn');
              if (this.petLastStandActive) {
                this.petLastStandActive = false;
                this._failLevel({
                  emoji: '🕷️',
                  title: 'Defeated!',
                  reason: `Spider Oma chi knocked out both you and ${this.activePet.meta.name}!`
                });
                return;
              }
            }
          }
          npc.group.position.x -= (dx / Math.max(0.01, d)) * 1.8;
          npc.group.position.z -= (dz / Math.max(0.01, d)) * 1.8;
          return;
        }

        if (!chasePet && d < 1.68 && !this.isPlayerSpectating && !this.petLastStandActive) {
          this._damagePlayer(1, 'Spider Oma chi', {
            emoji: '🕷️',
            title: 'Spider Oma chi Caught You!',
            reason: 'Spider Oma chi drained all 4 of your hearts!'
          });
          npc.group.position.x -= (dx / Math.max(0.01, d)) * 2.2;
          npc.group.position.z -= (dz / Math.max(0.01, d)) * 2.2;
          return;
        }

        // Fast aggressive spider chase with horizontal evasive weaving so she's thrilling to shoot!
        const dirX = dx / Math.max(0.01, d);
        const dirZ = dz / Math.max(0.01, d);
        const perpX = -dirZ;
        const perpZ = dirX;
        const weave = Math.sin(this.time * 5.2 + npc.dodgePhase) * (d > 4.0 ? 0.55 : 0.15);

        const moveX = (dirX + perpX * weave) * npc.enragedChaseSpeed * dt;
        const moveZ = (dirZ + perpZ * weave) * npc.enragedChaseSpeed * dt;
        const nextPos = new THREE.Vector3(npc.group.position.x + moveX, 0, npc.group.position.z + moveZ);
        this.resolvePlayerHorizontal(nextPos, 0.55, 0);
        npc.group.position.x = nextPos.x;
        npc.group.position.z = nextPos.z;
        npc.group.rotation.y = Math.atan2(dx, dz);
        npc.controller.update(dt, this.time, true, npc.enragedChaseSpeed);
        continue;
      }

      // LEVEL 40 & 47 PEACEFUL DISGUISE MODE: Oma chi & Opa Ruud walk & bounce IDENTICALLY to all 14 decoys until revealed!
      if (this.config.number === 40 || this.config.number === 47 || npc.peaceful) {
        npc.stealthActive = false;
        npc.enragedSpider = false;
        if (npc.visionCone) npc.visionCone.visible = false;
        npc._geleTimer = (npc._geleTimer ?? 1.8) - dt;
        if (npc._geleTimer <= 0) {
          npc._geleTimer = 1.4 + Math.random() * 2.2;
          npc._geleAngle = (npc._geleAngle ?? 0.8) + (Math.random() - 0.5) * 2.6;
        }
        const gAng = npc._geleAngle ?? 0.8;
        const gSpd = 3.2;
        const hw47 = this.config.arenaSize.width * 0.38;
        const hd47 = this.config.arenaSize.depth * 0.36;
        let nx = npc.group.position.x + Math.sin(gAng) * gSpd * dt;
        let nz = npc.group.position.z + Math.cos(gAng) * gSpd * dt;
        if (Math.abs(nx) >= hw47 || Math.abs(nz) >= hd47) {
          nx = clamp(nx, -hw47 + 0.5, hw47 - 0.5);
          nz = clamp(nz, -hd47 + 0.5, hd47 - 0.5);
          // Steer smoothly back toward center so she NEVER gets stuck on an edge!
          npc._geleAngle = Math.atan2(-nx, -2 - nz) + (Math.random() - 0.5) * 0.9;
        }
        npc.group.position.x = nx;
        npc.group.position.z = nz;
        npc.group.rotation.y = npc._geleAngle ?? gAng;
        npc.controller.update(dt, this.time, true, gSpd);
        continue;
      }

      // === 3-SECOND ACTIVE SEARCH SCAN ON ALL SHOOTING LEVELS ===
      const use3SecScan = npc.isOmaChi &&
        Boolean(this.config.scanInterval) &&
        !this._isAlwaysStealthMode() &&
        this.config.mode !== 'underwater_cat' &&
        !this.cutsceneActive;

      if (use3SecScan) {
        const interval = this.config.scanInterval; // 3.0s (or 2.8s on late bosses, 5.5s on Lv 1)
        const scanDur = 1.45;
        const cycle = interval + scanDur;
        npc.scanTimer += dt;
        const phase = npc.scanTimer % cycle;

        // If lured by a Distraction Radio, skip scanning and go investigate the radio!
        if (this.lureTarget) {
          npc.isScanning = false;
          npc.scanWarned = false;
          npc.stealthActive = false;
          if (npc.visionCone) npc.visionCone.visible = false;
        } else if (phase >= interval - 0.55 && phase < interval) {
          // Sharp 0.55s warning before she whips around!
          if (!npc.scanWarned) {
            npc.scanWarned = true;
            this.audio.playLookWarning();
          }
          scanningAny = true;
          this.scanWarningText = '👀 OMA CHI IS ABOUT TO LOOK! HIDE!';
          npc.stealthActive = false;
        } else if (phase >= interval) {
          // ACTIVELY SCANNING FOR YOU!
          if (!npc.isScanning) {
            npc.isScanning = true;
            npc.scanWarned = false;
            npc.scanBaseYaw = Math.atan2(
              playerPos.x - npc.group.position.x,
              playerPos.z - npc.group.position.z
            );
          }
          scanningAny = true;
          this.scanWarningText = '👀 OMA CHI IS LOOKING FOR YOU! STAY BEHIND COVER!';
          const sweepT = (phase - interval) / scanDur;
          npc.group.rotation.y = npc.scanBaseYaw + Math.sin(sweepT * Math.PI * 2) * 0.42;
          npc.stealthActive = true;
          if (npc.visionCone) npc.visionCone.visible = true;
        } else {
          npc.isScanning = false;
          npc.scanWarned = false;
          npc.stealthActive = false;
          if (npc.visionCone) npc.visionCone.visible = false;
        }
      }

      // === MOVEMENT: Lure -> Patrol (with weaving dodge!) -> Stationary ===
      let isMoving = false;
      if (npc.isOmaChi && this.lureTarget && !this.cutsceneActive) {
        const dx = this.lureTarget.x - npc.group.position.x;
        const dz = this.lureTarget.z - npc.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 1.2) {
          const spd = 3.8;
          npc.group.position.x += (dx / d) * Math.min(d, spd * dt);
          npc.group.position.z += (dz / d) * Math.min(d, spd * dt);
          npc.group.rotation.y = Math.atan2(dx, dz);
          isMoving = true;
        }
      } else if (!npc.isScanning && npc.patrol && npc.patrolPoints.length > 1 && !this.cutsceneActive) {
        const pt = npc.patrolPoints[npc.patrolIdx];
        const dx = pt.x - npc.group.position.x;
        const dz = pt.z - npc.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.65) {
          npc.patrolIdx = (npc.patrolIdx + 1) % npc.patrolPoints.length;
        } else {
          const step = Math.min(d, npc.speed * dt);
          // Slight evasive lateral weave makes moving Oma chi harder & more fun to shoot!
          const nx = dx / d;
          const nz = dz / d;
          const weave = npc.isOmaChi && !this._isAlwaysStealthMode()
            ? Math.sin(this.time * 3.8 + npc.dodgePhase) * 0.45 * dt
            : 0;
          npc.group.position.x += nx * step - nz * weave;
          npc.group.position.z += nz * step + nx * weave;
          const desiredYaw = Math.atan2(dx, dz);
          const diff = normalizeAngle(desiredYaw - npc.group.rotation.y);
          npc.group.rotation.y += diff * Math.min(1, dt * 6.5);
          isMoving = true;
        }
      } else if (
        !npc.isScanning &&
        this.config.mode !== 'push_stairs' &&
        this.config.mode !== 'underwater_cat' &&
        !npc.cfg.sleepingInBed &&
        this.config.mode !== 'opa_ruud_escape'
      ) {
        // Turn gently away or scan casually between 3s sweeps
        if (!use3SecScan) {
          const dx = playerPos.x - npc.group.position.x;
          const dz = playerPos.z - npc.group.position.z;
          if (Math.hypot(dx, dz) < 18) {
            const desiredYaw = Math.atan2(dx, dz);
            const diff = normalizeAngle(desiredYaw - npc.group.rotation.y);
            npc.group.rotation.y += diff * Math.min(1, dt * 3);
          }
        }
      }

      npc.controller.update(dt, this.time, isMoving, npc.speed);

      // Evaluate vision cone detection (skip if local player is already dead & spectating teammate!)
      if (npc.stealthActive && !this.cutsceneActive && !this.isPlayerSpectating) {
        const gain = this._evaluateNpcSight(npc, playerPos, isCrouching);
        if (gain > maxStealthGain) maxStealthGain = gain;
      }
    }

    if (!scanningAny && !enragedAny && this.config.mode !== 'underwater_cat') {
      this.scanWarningText = '';
    }
    this.spiderAlert = enragedAny;

    // Update Stealth Detection Meter
    const activeScanMode = Boolean(this.config.scanInterval && !this._isAlwaysStealthMode() && this.config.mode !== 'underwater_cat');
    if (this.stealthVisible || activeScanMode) {
      if (maxStealthGain > 0 && !this.cutsceneActive) {
        this.stealthValue = clamp(this.stealthValue + maxStealthGain * dt, 0, 1);
      } else {
        this.stealthValue = clamp(this.stealthValue - dt * 0.72, 0, 1);
      }

      if (this.stealthValue >= 1.0 && !this.cutsceneActive) {
        if (activeScanMode && this.config.spiderOnSpot) {
          const oma = this.npcs.find(n => n.isOmaChi && n.alive);
          this.stealthValue = 0;
          if (oma) this._enrageOmaIntoSpider(oma);
        } else if (activeScanMode) {
          // Gentle Level 1 tutorial warning
          this.stealthValue = 0;
          this.ui.showSubtitle('Oma chi', 'Hey!! I see you peeking! Hide behind the wall or shoot fast!', 3.2);
        } else {
          this._onCaughtByStealth();
          return;
        }
      }
    } else if (maxStealthGain > 0 && this.config.mode === 'big_cat_heist' && !this.cutsceneActive) {
      this.stealthValue = clamp(this.stealthValue + maxStealthGain * dt, 0, 1);
      if (this.stealthValue >= 1.0) {
        this._triggerLevel7RiverThrow();
        return;
      }
    } else if (this.config.mode === 'big_cat_heist') {
      this.stealthValue = clamp(this.stealthValue - dt * 0.8, 0, 1);
    }

    // Companion Dogs (Ozzy & Pepper)
    if (this.dogs.length > 0 && !this.cutsceneActive) {
      this._updateDogs(dt, playerPos, playerYaw);
    }

    // Escape Gate check
    if (this.escapeGateMesh && this.escapeGateMesh.visible && !this.cutsceneActive && this.config.escapeGate) {
      const g = this.config.escapeGate;
      if (dist2D(playerPos.x, playerPos.z, g.x, g.z) < 2.8) {
        this._winLevel();
        return;
      }
    }

    this._updateInteractPrompt(playerPos);
  }

  _updateWorldToys(dt, playerPos) {
    // 1. Trampoline bounce check
    for (const tr of this.trampolines) {
      if (tr.cooldown > 0) tr.cooldown -= dt;
      if (tr.cooldown <= 0 && !this.isDriving && !this.cutsceneActive) {
        const d = dist2D(playerPos.x, playerPos.z, tr.x, tr.z);
        if (d < 1.35 && Math.abs(playerPos.y - tr.y) < 0.85) {
          tr.cooldown = 0.7;
          tr.group.userData?.triggerBounce?.();
          this.audio.playTrampolineBounce();
          this.callbacks.onPlayerLaunch?.(tr.power);
          this.ui.showToast('🦘 BOING!! High jump!', 'info');
        }
      }
    }

    // 2. Radio cooldowns & active lure timer
    for (const r of this.radios) {
      if (r.cooldown > 0) r.cooldown = Math.max(0, r.cooldown - dt);
    }
    if (this.lureTarget) {
      this.lureTarget.timer -= dt;
      if (this.lureTarget.timer <= 0) {
        this.lureTarget.radio?.group?.userData?.setPlaying?.(false);
        this.lureTarget = null;
      }
    }

    // 3. Collectible Golden Bonus Coins!
    for (const c of this.bonusCoins) {
      if (c.collected) continue;
      const d = Math.hypot(
        playerPos.x - c.pos.x,
        (playerPos.y + 0.9) - c.pos.y,
        playerPos.z - c.pos.z
      );
      if (d < 1.55) {
        c.collected = true;
        c.group.visible = false;
        this.audio.playCoin();
        this._spawnSplashParticles(c.pos, 0xfacc15, 14);
        this.callbacks.onBonusCoin?.(c.value);
        this.ui.showToast(`🪙 +${c.value} Bonus Coin!`, 'success');
      }
    }

    // 4. Patrolling Mini Spiders!
    for (const sp of this.miniSpiders) {
      if (!sp.alive) continue;
      if (sp.biteCooldown > 0) sp.biteCooldown -= dt;

      let moving = false;
      if (sp.patrolPoints.length > 1) {
        const pt = sp.patrolPoints[sp.patrolIdx];
        const dx = pt.x - sp.group.position.x;
        const dz = pt.z - sp.group.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.45) {
          sp.patrolIdx = (sp.patrolIdx + 1) % sp.patrolPoints.length;
        } else {
          const step = Math.min(d, sp.speed * dt);
          sp.group.position.x += (dx / d) * step;
          sp.group.position.z += (dz / d) * step;
          sp.group.rotation.y = Math.atan2(dx, dz);
          moving = true;
        }
      }
      sp.controller.update(dt, this.time, moving);

      // Bite check against player (can jump cleanly OVER mini spiders; skip while spectating!)
      if (!this.cutsceneActive && !this.isDriving && !this.isPlayerSpectating && sp.biteCooldown <= 0 && playerPos.y < 0.75) {
        const dp = dist2D(playerPos.x, playerPos.z, sp.group.position.x, sp.group.position.z);
        if (dp < 1.05) {
          sp.biteCooldown = 2.5;
          if (this.config.mode === 'graveyard_finale' || this.config.mode === 'spider_stealth') {
            this._onCaughtByStealth();
            return;
          } else {
            this.audio.playSpiderScreech();
            this.ui.showToast('🕷️ A Mini Spider bit you & alerted Oma chi!!', 'warn');
            const oma = this.npcs.find(n => n.isOmaChi && n.alive);
            if (oma && this.config.spiderOnSpot && !oma.enragedSpider) {
              this._enrageOmaIntoSpider(oma, 'MY LITTLE SPIDER FOUND YOU!! SPIDER MODE!!');
            }
          }
        }
      }
    }
  }

  async _triggerSpiderHuntJumpscare() {
    if (this.cutsceneActive || this.ended) return;
    this.cutsceneActive = true;
    this.spiderAlert = false;
    this.scanWarningText = '';
    this.audio.playJumpscare();
    await this.ui.triggerJumpscare(1550);
    this._failLevel({
      emoji: '🕷️',
      title: 'CAUGHT BY SPIDER OMA CHI!',
      reason: 'Oma chi spotted you, mutated into a spider, and caught you! Hide behind cover every 3 seconds or shoot her fast!'
    });
  }

  _evaluateNpcSight(npc, playerPos, isCrouching) {
    if (this.config.mode === 'big_cat_heist' && playerPos.z > -12) return 0;

    const dx = playerPos.x - npc.group.position.x;
    const dz = playerPos.z - npc.group.position.z;
    const dist = Math.hypot(dx, dz);

    // Instant touch catch!
    if (dist < 1.8) return 4.0;
    if (dist > npc.visionRange) return 0;

    const angleToPlayer = Math.atan2(dx, dz);
    const angleDiff = Math.abs(normalizeAngle(angleToPlayer - npc.group.rotation.y));
    if (angleDiff > npc.visionHalfAngle) return 0;

    if (!this.hasLineOfSight(npc.group.position.x, npc.group.position.z, playerPos.x, playerPos.z)) {
      return 0;
    }

    const crouchFactor = isCrouching ? 0.58 : 1.0;
    const closeness = 1.0 - dist / npc.visionRange;
    // Sharper, harder detection rate so hiding behind walls really matters!
    return (1.35 + closeness * 2.2) * crouchFactor;
  }

  async _onCaughtByStealth() {
    if (this.cutsceneActive || this.ended) return;
    this.cutsceneActive = true;

    const mode = this.config.mode;
    if (mode === 'graveyard_finale' || mode === 'spider_stealth' || mode === 'stork_and_spider_night') {
      this.audio.playJumpscare();
      await this.ui.triggerJumpscare(1550);
      this._failLevel({
        emoji: '🕷️',
        title: 'CAUGHT BY SPIDER OMA CHI!',
        reason: mode === 'graveyard_finale'
          ? 'Spider Oma chi spotted you in the graveyard! Crouch and hide behind tombstones!'
          : 'Spider Oma chi spotted you! Stay hidden behind walls until she passes!'
      });
    } else if (mode === 'dog_sneak' || mode === 'dog_mission') {
      this.audio.playScream();
      this.ui.showSubtitle('Oma chi', 'HEY!! NO DOGS IN MY HOUSE!! GET OUT!!', 3.0);
      setTimeout(() => {
        this._failLevel({
          emoji: '🐕',
          title: 'Oma chi Spotted Ozzy & Pepper!',
          reason: 'She does NOT want dogs in her house! Hide behind walls and wait for her to turn away!'
        });
      }, 900);
    } else if (mode === 'underwater_cat') {
      const oma = this.npcs.find(n => n.isOmaChi && n.alive);
      if (oma && this.config.spiderOnSpot) {
        this.cutsceneActive = false;
        this.stealthValue = 0;
        this._enrageOmaIntoSpider(oma, 'I SAW YOU BEHIND ME!! SPIDER MODE!!');
        return;
      }
      this.audio.playJumpscare();
      await this.ui.triggerJumpscare(1500);
      this._failLevel({
        emoji: '👀',
        title: 'Oma chi Saw You!',
        reason: 'She looks behind her every 3 seconds! Hide behind the boulders before she turns!'
      });
    }
  }

  _updateDogs(dt, playerPos, playerYaw) {
    const backX = Math.sin(playerYaw);
    const backZ = Math.cos(playerYaw);
    const rightX = Math.cos(playerYaw);
    const rightZ = -Math.sin(playerYaw);

    for (const dog of this.dogs) {
      const targetX = playerPos.x + backX * 1.9 + rightX * (dog.offsetX * 0.7);
      const targetZ = playerPos.z + backZ * 1.9 + rightZ * (dog.offsetX * 0.7);
      const dx = targetX - dog.group.position.x;
      const dz = targetZ - dog.group.position.z;
      const d = Math.hypot(dx, dz);
      let moving = false;
      if (d > 0.55) {
        const spd = clamp(d * 2.8, 2.5, 8.5);
        dog.group.position.x += (dx / d) * spd * dt;
        dog.group.position.z += (dz / d) * spd * dt;
        dog.group.rotation.y = Math.atan2(dx, dz);
        moving = true;
      }
      dog.controller.update(dt, this.time, moving, dog.isPeeing);
    }

    if (this.dogGoalPos && dist2D(playerPos.x, playerPos.z, this.dogGoalPos.x, this.dogGoalPos.z) < this.dogGoalRadius) {
      this.cutsceneActive = true;
      this.stealthVisible = false;
      this.audio.playDogBark(1.0);
      setTimeout(() => this.audio.playDogBark(1.3), 240);
      this.ui.showSubtitle('Ozzy & Pepper', 'Mission accomplished!! *tinkle tinkle* Good boys Ozzy & Pepper!!', 4.0);

      for (let i = 0; i < this.dogs.length; i++) {
        const d = this.dogs[i];
        d.isPeeing = true;
        d.group.position.set(this.dogGoalPos.x + (i === 0 ? -0.9 : 0.9), 0, this.dogGoalPos.z);
        this.updaters.push((dt2, t2) => d.controller.update(dt2, t2, false, true));
      }
      setTimeout(() => this._winLevel(), 2200);
    }
  }

  _updateCarDriving(dt, input, playerPos) {
    const accel = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);

    if (accel !== 0) {
      this.carSpeed = clamp(this.carSpeed + accel * 20 * dt, -10, 18);
    } else {
      this.carSpeed *= Math.max(0, 1 - dt * 3.8);
      if (Math.abs(this.carSpeed) < 0.1) this.carSpeed = 0;
    }

    if (Math.abs(this.carSpeed) > 0.3) {
      const dirSign = this.carSpeed >= 0 ? 1 : -1;
      this.carYaw += steer * 1.9 * dirSign * dt;
    }

    const vx = Math.sin(this.carYaw) * this.carSpeed;
    const vz = Math.cos(this.carYaw) * this.carSpeed;
    const nextX = clamp(this.car.group.position.x + vx * dt, -this.config.arenaSize.width * 0.46, this.config.arenaSize.width * 0.46);
    const nextZ = clamp(this.car.group.position.z + vz * dt, -this.config.arenaSize.depth * 0.46, this.config.arenaSize.depth * 0.46);

    const testPos = new THREE.Vector3(nextX, 0, nextZ);
    this.resolvePlayerHorizontal(testPos, 1.4, 0);
    this.car.group.position.set(testPos.x, 0, testPos.z);
    this.car.group.rotation.y = this.carYaw;
    this.car.update(dt, this.carSpeed, steer);
    playerPos.set(testPos.x, 0.55, testPos.z);
  }

  _updateInteractPrompt(playerPos) {
    if (this.isDriving) {
      this.currentInteractText = '[E] Exit Car  •  WASD Drive';
      return;
    }
    let best = null;
    let bestD = Infinity;
    for (const inter of this.interactables) {
      if (!inter.canUse()) continue;
      const d = dist2D(playerPos.x, playerPos.z, inter.pos.x, inter.pos.z);
      if (d <= inter.radius && d < bestD) {
        best = inter;
        bestD = d;
      }
    }
    this.currentInteractText = best ? best.label : '';
  }

  _refreshObjectives() {
    const c = this.config;
    if (!c) return;
    const aliveNames = this.npcs
      .filter(n => n.alive && !n.cfg.friendlyUntilFed)
      .map(n => (n.isOmaChi ? 'Oma chi' : 'Opa Ruud'));

    switch (c.mode) {
      case 'tutorial':
        this.currentObjective = 'Walk behind the central wall and shoot Oma chi!';
        this.currentSubObjective = 'Try the Trampoline, Radios, Barrels & Bonus Coins!';
        break;
      case 'bedroom_sneak':
        this.currentObjective = 'Sneak into the bedroom and shoot sleeping Oma chi!';
        this.currentSubObjective = 'Hide when she looks every 3s or she turns into a SPIDER!';
        break;
      case 'push_stairs':
        this.currentObjective = 'Walk behind Oma chi and PUSH her down the stairs!';
        this.currentSubObjective = 'No gun needed — Press E or Click behind her!';
        break;
      case 'worm_chocolate':
        if (this.npcs.find(n => n.isOmaChi)?.alive) {
          this.currentObjective = '1. Shoot Oma chi making worm chocolate in the kitchen';
          this.currentSubObjective = 'Watch her 3s scan — hide behind the counter!';
        } else if (!this.flags.chocolatePickedUp) {
          this.currentObjective = '2. Grab the Worm Chocolate from the kitchen counter [E]';
          this.currentSubObjective = 'Bring it to Opa Ruud in the living room';
        } else {
          this.currentObjective = '3. Give the Worm Chocolate to Opa Ruud [E]!';
          this.currentSubObjective = 'He is waiting in the living room!';
        }
        break;
      case 'stork_and_spider_night':
        if (this.act === 1) {
          this.currentObjective = `Act 1: Save the stork! Shoot ${aliveNames.join(' & ') || 'them'}`;
          this.currentSubObjective = 'Use cover when Oma chi scans every 3 seconds!';
        } else {
          this.currentObjective = 'Act 2: Hide behind walls from Spider Oma chi!';
          this.currentSubObjective = 'Reach the glowing Safe Exit Gate at the far end';
        }
        break;
      case 'big_cat_heist':
        if (!this.flags.catRescued) {
          this.currentObjective = '1. Drive north to the Forest & rescue the stolen Cat!';
          this.currentSubObjective = 'Hide from Oma chi or she throws you in the river! (+500 1st-try bonus)';
        } else if (!this.flags.catReturnedToNeighbor) {
          this.currentObjective = '2. Bring the Cat back to the Neighbor [E] & expose the thieves!';
          this.currentSubObjective = 'Hop in your Car [E] and drive south to the Neighbor';
        } else {
          this.currentObjective = `3. Go to their yard and shoot ${aliveNames.join(' & ')}!`;
          this.currentSubObjective = this.attempts === 1 ? '⭐ 1st Try Bonus (+500 coins) ACTIVE!' : 'Finish both culprits!';
        }
        break;
      case 'bucket_prank':
        this.currentObjective = 'Prank Oma chi! Choose Water Bucket or Slime Bucket!';
        this.currentSubObjective = 'Approach Oma chi or click either bucket';
        break;
      case 'dog_sneak':
      case 'dog_mission':
        this.currentObjective = `Sneak Ozzy & Pepper to ${c.dogTarget?.label || "Oma chi's room"}!`;
        this.currentSubObjective = 'Stay out of Oma chi\'s vision cone — she hates dogs!';
        break;
      case 'underwater_cat':
        if (aliveNames.length > 0) {
          this.currentObjective = `Shoot ${aliveNames.join(' & ')} & rescue the cat!`;
          this.currentSubObjective = 'Hide behind boulders every 3s when Oma chi looks back!';
        } else {
          this.currentObjective = 'Run to the water and pull the Cat out [E]!';
          this.currentSubObjective = 'Hurry before the 30-second timer runs out!';
        }
        break;
      case 'opa_ruud_escape':
        if (this.act === 1) {
          this.currentObjective = 'Opa Ruud is enraged and chasing you!!';
          this.currentSubObjective = 'Brace yourself...';
        } else if (!this.flags.hasScrewdriver) {
          this.currentObjective = "1. Search Opa Ruud's room to find a Screwdriver!";
          this.currentSubObjective = 'Hurry! 30 seconds till BOOM!';
        } else if (!this.flags.ventUnscrewed) {
          this.currentObjective = '2. Unscrew the Air Vent cover on the wall [Click / E]!';
          this.currentSubObjective = 'Look for the blue Air Vent marker';
        } else {
          this.currentObjective = '3. Crawl through the Vents & FOLLOW THE GREEN ARROWS!';
          this.currentSubObjective = 'Escape into the Garden before BOOM!';
        }
        break;
      case 'graveyard_finale':
        this.currentObjective = 'Hide behind tombstones & escape past Spider Oma chi!';
        this.currentSubObjective = 'No gun! Watch out for Mini Spiders & red-lit Spider Oma chi!';
        break;
      case 'save_cat':
        this.currentObjective = this.flags.catRescued
          ? `Cat saved! Shoot ${aliveNames.join(' & ') || 'targets'}!`
          : `Unlock the cat cage [E] & shoot ${aliveNames.join(' & ') || 'targets'}!`;
        this.currentSubObjective = 'Hide every 3s when Oma chi scans, or she mutates into a SPIDER!';
        break;
      case 'feed_fish':
        if (!this.flags.shedDoorOpen) {
          this.currentObjective = '1. Open the Garden Shed Door [E] to go inside!';
          this.currentSubObjective = 'The Fish Food bag is locked inside the wooden shed!';
        } else if (!this.flags.hasFishFood) {
          this.currentObjective = '2. Walk INSIDE the Shed & grab the Fish Food [E]!';
          this.currentSubObjective = 'You can only feed the visible pond fish once you have Fish Food!';
        } else if (this.flags.fishFedCount < this.flags.fishTotal) {
          this.currentObjective = `3. Feed the pond fish (${this.flags.fishFedCount}/${this.flags.fishTotal}) [E], then shoot ${aliveNames.join(' & ')}`;
          this.currentSubObjective = 'Stand near the pond edge to sprinkle food!';
        } else {
          this.currentObjective = `4. Fish fed! Now shoot ${aliveNames.join(' & ')}!`;
          this.currentSubObjective = 'Use Radios to distract Oma chi & hide during her 3s scan!';
        }
        break;
      case 'prank_setup':
        if (!this.flags.prankPlanted) {
          this.currentObjective = `Sneak to Oma chi's corner chair & plant the prank [E]!`;
          this.currentSubObjective = 'Hide when she scans every 3s or use a Distraction Radio!';
        } else if (!this.flags.prankTriggered) {
          this.currentObjective = `Step back — watch Oma chi walk over and SIT on the prank!!`;
          this.currentSubObjective = 'Wait for the hilarious launch!';
        } else {
          this.currentObjective = `SHE SAT ON IT!! Shoot ${aliveNames.join(' & ')} now!!`;
          this.currentSubObjective = 'Blast her before she recovers!';
        }
        break;
      case 'spider_stealth':
        this.currentObjective = 'Hide behind walls from Spider Oma chi & reach the Safe Exit!';
        this.currentSubObjective = 'No gun! Watch her red vision cone & Mini Spiders';
        break;
      default:
        this.currentObjective = aliveNames.length > 0
          ? `Shoot ${aliveNames.join(' & ')}!`
          : 'Complete the objective!';
        this.currentSubObjective = 'Hide every 3s when Oma chi looks — or she turns into a SPIDER!';
        break;
    }
  }

  getHudState() {
    let heldLabel = '';
    if (this.heldItem === 'screwdriver') heldLabel = '🪛 Screwdriver';
    else if (this.heldItem === 'chocolate') heldLabel = '🪱 Worm Chocolate';
    else if (this.heldItem === 'cat') heldLabel = '🐱 Rescued Cat';
    else if (this.isNoGun()) {
      heldLabel = this.config?.mode === 'push_stairs'
        ? '✋ No Gun — Push Oma chi!'
        : this.config?.mode === 'graveyard_finale'
          ? '🌑 No Gun — Hide & Escape!'
          : '✋ No Gun';
    }

    return {
      levelNum: this.config?.number || 1,
      title: this.config?.title || '',
      objective: this.currentObjective,
      subObjective: this.currentSubObjective,
      actText: this.currentActText,
      timer: this.timer,
      timerUrgent: this.timer !== null && this.timer <= 10,
      noGun: this.isNoGun() || Boolean(this.heldItem),
      heldItemLabel: heldLabel,
      stealthValue: this.stealthValue,
      stealthVisible: this.stealthVisible || this.stealthValue > 0.02,
      interactText: this.currentInteractText,
      crosshairActive: Boolean(this.currentInteractText),
      isDriving: this.isDriving,
      scanWarningText: this.scanWarningText,
      spiderAlert: this.spiderAlert
    };
  }

  getWorldSyncSnapshot() {
    return {
      act: this.act,
      timer: this.timer !== null ? Number(this.timer.toFixed(2)) : null,
      npcs: this.npcs.map((n) => ({
        id: n.id,
        x: Number(n.group.position.x.toFixed(2)),
        y: Number(n.group.position.y.toFixed(2)),
        z: Number(n.group.position.z.toFixed(2)),
        yaw: Number(n.group.rotation.y.toFixed(3)),
        hp: n.hp,
        maxHp: n.maxHp,
        alive: n.alive,
        enraged: n.enragedSpider,
        scanning: n.isScanning,
        stealth: n.stealthActive,
        vis: n.group.visible
      })),
      spiders: this.miniSpiders.map((s) => ({
        x: Number(s.group.position.x.toFixed(2)),
        z: Number(s.group.position.z.toFixed(2)),
        yaw: Number(s.group.rotation.y.toFixed(2)),
        alive: s.alive
      })),
      car: this.car ? {
        x: Number(this.car.group.position.x.toFixed(2)),
        z: Number(this.car.group.position.z.toFixed(2)),
        yaw: Number(this.carYaw.toFixed(3))
      } : null
    };
  }

  receiveWorldSyncSnapshot(snap) {
    if (!snap) return;
    this._latestWorldSnap = snap;
  }

  _applyWorldSyncSnapshot(snap, dt) {
    const lerpT = Math.min(1, dt * 14);
    if (typeof snap.timer === 'number' && this.timer !== null) {
      this.timer = snap.timer;
    }

    if (Array.isArray(snap.npcs)) {
      for (const s of snap.npcs) {
        const npc = this.npcs.find((n) => n.id === s.id);
        if (!npc) continue;
        npc.group.visible = s.vis !== false;

        // Detect Host-authoritative death -> launch matching ragdoll on Guest!
        if (npc.alive && !s.alive) {
          npc.alive = false;
          npc.stealthActive = false;
          npc.enragedSpider = false;
          if (npc.visionCone) npc.visionCone.visible = false;
          npc.controller.setHpBar?.(0, s.maxHp || npc.maxHp);
          if (npc.controller.startRagdoll && !npc.controller.isRagdoll?.()) {
            npc.controller.startRagdoll(
              new THREE.Vector3((Math.random() - 0.5) * 4, 6.2, -5.5),
              new THREE.Vector3(6, 5, 4),
              { gravity: 19.5, bounciness: 0.44 }
            );
          }
          continue;
        }

        if (!npc.alive) continue;

        const prevX = npc.group.position.x;
        const prevZ = npc.group.position.z;
        npc.group.position.x += (s.x - npc.group.position.x) * lerpT;
        npc.group.position.y += (s.y - npc.group.position.y) * lerpT;
        npc.group.position.z += (s.z - npc.group.position.z) * lerpT;
        const diffYaw = normalizeAngle(s.yaw - npc.group.rotation.y);
        npc.group.rotation.y += diffYaw * lerpT;
        npc._netMoving = Math.hypot(npc.group.position.x - prevX, npc.group.position.z - prevZ) > 0.008;

        if (npc.hp !== s.hp || npc.maxHp !== s.maxHp) {
          npc.hp = s.hp;
          npc.maxHp = s.maxHp;
          npc.controller.setHpBar?.(npc.hp, npc.maxHp);
        }
        if (s.enraged && !npc.enragedSpider && npc.isOmaChi) {
          npc.enragedSpider = true;
          npc.controller.setEnragedSpider?.(true);
          this.spiderAlert = true;
          this.scanWarningText = '🕷️ SPOTTED! SPIDER OMA CHI IS HUNTING YOU!';
        }
        npc.isScanning = Boolean(s.scanning);
        npc.stealthActive = Boolean(s.stealth);
        if (npc.visionCone) npc.visionCone.visible = npc.stealthActive;
      }
    }

    if (Array.isArray(snap.spiders)) {
      for (let i = 0; i < snap.spiders.length && i < this.miniSpiders.length; i++) {
        const ss = snap.spiders[i];
        const sp = this.miniSpiders[i];
        sp.alive = ss.alive;
        sp.group.visible = ss.alive;
        if (ss.alive) {
          sp.group.position.x += (ss.x - sp.group.position.x) * lerpT;
          sp.group.position.z += (ss.z - sp.group.position.z) * lerpT;
          sp.group.rotation.y = ss.yaw;
        }
      }
    }

    if (snap.car && this.car && !this.isDriving) {
      this.car.group.position.x += (snap.car.x - this.car.group.position.x) * lerpT;
      this.car.group.position.z += (snap.car.z - this.car.group.position.z) * lerpT;
      this.carYaw = snap.car.yaw;
      this.car.group.rotation.y = this.carYaw;
    }
  }

  _winLevel() {
    if (this.ended) return;
    this.ended = true;
    this.spiderAlert = false;
    this.scanWarningText = '';
    this.audio.stopAllLoops();

    const bonusCoins = (this.config.firstTryBonus && this.attempts === 1) ? this.config.firstTryBonus : 0;
    const bonusLabel = bonusCoins > 0 ? '1st-Try Bonus!' : '';

    this.callbacks.onWin?.({
      levelNum: this.config.number,
      title: this.config.title,
      baseCoins: this.config.reward,
      bonusCoins,
      bonusLabel,
      whiteLightFinale: Boolean(this.config.whiteLightFinale)
    });
  }

  _damagePlayer(amount = 1, sourceLabel = 'Oma chi', failPayload = null) {
    if (this.ended || this.cutsceneActive || this.playerHitCooldown > 0 || this.petLastStandActive) return;
    this.playerHitCooldown = 1.35;
    this.playerHp = Math.max(0, this.playerHp - amount);
    this.ui.setPlayerHp?.(this.playerHp, this.playerMaxHp);
    this.audio.playError?.();

    if (this.playerHp > 0) {
      this.ui.showToast(`💔 Hit by ${sourceLabel}! (${this.playerHp}/${this.playerMaxHp} HP left)`, 'warn');
      return;
    }

    // Player ran out of 4 HP — if your Pet is alive, your Pet keeps fighting for you!!
    if (this.activePet && this.activePet.alive && this.config.mode !== 'graveyard_finale' && this.config.mode !== 'opa_ruud_escape') {
      this.petLastStandActive = true;
      this.ui.showToast(`🐾 You fell! ${this.activePet.meta.icon} ${this.activePet.meta.name} is fighting for you!!`, 'warn');
      return;
    }

    if (sourceLabel === 'Spider Oma chi') {
      this._triggerSpiderHuntJumpscare();
    } else {
      this._failLevel(failPayload || {
        emoji: '💀',
        title: 'You Were Defeated!',
        reason: `${sourceLabel} drained all 4 of your hearts!`
      });
    }
  }

  _failLevel({ emoji, title, reason }) {
    if (this.ended) return;
    this.ended = true;
    this.spiderAlert = false;
    this.scanWarningText = '';
    this.audio.stopAllLoops();
    this.callbacks.onFail?.({ emoji, title, reason });
  }
}
