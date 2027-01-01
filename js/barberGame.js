// Interactive Level 4 Mini-Game: Oma chi's Extreme Makeover (Shave Hair -> Shave Eyebrows -> Freehand Face Pencil)
import { resolveAssetUrl } from './embeddedAssets.js';

const CANVAS_W = 520;
const CANVAS_H = 580;

const PENCIL_COLORS = [
  { id: 'black', label: 'Black', hex: '#141414' },
  { id: 'brown', label: 'Dark Brown', hex: '#4a2c1a' },
  { id: 'hotpink', label: 'Hot Pink', hex: '#ff2a85' },
  { id: 'red', label: 'Red', hex: '#e11d48' },
  { id: 'blue', label: 'Electric Blue', hex: '#0ea5e9' },
  { id: 'green', label: 'Neon Green', hex: '#22c55e' },
  { id: 'purple', label: 'Purple', hex: '#9333ea' }
];

// Measured exact normalized eyebrow paths on assets/omachi-face.png (449 x 529)
const LEFT_BROW_NORM = [
  [0.278, 0.344],
  [0.312, 0.334],
  [0.346, 0.320],
  [0.378, 0.316],
  [0.412, 0.324],
  [0.446, 0.338],
  [0.482, 0.360]
];

const RIGHT_BROW_NORM = [
  [0.620, 0.398],
  [0.656, 0.397],
  [0.695, 0.391],
  [0.732, 0.400],
  [0.764, 0.414],
  [0.788, 0.432],
  [0.802, 0.456]
];

const STYLE_ELEMENT_ID = 'barber-minigame-scoped-styles';

function injectBarberStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ELEMENT_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
    .barber-root {
      position: fixed;
      inset: 0;
      z-index: 900;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 14px 20px 18px;
      background: radial-gradient(circle at 20% 15%, #3b0764 0%, #1e1b4b 45%, #0f172a 100%);
      color: #f8fafc;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      user-select: none;
      -webkit-user-select: none;
      overflow: hidden;
      box-sizing: border-box;
    }
    .barber-header {
      width: 100%;
      max-width: 980px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .barber-title {
      font-size: clamp(1.1rem, 2.2vw, 1.55rem);
      font-weight: 900;
      letter-spacing: 0.03em;
      background: linear-gradient(90deg, #f472b6, #facc15, #38bdf8);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      text-shadow: 0 2px 12px rgba(244, 114, 182, 0.25);
      margin: 0;
    }
    .barber-steps {
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
    }
    .barber-step-pill {
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #cbd5e1;
      transition: all 0.25s ease;
    }
    .barber-step-pill.active {
      background: linear-gradient(135deg, #ec4899, #f59e0b);
      color: #fff;
      border-color: #fde047;
      box-shadow: 0 0 14px rgba(236, 72, 153, 0.55);
      transform: scale(1.05);
    }
    .barber-step-pill.done {
      background: rgba(34, 197, 94, 0.22);
      border-color: #4ade80;
      color: #86efac;
    }
    .barber-exit-btn {
      padding: 7px 14px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.22);
      background: rgba(15, 23, 42, 0.65);
      color: #f1f5f9;
      font-weight: 700;
      font-size: 0.85rem;
      cursor: pointer;
      transition: background 0.18s, transform 0.15s;
    }
    .barber-exit-btn:hover {
      background: rgba(239, 68, 68, 0.75);
      transform: translateY(-1px);
    }
    .barber-banner {
      width: 100%;
      max-width: 760px;
      text-align: center;
      padding: 9px 18px;
      margin: 6px 0;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.2);
      font-size: clamp(0.9rem, 1.6vw, 1.08rem);
      font-weight: 800;
      color: #fef08a;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
      transition: transform 0.2s ease, background 0.25s ease;
    }
    .barber-banner.celebrate {
      background: linear-gradient(90deg, rgba(236, 72, 153, 0.45), rgba(245, 158, 11, 0.45));
      border-color: #fde047;
      color: #ffffff;
      transform: scale(1.03);
    }
    .barber-main {
      flex: 1;
      min-height: 0;
      width: 100%;
      max-width: 980px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 22px;
    }
    .barber-stage-wrap {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      max-height: min(68vh, 580px);
      aspect-ratio: 520 / 580;
      border-radius: 22px;
      padding: 8px;
      background: linear-gradient(145deg, #f472b6, #facc15, #38bdf8);
      box-shadow: 0 18px 50px rgba(0, 0, 0, 0.55), 0 0 32px rgba(236, 72, 153, 0.28);
      box-sizing: border-box;
    }
    .barber-stage-wrap.shake {
      animation: barberShake 0.45s ease-in-out 2;
    }
    @keyframes barberShake {
      0%, 100% { transform: translate(0, 0) rotate(0deg); }
      20% { transform: translate(-8px, -4px) rotate(-1.5deg); }
      40% { transform: translate(8px, 3px) rotate(1.5deg); }
      60% { transform: translate(-6px, 4px) rotate(-1deg); }
      80% { transform: translate(6px, -3px) rotate(1deg); }
    }
    .barber-canvas {
      width: 100%;
      height: 100%;
      display: block;
      border-radius: 16px;
      background: #1e293b;
      cursor: none;
      touch-action: none;
    }
    .barber-reaction-popup {
      position: absolute;
      top: 12%;
      left: 50%;
      transform: translateX(-50%) scale(0.7);
      width: 88%;
      padding: 16px 20px;
      border-radius: 20px;
      background: #ffffff;
      color: #be123c;
      border: 4px solid #f43f5e;
      font-size: clamp(1.15rem, 2.3vw, 1.6rem);
      font-weight: 950;
      text-align: center;
      line-height: 1.15;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.22s ease, transform 0.28s cubic-bezier(0.22, 1.4, 0.36, 1);
      z-index: 20;
    }
    .barber-reaction-popup::after {
      content: '';
      position: absolute;
      bottom: -18px;
      left: 50%;
      transform: translateX(-50%);
      border-width: 18px 14px 0 14px;
      border-style: solid;
      border-color: #f43f5e transparent transparent transparent;
    }
    .barber-reaction-popup.visible {
      opacity: 1;
      transform: translateX(-50%) scale(1);
    }
    .barber-side-panel {
      width: 260px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 16px;
      border-radius: 18px;
      background: rgba(15, 23, 42, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.4);
    }
    .barber-panel-title {
      font-size: 0.92rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #f9a8d4;
      margin: 0;
    }
    .barber-progress-track {
      width: 100%;
      height: 18px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.12);
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.18);
    }
    .barber-progress-fill {
      height: 100%;
      width: 0%;
      border-radius: 999px;
      background: linear-gradient(90deg, #ec4899, #f59e0b, #22c55e);
      transition: width 0.12s ease-out;
    }
    .barber-progress-label {
      font-size: 0.86rem;
      font-weight: 700;
      color: #e2e8f0;
      display: flex;
      justify-content: space-between;
    }
    .barber-tip-box {
      font-size: 0.84rem;
      line-height: 1.4;
      color: #cbd5e1;
      background: rgba(255, 255, 255, 0.06);
      padding: 10px 12px;
      border-radius: 12px;
      border-left: 3px solid #f472b6;
    }
    .barber-colors {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 9px;
    }
    .barber-color-btn {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      border: 3px solid rgba(255, 255, 255, 0.35);
      cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
    }
    .barber-color-btn:hover {
      transform: scale(1.1);
    }
    .barber-color-btn.selected {
      border-color: #fef08a;
      transform: scale(1.14);
      box-shadow: 0 0 14px rgba(254, 240, 138, 0.85);
    }
    .barber-size-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .barber-size-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.84rem;
      font-weight: 700;
      color: #e2e8f0;
    }
    .barber-size-dot {
      display: inline-block;
      border-radius: 50%;
      border: 1.5px solid rgba(255, 255, 255, 0.8);
      vertical-align: middle;
    }
    .barber-slider {
      width: 100%;
      accent-color: #f472b6;
      cursor: pointer;
    }
    .barber-tool-actions {
      display: flex;
      gap: 8px;
    }
    .barber-action-btn {
      flex: 1;
      padding: 9px 10px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(255, 255, 255, 0.1);
      color: #f8fafc;
      font-weight: 700;
      font-size: 0.84rem;
      cursor: pointer;
      transition: background 0.15s, transform 0.12s;
    }
    .barber-action-btn:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.2);
      transform: translateY(-1px);
    }
    .barber-action-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
    #barber-next-btn {
      position: fixed;
      right: 26px;
      bottom: 24px;
      z-index: 920;
      padding: 15px 30px;
      border-radius: 16px;
      border: 3px solid #fef08a;
      background: linear-gradient(135deg, #ec4899 0%, #f59e0b 100%);
      color: #ffffff;
      font-size: 1.2rem;
      font-weight: 900;
      letter-spacing: 0.05em;
      cursor: pointer;
      box-shadow: 0 10px 28px rgba(236, 72, 153, 0.55), 0 0 22px rgba(250, 204, 21, 0.5);
      transition: transform 0.16s ease, opacity 0.25s ease, box-shadow 0.2s ease;
      animation: barberNextPulse 1.5s ease-in-out infinite;
    }
    #barber-next-btn:hover:not(:disabled) {
      transform: scale(1.07) translateY(-2px);
      box-shadow: 0 14px 36px rgba(236, 72, 153, 0.72), 0 0 30px rgba(250, 204, 21, 0.75);
    }
    #barber-next-btn.hidden {
      opacity: 0;
      pointer-events: none;
      transform: translateY(16px) scale(0.92);
      animation: none;
    }
    @keyframes barberNextPulse {
      0%, 100% { box-shadow: 0 10px 26px rgba(236, 72, 153, 0.5), 0 0 18px rgba(250, 204, 21, 0.45); }
      50% { box-shadow: 0 12px 34px rgba(236, 72, 153, 0.8), 0 0 32px rgba(250, 204, 21, 0.85); }
    }
    @media (max-width: 820px) {
      .barber-main {
        flex-direction: column;
        gap: 10px;
      }
      .barber-stage-wrap {
        max-height: 52vh;
      }
      .barber-side-panel {
        width: min(92vw, 480px);
        padding: 12px;
        gap: 8px;
      }
      .barber-colors {
        grid-template-columns: repeat(7, 1fr);
      }
      .barber-color-btn {
        width: 34px;
        height: 34px;
      }
      #barber-next-btn {
        right: 16px;
        bottom: 14px;
        padding: 11px 22px;
        font-size: 1rem;
      }
    }
  `;
  document.head.appendChild(style);
}

function createOffscreenCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export class BarberMiniGame {
  constructor(containerEl, audio = null, callbacks = {}) {
    this.containerEl = containerEl;
    this.audio = audio;
    this.callbacks = callbacks || {};
    this.isOpaRuud = callbacks?.target === 'opaRuud';
    this.subjectName = this.isOpaRuud ? 'Opa Ruud' : 'Oma chi';

    this.phase = 1; // 1 = shave hair, 2 = shave eyebrows, 3 = freehand draw
    this.active = false;
    this.finishing = false;
    this.imageLoaded = false;

    // Offscreen composition layers
    this.baseCanvas = createOffscreenCanvas(CANVAS_W, CANVAS_H);
    this.skinBaseCanvas = createOffscreenCanvas(CANVAS_W, CANVAS_H);
    this.hairCanvas = createOffscreenCanvas(CANVAS_W, CANVAS_H);
    this.browCanvas = createOffscreenCanvas(CANVAS_W, CANVAS_H);
    this.drawCanvas = createOffscreenCanvas(CANVAS_W, CANVAS_H);

    // Image mapping rect inside 520x580
    this.imgRect = { x: 0, y: -14, w: CANVAS_W, h: 612 };

    // Shave coverage metrics
    this.initialHairPixels = 1;
    this.initialBrowPixels = 1;
    this.shaveProgress = 0;
    this._lastCoverageCheck = 0;

    // Drawing state (Phase 3)
    this.pencilColor = PENCIL_COLORS[0].hex;
    this.pencilSize = 8;
    this.strokeHistory = [];
    this.currentStroke = null;
    this._lastPencilSound = 0;

    // Pointer & cursor state
    this.isPointerDown = false;
    this.razorSoundOn = false;
    this.pointer = { x: CANVAS_W * 0.5, y: CANVAS_H * 0.5, inside: false };
    this.lastPointer = null;

    // Particles (falling hair clippings & celebratory sparkles)
    this.particles = [];
    this.rafId = null;
    this.finishTimer = null;
    this.bannerTimer = null;
    this.time = 0;

    // Bound listeners for clean teardown
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onPointerLeave = this._handlePointerLeave.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._loop = this._renderFrame.bind(this);

    // DOM refs
    this.rootEl = null;
    this.displayCanvas = null;
    this.displayCtx = null;
    this.stageWrapEl = null;
    this.bannerEl = null;
    this.reactionEl = null;
    this.sidePanelEl = null;
    this.nextBtnEl = null;
    this.stepEls = [];
    this.progressFillEl = null;
    this.progressPctEl = null;
    this.undoBtnEl = null;
    this.clearBtnEl = null;
  }

  start() {
    this.stop();
    injectBarberStyles();

    this.active = true;
    this.finishing = false;
    this.phase = 1;
    this.shaveProgress = 0;
    this.strokeHistory = [];
    this.currentStroke = null;
    this.particles = [];
    this.isPointerDown = false;
    this.lastPointer = null;
    this.time = 0;

    this._buildDOM();
    if (this.containerEl) {
      this.containerEl.classList.remove('hidden');
      this.containerEl.style.display = '';
    }

    this._loadFaceImage();
    this._bindEvents();
    this._updatePhaseUI();

    this.rafId = requestAnimationFrame(this._loop);
  }

  stop() {
    this.active = false;
    this.finishing = false;
    this._stopRazorAudio();

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.finishTimer !== null) {
      clearTimeout(this.finishTimer);
      this.finishTimer = null;
    }
    if (this.bannerTimer !== null) {
      clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }

    this._unbindEvents();

    if (this.containerEl) {
      this.containerEl.innerHTML = '';
      this.containerEl.style.display = '';
    }
    this.rootEl = null;
    this.displayCanvas = null;
    this.displayCtx = null;
  }

  _buildDOM() {
    if (!this.containerEl) return;
    this.containerEl.innerHTML = '';

    const root = document.createElement('div');
    root.className = 'barber-root';
    root.innerHTML = `
      <div class="barber-header">
        <h2 class="barber-title">💈 OMA CHI'S EXTREME MAKEOVER</h2>
        <div class="barber-steps">
          <span class="barber-step-pill active" data-step="1">1. Shave Hair</span>
          <span class="barber-step-pill" data-step="2">2. Shave Eyebrows</span>
          <span class="barber-step-pill" data-step="3">3. Pencil Face Art!</span>
        </div>
        <button type="button" class="barber-exit-btn" id="barber-exit-btn">✕ Exit</button>
      </div>

      <div class="barber-banner" id="barber-banner">
        🪒 Drag the electric razor across Oma chi's long wavy hair to shave it all off!
      </div>

      <div class="barber-main">
        <div class="barber-stage-wrap" id="barber-stage-wrap">
          <canvas class="barber-canvas" id="barber-canvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
          <div class="barber-reaction-popup" id="barber-reaction-popup">
            WHAT DID YOU DO TO MY FACE?! 😱
          </div>
        </div>
        <div class="barber-side-panel" id="barber-side-panel"></div>
      </div>

      <button type="button" id="barber-next-btn" class="hidden">NEXT →</button>
    `;

    this.containerEl.appendChild(root);

    this.rootEl = root;
    this.displayCanvas = root.querySelector('#barber-canvas');
    this.displayCtx = this.displayCanvas.getContext('2d');
    this.stageWrapEl = root.querySelector('#barber-stage-wrap');
    this.bannerEl = root.querySelector('#barber-banner');
    this.reactionEl = root.querySelector('#barber-reaction-popup');
    this.sidePanelEl = root.querySelector('#barber-side-panel');
    this.nextBtnEl = root.querySelector('#barber-next-btn');
    this.stepEls = Array.from(root.querySelectorAll('.barber-step-pill'));

    const exitBtn = root.querySelector('#barber-exit-btn');
    exitBtn.addEventListener('click', () => {
      try { this.audio?.playButton?.(); } catch {}
      this.stop();
      if (typeof this.callbacks.onExit === 'function') {
        this.callbacks.onExit();
      }
    });

    this.nextBtnEl.addEventListener('click', () => this._handleNextClick());
  }

  _bindEvents() {
    if (!this.displayCanvas) return;
    this.displayCanvas.addEventListener('pointerdown', this._onPointerDown);
    this.displayCanvas.addEventListener('pointermove', this._onPointerMove);
    this.displayCanvas.addEventListener('pointerup', this._onPointerUp);
    this.displayCanvas.addEventListener('pointercancel', this._onPointerUp);
    this.displayCanvas.addEventListener('pointerleave', this._onPointerLeave);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('keydown', this._onKeyDown);
  }

  _unbindEvents() {
    if (this.displayCanvas) {
      this.displayCanvas.removeEventListener('pointerdown', this._onPointerDown);
      this.displayCanvas.removeEventListener('pointermove', this._onPointerMove);
      this.displayCanvas.removeEventListener('pointerup', this._onPointerUp);
      this.displayCanvas.removeEventListener('pointercancel', this._onPointerUp);
      this.displayCanvas.removeEventListener('pointerleave', this._onPointerLeave);
    }
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('keydown', this._onKeyDown);
  }

  _handleKeyDown(e) {
    if (!this.active) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && this.phase === 3) {
      e.preventDefault();
      this._undoLastStroke();
    }
  }

  _loadFaceImage() {
    this.imageLoaded = false;
    const img = new Image();
    img.onload = () => {
      if (!this.active) return;
      // Cover-fit image cleanly onto 520x580
      const scale = Math.max(CANVAS_W / img.naturalWidth, CANVAS_H / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const offsetX = (CANVAS_W - drawW) * 0.5;
      const offsetY = Math.min(0, (CANVAS_H - drawH) * 0.42);
      this.imgRect = { x: offsetX, y: offsetY, w: drawW, h: drawH };

      const baseCtx = this.baseCanvas.getContext('2d');
      baseCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      baseCtx.drawImage(img, offsetX, offsetY, drawW, drawH);

      this._buildSkinCoveredBase();
      this._paintLushLongHair();
      this._paintShaveableEyebrows();
      this._clearDrawCanvas();

      this.imageLoaded = true;
    };
    img.onerror = () => {
      if (!this.active) return;
      // Graceful procedural fallback face so the mini-game never breaks even if asset missing
      this._paintFallbackFace();
      this._buildSkinCoveredBase();
      this._paintLushLongHair();
      this._paintShaveableEyebrows();
      this._clearDrawCanvas();
      this.imageLoaded = true;
    };
    img.src = resolveAssetUrl(this.isOpaRuud ? 'assets/oparuud-face.png' : 'assets/omachi-face.png');
  }

  _normToCanvas(nx, ny) {
    return {
      x: this.imgRect.x + nx * this.imgRect.w,
      y: this.imgRect.y + ny * this.imgRect.h
    };
  }

  _paintFallbackFace() {
    const ctx = this.baseCanvas.getContext('2d');
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#e6b292';
    ctx.beginPath();
    ctx.ellipse(CANVAS_W * 0.5, CANVAS_H * 0.54, 165, 210, 0, 0, Math.PI * 2);
    ctx.fill();
    // Visor
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.ellipse(CANVAS_W * 0.5, 160, 178, 56, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Paint natural sampled forehead skin patches over Oma chi's original dark eyebrows on skinBaseCanvas
  _buildSkinCoveredBase() {
    const baseCtx = this.baseCanvas.getContext('2d');
    const skinCtx = this.skinBaseCanvas.getContext('2d');
    skinCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    skinCtx.drawImage(this.baseCanvas, 0, 0);

    let imgData;
    try {
      imgData = baseCtx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    } catch {
      imgData = null;
    }

    const sampleRgb = (x, y) => {
      if (!imgData) return [172, 118, 96];
      const ix = Math.max(0, Math.min(CANVAS_W - 1, Math.round(x)));
      const iy = Math.max(0, Math.min(CANVAS_H - 1, Math.round(y)));
      let r = 0, g = 0, b = 0, count = 0;
      for (let dy = -3; dy <= 3; dy += 2) {
        for (let dx = -3; dx <= 3; dx += 2) {
          const sx = Math.max(0, Math.min(CANVAS_W - 1, ix + dx));
          const sy = Math.max(0, Math.min(CANVAS_H - 1, iy + dy));
          const idx = (sy * CANVAS_W + sx) * 4;
          r += imgData.data[idx];
          g += imgData.data[idx + 1];
          b += imgData.data[idx + 2];
          count++;
        }
      }
      return [r / count, g / count, b / count];
    };

    const coverCurve = (normPts, patchRadius) => {
      const pts = normPts.map(([nx, ny]) => this._normToCanvas(nx, ny));
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const steps = 10;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const cx = p0.x + (p1.x - p0.x) * t;
          const cy = p0.y + (p1.y - p0.y) * t;

          // Sample warm lit skin right below brow and subtly shaded forehead skin right above
          const below = sampleRgb(cx, cy + 17);
          const above = sampleRgb(cx, cy - 15);
          // Detect if upper sample hit dark purple/pink visor brim; if so, shade warm skin naturally
          const isVisor = above[2] > above[0] * 0.92 && above[0] < 95;
          const topR = isVisor ? below[0] * 0.78 : above[0] * 0.55 + below[0] * 0.45;
          const topG = isVisor ? below[1] * 0.74 : above[1] * 0.55 + below[1] * 0.45;
          const topB = isVisor ? below[2] * 0.74 : above[2] * 0.55 + below[2] * 0.45;

          const midR = Math.round(topR * 0.48 + below[0] * 0.52);
          const midG = Math.round(topG * 0.48 + below[1] * 0.52);
          const midB = Math.round(topB * 0.48 + below[2] * 0.52);

          const grad = skinCtx.createRadialGradient(cx, cy, 2, cx, cy, patchRadius);
          grad.addColorStop(0, `rgba(${midR}, ${midG}, ${midB}, 0.98)`);
          grad.addColorStop(0.62, `rgba(${midR}, ${midG}, ${midB}, 0.92)`);
          grad.addColorStop(1, `rgba(${midR}, ${midG}, ${midB}, 0)`);

          skinCtx.fillStyle = grad;
          skinCtx.beginPath();
          skinCtx.arc(cx, cy, patchRadius, 0, Math.PI * 2);
          skinCtx.fill();
        }
      }
    };

    coverCurve(LEFT_BROW_NORM, 17);
    coverCurve(RIGHT_BROW_NORM, 17);
  }

  // Paint comical, lush, wavy dark hair curtains draping over the top, forehead, and sides of her face
  _paintLushLongHair() {
    const ctx = this.hairCanvas.getContext('2d');
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // 1. Thick base crown & long flowing side curtains
    const drawHairSilhouette = (fillStyle, offsetX = 0, offsetY = 0) => {
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.fillStyle = fillStyle;

      // Crown & forehead bangs curtain
      ctx.beginPath();
      ctx.moveTo(42, 225);
      ctx.bezierCurveTo(38, 82, 130, 12, 268, 16);
      ctx.bezierCurveTo(415, 20, 495, 102, 488, 255);
      // Right sweeping curtain down shoulder
      ctx.bezierCurveTo(506, 355, 492, 470, 444, 558);
      ctx.bezierCurveTo(405, 535, 388, 455, 405, 355);
      ctx.bezierCurveTo(418, 280, 412, 222, 382, 198);
      // Fluffy wavy forehead bangs
      ctx.quadraticCurveTo(340, 232, 294, 192);
      ctx.quadraticCurveTo(246, 238, 198, 188);
      ctx.quadraticCurveTo(148, 222, 118, 198);
      // Left sweeping curtain down shoulder
      ctx.bezierCurveTo(106, 278, 118, 378, 108, 495);
      ctx.bezierCurveTo(70, 545, 32, 515, 26, 428);
      ctx.bezierCurveTo(16, 342, 28, 278, 42, 225);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    drawHairSilhouette('#161113', 0, 0);
    drawHairSilhouette('#231a1e', 0, -4);

    // 2. Lush layered wavy hair locks & shine strands for juicy shaving feedback
    const drawWaveLock = (startX, startY, endX, endY, amp, width, color) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      const cp1x = startX + (endX - startX) * 0.33 + amp;
      const cp1y = startY + (endY - startY) * 0.33;
      const cp2x = startX + (endX - startX) * 0.66 - amp;
      const cp2y = startY + (endY - startY) * 0.66;
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
      ctx.stroke();
      ctx.restore();
    };

    // Left curtain waves
    for (let i = 0; i < 9; i++) {
      const sx = 68 + i * 11;
      const sy = 105 + (i % 3) * 14;
      const ex = 44 + i * 8;
      const ey = 470 + (i % 4) * 22;
      drawWaveLock(sx, sy, ex, ey, 24 - (i % 2) * 12, 18, i % 2 === 0 ? '#1c1518' : '#2c2126');
      if (i % 3 === 0) {
        drawWaveLock(sx + 3, sy + 18, ex + 4, ey - 30, 20, 4, 'rgba(130, 102, 118, 0.45)');
      }
    }

    // Right curtain waves
    for (let i = 0; i < 9; i++) {
      const sx = 372 + i * 12;
      const sy = 110 + (i % 3) * 16;
      const ex = 408 + i * 9;
      const ey = 485 + (i % 4) * 20;
      drawWaveLock(sx, sy, ex, ey, -24 + (i % 2) * 12, 18, i % 2 === 0 ? '#191316' : '#2b2025');
      if (i % 3 === 1) {
        drawWaveLock(sx - 3, sy + 18, ex - 4, ey - 30, -20, 4, 'rgba(130, 102, 118, 0.42)');
      }
    }

    // Top voluminous crown & comical wavy bangs swooping across forehead
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const sx = 125 + t * 270;
      const sy = 42 + Math.sin(t * Math.PI) * -18;
      const ex = 108 + t * 305;
      const ey = 186 + Math.sin(t * Math.PI * 3) * 24;
      drawWaveLock(sx, sy, ex, ey, (i % 2 === 0 ? 1 : -1) * 16, 20, i % 2 === 0 ? '#1b1418' : '#2a1f24');
      if (i % 2 === 0) {
        drawWaveLock(sx + 2, sy + 10, ex + 2, ey - 16, 10, 4, 'rgba(145, 114, 130, 0.35)');
      }
    }

    // Count initial hair pixels for accurate shave progress
    this.initialHairPixels = Math.max(1, this._countOpaquePixels(this.hairCanvas));
  }

  // Paint thick shaveable dark eyebrows directly over her real brows
  _paintShaveableEyebrows() {
    const ctx = this.browCanvas.getContext('2d');
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    const drawBushyBrow = (normPts) => {
      const pts = normPts.map(([nx, ny]) => this._normToCanvas(nx, ny));

      // Main thick dark brow ribbon
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft outer shadow
      ctx.strokeStyle = 'rgba(20, 14, 18, 0.92)';
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      // Core dark brow body
      ctx.strokeStyle = '#181115';
      ctx.lineWidth = 13;
      ctx.stroke();

      // Individual bristle strokes along the eyebrow arch so shaving looks extra satisfying
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        for (let s = 0; s < 6; s++) {
          const t = s / 6;
          const x = p0.x + (p1.x - p0.x) * t;
          const y = p0.y + (p1.y - p0.y) * t;
          ctx.strokeStyle = s % 2 === 0 ? '#0d090b' : '#2d2027';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(x - 4, y + 5);
          ctx.lineTo(x + 5, y - 6);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    drawBushyBrow(LEFT_BROW_NORM);
    drawBushyBrow(RIGHT_BROW_NORM);

    this.initialBrowPixels = Math.max(1, this._countOpaquePixels(this.browCanvas));
  }

  _countOpaquePixels(canvas) {
    const ctx = canvas.getContext('2d');
    const data = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;
    let count = 0;
    const step = 4;
    for (let y = 0; y < CANVAS_H; y += step) {
      for (let x = 0; x < CANVAS_W; x += step) {
        const alpha = data[(y * CANVAS_W + x) * 4 + 3];
        if (alpha > 40) count++;
      }
    }
    return count;
  }

  _clearDrawCanvas() {
    const ctx = this.drawCanvas.getContext('2d');
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  }

  _redrawAllStrokes() {
    const ctx = this.drawCanvas.getContext('2d');
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    for (const stroke of this.strokeHistory) {
      this._renderStroke(ctx, stroke);
    }
    if (this.currentStroke) {
      this._renderStroke(ctx, this.currentStroke);
    }
  }

  _renderStroke(ctx, stroke) {
    const pts = stroke.points;
    if (!pts || pts.length === 0) return;

    ctx.save();
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.lineWidth = stroke.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, stroke.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _getCanvasCoords(e) {
    const rect = this.displayCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H
    };
  }

  _handlePointerDown(e) {
    if (!this.active || this.finishing || !this.imageLoaded) return;
    e.preventDefault();
    try {
      this.displayCanvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture unavailable
    }

    const pt = this._getCanvasCoords(e);
    this.pointer = { x: pt.x, y: pt.y, inside: true };
    this.isPointerDown = true;
    this.lastPointer = pt;

    if (this.phase === 1 || this.phase === 2) {
      this._startRazorAudio();
      this._applyShaveSegment(pt, pt);
      this._checkShaveProgress(true);
    } else if (this.phase === 3) {
      this.currentStroke = {
        color: this.pencilColor,
        size: this.pencilSize,
        points: [pt]
      };
      this._renderStroke(this.drawCanvas.getContext('2d'), this.currentStroke);
      this._playPencilTick();
    }
  }

  _handlePointerMove(e) {
    if (!this.active || !this.displayCanvas) return;
    const pt = this._getCanvasCoords(e);
    this.pointer = { x: pt.x, y: pt.y, inside: true };

    if (!this.isPointerDown || this.finishing || !this.imageLoaded) return;
    e.preventDefault();

    const prev = this.lastPointer || pt;

    if (this.phase === 1 || this.phase === 2) {
      this._applyShaveSegment(prev, pt);
      this._checkShaveProgress(false);
    } else if (this.phase === 3 && this.currentStroke) {
      const dx = pt.x - prev.x;
      const dy = pt.y - prev.y;
      if (dx * dx + dy * dy >= 4) {
        this.currentStroke.points.push(pt);
        this._redrawAllStrokes();
        this._playPencilTick();
        this.callbacks?.onBarberAction?.({
          kind: 'draw',
          fx: Math.round(prev.x), fy: Math.round(prev.y),
          tx: Math.round(pt.x), ty: Math.round(pt.y),
          color: this.pencilColor,
          size: this.pencilSize
        });
      }
    }

    this.lastPointer = pt;
  }

  _handlePointerUp() {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    this.lastPointer = null;

    if (this.phase === 1 || this.phase === 2) {
      this._stopRazorAudio();
      this._checkShaveProgress(true);
    } else if (this.phase === 3 && this.currentStroke) {
      this.strokeHistory.push(this.currentStroke);
      this.currentStroke = null;
      this._redrawAllStrokes();
      this._updateUndoButtons();
    }
  }

  _handlePointerLeave() {
    this.pointer.inside = false;
  }

  _startRazorAudio() {
    if (this.razorSoundOn) return;
    this.razorSoundOn = true;
    try {
      this.audio?.playRazorStart?.();
    } catch {
      // Safe fallback
    }
  }

  _stopRazorAudio() {
    if (!this.razorSoundOn) return;
    this.razorSoundOn = false;
    try {
      this.audio?.playRazorStop?.();
    } catch {
      // Safe fallback
    }
  }

  _applyShaveSegment(from, to, isRemote = false) {
    if (!isRemote) {
      this.callbacks?.onBarberAction?.({
        kind: 'shave',
        phase: this.phase,
        fx: Math.round(from.x), fy: Math.round(from.y),
        tx: Math.round(to.x), ty: Math.round(to.y)
      });
    }
    const targetCanvas = this.phase === 1 ? this.hairCanvas : this.browCanvas;
    const radius = this.phase === 1 ? 42 : 24;
    const ctx = targetCanvas.getContext('2d');

    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / 5));

    // Check if there are actually pixels near the razor so hair clippings only fly when cutting hair!
    let cutAny = false;
    try {
      const sampleX = Math.max(0, Math.min(CANVAS_W - 1, Math.round(to.x)));
      const sampleY = Math.max(0, Math.min(CANVAS_H - 1, Math.round(to.y)));
      const px = ctx.getImageData(sampleX, sampleY, 1, 1).data;
      cutAny = px[3] > 25;
    } catch {
      cutAny = true;
    }

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = from.x + dx * t;
      const y = from.y + dy * t;
      const grad = ctx.createRadialGradient(x, y, radius * 0.45, x, y, radius);
      grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      grad.addColorStop(0.85, 'rgba(0, 0, 0, 0.95)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (cutAny) {
      const count = this.phase === 1 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        this._spawnHairParticle(
          to.x + (Math.random() - 0.5) * radius * 0.9,
          to.y + (Math.random() - 0.5) * radius * 0.6,
          this.phase === 1 ? 14 : 8
        );
      }
    }
  }

  _spawnHairParticle(x, y, length) {
    if (this.particles.length > 160) return;
    this.particles.push({
      kind: 'hair',
      x,
      y,
      vx: (Math.random() - 0.5) * 140,
      vy: -30 - Math.random() * 85,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 10,
      len: length * (0.7 + Math.random() * 0.6),
      color: Math.random() < 0.5 ? '#161114' : '#2f2228',
      life: 1.0,
      decay: 0.95 + Math.random() * 0.5
    });
  }

  _spawnSparkles(count = 36) {
    const colors = ['#f472b6', '#facc15', '#38bdf8', '#4ade80', '#ffffff'];
    for (let i = 0; i < count; i++) {
      this.particles.push({
        kind: 'sparkle',
        x: CANVAS_W * (0.2 + Math.random() * 0.6),
        y: CANVAS_H * (0.18 + Math.random() * 0.4),
        vx: (Math.random() - 0.5) * 260,
        vy: -140 - Math.random() * 180,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        life: 1.0,
        decay: 0.8 + Math.random() * 0.4
      });
    }
  }

  _checkShaveProgress(force) {
    const now = performance.now();
    if (!force && now - this._lastCoverageCheck < 75) return;
    this._lastCoverageCheck = now;

    if (this.phase === 1) {
      const remaining = this._countOpaquePixels(this.hairCanvas);
      const ratio = Math.max(0, Math.min(1, 1 - remaining / this.initialHairPixels));
      this.shaveProgress = ratio;
      this._updateProgressBar(ratio, 0.8);

      if (ratio >= 0.8) {
        this._advanceToPhase2();
      }
    } else if (this.phase === 2) {
      const remaining = this._countOpaquePixels(this.browCanvas);
      const ratio = Math.max(0, Math.min(1, 1 - remaining / this.initialBrowPixels));
      this.shaveProgress = ratio;
      this._updateProgressBar(ratio, 0.75);

      if (ratio >= 0.75) {
        this._advanceToPhase3();
      }
    }
  }

  _advanceToPhase2() {
    this._stopRazorAudio();
    this.isPointerDown = false;
    this.lastPointer = null;
    // Clear any tiny stray hair wisps so her head looks spotless
    this.hairCanvas.getContext('2d').clearRect(0, 0, CANVAS_W, CANVAS_H);
    this.phase = 2;
    this.shaveProgress = 0;
    this._spawnSparkles(34);
    this._playChime();
    this._updatePhaseUI('🎉 Hair shaved! Now shave her eyebrows!');
  }

  _advanceToPhase3() {
    this._stopRazorAudio();
    this.isPointerDown = false;
    this.lastPointer = null;
    // Clear any leftover eyebrow stubble so her forehead is comically bare
    this.browCanvas.getContext('2d').clearRect(0, 0, CANVAS_W, CANVAS_H);
    this.phase = 3;
    this.shaveProgress = 1;
    this._spawnSparkles(48);
    this._playChime();
    this._updatePhaseUI('✏️ Eyebrows shaved! Now grab the PENCIL and draw anywhere on her face!');
  }

  _playPencilTick() {
    const now = performance.now();
    if (now - this._lastPencilSound < 120) return;
    this._lastPencilSound = now;
    try {
      this.audio?.playPencilDraw?.();
    } catch {
      // Safe fallback
    }
  }

  _playChime() {
    try {
      if (this.audio?.playPickup) this.audio.playPickup();
      else if (this.audio?.playCoin) this.audio.playCoin();
      else if (this.audio?.playSuccess) this.audio.playSuccess();
    } catch {
      // Safe fallback
    }
  }

  _playComedicReactionSound() {
    try {
      if (this.audio?.playOmaScream) return this.audio.playOmaScream();
      if (this.audio?.playScream) return this.audio.playScream();
      if (this.audio?.playConfetti) return this.audio.playConfetti();
      if (this.audio?.playVictory) return this.audio.playVictory();
    } catch {
      // Fallback below
    }
    // Lightweight WebAudio comedic shock-boing if audio manager has none of those hooks
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
      osc.frequency.exponentialRampToValueAtTime(260, ctx.currentTime + 0.55);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.62);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.65);
    } catch {
      // Ignore audio errors
    }
  }

  _updatePhaseUI(celebrationBanner = null) {
    if (!this.rootEl) return;

    this.stepEls.forEach((el, idx) => {
      const stepNum = idx + 1;
      el.classList.remove('active', 'done');
      if (stepNum < this.phase) el.classList.add('done');
      else if (stepNum === this.phase) el.classList.add('active');
    });

    if (this.bannerEl) {
      if (celebrationBanner) {
        this.bannerEl.textContent = celebrationBanner;
        this.bannerEl.classList.add('celebrate');
        clearTimeout(this.bannerTimer);
        this.bannerTimer = setTimeout(() => {
          this.bannerEl?.classList.remove('celebrate');
        }, 2000);
      } else if (this.phase === 1) {
        this.bannerEl.textContent = `🪒 Phase 1: Drag the electric razor across ${this.subjectName}'s long hair to shave it off!`;
      } else if (this.phase === 2) {
        this.bannerEl.textContent = '🪒 Phase 2: Now buzz off BOTH of her dark eyebrows!';
      } else {
        this.bannerEl.textContent = '✏️ Phase 3: Draw new eyebrows, a mustache, or ANYTHING over her entire face — then click NEXT →!';
      }
    }

    if (this.nextBtnEl) {
      if (this.phase === 3) {
        this.nextBtnEl.classList.remove('hidden');
        this.nextBtnEl.disabled = false;
      } else {
        this.nextBtnEl.classList.add('hidden');
      }
    }

    this._renderSidePanel();
  }

  _renderSidePanel() {
    if (!this.sidePanelEl) return;

    if (this.phase === 1 || this.phase === 2) {
      const targetName = this.phase === 1 ? 'Hair Shaved' : 'Eyebrows Shaved';
      const tipText = this.phase === 1
        ? `Hold & drag with your mouse, touchpad, or controller to buzz away ${this.subjectName}'s huge hair!`
        : 'Drag the electric razor right across BOTH of her eyebrows until her forehead is completely smooth!';

      this.sidePanelEl.innerHTML = `
        <h3 class="barber-panel-title">🪒 Electric Razor</h3>
        <div class="barber-progress-label">
          <span>${targetName}</span>
          <span id="barber-progress-pct">0%</span>
        </div>
        <div class="barber-progress-track">
          <div class="barber-progress-fill" id="barber-progress-fill"></div>
        </div>
        <div class="barber-tip-box">${tipText}</div>
      `;
      this.progressFillEl = this.sidePanelEl.querySelector('#barber-progress-fill');
      this.progressPctEl = this.sidePanelEl.querySelector('#barber-progress-pct');
      this._updateProgressBar(this.shaveProgress, this.phase === 1 ? 0.8 : 0.75);
      return;
    }

    // Phase 3: Full Freehand Makeup Pencil Palette
    const swatchesHtml = PENCIL_COLORS.map(c => `
      <button
        type="button"
        class="barber-color-btn ${c.hex === this.pencilColor ? 'selected' : ''}"
        data-color="${c.hex}"
        title="${c.label}"
        style="background:${c.hex};"
      ></button>
    `).join('');

    this.sidePanelEl.innerHTML = `
      <h3 class="barber-panel-title">✏️ Makeup Pencil</h3>
      <div class="barber-colors">${swatchesHtml}</div>

      <div class="barber-size-row">
        <div class="barber-size-header">
          <span>Brush Size: <strong id="barber-size-val">${this.pencilSize}px</strong></span>
          <span class="barber-size-dot" id="barber-size-dot" style="width:${this.pencilSize}px;height:${this.pencilSize}px;background:${this.pencilColor};"></span>
        </div>
        <input type="range" class="barber-slider" id="barber-size-slider" min="3" max="24" value="${this.pencilSize}" />
      </div>

      <div class="barber-tool-actions">
        <button type="button" class="barber-action-btn" id="barber-undo-btn">↩ Undo</button>
        <button type="button" class="barber-action-btn" id="barber-clear-btn">🗑️ Clear</button>
      </div>

      <div class="barber-tip-box">
        Draw freely <strong>ANYWHERE</strong> on her entire face — wild eyebrows, a mustache, glasses, hearts! Click <strong>NEXT →</strong> when done!
      </div>
    `;

    const colorBtns = this.sidePanelEl.querySelectorAll('.barber-color-btn');
    const sizeSlider = this.sidePanelEl.querySelector('#barber-size-slider');
    const sizeValEl = this.sidePanelEl.querySelector('#barber-size-val');
    const sizeDotEl = this.sidePanelEl.querySelector('#barber-size-dot');
    this.undoBtnEl = this.sidePanelEl.querySelector('#barber-undo-btn');
    this.clearBtnEl = this.sidePanelEl.querySelector('#barber-clear-btn');

    colorBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        try { this.audio?.playButton?.(); } catch {}
        this.pencilColor = btn.dataset.color;
        colorBtns.forEach(b => b.classList.toggle('selected', b === btn));
        if (sizeDotEl) sizeDotEl.style.background = this.pencilColor;
      });
    });

    sizeSlider.addEventListener('input', () => {
      this.pencilSize = Number(sizeSlider.value);
      if (sizeValEl) sizeValEl.textContent = `${this.pencilSize}px`;
      if (sizeDotEl) {
        sizeDotEl.style.width = `${this.pencilSize}px`;
        sizeDotEl.style.height = `${this.pencilSize}px`;
      }
    });

    this.undoBtnEl.addEventListener('click', () => {
      try { this.audio?.playButton?.(); } catch {}
      this._undoLastStroke();
    });
    this.clearBtnEl.addEventListener('click', () => {
      try { this.audio?.playButton?.(); } catch {}
      this._clearDrawing();
    });
    this._updateUndoButtons();
  }

  _updateProgressBar(ratio, threshold) {
    const displayPct = Math.min(100, Math.round((ratio / threshold) * 100));
    if (this.progressFillEl) this.progressFillEl.style.width = `${displayPct}%`;
    if (this.progressPctEl) this.progressPctEl.textContent = `${displayPct}%`;
  }

  _updateUndoButtons() {
    const hasStrokes = this.strokeHistory.length > 0;
    if (this.undoBtnEl) this.undoBtnEl.disabled = !hasStrokes;
    if (this.clearBtnEl) this.clearBtnEl.disabled = !hasStrokes;
  }

  _undoLastStroke() {
    if (this.strokeHistory.length === 0) return;
    this.strokeHistory.pop();
    this._redrawAllStrokes();
    this._updateUndoButtons();
  }

  _clearDrawing() {
    this.strokeHistory = [];
    this.currentStroke = null;
    this._clearDrawCanvas();
    this._updateUndoButtons();
  }

  _exportFinalFaceDataUrl() {
    const out = createOffscreenCanvas(CANVAS_W, CANVAS_H);
    const ctx = out.getContext('2d');
    ctx.drawImage(this.skinBaseCanvas, 0, 0);
    ctx.drawImage(this.browCanvas, 0, 0);
    ctx.drawImage(this.drawCanvas, 0, 0);
    return out.toDataURL('image/png');
  }

  // Apply live simultaneous shave & pencil drawing strokes from your LAN Co-op friend!
  applyRemoteAction(action) {
    if (!action || !this.active || this.finishing) return;
    if (action.kind === 'shave') {
      if ((action.phase === 1 && this.phase === 1) || (action.phase === 2 && this.phase === 2)) {
        this._applyShaveSegment({ x: action.fx, y: action.fy }, { x: action.tx, y: action.ty }, true);
        this._checkShaveProgress(false);
      }
    } else if (action.kind === 'draw') {
      if (this.phase < 3) this._advanceToPhase3();
      this.strokeHistory.push({
        color: action.color || '#141414',
        size: action.size || 8,
        points: [{ x: action.fx, y: action.fy }, { x: action.tx, y: action.ty }]
      });
      this._redrawAllStrokes();
    } else if (action.kind === 'next') {
      if (this.phase === 3 && !this.finishing) this._handleNextClick(true);
    }
  }

  _handleNextClick(isRemote = false) {
    if (!this.active || this.finishing || this.phase !== 3) return;
    if (!isRemote) this.callbacks?.onBarberAction?.({ kind: 'next' });
    this.finishing = true;
    this.isPointerDown = false;
    this._stopRazorAudio();

    if (this.nextBtnEl) this.nextBtnEl.disabled = true;

    const finalDataUrl = this._exportFinalFaceDataUrl();

    if (this.reactionEl) this.reactionEl.classList.add('visible');
    if (this.stageWrapEl) this.stageWrapEl.classList.add('shake');
    this._spawnSparkles(55);
    this._playComedicReactionSound();

    this.finishTimer = setTimeout(() => {
      if (!this.active) return;
      this.stop();
      if (typeof this.callbacks.onComplete === 'function') {
        this.callbacks.onComplete(finalDataUrl);
      }
    }, 1300);
  }

  _renderFrame(ts) {
    if (!this.active || !this.displayCtx) return;

    const dt = Math.min(0.05, this._lastTs ? (ts - this._lastTs) / 1000 : 0.016);
    this._lastTs = ts;
    this.time += dt;

    const ctx = this.displayCtx;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // 1. Base face layer (original photo in Phase 1; bare-forehead skin-patched base in Phases 2 & 3)
    if (this.phase === 1) {
      ctx.drawImage(this.baseCanvas, 0, 0);
      ctx.drawImage(this.hairCanvas, 0, 0);
    } else {
      ctx.drawImage(this.skinBaseCanvas, 0, 0);
      ctx.drawImage(this.browCanvas, 0, 0);
      ctx.drawImage(this.drawCanvas, 0, 0);
    }

    // 2. Subtle pulsing eyebrow guide rings in Phase 2 so players immediately see both brows
    if (this.phase === 2 && !this.finishing) {
      const pulse = 0.35 + 0.35 * Math.sin(this.time * 5.2);
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 6]);
      const leftCenter = this._normToCanvas(0.38, 0.335);
      const rightCenter = this._normToCanvas(0.71, 0.41);
      ctx.beginPath();
      ctx.ellipse(leftCenter.x, leftCenter.y, 64, 24, -0.05, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(rightCenter.x, rightCenter.y, 58, 24, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Animated falling hair clippings & celebration sparkles
    this._updateAndDrawParticles(ctx, dt);

    // 4. Custom interactive tool cursor (Electric Shaver in Phases 1–2, Pencil in Phase 3)
    if (this.pointer.inside && !this.finishing) {
      if (this.phase === 1 || this.phase === 2) {
        this._drawElectricShaverCursor(ctx, this.pointer.x, this.pointer.y);
      } else {
        this._drawPencilCursor(ctx, this.pointer.x, this.pointer.y);
      }
    }

    this.rafId = requestAnimationFrame(this._loop);
  }

  _updateAndDrawParticles(ctx, dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= p.decay * dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 460 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.kind === 'hair') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-p.len * 0.5, 0);
        ctx.quadraticCurveTo(0, -4, p.len * 0.5, 1);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.35, -p.size * 0.35);
        ctx.lineTo(p.size, 0);
        ctx.lineTo(p.size * 0.35, p.size * 0.35);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.35, p.size * 0.35);
        ctx.lineTo(-p.size, 0);
        ctx.lineTo(-p.size * 0.35, -p.size * 0.35);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawElectricShaverCursor(ctx, x, y) {
    const buzzX = this.isPointerDown ? (Math.random() - 0.5) * 4.5 : 0;
    const buzzY = this.isPointerDown ? (Math.random() - 0.5) * 4.5 : 0;
    const radius = this.phase === 1 ? 42 : 24;

    ctx.save();
    // Subtle shave area indicator circle
    ctx.strokeStyle = this.isPointerDown ? 'rgba(250, 204, 21, 0.85)' : 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Electric shaver body angled comfortably from the contact head
    ctx.translate(x + buzzX, y + buzzY);
    ctx.rotate(-0.45);

    // Metallic clipper blade head centered near (0, 0)
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    roundedRectPath(ctx, -22, -10, 44, 16, 4);
    ctx.fill();
    ctx.stroke();

    // Blade teeth
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    for (let tx = -18; tx <= 18; tx += 4.5) {
      ctx.beginPath();
      ctx.moveTo(tx, -10);
      ctx.lineTo(tx, -4);
      ctx.stroke();
    }

    // Ergonomic hot-pink & charcoal handle
    ctx.fillStyle = '#1e293b';
    roundedRectPath(ctx, -16, 5, 32, 62, 10);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Accent grip stripe
    ctx.fillStyle = '#ec4899';
    roundedRectPath(ctx, -10, 16, 20, 38, 6);
    ctx.fill();

    // Glowing green power LED when buzzing
    ctx.fillStyle = this.isPointerDown ? '#4ade80' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(0, 26, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawPencilCursor(ctx, x, y) {
    ctx.save();

    // Live brush footprint circle centered right on the pencil tip
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(3, this.pencilSize * 0.5), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = this.pencilColor;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(2, this.pencilSize * 0.5), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Angled makeup pencil body extending up-right from tip (x, y)
    ctx.translate(x, y);
    ctx.rotate(-0.68);

    // Colored tip
    ctx.fillStyle = this.pencilColor;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(10, -4);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();

    // Wood cone
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.lineTo(22, -6.5);
    ctx.lineTo(22, 6.5);
    ctx.lineTo(10, 4);
    ctx.closePath();
    ctx.fill();

    // Pencil shaft
    ctx.fillStyle = this.pencilColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    roundedRectPath(ctx, 22, -6.5, 58, 13, 3);
    ctx.fill();
    ctx.stroke();

    // Gold ferrule + pink eraser cap
    ctx.fillStyle = '#facc15';
    ctx.fillRect(74, -6.5, 8, 13);
    ctx.fillStyle = '#f472b6';
    roundedRectPath(ctx, 82, -6.5, 10, 13, 3);
    ctx.fill();

    ctx.restore();
  }
}
