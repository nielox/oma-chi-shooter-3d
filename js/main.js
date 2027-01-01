// Main entry point for Oma Chi Shooter 3D
import * as THREE from '../lib/three.module.js';
import { GUNS, GUN_MAP, OUTFIT_MAP, CHARACTER_MAP, PET_MAP, PLAYER_CONFIG, TOTAL_LEVELS } from './constants.js';
import { loadSave, persistSave, resetSave } from './storage.js';
import { audio } from './audio.js';
import { WeaponEffectManager } from './weaponEffects.js';
import { setCustomOmaFace } from './textures.js';
import { createGunViewmodel, createFriendPlayer } from './models.js';
import { ALL_LEVEL_META, getLevelConfig } from './levels.js';
import { BarberMiniGame } from './barberGame.js';
import { LevelRuntime } from './levelRuntime.js';
import { LanCoopManager } from './lanCoop.js';
import { GameUI } from './ui.js';

class OmaChiShooterApp {
  constructor() {
    this.save = loadSave();
    audio.setVolume(this.save.volume);
    if (this.save.customFaceDataUrl) {
      setCustomOmaFace(this.save.customFaceDataUrl);
    }

    this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'barber' | 'modal'
    this.currentLevelNum = Math.min(this.save.highestUnlocked || 1, TOTAL_LEVELS);
    this.levelAttempts = {};
    this.barberGame = null;
    this.cameraOverrideFn = null;

    // Player physics & look state
    this.playerPos = new THREE.Vector3(0, 0, 14);
    this.playerVelY = 0;
    this.onGround = true;
    this.yaw = 0;
    this.pitch = 0;
    this.currentEyeHeight = PLAYER_CONFIG.eyeHeight;
    this.shootCooldown = 0;
    this.footstepTimer = 0;

    // Input state
    this.keys = Object.create(null);
    this.pointerLocked = false;
    this.isDraggingLook = false;
    this.mouseDownFire = false;
    this.lastWheelSwitchTime = 0;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.dragMoved = 0;

    // Raycaster & Viewmodel
    this.raycaster = new THREE.Raycaster();
    this.viewmodel = null;
    this.viewmodelId = null;
    this.playerLight = null;

    // Serverless LAN Co-op Friend & Spectator state
    this.friendAvatar = null;
    this.friendTargetPos = new THREE.Vector3(0, 0, 14);
    this.friendTargetYaw = 0;
    this.friendMoving = false;
    this.friendCrouch = false;
    this.localDead = false;
    this.localDowned = false;
    this.localDownedTimer = 0;
    this.localBeingRevivedPct = 0;
    this.reviveGraceTimer = 0;
    this.peerDead = false;
    this.peerDowned = false;
    this.peerDownedSec = 0;
    this.reviveHoldTime = 0;
    this.isSpectating = false;
    this._emoteIdx = 0;

    // ADS Zoom & Gamepad Controller state
    this.isAimingMouse = false;
    this.adsAmount = 0;
    this.gpMoveX = 0;
    this.gpMoveZ = 0;
    this.gpJump = false;
    this.gpCrouch = false;
    this.gpSprint = false;
    this.gpAim = false;
    this.gpInteractHeld = false;
    this.gpPrevButtons = {};
    this.gamepadConnected = false;

    // Chinese Star Dragon Double-Tap SPACE / Controller A Flight state
    this.isFlying = false;
    this._lastSpaceTap = 0;
    this._gpCursorX = window.innerWidth * 0.5;
    this._gpCursorY = window.innerHeight * 0.5;
    this._gpFocusIdx = -1;
    this._gpFocusedEl = null;
    this._gpBarberDown = false;
    this._gpLastScreen = null;
    this._activeGpIndex = -1;
    this._gpTimestamps = {};

    this._initThree();
    this._initSubsystems();
    this._bindInput();

    this.ui.syncState(this.save, ALL_LEVEL_META);
    this.ui.showScreen('menu');

    // Render scenic preview background on main menu
    this._loadMenuBackdrop();

    this.lastFrameTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _initThree() {
    const container = document.getElementById('game-canvas-container');
    this.canvasContainer = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7dd3fc);

    this.camera = new THREE.PerspectiveCamera(
      72,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.08,
      220
    );
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Subtle flashlight / pocket light attached to camera (dim glow in dark graveyard / night levels)
    this.playerLight = new THREE.PointLight(0xfff1d6, 0, 12);
    this.playerLight.position.set(0, 0, 0);
    this.camera.add(this.playerLight);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _initSubsystems() {
    this.weaponEffects = new WeaponEffectManager(this.scene, audio);

    this.ui = new GameUI({
      onPlayContinue: () => {
        audio.unlock();
        audio.playButton();
        const target = Math.min(this.save.highestUnlocked || 1, TOTAL_LEVELS);
        this.startLevel(target, true);
      },
      onSelectLevel: (num) => {
        audio.unlock();
        audio.playButton();
        this.startLevel(num, true);
      },
      onRestartLevel: () => {
        audio.unlock();
        audio.playButton();
        this.startLevel(this.currentLevelNum, false);
      },
      onNextLevel: () => {
        audio.unlock();
        audio.playButton();
        const next = Math.min(this.currentLevelNum + 1, TOTAL_LEVELS);
        this.startLevel(next, true);
      },
      onResumeGame: () => {
        audio.unlock();
        audio.playButton();
        this._resumeGameplay();
      },
      onMainMenu: () => {
        audio.playButton();
        this._goToMainMenu();
      },
      onBuyGun: (gunId) => this._buyGun(gunId),
      onEquipGun: (gunId) => this._equipGun(gunId),
      onWatchGunAd: (gunId) => this._watchGunAd(gunId),
      onBuyOutfit: (outfitId) => this._buyOutfit(outfitId),
      onEquipOutfit: (outfitId) => this._equipOutfit(outfitId),
      onBuyCharacter: (charId) => this._buyCharacter(charId),
      onEquipCharacter: (charId) => this._equipCharacter(charId),
      onBuyPet: (petId) => this._buyPet(petId),
      onEquipPet: (petId) => this._equipPet(petId),
      onRedeemSecretCode: (code) => this._redeemSecretCode(code),
      onSensitivityChange: (val) => {
        this.save.sensitivity = val;
        persistSave(this.save);
      },
      onVolumeChange: (val) => {
        this.save.volume = val;
        audio.setVolume(val);
        persistSave(this.save);
      },
      onToggleUnlockAll: (enabled) => {
        this.save.unlockAllMode = Boolean(enabled);
        persistSave(this.save);
        this.ui.syncState(this.save, ALL_LEVEL_META);
        this.ui.showToast(
          enabled ? '🔓 All 100 levels unlocked for freeplay!' : '🔒 Progressive level unlocking restored',
          'info'
        );
      },
      onResetSave: () => {
        this.save = resetSave();
        setCustomOmaFace(null);
        audio.setVolume(this.save.volume);
        this.ui.syncState(this.save, ALL_LEVEL_META);
        this.ui.showToast('Progress reset to Level 1!', 'info');
        this._goToMainMenu();
      },
      onPrankChoice: (choice) => {
        audio.unlock();
        this.runtime.handlePrankChoice(choice);
      },
      onRestartCampaign: () => {
        audio.unlock();
        audio.playButton();
        this.startLevel(1, true);
      },
      onLanHostRoom: (name) => this.lan.hostRoom(name),
      onLanJoinRoom: (code, name) => this.lan.joinRoom(code, name),
      onLanSameDevice: (name) => {
        this.lan.connectSameDevice('host', name);
        this.ui.showToast('⚡ Same-PC Co-op Tab paired! Open index.html in another tab & click this too!', 'success');
      },
      onLanDisconnect: () => this.lan.disconnect(true)
    });

    this.lan = new LanCoopManager({
      onStatusChange: (status) => {
        this.ui.updateLanStatus(status);
        if (this.friendAvatar) {
          this.friendAvatar.setName(status.peerName);
          this.friendAvatar.group.visible = status.connected && this.mode === 'playing';
        }
        if (status.connected && status.role === 'host' && this.mode === 'playing') {
          this.lan.sendLevelSync(this.currentLevelNum);
        }
        if (status.message) this.ui.showToast(`🤝 ${status.message}`, status.connected ? 'success' : 'info');
      },
      onPeerState: (data) => {
        this.friendTargetPos.set(data.x, data.y, data.z);
        this.friendTargetYaw = data.yaw || 0;
        this.friendMoving = Boolean(data.moving);
        this.friendCrouch = Boolean(data.crouch);
        if (typeof data.dead === 'boolean') {
          this.peerDead = data.dead;
        }
        if (typeof data.downed === 'boolean') {
          this.peerDowned = data.downed;
          this.peerDownedSec = data.downedSec || 0;
        }
        if (data.charId && this.friendAvatar?.setCharacter) {
          this.friendAvatar.setCharacter(data.charId);
        }
        if (this.friendAvatar && this.mode === 'playing') {
          this.friendAvatar.group.visible = !this.peerDead;
          this.friendAvatar.setDowned?.(this.peerDowned, this.peerDownedSec);
        }
      },
      onReviveProgress: (pct) => {
        if (this.localDowned) {
          this.localBeingRevivedPct = pct;
        }
      },
      onReviveComplete: () => {
        if (this.localDowned) {
          this.localDowned = false;
          this.localDownedTimer = 0;
          this.localBeingRevivedPct = 0;
          this.reviveGraceTimer = 2.5;
          this.runtime.isPlayerSpectating = false;
          this._setViewmodelVisible(true);
          this.ui.setSpectatorBanner(false);
          audio.playReviveComplete();
          this.ui.showToast('💚 REVIVED BY YOUR TEAMMATE!! Back in the fight!', 'success');
        }
      },
      onBarberAction: (action) => {
        if (this.barberGame && this.mode === 'barber') {
          this.barberGame.applyRemoteAction?.(action);
        }
      },
      onWorldState: (snap) => {
        if (this.mode === 'playing' && this.runtime && this.lan?.role === 'guest') {
          this.runtime.isLanGuest = true;
          this.runtime.receiveWorldSyncSnapshot(snap);
        }
      },
      onPeerDead: (isDead, reason) => {
        this.peerDead = isDead;
        if (isDead) {
          if (this.friendAvatar) this.friendAvatar.group.visible = false;
          if (this.localDead) {
            // Both players are now down! Show fail modal together!
            this._exitSpectatorAndFail({
              emoji: '💀',
              title: 'Both Players Down!',
              reason: reason || 'Both you and your teammate were caught! Press R to retry together!'
            });
          } else {
            this.ui.showToast(`💀 ${this.lan.peerName} went down and is SPECTATING YOU! Clutch the level to revive them!`, 'warn');
          }
        }
      },
      onMatchResult: (kind, payload) => {
        if (kind === 'win' && this.mode === 'playing') {
          this._handleLevelWin(payload, true);
        } else if (kind === 'fail' && this.mode === 'playing') {
          this._exitSpectatorAndFail(payload);
        }
      },
      onPeerShot: (data) => {
        if (this.mode !== 'playing' || !this.runtime) return;
        const origin = new THREE.Vector3(data.ox, data.oy, data.oz);
        const dir = new THREE.Vector3(data.dx, data.dy, data.dz).normalize();
        this.runtime.handleShot(data.gunId || 'shotgun', origin, new THREE.Raycaster(origin, dir));
      },
      onPeerInteract: (data) => {
        if (this.mode !== 'playing' || !this.runtime) return;
        this.runtime.tryInteract(new THREE.Vector3(data.x, data.y, data.z));
      },
      onLevelSync: (levelNum) => {
        if (levelNum && levelNum !== this.currentLevelNum) {
          this.ui.showToast(`🤝 Host switched to Level ${levelNum}!`, 'info');
          this.startLevel(levelNum, true, true);
        } else if (this.mode !== 'playing') {
          this.startLevel(levelNum || 1, true, true);
        }
      },
      onEmote: (text, sender) => {
        audio.playButton();
        this.ui.showSubtitle(sender || 'Friend', text, 3.5);
      }
    });

    this.friendAvatar = createFriendPlayer('Friend');
    this.friendAvatar.group.visible = false;
    this.scene.add(this.friendAvatar.group);

    this.runtime = new LevelRuntime(this.scene, audio, this.weaponEffects, this.ui, {
      onWin: (info) => this._handleLevelWin(info),
      onFail: (info) => this._handleLevelFail(info),
      onHeldItemChange: (itemId) => this._refreshViewmodel(itemId),
      onPlayerTeleport: (pos, yaw) => {
        this.playerPos.copy(pos);
        this.playerVelY = 0;
        if (typeof yaw === 'number') this.yaw = yaw;
      },
      onPlayerLaunch: (velY) => {
        this.playerVelY = velY || 13.5;
        this.onGround = false;
      },
      onBonusCoin: (amount) => {
        this.save.coins += amount;
        this.save.totalCoinsEarned += amount;
        persistSave(this.save);
        this.ui.syncState(this.save, ALL_LEVEL_META);
      },
      onCameraOverride: (fnOrNull) => {
        this.cameraOverrideFn = fnOrNull;
      }
    });
  }

  _loadMenuBackdrop() {
    // Load Level 1 gently in the background as a scenic live 3D diorama behind the main menu
    const cfg = getLevelConfig(1);
    this.runtime.loadLevel(cfg, { outfitId: this.save.equippedOutfit, attempts: 1 });
    this._setViewmodelVisible(false);
    this.ui.hideSubtitle();
  }

  _goToMainMenu() {
    this._stopBarberIfActive();
    this._exitPointerLock();
    this.mode = 'menu';
    this.isSpectating = false;
    this.localDead = false;
    this.localDowned = false;
    this.peerDead = false;
    this.peerDowned = false;
    this.reviveHoldTime = 0;
    this.ui.setSpectatorBanner(false);
    this.cameraOverrideFn = null;
    this.ui.showPointerPrompt(false);
    this.ui.showScreen('menu');
    this.ui.syncState(this.save, ALL_LEVEL_META);
    this._loadMenuBackdrop();
  }

  _stopBarberIfActive() {
    if (this.barberGame) {
      this.barberGame.stop();
      this.barberGame = null;
    }
  }

  startLevel(levelNum, resetAttempts = true, fromLanSync = false) {
    audio.unlock();
    this._stopBarberIfActive();
    this.cameraOverrideFn = null;
    this.currentLevelNum = Math.max(1, Math.min(TOTAL_LEVELS, levelNum));
    if (!fromLanSync && this.lan?.connected) {
      this.lan.sendLevelSync(this.currentLevelNum);
    }

    if (resetAttempts) {
      this.levelAttempts[this.currentLevelNum] = 1;
    } else {
      this.levelAttempts[this.currentLevelNum] = (this.levelAttempts[this.currentLevelNum] || 0) + 1;
    }

    const cfg = getLevelConfig(this.currentLevelNum);

    // Special Interactive Mini-Game for Level 4 (Shave Hair -> Shave Eyebrows -> Free Draw -> NEXT!)
    if (cfg.isMiniGame && cfg.miniGameType === 'barber') {
      this._exitPointerLock();
      this.runtime.clear();
      this.mode = 'barber';
      this.ui.showPointerPrompt(false);
      this.ui.showScreen('barber');

      this.barberGame = new BarberMiniGame(this.ui.getBarberContainer(), audio, {
        target: cfg.barberTarget || 'omaChi',
        onBarberAction: (action) => {
          if (this.lan?.connected) this.lan.sendBarberAction(action);
        },
        onComplete: (drawnDataUrl) => {
          this._stopBarberIfActive();
          if (drawnDataUrl && cfg.barberTarget !== 'opaRuud') {
            this.save.customFaceDataUrl = drawnDataUrl;
            setCustomOmaFace(drawnDataUrl);
            persistSave(this.save);
          }
          const winPayload = {
            levelNum: cfg.number,
            title: cfg.title,
            baseCoins: cfg.reward,
            bonusCoins: 0,
            bonusLabel: '',
            whiteLightFinale: false
          };
          if (cfg.number === 4) {
            this.ui.playForcedVideo({
              src: './assets/gemini_generated_video_589ad2c2.mp4',
              badge: '🎬 LEVEL 4 MAKEOVER REVEAL!',
              statusText: "Oma chi's brand-new makeover reveal...",
              onFinished: () => this._handleLevelWin(winPayload)
            });
          } else {
            this._handleLevelWin(winPayload);
          }
        },
        onExit: () => {
          this._stopBarberIfActive();
          this.mode = 'paused';
          this.ui.showScreen('pause');
        }
      });
      this.barberGame.start();
      return;
    }

    // Standard 3D Level
    this.mode = 'playing';
    this.isSpectating = false;
    this.localDead = false;
    this.localDowned = false;
    this.localDownedTimer = 0;
    this.localBeingRevivedPct = 0;
    this.reviveGraceTimer = 0;
    this.peerDead = false;
    this.peerDowned = false;
    this.reviveHoldTime = 0;
    this.ui.setSpectatorBanner(false);
    this.keys = Object.create(null);
    this.playerPos.set(cfg.spawn.x, cfg.spawn.y || 0, cfg.spawn.z);
    this.playerVelY = 0;
    this.onGround = true;
    this.yaw = cfg.spawn.yaw || 0;
    this.pitch = 0;
    this.shootCooldown = 0;

    // Dim warm player pocket light for dark / night / graveyard levels so tombstones are readable nearby
    this.playerLight.intensity = cfg.mode === 'graveyard_finale' ? 1.45 : cfg.nightMode ? 1.15 : 0;

    this.isFlying = false;
    this.ui.setFlightActive(false);
    this.ui.setAdsScope(false, false);

    this.runtime.loadLevel(cfg, {
      outfitId: this.save.equippedOutfit,
      equippedPet: this.save.equippedPet,
      attempts: this.levelAttempts[this.currentLevelNum],
      useCustomFace: false
    });
    this.runtime.isLanGuest = Boolean(this.lan?.connected && this.lan.role === 'guest');
    this.runtime.isPlayerSpectating = false;

    this._refreshViewmodel(cfg.noGun ? 'empty' : null);
    this._setViewmodelVisible(true);
    this.ui.syncState(this.save, ALL_LEVEL_META);
    this.ui.showScreen('playing');
    this.ui.updateHUD(this.runtime.getHudState());
    this.ui.showPointerPrompt(!this.pointerLocked);
  }

  _resumeGameplay() {
    if (this.mode === 'barber') {
      this.ui.showScreen('barber');
      return;
    }
    this.mode = 'playing';
    this.ui.showScreen('playing');
    this.ui.showPointerPrompt(!this.pointerLocked);
    this._requestPointerLock();
  }

  _handleLevelWin(info, fromLanSync = false) {
    const { levelNum, title, baseCoins, bonusCoins = 0, bonusLabel = '', whiteLightFinale = false } = info;
    if (!fromLanSync && this.lan?.connected) {
      this.lan.sendMatchResult('win', info);
    }
    this.isSpectating = false;
    this.localDead = false;
    this.peerDead = false;
    this.ui.setSpectatorBanner(false);
    this._exitPointerLock();
    this.mode = 'modal';
    this.ui.showPointerPrompt(false);

    const alreadyCleared = this.save.completedLevels.includes(levelNum);
    const earnedBase = alreadyCleared ? Math.round(baseCoins * 0.25) : baseCoins;
    const earnedBonus = (levelNum === 7 && bonusCoins > 0 && !this.save.level7BonusClaimed)
      ? bonusCoins
      : (levelNum !== 7 ? bonusCoins : 0);

    if (levelNum === 7 && earnedBonus > 0) {
      this.save.level7BonusClaimed = true;
    }

    const totalAdded = earnedBase + earnedBonus;
    this.save.coins += totalAdded;
    this.save.totalCoinsEarned += totalAdded;

    if (!alreadyCleared) {
      this.save.completedLevels.push(levelNum);
    }
    if (levelNum >= this.save.highestUnlocked && levelNum < TOTAL_LEVELS) {
      this.save.highestUnlocked = levelNum + 1;
    }
    persistSave(this.save);
    this.ui.syncState(this.save, ALL_LEVEL_META);

    if (whiteLightFinale) {
      // LEVEL 101 ENDING VIDEO -> then radiant Grand Finale Victory Screen!
      this.ui.playForcedVideo({
        src: './assets/gemini_generated_video_aa21980d.mp4',
        badge: '🎬 GRAND FINALE ENDING CUTSCENE • LEVEL 101',
        statusText: 'You beat Oma Chi Shooter 3D! Enjoy the ending cutscene...',
        onFinished: () => {
          audio.playWhiteLightEscape();
          this.ui.showWhiteLightEscape(this.save);
        }
      });
    } else {
      audio.playVictory();
      audio.playCoin();
      this.ui.showLevelComplete({
        levelNum,
        title,
        baseCoins: earnedBase,
        bonusCoins: earnedBonus,
        bonusLabel,
        totalCoins: this.save.coins,
        isReplay: alreadyCleared,
        hasNext: levelNum < TOTAL_LEVELS
      });
    }
  }

  _handleLevelFail({ emoji, title, reason }) {
    if (this.reviveGraceTimer > 0) {
      this.runtime.ended = false;
      this.runtime.cutsceneActive = false;
      return;
    }
    // In LAN Co-op: if teammate is still alive, enter 5-second DOWNED state (teammate can revive in 3s!)
    if (this.lan?.connected && !this.peerDead && !this.peerDowned && !this.isSpectating && !this.localDowned) {
      this.localDowned = true;
      this.localDownedTimer = 5.0;
      this.localBeingRevivedPct = 0;
      this.runtime.ended = false;
      this.runtime.cutsceneActive = false;
      this.runtime.isPlayerSpectating = true;
      this._setViewmodelVisible(false);
      this.ui.setSpectatorBanner(true, this.lan.peerName || 'Friend', `🩸 DOWNED! 5.0s left — ${this.lan.peerName} can hold [E] for 3s to REVIVE you!`);
      this.ui.showToast(`🩸 You are DOWNED! ${this.lan.peerName} has 5s to hold [E] and revive you!`, 'warn');
      return;
    }

    if (this.lan?.connected) {
      this.lan.sendMatchResult('fail', { emoji, title, reason });
    }
    this._exitSpectatorAndFail({ emoji, title, reason });
  }

  _exitSpectatorAndFail({ emoji, title, reason }) {
    this.isSpectating = false;
    this.localDead = false;
    this.localDowned = false;
    this.peerDead = false;
    this.peerDowned = false;
    this.reviveHoldTime = 0;
    this.ui.setSpectatorBanner(false);
    this._exitPointerLock();
    this.mode = 'modal';
    this.ui.showPointerPrompt(false);
    this.ui.showLevelFail({ emoji, title, reason });
  }

  // === Shop & Equipment ===
  _watchGunAd(gunId) {
    if (gunId !== 'oma_chi_gun') return;
    if (this.save.ownedGuns.includes('oma_chi_gun')) {
      this._equipGun('oma_chi_gun');
      return;
    }
    const watched = Number(this.save.omaChiGunAdsWatched) || 0;
    const req = GUN_MAP.oma_chi_gun?.adsRequired || 10;
    const nextNum = Math.min(req, watched + 1);
    audio.stopAllLoops();
    this.ui.playForcedVideo({
      src: './assets/gemini_generated_video_aaa89908.mp4',
      badge: `📺 SPONSORED AD • Watch #${nextNum} / ${req} • NO SKIPPING!`,
      statusText: `Watch all ${req} ads completely (no skipping or fast-forwarding!) to unlock the FREE Oma Chi Gun!`,
      onFinished: () => {
        this.save.omaChiGunAdsWatched = watched + 1;
        if (this.save.omaChiGunAdsWatched >= req) {
          if (!this.save.ownedGuns.includes('oma_chi_gun')) {
            this.save.ownedGuns.push('oma_chi_gun');
          }
          this.save.equippedGun = 'oma_chi_gun';
          persistSave(this.save);
          audio.playVictory();
          this._refreshViewmodel();
          this.ui.syncState(this.save, ALL_LEVEL_META);
          this.ui.showToast('🕸️🎉 10/10 ADS WATCHED!! OMA CHI GUN UNLOCKED & EQUIPPED FOR FREE!!', 'success');
        } else {
          persistSave(this.save);
          audio.playCoin();
          this.ui.syncState(this.save, ALL_LEVEL_META);
          this.ui.showToast(`📺 Ad ${this.save.omaChiGunAdsWatched} / ${req} watched! ${req - this.save.omaChiGunAdsWatched} more to unlock Oma Chi Gun!`, 'info');
        }
      }
    });
  }

  _buyGun(gunId) {
    const gun = GUN_MAP[gunId];
    if (!gun) return;
    if (this.save.ownedGuns.includes(gunId)) {
      this._equipGun(gunId);
      return;
    }
    if (this.save.coins < gun.price) {
      audio.playError();
      this.ui.showToast(`Need ${(gun.price - this.save.coins).toLocaleString()} more coins!`, 'warn');
      return;
    }
    this.save.coins -= gun.price;
    this.save.ownedGuns.push(gunId);
    this.save.equippedGun = gunId;
    persistSave(this.save);
    audio.playBuy();
    this._refreshViewmodel(this.runtime.heldItem);
    this.ui.syncState(this.save, ALL_LEVEL_META);
    this.ui.showToast(`🔫 Bought & equipped ${gun.name}!`, 'success');
  }

  _equipGun(gunId) {
    if (!this.save.ownedGuns.includes(gunId)) {
      audio.playError();
      this.ui.showToast('Buy this gun in the Shop first [B]!', 'warn');
      return;
    }
    this.save.equippedGun = gunId;
    persistSave(this.save);
    audio.playButton();
    this._refreshViewmodel(this.runtime.heldItem);
    this.ui.syncState(this.save, ALL_LEVEL_META);
    const gun = GUN_MAP[gunId];
    if (gun) this.ui.showToast(`${gun.icon} Equipped ${gun.name}`, 'info');
  }

  _buyOutfit(outfitId) {
    const outfit = OUTFIT_MAP[outfitId];
    if (!outfit) return;
    if (this.save.ownedOutfits.includes(outfitId)) {
      this._equipOutfit(outfitId);
      return;
    }
    if (this.save.coins < outfit.price) {
      audio.playError();
      this.ui.showToast(`Need ${(outfit.price - this.save.coins).toLocaleString()} more coins!`, 'warn');
      return;
    }
    this.save.coins -= outfit.price;
    this.save.ownedOutfits.push(outfitId);
    this.save.equippedOutfit = outfitId;
    persistSave(this.save);
    audio.playBuy();
    this.runtime.setOmaOutfit(outfitId);
    this.ui.syncState(this.save, ALL_LEVEL_META);
    this.ui.showToast(`👗 Oma chi is now wearing ${outfit.name}!`, 'success');
  }

  _equipOutfit(outfitId) {
    if (!this.save.ownedOutfits.includes(outfitId)) return;
    this.save.equippedOutfit = outfitId;
    persistSave(this.save);
    audio.playButton();
    this.runtime.setOmaOutfit(outfitId);
    this.ui.syncState(this.save, ALL_LEVEL_META);
    const outfit = OUTFIT_MAP[outfitId];
    if (outfit) this.ui.showToast(`${outfit.icon} Oma chi equipped ${outfit.name}!`, 'info');
  }

  _buyCharacter(charId) {
    const ch = CHARACTER_MAP[charId];
    if (!ch) return;
    if (!Array.isArray(this.save.ownedCharacters)) this.save.ownedCharacters = ['default'];
    if (this.save.ownedCharacters.includes(charId)) {
      this._equipCharacter(charId);
      return;
    }
    if (this.save.coins < ch.price) {
      audio.playError();
      this.ui.showToast(`Need ${(ch.price - this.save.coins).toLocaleString()} more coins!`, 'warn');
      return;
    }
    this.save.coins -= ch.price;
    this.save.ownedCharacters.push(charId);
    this.save.equippedCharacter = charId;
    persistSave(this.save);
    audio.playBuy();
    this._refreshViewmodel();
    this.ui.syncState(this.save, ALL_LEVEL_META);
    this.ui.showToast(`${ch.icon} Unlocked & equipped ${ch.name}!`, 'success');
  }

  _equipCharacter(charId) {
    if (!Array.isArray(this.save.ownedCharacters) || !this.save.ownedCharacters.includes(charId)) return;
    this.save.equippedCharacter = charId;
    if (charId !== 'chinese_dragon') {
      this.isFlying = false;
      this.ui.setFlightActive(false);
    }
    persistSave(this.save);
    audio.playButton();
    this._refreshViewmodel();
    this.ui.syncState(this.save, ALL_LEVEL_META);
    const ch = CHARACTER_MAP[charId];
    if (ch) this.ui.showToast(`${ch.icon} Now playing as ${ch.name}!`, 'info');
  }

  _buyPet(petId) {
    const pet = PET_MAP[petId];
    if (!pet) return;
    if (!Array.isArray(this.save.ownedPets)) this.save.ownedPets = [];
    if (this.save.ownedPets.includes(petId)) {
      this._equipPet(petId);
      return;
    }
    if (this.save.coins < pet.price) {
      audio.playError();
      this.ui.showToast(`Need ${(pet.price - this.save.coins).toLocaleString()} more coins!`, 'warn');
      return;
    }
    this.save.coins -= pet.price;
    this.save.ownedPets.push(petId);
    this.save.equippedPet = petId;
    persistSave(this.save);
    audio.playBuy();
    this.ui.syncState(this.save, ALL_LEVEL_META);
    this.ui.showToast(`${pet.icon} Unlocked & equipped ${pet.name}! (-${pet.damage} HP/hit)`, 'success');
  }

  _equipPet(petId) {
    if (petId === null) {
      this.save.equippedPet = null;
      persistSave(this.save);
      audio.playButton();
      this.ui.syncState(this.save, ALL_LEVEL_META);
      this.ui.showToast('🐾 Pet unequipped', 'info');
      return;
    }
    if (!Array.isArray(this.save.ownedPets) || !this.save.ownedPets.includes(petId)) return;
    this.save.equippedPet = petId;
    persistSave(this.save);
    audio.playButton();
    this.ui.syncState(this.save, ALL_LEVEL_META);
    const pet = PET_MAP[petId];
    if (pet) this.ui.showToast(`${pet.icon} Equipped ${pet.name}! It will join you next level!`, 'info');
  }

  _redeemSecretCode(code) {
    if (String(code).trim() === 'IwantTheDragon') {
      if (!Array.isArray(this.save.ownedPets)) this.save.ownedPets = [];
      if (!this.save.ownedPets.includes('star_dragon')) {
        this.save.ownedPets.push('star_dragon');
      }
      this.save.equippedPet = 'star_dragon';
      persistSave(this.save);
      audio.playVictory();
      this.ui.syncState(this.save, ALL_LEVEL_META);
      this.ui.showToast('🌟🐉 SECRET CODE ACCEPTED!! Star Dragon Pet unlocked & equipped for FREE!!', 'success');
    } else {
      audio.playError();
      this.ui.showToast('❌ Unknown secret code!', 'warn');
    }
  }

  // === First-Person Viewmodel (with custom skin hands!) ===
  _refreshViewmodel(heldItemOverride = null) {
    const desiredId = heldItemOverride || (this.runtime.isNoGun() ? 'empty' : this.save.equippedGun);
    const charId = this.save.equippedCharacter || 'default';
    const fullKey = `${desiredId}:${charId}`;
    if (this.viewmodelId === fullKey && this.viewmodel) return;

    if (this.viewmodel) {
      this.camera.remove(this.viewmodel.group);
    }
    this.viewmodel = createGunViewmodel(desiredId, charId);
    this.viewmodelId = fullKey;
    this.camera.add(this.viewmodel.group);
    this._setViewmodelVisible(this.mode === 'playing' && !this.runtime.isDriving);
  }

  _setViewmodelVisible(vis) {
    if (this.viewmodel) this.viewmodel.group.visible = vis;
  }

  // === Input, Pointer Lock & Touchpad Drag-Look ===
  _requestPointerLock() {
    try {
      const el = this.renderer.domElement;
      if (el.requestPointerLock) {
        const res = el.requestPointerLock();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Fallback drag-look always works cleanly!
    }
  }

  _exitPointerLock() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {}
    this.pointerLocked = false;
  }

  _bindInput() {
    const canvas = this.renderer.domElement;

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === canvas;
      if (this.mode === 'playing') {
        this.ui.showPointerPrompt(!this.pointerLocked);
      }
    });

    // Click on 3D canvas: LMB shoots/interacts, RMB zooms in (ADS)!
    canvas.addEventListener('mousedown', (e) => {
      if (!this._isPlaying3D()) return;
      audio.unlock();
      if (e.button === 0) this.mouseDownFire = true;
      if (e.button === 2) {
        this.isAimingMouse = true;
        return;
      }
      if (this.pointerLocked) {
        if (e.button === 0) this._fireOrClickInteract();
      } else {
        this.isDraggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.dragMoved = 0;
        if (e.button === 0) {
          this._requestPointerLock();
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDownFire = false;
      if (e.button === 2) this.isAimingMouse = false;
      if (!this._isPlaying3D()) {
        this.isDraggingLook = false;
        return;
      }
      if (this.isDraggingLook) {
        // Short click without dragging shoots/interacts even without pointer lock!
        if (e.button === 0 && this.dragMoved < 6) {
          this._fireOrClickInteract();
        }
        this.isDraggingLook = false;
      }
    });

    window.addEventListener('blur', () => {
      this.mouseDownFire = false;
      this.isAimingMouse = false;
      this.gpPrevButtons = {};
    });

    window.addEventListener('focus', () => {
      // Re-sync gamepad state cleanly on focus so you NEVER have to replug your controller!
      this.gpPrevButtons = {};
      this._activeGpIndex = -1;
    });

    // Gamepad / Controller connect & disconnect notifications (DualSense / PS5 / Xbox)
    window.addEventListener('gamepadconnected', (e) => {
      this.gamepadConnected = true;
      const id = String(e.gamepad?.id || '').toLowerCase();
      const isDualSense = id.includes('dualsense') || id.includes('054c') || id.includes('wireless controller');
      this._rumble(0.45, 0.7, 140);
      audio.playControllerConfirm?.();
      this.ui.showToast(
        isDualSense
          ? '🎮 PS5 DualSense Connected! Haptics + Touchpad/X Click + Full Menu Control Active!'
          : '🎮 Controller Connected! Left Stick/D-Pad + A to click menus • RT: Shoot • LT: Zoom • 2×A: Dragon Fly',
        'success'
      );
    });
    window.addEventListener('gamepaddisconnected', () => {
      this.gamepadConnected = false;
      this.gpMoveX = 0;
      this.gpMoveZ = 0;
      this.gpJump = false;
      this.gpCrouch = false;
      this.gpSprint = false;
      this.gpAim = false;
      this.gpInteractHeld = false;
      document.getElementById('gp-cursor')?.classList.add('hidden');
      this.ui.showToast('🎮 Controller disconnected', 'info');
    });

    // Mouse Scroll Wheel / Touchpad scroll to switch owned weapons!
    window.addEventListener('wheel', (e) => {
      if (!this._isPlaying3D()) return;
      if (this.runtime.isNoGun() || this.runtime.heldItem || this.isSpectating || this.localDowned) return;
      if (Math.abs(e.deltaY) < 4) return;
      const now = performance.now();
      if (now - this.lastWheelSwitchTime < 95) return;
      this.lastWheelSwitchTime = now;

      const ownedOrdered = GUNS.filter(g => this.save.ownedGuns.includes(g.id)).map(g => g.id);
      if (ownedOrdered.length <= 1) return;
      const curIdx = Math.max(0, ownedOrdered.indexOf(this.save.equippedGun));
      const step = e.deltaY > 0 ? 1 : -1;
      const nextIdx = (curIdx + step + ownedOrdered.length) % ownedOrdered.length;
      this._equipGun(ownedOrdered[nextIdx]);
    }, { passive: true });

    window.addEventListener('mousemove', (e) => {
      if (!this._isPlaying3D()) return;
      const adsSensScale = 1 - this.adsAmount * 0.52;
      const sens = 0.0023 * (this.save.sensitivity || 1.0) * adsSensScale;
      if (this.pointerLocked) {
        this.yaw -= e.movementX * sens;
        this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch - e.movementY * sens));
      } else if (this.isDraggingLook) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.dragMoved += Math.abs(dx) + Math.abs(dy);
        this.yaw -= dx * sens * 1.45;
        this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch - dy * sens * 1.45));
      }
    });

    // Touchpad/touchscreen support
    canvas.addEventListener('touchstart', (e) => {
      if (!this._isPlaying3D() || e.touches.length === 0) return;
      audio.unlock();
      this.isDraggingLook = true;
      this.lastPointerX = e.touches[0].clientX;
      this.lastPointerY = e.touches[0].clientY;
      this.dragMoved = 0;
    }, { passive: true });

    canvas.addEventListener('touchmove', (e) => {
      if (!this._isPlaying3D() || !this.isDraggingLook || e.touches.length === 0) return;
      const sens = 0.0032 * (this.save.sensitivity || 1.0);
      const dx = e.touches[0].clientX - this.lastPointerX;
      const dy = e.touches[0].clientY - this.lastPointerY;
      this.lastPointerX = e.touches[0].clientX;
      this.lastPointerY = e.touches[0].clientY;
      this.dragMoved += Math.abs(dx) + Math.abs(dy);
      this.yaw -= dx * sens;
      this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch - dy * sens));
    }, { passive: true });

    canvas.addEventListener('touchend', () => {
      if (this._isPlaying3D() && this.dragMoved < 8) {
        this._fireOrClickInteract();
      }
      this.isDraggingLook = false;
    });

    // Prevent context menu on right-click drag
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      this.keys[code] = true;

      // Ignore hotkeys when typing in search box or LAN inputs
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;

      // Chinese Star Dragon Special Ability: Double-Tap SPACE to FLY (and Double-Tap SPACE again to land)!
      if (code === 'Space' && !e.repeat && this._isPlaying3D()) {
        if (this.save.equippedCharacter === 'chinese_dragon' && !this.runtime.inVent) {
          const nowTs = performance.now();
          if (nowTs - this._lastSpaceTap < 420) {
            this._toggleDragonFlight();
            this._lastSpaceTap = 0;
          } else {
            this._lastSpaceTap = nowTs;
          }
        }
      }

      // Block ALL keyboard shortcuts while a forced video / non-skippable ad is playing!
      if (this.ui.isVideoPlaying) {
        e.preventDefault();
        return;
      }

      if (code === 'Escape') {
        if (this.ui.currentScreen === 'shop' || this.ui.currentScreen === 'levels' || this.ui.currentScreen === 'lan') {
          this.ui.showScreen(this.mode === 'playing' ? 'playing' : this.mode === 'paused' ? 'pause' : 'menu');
          return;
        }
        if (this._isPlaying3D()) {
          this._exitPointerLock();
          this.mode = 'paused';
          this.ui.showPointerPrompt(false);
          this.ui.showScreen('pause');
        } else if (this.mode === 'paused' || this.ui.currentScreen === 'pause') {
          this._resumeGameplay();
        }
        return;
      }

      if (code === 'KeyR' && this.mode === 'modal' && this.ui.currentScreen === 'fail') {
        this.startLevel(this.currentLevelNum, false);
        return;
      }

      if (!this._isPlaying3D()) return;

      if (code === 'KeyB') {
        this._exitPointerLock();
        this.ui.showPointerPrompt(false);
        this.ui.showScreen('shop');
        return;
      }

      if (code === 'KeyE') {
        audio.unlock();
        if (this.runtime.tryInteract(this.playerPos) && this.lan?.connected) {
          this.lan.sendInteract(this.playerPos.x, this.playerPos.y, this.playerPos.z);
        }
        return;
      }

      if (code === 'KeyT' && this.lan?.connected) {
        const emotes = ['👋 Over here!', '🕷️ Watch out for Oma chi!', '🔫 Shoot her now!', '😂 Nice shot!'];
        const line = emotes[this._emoteIdx++ % emotes.length];
        this.lan.sendEmote(line);
        this.ui.showToast(`You: ${line}`, 'info');
        return;
      }

      if (code === 'KeyF') {
        audio.unlock();
        this._fireOrClickInteract();
        return;
      }

      // Gun hotbar switching (keys 1..5)
      if (code.startsWith('Digit')) {
        const idx = parseInt(code.replace('Digit', ''), 10) - 1;
        if (idx >= 0 && idx < GUNS.length && !this.runtime.isNoGun() && !this.runtime.heldItem) {
          this._equipGun(GUNS[idx].id);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  _isPlaying3D() {
    return this.mode === 'playing' && this.ui.currentScreen === 'playing';
  }

  _fireOrClickInteract() {
    if (!this._isPlaying3D() || this.isSpectating || this.localDowned || this.runtime.cutsceneActive || this.runtime.ended) return;

    // Build center-screen raycaster
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);

    // If holding a special item (screwdriver / chocolate / cat) or noGun, left-click interacts!
    if (this.runtime.isNoGun() || this.runtime.heldItem) {
      this.runtime.tryClickInteract(this.raycaster);
      return;
    }

    if (this.shootCooldown > 0) return;

    const gunId = this.save.equippedGun || 'shotgun';
    const gunDef = GUN_MAP[gunId] || GUNS[0];
    this.shootCooldown = gunDef.cooldown;

    // World muzzle position from camera
    const muzzle = new THREE.Vector3(0.24, -0.18, -0.75).applyMatrix4(this.camera.matrixWorld);
    const fired = this.runtime.handleShot(gunId, muzzle, this.raycaster);
    if (fired) {
      if (this.viewmodel?.triggerRecoil) this.viewmodel.triggerRecoil();
      // DualSense / Controller tactile gunshot rumble tuned per weapon!
      if (gunId === 'explosion') this._rumble(0.95, 0.85, 220);
      else if (gunId === 'ak47') this._rumble(0.38, 0.65, 65);
      else if (gunId === 'gele_mannetje') this._rumble(0.25, 0.55, 90);
      else this._rumble(0.72, 0.55, 130);
      if (this.lan?.connected) {
        this.lan.sendShot(gunId, muzzle, this.raycaster.ray.direction);
      }
    }
  }

  // === Player Movement & Jump Physics ===
  _updatePlayer(dt) {
    if (this.runtime.cutsceneActive || this.runtime.ended) return;

    // Q / E-adjacent / ArrowLeft / ArrowRight smooth keyboard camera turning (awesome for touchpads!)
    const turnSpeed = 2.2;
    if (this.keys['KeyQ']) this.yaw += turnSpeed * dt;
    if (this.keys['BracketLeft']) this.yaw += turnSpeed * dt;
    if (this.keys['BracketRight']) this.yaw -= turnSpeed * dt;

    // When driving the car in Level 7, car physics control movement!
    if (this.runtime.isDriving) {
      this._setViewmodelVisible(false);
      if (this.keys['Space']) {
        this.keys['Space'] = false;
        audio.playButton();
      }
      // Smooth third-person chase camera behind the car!
      const carPos = this.runtime.car.group.position;
      const carYaw = this.runtime.carYaw;
      const camTargetX = carPos.x - Math.sin(carYaw) * 6.8;
      const camTargetZ = carPos.z - Math.cos(carYaw) * 6.8;
      this.camera.position.lerp(new THREE.Vector3(camTargetX, carPos.y + 3.4, camTargetZ), Math.min(1, dt * 8));
      this.camera.lookAt(carPos.x + Math.sin(carYaw) * 4, carPos.y + 1.2, carPos.z + Math.cos(carYaw) * 4);
      return;
    }

    this._setViewmodelVisible(true);

    const kbFwd = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) - (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const kbStrafe = (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) - (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    const forwardInput = Math.max(-1, Math.min(1, kbFwd + this.gpMoveZ));
    const strafeInput = Math.max(-1, Math.min(1, kbStrafe + this.gpMoveX));
    const isCrouching = Boolean(this.keys['KeyC'] || this.keys['ControlLeft'] || this.keys['ControlRight'] || this.gpCrouch || this.runtime.inVent);
    const isSprinting = Boolean((this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.gpSprint) && !isCrouching && !this.isAimingMouse && !this.gpAim);

    // Smooth Aim Down Sights (ADS) Zoom with Right-Click or Controller LT + Tactical Scope Target-Lock!
    const wantAds = Boolean((this.isAimingMouse || this.gpAim) && !this.runtime.isNoGun() && !this.runtime.heldItem && !this.runtime.inVent && !this.isSpectating && !this.localDowned);
    this.adsAmount += ((wantAds ? 1 : 0) - this.adsAmount) * Math.min(1, dt * 12);
    const chEl = document.getElementById('crosshair');
    if (chEl) chEl.classList.toggle('ads-zoom', this.adsAmount > 0.35);
    let adsLocked = false;
    if (this.adsAmount > 0.35 && this.runtime.shootables?.length > 0) {
      this.raycaster.setFromCamera({ x: 0, y: 0 }, this.camera);
      const aimHits = this.raycaster.intersectObjects(this.runtime.shootables, false);
      if (aimHits.length > 0 && aimHits[0].distance < 80) {
        const ud = aimHits[0].object.userData;
        if ((ud.npc && ud.npc.alive) || (ud.geleDecoy && ud.geleDecoy.alive)) adsLocked = true;
      }
    }
    this.ui.setAdsScope(this.adsAmount > 0.35, adsLocked);

    const speedScale = this.runtime.config?.modifierData?.speedScale || 1.0;
    const gravityScale = this.runtime.config?.modifierData?.gravityScale || 1.0;
    const flyingNow = Boolean(this.isFlying && this.save.equippedCharacter === 'chinese_dragon' && !this.runtime.inVent);
    let speed = PLAYER_CONFIG.walkSpeed * speedScale;
    if (flyingNow) speed = 13.5 * speedScale;
    else if (this.runtime.inVent) speed = PLAYER_CONFIG.ventSpeed;
    else if (isCrouching) speed = PLAYER_CONFIG.crouchSpeed * speedScale;
    else if (wantAds) speed = PLAYER_CONFIG.walkSpeed * 0.65 * speedScale;
    else if (isSprinting) speed = PLAYER_CONFIG.sprintSpeed * speedScale;

    // Realistic dynamic FOV: crisp 34° Tactical ADS zoom when aiming, 79° boost when sprinting/flying, 72° normal!
    const targetFov = wantAds
      ? 34
      : ((isSprinting || flyingNow) && (Math.abs(forwardInput) > 0.1 || Math.abs(strafeInput) > 0.1) ? 79 : 72);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 11);
      this.camera.updateProjectionMatrix();
    }

    let moveX = 0;
    let moveZ = 0;
    const isMoving = forwardInput !== 0 || strafeInput !== 0;

    if (isMoving) {
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);

      moveX = fwdX * forwardInput + rightX * strafeInput;
      moveZ = fwdZ * forwardInput + rightZ * strafeInput;
      const len = Math.hypot(moveX, moveZ) || 1;
      moveX = (moveX / len) * speed;
      moveZ = (moveZ / len) * speed;

      this.playerPos.x += moveX * dt;
      this.playerPos.z += moveZ * dt;

      // Resolve horizontal collisions against walls, crates, tombstones, vents!
      this.runtime.resolvePlayerHorizontal(this.playerPos, PLAYER_CONFIG.radius, this.playerPos.y);

      // Rhythmic footsteps
      if (this.onGround) {
        this.footstepTimer -= dt * (isSprinting ? 1.45 : isCrouching ? 0.65 : 1.0);
        if (this.footstepTimer <= 0) {
          this.footstepTimer = 0.42;
          if (this.runtime.inVent) audio.playVentCrawl();
          else audio.playFootstep();
        }
      }
    }

    if (flyingNow) {
      // Smooth 3D Chinese Star Dragon Flight (Space = Up, C/Ctrl = Down, ZERO gravity!)
      const flyUp = (this.keys['Space'] || this.gpJump ? 1 : 0) - (this.keys['KeyC'] || this.keys['ControlLeft'] || this.keys['ControlRight'] || this.gpCrouch ? 1 : 0);
      const supportY = this.runtime.getSupportHeight(this.playerPos.x, this.playerPos.z, this.playerPos.y);
      this.playerPos.y = Math.max(supportY, Math.min(28, this.playerPos.y + flyUp * 10.5 * dt));
      this.playerVelY = 0;
      this.onGround = false;
    } else {
      // Jump! (Spacebar OR Controller A button)
      if ((this.keys['Space'] || this.gpJump) && this.onGround && !this.runtime.inVent) {
        this.playerVelY = PLAYER_CONFIG.jumpVelocity;
        this.onGround = false;
        audio.playJump();
      }

      // Gravity & walkable support height (supports Low Gravity Space Station modifier!)
      this.playerVelY -= PLAYER_CONFIG.gravity * gravityScale * dt;
      this.playerPos.y += this.playerVelY * dt;

      const supportY = this.runtime.getSupportHeight(this.playerPos.x, this.playerPos.z, this.playerPos.y);
      if (this.playerPos.y <= supportY) {
        this.playerPos.y = supportY;
        this.playerVelY = 0;
        this.onGround = true;
      } else {
        this.onGround = false;
      }
    }

    // Smooth eye height interpolation (standing / crouching / crawling in vents!)
    const targetEye = this.runtime.inVent
      ? PLAYER_CONFIG.ventEyeHeight
      : isCrouching
        ? PLAYER_CONFIG.crouchEyeHeight
        : PLAYER_CONFIG.eyeHeight;
    this.currentEyeHeight += (targetEye - this.currentEyeHeight) * Math.min(1, dt * 12);

    // Subtle walk bob
    const bob = isMoving && this.onGround ? Math.sin(performance.now() * 0.011) * (isSprinting ? 0.055 : 0.032) : 0;

    this.camera.position.set(
      this.playerPos.x,
      this.playerPos.y + this.currentEyeHeight + bob,
      this.playerPos.z
    );
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    // Update first-person gun viewmodel animation (with smooth iron-sights ADS centering!)
    if (this.viewmodel?.update) {
      this.viewmodel.update(dt, performance.now() * 0.001, isMoving && this.onGround, speed, this.adsAmount);
    }
  }

  _cycleOwnedWeapon(step = 1) {
    if (!this._isPlaying3D()) return;
    if (this.runtime.isNoGun() || this.runtime.heldItem || this.isSpectating || this.localDowned) return;
    const ownedOrdered = GUNS.filter(g => this.save.ownedGuns.includes(g.id)).map(g => g.id);
    if (ownedOrdered.length <= 1) return;
    const curIdx = Math.max(0, ownedOrdered.indexOf(this.save.equippedGun));
    const nextIdx = (curIdx + step + ownedOrdered.length) % ownedOrdered.length;
    this._equipGun(ownedOrdered[nextIdx]);
  }

  _toggleDragonFlight() {
    if (this.save.equippedCharacter !== 'chinese_dragon' || this.runtime.inVent) return;
    this.isFlying = !this.isFlying;
    this.playerVelY = 0;
    this.ui.setFlightActive(this.isFlying);
    this._rumble(0.4, 0.75, 150);
    audio.playControllerConfirm?.();
    this.ui.showToast(
      this.isFlying
        ? '🐉✨ STAR DRAGON FLIGHT ON! Space/A = Fly Up • C/B = Fly Down • 2×Space to Land!'
        : '🐉 Landed! Walking mode restored.',
      'info'
    );
  }

  _rumble(strong = 0.5, weak = 0.5, duration = 100) {
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (let i = 0; i < pads.length; i++) {
        const gp = pads[i];
        if (gp && gp.connected && gp.vibrationActuator?.playEffect) {
          gp.vibrationActuator.playEffect('dual-rumble', {
            startDelay: 0,
            duration,
            weakMagnitude: Math.min(1, Math.max(0, weak)),
            strongMagnitude: Math.min(1, Math.max(0, strong))
          }).catch?.(() => {});
          break;
        }
      }
    } catch {}
  }

  _getActiveGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let freshestIdx = -1;
    let freshestTs = -1;

    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (!p || !p.connected) continue;
      // If a gamepad's timestamp just changed (user pressed ANY button/stick on it), immediately switch to it!
      if (typeof p.timestamp === 'number' && p.timestamp !== this._gpTimestamps[i]) {
        this._gpTimestamps[i] = p.timestamp;
        this._activeGpIndex = i;
      }
      const ts = typeof p.timestamp === 'number' ? p.timestamp : 0;
      if (ts > freshestTs) {
        freshestTs = ts;
        freshestIdx = i;
      }
    }

    if (this._activeGpIndex >= 0 && pads[this._activeGpIndex]?.connected) {
      return pads[this._activeGpIndex];
    }
    if (freshestIdx >= 0) {
      this._activeGpIndex = freshestIdx;
      return pads[freshestIdx];
    }
    return null;
  }

  _updateGamepadMenuNav(gp, dt, deadzone, justPressed, isDown) {
    const cursorEl = document.getElementById('gp-cursor');
    if (cursorEl) cursorEl.classList.remove('hidden');

    const scr = this.ui.currentScreen;

    // Collect visible clickable buttons in the active screen
    const getVisibleButtons = () => {
      const all = Array.from(document.querySelectorAll('button:not(:disabled), .shop-tab, .level-card'));
      return all.filter(el => {
        if (el.id === 'secret-dragon-cube') return false;
        if (el.closest('.hidden')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
    };

    const setFocusEl = (el, silent = false) => {
      if (this._gpFocusedEl && this._gpFocusedEl !== el) {
        this._gpFocusedEl.classList.remove('gp-focus');
      }
      this._gpFocusedEl = el || null;
      if (el) {
        el.classList.add('gp-focus');
        el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
        const r = el.getBoundingClientRect();
        this._gpCursorX = r.left + r.width * 0.5;
        this._gpCursorY = r.top + r.height * 0.5;
        if (cursorEl) {
          cursorEl.style.left = `${this._gpCursorX}px`;
          cursorEl.style.top = `${this._gpCursorY}px`;
        }
        if (!silent) {
          audio.playControllerClick?.();
          this._rumble(0.12, 0.28, 35);
        }
      }
    };

    // When switching to a new screen, automatically focus its primary button!
    if (this._gpLastScreen !== scr) {
      this._gpLastScreen = scr;
      let primary = null;
      if (scr === 'complete') primary = document.getElementById('btn-complete-next') || document.getElementById('btn-complete-replay');
      else if (scr === 'fail') primary = document.getElementById('btn-fail-retry');
      else if (scr === 'menu') primary = document.getElementById('btn-play-continue');
      else if (scr === 'pause') primary = document.getElementById('btn-pause-resume');
      else if (scr === 'finale') primary = document.getElementById('btn-finale-restart');
      else if (scr === 'prank') primary = document.getElementById('btn-prank-slime') || document.getElementById('btn-prank-water');
      if (!primary || primary.closest?.('.hidden') || primary.disabled) {
        const btns = getVisibleButtons();
        primary = btns[0] || null;
      }
      setFocusEl(primary, true);
    }

    // Move virtual cursor smoothly with Left Stick!
    const lx = deadzone(gp.axes[0] || 0, 0.14);
    const ly = deadzone(gp.axes[1] || 0, 0.14);
    const cursorSpeed = 820;
    if (lx !== 0 || ly !== 0) {
      this._gpCursorX = Math.max(8, Math.min(window.innerWidth - 8, this._gpCursorX + lx * cursorSpeed * dt));
      this._gpCursorY = Math.max(8, Math.min(window.innerHeight - 8, this._gpCursorY + ly * cursorSpeed * dt));
    }
    if (cursorEl) {
      cursorEl.style.left = `${this._gpCursorX}px`;
      cursorEl.style.top = `${this._gpCursorY}px`;
      cursorEl.classList.toggle('pressing', isDown(0) || isDown(17) || isDown(7, 0.25));
    }

    // Right Stick smoothly scrolls Shop / Level Select grids!
    const ry = deadzone(gp.axes[3] || 0, 0.18);
    if (ry !== 0) {
      const scroller = document.querySelector('.overlay:not(.hidden) .modal-body, .overlay:not(.hidden) .shop-body, .overlay:not(.hidden) .levels-body');
      if (scroller) scroller.scrollTop += ry * 650 * dt;
    }

    // Level 4 Barber Mini-Game full controller shaving/drawing support!
    if (this.mode === 'barber') {
      const canvas = document.querySelector('#barber-canvas-container canvas');
      if (canvas) {
        const downNow = isDown(7, 0.25) || isDown(0);
        if (downNow && !this._gpBarberDown) {
          this._gpBarberDown = true;
          canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: this._gpCursorX, clientY: this._gpCursorY, bubbles: true }));
          this._rumble(0.2, 0.4, 50);
        } else if (downNow && this._gpBarberDown) {
          canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: this._gpCursorX, clientY: this._gpCursorY, bubbles: true }));
        } else if (!downNow && this._gpBarberDown) {
          this._gpBarberDown = false;
          canvas.dispatchEvent(new PointerEvent('pointerup', { clientX: this._gpCursorX, clientY: this._gpCursorY, bubbles: true }));
        }
      }
      if (justPressed(9)) {
        document.getElementById('btn-barber-next')?.click();
        audio.playControllerConfirm?.();
        this._rumble(0.4, 0.6, 90);
      }
    }

    // D-Pad cycles cleanly through visible buttons!
    const dNext = justPressed(13) || justPressed(15);
    const dPrev = justPressed(12) || justPressed(14);
    if (dNext || dPrev) {
      const btns = getVisibleButtons();
      if (btns.length > 0) {
        const curIdx = btns.indexOf(this._gpFocusedEl);
        const nextIdx = dNext
          ? (curIdx + 1) % btns.length
          : (curIdx <= 0 ? btns.length - 1 : curIdx - 1);
        setFocusEl(btns[nextIdx]);
      }
    }

    // LB / RB (L1 / R1) switch Shop Tabs cleanly!
    if (scr === 'shop' && (justPressed(4) || justPressed(5))) {
      const tabs = ['shop-tab-guns', 'shop-tab-outfits', 'shop-tab-characters', 'shop-tab-pets'];
      const curTabIdx = tabs.findIndex(id => document.getElementById(id)?.classList.contains('active'));
      const step = justPressed(5) ? 1 : -1;
      const nextTab = tabs[(Math.max(0, curTabIdx) + step + tabs.length) % tabs.length];
      document.getElementById(nextTab)?.click();
      audio.playControllerClick?.();
      this._rumble(0.15, 0.35, 45);
    }

    // X / Square (button 2) on Main Menu -> Open Shop; Y / Triangle (button 3) -> Open Level Select!
    if (scr === 'menu' && justPressed(2)) {
      document.getElementById('btn-open-shop')?.click();
      audio.playControllerConfirm?.();
      this._rumble(0.25, 0.45, 60);
      return;
    }
    if (scr === 'menu' && justPressed(3)) {
      document.getElementById('btn-open-levels')?.click();
      audio.playControllerConfirm?.();
      this._rumble(0.25, 0.45, 60);
      return;
    }

    const CLICKABLE_SEL = 'button:not(:disabled), .shop-tab, .level-card, .prank-card, .shop-card, input, label, a, [role="button"]';

    const findClickableAtPoint = (x, y) => {
      const list = document.elementsFromPoint
        ? document.elementsFromPoint(x, y)
        : [document.elementFromPoint?.(x, y)].filter(Boolean);
      for (const node of list) {
        if (!node || node.id === 'gp-cursor' || node.id === 'ads-scope-overlay' || node.id === 'spider-hunt-vignette') continue;
        const match = node.closest?.(CLICKABLE_SEL);
        if (!match || match.closest?.('.hidden')) continue;
        if (match.classList?.contains('shop-card')) {
          const innerBtn = match.querySelector('button:not(:disabled)');
          if (innerBtn) return innerBtn;
          continue;
        }
        if (match.disabled) continue;
        return match;
      }
      return null;
    };

    const fireClickOnEl = (el) => {
      if (!el || el.disabled) return false;
      audio.unlock();
      audio.playControllerConfirm?.();
      this._rumble(0.32, 0.65, 75);
      el.focus?.();
      // Dispatch real mouse click sequence + native .click() so EVERY button, tab, card, checkbox, and input responds!
      try {
        const r = el.getBoundingClientRect?.() || { left: this._gpCursorX, top: this._gpCursorY, width: 10, height: 10 };
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 }));
        el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 }));
      } catch {}
      el.click?.();
      return true;
    };

    // Highlight clickable element under the virtual cursor whenever moving Left Stick
    if (lx !== 0 || ly !== 0) {
      const hit = findClickableAtPoint(this._gpCursorX, this._gpCursorY);
      if (hit && hit !== this._gpFocusedEl) {
        if (this._gpFocusedEl) this._gpFocusedEl.classList.remove('gp-focus');
        this._gpFocusedEl = hit;
        hit.classList.add('gp-focus');
        audio.playControllerClick?.();
        this._rumble(0.10, 0.22, 28);
      }
    }

    // A / Cross (button 0), RT / R2 (button 7, outside Barber), OR DualSense Touchpad Click (button 17) clicks!
    const confirmClick = justPressed(0) || justPressed(17) || (this.mode !== 'barber' && justPressed(7, 0.45));
    if (confirmClick) {
      const under = findClickableAtPoint(this._gpCursorX, this._gpCursorY);
      let targetBtn = under || this._gpFocusedEl;
      if (!targetBtn || targetBtn.disabled || targetBtn.closest?.('.hidden')) {
        if (scr === 'complete') targetBtn = document.getElementById('btn-complete-next') || document.getElementById('btn-complete-replay');
        else if (scr === 'fail') targetBtn = document.getElementById('btn-fail-retry');
        else if (scr === 'menu') targetBtn = document.getElementById('btn-play-continue');
        else if (scr === 'pause') targetBtn = document.getElementById('btn-pause-resume');
        else if (scr === 'finale') targetBtn = document.getElementById('btn-finale-restart');
        else targetBtn = getVisibleButtons()[0] || null;
      }
      fireClickOnEl(targetBtn);
    }

    // B / Circle (button 1): Back / Close Modal / Resume!
    if (justPressed(1)) {
      if (scr === 'shop') document.getElementById('btn-shop-close')?.click();
      else if (scr === 'levels') document.getElementById('btn-levels-close')?.click();
      else if (scr === 'lan') document.getElementById('btn-lan-close')?.click();
      else if (scr === 'pause') document.getElementById('btn-pause-resume')?.click();
      else if (scr === 'complete') document.getElementById('btn-complete-menu')?.click();
      else if (scr === 'fail') document.getElementById('btn-fail-menu')?.click();
      audio.playControllerClick?.();
      this._rumble(0.18, 0.35, 45);
    }
  }

  _pollGamepad(dt) {
    const gp = this._getActiveGamepad();
    const cursorEl = document.getElementById('gp-cursor');
    if (!gp) {
      this.gpMoveX = 0;
      this.gpMoveZ = 0;
      this.gpJump = false;
      this.gpCrouch = false;
      this.gpSprint = false;
      this.gpAim = false;
      this.gpInteractHeld = false;
      if (cursorEl) cursorEl.classList.add('hidden');
      return;
    }

    // Ignore all controller inputs while a non-skippable video / ad is playing!
    if (this.ui.isVideoPlaying) {
      if (cursorEl) cursorEl.classList.add('hidden');
      return;
    }

    const deadzone = (v, dz = 0.16) => (Math.abs(v) < dz ? 0 : (v - Math.sign(v) * dz) / (1 - dz));
    const btnVal = (idx) => {
      const b = gp.buttons[idx];
      if (!b) return 0;
      return typeof b === 'number' ? b : (b.value || (b.pressed ? 1 : 0));
    };
    const isDown = (idx, thresh = 0.35) => btnVal(idx) > thresh;
    // PURE read-only justPressed — never mutates mid-frame so || short-circuiting NEVER corrupts button state!
    const justPressed = (idx, thresh = 0.35) => isDown(idx, thresh) && !Boolean(this.gpPrevButtons[idx]);
    const commitPrevButtons = () => {
      const len = Math.max(gp.buttons?.length || 0, 18);
      for (let i = 0; i < len; i++) {
        this.gpPrevButtons[i] = isDown(i, i === 6 || i === 7 ? 0.25 : 0.35);
      }
    };

    try {
      // Start / Options (button 9): Pause or Resume (except in Barber where it clicks Next!)
      if (this.mode !== 'barber' && justPressed(9)) {
        audio.playControllerClick?.();
        this._rumble(0.25, 0.4, 55);
        if (this._isPlaying3D()) {
          this._exitPointerLock();
          this.mode = 'paused';
          this.ui.showPointerPrompt(false);
          this.ui.showScreen('pause');
        } else if (this.mode === 'paused' || this.ui.currentScreen === 'pause') {
          this._resumeGameplay();
        }
        return;
      }

      // When on ANY menu / modal / victory / fail / shop / barber screen -> Full Controller Virtual Cursor & D-Pad Nav!
      if (!this._isPlaying3D()) {
        this.gpMoveX = 0;
        this.gpMoveZ = 0;
        this.gpJump = false;
        this.gpCrouch = false;
        this.gpSprint = false;
        this.gpAim = false;
        this.gpInteractHeld = false;
        this._updateGamepadMenuNav(gp, dt, deadzone, justPressed, isDown);
        return;
      }

      // Hide menu cursor during 3D gameplay
      if (cursorEl) cursorEl.classList.add('hidden');
      this._gpLastScreen = null;
      if (this._gpFocusedEl) {
        this._gpFocusedEl.classList.remove('gp-focus');
        this._gpFocusedEl = null;
      }

      // Left Stick: Move (axes 0 = X, axes 1 = Y inverted)
      this.gpMoveX = deadzone(gp.axes[0] || 0);
      this.gpMoveZ = -deadzone(gp.axes[1] || 0);

      // Right Stick: Camera Look (axes 2 = yaw, axes 3 = pitch, slowed cleanly while ADS zooming!)
      const lookX = deadzone(gp.axes[2] || 0, 0.15);
      const lookY = deadzone(gp.axes[3] || 0, 0.15);
      if (lookX !== 0 || lookY !== 0) {
        const adsSensScale = 1 - this.adsAmount * 0.52;
        const lookSpeed = 2.65 * (this.save.sensitivity || 1.0) * adsSensScale;
        this.yaw -= lookX * lookSpeed * dt;
        this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch - lookY * lookSpeed * 0.78 * dt));
      }

      // Face buttons & triggers
      if (justPressed(0) && this.save.equippedCharacter === 'chinese_dragon' && !this.runtime.inVent) {
        const nowTs = performance.now();
        if (nowTs - this._lastSpaceTap < 420) {
          this._toggleDragonFlight();
          this._lastSpaceTap = 0;
        } else {
          this._lastSpaceTap = nowTs;
        }
      }
      this.gpJump = isDown(0);         // A / Cross: Jump / Fly Up
      this.gpCrouch = isDown(1);       // B / Circle: Crouch / Fly Down
      this.gpInteractHeld = isDown(2); // X / Square: Hold to Revive
      this.gpSprint = isDown(10);      // L3: Sprint
      this.gpAim = isDown(6, 0.25);    // LT: Aim Down Sights (Zoom!)

      if (justPressed(2) || justPressed(17)) { // X / Square OR DualSense Touchpad Click: Interact (E)
        this.runtime.tryInteract(this.playerPos);
        this._rumble(0.2, 0.45, 50);
      }
      if (justPressed(3) || justPressed(5) || justPressed(15)) { // Y / RB / D-Pad Right: Next Weapon
        this._cycleOwnedWeapon(1);
        this._rumble(0.15, 0.35, 40);
      }
      if (justPressed(4) || justPressed(14)) { // LB / D-Pad Left: Prev Weapon
        this._cycleOwnedWeapon(-1);
        this._rumble(0.15, 0.35, 40);
      }

      // RT (button 7): Shoot (supports both semi-auto AND full-auto AK-47!)
      const rtNow = isDown(7, 0.25);
      const rtJust = justPressed(7, 0.25);
      if (rtJust) {
        audio.unlock();
        this._fireOrClickInteract();
      } else if (rtNow && this.save.equippedGun === 'ak47' && !this.runtime.isNoGun() && !this.runtime.heldItem && !this.isSpectating && !this.localDowned) {
        this._fireOrClickInteract();
      }
    } finally {
      commitPrevButtons();
    }
  }

  // === Main 60 FPS Loop ===
  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    if (this.shootCooldown > 0) {
      this.shootCooldown = Math.max(0, this.shootCooldown - dt);
    }

    // Poll connected Gamepad / Controller every frame!
    this._pollGamepad(dt);

    if (this.mode === 'menu') {
      // Gentle scenic camera orbit over the Level 1 backyard on Main Menu
      const t = now * 0.00028;
      this.camera.position.set(Math.sin(t) * 14, 6.2, Math.cos(t) * 14);
      this.camera.lookAt(0, 1.5, -2);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this._isPlaying3D()) {
      const inputState = {
        forward: Boolean(this.keys['KeyW'] || this.keys['ArrowUp'] || this.gpMoveZ > 0.25),
        backward: Boolean(this.keys['KeyS'] || this.keys['ArrowDown'] || this.gpMoveZ < -0.25),
        left: Boolean(this.keys['KeyA'] || this.keys['ArrowLeft'] || this.gpMoveX < -0.25),
        right: Boolean(this.keys['KeyD'] || this.keys['ArrowRight'] || this.gpMoveX > 0.25)
      };
      const isCrouching = Boolean(this.keys['KeyC'] || this.keys['ControlLeft'] || this.keys['ControlRight'] || this.gpCrouch || this.runtime.inVent);

      if (this.reviveGraceTimer > 0) this.reviveGraceTimer = Math.max(0, this.reviveGraceTimer - dt);

      // Handle 5-second DOWNED bleedout timer (pauses while teammate is reviving you!)
      if (this.localDowned) {
        this._setViewmodelVisible(false);
        this.camera.position.set(this.playerPos.x, this.playerPos.y + 0.55, this.playerPos.z);
        this.camera.rotation.set(this.pitch, this.yaw, 0.28, 'YXZ');
        if (this.localBeingRevivedPct <= 0) {
          this.localDownedTimer -= dt;
        }
        if (this.localBeingRevivedPct > 0) {
          this.ui.setSpectatorBanner(true, this.lan.peerName, `🚑 BEING REVIVED... ${this.localBeingRevivedPct}%`);
        } else {
          this.ui.setSpectatorBanner(true, this.lan.peerName, `🩸 DOWNED! ${Math.max(0, this.localDownedTimer).toFixed(1)}s left — Hold [E] for 3s to Revive!`);
        }
        if (this.localDownedTimer <= 0) {
          // 5 seconds expired -> fully died -> enter Spectator Mode!
          this.localDowned = false;
          this.localDead = true;
          this.isSpectating = true;
          this.lan?.sendPlayerDead(true, 'Bled out!');
          this.ui.setSpectatorBanner(true, this.lan?.peerName || 'Friend');
          this.ui.showToast(`💀 You bled out! Now spectating ${this.lan?.peerName}...`, 'info');
        }
      } else if (this.isSpectating && this.friendAvatar) {
        // Smooth over-the-shoulder 3rd-person Spectator Camera following your teammate live!
        this._setViewmodelVisible(false);
        const fPos = this.friendAvatar.group.position;
        const camOrbitYaw = this.yaw;
        const camDist = 5.2;
        const desiredCam = new THREE.Vector3(
          fPos.x + Math.sin(camOrbitYaw) * camDist,
          fPos.y + 3.2,
          fPos.z + Math.cos(camOrbitYaw) * camDist
        );
        this.camera.position.lerp(desiredCam, Math.min(1, dt * 8));
        this.camera.lookAt(fPos.x, fPos.y + 1.5, fPos.z);
      } else if (this.runtime.petLastStandActive && this.runtime.activePet?.alive) {
        // Player fell — watch your loyal Pet keep fighting for you!
        this._setViewmodelVisible(false);
        this.ui.setAdsScope(false, false);
        const pPos = this.runtime.activePet.group.position;
        const desiredCam = new THREE.Vector3(pPos.x + Math.sin(this.yaw) * 5.0, pPos.y + 3.4, pPos.z + Math.cos(this.yaw) * 5.0);
        this.camera.position.lerp(desiredCam, Math.min(1, dt * 7));
        this.camera.lookAt(pPos.x, pPos.y + 0.9, pPos.z);
      } else if (this.cameraOverrideFn) {
        this._setViewmodelVisible(false);
        this.cameraOverrideFn(this.camera, dt);
      } else {
        this._updatePlayer(dt);
      }

      // Alive player holding [E] or Controller [X] near a DOWNED teammate for 3.0 seconds REVIVES them!
      if (this.lan?.connected && this.peerDowned && !this.localDowned && !this.isSpectating && this.friendAvatar) {
        const distPeer = this.playerPos.distanceTo(this.friendAvatar.group.position);
        if (distPeer < 3.6 && (this.keys['KeyE'] || this.gpInteractHeld)) {
          this.reviveHoldTime += dt;
          const pct = Math.min(100, Math.round((this.reviveHoldTime / 3.0) * 100));
          this.lan.sendReviveProgress(pct);
          this.ui.setSpectatorBanner(true, this.lan.peerName, `🚑 REVIVING ${this.lan.peerName}... ${pct}% (Keep holding E!)`);
          if (this.reviveHoldTime >= 3.0) {
            this.reviveHoldTime = 0;
            this.peerDowned = false;
            this.lan.sendReviveComplete();
            this.ui.setSpectatorBanner(false);
            audio.playReviveComplete();
            this.ui.showToast(`💚 You revived ${this.lan.peerName}!`, 'success');
          }
        } else {
          if (this.reviveHoldTime > 0) {
            this.reviveHoldTime = 0;
            this.lan.sendReviveProgress(0);
            this.ui.setSpectatorBanner(false);
          }
        }
      }

      // Full-auto fire support for AK-47 while holding left mouse button!
      if (this.mouseDownFire && this.pointerLocked && this.shootCooldown <= 0) {
        const gunDef = GUN_MAP[this.save.equippedGun];
        if (gunDef?.autoFire) {
          this._fireOrClickInteract();
        }
      }

      this.runtime.update(dt, this.playerPos, this.yaw, isCrouching, inputState);
      this.weaponEffects.update(dt);

      // Sync & render Serverless LAN Co-op Friend Avatar + Host-Authoritative World State!
      if (this.lan?.connected) {
        const moving = !this.isSpectating && !this.localDowned && (inputState.forward || inputState.backward || inputState.left || inputState.right);
        this.lan.sendPlayerState({
          x: this.playerPos.x,
          y: this.playerPos.y,
          z: this.playerPos.z,
          yaw: this.yaw + Math.PI,
          gun: this.save.equippedGun,
          moving,
          crouch: isCrouching,
          driving: this.runtime.isDriving,
          dead: this.localDead,
          downed: this.localDowned,
          downedSec: this.localDownedTimer,
          charId: this.save.equippedCharacter || 'default'
        });
        if (this.lan.role === 'host') {
          this.runtime.isLanGuest = false;
          this.lan.sendWorldState(this.runtime.getWorldSyncSnapshot());
        } else {
          this.runtime.isLanGuest = true;
        }
        if (this.friendAvatar) {
          this.friendAvatar.group.visible = !this.peerDead;
          this.friendAvatar.group.position.lerp(this.friendTargetPos, Math.min(1, dt * 14));
          this.friendAvatar.group.rotation.y = this.friendTargetYaw;
          this.friendAvatar.update(dt, now * 0.001, this.friendMoving, this.friendCrouch);
        }
        this.ui.updateLanStatus(this.lan.getStatus());
      } else if (this.friendAvatar) {
        this.runtime.isLanGuest = false;
        this.friendAvatar.group.visible = false;
      }

      this.ui.updateHUD(this.runtime.getHudState());
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Still animate weapon effects & ragdoll bodies softly on win/modal/paused/shop backdrop!
    if (this.mode !== 'barber') {
      this.weaponEffects.update(dt);
      for (const npc of this.runtime.npcs || []) {
        if (!npc.alive && npc.controller.isRagdoll?.()) {
          npc.controller.updateRagdoll(dt, {
            getSupportHeight: (x, z, y) => this.runtime.getSupportHeight(x, z, y)
          });
        }
      }
      this.renderer.render(this.scene, this.camera);
    }
  }
}

// Launch app once DOM is ready!
window.addEventListener('DOMContentLoaded', () => {
  window.__omaChiApp = new OmaChiShooterApp();
});
