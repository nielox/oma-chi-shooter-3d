// Complete UI & HUD Controller for Oma Chi Shooter 3D
import {
  TOTAL_LEVELS,
  GUNS,
  GUN_MAP,
  OUTFITS,
  OUTFIT_MAP,
  CHARACTERS,
  CHARACTER_MAP,
  PETS,
  getLevelReward
} from './constants.js';
import { resolveAssetUrl } from './embeddedAssets.js';

const SPEAKER_EMOJIS = {
  'oma chi': '👵',
  'spider oma chi': '🕷️',
  'opa ruud': '👴',
  'cat': '🐱',
  'cats': '🐱',
  'ozzy': '🐶',
  'pepper': '🐕',
  'stork': '🦩',
  'neighbor': '🏠',
  'barber': '💈',
  'system': '📢',
  'narrator': '📖'
};

const CONFETTI_COLORS = [
  '#facc15',
  '#ec4899',
  '#38bdf8',
  '#4ade80',
  '#a855f7',
  '#fb923c',
  '#f43f5e'
];

function formatCoins(amount) {
  const n = Math.max(0, Math.floor(Number(amount) || 0));
  return n.toLocaleString('en-US');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function prettifyBiome(raw) {
  if (!raw) return 'Adventure';
  return String(raw)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

function formatSpeakerBadge(speaker) {
  const text = String(speaker || '').trim();
  if (!text) return '💬 Notice';
  // If speaker already begins with a non-ASCII symbol/emoji, preserve as-is
  if (/^[^\x00-\x7F]/.test(text)) {
    return text;
  }
  const key = text.toLowerCase();
  for (const [name, emoji] of Object.entries(SPEAKER_EMOJIS)) {
    if (key.includes(name)) {
      return `${emoji} ${text}`;
    }
  }
  return `💬 ${text}`;
}

function formatInteractHtml(rawText) {
  const safe = escapeHtml(rawText);
  return safe.replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
}

function formatTimerValue(timer) {
  if (typeof timer === 'string') return timer;
  const sec = Math.max(0, Number(timer) || 0);
  if (sec < 10) {
    return `${sec.toFixed(1)}s`;
  }
  const totalSec = Math.ceil(sec);
  const mins = Math.floor(totalSec / 60);
  const rem = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function buildFallbackLevels() {
  const list = [];
  for (let i = 1; i <= TOTAL_LEVELS; i++) {
    list.push({
      level: i,
      title: `Level ${i}`,
      biome: i <= 10 ? 'Story' : i >= 91 ? 'Finale' : 'Challenge',
      icon: i === 100 ? '✨' : i <= 10 ? '⭐' : '🎯',
      reward: getLevelReward(i)
    });
  }
  return list;
}

function normalizeLevelEntry(entry, idx) {
  const num = Number(entry?.level ?? entry?.num ?? entry?.number ?? entry?.id ?? (idx + 1));
  const title = String(entry?.title ?? entry?.name ?? `Level ${num}`);
  const biomeRaw = entry?.biomeLabel ?? entry?.biomeName ?? entry?.biome ?? entry?.theme ?? entry?.tag ?? (num <= 10 ? 'Story' : 'Arena');
  const icon = entry?.icon ?? entry?.emoji ?? (num === TOTAL_LEVELS ? '✨' : num <= 10 ? '⭐' : num >= 91 ? '🔥' : '🎯');
  const reward = Number(entry?.reward ?? entry?.coins ?? entry?.coinReward ?? getLevelReward(num));
  const horror = Boolean(entry?.horror ?? entry?.isHorror);
  return {
    num,
    title,
    biome: prettifyBiome(biomeRaw),
    icon,
    reward,
    horror
  };
}

export class GameUI {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;

    this.currentScreen = 'menu';
    this._returnScreen = 'menu';
    this._shopTab = 'guns';
    this._levelChapter = 'all';
    this._levelSearchQuery = '';
    this._pointerPromptWanted = false;
    this._lookTipIndex = 0;

    this._saveState = {
      coins: 0,
      totalCoinsEarned: 0,
      highestUnlocked: 1,
      completedLevels: [],
      ownedGuns: ['shotgun'],
      equippedGun: 'shotgun',
      ownedOutfits: ['default'],
      equippedOutfit: 'default',
      unlockAllMode: false,
      sensitivity: 1.0,
      volume: 0.75
    };
    this._allLevelMeta = buildFallbackLevels().map(normalizeLevelEntry);
    this._lastCoins = 0;

    // Timers
    this._subtitleTimer = null;
    this._hitmarkerTimer = null;
    this._jumpscareTimer = null;
    this._jumpscareDreadTimer = null;
    this._jumpscareBurstTimers = [];
    this._jumpscareResolve = null;
    this._whiteLightTimer = null;
    this._coinBumpTimer = null;

    // Dirty-check HUD cache for smooth 60fps updates
    this._hudCache = {
      levelNum: null,
      title: null,
      objective: null,
      subObjective: null,
      actText: null,
      timerText: null,
      timerVisible: null,
      timerUrgent: null,
      noGun: false,
      heldItemLabel: null,
      isDriving: false,
      stealthVisible: null,
      stealthPct: null,
      stealthTier: null,
      interactText: null,
      crosshairActive: null,
      scanWarningText: '',
      spiderAlert: false
    };

    this._cacheElements();

    // Resolve inline embedded assets for zero-Python file:// & GitHub Pages support
    if (this.el.menuPortraitImg) {
      this.el.menuPortraitImg.src = resolveAssetUrl('assets/omachi.jpg');
    }
    if (this.el.jumpscareImg) {
      this.el.jumpscareImg.src = resolveAssetUrl('assets/omachi-jumpscare.png');
    }
    if (this.el.jumpscareGhost) {
      this.el.jumpscareGhost.src = resolveAssetUrl('assets/omachi-jumpscare.png');
    }

    this._bindEvents();
    this._renderWeaponHotbar();
    this._renderShop();
    this._renderLevelGrid();
    this.showScreen('menu');
  }

  _cacheElements() {
    const byId = id => document.getElementById(id);

    this.el = {
      // HUD
      hud: byId('hud'),
      spiderHuntVignette: byId('spider-hunt-vignette'),
      scanWarningPill: byId('scan-warning-pill'),
      scanWarningText: byId('scan-warning-text'),
      hudLevelNum: byId('hud-level-num'),
      hudLevelTitle: byId('hud-level-title'),
      hudActBadge: byId('hud-act-badge'),
      hudObjective: byId('hud-objective'),
      hudObjectiveText: byId('hud-objective-text'),
      hudSubObjective: byId('hud-sub-objective'),
      hudTimer: byId('hud-timer'),
      hudTimerValue: byId('hud-timer-value'),
      hudCoins: byId('hud-coins'),
      hudCoinValue: byId('hud-coin-value'),
      hudShopBtn: byId('hud-shop-btn'),
      hudLevelsBtn: byId('hud-levels-btn'),
      hudPauseBtn: byId('hud-pause-btn'),
      crosshair: byId('crosshair'),
      hitmarker: byId('hitmarker'),
      stealthMeter: byId('stealth-meter'),
      stealthEye: byId('stealth-eye'),
      stealthStatus: byId('stealth-status'),
      stealthBarFill: byId('stealth-bar-fill'),
      interactPrompt: byId('interact-prompt'),
      toastContainer: byId('toast-container'),
      subtitleBanner: byId('subtitle-banner'),
      subtitleSpeaker: byId('subtitle-speaker'),
      subtitleText: byId('subtitle-text'),
      weaponHotbar: byId('weapon-hotbar'),
      weaponSlots: byId('weapon-slots'),
      heldItemPill: byId('held-item-pill'),
      controlsBar: byId('controls-bar'),
      lookModePill: byId('look-mode-pill'),

      // Pointer banner
      pointerOverlay: byId('pointer-overlay'),
      pointerResumeBtn: byId('pointer-resume-btn'),

      // Screens / Overlays
      mainMenu: byId('main-menu'),
      levelSelectModal: byId('level-select-modal'),
      shopModal: byId('shop-modal'),
      pauseModal: byId('pause-modal'),
      levelCompleteModal: byId('level-complete-modal'),
      levelFailModal: byId('level-fail-modal'),
      prankChoiceModal: byId('prank-choice-modal'),
      barberOverlay: byId('barber-overlay'),
      jumpscareOverlay: byId('jumpscare-overlay'),
      jumpscareImg: byId('jumpscare-img'),
      jumpscareGhost: byId('jumpscare-ghost'),
      jumpscareClaws: byId('jumpscare-claws'),
      jumpscareStatic: byId('jumpscare-static'),
      whiteLightOverlay: byId('white-light-overlay'),
      whiteLightFlash: byId('white-light-flash'),
      whiteLightContent: byId('white-light-content'),

      // Main Menu controls
      menuPortraitImg: byId('menu-portrait-img') || document.querySelector('#main-menu .portrait-photo'),
      menuCoinsValue: byId('menu-coins-value'),
      menuProgressText: byId('menu-progress-text'),
      menuCompletedText: byId('menu-completed-text'),
      menuProgressFill: byId('menu-progress-fill'),
      menuLoadoutGun: byId('menu-loadout-gun'),
      menuLoadoutOutfit: byId('menu-loadout-outfit'),
      btnPlayContinue: byId('btn-play-continue'),
      btnPlaySub: byId('btn-play-sub'),
      btnOpenLevels: byId('btn-open-levels'),
      btnOpenShop: byId('btn-open-shop'),
      menuShopBadge: byId('menu-shop-badge'),

      // Level Select controls
      levelChapterTabs: byId('level-chapter-tabs'),
      levelSearch: byId('level-search'),
      levelSearchClear: byId('level-search-clear'),
      toggleUnlockAllLevels: byId('toggle-unlock-all-levels'),
      levelGrid: byId('level-grid'),
      levelGridEmpty: byId('level-grid-empty'),
      levelCountSummary: byId('level-count-summary'),
      btnLevelsClose: byId('btn-levels-close'),

      // Shop controls
      shopCoinsValue: byId('shop-coins-value'),
      shopTabGuns: byId('shop-tab-guns'),
      shopTabOutfits: byId('shop-tab-outfits'),
      shopTabCharacters: byId('shop-tab-characters'),
      shopTabPets: byId('shop-tab-pets'),
      shopGunsCount: byId('shop-guns-count'),
      shopOutfitsCount: byId('shop-outfits-count'),
      shopCharactersCount: byId('shop-characters-count'),
      shopPetsCount: byId('shop-pets-count'),
      hudPlayerHp: byId('hud-player-hp'),
      hudFlightBadge: byId('hud-flight-badge'),
      adsScopeOverlay: byId('ads-scope-overlay'),
      secretDragonCube: byId('secret-dragon-cube'),
      secretCodeModal: byId('secret-code-modal'),
      secretCodeInput: byId('secret-code-input'),
      btnSecretRedeem: byId('btn-secret-redeem'),
      btnSecretClose: byId('btn-secret-close'),
      shopGrid: byId('shop-grid'),
      btnShopClose: byId('btn-shop-close'),

      // Pause controls
      pauseLevelLabel: byId('pause-level-label'),
      btnPauseResume: byId('btn-pause-resume'),
      btnPauseRestart: byId('btn-pause-restart'),
      btnPauseShop: byId('btn-pause-shop'),
      btnPauseLevels: byId('btn-pause-levels'),
      btnPauseMenu: byId('btn-pause-menu'),
      sliderSensitivity: byId('slider-sensitivity'),
      valSensitivity: byId('val-sensitivity'),
      sliderVolume: byId('slider-volume'),
      valVolume: byId('val-volume'),
      toggleUnlockAllPause: byId('toggle-unlock-all-pause'),
      btnResetSave: byId('btn-reset-save'),
      resetConfirmRow: byId('reset-confirm-row'),
      btnResetConfirm: byId('btn-reset-confirm'),
      btnResetCancel: byId('btn-reset-cancel'),

      // Complete controls
      completeConfetti: byId('complete-confetti'),
      completeLevelBadge: byId('complete-level-badge'),
      completeLevelTitle: byId('complete-level-title'),
      completeReplayNote: byId('complete-replay-note'),
      completeBaseCoins: byId('complete-base-coins'),
      completeBonusRow: byId('complete-bonus-row'),
      completeBonusLabel: byId('complete-bonus-label'),
      completeBonusCoins: byId('complete-bonus-coins'),
      completeTotalCoins: byId('complete-total-coins'),
      btnCompleteNext: byId('btn-complete-next'),
      btnCompleteShop: byId('btn-complete-shop'),
      btnCompleteReplay: byId('btn-complete-replay'),
      btnCompleteLevels: byId('btn-complete-levels'),

      // Fail controls
      failEmoji: byId('fail-emoji'),
      failTitle: byId('fail-title'),
      failReason: byId('fail-reason'),
      btnFailRetry: byId('btn-fail-retry'),
      btnFailLevels: byId('btn-fail-levels'),
      btnFailShop: byId('btn-fail-shop'),
      btnFailMenu: byId('btn-fail-menu'),

      // Prank controls
      btnPrankWater: byId('btn-prank-water'),
      btnPrankSlime: byId('btn-prank-slime'),

      // White Light Finale controls
      finaleStatLevels: byId('finale-stat-levels'),
      finaleStatCoins: byId('finale-stat-coins'),
      finaleStatGuns: byId('finale-stat-guns'),
      finaleStatOutfits: byId('finale-stat-outfits'),
      btnFinaleRestart: byId('btn-finale-restart'),
      btnFinaleLevels: byId('btn-finale-levels'),
      btnFinaleShop: byId('btn-finale-shop'),
      btnFinaleMenu: byId('btn-finale-menu'),

      // LAN Co-op controls
      hudLanPill: byId('hud-lan-pill'),
      hudLanText: byId('hud-lan-text'),
      btnOpenLan: byId('btn-open-lan'),
      menuLanBadge: byId('menu-lan-badge'),
      btnPauseLan: byId('btn-pause-lan'),
      lanModal: byId('lan-modal'),
      btnLanClose: byId('btn-lan-close'),
      lanStatusBadge: byId('lan-status-badge'),
      lanFeedbackMsg: byId('lan-feedback-msg'),
      lanPlayerName: byId('lan-player-name'),
      lanConnectedPanel: byId('lan-connected-panel'),
      lanSetupPanel: byId('lan-setup-panel'),
      btnLanPlayNow: byId('btn-lan-play-now'),
      btnLanDisconnect: byId('btn-lan-disconnect'),
      btnLanHostRoom: byId('btn-lan-host-room'),
      lanRoomCodeWrap: byId('lan-room-code-wrap'),
      lanRoomCodeDisplay: byId('lan-room-code-display'),
      lanJoinCodeInput: byId('lan-join-code-input'),
      btnLanJoinRoom: byId('btn-lan-join-room'),
      btnLanSameDevice: byId('btn-lan-same-device'),
      spectatorBanner: byId('spectator-banner'),
      spectatorText: byId('spectator-text')
    };

    this._screens = {
      menu: this.el.mainMenu,
      levels: this.el.levelSelectModal,
      shop: this.el.shopModal,
      lan: this.el.lanModal,
      pause: this.el.pauseModal,
      complete: this.el.levelCompleteModal,
      fail: this.el.levelFailModal,
      prank: this.el.prankChoiceModal,
      barber: this.el.barberOverlay,
      whitelight: this.el.whiteLightOverlay
    };
  }

  _bindEvents() {
    const e = this.el;

    // Main Menu
    e.btnPlayContinue?.addEventListener('click', () => {
      this.callbacks.onPlayContinue?.();
    });
    e.btnOpenLevels?.addEventListener('click', () => {
      this.showScreen('levels');
    });
    e.btnOpenShop?.addEventListener('click', () => {
      this.showScreen('shop');
    });
    e.btnOpenLan?.addEventListener('click', () => {
      this.showScreen('lan');
    });
    e.btnPauseLan?.addEventListener('click', () => {
      this.showScreen('lan');
    });
    e.btnLanClose?.addEventListener('click', () => {
      this._closeSubModal();
    });
    e.btnLanPlayNow?.addEventListener('click', () => {
      this.callbacks.onPlayContinue?.();
    });
    e.btnLanDisconnect?.addEventListener('click', () => {
      this.callbacks.onLanDisconnect?.();
    });
    e.btnLanHostRoom?.addEventListener('click', async () => {
      const name = e.lanPlayerName?.value || 'Host';
      const setFb = (txt, isErr = false) => {
        if (!e.lanFeedbackMsg) return;
        e.lanFeedbackMsg.textContent = txt;
        e.lanFeedbackMsg.classList.remove('hidden', 'err', 'ok');
        e.lanFeedbackMsg.classList.add(isErr ? 'err' : 'ok');
      };
      if (e.btnLanHostRoom) {
        e.btnLanHostRoom.disabled = true;
        e.btnLanHostRoom.textContent = '⏳ Creating 4-Digit Room...';
      }
      setFb('⏳ Opening room...');
      try {
        const code = await this.callbacks.onLanHostRoom?.(name);
        if (code && e.lanRoomCodeDisplay && e.lanRoomCodeWrap) {
          e.lanRoomCodeDisplay.textContent = code;
          e.lanRoomCodeWrap.classList.remove('hidden');
          setFb(`🟢 Room ${code} is OPEN! Tell your friend to enter ${code} and click Join!`);
          this.showToast(`📡 Room ${code} is open! Tell your friend to enter ${code}!`, 'success');
        }
      } catch (err) {
        const msg = err?.message || String(err);
        setFb('❌ Could not host room: ' + msg, true);
        this.showToast('Could not host room: ' + msg, 'warn');
      } finally {
        if (e.btnLanHostRoom) {
          e.btnLanHostRoom.disabled = false;
          e.btnLanHostRoom.textContent = '📡 Host Room (Get 4-Digit Code)';
        }
      }
    });
    e.btnLanJoinRoom?.addEventListener('click', async () => {
      const code = e.lanJoinCodeInput?.value?.trim();
      const name = e.lanPlayerName?.value || 'Friend';
      const setFb = (txt, isErr = false) => {
        if (!e.lanFeedbackMsg) return;
        e.lanFeedbackMsg.textContent = txt;
        e.lanFeedbackMsg.classList.remove('hidden', 'err', 'ok');
        e.lanFeedbackMsg.classList.add(isErr ? 'err' : 'ok');
      };
      if (!code) {
        setFb('⚠️ Type the 4-digit Room Code from your friend first!', true);
        this.showToast('Type the 4-digit Room Code from your friend first!', 'warn');
        return;
      }
      if (e.btnLanJoinRoom) {
        e.btnLanJoinRoom.disabled = true;
        e.btnLanJoinRoom.textContent = '⏳ Connecting...';
      }
      setFb(`⏳ Connecting to Room ${code}...`);
      try {
        await this.callbacks.onLanJoinRoom?.(code, name);
        setFb(`🟢 Connected to Room ${code}!`);
        this.showToast(`🟢 Joined Room ${code}!`, 'success');
      } catch (err) {
        const msg = err?.message || String(err);
        setFb('❌ Could not join: ' + msg, true);
        this.showToast('Could not join: ' + msg, 'warn');
      } finally {
        if (e.btnLanJoinRoom) {
          e.btnLanJoinRoom.disabled = false;
          e.btnLanJoinRoom.textContent = '⚡ Join Room!';
        }
      }
    });
    e.btnLanSameDevice?.addEventListener('click', () => {
      const name = e.lanPlayerName?.value || 'Player';
      this.callbacks.onLanSameDevice?.(name);
    });

    // HUD Quick Buttons
    e.hudShopBtn?.addEventListener('click', ev => {
      ev.stopPropagation();
      this.showScreen('shop');
    });
    e.hudLevelsBtn?.addEventListener('click', ev => {
      ev.stopPropagation();
      this.showScreen('levels');
    });
    e.hudPauseBtn?.addEventListener('click', ev => {
      ev.stopPropagation();
      this.showScreen('pause');
    });

    // Pointer resume button
    e.pointerResumeBtn?.addEventListener('click', ev => {
      ev.stopPropagation();
      this.callbacks.onResumeGame?.();
    });

    // Touchpad / Drag-look helper pill
    e.lookModePill?.addEventListener('click', ev => {
      ev.stopPropagation();
      const tips = [
        '🖱️ Click the 3D view to lock mouse — or drag on touchpad / hold Right-Click to look!',
        '⌨️ Laptop tip: Use Q / E or Left / Right Arrow keys to turn smoothly anytime!'
      ];
      this.showToast(tips[this._lookTipIndex % tips.length], 'info');
      this._lookTipIndex++;
    });

    // Level Select Modal
    e.btnLevelsClose?.addEventListener('click', () => {
      this._closeSubModal();
    });

    e.levelChapterTabs?.addEventListener('click', ev => {
      const btn = ev.target.closest('.tab-btn');
      if (!btn) return;
      this._levelChapter = btn.dataset.range || 'all';
      e.levelChapterTabs.querySelectorAll('.tab-btn').forEach(b => {
        b.classList.toggle('active', b === btn);
      });
      this._renderLevelGrid();
    });

    e.levelSearch?.addEventListener('input', () => {
      this._levelSearchQuery = e.levelSearch.value.trim();
      e.levelSearchClear?.classList.toggle('hidden', this._levelSearchQuery.length === 0);
      this._renderLevelGrid();
    });

    e.levelSearch?.addEventListener('keydown', ev => {
      if (ev.key !== 'Escape') {
        ev.stopPropagation();
      }
    });

    e.levelSearchClear?.addEventListener('click', () => {
      if (e.levelSearch) e.levelSearch.value = '';
      this._levelSearchQuery = '';
      e.levelSearchClear.classList.add('hidden');
      this._renderLevelGrid();
      e.levelSearch?.focus();
    });

    const handleUnlockAllToggle = checked => {
      this._saveState.unlockAllMode = Boolean(checked);
      if (e.toggleUnlockAllLevels) e.toggleUnlockAllLevels.checked = this._saveState.unlockAllMode;
      if (e.toggleUnlockAllPause) e.toggleUnlockAllPause.checked = this._saveState.unlockAllMode;
      this.callbacks.onToggleUnlockAll?.(this._saveState.unlockAllMode);
      this._renderLevelGrid();
      this.showToast(
        this._saveState.unlockAllMode
          ? '🔓 All 100 levels unlocked! Jump anywhere!'
          : '🔒 Standard campaign progression restored.',
        this._saveState.unlockAllMode ? 'success' : 'info'
      );
    };

    e.toggleUnlockAllLevels?.addEventListener('change', () => {
      handleUnlockAllToggle(e.toggleUnlockAllLevels.checked);
    });

    e.toggleUnlockAllPause?.addEventListener('change', () => {
      handleUnlockAllToggle(e.toggleUnlockAllPause.checked);
    });

    // Shop Modal
    e.btnShopClose?.addEventListener('click', () => {
      this._closeSubModal();
    });

    const switchShopTab = tab => {
      this._shopTab = tab;
      e.shopTabGuns?.classList.toggle('active', tab === 'guns');
      e.shopTabOutfits?.classList.toggle('active', tab === 'outfits');
      e.shopTabCharacters?.classList.toggle('active', tab === 'characters');
      e.shopTabPets?.classList.toggle('active', tab === 'pets');
      this._renderShop();
    };

    e.shopTabGuns?.addEventListener('click', () => switchShopTab('guns'));
    e.shopTabOutfits?.addEventListener('click', () => switchShopTab('outfits'));
    e.shopTabCharacters?.addEventListener('click', () => switchShopTab('characters'));
    e.shopTabPets?.addEventListener('click', () => switchShopTab('pets'));

    // Tiny bottom-left secret cube -> secret code modal!
    e.secretDragonCube?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (document.pointerLockElement) document.exitPointerLock?.();
      e.secretCodeModal?.classList.remove('hidden');
      if (e.secretCodeInput) {
        e.secretCodeInput.value = '';
        setTimeout(() => e.secretCodeInput?.focus(), 30);
      }
    });
    e.btnSecretClose?.addEventListener('click', () => {
      e.secretCodeModal?.classList.add('hidden');
    });
    const submitSecret = () => {
      const code = (e.secretCodeInput?.value || '').trim();
      if (code) this.callbacks.onRedeemSecretCode?.(code);
      e.secretCodeModal?.classList.add('hidden');
    };
    e.btnSecretRedeem?.addEventListener('click', submitSecret);
    e.secretCodeInput?.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') submitSecret();
      if (ev.key === 'Escape') e.secretCodeModal?.classList.add('hidden');
    });

    // Pause Modal
    e.btnPauseResume?.addEventListener('click', () => {
      this.showScreen('playing');
      this.callbacks.onResumeGame?.();
    });
    e.btnPauseRestart?.addEventListener('click', () => {
      this.callbacks.onRestartLevel?.();
    });
    e.btnPauseShop?.addEventListener('click', () => {
      this.showScreen('shop');
    });
    e.btnPauseLevels?.addEventListener('click', () => {
      this.showScreen('levels');
    });
    e.btnPauseMenu?.addEventListener('click', () => {
      this.callbacks.onMainMenu?.();
    });

    e.sliderSensitivity?.addEventListener('input', () => {
      const val = parseFloat(e.sliderSensitivity.value);
      this._saveState.sensitivity = val;
      if (e.valSensitivity) e.valSensitivity.textContent = `${val.toFixed(2)}x`;
      this.callbacks.onSensitivityChange?.(val);
    });

    e.sliderVolume?.addEventListener('input', () => {
      const val = parseFloat(e.sliderVolume.value);
      this._saveState.volume = val;
      if (e.valVolume) e.valVolume.textContent = `${Math.round(val * 100)}%`;
      this.callbacks.onVolumeChange?.(val);
    });

    e.btnResetSave?.addEventListener('click', () => {
      e.btnResetSave?.classList.add('hidden');
      e.resetConfirmRow?.classList.remove('hidden');
    });

    e.btnResetCancel?.addEventListener('click', () => {
      this._hideResetConfirm();
    });

    e.btnResetConfirm?.addEventListener('click', () => {
      this._hideResetConfirm();
      this.callbacks.onResetSave?.();
      this.showToast('🗑️ Save data reset to Level 1.', 'warning');
    });

    // Level Complete Modal
    e.btnCompleteNext?.addEventListener('click', () => {
      this.callbacks.onNextLevel?.();
    });
    e.btnCompleteShop?.addEventListener('click', () => {
      this.showScreen('shop');
    });
    e.btnCompleteReplay?.addEventListener('click', () => {
      this.callbacks.onRestartLevel?.();
    });
    e.btnCompleteLevels?.addEventListener('click', () => {
      this.showScreen('levels');
    });

    // Level Fail Modal
    e.btnFailRetry?.addEventListener('click', () => {
      this.callbacks.onRestartLevel?.();
    });
    e.btnFailLevels?.addEventListener('click', () => {
      this.showScreen('levels');
    });
    e.btnFailShop?.addEventListener('click', () => {
      this.showScreen('shop');
    });
    e.btnFailMenu?.addEventListener('click', () => {
      this.callbacks.onMainMenu?.();
    });

    // Level 8 Prank Choice Modal
    e.btnPrankWater?.addEventListener('click', () => {
      this.callbacks.onPrankChoice?.('water');
    });
    e.btnPrankSlime?.addEventListener('click', () => {
      this.callbacks.onPrankChoice?.('slime');
    });

    // Level 100 White Light Finale Modal
    e.btnFinaleRestart?.addEventListener('click', () => {
      if (this.callbacks.onRestartCampaign) {
        this.callbacks.onRestartCampaign();
      } else {
        this.callbacks.onSelectLevel?.(1);
      }
    });
    e.btnFinaleLevels?.addEventListener('click', () => {
      this.showScreen('levels');
    });
    e.btnFinaleShop?.addEventListener('click', () => {
      this.showScreen('shop');
    });
    e.btnFinaleMenu?.addEventListener('click', () => {
      this.callbacks.onMainMenu?.();
    });
  }

  _hideResetConfirm() {
    this.el.resetConfirmRow?.classList.add('hidden');
    this.el.btnResetSave?.classList.remove('hidden');
  }

  _closeSubModal() {
    const target = this._returnScreen || 'menu';
    this.showScreen(target);
    if (target === 'playing') {
      this.callbacks.onResumeGame?.();
    }
  }

  /* ========================================================================
     PUBLIC API
     ======================================================================== */

  syncState(saveState, allLevelMeta) {
    if (saveState) {
      const prevCoins = this._lastCoins;
      this._saveState = {
        ...this._saveState,
        ...saveState,
        completedLevels: Array.isArray(saveState.completedLevels) ? saveState.completedLevels : [],
        ownedGuns: Array.isArray(saveState.ownedGuns) ? saveState.ownedGuns : ['shotgun'],
        ownedOutfits: Array.isArray(saveState.ownedOutfits) ? saveState.ownedOutfits : ['default']
      };
      const newCoins = Number(this._saveState.coins) || 0;
      if (newCoins > prevCoins && this.currentScreen === 'playing') {
        this._bumpHudCoins();
      }
      this._lastCoins = newCoins;
    }

    if (Array.isArray(allLevelMeta) && allLevelMeta.length > 0) {
      this._allLevelMeta = allLevelMeta.map(normalizeLevelEntry);
    }

    this._syncCoinsAndMenu();
    this._syncSettingsControls();
    this._renderWeaponHotbar();
    this._renderShop();
    this._renderLevelGrid();
  }

  showScreen(name) {
    const valid = [
      'menu',
      'playing',
      'pause',
      'shop',
      'levels',
      'lan',
      'complete',
      'fail',
      'barber',
      'prank',
      'whitelight'
    ];
    const target = valid.includes(name) ? name : 'menu';

    // Track return screen when opening Shop, LAN Co-op, or 100-Level Browser
    if ((target === 'shop' || target === 'levels' || target === 'lan') &&
        this.currentScreen !== 'shop' &&
        this.currentScreen !== 'levels' &&
        this.currentScreen !== 'lan') {
      this._returnScreen = this.currentScreen;
    }

    this.currentScreen = target;
    this._hideResetConfirm();

    // Release pointer lock cleanly on any non-playing modal screen
    if (target !== 'playing' && document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch (_) {
        // Ignore browser exitPointerLock errors
      }
    }

    // Hide all modal/screen overlays first
    for (const overlay of Object.values(this._screens)) {
      overlay?.classList.add('hidden');
    }

    // Reset white-light animation classes if leaving whitelight
    if (target !== 'whitelight' && this.el.whiteLightOverlay) {
      this.el.whiteLightOverlay.classList.remove('phase-flash', 'phase-reveal');
      if (this._whiteLightTimer) {
        clearTimeout(this._whiteLightTimer);
        this._whiteLightTimer = null;
      }
    }

    // Clean confetti when leaving complete screen
    if (target !== 'complete' && this.el.completeConfetti) {
      this.el.completeConfetti.innerHTML = '';
    }

    // Show the requested screen overlay
    if (target !== 'playing' && this._screens[target]) {
      this._screens[target].classList.remove('hidden');
    }

    // Show/hide HUD
    const keepHudVisible =
      target === 'playing' ||
      target === 'pause' ||
      target === 'prank' ||
      target === 'barber' ||
      ((target === 'shop' || target === 'levels') &&
        (this._returnScreen === 'playing' || this._returnScreen === 'pause'));

    this.el.hud?.classList.toggle('hidden', !keepHudVisible);

    // Pointer prompt only displays during active playing state
    const showPointer = target === 'playing' && this._pointerPromptWanted;
    this.el.pointerOverlay?.classList.toggle('hidden', !showPointer);

    // Clear active danger/scan alerts when leaving gameplay to end/menu screens
    if (
      target === 'menu' ||
      target === 'complete' ||
      target === 'fail' ||
      target === 'whitelight' ||
      target === 'barber'
    ) {
      this._applySpiderAlert(false);
      this._applyScanWarning('', false);
    }

    // Refresh dynamic panels on open
    if (target === 'shop') {
      this._renderShop();
    } else if (target === 'levels') {
      this._renderLevelGrid();
    } else if (target === 'menu') {
      this.setHorrorMode(false);
      this._syncCoinsAndMenu();
    }
  }

  setHorrorMode(enabled) {
    document.body.classList.toggle('horror-mode', Boolean(enabled));
  }

  updateHUD(data = {}) {
    if (!data || typeof data !== 'object') return;
    const e = this.el;
    const c = this._hudCache;
    const levelChanged = data.levelNum !== undefined && data.levelNum !== c.levelNum;

    if (levelChanged) {
      c.levelNum = data.levelNum;
      const lvlText = `LEVEL ${data.levelNum} / ${TOTAL_LEVELS}`;
      if (e.hudLevelNum) e.hudLevelNum.textContent = lvlText;
      this._updatePauseLevelLabel();
    }

    if (data.title !== undefined && data.title !== c.title) {
      c.title = data.title;
      if (e.hudLevelTitle) e.hudLevelTitle.textContent = String(data.title || '');
      this._updatePauseLevelLabel();
    }

    if (data.objective !== undefined && data.objective !== c.objective) {
      c.objective = data.objective;
      if (e.hudObjectiveText) e.hudObjectiveText.textContent = String(data.objective || '');
    }

    if (data.subObjective !== undefined && data.subObjective !== c.subObjective) {
      c.subObjective = data.subObjective;
      const hasSub = Boolean(data.subObjective && String(data.subObjective).trim());
      if (e.hudSubObjective) {
        e.hudSubObjective.textContent = hasSub ? String(data.subObjective) : '';
        e.hudSubObjective.classList.toggle('hidden', !hasSub);
      }
    }

    if (data.actText !== undefined && data.actText !== c.actText) {
      c.actText = data.actText;
      const hasAct = Boolean(data.actText && String(data.actText).trim());
      if (e.hudActBadge) {
        e.hudActBadge.textContent = hasAct ? String(data.actText) : '';
        e.hudActBadge.classList.toggle('hidden', !hasAct);
      }
    }

    if (data.timer !== undefined || data.timerUrgent !== undefined) {
      const hasTimer = data.timer !== undefined
        ? (data.timer !== null && data.timer !== false && data.timer !== '')
        : c.timerVisible;

      if (hasTimer !== c.timerVisible) {
        c.timerVisible = Boolean(hasTimer);
        e.hudTimer?.classList.toggle('hidden', !c.timerVisible);
      }

      if (c.timerVisible && data.timer !== undefined) {
        const formatted = formatTimerValue(data.timer);
        if (formatted !== c.timerText) {
          c.timerText = formatted;
          if (e.hudTimerValue) e.hudTimerValue.textContent = formatted;
        }
      }

      const urgent = data.timerUrgent !== undefined
        ? Boolean(data.timerUrgent)
        : (typeof data.timer === 'number' && data.timer <= 10);

      if (urgent !== c.timerUrgent) {
        c.timerUrgent = urgent;
        e.hudTimer?.classList.toggle('urgent', urgent);
      }
    }

    // Gun / No-Gun / Held Item / Driving Mode
    let hotbarDirty = false;
    if (data.noGun !== undefined && Boolean(data.noGun) !== c.noGun) {
      c.noGun = Boolean(data.noGun);
      hotbarDirty = true;
    }
    if (data.heldItemLabel !== undefined && data.heldItemLabel !== c.heldItemLabel) {
      c.heldItemLabel = data.heldItemLabel;
      hotbarDirty = true;
    }
    if (data.isDriving !== undefined && Boolean(data.isDriving) !== c.isDriving) {
      c.isDriving = Boolean(data.isDriving);
      hotbarDirty = true;
      this._updateControlsBar(c.isDriving);
    }
    if (hotbarDirty) {
      this._syncHotbarVisibility();
    }

    // Stealth meter
    if (data.stealthVisible !== undefined && Boolean(data.stealthVisible) !== c.stealthVisible) {
      c.stealthVisible = Boolean(data.stealthVisible);
      e.stealthMeter?.classList.toggle('hidden', !c.stealthVisible);
    }

    if (data.stealthValue !== undefined) {
      const raw = Number(data.stealthValue) || 0;
      const normalized = raw > 1 ? Math.min(1, Math.max(0, raw / 100)) : Math.min(1, Math.max(0, raw));
      const pct = Math.round(normalized * 100);
      if (pct !== c.stealthPct) {
        c.stealthPct = pct;
        if (e.stealthBarFill) e.stealthBarFill.style.width = `${pct}%`;
      }
      const tier = normalized >= 0.72 ? 'danger' : normalized >= 0.35 ? 'caution' : 'safe';
      if (tier !== c.stealthTier) {
        c.stealthTier = tier;
        e.stealthMeter?.classList.remove('caution', 'danger');
        if (tier !== 'safe') e.stealthMeter?.classList.add(tier);
        if (e.stealthStatus) {
          e.stealthStatus.textContent =
            tier === 'danger' ? 'SPOTTED!' : tier === 'caution' ? 'SUSPICIOUS' : 'HIDDEN';
        }
        if (e.stealthEye) {
          e.stealthEye.textContent = tier === 'danger' ? '👀' : tier === 'caution' ? '👁️' : '🫣';
        }
      }
    }

    // Interact prompt
    if (data.interactText !== undefined && data.interactText !== c.interactText) {
      c.interactText = data.interactText;
      const hasPrompt = Boolean(data.interactText && String(data.interactText).trim());
      if (e.interactPrompt) {
        e.interactPrompt.innerHTML = hasPrompt ? formatInteractHtml(data.interactText) : '';
        e.interactPrompt.classList.toggle('hidden', !hasPrompt);
      }
    }

    // Dynamic Crosshair highlight
    if (data.crosshairActive !== undefined && Boolean(data.crosshairActive) !== c.crosshairActive) {
      c.crosshairActive = Boolean(data.crosshairActive);
      e.crosshair?.classList.toggle('active', c.crosshairActive);
    }

    // Spider Hunt Danger Alert (pulsing crimson edge-blood vignette)
    if (data.spiderAlert !== undefined) {
      this._applySpiderAlert(Boolean(data.spiderAlert));
    } else if (levelChanged && c.spiderAlert) {
      this._applySpiderAlert(false);
    }

    // 3-Second Scan Warning & Spider Hunt Top-Center Alert Pill
    if (data.scanWarningText !== undefined) {
      this._applyScanWarning(data.scanWarningText, c.spiderAlert);
    } else if (levelChanged && c.scanWarningText) {
      this._applyScanWarning('', false);
    } else if (data.spiderAlert !== undefined && c.scanWarningText) {
      this._syncScanWarningStyle(c.scanWarningText, c.spiderAlert);
    }
  }

  showHitmarker(color = '#facc15') {
    const hm = this.el.hitmarker;
    if (!hm) return;
    hm.style.setProperty('--hit-color', color || '#facc15');
    hm.classList.remove('flash');
    void hm.offsetWidth; // Force CSS animation restart
    hm.classList.add('flash');

    if (this._hitmarkerTimer) clearTimeout(this._hitmarkerTimer);
    this._hitmarkerTimer = setTimeout(() => {
      hm.classList.remove('flash');
      this._hitmarkerTimer = null;
    }, 210);
  }

  showSubtitle(speaker, text, durationSec = 4.0) {
    const banner = this.el.subtitleBanner;
    if (!banner) return;

    if (this.el.subtitleSpeaker) {
      this.el.subtitleSpeaker.textContent = formatSpeakerBadge(speaker);
    }
    if (this.el.subtitleText) {
      this.el.subtitleText.textContent = String(text ?? '');
    }

    banner.classList.remove('hidden');
    // Retrigger gentle pop animation
    banner.style.animation = 'none';
    void banner.offsetWidth;
    banner.style.animation = '';

    if (this._subtitleTimer) {
      clearTimeout(this._subtitleTimer);
      this._subtitleTimer = null;
    }

    if (durationSec > 0) {
      this._subtitleTimer = setTimeout(() => {
        this.hideSubtitle();
      }, durationSec * 1000);
    }
  }

  hideSubtitle() {
    if (this._subtitleTimer) {
      clearTimeout(this._subtitleTimer);
      this._subtitleTimer = null;
    }
    this.el.subtitleBanner?.classList.add('hidden');
  }

  showToast(text, type = 'info') {
    const container = this.el.toastContainer;
    if (!container) return;

    // Limit stacked toasts cleanly
    while (container.children.length >= 4) {
      container.firstElementChild?.remove();
    }

    const toast = document.createElement('div');
    const safeType = ['info', 'success', 'warning', 'error', 'danger', 'coin'].includes(type)
      ? type
      : 'info';
    toast.className = `toast-pill toast-${safeType}`;
    toast.textContent = String(text ?? '');
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-out');
      setTimeout(() => toast.remove(), 240);
    }, 2800);
  }

  showPointerPrompt(visible) {
    this._pointerPromptWanted = Boolean(visible);
    const shouldShow = this._pointerPromptWanted && this.currentScreen === 'playing';
    this.el.pointerOverlay?.classList.toggle('hidden', !shouldShow);
  }

  showLevelComplete({
    levelNum = 1,
    title = '',
    baseCoins = 0,
    bonusCoins = 0,
    bonusLabel = '⭐ First-Try Bonus!',
    totalCoins = null,
    isReplay = false,
    hasNext = true
  } = {}) {
    const e = this.el;
    if (e.completeLevelBadge) e.completeLevelBadge.textContent = `LEVEL ${levelNum} CLEARED!`;
    if (e.completeLevelTitle) e.completeLevelTitle.textContent = title || `Level ${levelNum}`;
    if (e.completeReplayNote) e.completeReplayNote.classList.toggle('hidden', !isReplay);

    if (e.completeBaseCoins) {
      e.completeBaseCoins.textContent = `+${formatCoins(baseCoins)} 🪙`;
    }

    const hasBonus = Number(bonusCoins) > 0;
    if (e.completeBonusRow) e.completeBonusRow.classList.toggle('hidden', !hasBonus);
    if (hasBonus) {
      if (e.completeBonusLabel) e.completeBonusLabel.textContent = bonusLabel || '⭐ First-Try Bonus!';
      if (e.completeBonusCoins) e.completeBonusCoins.textContent = `+${formatCoins(bonusCoins)} 🪙`;
    }

    const displayTotal = totalCoins !== null && totalCoins !== undefined
      ? totalCoins
      : this._saveState.coins;
    if (e.completeTotalCoins) {
      e.completeTotalCoins.textContent = `🪙 ${formatCoins(displayTotal)}`;
    }

    if (e.btnCompleteNext) {
      const canNext = hasNext && levelNum < TOTAL_LEVELS;
      e.btnCompleteNext.classList.toggle('hidden', !canNext);
      if (canNext) {
        e.btnCompleteNext.textContent = `Next Level (${levelNum + 1}) →`;
      }
    }

    this.showScreen('complete');
    this._spawnConfetti();
  }

  showLevelFail({
    title = 'Mission Failed!',
    reason = 'Oma chi stopped you! Give it another shot!',
    emoji = '💀'
  } = {}) {
    const e = this.el;
    if (e.failEmoji) e.failEmoji.textContent = emoji || '💀';
    if (e.failTitle) e.failTitle.textContent = title || 'Mission Failed!';
    if (e.failReason) e.failReason.textContent = reason || 'Try again!';

    this.showScreen('fail');
  }

  _clearJumpscareTimers() {
    if (this._jumpscareDreadTimer) {
      clearTimeout(this._jumpscareDreadTimer);
      this._jumpscareDreadTimer = null;
    }
    if (this._jumpscareTimer) {
      clearTimeout(this._jumpscareTimer);
      this._jumpscareTimer = null;
    }
    if (this._jumpscareBurstTimers && this._jumpscareBurstTimers.length > 0) {
      for (const id of this._jumpscareBurstTimers) {
        clearTimeout(id);
      }
      this._jumpscareBurstTimers = [];
    }
    if (this._jumpscareResolve) {
      const prevResolve = this._jumpscareResolve;
      this._jumpscareResolve = null;
      prevResolve();
    }
  }

  triggerJumpscare(durationMs = 1550) {
    const overlay = this.el.jumpscareOverlay;
    if (!overlay) return Promise.resolve();

    this._clearJumpscareTimers();

    const totalMs = Math.max(250, Number(durationMs) || 1550);
    const dreadMs = Math.min(90, Math.floor(totalMs * 0.25));
    const scareMs = Math.max(120, totalMs - dreadMs);

    // Phase 1: Chilling 90ms pitch-black dread flash before the face explodes in
    overlay.classList.remove('scare-active', 'scare-invert-burst');
    overlay.classList.remove('hidden');
    void overlay.offsetWidth;

    return new Promise(resolve => {
      this._jumpscareResolve = resolve;

      this._jumpscareDreadTimer = setTimeout(() => {
        this._jumpscareDreadTimer = null;
        void overlay.offsetWidth;

        // Phase 2: Explosive 120ms lunge, violent strobe, 8 spider claws, ghost double-vision & invert bursts
        overlay.classList.add('scare-active');

        const burstSchedule = [
          { at: 115, len: 65 },
          { at: 510, len: 60 },
          { at: 960, len: 70 }
        ];

        for (const burst of burstSchedule) {
          if (burst.at + burst.len < scareMs - 40) {
            const onId = setTimeout(() => {
              overlay.classList.add('scare-invert-burst');
            }, burst.at);
            const offId = setTimeout(() => {
              overlay.classList.remove('scare-invert-burst');
            }, burst.at + burst.len);
            this._jumpscareBurstTimers.push(onId, offId);
          }
        }
      }, dreadMs);

      this._jumpscareTimer = setTimeout(() => {
        overlay.classList.remove('scare-active', 'scare-invert-burst');
        overlay.classList.add('hidden');
        this._jumpscareTimer = null;
        if (this._jumpscareBurstTimers.length > 0) {
          for (const id of this._jumpscareBurstTimers) clearTimeout(id);
          this._jumpscareBurstTimers = [];
        }
        const done = this._jumpscareResolve;
        this._jumpscareResolve = null;
        if (done) done();
      }, totalMs);
    });
  }

  showWhiteLightEscape(saveState) {
    const state = saveState || this._saveState;
    const completedCount = Array.isArray(state.completedLevels)
      ? Math.max(state.completedLevels.length, 1)
      : 1;
    const totalEarned = Number(state.totalCoinsEarned ?? state.coins ?? 0);
    const gunsUnlocked = Array.isArray(state.ownedGuns) ? state.ownedGuns.length : 1;
    const outfitsUnlocked = Array.isArray(state.ownedOutfits) ? state.ownedOutfits.length : 1;

    if (this.el.finaleStatLevels) {
      this.el.finaleStatLevels.textContent = `${completedCount} / ${TOTAL_LEVELS}`;
    }
    if (this.el.finaleStatCoins) {
      this.el.finaleStatCoins.textContent = `🪙 ${formatCoins(totalEarned)}`;
    }
    if (this.el.finaleStatGuns) {
      this.el.finaleStatGuns.textContent = `${gunsUnlocked} / ${GUNS.length}`;
    }
    if (this.el.finaleStatOutfits) {
      this.el.finaleStatOutfits.textContent = `${outfitsUnlocked} / ${OUTFITS.length}`;
    }

    this.setHorrorMode(false);
    this.showScreen('whitelight');

    const overlay = this.el.whiteLightOverlay;
    if (!overlay) return;

    overlay.classList.remove('phase-flash', 'phase-reveal');
    void overlay.offsetWidth;
    // Stage 1: Blinding radiant white flash
    overlay.classList.add('phase-flash');

    if (this._whiteLightTimer) clearTimeout(this._whiteLightTimer);
    // Stage 2: Smooth transition into radiant victory screen
    this._whiteLightTimer = setTimeout(() => {
      overlay.classList.add('phase-reveal');
      this._whiteLightTimer = null;
    }, 1050);
  }

  getBarberContainer() {
    return this.el.barberOverlay;
  }

  updateLanStatus(status) {
    const e = this.el;
    const online = Boolean(status?.connected);
    const peer = status?.peerName || 'Friend';
    const ping = status?.pingMs ? ` (${status.pingMs}ms)` : '';
    if (e.lanStatusBadge) {
      e.lanStatusBadge.textContent = online ? `🟢 Connected: ${peer}${ping}` : '⚪ Not Connected';
      e.lanStatusBadge.classList.toggle('online', online);
      e.lanStatusBadge.classList.toggle('offline', !online);
    }
    if (e.menuLanBadge) {
      e.menuLanBadge.textContent = online ? `🟢 ${peer}` : 'OFFLINE';
    }
    if (e.hudLanPill && e.hudLanText) {
      e.hudLanPill.classList.toggle('hidden', !online);
      e.hudLanText.textContent = `LAN: ${peer}${ping}`;
    }
    if (e.lanConnectedPanel && e.lanSetupPanel) {
      e.lanConnectedPanel.classList.toggle('hidden', !online);
      e.lanSetupPanel.classList.toggle('hidden', online);
    }
  }

  setSpectatorBanner(active, friendName = 'Friend', customText = null) {
    if (!this.el.spectatorBanner) return;
    this.el.spectatorBanner.classList.toggle('hidden', !active);
    if (active && this.el.spectatorText) {
      this.el.spectatorText.textContent = customText || `Watching ${friendName} — if they clutch the level, you both win!`;
    }
  }

  /* ========================================================================
     INTERNAL RENDER & SYNC HELPERS
     ======================================================================== */

  _applySpiderAlert(active) {
    const next = Boolean(active);
    if (next === this._hudCache.spiderAlert) return;
    this._hudCache.spiderAlert = next;
    this.el.spiderHuntVignette?.classList.toggle('active', next);
  }

  _applyScanWarning(rawText, spiderAlert) {
    const text = rawText ? String(rawText).trim() : '';
    if (text !== this._hudCache.scanWarningText) {
      this._hudCache.scanWarningText = text;
      const pill = this.el.scanWarningPill;
      if (pill) {
        if (this.el.scanWarningText) {
          this.el.scanWarningText.textContent = text;
        } else {
          pill.textContent = text;
        }
        pill.classList.toggle('hidden', !text);
      }
    }
    this._syncScanWarningStyle(text, spiderAlert);
  }

  _syncScanWarningStyle(text, spiderAlert) {
    const isSpider = Boolean(spiderAlert) || /spotted|hunting|spider|🕷/i.test(text || '');
    this.el.scanWarningPill?.classList.toggle('alert-spider', isSpider);
  }

  _bumpHudCoins() {
    const pill = this.el.hudCoins;
    if (!pill) return;
    pill.classList.remove('coin-bump');
    void pill.offsetWidth;
    pill.classList.add('coin-bump');
    if (this._coinBumpTimer) clearTimeout(this._coinBumpTimer);
    this._coinBumpTimer = setTimeout(() => {
      pill.classList.remove('coin-bump');
      this._coinBumpTimer = null;
    }, 400);
  }

  _updatePauseLevelLabel() {
    if (!this.el.pauseLevelLabel) return;
    const num = this._hudCache.levelNum ?? 1;
    const title = this._hudCache.title ? ` — ${this._hudCache.title}` : '';
    this.el.pauseLevelLabel.textContent = `Level ${num} / ${TOTAL_LEVELS}${title}`;
  }

  _syncCoinsAndMenu() {
    const s = this._saveState;
    const e = this.el;
    const formattedCoins = formatCoins(s.coins);

    if (e.hudCoinValue) e.hudCoinValue.textContent = formattedCoins;
    if (e.menuCoinsValue) e.menuCoinsValue.textContent = formattedCoins;
    if (e.shopCoinsValue) e.shopCoinsValue.textContent = formattedCoins;

    const highest = Math.min(TOTAL_LEVELS, Math.max(1, Number(s.highestUnlocked) || 1));
    const completedCount = s.completedLevels.length;
    const pct = Math.min(100, Math.round((completedCount / TOTAL_LEVELS) * 100));

    if (e.menuProgressText) e.menuProgressText.textContent = `Level ${highest} / ${TOTAL_LEVELS}`;
    if (e.menuCompletedText) e.menuCompletedText.textContent = `${completedCount} / ${TOTAL_LEVELS} Cleared (${pct}%)`;
    if (e.menuProgressFill) e.menuProgressFill.style.width = `${pct}%`;

    const equippedGun = GUN_MAP[s.equippedGun] || GUNS[0];
    const equippedOutfit = OUTFIT_MAP[s.equippedOutfit] || OUTFITS[0];

    if (e.menuLoadoutGun) {
      e.menuLoadoutGun.textContent = `${equippedGun.icon} ${equippedGun.name}`;
    }
    if (e.menuLoadoutOutfit) {
      e.menuLoadoutOutfit.textContent = `${equippedOutfit.icon} ${equippedOutfit.name}`;
    }

    if (e.menuShopBadge) {
      e.menuShopBadge.textContent = `🔫 ${s.ownedGuns.length}/${GUNS.length} • 👗 ${s.ownedOutfits.length}/${OUTFITS.length}`;
    }

    if (e.shopGunsCount) e.shopGunsCount.textContent = `${s.ownedGuns.length} / ${GUNS.length}`;
    if (e.shopOutfitsCount) e.shopOutfitsCount.textContent = `${s.ownedOutfits.length} / ${OUTFITS.length}`;
    if (e.shopCharactersCount) e.shopCharactersCount.textContent = `${(s.ownedCharacters || ['default']).length} / ${CHARACTERS.length}`;
    if (e.shopPetsCount) e.shopPetsCount.textContent = `${(s.ownedPets || []).length} / ${PETS.length}`;

    // Dynamic PLAY / CONTINUE button label
    if (e.btnPlayContinue) {
      const mainSpan = e.btnPlayContinue.querySelector('.btn-play-main');
      const nextMeta = this._allLevelMeta.find(l => l.num === highest);
      if (completedCount === 0 && highest === 1) {
        if (mainSpan) mainSpan.textContent = '▶ PLAY LEVEL 1';
        if (e.btnPlaySub) e.btnPlaySub.textContent = nextMeta ? nextMeta.title : 'Start the adventure!';
      } else {
        if (mainSpan) mainSpan.textContent = `▶ CONTINUE — LEVEL ${highest}`;
        if (e.btnPlaySub) e.btnPlaySub.textContent = nextMeta ? nextMeta.title : `Resume Level ${highest}`;
      }
    }
  }

  _syncSettingsControls() {
    const s = this._saveState;
    const e = this.el;

    const sens = Math.min(2.5, Math.max(0.3, Number(s.sensitivity) || 1.0));
    const vol = Math.min(1.0, Math.max(0, Number(s.volume ?? 0.75)));

    if (e.sliderSensitivity) e.sliderSensitivity.value = String(sens);
    if (e.valSensitivity) e.valSensitivity.textContent = `${sens.toFixed(2)}x`;

    if (e.sliderVolume) e.sliderVolume.value = String(vol);
    if (e.valVolume) e.valVolume.textContent = `${Math.round(vol * 100)}%`;

    const unlockAll = Boolean(s.unlockAllMode);
    if (e.toggleUnlockAllLevels) e.toggleUnlockAllLevels.checked = unlockAll;
    if (e.toggleUnlockAllPause) e.toggleUnlockAllPause.checked = unlockAll;
  }

  setPlayerHp(hp, maxHp = 4) {
    const el = this.el.hudPlayerHp;
    if (!el) return;
    const cur = Math.max(0, Math.ceil(hp));
    const hearts = '❤️'.repeat(cur) + '🖤'.repeat(Math.max(0, maxHp - cur));
    el.textContent = `${hearts} ${cur}/${maxHp}`;
  }

  setFlightActive(active) {
    this.el.hudFlightBadge?.classList.toggle('hidden', !active);
  }

  setAdsScope(active, locked = false) {
    const el = this.el.adsScopeOverlay;
    if (!el) return;
    el.classList.toggle('active', Boolean(active));
    el.classList.toggle('locked', Boolean(active && locked));
  }

  playForcedVideo({ src, badge = '📺 SPONSORED AD • NO SKIPPING!', statusText = 'Watch the full video to continue — skipping & fast-forwarding disabled!', onFinished = null }) {
    const modal = document.getElementById('video-cinema-modal');
    const video = document.getElementById('video-cinema-player');
    const badgeEl = document.getElementById('video-cinema-badge');
    const timerEl = document.getElementById('video-cinema-timer');
    const statusEl = document.getElementById('video-cinema-status');
    const contBtn = document.getElementById('btn-video-continue');
    if (!modal || !video) {
      onFinished?.();
      return;
    }

    if (document.pointerLockElement) document.exitPointerLock?.();
    this.isVideoPlaying = true;
    modal.classList.remove('hidden');
    if (badgeEl) badgeEl.textContent = badge;
    if (statusEl) statusEl.textContent = statusText;
    if (timerEl) timerEl.textContent = 'Loading...';
    contBtn?.classList.add('hidden');

    let maxWatched = 0;
    let done = false;

    const cleanup = () => {
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('seeking', onSeeking);
      video.removeEventListener('ratechange', onRateChange);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('error', onError);
    };

    const finish = () => {
      if (done) return;
      done = true;
      cleanup();
      this.isVideoPlaying = false;
      try { video.pause(); } catch {}
      modal.classList.add('hidden');
      onFinished?.();
    };

    const onTimeUpdate = () => {
      if (video.playbackRate !== 1.0) video.playbackRate = 1.0;
      if (video.currentTime > maxWatched + 0.65) {
        video.currentTime = maxWatched;
        return;
      }
      if (video.currentTime > maxWatched) maxWatched = video.currentTime;
      const dur = Number.isFinite(video.duration) ? video.duration : 0;
      const rem = Math.max(0, Math.ceil(dur - video.currentTime));
      if (timerEl) timerEl.textContent = dur > 0 ? `${rem}s left (NO SKIP!)` : 'Playing...';
    };

    const onSeeking = () => {
      if (video.currentTime > maxWatched + 0.25) {
        video.currentTime = maxWatched;
      }
    };

    const onRateChange = () => {
      if (video.playbackRate !== 1.0) video.playbackRate = 1.0;
    };

    const onPause = () => {
      if (!done && !video.ended && this.isVideoPlaying) {
        video.play().catch(() => {});
      }
    };

    const onEnded = () => {
      const dur = Number.isFinite(video.duration) ? video.duration : 0;
      if (dur > 1 && maxWatched < dur - 1.2) {
        // Caught an attempt to jump to end — replay from last real watched timestamp!
        video.currentTime = maxWatched;
        video.play().catch(() => {});
        return;
      }
      finish();
    };

    const onError = () => {
      if (statusEl) statusEl.textContent = 'Could not load video file — click Continue.';
      if (contBtn) {
        contBtn.classList.remove('hidden');
        contBtn.onclick = finish;
      }
    };

    video.controls = false;
    video.muted = false;
    video.playbackRate = 1.0;
    video.src = src;
    video.currentTime = 0;

    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('seeking', onSeeking);
    video.addEventListener('ratechange', onRateChange);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    video.addEventListener('error', onError);

    video.load();
    const p = video.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Browser autoplay policy fallback: try muted play or show a start button
        video.muted = true;
        video.play().catch(onError);
      });
    }
  }

  _syncHotbarVisibility() {
    const c = this._hudCache;
    const e = this.el;

    if (c.noGun) {
      e.weaponHotbar?.classList.add('hidden');
      if (e.heldItemPill) {
        e.heldItemPill.textContent = c.heldItemLabel || '✋ No Gun — Sneak & Survive!';
        e.heldItemPill.classList.remove('hidden');
      }
    } else {
      e.weaponHotbar?.classList.remove('hidden');
      if (e.heldItemPill) {
        const hasLabel = Boolean(c.heldItemLabel && String(c.heldItemLabel).trim());
        e.heldItemPill.textContent = hasLabel ? String(c.heldItemLabel) : '';
        e.heldItemPill.classList.toggle('hidden', !hasLabel);
      }
    }
  }

  _updateControlsBar(isDriving) {
    const bar = this.el.controlsBar;
    if (!bar) return;

    if (isDriving) {
      bar.innerHTML = [
        '<span><kbd>W/S</kbd> Drive &amp; Reverse</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>A/D</kbd> Steer</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>SHIFT</kbd> Boost</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>SPACE</kbd> Brake / Honk</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>Mouse / Drag</kbd> Look</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>B</kbd> Shop</span>'
      ].join('');
    } else {
      bar.innerHTML = [
        '<span><kbd>WASD</kbd> Walk</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>Mouse / Drag</kbd> Look</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>SPACE</kbd> Jump</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>SHIFT</kbd> Sprint</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>C</kbd> Crouch</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>Click</kbd> Shoot</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>E</kbd> Interact</span>',
        '<span class="ctrl-sep">•</span>',
        '<span><kbd>B</kbd> Shop</span>'
      ].join('');
    }
  }

  _renderWeaponHotbar() {
    const container = this.el.weaponSlots;
    if (!container) return;

    const owned = new Set(this._saveState.ownedGuns || ['shotgun']);
    const equipped = this._saveState.equippedGun || 'shotgun';

    container.innerHTML = '';
    for (const gun of GUNS) {
      const isOwned = owned.has(gun.id);
      const isActive = isOwned && equipped === gun.id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `weapon-slot${isActive ? ' active' : ''}${!isOwned ? ' locked' : ''}`;
      btn.style.setProperty('--slot-accent', gun.accent || gun.color || '#facc15');
      btn.title = isOwned
        ? `[${gun.key}] ${gun.name}`
        : `${gun.name} — Locked (${formatCoins(gun.price)} coins in Shop)`;

      btn.innerHTML = `
        <span class="slot-key">${escapeHtml(gun.key)}</span>
        ${!isOwned ? '<span class="slot-lock" aria-hidden="true">🔒</span>' : ''}
        <span class="slot-icon" aria-hidden="true">${gun.icon}</span>
        <span class="slot-name">${escapeHtml(gun.name)}</span>
      `;

      btn.addEventListener('click', ev => {
        ev.stopPropagation();
        if (isOwned) {
          this.callbacks.onEquipGun?.(gun.id);
        } else {
          this.showToast(`🔒 Buy ${gun.name} in the Shop (${formatCoins(gun.price)} 🪙)!`, 'warning');
        }
      });

      container.appendChild(btn);
    }

    this._syncHotbarVisibility();
  }

  _renderShop() {
    const grid = this.el.shopGrid;
    if (!grid) return;

    const s = this._saveState;
    const coins = Number(s.coins) || 0;
    const isGuns = this._shopTab === 'guns';
    const isChars = this._shopTab === 'characters';
    const isPets = this._shopTab === 'pets';
    const items = isGuns ? GUNS : isChars ? CHARACTERS : isPets ? PETS : OUTFITS;
    const ownedSet = new Set(
      isGuns ? s.ownedGuns : isChars ? (s.ownedCharacters || ['default']) : isPets ? (s.ownedPets || []) : s.ownedOutfits
    );
    const equippedId = isGuns ? s.equippedGun : isChars ? (s.equippedCharacter || 'default') : isPets ? s.equippedPet : s.equippedOutfit;

    grid.innerHTML = '';

    for (const item of items) {
      const isAdGun = Boolean(isGuns && item.freeViaAds);
      const isOwned = isAdGun ? ownedSet.has(item.id) : (ownedSet.has(item.id) || item.price === 0);
      const isEquipped = equippedId === item.id;
      const canAfford = coins >= item.price;
      const missing = Math.max(0, item.price - coins);
      const adsWatched = Number(s.omaChiGunAdsWatched) || 0;
      const adsReq = item.adsRequired || 10;

      const card = document.createElement('article');
      card.className = `shop-card${isEquipped ? ' equipped' : ''}`;
      card.style.setProperty('--item-glow', item.accent || item.color || '#8b5cf6');

      const priceLabel = isAdGun ? `📺 FREE (${adsWatched}/${adsReq} ADS)` : (item.price === 0 ? 'FREE' : `🪙 ${formatCoins(item.price)}`);
      const keyBadgeHtml = isGuns && item.key
        ? `<span class="shop-key-badge">KEY ${escapeHtml(item.key)}</span>`
        : '';

      card.innerHTML = `
        <div class="shop-card-art">
          ${keyBadgeHtml}
          <span class="shop-price-badge${item.price === 0 ? ' free' : ''}">${priceLabel}</span>
          <span class="shop-art-emoji" aria-hidden="true">${item.icon}</span>
        </div>
        <h3 class="shop-card-name">${escapeHtml(item.name)}</h3>
        <p class="shop-card-desc">${escapeHtml(item.description)}</p>
      `;

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';

      if (isEquipped) {
        actionBtn.className = 'btn shop-action-btn is-equipped';
        actionBtn.textContent = isPets ? '✓ ACTIVE (Click to Unequip)' : '✓ EQUIPPED';
        if (isPets) {
          actionBtn.addEventListener('click', () => this.callbacks.onEquipPet?.(null));
        } else {
          actionBtn.disabled = true;
        }
      } else if (isOwned) {
        actionBtn.className = 'btn btn-secondary shop-action-btn';
        actionBtn.textContent = 'EQUIP';
        actionBtn.addEventListener('click', () => {
          if (isGuns) {
            this.callbacks.onEquipGun?.(item.id);
          } else if (isChars) {
            this.callbacks.onEquipCharacter?.(item.id);
          } else if (isPets) {
            this.callbacks.onEquipPet?.(item.id);
          } else {
            this.callbacks.onEquipOutfit?.(item.id);
          }
        });
      } else if (isAdGun && !isOwned) {
        actionBtn.className = 'btn btn-gold shop-action-btn';
        actionBtn.textContent = `📺 WATCH AD (${adsWatched} / ${adsReq})`;
        actionBtn.addEventListener('click', () => {
          this.callbacks.onWatchGunAd?.(item.id);
        });
      } else if (canAfford) {
        actionBtn.className = 'btn btn-gold shop-action-btn';
        actionBtn.textContent = `BUY • 🪙 ${formatCoins(item.price)}`;
        actionBtn.addEventListener('click', () => {
          if (isGuns) {
            this.callbacks.onBuyGun?.(item.id);
          } else if (isChars) {
            this.callbacks.onBuyCharacter?.(item.id);
          } else if (isPets) {
            this.callbacks.onBuyPet?.(item.id);
          } else {
            this.callbacks.onBuyOutfit?.(item.id);
          }
        });
      } else {
        actionBtn.className = 'btn shop-action-btn is-locked-coins';
        actionBtn.textContent = `Need ${formatCoins(missing)} more coins`;
        actionBtn.disabled = true;
      }

      card.appendChild(actionBtn);
      grid.appendChild(card);
    }
  }

  _matchesChapter(num) {
    switch (this._levelChapter) {
      case '1-10': return num >= 1 && num <= 10;
      case '11-30': return num >= 11 && num <= 30;
      case '31-60': return num >= 31 && num <= 60;
      case '61-90': return num >= 61 && num <= 90;
      case '91-100': return num >= 91 && num <= 100;
      default: return true;
    }
  }

  _renderLevelGrid() {
    const grid = this.el.levelGrid;
    if (!grid) return;

    const s = this._saveState;
    const completedSet = new Set((s.completedLevels || []).map(Number));
    const highest = Math.max(1, Number(s.highestUnlocked) || 1);
    const unlockAll = Boolean(s.unlockAllMode);
    const q = this._levelSearchQuery.toLowerCase();

    const filtered = this._allLevelMeta.filter(lvl => {
      if (!this._matchesChapter(lvl.num)) return false;
      if (!q) return true;
      return (
        String(lvl.num).includes(q) ||
        lvl.title.toLowerCase().includes(q) ||
        lvl.biome.toLowerCase().includes(q)
      );
    });

    if (this.el.levelCountSummary) {
      const unlockNote = unlockAll
        ? 'All 100 levels unlocked!'
        : `${completedSet.size} / ${TOTAL_LEVELS} completed • Highest unlocked: Level ${highest}`;
      this.el.levelCountSummary.textContent = `Showing ${filtered.length} of ${TOTAL_LEVELS} levels • ${unlockNote}`;
    }

    this.el.levelGridEmpty?.classList.toggle('hidden', filtered.length > 0);
    grid.innerHTML = '';

    const frag = document.createDocumentFragment();
    for (const lvl of filtered) {
      const isCompleted = completedSet.has(lvl.num);
      const isUnlocked = unlockAll || lvl.num <= highest || isCompleted;
      const isCurrentNext = !isCompleted && lvl.num === highest;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = [
        'level-card',
        lvl.num <= 10 ? 'story-level' : '',
        lvl.num >= 91 ? 'finale-level' : '',
        isCompleted ? 'completed' : '',
        isCurrentNext ? 'current-next' : '',
        !isUnlocked ? 'locked' : ''
      ].filter(Boolean).join(' ');

      let statusHtml = '';
      if (isCompleted) {
        statusHtml = '<span class="level-status-badge status-done" title="Completed">✓</span>';
      } else if (!isUnlocked) {
        statusHtml = '<span class="level-status-badge status-lock" title="Locked">🔒</span>';
      } else if (isCurrentNext) {
        statusHtml = '<span class="level-status-badge status-next">NEXT</span>';
      }

      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-num-chip">LVL ${lvl.num}</span>
          ${statusHtml}
        </div>
        <div class="level-card-mid">
          <span class="level-card-icon" aria-hidden="true">${lvl.icon}</span>
          <span class="level-card-title">${escapeHtml(lvl.title)}</span>
        </div>
        <div class="level-card-bottom">
          <span class="level-biome-tag">${escapeHtml(lvl.biome)}</span>
          <span class="level-reward-tag">🪙 ${formatCoins(lvl.reward)}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        if (!isUnlocked) {
          this.showToast(
            `🔒 Level ${lvl.num} is locked — beat earlier levels or enable "Unlock All 100 Levels"!`,
            'warning'
          );
          return;
        }
        this.callbacks.onSelectLevel?.(lvl.num);
      });

      frag.appendChild(card);
    }

    grid.appendChild(frag);
  }

  _spawnConfetti() {
    const container = this.el.completeConfetti;
    if (!container) return;
    container.innerHTML = '';

    for (let i = 0; i < 32; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${(i / 32) * 100 + (Math.random() * 2.5 - 1.25)}%`;
      piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      piece.style.setProperty('--dur', `${2.2 + Math.random() * 2.2}s`);
      piece.style.animationDelay = `${-Math.random() * 2.6}s`;
      container.appendChild(piece);
    }
  }
}
