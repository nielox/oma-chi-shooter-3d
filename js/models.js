// Expressive procedural 3D characters, outfits, animals, guns, and props for Oma Chi Shooter 3D
import * as THREE from '../lib/three.module.js';
import { CHARACTER_NAMES } from './constants.js';
import {
  getFaceTextures,
  getCustomOmaFace,
  getProceduralTextures,
  createNameTagSprite,
  createSpeechBubbleSprite,
  createHpBarSprite,
  onCustomFaceChange,
  withTextureRepeat
} from './textures.js';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function enableShadows(root, cast = true, receive = true) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = cast;
      obj.receiveShadow = receive;
    }
  });
  return root;
}

function clearGroup(grp) {
  while (grp.children.length > 0) {
    grp.remove(grp.children[0]);
  }
}

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1.0,
    map: opts.map ?? null,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1.0,
    side: opts.side ?? THREE.FrontSide
  });
}

// Procedural striped texture for Swim Suit outfit
let swimSuitTexCache = null;
function getSwimSuitTexture() {
  if (swimSuitTexCache) return swimSuitTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const stripes = 8;
  const h = 128 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#06b6d4' : '#fb7185';
    ctx.fillRect(0, i * h, 128, h);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(0, i * h, 128, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  swimSuitTexCache = tex;
  return tex;
}

// Procedural floatie donut stripes texture
let floatieTexCache = null;
function getFloatieTexture() {
  if (floatieTexCache) return floatieTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const segs = 8;
  const w = 256 / segs;
  for (let i = 0; i < segs; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#ec4899';
    ctx.fillRect(i * w, 0, w, 64);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(i * w, 0, 4, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  floatieTexCache = tex;
  return tex;
}

// Procedural caution stripe texture for Explosion Gun
let cautionTexCache = null;
function getCautionTexture() {
  if (cautionTexCache) return cautionTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#18181b';
  for (let x = -128; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 16, 0);
    ctx.lineTo(x - 112, 128);
    ctx.lineTo(x - 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  cautionTexCache = tex;
  return tex;
}

// Procedural carnival stripes for Confetti Gun
let carnivalTexCache = null;
function getCarnivalTexture() {
  if (carnivalTexCache) return carnivalTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const cols = ['#ec4899', '#fef08a', '#f472b6', '#ffffff'];
  const sw = 128 / 8;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(i * sw, 0, sw, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  carnivalTexCache = tex;
  return tex;
}

// Procedural soft radial red glow sprite/plane texture for Level 100 aura
let redAuraTexCache = null;
function getRedAuraTexture() {
  if (redAuraTexCache) return redAuraTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255, 25, 45, 0.9)');
  grad.addColorStop(0.5, 'rgba(220, 15, 35, 0.45)');
  grad.addColorStop(0.85, 'rgba(180, 0, 20, 0.15)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  redAuraTexCache = tex;
  return tex;
}

// Procedural golden sparkle puddle texture for dog peeing animation
let puddleTexCache = null;
function getGoldenPuddleTexture() {
  if (puddleTexCache) return puddleTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 58);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
  grad.addColorStop(0.6, 'rgba(250, 204, 21, 0.72)');
  grad.addColorStop(1, 'rgba(234, 179, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  puddleTexCache = tex;
  return tex;
}

// Procedural engraved R.I.P. texture for tombstones
let ripTexCache = null;
function getRipTexture() {
  if (ripTexCache) return ripTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#6c727a';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#3f444c';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 228);

  ctx.fillStyle = '#2c3038';
  ctx.font = '900 68px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('R.I.P.', 128, 92);

  ctx.strokeStyle = '#363b43';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 142);
  ctx.lineTo(192, 142);
  ctx.moveTo(86, 174);
  ctx.lineTo(170, 174);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  ripTexCache = tex;
  return tex;
}

// Procedural blue-and-white striped canvas texture for beach loungers
let beachStripeTexCache = null;
function getBeachStripeTexture() {
  if (beachStripeTexCache) return beachStripeTexCache;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#0284c7' : '#f8fafc';
    ctx.fillRect(i * sw, 0, sw, 256);
    // Subtle woven canvas highlight seam
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(14,116,144,0.08)';
    ctx.fillRect(i * sw, 0, 3, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  beachStripeTexCache = tex;
  return tex;
}

// Procedural trampoline mat texture with glowing cyan/yellow upward chevrons
let trampolineMatTexCache = null;
function getTrampolineMatTexture() {
  if (trampolineMatTexCache) return trampolineMatTexCache;
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const cx = S * 0.5;
  const cy = S * 0.5;

  // Dark elastic woven jump mat
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 2;
  for (let i = 0; i < S; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, S);
    ctx.moveTo(0, i);
    ctx.lineTo(S, i);
    ctx.stroke();
  }

  // Outer glowing cyan ring
  ctx.save();
  ctx.shadowColor = '#22d3ee';
  ctx.shadowBlur = 18;
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.41, 0, Math.PI * 2);
  ctx.stroke();

  // Inner glowing neon yellow ring
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 16;
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.27, 0, Math.PI * 2);
  ctx.stroke();

  // Center stacked upward neon chevrons (jump arrows!)
  const drawChevron = (yCenter, width, color) => {
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - width, yCenter + 26);
    ctx.lineTo(cx, yCenter - 22);
    ctx.lineTo(cx + width, yCenter + 26);
    ctx.stroke();
  };
  drawChevron(cy - 36, 72, '#fde047');
  drawChevron(cy + 14, 72, '#22d3ee');
  drawChevron(cy + 64, 58, '#fde047');
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  trampolineMatTexCache = tex;
  return tex;
}

// Procedural bright red "BOOM!" explosive barrel wrap texture
let explosiveBarrelTexCache = null;
function getExplosiveBarrelTexture() {
  if (explosiveBarrelTexCache) return explosiveBarrelTexCache;
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Crimson hazard red steel drum body
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#b91c1c');
  grad.addColorStop(0.5, '#ef4444');
  grad.addColorStop(1, '#991b1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Top & bottom yellow-black caution stripe bands
  const drawCautionStrip = (y0, stripH) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y0, W, stripH);
    ctx.clip();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, y0, W, stripH);
    ctx.fillStyle = '#18181b';
    for (let x = -stripH; x < W + stripH; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x + 16, y0);
      ctx.lineTo(x - 10, y0 + stripH);
      ctx.lineTo(x - 26, y0 + stripH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };
  drawCautionStrip(24, 28);
  drawCautionStrip(H - 52, 28);

  // Central golden-yellow BOOM! warning band
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, 74, W, 108);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 72, W, 6);
  ctx.fillRect(0, 178, W, 6);

  // Repeat bold "BOOM!" labels twice around cylinder so it reads from every side
  ctx.font = '900 58px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const cx of [128, 384]) {
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#18181b';
    ctx.strokeText('BOOM!', cx, 129);
    ctx.fillStyle = '#dc2626';
    ctx.fillText('BOOM!', cx, 129);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  explosiveBarrelTexCache = tex;
  return tex;
}

// Procedural gleaming golden coin face with raised 5-point star decal
let coinFaceTexCache = null;
function getCoinFaceTexture() {
  if (coinFaceTexCache) return coinFaceTexCache;
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const cx = S * 0.5;
  const cy = S * 0.5;

  const grad = ctx.createRadialGradient(cx - 28, cy - 28, 12, cx, cy, S * 0.5);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.55, '#facc15');
  grad.addColorStop(1, '#ca8a04');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Inner embossed ring
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.40, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.36, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp 5-pointed star in center
  ctx.beginPath();
  const outerR = S * 0.27;
  const innerR = S * 0.115;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI * 0.5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = '#fef9c3';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#a16207';
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  coinFaceTexCache = tex;
  return tex;
}

// Procedural neon musical note sprite texture cache for Distraction Radio
const musicNoteTexCache = new Map();
function getMusicNoteTexture(symbol = '♪', color = '#22d3ee') {
  const key = `${symbol}_${color}`;
  if (musicNoteTexCache.has(key)) return musicNoteTexCache.get(key);
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  ctx.font = '900 84px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#0f172a';
  ctx.strokeText(symbol, S * 0.5, S * 0.54);
  ctx.fillStyle = color;
  ctx.fillText(symbol, S * 0.5, S * 0.54);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  musicNoteTexCache.set(key, tex);
  return tex;
}

// Reusable soft radial glow sprite texture cache (sun, moon, lamps, coins, sparks)
const softGlowTexCache = new Map();
function getSoftGlowTexture(hexColor = '#fde047') {
  if (softGlowTexCache.has(hexColor)) return softGlowTexCache.get(hexColor);
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(S * 0.5, S * 0.5, 4, S * 0.5, S * 0.5, S * 0.5);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, hexColor);
  grad.addColorStop(0.65, hexColor + '55');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  softGlowTexCache.set(hexColor, tex);
  return tex;
}

// Procedural luminous cratered Moon texture (silvery-pale or blood-red in horrorMode)
const moonTexCache = new Map();
function getMoonTexture(bloodRed = false) {
  const key = bloodRed ? 'blood' : 'silver';
  if (moonTexCache.has(key)) return moonTexCache.get(key);
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(S * 0.42, S * 0.38, 12, S * 0.5, S * 0.5, S * 0.58);
  if (bloodRed) {
    grad.addColorStop(0, '#fecaca');
    grad.addColorStop(0.45, '#ef4444');
    grad.addColorStop(1, '#7f1d1d');
  } else {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#e2e8f0');
    grad.addColorStop(1, '#94a3b8');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  const craters = [
    [76, 82, 26], [164, 72, 20], [134, 150, 32],
    [68, 174, 18], [196, 160, 22], [116, 62, 14], [180, 208, 16]
  ];
  for (const [cx, cy, cr] of craters) {
    ctx.fillStyle = bloodRed ? 'rgba(69, 10, 10, 0.34)' : 'rgba(71, 85, 105, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = bloodRed ? 'rgba(254, 202, 202, 0.22)' : 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 2, cr * 0.85, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  moonTexCache.set(key, tex);
  return tex;
}

// Procedural retro TV glowing colorful screen texture
let tvScreenTexCache = null;
function getTvScreenTexture() {
  if (tvScreenTexCache) return tvScreenTexCache;
  const W = 256;
  const H = 160;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Vibrant retro color test bars & cartoon waves
  const bars = ['#38bdf8', '#facc15', '#4ade80', '#f472b6', '#a855f7', '#fb923c', '#22d3ee'];
  const bw = W / bars.length;
  bars.forEach((col, idx) => {
    ctx.fillStyle = col;
    ctx.fillRect(idx * bw, 0, bw + 1, H);
  });

  // Dark overlay band with playful "OMA CHI TV" graphic
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.fillRect(0, H * 0.30, W, H * 0.42);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OMA CHI TV', W * 0.5, H * 0.52);

  // Subtle CRT scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let y = 0; y < H; y += 4) {
    ctx.fillRect(0, y, W, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  tvScreenTexCache = tex;
  return tex;
}

// Procedural red-and-white gingham picnic cloth texture
let picnicClothTexCache = null;
function getPicnicClothTexture() {
  if (picnicClothTexCache) return picnicClothTexCache;
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, S, S);
  const cell = 32;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if ((r + c) % 2 === 0) {
        ctx.fillStyle = r % 2 === 0 ? '#ef4444' : 'rgba(239, 68, 68, 0.45)';
        ctx.fillRect(c * cell, r * cell, cell, cell);
      } else if (r % 2 === 0) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
        ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  picnicClothTexCache = tex;
  return tex;
}

// Procedural sci-fi banded gas giant planet texture for space_station sky
const spacePlanetTexCache = new Map();
function getSpacePlanetTexture(bloodRed = false) {
  const key = bloodRed ? 'blood' : 'cyber';
  if (spacePlanetTexCache.has(key)) return spacePlanetTexCache.get(key);
  const W = 256;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  if (bloodRed) {
    grad.addColorStop(0, '#450a0a');
    grad.addColorStop(0.25, '#991b1b');
    grad.addColorStop(0.5, '#ef4444');
    grad.addColorStop(0.75, '#7f1d1d');
    grad.addColorStop(1, '#290606');
  } else {
    grad.addColorStop(0, '#1e1b4b');
    grad.addColorStop(0.2, '#312e81');
    grad.addColorStop(0.42, '#0891b2');
    grad.addColorStop(0.58, '#38bdf8');
    grad.addColorStop(0.78, '#6d28d9');
    grad.addColorStop(1, '#1e1b4b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Swirling planetary cloud bands
  const bandColors = bloodRed
    ? ['rgba(254,202,202,0.22)', 'rgba(220,38,38,0.34)', 'rgba(69,10,10,0.35)']
    : ['rgba(165,243,252,0.28)', 'rgba(232,121,249,0.22)', 'rgba(15,23,42,0.28)'];
  for (let b = 0; b < 14; b++) {
    const yb = (b / 14) * H;
    ctx.strokeStyle = bandColors[b % bandColors.length];
    ctx.lineWidth = 4 + (b % 3) * 3;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 12) {
      const y = yb + Math.sin((x / W) * Math.PI * 4 + b * 1.1) * 3.5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Iconic giant storm oval
  ctx.fillStyle = bloodRed ? 'rgba(254,202,202,0.35)' : 'rgba(244,114,182,0.38)';
  ctx.beginPath();
  ctx.ellipse(W * 0.62, H * 0.56, 22, 10, -0.1, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  spacePlanetTexCache.set(key, tex);
  return tex;
}

// Procedural concentric planetary ring texture (maps cleanly onto THREE.RingGeometry default planar UVs)
const spaceRingTexCache = new Map();
function getSpaceRingTexture(bloodRed = false) {
  const key = bloodRed ? 'blood' : 'cyber';
  if (spaceRingTexCache.has(key)) return spaceRingTexCache.get(key);
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const cx = S * 0.5;
  const cy = S * 0.5;

  const rings = bloodRed
    ? [
        [72, 10, 'rgba(248, 113, 113, 0.55)'],
        [86, 14, 'rgba(254, 202, 202, 0.72)'],
        [104, 8, 'rgba(220, 38, 38, 0.45)'],
        [116, 11, 'rgba(252, 165, 165, 0.62)']
      ]
    : [
        [72, 10, 'rgba(56, 189, 248, 0.55)'],
        [86, 14, 'rgba(224, 242, 254, 0.78)'],
        [104, 8, 'rgba(232, 121, 249, 0.48)'],
        [116, 11, 'rgba(34, 211, 238, 0.65)']
      ];

  for (const [radius, lw, col] of rings) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  spaceRingTexCache.set(key, tex);
  return tex;
}

// Procedural retro-synthwave segmented glowing neon horizon sun/moon disc
let synthSunTexCache = null;
function getSynthwaveSunTexture() {
  if (synthSunTexCache) return synthSunTexCache;
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, S, S);

  const grad = ctx.createLinearGradient(0, 12, 0, S - 12);
  grad.addColorStop(0.0, '#fef08a');
  grad.addColorStop(0.32, '#fb923c');
  grad.addColorStop(0.66, '#ec4899');
  grad.addColorStop(1.0, '#a855f7');

  ctx.save();
  ctx.beginPath();
  ctx.arc(S * 0.5, S * 0.5, S * 0.46, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Retro synthwave horizontal neon scanline slits in lower half
  ctx.clearRect(0, 142, S, 5);
  ctx.clearRect(0, 162, S, 7);
  ctx.clearRect(0, 184, S, 9);
  ctx.clearRect(0, 208, S, 11);
  ctx.clearRect(0, 232, S, 13);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  synthSunTexCache = tex;
  return tex;
}

// ---------------------------------------------------------------------------
// Shared Articulated Multi-Limb 3D Ragdoll Physics Controller (Oma chi & Opa Ruud)
// ---------------------------------------------------------------------------

let dizzyStarGeoCache = null;
function getDizzyStarGeometry() {
  if (dizzyStarGeoCache) return dizzyStarGeoCache;
  const shape = new THREE.Shape();
  const points = 5;
  const outerR = 0.115;
  const innerR = 0.048;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI * 0.5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: false,
    curveSegments: 1
  });
  geo.center();
  dizzyStarGeoCache = geo;
  return geo;
}

function wrapAnglePi(a) {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

function clampVal(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function createRagdollController(characterParts) {
  const {
    group,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    nameTag,
    hpBar,
    spiderRig = null,
    spiderLegs = null,
    bodyCenterY = 0.95,
    headLocalY = 0.82,
    floorOffset: defaultFloorOffset = 0.36,
    defaultTagY = () => 2.28,
    onStart = null,
    onStop = null
  } = characterParts;

  // 3 cute cartoonish yellow 3D Dizzy Stars orbiting overhead when knocked out!
  const dizzyStarsGroup = new THREE.Group();
  dizzyStarsGroup.name = 'DizzyStars';
  dizzyStarsGroup.visible = false;
  group.add(dizzyStarsGroup);

  const starMat = makeMat(0xfef08a, {
    emissive: 0xfacc15,
    emissiveIntensity: 1.05,
    roughness: 0.18,
    metalness: 0.25
  });
  const starGeo = getDizzyStarGeometry();
  const dizzyStars = [];
  for (let i = 0; i < 3; i++) {
    const starMesh = new THREE.Mesh(starGeo, starMat);
    starMesh.castShadow = false;
    starMesh.receiveShadow = false;
    dizzyStarsGroup.add(starMesh);
    dizzyStars.push({
      mesh: starMesh,
      phase: (i / 3) * Math.PI * 2
    });
  }

  // Spring-damper helper for each articulated ragdoll joint DOF
  function makeJoint(min, max, stiffness = 20, damping = 4.2) {
    return { angle: 0, vel: 0, rest: 0, min, max, stiffness, damping };
  }

  const joints = {
    headX: makeJoint(-0.78, 0.85, 22, 4.2),
    headY: makeJoint(-0.62, 0.62, 18, 4.0),
    headZ: makeJoint(-0.68, 0.68, 20, 3.8),
    leftArmX: makeJoint(-2.75, 1.55, 14, 3.6),
    leftArmZ: makeJoint(-0.22, 2.35, 14, 3.6),
    rightArmX: makeJoint(-2.75, 1.55, 14, 3.6),
    rightArmZ: makeJoint(-2.35, 0.22, 14, 3.6),
    leftElbowX: makeJoint(-2.25, 0.15, 16, 4.0),
    rightElbowX: makeJoint(-2.25, 0.15, 16, 4.0),
    leftLegX: makeJoint(-1.75, 1.40, 15, 3.8),
    leftLegZ: makeJoint(-0.18, 1.05, 15, 3.8),
    rightLegX: makeJoint(-1.75, 1.40, 15, 3.8),
    rightLegZ: makeJoint(-1.05, 0.18, 15, 3.8),
    leftKneeX: makeJoint(-0.12, 2.25, 17, 4.2),
    rightKneeX: makeJoint(-0.12, 2.25, 17, 4.2)
  };
  const jointList = Object.values(joints);

  // Reusable scratch math objects (zero per-frame allocations)
  const vel = new THREE.Vector3();
  const prevVel = new THREE.Vector3();
  const angVel = new THREE.Vector3();
  const velBeforeWall = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpInvQuat = new THREE.Quaternion();
  const tmpHeadWorld = new THREE.Vector3();
  const tmpStarWorld = new THREE.Vector3();
  const tmpTagWorld = new THREE.Vector3();

  let active = false;
  let gravity = 19.5;
  let bounciness = 0.44;
  let spiderTwitch = false;
  let floorOffset = defaultFloorOffset;
  let collisionRadius = 0.42;
  let appliedLift = 0;
  let grounded = false;
  let elapsed = 0;
  let starTime = 0;
  let bounceCount = 0;
  let bounceEventCooldown = 0;
  let lastSupportY = 0;
  let rollSettleBias = 0;
  let tickedThisFrame = false;
  let randSeed = 1337;

  function nextRand() {
    randSeed = (Math.imul(randSeed, 1664525) + 1013904223) >>> 0;
    return randSeed / 4294967296;
  }

  function hideAttachedVisionCones(explicitCone = null) {
    if (explicitCone) {
      explicitCone.visible = false;
    }
    for (const child of group.children) {
      if (!child || child === bodyPivot || child === nameTag || child === hpBar || child === dizzyStarsGroup) {
        continue;
      }
      const nameStr = String(child.name || '').toLowerCase();
      if (
        nameStr.includes('vision') ||
        child.userData?.isVisionCone ||
        (child.isMesh && child.geometry?.type === 'ShapeGeometry' && child.material?.transparent)
      ) {
        child.visible = false;
      }
    }
  }

  function pickComicalRestPose() {
    // Hilarious asymmetric splayed knocked-out rest angles!
    const flip = nextRand() > 0.5 ? 1 : -1;
    joints.headX.rest = (nextRand() - 0.5) * 0.45;
    joints.headY.rest = flip * (0.25 + nextRand() * 0.25);
    joints.headZ.rest = flip * (0.30 + nextRand() * 0.24);

    joints.leftArmX.rest = flip > 0 ? -(1.45 + nextRand() * 0.85) : -(0.25 + nextRand() * 0.55);
    joints.leftArmZ.rest = 0.65 + nextRand() * 0.95;
    joints.rightArmX.rest = flip < 0 ? -(1.45 + nextRand() * 0.85) : -(0.20 + nextRand() * 0.60);
    joints.rightArmZ.rest = -(0.65 + nextRand() * 0.95);

    joints.leftElbowX.rest = -(0.35 + nextRand() * 0.95);
    joints.rightElbowX.rest = -(0.35 + nextRand() * 0.95);

    joints.leftLegX.rest = flip > 0 ? -(0.35 + nextRand() * 0.45) : (0.12 + nextRand() * 0.25);
    joints.leftLegZ.rest = 0.18 + nextRand() * 0.38;
    joints.rightLegX.rest = flip < 0 ? -(0.35 + nextRand() * 0.45) : (0.10 + nextRand() * 0.28);
    joints.rightLegZ.rest = -(0.18 + nextRand() * 0.38);

    joints.leftKneeX.rest = flip > 0 ? (0.65 + nextRand() * 0.95) : (0.15 + nextRand() * 0.35);
    joints.rightKneeX.rest = flip < 0 ? (0.65 + nextRand() * 0.95) : (0.15 + nextRand() * 0.35);
    rollSettleBias = (nextRand() - 0.5) * 0.16;
  }

  function injectImpactJolt(strength = 5.0) {
    const mag = clampVal(strength, 1.0, 22.0);
    const k = mag * 1.45;
    joints.headX.vel += (nextRand() - 0.42) * k * 1.4;
    joints.headY.vel += (nextRand() - 0.5) * k * 1.1;
    joints.headZ.vel += (nextRand() - 0.5) * k * 1.4;

    joints.leftArmX.vel += (nextRand() - 0.55) * k * 2.1;
    joints.leftArmZ.vel += (0.2 + nextRand() * 0.85) * k * 1.7;
    joints.rightArmX.vel += (nextRand() - 0.55) * k * 2.1;
    joints.rightArmZ.vel -= (0.2 + nextRand() * 0.85) * k * 1.7;

    joints.leftElbowX.vel -= (0.25 + nextRand() * 0.85) * k * 1.9;
    joints.rightElbowX.vel -= (0.25 + nextRand() * 0.85) * k * 1.9;

    joints.leftLegX.vel += (nextRand() - 0.5) * k * 1.7;
    joints.leftLegZ.vel += (0.15 + nextRand() * 0.65) * k * 1.2;
    joints.rightLegX.vel += (nextRand() - 0.5) * k * 1.7;
    joints.rightLegZ.vel -= (0.15 + nextRand() * 0.65) * k * 1.2;

    joints.leftKneeX.vel += (0.25 + nextRand() * 0.85) * k * 1.8;
    joints.rightKneeX.vel += (0.25 + nextRand() * 0.85) * k * 1.8;
  }

  function applyJointsToSkeleton() {
    headGroup.rotation.set(joints.headX.angle, joints.headY.angle, joints.headZ.angle);

    leftArm.rotation.set(joints.leftArmX.angle, 0, joints.leftArmZ.angle);
    rightArm.rotation.set(joints.rightArmX.angle, 0, joints.rightArmZ.angle);
    if (leftArm.userData.elbowPivot) {
      leftArm.userData.elbowPivot.rotation.set(joints.leftElbowX.angle, 0, 0);
    }
    if (rightArm.userData.elbowPivot) {
      rightArm.userData.elbowPivot.rotation.set(joints.rightElbowX.angle, 0, 0);
    }

    leftLeg.rotation.set(joints.leftLegX.angle, 0, joints.leftLegZ.angle);
    rightLeg.rotation.set(joints.rightLegX.angle, 0, joints.rightLegZ.angle);
    if (leftLeg.userData.kneePivot) {
      leftLeg.userData.kneePivot.rotation.set(joints.leftKneeX.angle, 0, 0);
    }
    if (rightLeg.userData.kneePivot) {
      rightLeg.userData.kneePivot.rotation.set(joints.rightKneeX.angle, 0, 0);
    }
  }

  function updateSpiderRagdollLegs(t) {
    if (!spiderRig || !spiderRig.visible || !spiderLegs || spiderLegs.length === 0) return;

    const airEnergy = grounded ? Math.max(0, 1.0 - elapsed * 0.25) : 1.0;
    const speedNorm = clampVal(vel.length() / 6.0, 0, 1.4);
    const twitchFactor = spiderTwitch ? 0.28 : (grounded ? Math.max(0, 0.22 - elapsed * 0.04) : 0.35);

    for (const leg of spiderLegs) {
      if (!grounded || speedNorm > 0.45) {
        // Dramatic frantic kicking & curling in midair!
        const kickRate = 18.0 + speedNorm * 8.0;
        const s = Math.sin(t * kickRate + leg.phase * 1.4);
        const c = Math.cos(t * (kickRate * 0.85) + leg.phase);
        leg.hipPivot.rotation.y = leg.baseYaw + s * 0.58;
        leg.femurPivot.rotation.z = 0.78 + c * 0.62;
        leg.kneePivot.rotation.z = -1.65 - Math.abs(s) * 0.72;
      } else {
        // Sprawled dead-bug curl on landing with occasional creepy spider twitches!
        const deadCurl = 0.92 + (leg.index % 2) * 0.22;
        const twitch = Math.sin(t * (14.0 + leg.index * 3.7) + leg.phase * 2.1) *
          Math.pow(Math.max(0, Math.sin(t * 2.8 + leg.index)), 4) * twitchFactor;
        const settleMix = clampVal(1.0 - airEnergy * 0.5, 0.5, 1.0);
        leg.hipPivot.rotation.y = leg.baseYaw + (leg.side * (leg.index - 1.5) * 0.14) + twitch * 0.4;
        leg.femurPivot.rotation.z = deadCurl * settleMix + twitch;
        leg.kneePivot.rotation.z = -2.38 - (leg.index % 2) * 0.18 + twitch * 1.4;
      }
    }
  }

  function updateOverheadVisuals(dt) {
    starTime += dt;
    tmpQuat.setFromEuler(group.rotation);
    tmpInvQuat.copy(tmpQuat).invert();

    // Compute world-space offset of character's head relative to group center
    tmpHeadWorld.set(0, headLocalY, 0).applyQuaternion(tmpQuat);

    // 3 cartoon yellow 3D Dizzy Stars orbiting cleanly in world-horizontal plane above the head!
    const starsY = Math.max(0.68, tmpHeadWorld.y + 0.50);
    tmpStarWorld.set(tmpHeadWorld.x * 0.70, starsY, tmpHeadWorld.z * 0.70);
    dizzyStarsGroup.position.copy(tmpStarWorld).applyQuaternion(tmpInvQuat);
    dizzyStarsGroup.quaternion.copy(tmpInvQuat);

    const orbitR = 0.38;
    for (const s of dizzyStars) {
      const a = starTime * 3.9 + s.phase;
      s.mesh.position.set(
        Math.cos(a) * orbitR,
        Math.sin(starTime * 6.4 + s.phase * 2.0) * 0.055,
        Math.sin(a) * orbitR
      );
      s.mesh.rotation.set(
        Math.sin(starTime * 3.1 + s.phase) * 0.35,
        starTime * 4.8 + s.phase,
        Math.cos(starTime * 2.7 + s.phase) * 0.30
      );
    }

    // Keep floating 'Oma chi' / 'Opa Ruud' name tag crisp, upright & cleanly above body/stars!
    if (nameTag) {
      const tagY = Math.max(1.22, tmpHeadWorld.y + 0.98) + Math.sin(starTime * 2.4) * 0.025;
      tmpTagWorld.set(tmpHeadWorld.x * 0.35, tagY, tmpHeadWorld.z * 0.35);
      nameTag.position.copy(tmpTagWorld).applyQuaternion(tmpInvQuat);
    }
  }

  function startRagdoll(impulseVec = null, spinVec = null, options = {}) {
    // Seed PRNG lightly from current world position & impulse so every launch looks unique
    randSeed = (
      Math.floor((group.position.x * 193 + group.position.z * 389 + performance.now?.() || 1) * 100) ^
      0x5a17f3
    ) >>> 0;
    if (randSeed === 0) randSeed = 1337;

    // Immediately cancel sitting / lying / enraged spider poses
    if (typeof onStart === 'function') {
      onStart();
    }

    // Hide HP bar & any vision cone attached to the character
    if (hpBar) {
      hpBar.visible = false;
    }
    hideAttachedVisionCones(options.visionCone || null);

    // Shift origin cleanly to center of mass on first activation (no vertical pop!)
    if (!active) {
      appliedLift = bodyCenterY;
      group.position.y += appliedLift;
      bodyPivot.position.set(0, -appliedLift, 0);
      bodyPivot.rotation.set(0, 0, 0);
      lastSupportY = Math.max(0, group.position.y - appliedLift);
    }

    gravity = Number.isFinite(options.gravity) ? options.gravity : 19.5;
    bounciness = Number.isFinite(options.bounciness) ? options.bounciness : 0.44;
    spiderTwitch = Boolean(options.spiderTwitch ?? options.spiderTwich ?? false);
    floorOffset = Number.isFinite(options.floorOffset) ? options.floorOffset : defaultFloorOffset;
    collisionRadius = Number.isFinite(options.radius) ? options.radius : 0.42;

    if (impulseVec) {
      vel.set(
        Number(impulseVec.x) || 0,
        Number(impulseVec.y) || 0,
        Number(impulseVec.z) || 0
      );
    } else {
      vel.set(0, 4.8, -5.5);
    }
    prevVel.copy(vel);

    if (spinVec) {
      angVel.set(
        Number(spinVec.x) || 0,
        Number(spinVec.y) || 0,
        Number(spinVec.z) || 0
      );
    } else {
      const pitchSign = vel.z >= 0 ? 1 : -1;
      angVel.set(
        pitchSign * (5.5 + nextRand() * 4.5),
        (nextRand() - 0.5) * 8.0,
        (nextRand() - 0.5) * 7.5
      );
    }

    active = true;
    grounded = false;
    elapsed = 0;
    bounceCount = 0;
    bounceEventCooldown = 0;
    tickedThisFrame = true;

    // Seed current joint angles from live skeleton so transition is seamless
    joints.headX.angle = clampVal(headGroup.rotation.x, joints.headX.min, joints.headX.max);
    joints.headY.angle = clampVal(headGroup.rotation.y, joints.headY.min, joints.headY.max);
    joints.headZ.angle = clampVal(headGroup.rotation.z, joints.headZ.min, joints.headZ.max);
    joints.leftArmX.angle = clampVal(leftArm.rotation.x, joints.leftArmX.min, joints.leftArmX.max);
    joints.leftArmZ.angle = clampVal(leftArm.rotation.z, joints.leftArmZ.min, joints.leftArmZ.max);
    joints.rightArmX.angle = clampVal(rightArm.rotation.x, joints.rightArmX.min, joints.rightArmX.max);
    joints.rightArmZ.angle = clampVal(rightArm.rotation.z, joints.rightArmZ.min, joints.rightArmZ.max);
    joints.leftElbowX.angle = clampVal(leftArm.userData.elbowPivot?.rotation.x || 0, joints.leftElbowX.min, joints.leftElbowX.max);
    joints.rightElbowX.angle = clampVal(rightArm.userData.elbowPivot?.rotation.x || 0, joints.rightElbowX.min, joints.rightElbowX.max);
    joints.leftLegX.angle = clampVal(leftLeg.rotation.x, joints.leftLegX.min, joints.leftLegX.max);
    joints.leftLegZ.angle = clampVal(leftLeg.rotation.z, joints.leftLegZ.min, joints.leftLegZ.max);
    joints.rightLegX.angle = clampVal(rightLeg.rotation.x, joints.rightLegX.min, joints.rightLegX.max);
    joints.rightLegZ.angle = clampVal(rightLeg.rotation.z, joints.rightLegZ.min, joints.rightLegZ.max);
    joints.leftKneeX.angle = clampVal(leftLeg.userData.kneePivot?.rotation.x || 0, joints.leftKneeX.min, joints.leftKneeX.max);
    joints.rightKneeX.angle = clampVal(rightLeg.userData.kneePivot?.rotation.x || 0, joints.rightKneeX.min, joints.rightKneeX.max);

    pickComicalRestPose();
    injectImpactJolt(Math.max(4.5, vel.length() * 0.85));
    applyJointsToSkeleton();

    dizzyStarsGroup.visible = true;
    updateOverheadVisuals(0);
  }

  function stepPhysics(stepDt, worldCallbacks) {
    elapsed += stepDt;
    if (bounceEventCooldown > 0) bounceEventCooldown = Math.max(0, bounceEventCooldown - stepDt);

    prevVel.copy(vel);

    // 1. Gravity & gentle air drag
    vel.y -= gravity * stepDt;
    const airDrag = Math.exp(-0.28 * stepDt);
    vel.x *= airDrag;
    vel.z *= airDrag;

    // 2. Integrate linear position
    group.position.x += vel.x * stepDt;
    group.position.y += vel.y * stepDt;
    group.position.z += vel.z * stepDt;

    // 3. Optional wall bounce callback
    if (typeof worldCallbacks.resolveWallBounce === 'function') {
      velBeforeWall.copy(vel);
      worldCallbacks.resolveWallBounce(group.position, vel, collisionRadius);
      const wallDv = vel.distanceTo(velBeforeWall);
      if (wallDv > 1.6) {
        angVel.y += (nextRand() - 0.5) * wallDv * 1.4;
        angVel.x += (nextRand() - 0.5) * wallDv * 1.1;
        angVel.z += (nextRand() - 0.5) * wallDv * 1.1;
        injectImpactJolt(wallDv * 0.85);
        if (bounceEventCooldown <= 0 && typeof worldCallbacks.onBounce === 'function') {
          bounceEventCooldown = 0.08;
          worldCallbacks.onBounce(wallDv, group.position.clone());
        }
      }
    }

    // 4. Floor / platform / stairs support collision
    let supportY = 0;
    if (typeof worldCallbacks.getSupportHeight === 'function') {
      const queried = worldCallbacks.getSupportHeight(group.position.x, group.position.z, group.position.y);
      if (Number.isFinite(queried)) supportY = queried;
    }
    lastSupportY = supportY;
    const minY = supportY + floorOffset;

    if (group.position.y <= minY) {
      const impactSpeed = -vel.y;
      group.position.y = minY;

      if (impactSpeed > 1.35) {
        // Bouncy ragdoll slap & tumble!
        vel.y = impactSpeed * bounciness;
        vel.x *= 0.78;
        vel.z *= 0.78;
        bounceCount++;
        grounded = false;

        // Tumbling torque from horizontal travel & bounce impulse (awesome down stairs!)
        const horizSpeed = Math.hypot(vel.x, vel.z);
        angVel.x += (vel.z >= 0 ? 1 : -1) * Math.min(8.5, horizSpeed * 0.85 + impactSpeed * 0.45) * 0.55;
        angVel.z += (vel.x >= 0 ? -1 : 1) * Math.min(7.5, horizSpeed * 0.65 + impactSpeed * 0.35) * 0.45;
        angVel.y += (nextRand() - 0.5) * Math.min(8.0, impactSpeed * 0.9);

        injectImpactJolt(impactSpeed);

        if (bounceEventCooldown <= 0 && typeof worldCallbacks.onBounce === 'function') {
          bounceEventCooldown = 0.06;
          worldCallbacks.onBounce(impactSpeed, group.position.clone());
        }
      } else {
        // Low vertical impact: grounded sliding & smooth settling
        vel.y = 0;
        grounded = true;
        const slideDamp = Math.exp(-4.8 * stepDt);
        vel.x *= slideDamp;
        vel.z *= slideDamp;

        // Gentle tumbling roll while sliding fast along the ground
        const horizSpeed = Math.hypot(vel.x, vel.z);
        if (horizSpeed > 0.6) {
          angVel.y += (nextRand() - 0.5) * horizSpeed * 0.4 * stepDt;
        }
      }
    } else if (group.position.y > minY + 0.04) {
      grounded = false;
    }

    // 5. Angular integration & smooth flat back/belly settling
    group.rotation.x += angVel.x * stepDt;
    group.rotation.y += angVel.y * stepDt;
    group.rotation.z += angVel.z * stepDt;

    if (!grounded) {
      const airSpinDamp = Math.exp(-0.55 * stepDt);
      angVel.multiplyScalar(airSpinDamp);
    } else {
      // Smoothly settle flat onto her back (-PI/2) or belly (+PI/2) once vertical speed settles!
      const rx = wrapAnglePi(group.rotation.x);
      const rz = wrapAnglePi(group.rotation.z);
      const targetRx = rx >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      const errX = wrapAnglePi(targetRx - rx);
      const errZ = wrapAnglePi(rollSettleBias - rz);

      angVel.x += errX * 28.0 * stepDt;
      angVel.z += errZ * 24.0 * stepDt;

      const groundSpinDamp = Math.exp(-7.2 * stepDt);
      angVel.x *= groundSpinDamp;
      angVel.y *= Math.exp(-5.4 * stepDt);
      angVel.z *= groundSpinDamp;

      group.rotation.x = wrapAnglePi(group.rotation.x);
      group.rotation.z = wrapAnglePi(group.rotation.z);

      // Snap tiny resting micro-drift to zero once settled
      if (vel.lengthSq() < 0.006 && angVel.lengthSq() < 0.015 && Math.abs(errX) < 0.03) {
        vel.set(0, 0, 0);
        angVel.set(0, 0, 0);
        group.rotation.x = targetRx;
      }
    }

    // 6. Floppy Multi-Limb Spring-Damper Physics (acceleration & angular inertia drive whip!)
    const accelX = (vel.x - prevVel.x) / stepDt;
    const accelY = (vel.y - prevVel.y) / stepDt;
    const accelZ = (vel.z - prevVel.z) / stepDt;
    const spinEnergy = angVel.length();

    // Inject inertial whip from acceleration spikes & midair tumbling spin
    const inertiaScale = grounded ? 0.14 : 0.42;
    const spinKick = grounded ? 0.25 : 1.15;

    joints.headX.vel += (-accelZ * 0.06 + angVel.x * 0.45) * inertiaScale * stepDt * 24;
    joints.headZ.vel += (accelX * 0.06 - angVel.z * 0.45) * inertiaScale * stepDt * 24;
    joints.headY.vel += (-angVel.y * 0.40) * inertiaScale * stepDt * 20;

    if (!grounded && spinEnergy > 0.6) {
      // Wild flailing limbs in midair!
      const flailWave = Math.sin(elapsed * 14.0);
      const flailCos = Math.cos(elapsed * 12.5);
      joints.leftArmX.vel += (flailWave * spinEnergy * 1.4 - accelY * 0.04) * spinKick * stepDt * 10;
      joints.rightArmX.vel += (-flailWave * spinEnergy * 1.4 - accelY * 0.04) * spinKick * stepDt * 10;
      joints.leftArmZ.vel += (0.8 + flailCos * 0.6) * spinEnergy * spinKick * stepDt * 8;
      joints.rightArmZ.vel -= (0.8 - flailCos * 0.6) * spinEnergy * spinKick * stepDt * 8;
      joints.leftElbowX.vel += (flailCos * spinEnergy * 1.2) * spinKick * stepDt * 10;
      joints.rightElbowX.vel += (-flailCos * spinEnergy * 1.2) * spinKick * stepDt * 10;
      joints.leftLegX.vel += (-flailCos * spinEnergy * 1.25) * spinKick * stepDt * 9;
      joints.rightLegX.vel += (flailCos * spinEnergy * 1.25) * spinKick * stepDt * 9;
      joints.leftKneeX.vel += (0.5 + flailWave * 0.7) * spinEnergy * spinKick * stepDt * 9;
      joints.rightKneeX.vel += (0.5 - flailWave * 0.7) * spinEnergy * spinKick * stepDt * 9;
    }

    const stiffnessMult = grounded ? 1.15 : 0.28;
    const dampingMult = grounded ? 1.45 : 0.42;

    for (const j of jointList) {
      const springForce = (j.rest - j.angle) * j.stiffness * stiffnessMult;
      const dampForce = -j.vel * j.damping * dampingMult;
      j.vel += (springForce + dampForce) * stepDt;
      j.angle += j.vel * stepDt;

      // Soft joint limit bounce
      if (j.angle < j.min) {
        j.angle = j.min;
        if (j.vel < 0) j.vel *= -0.32;
      } else if (j.angle > j.max) {
        j.angle = j.max;
        if (j.vel > 0) j.vel *= -0.32;
      }
    }
  }

  function updateRagdoll(dt = 0.016, worldCallbacks = {}) {
    if (!active) return;
    const totalDt = clampVal(Number(dt) || 0.016, 0.001, 0.08);
    const substeps = totalDt > 0.024 ? 2 : 1;
    const stepDt = totalDt / substeps;

    for (let s = 0; s < substeps; s++) {
      stepPhysics(stepDt, worldCallbacks || {});
    }

    applyJointsToSkeleton();
    updateSpiderRagdollLegs(elapsed);
    updateOverheadVisuals(totalDt);
    tickedThisFrame = true;
  }

  function tickOverlay(dt = 0.016) {
    if (!active) return;
    if (tickedThisFrame) {
      tickedThisFrame = false;
      return;
    }
    const safeDt = clampVal(Number(dt) || 0.016, 0.001, 0.08);
    elapsed += safeDt;
    updateSpiderRagdollLegs(elapsed);
    updateOverheadVisuals(safeDt);
  }

  function isRagdoll() {
    return active;
  }

  function stopRagdoll() {
    if (!active) {
      dizzyStarsGroup.visible = false;
      return;
    }
    active = false;
    grounded = false;
    dizzyStarsGroup.visible = false;

    if (appliedLift !== 0) {
      group.position.y = Math.max(lastSupportY, group.position.y - appliedLift);
      appliedLift = 0;
    }

    const keepYaw = group.rotation.y;
    group.rotation.set(0, keepYaw, 0);
    bodyPivot.position.set(0, 0, 0);
    bodyPivot.rotation.set(0, 0, 0);

    vel.set(0, 0, 0);
    angVel.set(0, 0, 0);

    for (const j of jointList) {
      j.angle = 0;
      j.vel = 0;
      j.rest = 0;
    }
    applyJointsToSkeleton();

    if (nameTag) {
      const ty = typeof defaultTagY === 'function' ? defaultTagY() : defaultTagY;
      nameTag.position.set(0, ty, 0);
    }

    if (typeof onStop === 'function') {
      onStop();
    }
  }

  return {
    dizzyStarsGroup,
    startRagdoll,
    updateRagdoll,
    isRagdoll,
    stopRagdoll,
    tickOverlay
  };
}

// ---------------------------------------------------------------------------
// 1. OMA CHI CHARACTER MODEL (All 6 outfits + Spider Rig + Creepy + Slime + Bed + Ragdoll)
// ---------------------------------------------------------------------------

export function createOmaChi(options = {}) {
  const {
    outfitId: initialOutfit = 'default',
    spiderMode: initialSpider = false,
    creepy: initialCreepy = false,
    redLights: initialRedLights = false,
    lyingInBed: initialLying = false,
    sitting: initialSitting = false,
    enragedSpider: initialEnragedSpider = false,
    useCustomFace: initialCustomFace = false
  } = options;

  const faces = getFaceTextures();
  const proc = getProceduralTextures();

  const group = new THREE.Group();
  group.name = 'OmaChi';

  // Body pivot allows lying down, sitting, spider hover elevation, and menacing forward tilt
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Full-body Mystery Clone disguise (Level 40): 100% identical to Clone decoys!
  const cloneDisguise = createCloneDisguiseRig();
  cloneDisguise.group.visible = false;
  group.add(cloneDisguise.group);

  // Full-body Gele Mannetje disguise (Level 47): 100% identical to Gele Mannetje decoys — hides human body completely!
  const geleDisguiseGroup = new THREE.Group();
  geleDisguiseGroup.visible = false;
  const geleYellowMat = makeMat(0xfacc15, { emissive: 0xca8a04, emissiveIntensity: 0.22, roughness: 0.22 });
  const geleWhiteMat = makeMat(0xffffff, { roughness: 0.3 });
  const geleEyeMat = makeMat(0x09090b, { roughness: 0.1 });
  const geleBodyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), geleYellowMat);
  geleBodyMesh.scale.set(1.05, 1.38, 0.96);
  geleBodyMesh.position.set(0, 0.95, 0);
  const geleHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), geleYellowMat);
  geleHeadMesh.position.set(0, 1.66, 0);
  const geleOozeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), geleWhiteMat);
  geleOozeMesh.position.set(0, 2.02, 0);
  geleDisguiseGroup.add(geleBodyMesh, geleHeadMesh, geleOozeMesh);
  for (const sx of [-0.11, 0.11]) {
    const gEye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), geleEyeMat);
    gEye.position.set(sx, 1.72, 0.30);
    geleDisguiseGroup.add(gEye);
  }
  const geleSmile = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.022, 6, 12, Math.PI), geleEyeMat);
  geleSmile.rotation.z = Math.PI;
  geleSmile.position.set(0, 1.56, 0.31);
  geleDisguiseGroup.add(geleSmile);
  for (const sx of [-0.46, 0.46]) {
    const gArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), geleYellowMat);
    gArm.position.set(sx, 1.04, 0);
    gArm.rotation.z = sx > 0 ? -0.45 : 0.45;
    geleDisguiseGroup.add(gArm);
  }
  for (const sx of [-0.20, 0.20]) {
    const gLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.40, 4, 8), geleYellowMat);
    gLeg.position.set(sx, 0.32, 0);
    geleDisguiseGroup.add(gLeg);
  }
  group.add(geleDisguiseGroup);

  // CRITICAL: Always crisp floating 'Oma chi' name tag right above her head
  const nameTag = createNameTagSprite(CHARACTER_NAMES.omaChi, {
    borderColor: '#f472b6'
  });
  nameTag.position.set(0, 2.28, 0);
  group.add(nameTag);

  // Floating 3D HP bar sprite tucked neatly right below 'Oma chi' (visible when max > 1 && current > 0)
  const hpBar = createHpBarSprite(1, 1, { accentColor: '#f472b6' });
  hpBar.position.set(0, 2.02, 0);
  group.add(hpBar);

  // Core reusable body materials (mutated cleanly by outfits & hit-flash)
  const skinColor = 0xd9a07b;
  const hairColor = 0x1b191c;

  const skinMat = makeMat(skinColor, { roughness: 0.72 });
  const hairMat = makeMat(hairColor, { roughness: 0.85 });
  const faceMat = makeMat(0xffffff, {
    map: faces.omaHead,
    roughness: 0.52,
    metalness: 0.02
  });

  const torsoMat = makeMat(0xe8a4c4, { roughness: 0.7 });
  const pantsMat = makeMat(0x332b3d, { roughness: 0.78 });
  const sleeveMat = makeMat(0xe8a4c4, { roughness: 0.7 });
  const lowerArmMat = makeMat(skinColor, { roughness: 0.72 });
  const lowerLegMat = makeMat(0x332b3d, { roughness: 0.78 });
  const shoeMat = makeMat(0x4a2c3a, { roughness: 0.6 });

  // Torso group
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.12, 0);
  bodyPivot.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.30), torsoMat);
  torsoGroup.add(torsoMesh);

  const hipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.16, 0.28), pantsMat);
  hipMesh.position.set(0, -0.34, 0);
  torsoGroup.add(hipMesh);

  // Neck
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 12), skinMat);
  neckMesh.position.set(0, 0.34, 0);
  torsoGroup.add(neckMesh);

  // Outfit attachments on torso
  const outfitGroup = new THREE.Group();
  torsoGroup.add(outfitGroup);

  // Head group (pivots from base of head so nods & tilts look natural)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.38, 0);
  torsoGroup.add(headGroup);

  // Head cube: BoxGeometry material index 4 is +Z (FORWARD)!
  const headMaterials = [
    skinMat, // 0: +X
    skinMat, // 1: -X
    hairMat, // 2: +Y
    skinMat, // 3: -Y
    faceMat, // 4: +Z (FRONT FACE PHOTO)
    hairMat  // 5: -Z (BACK)
  ];
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.56, 0.50), headMaterials);
  headMesh.position.set(0, 0.28, 0);
  headGroup.add(headMesh);

  // Cute sculpted ears + pearl earring dots
  const earGeo = new THREE.SphereGeometry(0.06, 10, 10);
  const pearlMat = makeMat(0xfffaf2, { roughness: 0.2, metalness: 0.15 });
  const pearlGeo = new THREE.SphereGeometry(0.028, 8, 8);
  const pearlEarrings = [];

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.55, 1.0, 0.75);
    ear.position.set(side * 0.28, 0.25, 0.02);
    headGroup.add(ear);

    const earring = new THREE.Mesh(pearlGeo, pearlMat);
    earring.position.set(side * 0.295, 0.18, 0.03);
    headGroup.add(earring);
    pearlEarrings.push(earring);
  }

  // Curly dark hair puffs around top, sides, and back (never blocking +Z face!)
  const hairCluster = new THREE.Group();
  headGroup.add(hairCluster);
  const curlPositions = [
    // Crown curls
    [0, 0.59, -0.02, 0.15],
    [-0.14, 0.57, -0.04, 0.14],
    [0.14, 0.57, -0.04, 0.14],
    [-0.22, 0.52, -0.10, 0.13],
    [0.22, 0.52, -0.10, 0.13],
    [0, 0.56, -0.18, 0.15],
    // Back curls
    [0, 0.38, -0.26, 0.16],
    [-0.16, 0.40, -0.24, 0.15],
    [0.16, 0.40, -0.24, 0.15],
    [0, 0.22, -0.25, 0.15],
    [-0.15, 0.22, -0.23, 0.14],
    [0.15, 0.22, -0.23, 0.14],
    // Side temple/behind-ear curls
    [-0.26, 0.42, -0.12, 0.12],
    [0.26, 0.42, -0.12, 0.12],
    [-0.26, 0.32, -0.16, 0.11],
    [0.26, 0.32, -0.16, 0.11]
  ];
  const curlGeo = new THREE.SphereGeometry(1, 10, 8);
  for (const [cx, cy, cz, cr] of curlPositions) {
    const puff = new THREE.Mesh(curlGeo, hairMat);
    puff.position.set(cx, cy, cz);
    puff.scale.set(cr, cr * 0.9, cr);
    hairCluster.add(puff);
  }

  // Head outfit accessories group (visor / bunny ears / sunglasses / red goggles / RGB headset)
  const headOutfitGroup = new THREE.Group();
  headGroup.add(headOutfitGroup);

  // Articulated Arms (with hinged elbowPivot for natural chair-sitting pose!)
  function buildArm(side) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.35, 0.24, 0);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.30, 0.16), sleeveMat);
    upper.position.set(0, -0.14, 0);
    arm.add(upper);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.26, 0);
    arm.add(elbowPivot);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.26, 0.13), lowerArmMat);
    lower.position.set(0, -0.13, 0);
    elbowPivot.add(lower);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
    hand.position.set(0, -0.28, 0);
    elbowPivot.add(hand);

    arm.userData.elbowPivot = elbowPivot;
    return arm;
  }

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);
  torsoGroup.add(leftArm);
  torsoGroup.add(rightArm);

  // Articulated Legs (with hinged kneePivot for clean ~90 deg hip & knee bend when sitting!)
  const footExtrasLeft = new THREE.Group();
  const footExtrasRight = new THREE.Group();

  function buildLeg(side, footExtraGrp) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.14, 0.74, 0);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.36, 0.20), pantsMat);
    upper.position.set(0, -0.18, 0);
    leg.add(upper);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.34, 0);
    leg.add(kneePivot);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.30, 0.17), lowerLegMat);
    lower.position.set(0, -0.14, 0);
    kneePivot.add(lower);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.28), shoeMat);
    shoe.position.set(0, -0.345, 0.045);
    kneePivot.add(shoe);

    footExtraGrp.position.set(0, -0.345, 0.045);
    kneePivot.add(footExtraGrp);

    leg.userData.kneePivot = kneePivot;
    return leg;
  }

  const leftLeg = buildLeg(1, footExtrasLeft);
  const rightLeg = buildLeg(-1, footExtrasRight);
  bodyPivot.add(leftLeg);
  bodyPivot.add(rightLeg);

  // -------------------------------------------------------------------------
  // Articulated 8-Leg Spider Rig (4 per side, 2 hinged segments each!)
  // -------------------------------------------------------------------------
  const spiderRig = new THREE.Group();
  spiderRig.position.set(0, 0.04, -0.15);
  spiderRig.visible = false;
  torsoGroup.add(spiderRig);

  const chitinMat = makeMat(0x140d18, { roughness: 0.32, metalness: 0.35 });
  const chitinAccentMat = makeMat(0xdc2626, {
    roughness: 0.35,
    metalness: 0.2,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.55
  });

  // Back carapace mount
  const carapace = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), chitinMat);
  carapace.scale.set(1.15, 1.0, 0.72);
  spiderRig.add(carapace);

  const spiderLegs = [];
  const legSpreadAngles = [-0.52, -0.18, 0.18, 0.52];
  const legHeights = [0.12, 0.04, -0.04, -0.12];

  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const hipPivot = new THREE.Group();
      hipPivot.position.set(side * 0.18, legHeights[i], -0.04);

      const baseYaw = side > 0 ? legSpreadAngles[i] : Math.PI - legSpreadAngles[i];
      hipPivot.rotation.y = baseYaw;

      const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), chitinAccentMat);
      hipPivot.add(hipJoint);

      // Upper femur angling outward (+X in leg local) and high upward
      const femurPivot = new THREE.Group();
      femurPivot.rotation.z = 0.55;
      hipPivot.add(femurPivot);

      const femurLen = 0.88 + (i === 1 || i === 2 ? 0.10 : 0);
      const femur = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.056, femurLen, 7),
        chitinMat
      );
      femur.rotation.z = -Math.PI * 0.5;
      femur.position.set(femurLen * 0.5, 0, 0);
      femurPivot.add(femur);

      // Crimson stripe ring on femur
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, 0.12, 7),
        chitinAccentMat
      );
      stripe.rotation.z = -Math.PI * 0.5;
      stripe.position.set(femurLen * 0.55, 0, 0);
      femurPivot.add(stripe);

      // Hinged knee + long sharp tapering tibia reaching right down to the floor!
      const kneePivot = new THREE.Group();
      kneePivot.position.set(femurLen, 0, 0);
      kneePivot.rotation.z = -1.92;
      femurPivot.add(kneePivot);

      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), chitinAccentMat);
      kneePivot.add(kneeCap);

      const tibiaLen = 1.96 + (i === 1 || i === 2 ? 0.10 : 0);
      const tibia = new THREE.Mesh(
        new THREE.ConeGeometry(0.046, tibiaLen, 7),
        chitinMat
      );
      tibia.rotation.z = -Math.PI * 0.5;
      tibia.position.set(tibiaLen * 0.5, 0, 0);
      kneePivot.add(tibia);

      // Pointy crimson tip
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.26, 6), chitinAccentMat);
      tip.rotation.z = -Math.PI * 0.5;
      tip.position.set(tibiaLen - 0.11, 0, 0);
      kneePivot.add(tip);

      spiderRig.add(hipPivot);
      spiderLegs.push({
        side,
        index: i,
        hipPivot,
        femurPivot,
        kneePivot,
        baseYaw,
        phase: (i + (side > 0 ? 0 : 2)) * (Math.PI * 0.5)
      });
    }
  }

  // -------------------------------------------------------------------------
  // Slime Panic Overlay (neon green glossy goo blobs!)
  // -------------------------------------------------------------------------
  const slimeOverlay = new THREE.Group();
  slimeOverlay.visible = false;
  torsoGroup.add(slimeOverlay);

  const slimeMat = makeMat(0x4dff2b, {
    map: proc.slime,
    roughness: 0.14,
    metalness: 0.08,
    emissive: 0x18a328,
    emissiveIntensity: 0.55
  });

  const slimeBlobs = [];
  const slimeCoords = [
    // Head crown & drips
    [0, 0.94, 0.02, 0.24, 0.12, 0.24],
    [0.24, 0.72, 0.18, 0.09, 0.16, 0.09],
    [-0.25, 0.68, 0.15, 0.08, 0.15, 0.08],
    // Shoulders & chest goo
    [0.32, 0.26, 0.06, 0.14, 0.11, 0.14],
    [-0.32, 0.24, 0.04, 0.13, 0.12, 0.13],
    [0.06, 0.14, 0.17, 0.15, 0.18, 0.08],
    [-0.12, -0.06, 0.16, 0.13, 0.14, 0.08],
    [0.14, -0.18, -0.14, 0.14, 0.13, 0.09],
    [-0.08, 0.28, -0.14, 0.16, 0.12, 0.10]
  ];
  const blobGeo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < slimeCoords.length; i++) {
    const [x, y, z, sx, sy, sz] = slimeCoords[i];
    const blob = new THREE.Mesh(blobGeo, slimeMat);
    blob.position.set(x, y, z);
    blob.scale.set(sx, sy, sz);
    slimeOverlay.add(blob);
    slimeBlobs.push({ mesh: blob, baseY: y, sx, sy, sz, phase: i * 0.9 });
  }

  // -------------------------------------------------------------------------
  // Creepy Red Lights & Graveyard Aura (Level 100 dramatic crimson illumination)
  // -------------------------------------------------------------------------
  const redLightsGroup = new THREE.Group();
  redLightsGroup.visible = false;
  group.add(redLightsGroup);

  const crimsonLight = new THREE.PointLight(0xff1122, 6, 16, 1.5);
  crimsonLight.position.set(0, 1.55, 0.72);
  redLightsGroup.add(crimsonLight);

  const auraDiscMat = new THREE.MeshBasicMaterial({
    map: getRedAuraTexture(),
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const auraDisc = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), auraDiscMat);
  auraDisc.rotation.x = -Math.PI * 0.5;
  auraDisc.position.set(0, 0.04, 0);
  redLightsGroup.add(auraDisc);

  const auraRingMat = new THREE.MeshBasicMaterial({
    color: 0xff2233,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.18, 32), auraRingMat);
  auraRing.rotation.x = -Math.PI * 0.5;
  auraRing.position.set(0, 0.06, 0);
  redLightsGroup.add(auraRing);

  const crimsonParticles = [];
  const particleGeo = new THREE.OctahedronGeometry(0.055, 0);
  const particleMat = new THREE.MeshBasicMaterial({
    color: 0xff3344,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending
  });
  for (let i = 0; i < 16; i++) {
    const p = new THREE.Mesh(particleGeo, particleMat);
    const angle = (i / 16) * Math.PI * 2;
    const rad = 0.55 + (i % 3) * 0.34;
    const baseY = 0.25 + (i % 5) * 0.36;
    p.position.set(Math.cos(angle) * rad, baseY, Math.sin(angle) * rad);
    redLightsGroup.add(p);
    crimsonParticles.push({ mesh: p, angle, rad, baseY, speed: 0.9 + (i % 4) * 0.35 });
  }

  // -------------------------------------------------------------------------
  // State variables & Outfit Builder
  // -------------------------------------------------------------------------
  let currentOutfit = 'default';
  let explicitSpiderMode = false;
  let enragedSpiderActive = false;
  let slimeActive = false;
  let creepyActive = false;
  let redLightsActive = false;
  let lyingActive = false;
  let sittingActive = false;
  let useCustomFaceActive = !!initialCustomFace;
  let hitFlashTimer = 0;
  let bunnyEarsRefs = [];
  let gamerGlowMats = [];

  function refreshFaceTexture() {
    if (creepyActive) {
      faceMat.map = faces.omaCreepy;
      faceMat.emissive.setHex(0x3a060a);
      faceMat.emissiveIntensity = 0.45;
    } else if (useCustomFaceActive && getCustomOmaFace()) {
      faceMat.map = getCustomOmaFace();
      faceMat.emissive.setHex(0x000000);
      faceMat.emissiveIntensity = 0;
    } else {
      faceMat.map = faces.omaHead;
      faceMat.emissive.setHex(0x000000);
      faceMat.emissiveIntensity = 0;
    }
    faceMat.needsUpdate = true;
  }

  onCustomFaceChange(() => {
    if (useCustomFaceActive && !creepyActive) {
      refreshFaceTexture();
    }
  });

  let fursuitTailPivot = null;

  function setOutfit(outfitId = 'default') {
    currentOutfit = outfitId || 'default';
    clearGroup(outfitGroup);
    clearGroup(headOutfitGroup);
    clearGroup(footExtrasLeft);
    clearGroup(footExtrasRight);
    bunnyEarsRefs = [];
    fursuitTailPivot = null;
    gamerGlowMats = [];

    // Reset material maps & emissives
    torsoMat.map = null;
    torsoMat.emissive.setHex(0x000000);
    sleeveMat.emissive.setHex(0x000000);
    pantsMat.emissive.setHex(0x000000);
    shoeMat.emissive.setHex(0x000000);

    pearlEarrings.forEach((e) => {
      e.visible = currentOutfit === 'default';
    });

    if (currentOutfit === 'fursuit') {
      // Fluffy neon cyan & hot-pink/snow-white Fox/Wolf Fursuit!
      torsoMat.color.setHex(0x22d3ee);
      sleeveMat.color.setHex(0x22d3ee);
      lowerArmMat.color.setHex(0xf8fafc);
      pantsMat.color.setHex(0x22d3ee);
      lowerLegMat.color.setHex(0xf8fafc);
      shoeMat.color.setHex(0xf472b6);

      const furCyan = makeMat(0x22d3ee, { roughness: 0.92 });
      const furWhite = makeMat(0xf8fafc, { roughness: 0.94 });
      const pawPink = makeMat(0xf472b6, { roughness: 0.72 });
      const goldBell = makeMat(0xfacc15, { metalness: 0.8, roughness: 0.25 });

      // Fluffy white chest fur tuft
      for (const [cx, cy, cz, cr] of [
        [0, 0.10, 0.155, 0.14],
        [-0.08, 0.02, 0.15, 0.10],
        [0.08, 0.02, 0.15, 0.10],
        [0, -0.06, 0.145, 0.11]
      ]) {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(cr, 10, 8), furWhite);
        tuft.scale.set(1.0, 1.15, 0.45);
        tuft.position.set(cx, cy, cz);
        outfitGroup.add(tuft);
      }

      // Furry collar + shiny golden jingle bell
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.048, 8, 18), pawPink);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(0, 0.30, 0);
      outfitGroup.add(collar);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), goldBell);
      bell.position.set(0, 0.25, 0.20);
      outfitGroup.add(bell);

      // Fluffy cyan fursuit hood framing her real Oma chi photo face!
      const hoodRing = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.085, 10, 22), furCyan);
      hoodRing.position.set(0, 0.26, 0.05);
      headOutfitGroup.add(hoodRing);
      const hoodBack = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), furCyan);
      hoodBack.position.set(0, 0.26, -0.06);
      headOutfitGroup.add(hoodBack);

      // Two HUGE oversized pointed plush fox/wolf ears on top!
      for (const side of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(side * 0.22, 0.62, 0.02);
        ear.rotation.z = side * -0.26;
        const outer = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.38, 5), furCyan);
        outer.position.y = 0.14;
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 5), pawPink);
        inner.position.set(0, 0.13, 0.055);
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), furWhite);
        tuft.position.set(0, 0.02, 0.06);
        ear.add(outer, inner, tuft);
        headOutfitGroup.add(ear);
      }

      // Chunky oversized plush footpaws with pink toe-bean pads!
      for (const footContainer of [footExtrasLeft, footExtrasRight]) {
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), furCyan);
        paw.scale.set(1.05, 0.72, 1.38);
        paw.position.set(0, -0.02, 0.06);
        footContainer.add(paw);
        for (const bx of [-0.055, 0, 0.055]) {
          const toe = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), pawPink);
          toe.position.set(bx, -0.02, 0.20);
          footContainer.add(toe);
        }
      }

      // Big fluffy white-tipped fox tail that wags in update()!
      fursuitTailPivot = new THREE.Group();
      fursuitTailPivot.position.set(0, -0.32, -0.17);
      const tailBase = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), furCyan);
      tailBase.scale.set(0.9, 0.9, 1.4);
      tailBase.position.set(0, 0.04, -0.12);
      const tailMid = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), furCyan);
      tailMid.scale.set(0.95, 1.0, 1.5);
      tailMid.position.set(0, 0.14, -0.32);
      const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 8), furWhite);
      tailTip.rotation.x = -Math.PI * 0.55;
      tailTip.position.set(0, 0.24, -0.52);
      fursuitTailPivot.add(tailBase, tailMid, tailTip);
      outfitGroup.add(fursuitTailPivot);
    } else if (currentOutfit === 'pigeon_miner') {
      // PIGEON MINER 3D OUTFIT FOR OMA CHI! Feathered pigeon torso, iridescent neck, wings, yellow mining hard-hat, headlamp & pickaxe!
      torsoMat.color.setHex(0x64748b);
      sleeveMat.color.setHex(0x475569);
      lowerArmMat.color.setHex(0x64748b);
      pantsMat.color.setHex(0x475569);
      lowerLegMat.color.setHex(0xf97316);
      shoeMat.color.setHex(0xf97316);

      const featherGray = makeMat(0x64748b, { roughness: 0.75 });
      const featherDark = makeMat(0x334155, { roughness: 0.8 });
      const neckIridescent = makeMat(0x10b981, { emissive: 0x7c3aed, emissiveIntensity: 0.3, roughness: 0.38 });
      const hatYellow = makeMat(0xfacc15, { roughness: 0.32, metalness: 0.15 });
      const lampGlow = makeMat(0xffffff, { emissive: 0xfef08a, emissiveIntensity: 1.6 });
      const woodMat = makeMat(0x78350f, { roughness: 0.8 });
      const steelMat = makeMat(0x94a3b8, { metalness: 0.82, roughness: 0.28 });

      // Plump feathered pigeon belly + iridescent green-purple collar
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), featherGray);
      belly.scale.set(1.0, 1.15, 0.75);
      belly.position.set(0, -0.02, 0.08);
      const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 18), neckIridescent);
      neckRing.rotation.x = Math.PI * 0.5;
      neckRing.position.set(0, 0.29, 0);
      outfitGroup.add(belly, neckRing);

      // Pair of pigeon wings on her sides
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.52, 0.42), featherDark);
        wing.position.set(side * 0.34, 0.04, -0.08);
        wing.rotation.z = side * 0.24;
        outfitGroup.add(wing);
      }

      // 3D Mining Pickaxe strapped diagonally across her back!
      const pickGroup = new THREE.Group();
      pickGroup.position.set(0, 0.08, -0.22);
      pickGroup.rotation.z = 0.65;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.88, 8), woodMat);
      const pickHead = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, 0.075), steelMat);
      pickHead.position.y = 0.36;
      pickGroup.add(handle, pickHead);
      outfitGroup.add(pickGroup);

      // Yellow Pigeon Miner 3D Hard-Hat + Glowing LED Headlamp on her head!
      const hatDome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), hatYellow);
      hatDome.position.set(0, 0.48, 0.02);
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.045, 16), hatYellow);
      hatBrim.position.set(0, 0.48, 0.04);
      const headlamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.09), lampGlow);
      headlamp.position.set(0, 0.60, 0.32);
      headOutfitGroup.add(hatDome, hatBrim, headlamp);
    } else if (currentOutfit === 'clone_disguise') {
      // LEVEL 40: 100% FULL MYSTERY CLONE DISGUISE — completely hides Oma chi's body & name tag!
      bodyPivot.visible = false;
      geleDisguiseGroup.visible = false;
      cloneDisguise.group.visible = true;
      nameTag.visible = false;
      hpBar.position.set(0, 2.32, 0);
    } else if (currentOutfit === 'gele_mannetje') {
      // LEVEL 47: 100% FULL GELE MANNETJE DISGUISE — completely hides Oma chi's human body & name tag!
      bodyPivot.visible = false;
      cloneDisguise.group.visible = false;
      geleDisguiseGroup.visible = true;
      nameTag.visible = false;
      hpBar.position.set(0, 2.32, 0);
    } else if (currentOutfit === 'bunny_pj') {
      // Fluffy pastel pink onesie + white belly patch + floppy bunny ears + pom-pom tail + bunny slippers
      torsoMat.color.setHex(0xf9a8d4);
      sleeveMat.color.setHex(0xf9a8d4);
      lowerArmMat.color.setHex(0xf9a8d4);
      pantsMat.color.setHex(0xf9a8d4);
      lowerLegMat.color.setHex(0xf9a8d4);
      shoeMat.color.setHex(0xf472b6);

      const whiteFluffMat = makeMat(0xfff5f8, { roughness: 0.9 });
      const innerPinkMat = makeMat(0xf472b6, { roughness: 0.78 });
      const onesiePinkMat = makeMat(0xf9a8d4, { roughness: 0.85 });

      // White oval belly patch
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), whiteFluffMat);
      belly.scale.set(1.0, 1.25, 0.25);
      belly.position.set(0, -0.02, 0.145);
      outfitGroup.add(belly);

      // Cute pastel buttons above belly
      for (const by of [0.22, 0.14]) {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), innerPinkMat);
        btn.position.set(0, by, 0.16);
        outfitGroup.add(btn);
      }

      // Cozy bunny hood collar
      const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 18), onesiePinkMat);
      hoodCollar.rotation.x = Math.PI * 0.5;
      hoodCollar.position.set(0, 0.29, 0);
      outfitGroup.add(hoodCollar);

      // Fluffy white pom-pom bunny tail on back
      const tailGroup = new THREE.Group();
      tailGroup.position.set(0, -0.32, -0.18);
      for (const [tx, ty, tz, tr] of [
        [0, 0, 0, 0.10],
        [0.05, 0.03, -0.02, 0.07],
        [-0.05, 0.02, -0.02, 0.07],
        [0, -0.04, -0.03, 0.07]
      ]) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(tr, 8, 8), whiteFluffMat);
        puff.position.set(tx, ty, tz);
        tailGroup.add(puff);
      }
      outfitGroup.add(tailGroup);

      // Headband + Two tall floppy 3D pink/white bunny ears!
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 18, Math.PI), onesiePinkMat);
      band.position.set(0, 0.45, 0.03);
      headOutfitGroup.add(band);

      for (const side of [-1, 1]) {
        const earPivot = new THREE.Group();
        earPivot.position.set(side * 0.15, 0.58, 0.0);
        earPivot.rotation.z = side * -0.18;

        const earLower = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 6, 10), onesiePinkMat);
        earLower.scale.set(1.0, 1.0, 0.52);
        earLower.position.set(0, 0.18, 0);
        earPivot.add(earLower);

        const innerLower = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.18, 6, 8), innerPinkMat);
        innerLower.scale.set(1.0, 1.0, 0.35);
        innerLower.position.set(0, 0.18, 0.025);
        earPivot.add(innerLower);

        // Floppy ear tip (one ear delightfully flopped forward!)
        const tipPivot = new THREE.Group();
        tipPivot.position.set(0, 0.32, 0);
        tipPivot.rotation.x = side > 0 ? 0.95 : 0.28;
        earPivot.add(tipPivot);

        const earTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.18, 6, 10), onesiePinkMat);
        earTip.scale.set(1.0, 1.0, 0.48);
        earTip.position.set(0, 0.11, 0);
        tipPivot.add(earTip);

        const innerTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.12, 6, 8), innerPinkMat);
        innerTip.scale.set(1.0, 1.0, 0.32);
        innerTip.position.set(0, 0.11, 0.022);
        tipPivot.add(innerTip);

        headOutfitGroup.add(earPivot);
        bunnyEarsRefs.push({ earPivot, tipPivot, side, baseTipX: tipPivot.rotation.x });
      }

      // Cute bunny slippers on both feet
      for (const footGrp of [footExtrasLeft, footExtrasRight]) {
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), whiteFluffMat);
        nose.position.set(0, 0.02, 0.145);
        footGrp.add(nose);
        for (const es of [-1, 1]) {
          const se = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.07, 4, 6), onesiePinkMat);
          se.position.set(es * 0.045, 0.07, 0.07);
          se.rotation.x = -0.35;
          footGrp.add(se);
        }
      }
    } else if (currentOutfit === 'swim_suit') {
      // Turquoise & coral striped swimsuit + bare limbs + inflatable donut floatie + summer sunglasses
      torsoMat.color.setHex(0xffffff);
      torsoMat.map = getSwimSuitTexture();
      sleeveMat.color.setHex(skinColor);
      lowerArmMat.color.setHex(skinColor);
      pantsMat.color.setHex(0x06b6d4);
      lowerLegMat.color.setHex(skinColor);
      shoeMat.color.setHex(0x22d3ee);

      // Swimsuit shoulder straps
      const strapMat = makeMat(0xfb7185, { roughness: 0.55 });
      for (const side of [-1, 1]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.28), strapMat);
        strap.position.set(side * 0.17, 0.30, 0);
        outfitGroup.add(strap);
      }

      // Bright yellow & pink inflatable donut floatie ring around waist!
      const floatieMat = makeMat(0xffffff, {
        map: getFloatieTexture(),
        roughness: 0.22,
        metalness: 0.08
      });
      const floatie = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.125, 14, 28), floatieMat);
      floatie.rotation.x = Math.PI * 0.5;
      floatie.position.set(0, -0.26, 0);
      outfitGroup.add(floatie);

      // Valve nub on floatie
      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 8), makeMat(0xffffff));
      valve.position.set(0.32, -0.15, 0.24);
      outfitGroup.add(valve);

      // Cool dark sunglasses perched stylishly on her brow
      const frameMat = makeMat(0x111827, { roughness: 0.25, metalness: 0.4 });
      const lensMat = makeMat(0x0f172a, { roughness: 0.08, metalness: 0.75 });
      const shades = new THREE.Group();
      shades.position.set(0, 0.44, 0.265);
      shades.rotation.x = -0.18;

      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.03), frameMat);
        rim.position.set(side * 0.115, 0, 0);
        shades.add(rim);

        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 0.036), lensMat);
        lens.position.set(side * 0.115, 0, 0.004);
        shades.add(lens);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.028, 0.28), frameMat);
        arm.position.set(side * 0.22, 0.01, -0.13);
        shades.add(arm);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.026, 0.03), frameMat);
      bridge.position.set(0, 0.015, 0);
      shades.add(bridge);
      headOutfitGroup.add(shades);
    } else if (currentOutfit === 'spider_suit') {
      // Matte black jumpsuit + crimson spider emblem + web accents + dark red goggles + 4 decorative back spider legs
      torsoMat.color.setHex(0x18181b);
      sleeveMat.color.setHex(0x18181b);
      lowerArmMat.color.setHex(0x18181b);
      pantsMat.color.setHex(0x18181b);
      lowerLegMat.color.setHex(0x18181b);
      shoeMat.color.setHex(0x991b1b);

      const crimsonMat = makeMat(0xdc2626, {
        roughness: 0.35,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.55
      });
      const jetBlackMat = makeMat(0x0f0f12, { roughness: 0.3, metalness: 0.35 });

      // Crimson spider emblem on chest
      const emblem = new THREE.Group();
      emblem.position.set(0, 0.04, 0.158);
      const spBody = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), crimsonMat);
      spBody.scale.set(0.8, 1.25, 0.35);
      emblem.add(spBody);
      const spHead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), crimsonMat);
      spHead.position.set(0, 0.075, 0);
      spHead.scale.set(1, 1, 0.4);
      emblem.add(spHead);
      for (const side of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          const legBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.015), crimsonMat);
          const ang = -0.65 + k * 0.42;
          legBar.position.set(side * 0.075, (k - 1.5) * 0.035, 0);
          legBar.rotation.z = side * ang;
          emblem.add(legBar);
        }
      }
      outfitGroup.add(emblem);

      // Crimson belt & shoulder web trims
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.32), crimsonMat);
      belt.position.set(0, -0.26, 0);
      outfitGroup.add(belt);

      // 4 decorative crimson-black mini spider legs flaring off her back!
      for (const side of [-1, 1]) {
        for (let j = 0; j < 2; j++) {
          const dLeg = new THREE.Group();
          dLeg.position.set(side * 0.16, 0.14 - j * 0.20, -0.16);
          dLeg.rotation.y = side * (0.45 + j * 0.22);

          const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.44, 6), jetBlackMat);
          seg1.rotation.z = side * -1.05;
          seg1.position.set(side * 0.18, 0.12, -0.06);
          dLeg.add(seg1);

          const seg2 = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.46, 6), crimsonMat);
          seg2.rotation.z = side * -2.25;
          seg2.position.set(side * 0.46, 0.02, -0.10);
          dLeg.add(seg2);

          outfitGroup.add(dLeg);
        }
      }

      // Dark red goggles perched on brow
      const goggleStrap = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.055, 0.53), jetBlackMat);
      goggleStrap.position.set(0, 0.45, 0.0);
      headOutfitGroup.add(goggleStrap);

      const goggleLensMat = makeMat(0xef4444, {
        roughness: 0.15,
        metalness: 0.4,
        emissive: 0xb91c1c,
        emissiveIntensity: 0.85
      });
      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.055, 14), jetBlackMat);
        rim.rotation.x = Math.PI * 0.5;
        rim.position.set(side * 0.115, 0.45, 0.265);
        headOutfitGroup.add(rim);

        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 14), goggleLensMat);
        lens.rotation.x = Math.PI * 0.5;
        lens.position.set(side * 0.115, 0.45, 0.268);
        headOutfitGroup.add(lens);
      }
    } else if (currentOutfit === 'gamer_chi') {
      // Glowing cyan/magenta neon hoodie + pixel heart emblem + chunky RGB cat-ear headset + cyan visor shades
      torsoMat.color.setHex(0x1e1b4b);
      sleeveMat.color.setHex(0x312e81);
      lowerArmMat.color.setHex(0x1e1b4b);
      pantsMat.color.setHex(0x0f172a);
      lowerLegMat.color.setHex(0x0f172a);
      shoeMat.color.setHex(0x22d3ee);

      const cyanNeon = makeMat(0x22d3ee, {
        roughness: 0.2,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.95
      });
      const magNeon = makeMat(0xf472b6, {
        roughness: 0.2,
        emissive: 0xe879f9,
        emissiveIntensity: 0.95
      });
      gamerGlowMats.push(cyanNeon, magNeon);

      // Hoodie glowing neon trim stripes & kangaroo pocket
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.05), makeMat(0x312e81));
      pocket.position.set(0, -0.15, 0.15);
      outfitGroup.add(pocket);

      const trimBottom = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.32), cyanNeon);
      trimBottom.position.set(0, -0.27, 0);
      outfitGroup.add(trimBottom);

      const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.05, 8, 16), makeMat(0x312e81));
      hoodCollar.rotation.x = Math.PI * 0.5;
      hoodCollar.position.set(0, 0.29, -0.02);
      outfitGroup.add(hoodCollar);

      // Hoodie neon drawstrings
      for (const side of [-1, 1]) {
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 6), cyanNeon);
        str.position.set(side * 0.07, 0.18, 0.165);
        outfitGroup.add(str);
      }

      // Pixel heart / controller glowing emblem on chest
      const pixelGeo = new THREE.BoxGeometry(0.038, 0.038, 0.02);
      const heartCoords = [
        [-2, 1], [-1, 2], [0, 1], [1, 2], [2, 1],
        [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0],
        [-1, -1], [0, -1], [1, -1],
        [0, -2]
      ];
      for (const [px, py] of heartCoords) {
        const dot = new THREE.Mesh(pixelGeo, (px + py) % 2 === 0 ? magNeon : cyanNeon);
        dot.position.set(px * 0.038, 0.06 + py * 0.038, 0.162);
        outfitGroup.add(dot);
      }

      // Chunky RGB cat-ear gaming headset!
      const headsetDark = makeMat(0x111827, { roughness: 0.3, metalness: 0.4 });
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.042, 8, 22, Math.PI), headsetDark);
      arch.position.set(0, 0.32, 0.02);
      headOutfitGroup.add(arch);

      for (const side of [-1, 1]) {
        // Chunky earcup
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 14), headsetDark);
        cup.rotation.z = Math.PI * 0.5;
        cup.position.set(side * 0.31, 0.28, 0.02);
        headOutfitGroup.add(cup);

        // Glowing RGB ring on outer earcup
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.085, 0.018, 8, 16),
          side > 0 ? cyanNeon : magNeon
        );
        ring.rotation.y = Math.PI * 0.5;
        ring.position.set(side * 0.358, 0.28, 0.02);
        headOutfitGroup.add(ring);

        // Glowing neon cat ears atop headband!
        const catEar = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 4), headsetDark);
        catEar.position.set(side * 0.18, 0.66, 0.02);
        catEar.rotation.z = side * -0.24;
        catEar.rotation.y = Math.PI * 0.25;
        headOutfitGroup.add(catEar);

        const catEarGlow = new THREE.Mesh(
          new THREE.ConeGeometry(0.045, 0.10, 4),
          side > 0 ? magNeon : cyanNeon
        );
        catEarGlow.position.set(side * 0.18, 0.65, 0.045);
        catEarGlow.rotation.z = side * -0.24;
        catEarGlow.rotation.y = Math.PI * 0.25;
        headOutfitGroup.add(catEarGlow);
      }

      // Mini boom mic
      const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), headsetDark);
      mic.rotation.z = Math.PI * 0.42;
      mic.rotation.y = -0.45;
      mic.position.set(-0.24, 0.16, 0.16);
      headOutfitGroup.add(mic);

      // Glowing cyan visor shades perched on forehead
      const visorGlass = makeMat(0x22d3ee, {
        roughness: 0.1,
        metalness: 0.3,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.82
      });
      const visorShades = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.04), visorGlass);
      visorShades.position.set(0, 0.45, 0.268);
      headOutfitGroup.add(visorShades);
    } else {
      // 'default': Classic Oma Chi — peach scarf, pearl necklace & earrings, lavender-pink blouse, dark pants, pink/purple visor!
      torsoMat.color.setHex(0xe8a4c4);
      sleeveMat.color.setHex(0xe8a4c4);
      lowerArmMat.color.setHex(skinColor);
      pantsMat.color.setHex(0x332b3d);
      lowerLegMat.color.setHex(0x332b3d);
      shoeMat.color.setHex(0x4a2c3a);

      // Peach scarf wrapped around neck with two draped front tails
      const scarfMat = makeMat(0xf6a98a, { roughness: 0.8 });
      const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 18), scarfMat);
      scarfRing.rotation.x = Math.PI * 0.5;
      scarfRing.position.set(0, 0.29, 0.01);
      outfitGroup.add(scarfRing);

      const scarfTailL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.28, 0.045), scarfMat);
      scarfTailL.position.set(0.08, 0.13, 0.165);
      scarfTailL.rotation.z = -0.10;
      outfitGroup.add(scarfTailL);

      const scarfTailR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.045), scarfMat);
      scarfTailR.position.set(-0.07, 0.16, 0.165);
      scarfTailR.rotation.z = 0.12;
      outfitGroup.add(scarfTailR);

      // Pearl necklace dots
      for (let i = -3; i <= 3; i++) {
        const angle = (i / 3) * 0.85;
        const bead = new THREE.Mesh(pearlGeo, pearlMat);
        bead.position.set(Math.sin(angle) * 0.15, 0.24 - Math.cos(angle) * 0.04, 0.165);
        outfitGroup.add(bead);
      }

      // Signature pink & purple sun visor matching her real photo!
      const pinkVisorMat = makeMat(0xec6fa0, { roughness: 0.55 });
      const purpleVisorMat = makeMat(0x8c559e, { roughness: 0.55 });

      const visorBand = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.09, 18, 1, true), purpleVisorMat);
      visorBand.material.side = THREE.DoubleSide;
      visorBand.position.set(0, 0.50, 0.0);
      headOutfitGroup.add(visorBand);

      const visorBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.036, 18, 1, false, -Math.PI * 0.44, Math.PI * 0.88), pinkVisorMat);
      visorBrim.position.set(0, 0.49, 0.08);
      visorBrim.rotation.x = 0.14;
      headOutfitGroup.add(visorBrim);

      // Tiny dark sunglasses tucked up on top of her curly hair (just like omachi.jpg!)
      const darkSpecMat = makeMat(0x1f2937, { roughness: 0.2, metalness: 0.5 });
      for (const side of [-1, 1]) {
        const sLens = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.025), darkSpecMat);
        sLens.position.set(side * 0.08, 0.61, 0.10);
        sLens.rotation.x = -0.35;
        headOutfitGroup.add(sLens);
      }
    }

    torsoMat.needsUpdate = true;
    enableShadows(group, true, true);
  }

  function resetJointPivots() {
    leftLeg.userData.kneePivot.rotation.set(0, 0, 0);
    rightLeg.userData.kneePivot.rotation.set(0, 0, 0);
    leftArm.userData.elbowPivot.rotation.set(0, 0, 0);
    rightArm.userData.elbowPivot.rotation.set(0, 0, 0);
  }

  function syncHpBarPos() {
    hpBar.position.set(0, nameTag.position.y - 0.25, 0);
  }

  function updateSpiderVisibility() {
    spiderRig.visible = explicitSpiderMode || enragedSpiderActive || slimeActive;
  }

  function setSpiderMode(enabled) {
    explicitSpiderMode = !!enabled;
    updateSpiderVisibility();
  }

  function setEnragedSpider(enabled) {
    enragedSpiderActive = !!enabled;
    if (enragedSpiderActive) {
      sittingActive = false;
      lyingActive = false;
      resetJointPivots();
      bodyPivot.rotation.set(0, 0, 0);
      bodyPivot.position.set(0, 0.44, 0);
      explicitSpiderMode = true;
      updateSpiderVisibility();
      setCreepy(true, true);
      const extraTagY = 0.44 + (currentOutfit === 'bunny_pj' ? 0.36 : 0);
      nameTag.position.set(0, 2.28 + extraTagY, 0);
      syncHpBarPos();
    } else {
      explicitSpiderMode = false;
      updateSpiderVisibility();
      setCreepy(false, false);
      if (!lyingActive && !sittingActive) {
        bodyPivot.position.set(0, 0, 0);
        bodyPivot.rotation.set(0, 0, 0);
        const extraTagY = currentOutfit === 'bunny_pj' ? 0.36 : 0;
        nameTag.position.set(0, 2.28 + extraTagY, 0);
        syncHpBarPos();
      }
    }
  }

  function setSlimeMode(enabled) {
    slimeActive = !!enabled;
    slimeOverlay.visible = slimeActive;
    updateSpiderVisibility();
  }

  function setCreepy(enabled, redLights = false) {
    creepyActive = !!enabled;
    redLightsActive = !!redLights;
    redLightsGroup.visible = redLightsActive;
    refreshFaceTexture();
  }

  function setSitting(enabled) {
    sittingActive = !!enabled;
    if (sittingActive) {
      lyingActive = false;
      enragedSpiderActive = false;
      // Lower body so hips rest cleanly on 3D chair cushion (hip bottom y ~ 0.48)
      bodyPivot.rotation.set(0, 0, 0);
      bodyPivot.position.set(0, -0.22, 0);
      headGroup.rotation.set(0, 0, 0);

      // ~90 deg forward hip bend + downward knee bend so feet rest naturally in front of seat
      leftLeg.rotation.set(-1.50, 0.06, 0);
      rightLeg.rotation.set(-1.50, -0.06, 0);
      leftLeg.userData.kneePivot.rotation.set(1.48, 0, 0);
      rightLeg.userData.kneePivot.rotation.set(1.48, 0, 0);

      // Arms casually resting on chair armrests
      leftArm.rotation.set(-0.20, 0, 0.18);
      rightArm.rotation.set(-0.20, 0, -0.18);
      leftArm.userData.elbowPivot.rotation.set(-1.18, 0, -0.08);
      rightArm.userData.elbowPivot.rotation.set(-1.18, 0, 0.08);

      const extraTagY = currentOutfit === 'bunny_pj' ? 0.36 : 0;
      nameTag.position.set(0, 2.02 + extraTagY, 0);
      syncHpBarPos();
    } else {
      resetJointPivots();
      if (!lyingActive) {
        bodyPivot.rotation.set(0, 0, 0);
        bodyPivot.position.set(0, 0, 0);
        leftLeg.rotation.set(0, 0, 0);
        rightLeg.rotation.set(0, 0, 0);
        leftArm.rotation.set(0, 0, 0.06);
        rightArm.rotation.set(0, 0, -0.06);
        const extraTagY = (spiderRig.visible ? 0.44 : 0) + (currentOutfit === 'bunny_pj' ? 0.36 : 0);
        nameTag.position.set(0, 2.28 + extraTagY, 0);
        syncHpBarPos();
      }
    }
  }

  function setHpBar(current, max) {
    hpBar.userData.update(current, max);
    syncHpBarPos();
  }

  function setLying(bool) {
    lyingActive = !!bool;
    if (lyingActive) {
      sittingActive = false;
      resetJointPivots();
      bodyPivot.rotation.set(-Math.PI * 0.5, 0, 0);
      bodyPivot.position.set(0, 0.24, 0.88);
      headGroup.rotation.set(0.22, 0, 0);
      leftArm.rotation.set(0, 0, 0.18);
      rightArm.rotation.set(0, 0, -0.18);
      leftLeg.rotation.set(0, 0, 0);
      rightLeg.rotation.set(0, 0, 0);
      nameTag.position.set(0, 1.15, 0);
      syncHpBarPos();
    } else {
      bodyPivot.rotation.set(0, 0, 0);
      bodyPivot.position.set(0, 0, 0);
      headGroup.rotation.set(0, 0, 0);
      const extraTagY = (spiderRig.visible ? 0.44 : 0) + (currentOutfit === 'bunny_pj' ? 0.36 : 0);
      nameTag.position.set(0, 2.28 + extraTagY, 0);
      syncHpBarPos();
    }
  }

  function setUseCustomFace(enabled) {
    useCustomFaceActive = !!enabled;
    refreshFaceTexture();
  }

  function setHitFlash() {
    hitFlashTimer = 0.18;
  }

  const flashMats = [torsoMat, sleeveMat, pantsMat, lowerArmMat, lowerLegMat];

  const ragdoll = createRagdollController({
    group,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    nameTag,
    hpBar,
    spiderRig,
    spiderLegs,
    defaultTagY: () => 2.28 + (spiderRig.visible ? 0.44 : 0) + (currentOutfit === 'bunny_pj' || currentOutfit === 'fursuit' ? 0.36 : 0),
    onStart: () => {
      lyingActive = false;
      sittingActive = false;
    }
  });

  function update(dt = 0.016, time = 0, isMoving = false, speed = 1) {
    const safeDt = Math.min(dt || 0.016, 0.1);
    if (ragdoll.isRagdoll()) {
      return;
    }
    const spiderOn = spiderRig.visible;

    // Hit flash decay
    if (hitFlashTimer > 0) {
      hitFlashTimer = Math.max(0, hitFlashTimer - safeDt);
      const intensity = (hitFlashTimer / 0.18) * 0.9;
      for (const m of flashMats) {
        m.emissive.setHex(0xff5555);
        m.emissiveIntensity = intensity;
      }
      faceMat.emissive.setHex(0xff6666);
      faceMat.emissiveIntensity = Math.max(intensity, creepyActive ? 0.45 : 0);
    } else {
      for (const m of flashMats) {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
      faceMat.emissive.setHex(creepyActive ? (enragedSpiderActive ? 0x6b0810 : 0x3a060a) : 0x000000);
      faceMat.emissiveIntensity = creepyActive ? (enragedSpiderActive ? 0.72 : 0.45) : 0;
    }

    // Full Mystery Clone disguise animation (Level 40 — 100% identical to Clone decoys!)
    if (currentOutfit === 'clone_disguise') {
      bodyPivot.visible = false;
      geleDisguiseGroup.visible = false;
      cloneDisguise.group.visible = true;
      nameTag.visible = false;
      cloneDisguise.update(dt, time, 0);
      hpBar.position.set(0, 2.32 + cloneDisguise.group.position.y, 0);
      return;
    }

    // Full Gele Mannetje disguise animation (100% identical to decoys!)
    if (currentOutfit === 'gele_mannetje') {
      bodyPivot.visible = false;
      cloneDisguise.group.visible = false;
      geleDisguiseGroup.visible = true;
      nameTag.visible = false;
      const sq = 1 + Math.sin(time * 7.2) * 0.11;
      geleBodyMesh.scale.set(1.05 * sq, 1.38 / sq, 0.96 * sq);
      geleDisguiseGroup.position.y = Math.max(0, Math.sin(time * 6.0) * 0.28);
      hpBar.position.set(0, 2.32 + geleDisguiseGroup.position.y, 0);
      return;
    } else if (!bodyPivot.visible) {
      bodyPivot.visible = true;
      geleDisguiseGroup.visible = false;
      cloneDisguise.group.visible = false;
    }

    // Lying in bed breathing animation
    if (lyingActive) {
      bodyPivot.position.set(0, 0.24 + Math.sin(time * 2.0) * 0.012, 0.88);
      nameTag.position.set(0, 1.15 + Math.sin(time * 2.0) * 0.02, 0);
    } else if (sittingActive && !spiderOn) {
      // Cozy chair-sitting idle animation (legs bent ~90 deg, arms relaxed on armrests)
      const breathe = Math.sin(time * 2.2) * 0.012;
      bodyPivot.position.set(0, -0.22 + breathe, 0);
      bodyPivot.rotation.set(0, 0, Math.sin(time * 1.4) * 0.015);

      leftLeg.rotation.set(-1.50, 0.06, 0);
      rightLeg.rotation.set(-1.50, -0.06, 0);
      leftLeg.userData.kneePivot.rotation.set(1.48 + Math.sin(time * 2.6) * 0.04, 0, 0);
      rightLeg.userData.kneePivot.rotation.set(1.48 - Math.sin(time * 2.6) * 0.04, 0, 0);

      leftArm.rotation.set(-0.20, 0, 0.18);
      rightArm.rotation.set(-0.20, 0, -0.18);
      leftArm.userData.elbowPivot.rotation.set(-1.18 + Math.sin(time * 1.8) * 0.03, 0, -0.08);
      rightArm.userData.elbowPivot.rotation.set(-1.18 - Math.sin(time * 1.8) * 0.03, 0, 0.08);

      headGroup.rotation.y = Math.sin(time * 1.1) * 0.16;
      headGroup.rotation.z = Math.sin(time * 1.7) * 0.04;

      const extraTagY = currentOutfit === 'bunny_pj' ? 0.36 : 0;
      nameTag.position.set(0, 2.02 + extraTagY + Math.sin(time * 2.2) * 0.02, 0);
    } else {
      // Standing / Walking / Spider skittering / Enraged Spider Fury
      resetJointPivots();
      const strideRate = 7.5 * Math.max(0.5, speed);
      const walkSwing = isMoving ? Math.sin(time * strideRate) * 0.62 : 0;

      if (spiderOn) {
        // Spider Mode: raised menacing hover + rapid 8-leg arachnid skitter!
        const lift = 0.44 + Math.sin(time * (isMoving ? 14 : 6)) * 0.045;
        const jitterX = enragedSpiderActive ? Math.sin(time * 48) * 0.04 : 0;
        const jitterZ = enragedSpiderActive ? Math.cos(time * 55) * 0.03 : 0;
        bodyPivot.position.set(jitterX, lift + (enragedSpiderActive ? Math.sin(time * 38) * 0.02 : 0), jitterZ);
        bodyPivot.rotation.x = (enragedSpiderActive ? 0.25 : 0.18) + Math.sin(time * (enragedSpiderActive ? 18 : 8)) * 0.05;
        bodyPivot.rotation.z = Math.sin(time * (enragedSpiderActive ? 24 : 9)) * (enragedSpiderActive ? 0.09 : 0.045);

        // Dangling legs & menacing outstretched arms
        leftLeg.rotation.set(0.25 + Math.sin(time * 8) * 0.12, 0, 0);
        rightLeg.rotation.set(0.25 - Math.sin(time * 8) * 0.12, 0, 0);
        leftArm.rotation.set(-0.65 + Math.sin(time * (enragedSpiderActive ? 20 : 10)) * 0.22, 0, enragedSpiderActive ? 0.42 : 0.32);
        rightArm.rotation.set(-0.65 - Math.sin(time * (enragedSpiderActive ? 20 : 10)) * 0.22, 0, enragedSpiderActive ? -0.42 : -0.32);

        // Animate all 8 spider legs rapidly skittering & twitching!
        const rageBoost = enragedSpiderActive ? 1.55 : 1.0;
        const skitterRate = (isMoving ? 19 * Math.max(0.7, speed) : 9.5) * rageBoost;
        const skitterAmp = (isMoving ? 0.48 : 0.20) * (enragedSpiderActive ? 1.3 : 1.0);
        for (const leg of spiderLegs) {
          const s = Math.sin(time * skitterRate + leg.phase);
          const c = Math.cos(time * skitterRate + leg.phase);
          const twitch = Math.sin(time * (enragedSpiderActive ? 45 : 27) + leg.index * 3.1) * (enragedSpiderActive ? 0.10 : 0.05);
          leg.hipPivot.rotation.y = leg.baseYaw + s * skitterAmp * 0.65;
          leg.femurPivot.rotation.z = 0.55 + Math.max(0, c) * skitterAmp + twitch;
          leg.kneePivot.rotation.z = -1.92 - c * skitterAmp * 0.50;
        }

        if (enragedSpiderActive) {
          headGroup.rotation.y = Math.sin(time * 22.0) * 0.24;
          headGroup.rotation.z = Math.sin(time * 34.0) * 0.18;
          chitinAccentMat.emissiveIntensity = 1.15 + Math.sin(time * 24) * 0.55;
        } else {
          headGroup.rotation.y = Math.sin(time * 5.2) * 0.14;
          headGroup.rotation.z = Math.sin(time * 11.0) * 0.09;
          chitinAccentMat.emissiveIntensity = 0.55;
        }
      } else {
        // Normal articulated walking / idle
        const bob = isMoving ? Math.abs(Math.sin(time * strideRate)) * 0.07 : Math.sin(time * 2.4) * 0.014;
        bodyPivot.position.set(0, bob, 0);
        bodyPivot.rotation.x = isMoving ? 0.05 : 0;
        bodyPivot.rotation.z = isMoving ? Math.sin(time * strideRate) * 0.035 : 0;

        leftLeg.rotation.set(walkSwing, 0, 0);
        rightLeg.rotation.set(-walkSwing, 0, 0);
        leftArm.rotation.set(-walkSwing * 0.8, 0, 0.06);
        rightArm.rotation.set(walkSwing * 0.8, 0, -0.06);

        headGroup.rotation.y = isMoving
          ? Math.sin(time * strideRate * 0.5) * 0.07
          : Math.sin(time * 1.4) * 0.08;
        headGroup.rotation.z = Math.sin(time * 1.9) * 0.03;
      }

      // Keep 'Oma chi' name tag cleanly above her head/bunny ears/spider elevation
      const extraTagY = (spiderOn ? 0.44 : 0) + (currentOutfit === 'bunny_pj' ? 0.36 : 0);
      nameTag.position.set(0, 2.28 + extraTagY + Math.sin(time * 2.2) * 0.02, 0);
    }

    syncHpBarPos();

    // Bunny ear adorable floppy bounce
    if (bunnyEarsRefs.length > 0) {
      for (const ear of bunnyEarsRefs) {
        ear.tipPivot.rotation.x = ear.baseTipX + Math.sin(time * (isMoving ? 10 : 3.2) + ear.side) * 0.14;
      }
    }

    // Fursuit fluffy tail happy wag!
    if (fursuitTailPivot) {
      fursuitTailPivot.rotation.y = Math.sin(time * (isMoving ? 11 : 4.2)) * 0.42;
      fursuitTailPivot.rotation.x = 0.12 + Math.sin(time * 3.1) * 0.08;
    }

    // Gamer Chi RGB neon glow pulse
    if (gamerGlowMats.length > 0) {
      gamerGlowMats.forEach((m, idx) => {
        m.emissiveIntensity = 0.75 + Math.sin(time * 4.5 + idx * Math.PI) * 0.35;
      });
    }

    // Slime blobs jiggle & wobble
    if (slimeActive) {
      for (const b of slimeBlobs) {
        const pulse = 1 + Math.sin(time * 6.5 + b.phase) * 0.12;
        b.mesh.scale.set(b.sx * pulse, b.sy / pulse, b.sz * pulse);
        b.mesh.position.y = b.baseY + Math.sin(time * 4.2 + b.phase) * 0.018;
      }
    }

    // Level 100 & Enraged Spider pulsing crimson red lights, ground aura & orbiting embers
    if (redLightsActive) {
      const pulse = 0.5 + 0.5 * Math.sin(time * (enragedSpiderActive ? 11.5 : 5.2));
      crimsonLight.intensity = (enragedSpiderActive ? 6.5 : 4.8) + pulse * (enragedSpiderActive ? 4.5 : 3.2);
      const auraScale = 0.92 + pulse * 0.24;
      auraRing.scale.set(auraScale, auraScale, 1);
      auraDisc.scale.set(auraScale, auraScale, 1);
      auraRingMat.opacity = 0.55 + pulse * 0.35;

      for (const p of crimsonParticles) {
        const a = p.angle + time * p.speed * (enragedSpiderActive ? 1.8 : 1.0);
        const yCycle = ((p.baseY + time * (enragedSpiderActive ? 0.95 : 0.55)) % 2.2) + 0.15;
        p.mesh.position.set(Math.cos(a) * p.rad, yCycle, Math.sin(a) * p.rad);
        p.mesh.rotation.y = time * 2.4;
        p.mesh.rotation.x = time * 1.7;
      }
    }
  }

  // Apply initial options cleanly
  setOutfit(initialOutfit);
  setSpiderMode(initialSpider);
  setCreepy(initialCreepy, initialRedLights);
  if (initialSitting) setSitting(true);
  if (initialLying) setLying(true);
  if (initialEnragedSpider) setEnragedSpider(true);
  enableShadows(group, true, true);

  return {
    group,
    headGroup,
    torsoGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    outfitGroup,
    nameTag,
    hpBar,
    setOutfit,
    setSpiderMode,
    setEnragedSpider,
    setCreepy,
    setSlimeMode,
    setLying,
    setSitting,
    setHpBar,
    setUseCustomFace,
    setHitFlash,
    startRagdoll: ragdoll.startRagdoll,
    updateRagdoll: ragdoll.updateRagdoll,
    isRagdoll: ragdoll.isRagdoll,
    stopRagdoll: ragdoll.stopRagdoll,
    update
  };
}

// ---------------------------------------------------------------------------
// 2. OPA RUUD CHARACTER MODEL (Navy cap + checkered shirt + angry + spitting)
// ---------------------------------------------------------------------------

export function createOpaRuud(options = {}) {
  const { angry: initialAngry = false } = options;

  const faces = getFaceTextures();
  const proc = getProceduralTextures();

  const group = new THREE.Group();
  group.name = 'OpaRuud';

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // CRITICAL: Always crisp floating 'Opa Ruud' name tag right above his head!
  const nameTag = createNameTagSprite(CHARACTER_NAMES.opaRuud, {
    borderColor: '#60a5fa'
  });
  nameTag.position.set(0, 2.34, 0);
  group.add(nameTag);

  // Floating 3D HP bar sprite tucked neatly right below 'Opa Ruud' (visible when max > 1 && current > 0)
  const hpBar = createHpBarSprite(1, 1, { accentColor: '#60a5fa' });
  hpBar.position.set(0, 2.09, 0);
  group.add(hpBar);

  const skinColor = 0xe3b193;
  const silverHairColor = 0xdcd7d2;
  const navyCapColor = 0x262f52;

  const skinMat = makeMat(skinColor, { roughness: 0.72 });
  const hairMat = makeMat(silverHairColor, { roughness: 0.8 });
  const faceMat = makeMat(0xffffff, { map: faces.opaHead, roughness: 0.55 });
  const shirtMat = makeMat(0xffffff, {
    map: withTextureRepeat(proc.opaShirt, 2, 2),
    roughness: 0.72
  });
  const pantsMat = makeMat(0x4a4e57, { roughness: 0.78 });
  const shoeMat = makeMat(0x3b2a20, { roughness: 0.65 });
  const capMat = makeMat(navyCapColor, { roughness: 0.75 });

  // Sturdy Torso
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.18, 0);
  bodyPivot.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.64, 0.34), shirtMat);
  torsoGroup.add(torsoMesh);

  // White undershirt collar glimpse & silver shirt buttons matching omachi.jpg
  const collarWhite = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.35), makeMat(0xf8fafc));
  collarWhite.position.set(0, 0.29, 0.01);
  torsoGroup.add(collarWhite);

  const buttonMat = makeMat(0xe2e8f0, { roughness: 0.25, metalness: 0.6 });
  for (const by of [0.22, 0.08, -0.06, -0.20]) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.015, 8), buttonMat);
    btn.rotation.x = Math.PI * 0.5;
    btn.position.set(0, by, 0.174);
    torsoGroup.add(btn);
  }

  // Breast pocket
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.02), shirtMat);
  pocket.position.set(0.15, 0.08, 0.172);
  torsoGroup.add(pocket);

  // Belt & hips
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.065, 0.35), makeMat(0x2a1f18));
  belt.position.set(0, -0.31, 0);
  torsoGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.03), makeMat(0xd4af37, { metalness: 0.7, roughness: 0.3 }));
  buckle.position.set(0, -0.31, 0.18);
  torsoGroup.add(buckle);

  const hipMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.15, 0.32), pantsMat);
  hipMesh.position.set(0, -0.38, 0);
  torsoGroup.add(hipMesh);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.14, 12), skinMat);
  neck.position.set(0, 0.36, 0);
  torsoGroup.add(neck);

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.40, 0);
  torsoGroup.add(headGroup);

  // +Z face (material index 4) = Opa Ruud real photo!
  const headMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.56, 0.52),
    [skinMat, skinMat, hairMat, skinMat, faceMat, hairMat]
  );
  headMesh.position.set(0, 0.28, 0);
  headGroup.add(headMesh);

  // Ears & trimmed silver side hair
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), skinMat);
    ear.scale.set(0.55, 1.0, 0.75);
    ear.position.set(side * 0.285, 0.26, 0.02);
    headGroup.add(ear);

    const sideHair = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.32), hairMat);
    sideHair.position.set(side * 0.275, 0.38, -0.08);
    headGroup.add(sideHair);
  }

  // 3D Navy Baseball Cap with stitched crown & forward visor brim!
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.51, 0.0);
  headGroup.add(capGroup);

  const capCrown = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.16, 0.55), capMat);
  capCrown.position.set(0, 0.05, 0);
  capGroup.add(capCrown);

  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.285, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
  capDome.scale.set(1.02, 0.62, 1.0);
  capDome.position.set(0, 0.11, 0);
  capGroup.add(capDome);

  const capButton = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), capMat);
  capButton.position.set(0, 0.29, 0);
  capGroup.add(capButton);

  // Curved navy brim projecting over +Z (placed high enough so photo face stays 100% clear)
  const capBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.35, 0.032, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
    capMat
  );
  capBrim.position.set(0, -0.015, 0.12);
  capBrim.rotation.x = 0.08;
  capGroup.add(capBrim);

  // Angry effects group (glowing red brows, rising steam puffs, angry red light/aura)
  const angryGroup = new THREE.Group();
  angryGroup.visible = false;
  headGroup.add(angryGroup);

  const angryBrowMat = makeMat(0xff2222, {
    emissive: 0xff1111,
    emissiveIntensity: 1.4,
    roughness: 0.3
  });
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.04), angryBrowMat);
    brow.position.set(side * 0.115, 0.36, 0.278);
    brow.rotation.z = side * 0.34;
    angryGroup.add(brow);
  }

  const steamPuffs = [];
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.82
  });
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.075 + k * 0.02, 8, 8), steamMat);
      puff.position.set(side * 0.36, 0.46 + k * 0.12, 0);
      angryGroup.add(puff);
      steamPuffs.push({ mesh: puff, side, idx: k });
    }
  }

  const angryLight = new THREE.PointLight(0xff2211, 3.2, 8);
  angryLight.position.set(0, 0.4, 0.5);
  angryGroup.add(angryLight);

  // Spitting droplets group (Level 5 worm chocolate spit-out!)
  const spitGroup = new THREE.Group();
  spitGroup.position.set(0, 0.12, 0.28);
  spitGroup.visible = false;
  headGroup.add(spitGroup);

  const spitDrops = [];
  const spitMat = makeMat(0x84cc16, { emissive: 0x4d7c0f, emissiveIntensity: 0.4, roughness: 0.2 });
  for (let i = 0; i < 6; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 7), spitMat);
    spitGroup.add(d);
    spitDrops.push({ mesh: d, offset: i * 0.17, spreadX: (i - 2.5) * 0.09 });
  }

  // Articulated Arms & Legs
  function buildOpaArm(side) {
    const arm = new THREE.Group();
    arm.position.set(side * 0.39, 0.26, 0);

    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.30, 0.19), shirtMat);
    sleeve.position.set(0, -0.14, 0);
    arm.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.28, 0.145), skinMat);
    forearm.position.set(0, -0.41, 0);
    arm.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), skinMat);
    hand.position.set(0, -0.57, 0);
    arm.add(hand);
    return arm;
  }

  const leftArm = buildOpaArm(1);
  const rightArm = buildOpaArm(-1);
  torsoGroup.add(leftArm);
  torsoGroup.add(rightArm);

  function buildOpaLeg(side) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.16, 0.78, 0);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.38, 0.22), pantsMat);
    upper.position.set(0, -0.19, 0);
    leg.add(upper);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.30, 0.19), pantsMat);
    lower.position.set(0, -0.51, 0);
    leg.add(lower);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.12, 0.31), shoeMat);
    shoe.position.set(0, -0.72, 0.05);
    leg.add(shoe);
    return leg;
  }

  const leftLeg = buildOpaLeg(1);
  const rightLeg = buildOpaLeg(-1);
  bodyPivot.add(leftLeg);
  bodyPivot.add(rightLeg);

  // States
  let angryActive = !!initialAngry;
  let spittingActive = false;
  let hitFlashTimer = 0;

  function applyMoodTints() {
    if (spittingActive) {
      faceMat.color.setHex(0xb4e874);
      skinMat.color.setHex(0xaed878);
    } else if (angryActive) {
      faceMat.color.setHex(0xffc6c6);
      skinMat.color.setHex(0xe89a84);
    } else {
      faceMat.color.setHex(0xffffff);
      skinMat.color.setHex(skinColor);
    }
  }

  function setAngry(bool) {
    angryActive = !!bool;
    angryGroup.visible = angryActive;
    applyMoodTints();
  }

  function setSpitting(bool) {
    spittingActive = !!bool;
    spitGroup.visible = spittingActive;
    applyMoodTints();
  }

  function setHitFlash() {
    hitFlashTimer = 0.18;
  }

  function setHpBar(current, max) {
    hpBar.userData.update(current, max);
    hpBar.position.set(0, nameTag.position.y - 0.25, 0);
  }

  const flashMats = [shirtMat, pantsMat, capMat];

  const opaRagdoll = createRagdollController({
    group,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    nameTag,
    hpBar,
    defaultTagY: () => 2.34
  });

  function update(dt = 0.016, time = 0, isMoving = false, speed = 1) {
    const safeDt = Math.min(dt || 0.016, 0.1);
    if (opaRagdoll.isRagdoll()) {
      return;
    }

    if (hitFlashTimer > 0) {
      hitFlashTimer = Math.max(0, hitFlashTimer - safeDt);
      const intensity = (hitFlashTimer / 0.18) * 0.85;
      for (const m of flashMats) {
        m.emissive.setHex(0xff5555);
        m.emissiveIntensity = intensity;
      }
      faceMat.emissive.setHex(0xff5555);
      faceMat.emissiveIntensity = intensity;
    } else {
      for (const m of flashMats) {
        m.emissive.setHex(angryActive ? 0x3b0707 : 0x000000);
        m.emissiveIntensity = angryActive ? 0.35 : 0;
      }
      faceMat.emissive.setHex(angryActive ? 0x3b0505 : 0x000000);
      faceMat.emissiveIntensity = angryActive ? 0.3 : 0;
    }

    // Level 40 Full Mystery Clone Disguise for Opa Ruud!
    if (cloneDisguiseActive) {
      bodyPivot.visible = false;
      opaGeleGroup.visible = false;
      opaCloneDisguise.group.visible = true;
      nameTag.visible = false;
      opaCloneDisguise.update(dt, time, 1.7);
      hpBar.position.set(0, 2.32 + opaCloneDisguise.group.position.y, 0);
      return;
    }

    // Level 47 Full Gele Mannetje Disguise for Opa Ruud!
    if (geleDisguiseActive) {
      bodyPivot.visible = false;
      opaGeleGroup.visible = true;
      nameTag.visible = false;
      const sq = 1 + Math.sin(time * 7.2 + 2.1) * 0.11;
      opaGeleBody.scale.set(1.05 * sq, 1.38 / sq, 0.96 * sq);
      opaGeleGroup.position.y = Math.max(0, Math.sin(time * 6.0 + 2.1) * 0.28);
      hpBar.position.set(0, 2.32 + opaGeleGroup.position.y, 0);
      return;
    }

    const rate = (angryActive ? 9.5 : 7.0) * Math.max(0.5, speed);
    const swing = isMoving ? Math.sin(time * rate) * 0.65 : 0;

    bodyPivot.position.y = isMoving
      ? Math.abs(Math.sin(time * rate)) * (angryActive ? 0.10 : 0.065)
      : Math.sin(time * 2.1) * 0.014;
    bodyPivot.rotation.x = angryActive && isMoving ? 0.10 : isMoving ? 0.04 : 0;

    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;

    if (armedAk47Active) {
      // Aiming his AK-47 straight at the player!
      rightArm.rotation.x = -1.48;
      leftArm.rotation.x = -1.12;
    } else if (angryActive && isMoving) {
      // Reaching/chasing angry arms!
      leftArm.rotation.x = -0.85 + Math.sin(time * rate) * 0.35;
      rightArm.rotation.x = -0.85 - Math.sin(time * rate) * 0.35;
    } else {
      leftArm.rotation.x = -swing * 0.78;
      rightArm.rotation.x = swing * 0.78;
    }

    if (spittingActive) {
      // Horrified worm-chocolate head shake & spit droplets!
      headGroup.rotation.y = Math.sin(time * 26) * 0.42;
      headGroup.rotation.x = 0.22 + Math.sin(time * 14) * 0.12;
      for (const d of spitDrops) {
        const t = (time * 2.4 + d.offset) % 1.0;
        d.mesh.position.set(d.spreadX * t * 2.2, 0.04 - t * t * 0.45, t * 0.75);
        const sc = 1.0 - t * 0.6;
        d.mesh.scale.setScalar(sc);
      }
    } else {
      headGroup.rotation.y = isMoving
        ? Math.sin(time * rate * 0.5) * 0.06
        : Math.sin(time * 1.2) * 0.07;
      headGroup.rotation.x = angryActive ? -0.06 : 0;
    }

    if (angryActive) {
      angryLight.intensity = 2.6 + Math.sin(time * 10) * 1.0;
      for (const sp of steamPuffs) {
        const t = (time * 2.2 + sp.idx * 0.33) % 1.0;
        sp.mesh.position.set(
          sp.side * (0.34 + t * 0.34),
          0.38 + t * 0.48,
          Math.sin(time * 6 + sp.idx) * 0.04
        );
        const sc = 0.55 + t * 0.9;
        sp.mesh.scale.setScalar(sc);
      }
    }

    nameTag.position.set(0, 2.34 + Math.sin(time * 2.1) * 0.02, 0);
    hpBar.position.set(0, nameTag.position.y - 0.25, 0);
  }

  // 3D AK-47 rifle held by Opa Ruud when he goes FURIOUS after Oma chi dies!
  let armedAk47Active = false;
  const ak47Group = new THREE.Group();
  ak47Group.visible = false;
  const akSteel = makeMat(0x1f2937, { metalness: 0.78, roughness: 0.32 });
  const akWood = makeMat(0x9a3412, { roughness: 0.65 });
  const akRec = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.42), akSteel);
  const akStock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.28), akWood);
  akStock.position.set(0, -0.02, -0.32);
  const akHandguard = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.26), akWood);
  akHandguard.position.set(0, 0.01, 0.30);
  const akBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.44, 8), akSteel);
  akBarrel.rotation.x = Math.PI * 0.5;
  akBarrel.position.set(0, 0.02, 0.52);
  const akMag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.085), akSteel);
  akMag.position.set(0, -0.15, 0.12);
  akMag.rotation.x = 0.28;
  ak47Group.add(akRec, akStock, akHandguard, akBarrel, akMag);
  ak47Group.position.set(0, -0.58, 0.18);
  ak47Group.rotation.x = Math.PI * 0.48;
  rightArm.add(ak47Group);

  // Full Gele Mannetje disguise for Opa Ruud in Level 47 (100% identical to decoys until revealed!)
  let geleDisguiseActive = false;
  const opaGeleGroup = new THREE.Group();
  opaGeleGroup.visible = false;
  const ogYellow = makeMat(0xfacc15, { emissive: 0xca8a04, emissiveIntensity: 0.22, roughness: 0.22 });
  const ogWhite = makeMat(0xffffff, { roughness: 0.3 });
  const ogEye = makeMat(0x09090b, { roughness: 0.1 });
  const opaGeleBody = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), ogYellow);
  opaGeleBody.scale.set(1.05, 1.38, 0.96);
  opaGeleBody.position.set(0, 0.95, 0);
  const ogHead = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), ogYellow);
  ogHead.position.set(0, 1.66, 0);
  const ogOoze = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), ogWhite);
  ogOoze.position.set(0, 2.02, 0);
  opaGeleGroup.add(opaGeleBody, ogHead, ogOoze);
  for (const sx of [-0.11, 0.11]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), ogEye);
    e.position.set(sx, 1.72, 0.30);
    opaGeleGroup.add(e);
  }
  const ogSmile = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.022, 6, 12, Math.PI), ogEye);
  ogSmile.rotation.z = Math.PI;
  ogSmile.position.set(0, 1.56, 0.31);
  opaGeleGroup.add(ogSmile);
  for (const sx of [-0.46, 0.46]) {
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), ogYellow);
    a.position.set(sx, 1.04, 0);
    a.rotation.z = sx > 0 ? -0.45 : 0.45;
    opaGeleGroup.add(a);
  }
  for (const sx of [-0.20, 0.20]) {
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.40, 4, 8), ogYellow);
    l.position.set(sx, 0.32, 0);
    opaGeleGroup.add(l);
  }
  group.add(opaGeleGroup);

  // Full Mystery Clone disguise for Opa Ruud in Level 40!
  let cloneDisguiseActive = false;
  const opaCloneDisguise = createCloneDisguiseRig();
  opaCloneDisguise.group.visible = false;
  group.add(opaCloneDisguise.group);

  function setCloneDisguise(enabled) {
    cloneDisguiseActive = Boolean(enabled);
    if (cloneDisguiseActive) geleDisguiseActive = false;
    bodyPivot.visible = !cloneDisguiseActive && !geleDisguiseActive;
    opaCloneDisguise.group.visible = cloneDisguiseActive;
    opaGeleGroup.visible = geleDisguiseActive;
    nameTag.visible = !cloneDisguiseActive && !geleDisguiseActive;
    hpBar.position.set(0, (cloneDisguiseActive || geleDisguiseActive) ? 2.32 : 2.09, 0);
  }

  function setGeleDisguise(enabled) {
    geleDisguiseActive = Boolean(enabled);
    if (geleDisguiseActive) cloneDisguiseActive = false;
    bodyPivot.visible = !geleDisguiseActive && !cloneDisguiseActive;
    opaGeleGroup.visible = geleDisguiseActive;
    opaCloneDisguise.group.visible = cloneDisguiseActive;
    nameTag.visible = !geleDisguiseActive && !cloneDisguiseActive;
    hpBar.position.set(0, (geleDisguiseActive || cloneDisguiseActive) ? 2.32 : 2.09, 0);
  }

  function setArmedAk47(enabled) {
    armedAk47Active = Boolean(enabled);
    ak47Group.visible = armedAk47Active;
    if (armedAk47Active) {
      setGeleDisguise(false);
      setCloneDisguise(false);
      setAngry(true);
    }
  }

  setAngry(initialAngry);
  enableShadows(group, true, true);

  return {
    group,
    headGroup,
    torsoGroup,
    nameTag,
    hpBar,
    setAngry,
    setArmedAk47,
    setGeleDisguise,
    setCloneDisguise,
    setSpitting,
    setHitFlash,
    setHpBar,
    startRagdoll: opaRagdoll.startRagdoll,
    updateRagdoll: opaRagdoll.updateRagdoll,
    isRagdoll: opaRagdoll.isRagdoll,
    stopRagdoll: opaRagdoll.stopRagdoll,
    update
  };
}

// ---------------------------------------------------------------------------
// 3. DOGS: OZZY (Golden Retriever) & PEPPER (Chocolate Australian Labradoodle)
// ---------------------------------------------------------------------------

export function createDog(type = 'ozzy') {
  const isPepper = String(type).toLowerCase() === 'pepper';
  const group = new THREE.Group();
  group.name = isPepper ? 'Pepper' : 'Ozzy';

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const label = isPepper ? CHARACTER_NAMES.pepper : CHARACTER_NAMES.ozzy;
  const nameTag = createNameTagSprite(label, {
    borderColor: isPepper ? '#d97706' : '#fbbf24',
    scale: 0.88
  });
  nameTag.position.set(0, 1.32, 0);
  group.add(nameTag);

  const coatMat = makeMat(isPepper ? 0x5c3620 : 0xe5b255, { roughness: 0.86 });
  const accentCoatMat = makeMat(isPepper ? 0x6f4328 : 0xf6dca0, { roughness: 0.88 });
  const darkCurlMat = makeMat(0x462716, { roughness: 0.9 });
  const noseMat = makeMat(0x1f1713, { roughness: 0.35 });
  const eyeMat = makeMat(0x14100d, { roughness: 0.15 });
  const shineMat = makeMat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  const collarMat = makeMat(isPepper ? 0x14b8a6 : 0xef4444, { roughness: 0.5 });
  const tagMat = makeMat(0xfacc15, { metalness: 0.75, roughness: 0.25 });

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.54, 0);
  bodyPivot.add(torso);

  const mainBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.40, 0.34, 0.76),
    coatMat
  );
  torso.add(mainBody);

  // Fluffy chest ruff
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 10), accentCoatMat);
  chest.scale.set(0.95, 0.95, 0.75);
  chest.position.set(0, 0.0, 0.34);
  torso.add(chest);

  // For Pepper (Australian Labradoodle), layer cute curly fleece cluster puffs!
  if (isPepper) {
    const curlGeo = new THREE.SphereGeometry(0.115, 8, 8);
    const bodyCurls = [
      [0.16, 0.10, 0.22], [-0.16, 0.10, 0.22],
      [0.17, 0.06, 0.0], [-0.17, 0.06, 0.0],
      [0.15, 0.08, -0.24], [-0.15, 0.08, -0.24],
      [0, 0.17, 0.14], [0, 0.17, -0.10], [0, 0.15, -0.30],
      [0.13, -0.06, 0.15], [-0.13, -0.06, 0.15],
      [0.13, -0.06, -0.18], [-0.13, -0.06, -0.18]
    ];
    bodyCurls.forEach(([x, y, z], idx) => {
      const puff = new THREE.Mesh(curlGeo, idx % 3 === 0 ? darkCurlMat : idx % 2 === 0 ? accentCoatMat : coatMat);
      puff.position.set(x, y, z);
      torso.add(puff);
    });
  }

  // Collar + metal ID tag
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.032, 8, 16), collarMat);
  collar.position.set(0, 0.12, 0.33);
  collar.rotation.x = 0.55;
  torso.add(collar);

  const idTag = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 10), tagMat);
  idTag.rotation.x = Math.PI * 0.5;
  idTag.position.set(0, -0.03, 0.45);
  torso.add(idTag);

  // Head Group
  const head = new THREE.Group();
  head.position.set(0, 0.22, 0.42);
  torso.add(head);

  const skull = new THREE.Mesh(
    isPepper ? new THREE.SphereGeometry(0.20, 12, 10) : new THREE.BoxGeometry(0.32, 0.29, 0.32),
    coatMat
  );
  head.add(skull);

  if (isPepper) {
    // Curly doodle topknot & cheek puffs + round fluffy muzzle
    const hCurlGeo = new THREE.SphereGeometry(0.088, 8, 8);
    for (const [cx, cy, cz] of [
      [0, 0.18, 0.02], [-0.11, 0.15, 0.04], [0.11, 0.15, 0.04],
      [-0.14, 0.02, 0.08], [0.14, 0.02, 0.08], [0, 0.13, -0.10]
    ]) {
      const p = new THREE.Mesh(hCurlGeo, accentCoatMat);
      p.position.set(cx, cy, cz);
      head.add(p);
    }

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), accentCoatMat);
    snout.scale.set(1.05, 0.85, 1.15);
    snout.position.set(0, -0.04, 0.20);
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), noseMat);
    nose.position.set(0, -0.01, 0.32);
    head.add(nose);
  } else {
    // Golden Retriever long friendly golden snout & warm smile
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.24), accentCoatMat);
    snout.position.set(0, -0.04, 0.24);
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), noseMat);
    nose.position.set(0, 0.0, 0.36);
    head.add(nose);

    // Happy pink tongue peeking out!
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.08, 0.025), makeMat(0xf472b6));
    tongue.position.set(0, -0.12, 0.28);
    tongue.rotation.x = 0.25;
    head.add(tongue);
  }

  // Expressive eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eye.position.set(side * 0.095, 0.055, isPepper ? 0.165 : 0.155);
    head.add(eye);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), shineMat);
    glint.position.set(side * 0.102, 0.066, isPepper ? 0.19 : 0.18);
    head.add(glint);
  }

  // Floppy ears
  const ears = [];
  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.17, 0.09, 0.0);
    if (isPepper) {
      for (let k = 0; k < 3; k++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.075 - k * 0.008, 8, 8), k % 2 ? darkCurlMat : coatMat);
        puff.position.set(side * 0.02, -0.05 - k * 0.07, 0);
        earPivot.add(puff);
      }
    } else {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.14), makeMat(0xd49b3f, { roughness: 0.85 }));
      flap.position.set(side * 0.02, -0.11, -0.02);
      earPivot.add(flap);
    }
    earPivot.rotation.z = side * 0.15;
    head.add(earPivot);
    ears.push({ earPivot, side });
  }

  // Fluffy wagging tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.10, -0.38);
  torso.add(tailPivot);

  if (isPepper) {
    for (let k = 0; k < 4; k++) {
      const tp = new THREE.Mesh(new THREE.SphereGeometry(0.072 - k * 0.006, 8, 8), k % 2 ? accentCoatMat : coatMat);
      tp.position.set(0, k * 0.065, -0.06 - k * 0.065);
      tailPivot.add(tp);
    }
  } else {
    // Golden Retriever feathered curved tail
    const tailCore = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 6, 8), accentCoatMat);
    tailCore.rotation.x = -0.95;
    tailCore.position.set(0, 0.14, -0.18);
    tailPivot.add(tailCore);
  }

  // 4 Articulated Legs
  const legs = [];
  const legPositions = [
    { name: 'fl', x: 0.14, z: 0.26 },
    { name: 'fr', x: -0.14, z: 0.26 },
    { name: 'bl', x: 0.14, z: -0.26 },
    { name: 'br', x: -0.14, z: -0.26 }
  ];
  for (const lp of legPositions) {
    const leg = new THREE.Group();
    leg.position.set(lp.x, 0.42, lp.z);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.11), coatMat);
    mesh.position.set(0, -0.19, 0);
    leg.add(mesh);

    if (isPepper) {
      const cuff = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 8), accentCoatMat);
      cuff.position.set(0, -0.32, 0.01);
      leg.add(cuff);
    }
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.16), accentCoatMat);
    paw.position.set(0, -0.39, 0.03);
    leg.add(paw);

    bodyPivot.add(leg);
    legs.push({ ...lp, leg });
  }

  // Peeing effect: golden sparkling puddle + arc droplets!
  const peeGroup = new THREE.Group();
  peeGroup.visible = false;
  group.add(peeGroup);

  const puddleMat = new THREE.MeshBasicMaterial({
    map: getGoldenPuddleTexture(),
    transparent: true,
    opacity: 0.92,
    depthWrite: false
  });
  const puddle = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), puddleMat);
  puddle.rotation.x = -Math.PI * 0.5;
  puddle.position.set(0.42, 0.03, -0.24);
  peeGroup.add(puddle);

  const peeDrops = [];
  const peeDropMat = makeMat(0xfde047, { emissive: 0xfacc15, emissiveIntensity: 0.75, roughness: 0.15 });
  for (let i = 0; i < 6; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), peeDropMat);
    peeGroup.add(drop);
    peeDrops.push({ mesh: drop, phase: i / 6 });
  }

  let peeProgress = 0;

  function update(dt = 0.016, time = 0, isMoving = false, isPeeing = false) {
    const safeDt = Math.min(dt || 0.016, 0.1);

    // Tail always wags happily!
    tailPivot.rotation.y = Math.sin(time * (isMoving ? 14 : 9)) * 0.55;
    tailPivot.rotation.x = Math.sin(time * 5) * 0.12;

    if (isPeeing) {
      peeGroup.visible = true;
      peeProgress = Math.min(1, peeProgress + safeDt * 0.85);
      const puddleScale = 0.35 + peeProgress * 0.85 + Math.sin(time * 8) * 0.04;
      puddle.scale.set(puddleScale, puddleScale, 1);

      // Lift back-left hind leg!
      bodyPivot.rotation.z = -0.14;
      bodyPivot.position.y = 0;
      legs[0].leg.rotation.set(0, 0, 0);
      legs[1].leg.rotation.set(0, 0, 0);
      legs[2].leg.rotation.set(0.25, 0, 1.15); // lifted hind leg
      legs[3].leg.rotation.set(0, 0, 0);

      head.rotation.y = 0.32;
      head.rotation.x = 0.08;

      for (const d of peeDrops) {
        const t = (time * 2.2 + d.phase) % 1.0;
        d.mesh.position.set(0.14 + t * 0.30, 0.30 - t * t * 0.28, -0.24);
      }
    } else {
      peeGroup.visible = false;
      peeProgress = 0;
      bodyPivot.rotation.z = 0;

      const trot = isMoving ? Math.sin(time * 11.5) * 0.58 : 0;
      legs[0].leg.rotation.set(trot, 0, 0);
      legs[1].leg.rotation.set(-trot, 0, 0);
      legs[2].leg.rotation.set(-trot, 0, 0);
      legs[3].leg.rotation.set(trot, 0, 0);

      bodyPivot.position.y = isMoving
        ? Math.abs(Math.sin(time * 11.5)) * 0.055
        : Math.sin(time * 3.0) * 0.01;
      head.rotation.y = Math.sin(time * 1.8) * 0.14;
      head.rotation.x = Math.sin(time * 2.5) * 0.06;
    }

    for (const e of ears) {
      e.earPivot.rotation.z = e.side * (0.15 + Math.sin(time * (isMoving ? 11 : 2.5)) * 0.08);
    }

    nameTag.position.set(0, 1.32 + Math.sin(time * 2.4) * 0.02, 0);
  }

  enableShadows(group, true, true);

  return {
    group,
    nameTag,
    update
  };
}

// ---------------------------------------------------------------------------
// 4. CAT MODEL (Pointy ears, pink nose, whiskers, curved swishing tail, speech!)
// ---------------------------------------------------------------------------

const CAT_FUR_PATTERNS = [
  { name: 'orange_tabby', body: 0xf59e0b, belly: 0xfff7ed, accent: 0xc2410c, ear: 0xd97706, eye: 0x22c55e, style: 'stripes' },
  { name: 'tuxedo', body: 0x18181b, belly: 0xf8fafc, accent: 0xf8fafc, ear: 0x18181b, eye: 0xfacc15, style: 'tuxedo' },
  { name: 'calico', body: 0xf8fafc, belly: 0xffffff, accent: 0xea580c, accent2: 0x1c1917, ear: 0xea580c, eye: 0x22c55e, style: 'patches' },
  { name: 'siamese', body: 0xf5e6cc, belly: 0xfffbeb, accent: 0x451a03, ear: 0x3b1704, eye: 0x38bdf8, style: 'points' },
  { name: 'silver_stripe', body: 0x94a3b8, belly: 0xe2e8f0, accent: 0x334155, ear: 0x64748b, eye: 0x4ade80, style: 'stripes' },
  { name: 'snow_white', body: 0xf8fafc, belly: 0xffffff, accent: 0xe2e8f0, ear: 0xfef2f2, eye: 0x38bdf8, style: 'solid' },
  { name: 'black_panther', body: 0x111827, belly: 0x1f2937, accent: 0x09090b, ear: 0x111827, eye: 0x84cc16, style: 'solid' },
  { name: 'cinnamon', body: 0x9a5534, belly: 0xfde68a, accent: 0x7c2d12, ear: 0x7c2d12, eye: 0xf59e0b, style: 'stripes' },
  { name: 'tortoiseshell', body: 0x292524, belly: 0xd97706, accent: 0xf59e0b, accent2: 0x92400e, ear: 0x292524, eye: 0xfacc15, style: 'patches' },
  { name: 'ginger_white', body: 0xf97316, belly: 0xffffff, accent: 0xffffff, ear: 0xea580c, eye: 0x14b8a6, style: 'tuxedo' }
];
let _catFurCounter = 0;

export function createCat(options = {}) {
  const {
    furPattern = null,
    label = 'Cat',
    speechText = ''
  } = options;

  // Pick a different fur pattern every single time!
  const pat = furPattern
    ? (CAT_FUR_PATTERNS.find(p => p.name === furPattern) || CAT_FUR_PATTERNS[0])
    : CAT_FUR_PATTERNS[(_catFurCounter++ + Math.floor(Math.random() * CAT_FUR_PATTERNS.length)) % CAT_FUR_PATTERNS.length];

  const group = new THREE.Group();
  group.name = label || 'Cat';

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const furMat = makeMat(pat.body, { roughness: 0.78 });
  const bellyMat = makeMat(pat.belly, { roughness: 0.85 });
  const accentMat = makeMat(pat.accent, { roughness: 0.8 });
  const accent2Mat = makeMat(pat.accent2 ?? pat.accent, { roughness: 0.8 });
  const earFurMat = makeMat(pat.ear, { roughness: 0.78 });
  const pinkMat = makeMat(0xf472b6, { roughness: 0.55 });
  const eyeMat = makeMat(pat.eye, { emissive: pat.eye, emissiveIntensity: 0.35, roughness: 0.15 });
  const pupilMat = makeMat(0x09090b);
  const whiskerMat = makeMat(0xf8fafc, { roughness: 0.4 });

  // Sleek cat body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.48), furMat);
  body.position.set(0, 0.28, 0);
  bodyPivot.add(body);

  // Distinct fur markings: tabby stripes, calico patches, tuxedo bib, or siamese points!
  if (pat.style === 'stripes') {
    for (const sz of [-0.14, -0.02, 0.10]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 0.055), accentMat);
      stripe.position.set(0, 0.32, sz);
      bodyPivot.add(stripe);
    }
  } else if (pat.style === 'patches') {
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.16), accentMat);
    p1.position.set(0.06, 0.33, -0.08);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.15), accent2Mat);
    p2.position.set(-0.06, 0.32, 0.09);
    bodyPivot.add(p1, p2);
  } else if (pat.style === 'points') {
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), accentMat);
    mask.position.set(0, 0.43, 0.34);
    bodyPivot.add(mask);
  }

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), bellyMat);
  chest.position.set(0, 0.27, 0.22);
  bodyPivot.add(chest);

  // Cute rounded head
  const head = new THREE.Group();
  head.position.set(0, 0.44, 0.25);
  bodyPivot.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), furMat);
  skull.scale.set(1.06, 0.94, 0.98);
  head.add(skull);

  // Pointy ears + pink inner triangles
  const earRefs = [];
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(side * 0.10, 0.12, 0.01);
    ear.rotation.z = side * -0.22;

    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.13, 4), earFurMat);
    outer.rotation.y = Math.PI * 0.25;
    ear.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.085, 4), pinkMat);
    inner.rotation.y = Math.PI * 0.25;
    inner.position.set(0, -0.01, 0.02);
    ear.add(inner);

    head.add(ear);
    earRefs.push({ ear, side });
  }

  // Glossy green eyes with vertical slit pupils
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 8), eyeMat);
    eye.position.set(side * 0.062, 0.028, 0.128);
    head.add(eye);
    const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.036, 0.014), pupilMat);
    pupil.position.set(side * 0.062, 0.028, 0.152);
    head.add(pupil);
  }

  // Cute pink nose & cheek puffs
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.024, 3), pinkMat);
  nose.rotation.x = Math.PI * 0.5;
  nose.rotation.z = Math.PI;
  nose.position.set(0, -0.015, 0.152);
  head.add(nose);

  // 6 crisp whiskers (3 per side)
  for (const side of [-1, 1]) {
    for (let w = -1; w <= 1; w++) {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.15, 4), whiskerMat);
      whisker.rotation.z = Math.PI * 0.5 + side * w * 0.18;
      whisker.position.set(side * 0.125, -0.022 + w * 0.018, 0.13);
      head.add(whisker);
    }
  }

  // 4 dainty paws/legs
  const legs = [];
  for (const [lx, lz] of [[0.08, 0.16], [-0.08, 0.16], [0.08, -0.16], [-0.08, -0.16]]) {
    const leg = new THREE.Group();
    leg.position.set(lx, 0.21, lz);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.19, 8), furMat);
    shaft.position.set(0, -0.095, 0);
    leg.add(shaft);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), bellyMat);
    paw.scale.set(1, 0.65, 1.25);
    paw.position.set(0, -0.19, 0.015);
    leg.add(paw);
    bodyPivot.add(leg);
    legs.push(leg);
  }

  // Curved multi-segment swishing tail
  const tailBase = new THREE.Group();
  tailBase.position.set(0, 0.34, -0.23);
  bodyPivot.add(tailBase);

  const tailSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.18, 6, 8), furMat);
  tailSeg1.position.set(0, 0.09, -0.05);
  tailSeg1.rotation.x = -0.55;
  tailBase.add(tailSeg1);

  const tailMid = new THREE.Group();
  tailMid.position.set(0, 0.19, -0.12);
  tailBase.add(tailMid);

  const tailSeg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.16, 6, 8), furMat);
  tailSeg2.position.set(0, 0.09, -0.02);
  tailSeg2.rotation.x = 0.25;
  tailMid.add(tailSeg2);

  // Optional name tag
  let nameTag = null;
  if (label) {
    nameTag = createNameTagSprite(label, { borderColor: '#fb923c', scale: 0.76 });
    nameTag.position.set(0, 0.96, 0);
    group.add(nameTag);
  }

  // Optional speech bubble
  let speechSprite = null;
  function setSpeech(text) {
    if (speechSprite) {
      group.remove(speechSprite);
      speechSprite.material.map?.dispose();
      speechSprite.material.dispose();
      speechSprite = null;
    }
    if (text && String(text).trim()) {
      speechSprite = createSpeechBubbleSprite(text, { scale: 0.9 });
      speechSprite.position.set(0, nameTag ? 1.18 : 0.88, 0);
      group.add(speechSprite);
    }
  }

  if (speechText) {
    setSpeech(speechText);
  }

  function update(dt = 0.016, time = 0, isMoving = false) {
    const swing = isMoving ? Math.sin(time * 13) * 0.55 : 0;
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    legs[2].rotation.x = -swing;
    legs[3].rotation.x = swing;

    bodyPivot.position.y = isMoving ? Math.abs(Math.sin(time * 13)) * 0.04 : 0;
    head.rotation.y = Math.sin(time * 2.2) * 0.18;

    // Graceful S-curve tail swish
    tailBase.rotation.z = Math.sin(time * 3.8) * 0.35;
    tailMid.rotation.z = Math.sin(time * 3.8 - 0.9) * 0.45;

    // Occasional ear twitch
    const twitch = Math.sin(time * 7.5) > 0.92 ? 0.22 : 0;
    earRefs[0].ear.rotation.z = 0.22 + twitch;
  }

  enableShadows(group, true, true);

  return {
    group,
    nameTag,
    setSpeech,
    update
  };
}

// ---------------------------------------------------------------------------
// 5. STORK MODEL (White body, black wing tips, long orange legs & sharp beak)
// ---------------------------------------------------------------------------

export function createStork() {
  const group = new THREE.Group();
  group.name = 'Stork';

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const nameTag = createNameTagSprite(CHARACTER_NAMES.stork, {
    borderColor: '#fb923c',
    scale: 0.85
  });
  nameTag.position.set(0, 1.92, 0);
  group.add(nameTag);

  const whiteMat = makeMat(0xf8fafc, { roughness: 0.7 });
  const blackMat = makeMat(0x111827, { roughness: 0.65 });
  const orangeMat = makeMat(0xf97316, { roughness: 0.5 });

  // Long thin orange legs
  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11, 0.72, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.018, 0.70, 8), orangeMat);
    shin.position.set(0, -0.35, 0);
    leg.add(shin);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), orangeMat);
    knee.position.set(0, -0.34, 0.015);
    leg.add(knee);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.18), orangeMat);
    foot.position.set(0, -0.705, 0.045);
    leg.add(foot);
    bodyPivot.add(leg);
    legs.push(leg);
  }

  // Oval white torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), whiteMat);
  torso.scale.set(0.85, 0.85, 1.48);
  torso.position.set(0, 0.88, 0);
  bodyPivot.add(torso);

  // Jet-black tail feathers
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 6), blackMat);
  tail.rotation.x = -Math.PI * 0.62;
  tail.position.set(0, 0.84, -0.45);
  bodyPivot.add(tail);

  // Flapping white wings with black primary tips!
  const wings = [];
  for (const side of [-1, 1]) {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(side * 0.21, 0.94, 0.02);

    const innerWing = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.44), whiteMat);
    innerWing.position.set(side * 0.04, -0.04, -0.04);
    wingPivot.add(innerWing);

    const blackTip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.20, 0.28), blackMat);
    blackTip.position.set(side * 0.05, -0.08, -0.34);
    wingPivot.add(blackTip);

    bodyPivot.add(wingPivot);
    wings.push({ wingPivot, side });
  }

  // Long slender neck + small head + sharp long orange beak
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 1.00, 0.26);
  bodyPivot.add(neckGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.078, 0.46, 10), whiteMat);
  neck.position.set(0, 0.21, 0.05);
  neck.rotation.x = 0.22;
  neckGroup.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.46, 0.12);
  neckGroup.add(head);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), whiteMat);
  head.add(headSphere);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), blackMat);
    eye.position.set(side * 0.088, 0.025, 0.055);
    head.add(eye);
  }

  // Sharp long orange beak pointing +Z
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.38, 8), orangeMat);
  beak.rotation.x = Math.PI * 0.5;
  beak.position.set(0, -0.01, 0.27);
  head.add(beak);

  function update(dt = 0.016, time = 0, excited = false) {
    if (excited) {
      // Joyful wing flapping + excited little hops!
      const hop = Math.abs(Math.sin(time * 9.5)) * 0.22;
      bodyPivot.position.y = hop;
      for (const w of wings) {
        w.wingPivot.rotation.z = w.side * (0.45 + Math.sin(time * 18) * 0.72);
      }
      neckGroup.rotation.x = Math.sin(time * 12) * 0.18;
      head.rotation.x = Math.sin(time * 16) * 0.15;
    } else {
      bodyPivot.position.y = 0;
      for (const w of wings) {
        w.wingPivot.rotation.z = w.side * (0.04 + Math.sin(time * 2.2) * 0.03);
      }
      neckGroup.rotation.x = Math.sin(time * 1.6) * 0.09;
      head.rotation.y = Math.sin(time * 1.1) * 0.18;
      head.rotation.x = 0;
    }
    nameTag.position.set(0, 1.92 + bodyPivot.position.y, 0);
  }

  enableShadows(group, true, true);

  return {
    group,
    nameTag,
    update
  };
}

// ---------------------------------------------------------------------------
// 6. FISH MODEL (Stylized Koi / Goldfish with swishing tail fin)
// ---------------------------------------------------------------------------

export function createFish(color = 0xff6b2b) {
  const group = new THREE.Group();
  group.name = 'Fish';

  const bodyMat = makeMat(color, { roughness: 0.25, metalness: 0.08 });
  const finMat = makeMat(0xfff1d6, { roughness: 0.35, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const eyeWhite = makeMat(0xffffff);
  const eyePupil = makeMat(0x0f172a);

  const swimPivot = new THREE.Group();
  group.add(swimPivot);

  // Plump teardrop fish body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bodyMat);
  body.scale.set(0.72, 0.92, 1.75);
  swimPivot.add(body);

  // Koi white patch
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), finMat);
  spot.scale.set(0.82, 0.85, 0.9);
  spot.position.set(0, 0.025, 0.02);
  swimPivot.add(spot);

  // Dorsal & pectoral fins
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 4), finMat);
  dorsal.rotation.x = -0.5;
  dorsal.scale.set(0.25, 1, 1.3);
  dorsal.position.set(0, 0.115, -0.02);
  swimPivot.add(dorsal);

  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 0.07), finMat);
    fin.position.set(side * 0.09, -0.02, 0.04);
    fin.rotation.y = side * 0.7;
    fin.rotation.z = side * -0.35;
    swimPivot.add(fin);

    // Big cute eyes
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeWhite);
    eye.position.set(side * 0.062, 0.025, 0.11);
    swimPivot.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), eyePupil);
    pupil.position.set(side * 0.076, 0.025, 0.122);
    swimPivot.add(pupil);
  }

  // Swishing fan tail fin
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -0.175);
  swimPivot.add(tailPivot);

  const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.16, 4), finMat);
  tailFin.rotation.x = Math.PI * 0.5;
  tailFin.scale.set(0.22, 1, 1.15);
  tailFin.position.set(0, 0, -0.065);
  tailPivot.add(tailFin);

  function update(dt = 0.016, time = 0) {
    tailPivot.rotation.y = Math.sin(time * 11) * 0.52;
    swimPivot.rotation.y = Math.sin(time * 11 - 0.8) * 0.12;
    swimPivot.position.y = Math.sin(time * 3.5) * 0.025;
  }

  enableShadows(group, true, true);

  return {
    group,
    update
  };
}

// ---------------------------------------------------------------------------
// 7. NEIGHBOR NPC (Friendly green sweater, glasses, 'Neighbor' tag, speech)
// ---------------------------------------------------------------------------

export function createNeighbor() {
  const group = new THREE.Group();
  group.name = 'Neighbor';

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const nameTag = createNameTagSprite(CHARACTER_NAMES.neighbor, {
    borderColor: '#4ade80'
  });
  nameTag.position.set(0, 2.24, 0);
  group.add(nameTag);

  const skinMat = makeMat(0xe7ba9b, { roughness: 0.72 });
  const hairMat = makeMat(0x5c3c24, { roughness: 0.85 });
  const sweaterMat = makeMat(0x2d7a4f, { roughness: 0.82 });
  const collarMat = makeMat(0xf8fafc, { roughness: 0.7 });
  const pantsMat = makeMat(0xa89274, { roughness: 0.78 });
  const shoeMat = makeMat(0x4a3222, { roughness: 0.65 });
  const glassesMat = makeMat(0x1f2937, { roughness: 0.25, metalness: 0.55 });
  const lensMat = makeMat(0xe0f2fe, { transparent: true, opacity: 0.42, roughness: 0.08 });

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 1.12, 0);
  bodyPivot.add(torso);

  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.30), sweaterMat);
  torso.add(torsoMesh);

  const whiteCollar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.31), collarMat);
  whiteCollar.position.set(0, 0.27, 0.01);
  torso.add(whiteCollar);

  const hip = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.14, 0.28), pantsMat);
  hip.position.set(0, -0.34, 0);
  torso.add(hip);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.13, 10), skinMat);
  neck.position.set(0, 0.34, 0);
  torso.add(neck);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.38, 0);
  torso.add(head);

  const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.50, 0.46), skinMat);
  headBox.position.set(0, 0.26, 0);
  head.add(headBox);

  // Hair cap
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.16, 0.49), hairMat);
  hairTop.position.set(0, 0.48, -0.01);
  head.add(hairTop);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.34, 0.12), hairMat);
  hairBack.position.set(0, 0.30, -0.21);
  head.add(hairBack);

  // Friendly sculpted eyes, rosy cheeks, cheerful smile
  const eyeMat = makeMat(0x111827);
  const cheekMat = makeMat(0xfda4af, { roughness: 0.8 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    eye.position.set(side * 0.10, 0.29, 0.235);
    head.add(eye);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), cheekMat);
    cheek.scale.set(1, 0.65, 0.35);
    cheek.position.set(side * 0.15, 0.21, 0.232);
    head.add(cheek);

    // Round glasses frames & lenses
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 16), glassesMat);
    rim.position.set(side * 0.10, 0.29, 0.252);
    head.add(rim);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.062, 14), lensMat);
    lens.position.set(side * 0.10, 0.29, 0.250);
    head.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.014, 0.014), glassesMat);
  bridge.position.set(0, 0.30, 0.252);
  head.add(bridge);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, 0.06), skinMat);
  nose.position.set(0, 0.23, 0.25);
  head.add(nose);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), makeMat(0x7c2d12));
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.175, 0.235);
  head.add(smile);

  // Arms & Legs
  const leftArm = new THREE.Group();
  leftArm.position.set(0.34, 0.24, 0);
  const laMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.50, 0.15), sweaterMat);
  laMesh.position.set(0, -0.24, 0);
  leftArm.add(laMesh);
  const laHand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), skinMat);
  laHand.position.set(0, -0.52, 0);
  leftArm.add(laHand);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(-0.34, 0.24, 0);
  const raMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.50, 0.15), sweaterMat);
  raMesh.position.set(0, -0.24, 0);
  rightArm.add(raMesh);
  const raHand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), skinMat);
  raHand.position.set(0, -0.52, 0);
  rightArm.add(raHand);
  torso.add(rightArm);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.66, 0.19), pantsMat);
    leg.position.set(side * 0.14, 0.43, 0);
    bodyPivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.28), shoeMat);
    shoe.position.set(side * 0.14, 0.055, 0.045);
    bodyPivot.add(shoe);
  }

  let speechSprite = null;
  function setSpeech(text) {
    if (speechSprite) {
      group.remove(speechSprite);
      speechSprite.material.map?.dispose();
      speechSprite.material.dispose();
      speechSprite = null;
    }
    if (text && String(text).trim()) {
      speechSprite = createSpeechBubbleSprite(text, { scale: 1.0 });
      speechSprite.position.set(0, 2.52, 0);
      group.add(speechSprite);
    }
  }

  function update(dt = 0.016, time = 0) {
    bodyPivot.position.y = Math.sin(time * 2.0) * 0.014;
    head.rotation.y = Math.sin(time * 1.1) * 0.16;
    // Friendly polite wave with left arm
    const wavePhase = Math.sin(time * 0.7);
    if (wavePhase > 0.35) {
      leftArm.rotation.z = 2.4 + Math.sin(time * 9) * 0.25;
      leftArm.rotation.x = -0.25;
    } else {
      leftArm.rotation.z = 0.08;
      leftArm.rotation.x = 0;
    }
  }

  enableShadows(group, true, true);

  return {
    group,
    nameTag,
    setSpeech,
    update
  };
}

// ---------------------------------------------------------------------------
// 8. SPORTY BLUE & RED 3D CAR (~4.0m long x 2.0m wide, facing +Z)
// ---------------------------------------------------------------------------

export function createCar() {
  const group = new THREE.Group();
  group.name = 'Car';

  const bluePaint = makeMat(0x2563eb, { roughness: 0.24, metalness: 0.45 });
  const redStripe = makeMat(0xdc2626, { roughness: 0.28, metalness: 0.35 });
  const darkTrim = makeMat(0x1f2937, { roughness: 0.65, metalness: 0.2 });
  const glassMat = makeMat(0x93c5fd, { roughness: 0.1, metalness: 0.65, transparent: true, opacity: 0.78 });
  const chromeMat = makeMat(0xe2e8f0, { roughness: 0.2, metalness: 0.85 });
  const headlightMat = makeMat(0xfef08a, { emissive: 0xfde047, emissiveIntensity: 1.5, roughness: 0.15 });
  const taillightMat = makeMat(0xef4444, { emissive: 0xdc2626, emissiveIntensity: 1.3, roughness: 0.2 });
  const tireMat = makeMat(0x18181b, { roughness: 0.85 });

  // Lower chassis (~4.0m long x 1.98m wide)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.56, 4.02), bluePaint);
  chassis.position.set(0, 0.60, 0);
  group.add(chassis);

  // Sporty crimson racing stripes down hood, roof & trunk
  const stripeHood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 4.04), redStripe);
  stripeHood.position.set(0, 0.885, 0);
  group.add(stripeHood);

  // Red sporty side skirts
  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 2.3), redStripe);
    skirt.position.set(side * 0.99, 0.38, 0);
    group.add(skirt);
  }

  // Front & rear bumpers + front grille
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 0.20), darkTrim);
  frontBumper.position.set(0, 0.42, 2.02);
  group.add(frontBumper);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 0.20), darkTrim);
  rearBumper.position.set(0, 0.42, -2.02);
  group.add(rearBumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 0.06), darkTrim);
  grille.position.set(0, 0.60, 2.01);
  group.add(grille);

  // Cabin & greenhouse windows
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.58, 1.95), bluePaint);
  cabin.position.set(0, 1.15, -0.15);
  group.add(cabin);

  const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 1.97), redStripe);
  roofStripe.position.set(0, 1.445, -0.15);
  group.add(roofStripe);

  // Sloped windshield (+Z) & rear window (-Z) + side windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.50, 0.08), glassMat);
  windshield.position.set(0, 1.12, 0.85);
  windshield.rotation.x = -0.34;
  group.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 0.08), glassMat);
  rearGlass.position.set(0, 1.12, -1.14);
  rearGlass.rotation.x = 0.34;
  group.add(rearGlass);

  for (const side of [-1, 1]) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 1.62), glassMat);
    sideGlass.position.set(side * 0.835, 1.14, -0.15);
    group.add(sideGlass);

    // Side mirrors
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), redStripe);
    mirror.position.set(side * 1.04, 0.96, 0.64);
    group.add(mirror);
  }

  // Sporty rear spoiler
  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.14), darkTrim);
    strut.position.set(side * 0.64, 0.98, -1.82);
    group.add(strut);
  }
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.07, 0.30), redStripe);
  wing.position.set(0, 1.12, -1.86);
  wing.rotation.x = 0.12;
  group.add(wing);

  // Glowing yellow headlights (+Z) & glowing red taillights (-Z)
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), headlightMat);
    hl.position.set(side * 0.68, 0.68, 2.00);
    group.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.16, 0.08), taillightMat);
    tl.position.set(side * 0.68, 0.68, -2.00);
    group.add(tl);
  }

  // 4 Wheels (front pair steer, all 4 rotate!)
  const wheels = [];
  const frontSteerPivots = [];
  const wheelCoords = [
    { x: 0.98, z: 1.28, front: true },
    { x: -0.98, z: 1.28, front: true },
    { x: 0.98, z: -1.28, front: false },
    { x: -0.98, z: -1.28, front: false }
  ];
  const wheelRadius = 0.36;

  for (const wc of wheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wc.x, wheelRadius, wc.z);
    group.add(steerPivot);

    const spinGroup = new THREE.Group();
    steerPivot.add(spinGroup);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.28, 18),
      tireMat
    );
    tire.rotation.z = Math.PI * 0.5;
    spinGroup.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius * 0.6, wheelRadius * 0.6, 0.30, 12),
      chromeMat
    );
    rim.rotation.z = Math.PI * 0.5;
    spinGroup.add(rim);

    // Spoke bar so wheel spin is unmistakably visible
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.08, wheelRadius * 1.15), redStripe);
    spinGroup.add(spoke);

    wheels.push(spinGroup);
    if (wc.front) frontSteerPivots.push(steerPivot);
  }

  // Floating bobbing prompt marker above roof
  const promptMarker = new THREE.Group();
  promptMarker.position.set(0, 2.08, 0);
  const markerMat = makeMat(0xfacc15, { emissive: 0xeab308, emissiveIntensity: 0.8, roughness: 0.25 });
  const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.34, 8), markerMat);
  arrowCone.rotation.x = Math.PI;
  promptMarker.add(arrowCone);
  group.add(promptMarker);

  let animTime = 0;

  function update(dt = 0.016, speed = 0, steer = 0) {
    const safeDt = Math.min(dt || 0.016, 0.1);
    animTime += safeDt;

    const spinDelta = (speed * safeDt) / wheelRadius;
    for (const w of wheels) {
      w.rotation.x += spinDelta;
    }

    const clampedSteer = Math.max(-0.55, Math.min(0.55, steer));
    for (const sp of frontSteerPivots) {
      sp.rotation.y = clampedSteer;
    }

    promptMarker.position.y = 2.08 + Math.sin(animTime * 4.0) * 0.12;
    promptMarker.rotation.y = animTime * 1.8;
  }

  enableShadows(group, true, true);

  return {
    group,
    wheels,
    promptMarker,
    update
  };
}

// ---------------------------------------------------------------------------
// 9. FIRST-PERSON GUN & ITEM VIEWMODELS
// ---------------------------------------------------------------------------

export function createGunViewmodel(gunId = 'shotgun', characterId = 'default') {
  const id = String(gunId || 'shotgun');
  const charId = String(characterId || 'default');
  const group = new THREE.Group();
  group.name = `Viewmodel_${id}_${charId}`;

  // Bottom-right camera view for weapons/tools; centered bottom view for two-handed items
  const isTwoHanded = id === 'empty' || id === 'cat';
  if (isTwoHanded) {
    group.position.set(0, -0.30, -0.55);
  } else {
    group.position.set(0.32, -0.28, -0.55);
  }

  const rig = new THREE.Group();
  group.add(rig);

  let muzzleOffset = new THREE.Vector3(0, 0.05, -0.64);
  let customAnimate = null;

  const steelMat = makeMat(0x2d333b, { roughness: 0.35, metalness: 0.78 });
  const darkMetal = makeMat(0x181c22, { roughness: 0.42, metalness: 0.65 });
  const walnutMat = makeMat(0x6b3e22, { roughness: 0.68, metalness: 0.06 });
  const brassMat = makeMat(0xeab308, { roughness: 0.25, metalness: 0.85 });

  // Match first-person hands/paws/claws/sleeves to the player's equipped character skin!
  const SKIN_HAND_PALETTES = {
    default:        { hand: 0xe8b896, sleeve: 0x10b981, claw: null, glow: null, cuff: null },
    pigeon:         { hand: 0x64748b, sleeve: 0x475569, claw: 0xf97316, glow: null, cuff: 0x10b981 },
    protogen:       { hand: 0x111827, sleeve: 0xf8fafc, claw: 0x22d3ee, glow: 0x06b6d4, cuff: 0x22d3ee },
    molly:          { hand: 0xffffff, sleeve: 0xf97316, claw: 0xfda4af, glow: null, cuff: 0x18181b },
    ozzy:           { hand: 0xf59e0b, sleeve: 0xd97706, claw: 0x78350f, glow: null, cuff: 0xfde68a },
    pepper:         { hand: 0x78350f, sleeve: 0x5c2d16, claw: 0x29150a, glow: null, cuff: 0x92400e },
    chinese_dragon: { hand: 0xffffff, sleeve: 0xf0f9ff, claw: 0xfacc15, glow: 0xe0f2fe, cuff: 0xfacc15 }
  };
  const pal = SKIN_HAND_PALETTES[charId] || SKIN_HAND_PALETTES.default;
  const skinMat = makeMat(pal.hand, {
    roughness: charId === 'chinese_dragon' ? 0.18 : 0.72,
    emissive: pal.glow || 0x000000,
    emissiveIntensity: charId === 'chinese_dragon' ? 0.85 : pal.glow ? 0.35 : 0
  });
  const sleeveMat = makeMat(pal.sleeve, {
    roughness: charId === 'chinese_dragon' ? 0.2 : 0.75,
    emissive: charId === 'chinese_dragon' ? 0xe0f2fe : 0x000000,
    emissiveIntensity: charId === 'chinese_dragon' ? 0.7 : 0
  });
  const clawMat = pal.claw ? makeMat(pal.claw, {
    roughness: 0.22,
    metalness: charId === 'chinese_dragon' ? 0.75 : 0.2,
    emissive: (charId === 'chinese_dragon' || charId === 'protogen') ? pal.claw : 0x000000,
    emissiveIntensity: (charId === 'chinese_dragon' || charId === 'protogen') ? 0.85 : 0
  }) : skinMat;

  function makePlayerHand(side = 1) {
    const h = new THREE.Group();
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.32), sleeveMat);
    forearm.position.set(0, -0.04, 0.18);
    h.add(forearm);
    if (pal.cuff) {
      const cuffMat = makeMat(pal.cuff, {
        roughness: 0.28,
        emissive: (charId === 'chinese_dragon' || charId === 'protogen') ? pal.cuff : 0x000000,
        emissiveIntensity: (charId === 'chinese_dragon' || charId === 'protogen') ? 0.9 : 0
      });
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.122, 0.045), cuffMat);
      cuff.position.set(0, -0.036, 0.035);
      h.add(cuff);
    }
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.13), skinMat);
    palm.position.set(0, -0.01, -0.02);
    h.add(palm);
    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.06, 4, 6), skinMat);
      finger.rotation.x = Math.PI * 0.5;
      finger.position.set(-0.036 + f * 0.024, 0.005, -0.105);
      h.add(finger);
      if (pal.claw) {
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.045, 5), clawMat);
        tip.rotation.x = -Math.PI * 0.5;
        tip.position.set(-0.036 + f * 0.024, 0.006, -0.145);
        h.add(tip);
      }
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.05, 4, 6), skinMat);
    thumb.rotation.x = Math.PI * 0.45;
    thumb.rotation.z = side * 0.55;
    thumb.position.set(side * -0.062, 0.01, -0.04);
    h.add(thumb);
    if (charId === 'chinese_dragon') {
      const starGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), clawMat);
      starGem.position.set(0, 0.055, 0.035);
      h.add(starGem);
    }
    return h;
  }

  if (id === 'shotgun') {
    // Classic pump-action shotgun: dark steel twin/stacked barrel, walnut stock & pump grip, brass bead sight
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.115, 0.28), darkMetal);
    receiver.position.set(0, 0.02, 0.06);
    rig.add(receiver);

    const topBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.62, 12), steelMat);
    topBarrel.rotation.x = Math.PI * 0.5;
    topBarrel.position.set(0, 0.06, -0.34);
    rig.add(topBarrel);

    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 12), darkMetal);
    magTube.rotation.x = Math.PI * 0.5;
    magTube.position.set(0, 0.01, -0.29);
    rig.add(magTube);

    // Ribbed walnut pump grip
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.20, 10), walnutMat);
    pump.rotation.x = Math.PI * 0.5;
    pump.position.set(0, 0.005, -0.26);
    rig.add(pump);

    // Walnut stock
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.12, 0.30), walnutMat);
    stock.position.set(0, -0.035, 0.29);
    stock.rotation.x = -0.18;
    rig.add(stock);

    // Front brass bead sight
    const sight = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), brassMat);
    sight.position.set(0, 0.092, -0.62);
    rig.add(sight);

    muzzleOffset.set(0, 0.06, -0.66);
  } else if (id === 'explosion') {
    // Chunky red/orange rocket-launcher shotgun with caution stripes, flared bell & pulsing orange core!
    const redMat = makeMat(0xef4444, { roughness: 0.35, metalness: 0.3 });
    const orangeMat = makeMat(0xf97316, { roughness: 0.35, metalness: 0.25 });
    const cautionMat = makeMat(0xffffff, { map: getCautionTexture(), roughness: 0.45 });
    const coreMat = makeMat(0xff6b00, { emissive: 0xff5500, emissiveIntensity: 1.8, roughness: 0.15 });

    const mainTube = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.58, 14), redMat);
    mainTube.rotation.x = Math.PI * 0.5;
    mainTube.position.set(0, 0.04, -0.14);
    rig.add(mainTube);

    // Caution hazard band
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.14, 14), cautionMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.set(0, 0.04, -0.18);
    rig.add(band);

    // Wide flared rocket muzzle bell
    const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.072, 0.17, 14), darkMetal);
    flare.rotation.x = Math.PI * 0.5;
    flare.position.set(0, 0.04, -0.50);
    rig.add(flare);

    // Glowing orange plasma core visible inside barrel & side chamber
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), coreMat);
    core.position.set(0, 0.04, -0.45);
    rig.add(core);

    const sideCanister = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 10), orangeMat);
    sideCanister.rotation.x = Math.PI * 0.5;
    sideCanister.position.set(-0.088, 0.02, -0.12);
    rig.add(sideCanister);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.15, 0.075), darkMetal);
    grip.position.set(0, -0.09, 0.06);
    grip.rotation.x = 0.22;
    rig.add(grip);

    muzzleOffset.set(0, 0.04, -0.60);
    customAnimate = (time) => {
      coreMat.emissiveIntensity = 1.4 + Math.sin(time * 9) * 0.6;
    };
  } else if (id === 'confetti') {
    // Bright pink/gold party cannon with carnival stripes, gold stars & colorful confetti peeking out!
    const pinkMat = makeMat(0xec4899, { roughness: 0.35, metalness: 0.2 });
    const goldMat = makeMat(0xfacc15, { roughness: 0.25, metalness: 0.72 });
    const carnivalMat = makeMat(0xffffff, { map: getCarnivalTexture(), roughness: 0.42 });

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.056, 0.56, 16), carnivalMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.04, -0.18);
    rig.add(barrel);

    // Gold decorative rim rings
    for (const [rz, rr] of [[-0.45, 0.102], [-0.04, 0.068]]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.014, 8, 18), goldMat);
      ring.position.set(0, 0.04, rz);
      rig.add(ring);
    }

    // Star decals around the cannon rim
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), goldMat);
      star.position.set(Math.cos(ang) * 0.098, 0.04 + Math.sin(ang) * 0.098, -0.34);
      rig.add(star);
    }

    // Colorful 3D confetti squares peeking right out the muzzle!
    const confettiColors = [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15, 0xa855f7, 0x06b6d4];
    const confRefs = [];
    for (let i = 0; i < 7; i++) {
      const cm = makeMat(confettiColors[i % confettiColors.length], { side: THREE.DoubleSide, emissive: confettiColors[i % confettiColors.length], emissiveIntensity: 0.25 });
      const piece = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.045), cm);
      const a = (i / 7) * Math.PI * 2;
      piece.position.set(Math.cos(a) * 0.045, 0.04 + Math.sin(a) * 0.045, -0.49 - (i % 2) * 0.04);
      piece.rotation.set(i, i * 0.7, i * 0.5);
      rig.add(piece);
      confRefs.push(piece);
    }

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.07), pinkMat);
    handle.position.set(0, -0.08, 0.06);
    handle.rotation.x = 0.2;
    rig.add(handle);

    muzzleOffset.set(0, 0.04, -0.54);
    customAnimate = (time) => {
      confRefs.forEach((c, idx) => {
        c.rotation.z = time * 2.5 + idx;
      });
    };
  } else if (id === 'show_yourself') {
    // Sleek purple & crimson arcane blaster with glowing violet crystal chamber & spider-fang muzzle prongs!
    const arcaneBody = makeMat(0x2e1065, { roughness: 0.3, metalness: 0.55 });
    const crimsonMat = makeMat(0xdc2626, { roughness: 0.32, metalness: 0.35, emissive: 0x7f1d1d, emissiveIntensity: 0.6 });
    const crystalMat = makeMat(0xc084fc, {
      roughness: 0.1,
      metalness: 0.15,
      emissive: 0x9333ea,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.9
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.38), arcaneBody);
    chassis.position.set(0, 0.03, -0.08);
    rig.add(chassis);

    // Side rails exposing central floating glowing violet crystal!
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.035, 0.42), crimsonMat);
      rail.position.set(side * 0.062, 0.045, -0.26);
      rig.add(rail);
    }

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), crystalMat);
    crystal.scale.set(0.85, 0.85, 1.5);
    crystal.position.set(0, 0.045, -0.28);
    rig.add(crystal);

    // 4 curving spider-fang muzzle prongs!
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.18, 6), i % 2 === 0 ? crimsonMat : darkMetal);
      fang.rotation.x = -Math.PI * 0.5;
      fang.position.set(Math.cos(ang) * 0.055, 0.045 + Math.sin(ang) * 0.055, -0.52);
      fang.rotation.z = ang;
      rig.add(fang);
    }

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.07), darkMetal);
    grip.position.set(0, -0.08, 0.06);
    grip.rotation.x = 0.22;
    rig.add(grip);

    muzzleOffset.set(0, 0.045, -0.60);
    customAnimate = (time) => {
      crystal.rotation.z = time * 2.8;
      crystal.rotation.x = Math.sin(time * 3.5) * 0.3;
      crystalMat.emissiveIntensity = 1.2 + Math.sin(time * 6) * 0.45;
    };
  } else if (id === 'cat_revenge') {
    // Whimsical gold & cyan paw-blaster with cute 3D cat ears atop scope + glowing amber paw emitter!
    const goldMat = makeMat(0xf59e0b, { roughness: 0.25, metalness: 0.65 });
    const cyanMat = makeMat(0x06b6d4, { roughness: 0.25, metalness: 0.35, emissive: 0x0891b2, emissiveIntensity: 0.6 });
    const pawGlowMat = makeMat(0xfde047, { emissive: 0xf59e0b, emissiveIntensity: 1.4, roughness: 0.2 });
    const pinkEarMat = makeMat(0xf472b6, { roughness: 0.5 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.42), goldMat);
    body.position.set(0, 0.03, -0.14);
    rig.add(body);

    const energyTube = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.36, 12), cyanMat);
    energyTube.rotation.x = Math.PI * 0.5;
    energyTube.position.set(0, 0.055, -0.22);
    rig.add(energyTube);

    // Cute 3D cat-ear scope on top!
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 12), goldMat);
    scope.rotation.x = Math.PI * 0.5;
    scope.position.set(0, 0.125, -0.10);
    rig.add(scope);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 4), goldMat);
      ear.position.set(side * 0.036, 0.175, -0.10);
      ear.rotation.z = side * -0.25;
      ear.rotation.y = Math.PI * 0.25;
      rig.add(ear);

      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 4), pinkEarMat);
      inner.position.set(side * 0.036, 0.17, -0.088);
      inner.rotation.z = side * -0.25;
      inner.rotation.y = Math.PI * 0.25;
      rig.add(inner);
    }

    // Glowing amber paw-print emitter dish at muzzle
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.068, 0.07, 14), cyanMat);
    dish.rotation.x = Math.PI * 0.5;
    dish.position.set(0, 0.035, -0.40);
    rig.add(dish);

    const bigPad = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), pawGlowMat);
    bigPad.scale.set(1.1, 0.9, 0.4);
    bigPad.position.set(0, 0.02, -0.44);
    rig.add(bigPad);
    for (const [tx, ty] of [[-0.042, 0.055], [-0.016, 0.074], [0.016, 0.074], [0.042, 0.055]]) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), pawGlowMat);
      toe.position.set(tx, ty, -0.44);
      rig.add(toe);
    }

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.07), goldMat);
    grip.position.set(0, -0.08, 0.04);
    grip.rotation.x = 0.22;
    rig.add(grip);

    muzzleOffset.set(0, 0.04, -0.48);
    customAnimate = (time) => {
      pawGlowMat.emissiveIntensity = 1.1 + Math.sin(time * 7) * 0.45;
    };
  } else if (id === 'empty') {
    // Player's two open hands ready to push or explore dark graveyard
    const leftHand = makePlayerHand(-1);
    leftHand.position.set(-0.28, -0.02, 0);
    leftHand.rotation.set(0.15, -0.18, -0.14);
    rig.add(leftHand);

    const rightHand = makePlayerHand(1);
    rightHand.position.set(0.28, -0.02, 0);
    rightHand.rotation.set(0.15, 0.18, 0.14);
    rig.add(rightHand);

    muzzleOffset.set(0, 0, -0.35);
  } else if (id === 'screwdriver') {
    // Yellow-handle ribbed Phillips screwdriver held forward (Level 99 vent escape!)
    const yellowMat = makeMat(0xfacc15, { roughness: 0.35, metalness: 0.08 });
    const chromeMat = makeMat(0xdbeafe, { roughness: 0.16, metalness: 0.92 });

    const sdGroup = new THREE.Group();
    sdGroup.rotation.set(0.08, -0.12, 0);
    rig.add(sdGroup);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.19, 10), yellowMat);
    handle.rotation.x = Math.PI * 0.5;
    handle.position.set(0, 0.0, 0.02);
    sdGroup.add(handle);

    const gripBand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.055, 10), darkMetal);
    gripBand.rotation.x = Math.PI * 0.5;
    gripBand.position.set(0, 0.0, -0.04);
    sdGroup.add(gripBand);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.30, 8), chromeMat);
    shaft.rotation.x = Math.PI * 0.5;
    shaft.position.set(0, 0.0, -0.22);
    sdGroup.add(shaft);

    // Phillips cross tip
    const tipA = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.006, 0.045), darkMetal);
    tipA.position.set(0, 0, -0.38);
    sdGroup.add(tipA);
    const tipB = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.022, 0.045), darkMetal);
    tipB.position.set(0, 0, -0.38);
    sdGroup.add(tipB);

    const hand = makePlayerHand(1);
    hand.position.set(0.02, -0.03, 0.08);
    rig.add(hand);

    muzzleOffset.set(0, 0, -0.40);
  } else if (id === 'chocolate') {
    // Rich dark chocolate bar in gold foil wrapper with tiny wriggling pink 3D worms (Level 5!)
    const chocMat = makeMat(0x4a2511, { roughness: 0.35, metalness: 0.08 });
    const foilMat = makeMat(0xf59e0b, { roughness: 0.25, metalness: 0.75 });
    const wormMat = makeMat(0xf472b6, { roughness: 0.32, emissive: 0xbe185d, emissiveIntensity: 0.25 });

    const barGroup = new THREE.Group();
    barGroup.rotation.set(0.32, -0.22, 0.10);
    rig.add(barGroup);

    const wrapper = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.044, 0.16), foilMat);
    wrapper.position.set(0, 0, 0.07);
    barGroup.add(wrapper);

    const baseBar = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.034, 0.26), chocMat);
    baseBar.position.set(0, 0.004, -0.04);
    barGroup.add(baseBar);

    // Chocolate squares grid
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const sq = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.014, 0.052), chocMat);
        sq.position.set(-0.055 + c * 0.055, 0.026, -0.14 + r * 0.062);
        barGroup.add(sq);
      }
    }

    // 5 tiny wriggling pink 3D worms sticking out!
    const worms = [];
    const wormCoords = [
      [-0.05, 0.035, -0.13],
      [0.04, 0.035, -0.11],
      [-0.01, 0.035, -0.05],
      [0.055, 0.035, -0.03],
      [-0.045, 0.035, -0.01]
    ];
    wormCoords.forEach(([wx, wy, wz], idx) => {
      const wPivot = new THREE.Group();
      wPivot.position.set(wx, wy, wz);
      const wSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.036, 4, 6), wormMat);
      wSeg1.position.set(0, 0.02, 0);
      wPivot.add(wSeg1);
      const wSeg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.028, 4, 6), wormMat);
      wSeg2.position.set(0.008, 0.048, 0.006);
      wSeg2.rotation.z = -0.5;
      wPivot.add(wSeg2);
      barGroup.add(wPivot);
      worms.push({ pivot: wPivot, phase: idx * 1.4 });
    });

    muzzleOffset.set(0, 0.04, -0.22);
    customAnimate = (time) => {
      for (const w of worms) {
        w.pivot.rotation.z = Math.sin(time * 9 + w.phase) * 0.45;
        w.pivot.rotation.x = Math.cos(time * 7 + w.phase) * 0.35;
      }
    };
  } else if (id === 'oma_chi_gun') {
    // OMA CHI GUN (Free via 10 Ads!): Creepy purple/crimson Spider Cannon with 8 wriggling spider legs & glowing red spider eyes!
    const purpleMat = makeMat(0x581c87, { roughness: 0.35, metalness: 0.45 });
    const webMat = makeMat(0xa855f7, { emissive: 0x7e22ce, emissiveIntensity: 0.75, roughness: 0.25 });
    const redEyeMat = makeMat(0xef4444, { emissive: 0xdc2626, emissiveIntensity: 1.8, roughness: 0.1 });
    const legDarkMat = makeMat(0x09090b, { roughness: 0.4, metalness: 0.35 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.40), purpleMat);
    body.position.set(0, 0.02, 0.02);
    rig.add(body);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.46, 12), legDarkMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.03, -0.34);
    rig.add(barrel);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 8, 16), webMat);
    ring.position.set(0, 0.03, -0.54);
    rig.add(ring);

    // 6 glowing crimson spider eyes staring forward on top of the cannon!
    for (const [ex, ey, ez] of [[-0.035, 0.105, -0.10], [0.035, 0.105, -0.10], [-0.015, 0.115, -0.14], [0.015, 0.115, -0.14], [-0.052, 0.095, -0.06], [0.052, 0.095, -0.06]]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), redEyeMat);
      eye.position.set(ex, ey, ez);
      rig.add(eye);
    }

    // 8 wriggling 3D spider legs fanning out from the barrel!
    const spiderLegs = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.065, 0.03, -0.14 - i * 0.09);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.005, 0.22, 6), legDarkMat);
        seg.position.set(side * 0.08, 0.03, 0);
        seg.rotation.z = side * -1.05;
        pivot.add(seg);
        rig.add(pivot);
        spiderLegs.push({ pivot, side, phase: i * 1.3 + (side > 0 ? 0.5 : 0) });
      }
    }

    const rh = makePlayerHand(1);
    rh.position.set(0.02, -0.11, 0.16);
    rig.add(rh);

    muzzleOffset.set(0, 0.03, -0.58);
    customAnimate = (time) => {
      for (const l of spiderLegs) {
        l.pivot.rotation.z = Math.sin(time * 14 + l.phase) * 0.28;
        l.pivot.rotation.y = Math.cos(time * 11 + l.phase) * 0.18;
      }
    };
  } else if (id === 'ak47') {
    // Iconic AK-47 assault rifle: dark steel receiver & gas tube, warm walnut stock & handguard, curved banana magazine, front iron sight!
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.105, 0.34), darkMetal);
    receiver.position.set(0, 0.025, 0.02);
    rig.add(receiver);

    // Warm wooden rear stock
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.115, 0.28), walnutMat);
    stock.position.set(0, -0.015, 0.30);
    stock.rotation.x = 0.12;
    rig.add(stock);

    // Wooden forend handguard
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.085, 0.24), walnutMat);
    handguard.position.set(0, 0.028, -0.25);
    rig.add(handguard);

    // Long steel barrel + upper gas tube + slanted muzzle brake + iron sight post
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.56, 10), steelMat);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(0, 0.036, -0.44);
    rig.add(barrel);

    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 8), darkMetal);
    gasTube.rotation.x = Math.PI * 0.5;
    gasTube.position.set(0, 0.072, -0.27);
    rig.add(gasTube);

    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.068, 0.024), darkMetal);
    frontSight.position.set(0, 0.078, -0.66);
    rig.add(frontSight);

    // Iconic curved banana magazine!
    const magUpper = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.16, 0.082), darkMetal);
    magUpper.position.set(0, -0.10, -0.08);
    magUpper.rotation.x = -0.18;
    const magLower = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.16, 0.078), darkMetal);
    magLower.position.set(0, -0.22, -0.13);
    magLower.rotation.x = -0.42;
    rig.add(magUpper, magLower);

    // Pistol grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.14, 0.068), walnutMat);
    grip.position.set(0, -0.09, 0.12);
    grip.rotation.x = 0.28;
    rig.add(grip);

    muzzleOffset.set(0, 0.04, -0.74);
  } else if (id === 'gele_mannetje') {
    // Hilarious yellow squishy toy person squeezed in your hand shooting white filling!
    const yellowSquish = makeMat(0xfacc15, { emissive: 0xca8a04, emissiveIntensity: 0.18, roughness: 0.25 });
    const whiteFill = makeMat(0xffffff, { emissive: 0xfef9c3, emissiveIntensity: 0.25, roughness: 0.3 });
    const blackEye = makeMat(0x09090b, { roughness: 0.1 });

    const squishBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), yellowSquish);
    squishBody.scale.set(0.95, 1.25, 0.85);
    squishBody.position.set(0, 0.01, -0.14);
    rig.add(squishBody);

    const squishHead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), yellowSquish);
    squishHead.position.set(0, 0.14, -0.16);
    rig.add(squishHead);

    for (const sx of [-0.032, 0.032]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), blackEye);
      eye.position.set(sx, 0.155, -0.235);
      rig.add(eye);
    }

    // White squishy filling oozing out the front nozzle!
    const oozeNozzle = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), whiteFill);
    oozeNozzle.scale.set(1.0, 0.85, 1.45);
    oozeNozzle.position.set(0, 0.08, -0.26);
    rig.add(oozeNozzle);

    muzzleOffset.set(0, 0.08, -0.32);
    customAnimate = (time) => {
      const sq = 1 + Math.sin(time * 7.5) * 0.08;
      squishBody.scale.set(0.95 * sq, 1.25 / sq, 0.85 * sq);
      oozeNozzle.scale.set(1.0 / sq, 0.85 * sq, 1.45 * sq);
    };

  } else if (id === 'fish_food') {
    const bagMat = makeMat(0x0ea5e9, { roughness: 0.65 });
    const labelMat = makeMat(0xf97316, { roughness: 0.5 });
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.09), bagMat);
    bag.position.set(0, 0.02, -0.08);
    bag.rotation.x = -0.18;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.08, 0.095), labelMat);
    stripe.position.set(0, 0.03, -0.08);
    stripe.rotation.x = -0.18;
    rig.add(bag, stripe);
    muzzleOffset.set(0, 0.04, -0.2);
  } else if (id === 'cat') {
    const heldCat = createCat({ label: '' });
    heldCat.group.scale.setScalar(0.62);
    heldCat.group.position.set(0, -0.10, -0.05);
    heldCat.group.rotation.y = Math.PI * 0.12;
    rig.add(heldCat.group);

    const lh = makePlayerHand(-1);
    lh.position.set(-0.16, -0.08, 0.04);
    lh.rotation.set(0.15, -0.35, -0.25);
    rig.add(lh);

    const rh = makePlayerHand(1);
    rh.position.set(0.16, -0.08, 0.04);
    rh.rotation.set(0.15, 0.35, 0.25);
    rig.add(rh);

    muzzleOffset.set(0, 0.08, -0.28);
    customAnimate = (time, dt) => {
      heldCat.update(dt, time, false);
      heldCat.group.position.y = -0.10 + Math.sin(time * 6) * 0.008;
    };
  }

  let recoil = 0;

  function triggerRecoil() {
    recoil = 1.0;
  }

  function update(dt = 0.016, time = 0, isMoving = false, speed = 1, adsAmount = 0) {
    const safeDt = Math.min(dt || 0.016, 0.1);
    recoil = Math.max(0, recoil - safeDt * 5.8);

    const ads = Math.max(0, Math.min(1, adsAmount || 0));
    const swayScale = 1 - ads * 0.78;
    const bobFreq = 8.5 * Math.max(0.6, speed);
    const bobX = (isMoving ? Math.cos(time * bobFreq * 0.5) * 0.018 : Math.sin(time * 1.4) * 0.004) * swayScale;
    const bobY = (isMoving ? Math.abs(Math.sin(time * bobFreq * 0.5)) * 0.022 : Math.sin(time * 2.1) * 0.005) * swayScale;

    if (id === 'empty') {
      // Forward shove push animation
      rig.position.set(bobX, -bobY, -recoil * 0.22);
      rig.rotation.set(recoil * 0.25, 0, 0);
    } else if (id === 'screwdriver') {
      // Quick forward twist screwing animation
      rig.position.set(bobX, -bobY, -recoil * 0.12);
      rig.rotation.set(0, 0, recoil * Math.PI * 1.2);
    } else {
      // Snappy weapon kickback + smooth iron-sights ADS centering when zooming in!
      const adsX = -0.25 * ads;
      const adsY = 0.085 * ads;
      const adsZ = 0.12 * ads;
      const recScale = 1 - ads * 0.55;
      rig.position.set(bobX + adsX, -bobY + adsY + recoil * 0.022 * recScale, adsZ + recoil * 0.13 * recScale);
      rig.rotation.set(recoil * 0.22 * recScale, 0, -recoil * 0.05 * recScale);
    }

    if (customAnimate) {
      customAnimate(time, safeDt);
    }
  }

  return {
    group,
    muzzleOffset,
    triggerRecoil,
    update
  };
}

// ---------------------------------------------------------------------------
// 10. ENVIRONMENT PROP HELPERS (All return THREE.Group grounded at y = 0)
// ---------------------------------------------------------------------------

/**
 * Cozy 3D bed with wooden frame, mattress, pillow, quilted blanket,
 * and optional glowing yellow screwdriver peeking underneath!
 */
export function createBed(hasScrewdriverUnder = false) {
  const proc = getProceduralTextures();
  const group = new THREE.Group();
  group.name = 'Bed';

  const woodMat = makeMat(0x8b5a2b, { map: proc.wood, roughness: 0.72 });
  const mattressMat = makeMat(0xf8f4ec, { roughness: 0.85 });
  const blanketMat = makeMat(0xc084fc, { roughness: 0.82 });
  const trimMat = makeMat(0xf472b6, { roughness: 0.8 });
  const pillowMat = makeMat(0xffffff, { roughness: 0.82 });

  // Four sturdy legs leaving ~0.34m clearance underneath to peek under!
  for (const [lx, lz] of [[-0.68, -1.04], [0.68, -1.04], [-0.68, 1.04], [0.68, 1.04]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), woodMat);
    leg.position.set(lx, 0.21, lz);
    group.add(leg);
  }

  // Bed frame rails
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.16, 2.22), woodMat);
  frame.position.set(0, 0.42, 0);
  group.add(frame);

  // Carved headboard (-Z) & footboard (+Z)
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.96, 0.11), woodMat);
  headboard.position.set(0, 0.86, -1.08);
  group.add(headboard);

  const footboard = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.46, 0.10), woodMat);
  footboard.position.set(0, 0.62, 1.08);
  group.add(footboard);

  // Corner post finial spheres
  for (const [px, py, pz] of [
    [-0.72, 1.38, -1.08], [0.72, 1.38, -1.08],
    [-0.72, 0.88, 1.08], [0.72, 0.88, 1.08]
  ]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), woodMat);
    cap.position.set(px, py, pz);
    group.add(cap);
  }

  // Plush mattress
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 2.04), mattressMat);
  mattress.position.set(0, 0.62, 0);
  group.add(mattress);

  // Cozy folded blanket
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.26, 1.44), blanketMat);
  blanket.position.set(0, 0.635, 0.30);
  group.add(blanket);

  const fold = new THREE.Mesh(new THREE.BoxGeometry(1.43, 0.08, 0.22), trimMat);
  fold.position.set(0, 0.76, -0.36);
  group.add(fold);

  // Plump pillow
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.15, 0.42), pillowMat);
  pillow.position.set(0, 0.80, -0.76);
  pillow.rotation.x = 0.08;
  group.add(pillow);

  // Optional glowing screwdriver tucked underneath bed (Level 99!)
  if (hasScrewdriverUnder) {
    const sdGroup = new THREE.Group();
    sdGroup.position.set(0.32, 0.06, 0.22);
    sdGroup.rotation.y = 0.65;

    const yMat = makeMat(0xfacc15, { emissive: 0xeab308, emissiveIntensity: 0.75, roughness: 0.3 });
    const cMat = makeMat(0xe2e8f0, { metalness: 0.9, roughness: 0.15, emissive: 0x38bdf8, emissiveIntensity: 0.25 });

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.18, 10), yMat);
    handle.rotation.x = Math.PI * 0.5;
    sdGroup.add(handle);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 8), cMat);
    shaft.rotation.x = Math.PI * 0.5;
    shaft.position.set(0, 0, -0.22);
    sdGroup.add(shaft);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.26, 20), haloMat);
    halo.rotation.x = -Math.PI * 0.5;
    halo.position.set(0, -0.04, -0.08);
    sdGroup.add(halo);

    group.add(sdGroup);
    group.userData.screwdriver = sdGroup;
    group.userData.update = (dt, time) => {
      if (sdGroup.visible) {
        const s = 0.9 + Math.sin(time * 5) * 0.18;
        halo.scale.set(s, s, 1);
      }
    };
  }

  enableShadows(group, true, true);
  return group;
}


/**
 * Wooden staircase with treads, risers, side banisters, vertical balusters, and rails.
 * Steps climb along +Y as z advances along +Z (0 -> steps * stepD).
 */
export function createStaircase(steps = 12, width = 3.2, stepH = 0.28, stepD = 0.42) {
  const proc = getProceduralTextures();
  const group = new THREE.Group();
  group.name = 'Staircase';

  const treadMat = makeMat(0xc4915a, { map: withTextureRepeat(proc.wood, 2, 1), roughness: 0.72 });
  const riserMat = makeMat(0x7c4f2b, { roughness: 0.8 });
  const railMat = makeMat(0x5c361a, { roughness: 0.65 });

  const totalH = steps * stepH;
  const totalD = steps * stepD;

  for (let i = 0; i < steps; i++) {
    const h = (i + 1) * stepH;
    const z = i * stepD + stepD * 0.5;

    // Solid step block down to floor for clean visuals & zero gaps
    const stepBlock = new THREE.Mesh(new THREE.BoxGeometry(width, h, stepD), riserMat);
    stepBlock.position.set(0, h * 0.5, z);
    group.add(stepBlock);

    // Top tread plank with overhanging nosing
    const tread = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.055, stepD + 0.04), treadMat);
    tread.position.set(0, h - 0.015, z - 0.01);
    group.add(tread);
  }

  // Side banisters, balusters & angled handrails
  const slopeLen = Math.hypot(totalD, totalH);
  const slopeAngle = Math.atan2(totalH, totalD);
  const railHeight = 0.92;

  for (const side of [-1, 1]) {
    const rx = side * (width * 0.5 - 0.08);

    // Handrail beam
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, slopeLen + 0.25), railMat);
    rail.position.set(rx, totalH * 0.5 + railHeight, totalD * 0.5);
    rail.rotation.x = -slopeAngle;
    group.add(rail);

    // Baluster posts along the climb
    for (let i = 0; i <= steps; i += 2) {
      const idx = Math.min(i, steps - 1);
      const baseY = (i === steps ? totalH : (idx + 1) * stepH);
      const pz = i * stepD + (i === steps ? -0.08 : 0.12);
      const isNewel = i === 0 || i >= steps - 1;
      const postW = isNewel ? 0.12 : 0.06;
      const post = new THREE.Mesh(new THREE.BoxGeometry(postW, railHeight + 0.06, postW), railMat);
      post.position.set(rx, baseY + railHeight * 0.5, pz);
      group.add(post);

      if (isNewel) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), railMat);
        cap.position.set(rx, baseY + railHeight + 0.07, pz);
        group.add(cap);
      }
    }
  }

  group.userData = { steps, width, stepH, stepD, totalHeight: totalH, totalDepth: totalD };
  enableShadows(group, true, true);
  return group;
}


/**
 * Weathered stone gravestone (variants: 0 = arched R.I.P., 1 = cross, 2 = obelisk, 3 = crooked slab).
 */
export function createTombstone(variant = 0) {
  const proc = getProceduralTextures();
  const v = ((Math.floor(variant) % 4) + 4) % 4;

  const group = new THREE.Group();
  group.name = `Tombstone_${v}`;

  const stoneMat = makeMat(0x7c828a, { map: proc.stone, roughness: 0.9 });
  const darkStoneMat = makeMat(0x52575e, { map: proc.stone, roughness: 0.92 });
  const ripMat = makeMat(0xb8bec6, { map: getRipTexture(), roughness: 0.88 });
  const mossMat = makeMat(0x3a5a32, { roughness: 0.95 });

  // Plinth base
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.22, 0.52), darkStoneMat);
  plinth.position.set(0, 0.11, 0);
  group.add(plinth);

  if (v === 0) {
    // Classic arched headstone with R.I.P. front
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 1.05, 0.24),
      [stoneMat, stoneMat, stoneMat, stoneMat, ripMat, stoneMat]
    );
    slab.position.set(0, 0.74, 0);
    group.add(slab);

    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.24, 16), stoneMat);
    arch.rotation.x = Math.PI * 0.5;
    arch.position.set(0, 1.26, 0);
    group.add(arch);
  } else if (v === 1) {
    // Tall stone cross
    const cross = new THREE.Group();
    cross.rotation.z = 0.05;
    const vert = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.68, 0.22), stoneMat);
    vert.position.set(0, 1.02, 0);
    cross.add(vert);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.26, 0.22), stoneMat);
    arm.position.set(0, 1.38, 0);
    cross.add(arm);
    group.add(cross);
  } else if (v === 2) {
    // Gothic tapered obelisk
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 1.55, 4), stoneMat);
    shaft.rotation.y = Math.PI * 0.25;
    shaft.position.set(0, 0.98, 0);
    group.add(shaft);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.36, 4), darkStoneMat);
    tip.rotation.y = Math.PI * 0.25;
    tip.position.set(0, 1.93, 0);
    group.add(tip);
  } else {
    // Crooked weathered ancient slab
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 1.22, 0.20),
      [stoneMat, stoneMat, stoneMat, stoneMat, ripMat, stoneMat]
    );
    slab.position.set(0, 0.78, 0);
    slab.rotation.z = -0.16;
    slab.rotation.y = 0.08;
    group.add(slab);
  }

  // Subtle mossy clump at base
  const moss = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mossMat);
  moss.scale.set(1.4, 0.45, 0.9);
  moss.position.set(-0.32, 0.07, 0.20);
  group.add(moss);

  enableShadows(group, true, true);
  return group;
}


/**
 * Stylized 3D trees ('oak', 'pine', 'dead').
 */
export function createTree(style = 'oak') {
  const proc = getProceduralTextures();
  const s = String(style || 'oak').toLowerCase();
  const group = new THREE.Group();
  group.name = `Tree_${s}`;

  const barkMat = makeMat(s === 'dead' ? 0x3b312a : 0x6b462b, {
    map: proc.bark,
    roughness: 0.92
  });

  if (s === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.30, 2.0, 10), barkMat);
    trunk.position.set(0, 1.0, 0);
    group.add(trunk);

    const shades = [0x1b5e35, 0x226e3f, 0x1e663a, 0x287b48];
    const tiers = [
      { y: 2.2, r: 1.55, h: 1.75 },
      { y: 3.25, r: 1.25, h: 1.55 },
      { y: 4.2, r: 0.92, h: 1.35 },
      { y: 5.0, r: 0.56, h: 1.05 }
    ];
    tiers.forEach((t, i) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 10), makeMat(shades[i], { roughness: 0.85 }));
      cone.position.set(0, t.y, 0);
      group.add(cone);
    });
  } else if (s === 'dead') {
    // Spooky gnarled skeletal tree for Level 100 graveyard!
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 2.7, 8), barkMat);
    trunk.position.set(0, 1.35, 0);
    trunk.rotation.z = 0.06;
    group.add(trunk);

    const branches = [
      { pos: [0.42, 2.65, 0.12], rot: [0.22, 0, -0.78], r1: 0.06, r2: 0.12, len: 1.55 },
      { pos: [-0.46, 2.50, -0.15], rot: [-0.25, 0, 0.84], r1: 0.055, r2: 0.11, len: 1.48 },
      { pos: [0.10, 2.95, -0.38], rot: [-0.72, 0, -0.18], r1: 0.05, r2: 0.10, len: 1.35 },
      { pos: [-0.15, 2.85, 0.36], rot: [0.68, 0, 0.25], r1: 0.045, r2: 0.09, len: 1.25 },
      // Secondary twigs
      { pos: [1.05, 3.35, 0.25], rot: [0.1, 0, -0.35], r1: 0.025, r2: 0.055, len: 0.85 },
      { pos: [-1.08, 3.18, -0.32], rot: [-0.15, 0, 0.42], r1: 0.025, r2: 0.055, len: 0.82 }
    ];
    for (const b of branches) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(b.r1, b.r2, b.len, 6), barkMat);
      br.position.set(...b.pos);
      br.rotation.set(...b.rot);
      group.add(br);
    }
  } else {
    // Lush sunlit 'oak' tree
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.5, 10), barkMat);
    trunk.position.set(0, 1.25, 0);
    group.add(trunk);

    const greens = [
      makeMat(0x2d7a36, { roughness: 0.85 }),
      makeMat(0x3ba144, { roughness: 0.84 }),
      makeMat(0x24662c, { roughness: 0.86 })
    ];
    const clusters = [
      [0, 3.45, 0, 1.45],
      [0.95, 3.05, 0.45, 1.05],
      [-0.95, 3.10, 0.35, 1.08],
      [0.35, 3.15, -0.95, 1.05],
      [-0.45, 3.05, -0.85, 0.98],
      [0.15, 4.25, 0.10, 0.95]
    ];
    clusters.forEach(([x, y, z, r], idx) => {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), greens[idx % greens.length]);
      leaf.position.set(x, y, z);
      group.add(leaf);
    });
  }

  enableShadows(group, true, true);
  return group;
}


/**
 * Garden/park pond with natural stone rim, shimmering water surface, lily pads & reeds.
 */
export function createPond(radius = 3.8) {
  const proc = getProceduralTextures();
  const group = new THREE.Group();
  group.name = 'Pond';

  const waterTex = withTextureRepeat(proc.water, 2.5, 2.5);
  const waterMat = makeMat(0x38bdf8, {
    map: waterTex,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.92
  });

  // Recessed pond bed
  const bed = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.95, 0.06, 32),
    makeMat(0x164e63, { roughness: 0.9 })
  );
  bed.position.set(0, 0.03, 0);
  group.add(bed);

  // Shimmering water disc
  const waterMesh = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.12, 32), waterMat);
  waterMesh.rotation.x = -Math.PI * 0.5;
  waterMesh.position.set(0, 0.09, 0);
  group.add(waterMesh);

  // Cobblestone rim around perimeter
  const stoneMat = makeMat(0x889098, { map: proc.stone, roughness: 0.88 });
  const stoneCount = Math.max(16, Math.round(radius * 7));
  for (let i = 0; i < stoneCount; i++) {
    const ang = (i / stoneCount) * Math.PI * 2;
    const r = radius + (i % 2 === 0 ? 0.04 : -0.04);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (i % 3) * 0.07, 0), stoneMat);
    rock.scale.set(1.2, 0.62, 1.0);
    rock.position.set(Math.cos(ang) * r, 0.14, Math.sin(ang) * r);
    rock.rotation.y = ang;
    group.add(rock);
  }

  // Floating green lily pads + pink water lily blossoms
  const padMat = makeMat(0x22c55e, { roughness: 0.65, side: THREE.DoubleSide });
  const flowerMat = makeMat(0xf472b6, { roughness: 0.45 });
  const padCount = 6;
  for (let i = 0; i < padCount; i++) {
    const ang = i * 1.15 + 0.4;
    const dist = radius * (0.32 + (i % 3) * 0.18);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.34 + (i % 2) * 0.10, 14, 0.25, Math.PI * 1.82), padMat);
    pad.rotation.x = -Math.PI * 0.5;
    pad.rotation.z = ang;
    pad.position.set(Math.cos(ang) * dist, 0.11, Math.sin(ang) * dist);
    group.add(pad);

    if (i % 2 === 0) {
      const flower = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.12, 6), flowerMat);
      flower.rotation.x = Math.PI;
      flower.position.set(Math.cos(ang) * dist, 0.17, Math.sin(ang) * dist);
      group.add(flower);
    }
  }

  // Cattail reeds around edge
  const stalkMat = makeMat(0x3f7d20, { roughness: 0.8 });
  const cattailMat = makeMat(0x5c361a, { roughness: 0.85 });
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + 0.2;
    const r = radius - 0.08;
    const h = 0.85 + (i % 3) * 0.25;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, h, 6), stalkMat);
    stalk.position.set(Math.cos(ang) * r, h * 0.5, Math.sin(ang) * r);
    stalk.rotation.z = ((i % 2) * 2 - 1) * 0.08;
    group.add(stalk);

    if (i % 2 === 0) {
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 4, 6), cattailMat);
      head.position.set(Math.cos(ang) * r, h - 0.12, Math.sin(ang) * r);
      group.add(head);
    }
  }

  group.userData.waterMesh = waterMesh;
  group.userData.radius = radius;
  group.userData.update = (dt, time) => {
    waterTex.offset.x = (time * 0.045) % 1;
    waterTex.offset.y = Math.sin(time * 0.6) * 0.04;
  };

  enableShadows(group, true, true);
  return group;
}


/**
 * Bucket brimming with either bright blue 'water' or glowing neon green 'slime'!
 */
export function createBucket(type = 'water') {
  const proc = getProceduralTextures();
  const isSlime = String(type).toLowerCase() === 'slime';
  const group = new THREE.Group();
  group.name = isSlime ? 'SlimeBucket' : 'WaterBucket';

  const metalMat = makeMat(0x94a3b8, { roughness: 0.35, metalness: 0.72 });
  const rimMat = makeMat(0xcbd5e1, { roughness: 0.3, metalness: 0.8 });

  // Tapered bucket walls
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.20, 0.44, 18), metalMat);
  body.position.set(0, 0.22, 0);
  group.add(body);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 8, 22), rimMat);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.set(0, 0.44, 0);
  group.add(rim);

  // Curved wire handle
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.012, 6, 18, Math.PI), rimMat);
  handle.position.set(0, 0.42, 0);
  handle.rotation.x = 0.35;
  group.add(handle);

  if (isSlime) {
    const slimeMat = makeMat(0x4dff2b, {
      map: proc.slime,
      roughness: 0.14,
      emissive: 0x22c55e,
      emissiveIntensity: 0.95
    });
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.245, 18), slimeMat);
    top.rotation.x = -Math.PI * 0.5;
    top.position.set(0, 0.425, 0);
    group.add(top);

    // Bubbling slime spheres & oozing drips over rim!
    for (const [bx, by, bz, br] of [
      [0.06, 0.45, 0.04, 0.065],
      [-0.08, 0.44, -0.05, 0.052],
      [0.26, 0.36, 0.02, 0.045],
      [0.25, 0.26, 0.04, 0.032],
      [-0.24, 0.38, 0.08, 0.04]
    ]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(br, 8, 8), slimeMat);
      b.position.set(bx, by, bz);
      group.add(b);
    }
  } else {
    const waterMat = makeMat(0x38bdf8, {
      map: proc.water,
      roughness: 0.12,
      metalness: 0.1,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25
    });
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.245, 18), waterMat);
    top.rotation.x = -Math.PI * 0.5;
    top.position.set(0, 0.415, 0);
    group.add(top);
  }

  enableShadows(group, true, true);
  return group;
}


/**
 * Kitchen counter with cabinets, mixing bowl, melted chocolate pot,
 * and a glowing worm-chocolate pickup bar with animated wriggling pink worms!
 */
export function createKitchenCounterWithWormChocolate() {
  const proc = getProceduralTextures();
  const group = new THREE.Group();
  group.name = 'KitchenCounterWithWormChocolate';

  const cabMat = makeMat(0xf1e5d3, { map: proc.wood, roughness: 0.72 });
  const topMat = makeMat(0xe2e8f0, { map: proc.tile, roughness: 0.35 });
  const knobMat = makeMat(0xd4af37, { metalness: 0.8, roughness: 0.25 });
  const potMat = makeMat(0x334155, { metalness: 0.7, roughness: 0.3 });
  const chocMat = makeMat(0x4a2511, { roughness: 0.32 });
  const bowlMat = makeMat(0x60a5fa, { roughness: 0.3 });
  const wormMat = makeMat(0xf472b6, { roughness: 0.3, emissive: 0xdb2777, emissiveIntensity: 0.35 });

  // Main base cabinet
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.86, 0.82), cabMat);
  base.position.set(0, 0.43, 0);
  group.add(base);

  // Cabinet doors & gold knobs on front (+Z)
  for (const dx of [-0.66, 0, 0.66]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.70, 0.03), cabMat);
    door.position.set(dx, 0.44, 0.42);
    group.add(door);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), knobMat);
    knob.position.set(dx + 0.20, 0.56, 0.45);
    group.add(knob);
  }

  // Countertop slab
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.075, 0.90), topMat);
  counterTop.position.set(0, 0.895, 0.01);
  group.add(counterTop);

  // Mixing bowl + wooden spoon on left
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.12, 0.16, 16), bowlMat);
  bowl.position.set(-0.68, 1.01, 0.04);
  group.add(bowl);

  const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), makeMat(0xb67d4a));
  spoon.position.set(-0.60, 1.12, 0.04);
  spoon.rotation.z = -0.45;
  group.add(spoon);

  // Melted chocolate pot on right
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 16), potMat);
  pot.position.set(0.68, 1.02, -0.06);
  group.add(pot);
  const meltedTop = new THREE.Mesh(new THREE.CircleGeometry(0.165, 16), chocMat);
  meltedTop.rotation.x = -Math.PI * 0.5;
  meltedTop.position.set(0.68, 1.115, -0.06);
  group.add(meltedTop);

  // Center glowing worm chocolate pickup!
  const chocPickup = new THREE.Group();
  chocPickup.position.set(0, 0.96, 0.06);
  group.add(chocPickup);

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.03, 18), makeMat(0xffffff, { roughness: 0.2 }));
  chocPickup.add(plate);

  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.18), chocMat);
  bar.position.set(0, 0.045, 0);
  chocPickup.add(bar);

  // Gold foil half-wrapper
  const foil = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.062, 0.19), makeMat(0xf59e0b, { metalness: 0.75, roughness: 0.25 }));
  foil.position.set(-0.08, 0.045, 0);
  chocPickup.add(foil);

  // Animated pink 3D worms wriggling out of the chocolate!
  const worms = [];
  for (const [wx, wz, phase] of [
    [0.02, -0.04, 0],
    [0.09, 0.02, 1.6],
    [0.05, 0.05, 3.1],
    [0.11, -0.04, 4.7]
  ]) {
    const wp = new THREE.Group();
    wp.position.set(wx, 0.075, wz);
    const wMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.065, 4, 6), wormMat);
    wMesh.position.set(0, 0.035, 0);
    wp.add(wMesh);
    chocPickup.add(wp);
    worms.push({ pivot: wp, phase });
  }

  // Subtle golden pickup halo
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 24), haloMat);
  halo.rotation.x = -Math.PI * 0.5;
  halo.position.set(0, 0.02, 0);
  chocPickup.add(halo);

  group.userData.chocolate = chocPickup;
  group.userData.update = (dt, time) => {
    for (const w of worms) {
      w.pivot.rotation.z = Math.sin(time * 8.5 + w.phase) * 0.45;
      w.pivot.rotation.x = Math.cos(time * 6.5 + w.phase) * 0.35;
    }
    const pulse = 0.92 + Math.sin(time * 4.5) * 0.14;
    halo.scale.set(pulse, pulse, 1);
  };

  enableShadows(group, true, true);
  return group;
}


/**
 * Metallic slatted air vent cover with 4 unscrewable corner screws (Level 99!).
 */
export function createVentGrate() {
  const proc = getProceduralTextures();
  const group = new THREE.Group();
  group.name = 'VentGrate';

  const frameMat = makeMat(0x94a3b8, { map: proc.ventMetal, roughness: 0.38, metalness: 0.72 });
  const slatMat = makeMat(0x64748b, { roughness: 0.42, metalness: 0.68 });
  const screwMat = makeMat(0xf1f5f9, { roughness: 0.2, metalness: 0.9 });

  const w = 1.12;
  const h = 0.92;
  const t = 0.06;
  const border = 0.085;

  // Outer perimeter frame bars
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(w, border, t), frameMat);
  topBar.position.set(0, h * 0.5 - border * 0.5, 0);
  group.add(topBar);

  const botBar = new THREE.Mesh(new THREE.BoxGeometry(w, border, t), frameMat);
  botBar.position.set(0, -h * 0.5 + border * 0.5, 0);
  group.add(botBar);

  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(border, h, t), frameMat);
  leftBar.position.set(-w * 0.5 + border * 0.5, 0, 0);
  group.add(leftBar);

  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(border, h, t), frameMat);
  rightBar.position.set(w * 0.5 - border * 0.5, 0, 0);
  group.add(rightBar);

  // Horizontal angled louver slats
  const slatCount = 8;
  for (let i = 0; i < slatCount; i++) {
    const sy = -h * 0.36 + (i / (slatCount - 1)) * (h * 0.72);
    const slat = new THREE.Mesh(new THREE.BoxGeometry(w - border * 1.8, 0.025, 0.055), slatMat);
    slat.position.set(0, sy, 0);
    slat.rotation.x = 0.45;
    group.add(slat);
  }

  // 4 bright silver Phillips corner screws!
  const screws = [];
  const corners = [
    [-w * 0.5 + 0.045, h * 0.5 - 0.045],
    [w * 0.5 - 0.045, h * 0.5 - 0.045],
    [-w * 0.5 + 0.045, -h * 0.5 + 0.045],
    [w * 0.5 - 0.045, -h * 0.5 + 0.045]
  ];
  for (const [sx, sy] of corners) {
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 10), screwMat);
    screw.rotation.x = Math.PI * 0.5;
    screw.position.set(sx, sy, t * 0.5 + 0.008);
    group.add(screw);
    screws.push(screw);
  }

  group.userData.screws = screws;
  enableShadows(group, true, true);
  return group;
}


/**
 * Wire pet cage with hinged front gate door & padlock for rescuing cats/birds!
 */
export function createCage() {
  const group = new THREE.Group();
  group.name = 'Cage';

  const wireMat = makeMat(0x475569, { roughness: 0.35, metalness: 0.78 });
  const trayMat = makeMat(0x1e293b, { roughness: 0.7 });
  const lockMat = makeMat(0xfacc15, { roughness: 0.28, metalness: 0.72 });

  const w = 0.88;
  const h = 0.78;
  const d = 0.88;

  // Solid base tray
  const tray = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), trayMat);
  tray.position.set(0, 0.035, 0);
  group.add(tray);

  // Corner vertical frame posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, h, 8), wireMat);
      post.position.set(sx * w * 0.48, h * 0.5, sz * d * 0.48);
      group.add(post);
    }
  }

  // Top perimeter bars & top grille wires
  for (const sz of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, w, 8), wireMat);
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(0, h, sz * d * 0.48);
    group.add(bar);
  }
  for (const sx of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, d, 8), wireMat);
    bar.rotation.x = Math.PI * 0.5;
    bar.position.set(sx * w * 0.48, h, 0);
    group.add(bar);
  }

  // Side & back vertical bars + top bars
  const barsPerSide = 6;
  for (let i = 1; i < barsPerSide; i++) {
    const t = -0.46 + (i / barsPerSide) * 0.92;
    // Left & right walls
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, h - 0.06, 6), wireMat);
      b.position.set(sx * w * 0.48, h * 0.5 + 0.02, t * d);
      group.add(b);
    }
    // Back wall (-Z)
    const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, h - 0.06, 6), wireMat);
    backBar.position.set(t * w, h * 0.5 + 0.02, -d * 0.48);
    group.add(backBar);
    // Top roof wire
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, d * 0.96, 6), wireMat);
    topBar.rotation.x = Math.PI * 0.5;
    topBar.position.set(t * w, h, 0);
    group.add(topBar);
  }

  // Hinged front door (+Z) pivoting from left post
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-w * 0.48, 0.07, d * 0.48);
  group.add(doorPivot);

  for (let i = 1; i <= 5; i++) {
    const db = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, h - 0.08, 6), wireMat);
    db.position.set((i / 6) * w * 0.94, (h - 0.08) * 0.5, 0);
    doorPivot.add(db);
  }
  const doorCross = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, w * 0.94, 6), wireMat);
  doorCross.rotation.z = Math.PI * 0.5;
  doorCross.position.set(w * 0.47, (h - 0.08) * 0.5, 0);
  doorPivot.add(doorCross);

  // Bright yellow padlock latch on front gate
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.05), lockMat);
  latch.position.set(w * 0.88, (h - 0.08) * 0.5, 0.02);
  doorPivot.add(latch);

  // Top carrying handle
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 14, Math.PI), wireMat);
  handle.position.set(0, h, 0);
  group.add(handle);

  group.userData.door = doorPivot;
  group.userData.latch = latch;
  enableShadows(group, true, true);
  return group;
}


/**
 * Playful 3D prank props:
 * 'banana' / 'banana_peel', 'whoopee' / 'whoopee_cushion', 'gift' / 'glitter_box',
 * 'spider' / 'fake_spider', 'airhorn', 'paint' / 'paint_bucket'
 */
export function createPrankProp(type = 'banana') {
  const t = String(type || 'banana').toLowerCase();
  const group = new THREE.Group();
  group.name = `PrankProp_${t}`;

  if (t.includes('whoopee') || t.includes('cushion')) {
    const redMat = makeMat(0xef4444, { roughness: 0.32 });
    const rimMat = makeMat(0xfca5a5, { roughness: 0.4 });
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.09, 20), redMat);
    pad.scale.set(1, 0.68, 1);
    pad.position.set(0, 0.055, 0);
    group.add(pad);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), redMat);
    dome.scale.set(1, 0.28, 1);
    dome.position.set(0, 0.075, 0);
    group.add(dome);
    const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.032, 0.14), rimMat);
    nozzle.position.set(0, 0.04, 0.27);
    group.add(nozzle);
  } else if (t.includes('gift') || t.includes('glitter') || t.includes('box')) {
    const boxMat = makeMat(0x06b6d4, { roughness: 0.4 });
    const ribbonMat = makeMat(0xfacc15, { roughness: 0.25, metalness: 0.55, emissive: 0xca8a04, emissiveIntensity: 0.25 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.46), boxMat);
    box.position.set(0, 0.21, 0);
    group.add(box);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.09, 0.50), makeMat(0xec4899, { roughness: 0.4 }));
    lid.position.set(0, 0.43, 0);
    group.add(lid);
    const ribA = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.48, 0.08), ribbonMat);
    ribA.position.set(0, 0.24, 0);
    group.add(ribA);
    const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.51), ribbonMat);
    ribB.position.set(0, 0.24, 0);
    group.add(ribB);
    for (const side of [-1, 1]) {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 14), ribbonMat);
      bow.position.set(side * 0.08, 0.52, 0);
      bow.rotation.y = side * 0.4;
      group.add(bow);
    }
  } else if (t.includes('spider')) {
    const fuzzMat = makeMat(0x18181b, { roughness: 0.85 });
    const eyeMat = makeMat(0xef4444, { emissive: 0xdc2626, emissiveIntensity: 1.0 });
    const abd = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), fuzzMat);
    abd.scale.set(1, 0.8, 1.25);
    abd.position.set(0, 0.14, -0.10);
    group.add(abd);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), fuzzMat);
    head.position.set(0, 0.12, 0.09);
    group.add(head);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
      eye.position.set(side * 0.04, 0.15, 0.17);
      group.add(eye);
      for (let i = 0; i < 4; i++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.010, 0.32, 6), fuzzMat);
        leg.position.set(side * 0.18, 0.09, -0.14 + i * 0.095);
        leg.rotation.z = side * 1.1;
        group.add(leg);
      }
    }
  } else if (t.includes('airhorn') || t.includes('horn')) {
    const redMat = makeMat(0xdc2626, { roughness: 0.3, metalness: 0.35 });
    const canMat = makeMat(0xe2e8f0, { roughness: 0.25, metalness: 0.78 });
    const btnMat = makeMat(0xfacc15, { roughness: 0.35 });
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 14), canMat);
    can.position.set(0, 0.13, 0);
    group.add(can);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.05, 14), redMat);
    cap.position.set(0, 0.28, 0);
    group.add(cap);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 14, 1, true), redMat);
    horn.material.side = THREE.DoubleSide;
    horn.rotation.x = -Math.PI * 0.5;
    horn.position.set(0, 0.32, 0.14);
    group.add(horn);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.055), btnMat);
    trigger.position.set(0, 0.35, -0.02);
    group.add(trigger);
  } else if (t.includes('paint')) {
    const canMat = makeMat(0xcbd5e1, { roughness: 0.3, metalness: 0.78 });
    const paintMat = makeMat(0xec4899, { roughness: 0.16, emissive: 0xbe185d, emissiveIntensity: 0.3 });
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.34, 18), canMat);
    can.position.set(0, 0.17, 0);
    group.add(can);
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.18, 18), paintMat);
    top.rotation.x = -Math.PI * 0.5;
    top.position.set(0, 0.345, 0);
    group.add(top);
    // Bright pink paint drips running down the side!
    for (const [ang, len] of [[0.3, 0.18], [1.4, 0.24], [3.5, 0.14], [5.1, 0.21]]) {
      const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, len, 4, 6), paintMat);
      drip.position.set(Math.cos(ang) * 0.195, 0.34 - len * 0.5, Math.sin(ang) * 0.195);
      group.add(drip);
    }
    const wire = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.01, 6, 16, Math.PI), canMat);
    wire.position.set(0, 0.32, 0);
    wire.rotation.x = 0.4;
    group.add(wire);
  } else {
    // Classic bright yellow 4-petal cartoon banana peel!
    const yellowMat = makeMat(0xfacc15, { roughness: 0.45 });
    const innerMat = makeMat(0xfef9c3, { roughness: 0.65 });
    const stemMat = makeMat(0x713f12, { roughness: 0.85 });

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.09, 8), stemMat);
    stem.position.set(0, 0.14, 0);
    group.add(stem);

    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.35;
      const petalPivot = new THREE.Group();
      petalPivot.position.set(0, 0.11, 0);
      petalPivot.rotation.y = ang;

      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.028, 0.28), yellowMat);
      petal.position.set(0, -0.055, 0.13);
      petal.rotation.x = 0.42;
      petalPivot.add(petal);

      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.012, 0.22), innerMat);
      inner.position.set(0, -0.042, 0.12);
      inner.rotation.x = 0.42;
      petalPivot.add(inner);

      group.add(petalPivot);
    }
  }

  enableShadows(group, true, true);
  return group;
}


// ---------------------------------------------------------------------------
// 11. NEW RICH 3D WORLD & INTERACTIVE PROP BUILDERS (All grounded at y = 0)
// ---------------------------------------------------------------------------

/**
 * 1. Detailed 3D Chairs for Oma chi sitting pranks & rich world staging!
 * Styles: 'armchair' | 'bench' | 'beach_chair' | 'throne'
 * Returns { group, seatY: 0.56, seatOffset: new THREE.Vector3(0, 0.56, 0.05) }
 */
export function createChair(style = 'armchair') {
  const proc = getProceduralTextures();
  const s = String(style || 'armchair').toLowerCase();
  const group = new THREE.Group();
  group.name = `Chair_${s}`;

  const seatY = 0.56;
  const seatOffset = new THREE.Vector3(0, seatY, 0.05);

  if (s === 'bench') {
    // Classic park/garden wooden slat bench with ornate dark wrought-iron sides
    const woodMat = makeMat(0xb67b44, { map: withTextureRepeat(proc.wood, 2, 1), roughness: 0.74 });
    const ironMat = makeMat(0x1f2937, { roughness: 0.45, metalness: 0.78 });
    const boltMat = makeMat(0xd4af37, { roughness: 0.3, metalness: 0.8 });

    const benchW = 1.86;
    for (const side of [-1, 1]) {
      const sx = side * (benchW * 0.44);
      // Front & rear iron legs grounded cleanly at y = 0
      const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.78, 0.075), ironMat);
      frontLeg.position.set(sx, 0.39, 0.28);
      group.add(frontLeg);

      const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.56, 0.075), ironMat);
      backLeg.position.set(sx, 0.28, -0.28);
      group.add(backLeg);

      // Reclined iron backrest spine
      const backSpine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.065), ironMat);
      backSpine.position.set(sx, 0.86, -0.34);
      backSpine.rotation.x = -0.18;
      group.add(backSpine);

      // Horizontal seat bearer & curved side armrest (top ~0.79)
      const bearer = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.065, 0.64), ironMat);
      bearer.position.set(sx, 0.49, 0.0);
      group.add(bearer);

      const armTop = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.66), ironMat);
      armTop.position.set(sx, 0.79, -0.02);
      group.add(armTop);

      // Decorative iron side scroll ring
      const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 16), ironMat);
      scroll.rotation.y = Math.PI * 0.5;
      scroll.position.set(sx, 0.64, 0.0);
      group.add(scroll);
    }

    // Cross stabilizer bar underneath
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, benchW * 0.88, 8), ironMat);
    crossBar.rotation.z = Math.PI * 0.5;
    crossBar.position.set(0, 0.24, -0.14);
    group.add(crossBar);

    // 4 contoured wooden seat slats (top flush at y = 0.56)
    for (let i = 0; i < 4; i++) {
      const sz = -0.22 + i * 0.155;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.05, 0.125), woodMat);
      slat.position.set(0, 0.535, sz);
      group.add(slat);

      for (const side of [-1, 1]) {
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), boltMat);
        bolt.position.set(side * (benchW * 0.44), 0.564, sz);
        group.add(bolt);
      }
    }

    // 3 reclined wooden backrest slats
    for (let i = 0; i < 3; i++) {
      const by = 0.76 + i * 0.18;
      const bz = -0.32 - i * 0.032;
      const bSlat = new THREE.Mesh(new THREE.BoxGeometry(benchW, 0.135, 0.045), woodMat);
      bSlat.position.set(0, by, bz);
      bSlat.rotation.x = -0.18;
      group.add(bSlat);
    }
  } else if (s === 'beach_chair' || s === 'beach') {
    // Striped blue-and-white wooden beach lounger
    const pineMat = makeMat(0xe2b87d, { map: proc.wood, roughness: 0.72 });
    const stripeMat = makeMat(0xffffff, { map: getBeachStripeTexture(), roughness: 0.82 });
    const whiteTrimMat = makeMat(0xf8fafc, { roughness: 0.75 });

    // Wooden folding X-frame side rails grounded at y = 0
    for (const side of [-1, 1]) {
      const sx = side * 0.44;
      const legA = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.80, 0.065), pineMat);
      legA.position.set(sx, 0.36, 0.02);
      legA.rotation.x = 0.62;
      group.add(legA);

      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.80, 0.065), pineMat);
      legB.position.set(sx, 0.36, 0.02);
      legB.rotation.x = -0.62;
      group.add(legB);

      // Ground runner skid so base rests cleanly flat on y = 0
      const skid = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.84), pineMat);
      skid.position.set(sx, 0.0225, 0.02);
      group.add(skid);

      // Side backrest frame uprights
      const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.86, 0.06), pineMat);
      backPost.position.set(sx, 0.90, -0.36);
      backPost.rotation.x = -0.24;
      group.add(backPost);

      // Wooden armrests (top ~0.78)
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.045, 0.72), pineMat);
      arm.position.set(sx, 0.77, 0.02);
      group.add(arm);

      const armSupport = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.05), pineMat);
      armSupport.position.set(sx, 0.64, 0.30);
      group.add(armSupport);
    }

    // Wooden front & top cross dowels
    const frontDowel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.92, 10), pineMat);
    frontDowel.rotation.z = Math.PI * 0.5;
    frontDowel.position.set(0, 0.52, 0.38);
    group.add(frontDowel);

    const topDowel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.92, 10), pineMat);
    topDowel.rotation.z = Math.PI * 0.5;
    topDowel.position.set(0, 1.30, -0.46);
    group.add(topDowel);

    // Striped canvas seat cushion (top at y = 0.56)
    const seatSling = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.075, 0.74), stripeMat);
    seatSling.position.set(0, 0.522, 0.02);
    group.add(seatSling);

    // Reclined striped canvas backrest
    const backSling = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.78, 0.06), stripeMat);
    backSling.position.set(0, 0.90, -0.35);
    backSling.rotation.x = -0.24;
    group.add(backSling);

    // Cute white-trimmed striped beach headrest pillow
    const pillow = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.44, 6, 10), stripeMat);
    pillow.rotation.z = Math.PI * 0.5;
    pillow.position.set(0, 1.20, -0.37);
    group.add(pillow);

    for (const side of [-1, 1]) {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), whiteTrimMat);
      tie.position.set(side * 0.25, 1.21, -0.40);
      group.add(tie);
    }
  } else if (s === 'throne') {
    // Purple-gold ornate carnival/manor high-back royal throne
    const goldMat = makeMat(0xeab308, { roughness: 0.24, metalness: 0.82 });
    const darkGoldMat = makeMat(0xb45309, { roughness: 0.34, metalness: 0.72 });
    const velvetMat = makeMat(0x581c87, { roughness: 0.86, metalness: 0.04 });
    const plushMat = makeMat(0x7e22ce, { roughness: 0.84, metalness: 0.05 });
    const gemMat = makeMat(0xec4899, {
      roughness: 0.12,
      metalness: 0.2,
      emissive: 0xdb2777,
      emissiveIntensity: 0.9
    });

    // Ornate carved plinth feet grounded cleanly at y = 0
    for (const [lx, lz] of [[-0.44, 0.36], [0.44, 0.36], [-0.44, -0.36], [0.44, -0.36]]) {
      const footBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.10, 10), darkGoldMat);
      footBase.position.set(lx, 0.05, lz);
      group.add(footBase);

      const legShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.36, 10), goldMat);
      legShaft.position.set(lx, 0.26, lz);
      group.add(legShaft);
    }

    // Carved gilded seat frame
    const seatFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 0.86), goldMat);
    seatFrame.position.set(0, 0.44, 0.0);
    group.add(seatFrame);

    // Royal purple velvet seat cushion (top at y = 0.56)
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.76), plushMat);
    cushion.position.set(0, 0.50, 0.03);
    group.add(cushion);

    // Tall majestic velvet backrest framed in gold pillars
    const backVelvet = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.24, 0.14), velvetMat);
    backVelvet.position.set(0, 1.14, -0.37);
    group.add(backVelvet);

    // Tufted golden diamond buttons on backrest
    for (const by of [0.88, 1.14, 1.40]) {
      for (const bx of [-0.20, 0.20]) {
        const tuft = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), goldMat);
        tuft.position.set(bx, by, -0.295);
        group.add(tuft);
      }
    }

    // Ornate side pillars & arched golden crown crest
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 1.38, 10), goldMat);
      pillar.position.set(side * 0.46, 1.16, -0.37);
      group.add(pillar);

      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.20, 8), goldMat);
      spire.position.set(side * 0.46, 1.94, -0.37);
      group.add(spire);
    }

    const crownArch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.058, 10, 20, Math.PI), goldMat);
    crownArch.position.set(0, 1.68, -0.37);
    group.add(crownArch);

    const crownFill = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.11, 20, 1, false, 0, Math.PI), velvetMat);
    crownFill.rotation.z = Math.PI * 0.5;
    crownFill.rotation.y = Math.PI * 0.5;
    crownFill.position.set(0, 1.68, -0.37);
    group.add(crownFill);

    // Royal crest finial + glowing gem medallion!
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 6), goldMat);
    crest.position.set(0, 2.24, -0.37);
    group.add(crest);

    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), gemMat);
    gem.position.set(0, 1.90, -0.30);
    group.add(gem);

    // Carved gold-trimmed armrests topped with golden finial orbs (top ~0.83)
    for (const side of [-1, 1]) {
      const armBase = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.72), velvetMat);
      armBase.position.set(side * 0.47, 0.65, -0.02);
      group.add(armBase);

      const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 0.76), goldMat);
      armPad.position.set(side * 0.47, 0.82, 0.0);
      group.add(armPad);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), goldMat);
      orb.position.set(side * 0.47, 0.85, 0.39);
      group.add(orb);
    }
  } else {
    // Default 'armchair': plush burgundy/rose-pink velvet armchair with armrests, tufted backrest & seat cushion
    const woodMat = makeMat(0x522e1d, { roughness: 0.62 });
    const burgundyMat = makeMat(0x9f1239, { roughness: 0.84 });
    const roseCushionMat = makeMat(0xbe185d, { roughness: 0.82 });
    const pipingMat = makeMat(0xf472b6, { roughness: 0.68 });
    const buttonMat = makeMat(0xfda4af, { roughness: 0.55 });

    // 4 tapered mahogany wooden legs grounded cleanly at y = 0
    for (const [lx, lz] of [[-0.41, 0.34], [0.41, 0.34], [-0.41, -0.34], [0.41, -0.34]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.032, 0.24, 10), woodMat);
      leg.position.set(lx, 0.12, lz);
      group.add(leg);
    }

    // Upholstered lower base apron
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.22, 0.84), burgundyMat);
    base.position.set(0, 0.33, 0.0);
    group.add(base);

    // Plush seat cushion (top cleanly at y = 0.56!)
    const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.72), roseCushionMat);
    seatCushion.position.set(0, 0.49, 0.04);
    group.add(seatCushion);

    // Rounded front cushion lip bolster
    const frontLip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.76, 12), roseCushionMat);
    frontLip.rotation.z = Math.PI * 0.5;
    frontLip.position.set(0, 0.492, 0.39);
    group.add(frontLip);

    // Subtle pink welt trim strip along base
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.025, 0.86), pipingMat);
    trim.position.set(0, 0.24, 0.0);
    group.add(trim);

    // Plush tufted backrest
    const backFrame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.86, 0.20), burgundyMat);
    backFrame.position.set(0, 0.90, -0.34);
    backFrame.rotation.x = -0.08;
    group.add(backFrame);

    const backPad = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.76, 0.12), roseCushionMat);
    backPad.position.set(0, 0.90, -0.26);
    backPad.rotation.x = -0.08;
    group.add(backPad);

    // Soft rounded top crest pillow roll
    const crestRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.96, 12), burgundyMat);
    crestRoll.rotation.z = Math.PI * 0.5;
    crestRoll.position.set(0, 1.33, -0.37);
    group.add(crestRoll);

    // 6 decorative plush button tufts on backrest!
    for (const ty of [0.76, 1.04]) {
      for (const tx of [-0.22, 0, 0.22]) {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), buttonMat);
        tuft.scale.set(1, 1, 0.55);
        tuft.position.set(tx, ty, -0.19 - (ty - 0.76) * 0.08);
        group.add(tuft);
      }
    }

    // Plush curved armrests on left & right (top ~0.81, matching Oma chi's seated arms!)
    for (const side of [-1, 1]) {
      const armWall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.38, 0.78), burgundyMat);
      armWall.position.set(side * 0.45, 0.61, 0.02);
      group.add(armWall);

      const armRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.80, 12), roseCushionMat);
      armRoll.rotation.x = Math.PI * 0.5;
      armRoll.position.set(side * 0.45, 0.79, 0.02);
      group.add(armRoll);

      const armButton = new THREE.Mesh(new THREE.CircleGeometry(0.068, 12), pipingMat);
      armButton.position.set(side * 0.45, 0.79, 0.425);
      group.add(armButton);
    }
  }

  enableShadows(group, true, true);
  return {
    group,
    seatY,
    seatOffset
  };
}

/**
 * 2. Interactive 2.4m Circular 3D Trampoline with metal rim, spring legs,
 * bouncy mat with bright neon yellow/cyan chevron glow & bounce animation!
 */
export function createTrampoline() {
  const group = new THREE.Group();
  group.name = 'Trampoline';

  const radius = 1.20; // 2.4m wide
  const frameY = 0.52;

  const steelMat = makeMat(0x94a3b8, { roughness: 0.32, metalness: 0.82 });
  const padMat = makeMat(0x0284c7, { roughness: 0.48, metalness: 0.08 });
  const rubberMat = makeMat(0x111827, { roughness: 0.9 });
  const matSurfaceMat = makeMat(0xffffff, {
    map: getTrampolineMatTexture(),
    emissive: 0x0ea5e9,
    emissiveMap: getTrampolineMatTexture(),
    emissiveIntensity: 0.65,
    roughness: 0.65
  });

  // 6 sturdy vertical steel legs + lower cross braces + rubber feet grounded at y = 0
  const legCount = 6;
  for (let i = 0; i < legCount; i++) {
    const a = (i / legCount) * Math.PI * 2;
    const lx = Math.cos(a) * (radius - 0.06);
    const lz = Math.sin(a) * (radius - 0.06);

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, frameY, 10), steelMat);
    leg.position.set(lx, frameY * 0.5, lz);
    group.add(leg);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.05, 10), rubberMat);
    foot.position.set(lx, 0.025, lz);
    group.add(foot);
  }

  // Stabilizing lower steel hoop
  const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.06, 0.022, 8, 28), steelMat);
  lowerRing.rotation.x = Math.PI * 0.5;
  lowerRing.position.set(0, 0.14, 0);
  group.add(lowerRing);

  // Outer tubular metal frame rim
  const metalRim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.052, 10, 32), steelMat);
  metalRim.rotation.x = Math.PI * 0.5;
  metalRim.position.set(0, frameY, 0);
  group.add(metalRim);

  // Blue outer safety spring pad ring
  const safetyPad = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.10, 0.075, 10, 32), padMat);
  safetyPad.rotation.x = Math.PI * 0.5;
  safetyPad.scale.set(1, 1, 0.55);
  safetyPad.position.set(0, frameY + 0.035, 0);
  group.add(safetyPad);

  // 16 visible radial tension springs connecting rim to jump mat
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 6), steelMat);
    spring.rotation.z = Math.PI * 0.5;
    spring.rotation.y = -a;
    spring.position.set(Math.cos(a) * (radius - 0.14), frameY - 0.01, Math.sin(a) * (radius - 0.14));
    group.add(spring);
  }

  // Bouncy mat group (dips and rebounds when triggered!)
  const matGroup = new THREE.Group();
  matGroup.position.set(0, frameY + 0.01, 0);
  group.add(matGroup);

  const jumpMat = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - 0.20, radius - 0.20, 0.035, 28),
    [rubberMat, matSurfaceMat, rubberMat]
  );
  matGroup.add(jumpMat);

  // Glowing floating neon yellow & cyan chevron aura rings hovering over the trampoline!
  const glowRingCyanMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const glowRingYellowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const haloCyan = new THREE.Mesh(new THREE.RingGeometry(0.84, 0.96, 32), glowRingCyanMat);
  haloCyan.rotation.x = -Math.PI * 0.5;
  haloCyan.position.set(0, frameY + 0.07, 0);
  group.add(haloCyan);

  const haloYellow = new THREE.Mesh(new THREE.RingGeometry(0.50, 0.60, 28), glowRingYellowMat);
  haloYellow.rotation.x = -Math.PI * 0.5;
  haloYellow.position.set(0, frameY + 0.12, 0);
  group.add(haloYellow);

  // 4 floating mini glowing 3D upward chevron arrows hovering gently above edge
  const risingChevrons = [];
  const chevMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 4), chevMat);
    cone.position.set(Math.cos(a) * 0.72, frameY + 0.30, Math.sin(a) * 0.72);
    group.add(cone);
    risingChevrons.push({ mesh: cone, angle: a, phase: i * 0.25 });
  }

  let bounceTimer = 0;

  function triggerBounce() {
    bounceTimer = 1.0;
  }

  function update(dt = 0.016, t = 0) {
    const safeDt = Math.min(dt || 0.016, 0.1);
    const pulse = 0.5 + 0.5 * Math.sin(t * 4.5);

    if (bounceTimer > 0) {
      bounceTimer = Math.max(0, bounceTimer - safeDt * 2.1);
      // Juicy damped harmonic dip -> spring launch oscillation!
      const phase = (1 - bounceTimer) * Math.PI * 3.5;
      const dip = -Math.sin(phase) * bounceTimer * 0.22;
      matGroup.position.y = frameY + 0.01 + dip;
      const stretch = 1 + Math.abs(dip) * 0.35;
      matGroup.scale.set(stretch, 1, stretch);
      matSurfaceMat.emissiveIntensity = 1.15 + bounceTimer * 1.1;
    } else {
      matGroup.position.y = frameY + 0.01;
      matGroup.scale.set(1, 1, 1);
      matSurfaceMat.emissiveIntensity = 0.55 + pulse * 0.35;
    }

    const boost = bounceTimer * 0.55;
    const s1 = 0.96 + pulse * 0.08 + boost * 0.22;
    haloCyan.scale.set(s1, s1, 1);
    haloCyan.position.y = frameY + 0.08 + pulse * 0.06 + boost * 0.45;
    glowRingCyanMat.opacity = 0.55 + pulse * 0.35;

    const s2 = 0.92 + (1 - pulse) * 0.12 + boost * 0.32;
    haloYellow.scale.set(s2, s2, 1);
    haloYellow.position.y = frameY + 0.16 + ((t * 0.45) % 0.42) + boost * 0.65;
    glowRingYellowMat.opacity = 0.45 + (1 - ((t * 0.45) % 0.42) / 0.42) * 0.45;

    for (const ch of risingChevrons) {
      const cycle = (t * 0.9 + ch.phase) % 1.0;
      ch.mesh.position.y = frameY + 0.18 + cycle * 0.65 + boost * 0.5;
      ch.mesh.rotation.y = t * 2.5 + ch.angle;
      const sc = 0.8 + Math.sin(cycle * Math.PI) * 0.45;
      ch.mesh.scale.setScalar(sc);
    }
  }

  group.userData.radius = radius;
  group.userData.triggerBounce = triggerBounce;
  group.userData.update = update;
  enableShadows(group, true, true);
  return group;
}


/**
 * 3. Bright red ribbed firework/soda hazard Explosive Barrel with yellow caution stripe,
 * "BOOM!" warning band, and sizzling glowing orange spark fuse on top!
 */
export function createExplosiveBarrel() {
  const group = new THREE.Group();
  group.name = 'ExplosiveBarrel';

  const barrelH = 1.06;
  const barrelR = 0.40;

  const sideMat = makeMat(0xffffff, {
    map: getExplosiveBarrelTexture(),
    roughness: 0.42,
    metalness: 0.25
  });
  const capMat = makeMat(0xb91c1c, { roughness: 0.45, metalness: 0.38 });
  const ribMat = makeMat(0x7f1d1d, { roughness: 0.38, metalness: 0.55 });
  const metalDark = makeMat(0x27272a, { roughness: 0.4, metalness: 0.72 });
  const fuseCordMat = makeMat(0xd6c7a1, { roughness: 0.95 });

  // Main ribbed steel hazard drum grounded cleanly at y = 0
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(barrelR, barrelR, barrelH, 22),
    [sideMat, capMat, capMat]
  );
  drum.position.set(0, barrelH * 0.5, 0);
  group.add(drum);

  // Raised reinforcing metal chime ribs (bottom, lower-mid, upper-mid, top rim)
  for (const ry of [0.04, 0.33, 0.73, barrelH - 0.03]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(barrelR + 0.012, 0.024, 8, 24), ribMat);
    rib.rotation.x = Math.PI * 0.5;
    rib.position.set(0, ry, 0);
    group.add(rib);
  }

  // Top metallic bung cap & pressure valve
  const bung = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), metalDark);
  bung.position.set(-0.16, barrelH + 0.02, 0.08);
  group.add(bung);

  const fuseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 0.05, 10), metalDark);
  fuseCollar.position.set(0, barrelH + 0.025, 0);
  group.add(fuseCollar);

  // Curved twisted spark fuse cord sticking out top!
  const fuseBase = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.14, 8), fuseCordMat);
  fuseBase.position.set(0.02, barrelH + 0.10, 0);
  fuseBase.rotation.z = -0.24;
  group.add(fuseBase);

  const fuseTipSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.10, 8), fuseCordMat);
  fuseTipSeg.position.set(0.065, barrelH + 0.19, 0.01);
  fuseTipSeg.rotation.z = -0.62;
  group.add(fuseTipSeg);

  // Sizzling glowing orange spark cluster at fuse tip
  const sparkGroup = new THREE.Group();
  sparkGroup.position.set(0.105, barrelH + 0.23, 0.01);
  group.add(sparkGroup);

  const coreMat = makeMat(0xfff7ed, {
    emissive: 0xff6b00,
    emissiveIntensity: 2.2,
    roughness: 0.1
  });
  const sparkCore = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), coreMat);
  sparkGroup.add(sparkCore);

  const glowSpriteMat = new THREE.SpriteMaterial({
    map: getSoftGlowTexture('#fb923c'),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sparkHalo = new THREE.Sprite(glowSpriteMat);
  sparkHalo.scale.set(0.42, 0.42, 1);
  sparkGroup.add(sparkHalo);

  const sparkShards = [];
  const shardColors = [0xfef08a, 0xfb923c, 0xef4444];
  for (let i = 0; i < 6; i++) {
    const sm = makeMat(shardColors[i % shardColors.length], {
      emissive: shardColors[i % shardColors.length],
      emissiveIntensity: 1.8
    });
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), sm);
    sparkGroup.add(shard);
    sparkShards.push({
      mesh: shard,
      angle: (i / 6) * Math.PI * 2,
      tilt: 0.4 + (i % 3) * 0.35,
      speed: 3.8 + (i % 4) * 1.1
    });
  }

  function update(dt = 0.016, t = 0) {
    const flicker = 0.72 + Math.sin(t * 34) * 0.22 + Math.cos(t * 51) * 0.14;
    sparkCore.scale.setScalar(0.85 + flicker * 0.45);
    coreMat.emissiveIntensity = 1.6 + flicker * 1.2;

    const haloSize = 0.34 + flicker * 0.20;
    sparkHalo.scale.set(haloSize, haloSize, 1);
    glowSpriteMat.opacity = 0.65 + flicker * 0.32;

    for (const s of sparkShards) {
      const cycle = (t * s.speed + s.angle) % 1.0;
      const dist = 0.03 + cycle * 0.16;
      const a = s.angle + t * 5.2;
      s.mesh.position.set(
        Math.cos(a) * dist,
        0.04 + Math.sin(cycle * Math.PI) * 0.12 - cycle * 0.05,
        Math.sin(a) * dist
      );
      s.mesh.rotation.set(t * 9, t * 7, 0);
      s.mesh.scale.setScalar(Math.max(0.15, 1.0 - cycle * 0.85));
    }
  }

  group.userData.update = update;
  update(0, 0);
  enableShadows(group, true, true);
  return group;
}


/**
 * 4. Retro colorful boombox Distraction Radio perched on a small wooden crate/stool,
 * with twin speakers, antenna, glowing LED strip, and floating neon musical note particles!
 */
export function createDistractionRadio() {
  const proc = getProceduralTextures();
  const group = new THREE.Group();
  group.name = 'DistractionRadio';

  // Small wooden crate/stool stand grounded cleanly at y = 0
  const crateH = 0.44;
  const crateMat = makeMat(0xc49154, { map: proc.crate, roughness: 0.78 });
  const stool = new THREE.Mesh(new THREE.BoxGeometry(0.56, crateH, 0.42), crateMat);
  stool.position.set(0, crateH * 0.5, 0);
  group.add(stool);

  // Retro boombox rig sitting atop crate (bounces slightly to the beat when playing!)
  const radioPivot = new THREE.Group();
  radioPivot.position.set(0, crateH, 0);
  group.add(radioPivot);

  const tealBodyMat = makeMat(0x0d9488, { roughness: 0.34, metalness: 0.18 });
  const pinkTrimMat = makeMat(0xec4899, { roughness: 0.32, metalness: 0.15 });
  const darkFaceMat = makeMat(0x111827, { roughness: 0.5, metalness: 0.35 });
  const chromeMat = makeMat(0xe2e8f0, { roughness: 0.18, metalness: 0.88 });
  const yellowAccent = makeMat(0xfacc15, { roughness: 0.35 });

  // Main boombox shell
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.36, 0.24), tealBodyMat);
  body.position.set(0, 0.19, 0);
  radioPivot.add(body);

  // Vibrant hot-pink side bumpers & top accent rail
  for (const side of [-1, 1]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.26), pinkTrimMat);
    bumper.position.set(side * 0.37, 0.19, 0);
    radioPivot.add(bumper);
  }

  // Front dark control bezel
  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.30, 0.025), darkFaceMat);
  frontPanel.position.set(0, 0.19, 0.118);
  radioPivot.add(frontPanel);

  // Twin circular speakers with pulsing woofer cones!
  const woofers = [];
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 20), chromeMat);
    rim.position.set(side * 0.22, 0.18, 0.132);
    radioPivot.add(rim);

    const speakerBack = new THREE.Mesh(new THREE.CircleGeometry(0.105, 18), makeMat(0x1f2937, { roughness: 0.7 }));
    speakerBack.position.set(side * 0.22, 0.18, 0.132);
    radioPivot.add(speakerBack);

    const woofer = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), yellowAccent);
    woofer.scale.set(1, 1, 0.45);
    woofer.position.set(side * 0.22, 0.18, 0.136);
    radioPivot.add(woofer);
    woofers.push(woofer);
  }

  // Central cassette tape deck & spinning spools
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.022), makeMat(0x334155, { roughness: 0.3 }));
  deck.position.set(0, 0.145, 0.132);
  radioPivot.add(deck);

  const spools = [];
  for (const side of [-1, 1]) {
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.028, 8), chromeMat);
    spool.rotation.x = Math.PI * 0.5;
    spool.position.set(side * 0.045, 0.145, 0.136);
    radioPivot.add(spool);
    spools.push(spool);
  }

  // Glowing 6-segment neon LED equalizer strip!
  const ledColors = [0x22d3ee, 0x4ade80, 0xfacc15, 0xfb923c, 0xf472b6, 0xa855f7];
  const ledMats = [];
  for (let i = 0; i < 6; i++) {
    const lm = makeMat(ledColors[i], {
      emissive: ledColors[i],
      emissiveIntensity: 0.45,
      roughness: 0.2
    });
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.022), lm);
    seg.position.set(-0.115 + i * 0.046, 0.275, 0.134);
    radioPivot.add(seg);
    ledMats.push(lm);
  }

  // Chrome carrying handle on top
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.10, 8), chromeMat);
    post.position.set(side * 0.24, 0.41, 0);
    radioPivot.add(post);
  }
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.52, 10), chromeMat);
  handleBar.rotation.z = Math.PI * 0.5;
  handleBar.position.set(0, 0.46, 0);
  radioPivot.add(handleBar);

  // Angled telescoping chrome antenna with glowing neon tip
  const antennaPivot = new THREE.Group();
  antennaPivot.position.set(0.28, 0.37, -0.05);
  antennaPivot.rotation.z = -0.32;
  radioPivot.add(antennaPivot);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.54, 8), chromeMat);
  rod.position.set(0, 0.27, 0);
  antennaPivot.add(rod);

  const tipMat = makeMat(0xf43f5e, { emissive: 0xf43f5e, emissiveIntensity: 0.9 });
  const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), tipMat);
  tipBall.position.set(0, 0.55, 0);
  antennaPivot.add(tipBall);

  // 8 floating neon musical note sprites rising joyfully when playing!
  const notesGroup = new THREE.Group();
  notesGroup.position.set(0, crateH + 0.45, 0);
  notesGroup.visible = false;
  group.add(notesGroup);

  const noteSpecs = [
    ['♪', '#22d3ee'],
    ['♫', '#f472b6'],
    ['♪', '#fde047'],
    ['♫', '#4ade80'],
    ['♪', '#c084fc'],
    ['♫', '#fb923c'],
    ['♪', '#38bdf8'],
    ['♫', '#facc15']
  ];
  const noteParticles = [];
  noteSpecs.forEach(([sym, col], idx) => {
    const sm = new THREE.SpriteMaterial({
      map: getMusicNoteTexture(sym, col),
      transparent: true,
      opacity: 0.95,
      depthWrite: false
    });
    const sp = new THREE.Sprite(sm);
    sp.scale.set(0.28, 0.28, 1);
    notesGroup.add(sp);
    noteParticles.push({
      sprite: sp,
      mat: sm,
      phase: idx / noteSpecs.length,
      angle: (idx / noteSpecs.length) * Math.PI * 2,
      radius: 0.22 + (idx % 3) * 0.14
    });
  });

  let isPlaying = false;

  function setPlaying(bool) {
    isPlaying = !!bool;
    notesGroup.visible = isPlaying;
    group.userData.isPlaying = isPlaying;
    if (!isPlaying) {
      radioPivot.position.y = crateH;
      radioPivot.rotation.set(0, 0, 0);
      for (const w of woofers) w.scale.set(1, 1, 0.45);
    }
  }

  function update(dt = 0.016, t = 0) {
    if (isPlaying) {
      // Rhythmic bass thump bounce + speaker woofer pump!
      const beat = Math.abs(Math.sin(t * 9.2));
      radioPivot.position.y = crateH + beat * 0.032;
      radioPivot.rotation.z = Math.sin(t * 4.6) * 0.045;

      const wScale = 0.92 + beat * 0.34;
      for (const w of woofers) {
        w.scale.set(wScale, wScale, 0.45 + beat * 0.4);
      }
      for (const sp of spools) {
        sp.rotation.y = t * 5.0;
      }

      // Rainbow dancing LED equalizer strip
      ledMats.forEach((m, idx) => {
        m.emissiveIntensity = 0.55 + Math.max(0, Math.sin(t * 11 + idx * 1.05)) * 1.45;
      });
      tipMat.emissiveIntensity = 1.0 + beat * 1.2;

      // Floating glowing neon musical notes spiraling upward!
      for (const n of noteParticles) {
        const cycle = (t * 0.52 + n.phase) % 1.0;
        const a = n.angle + t * 1.6;
        const r = n.radius + cycle * 0.25;
        n.sprite.position.set(
          Math.cos(a) * r,
          cycle * 1.35,
          Math.sin(a) * r
        );
        const fade = Math.sin(cycle * Math.PI);
        n.mat.opacity = Math.max(0, fade * 0.95);
        const sc = 0.22 + fade * 0.14;
        n.sprite.scale.set(sc, sc, 1);
      }
    } else {
      // Subtle standby LED blink
      const blink = 0.5 + 0.5 * Math.sin(t * 2.5);
      ledMats.forEach((m, idx) => {
        m.emissiveIntensity = idx === 0 ? 0.3 + blink * 0.5 : 0.12;
      });
      tipMat.emissiveIntensity = 0.35 + blink * 0.4;
    }
  }

  group.userData.isPlaying = isPlaying;
  group.userData.setPlaying = setPlaying;
  group.userData.update = update;
  enableShadows(group, true, true);
  return group;
}


/**
 * 5. Gleaming golden metallic 3D Bonus Coin cylinder with raised rim, star decal,
 * soft golden glow ring & spin/bob animation!
 */
export function createBonusCoin() {
  const group = new THREE.Group();
  group.name = 'BonusCoin';

  // Grounded soft golden glow ring at y = 0.03 so coin stays anchored cleanly to floor
  const floorHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const floorHalo = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.38, 24), floorHaloMat);
  floorHalo.rotation.x = -Math.PI * 0.5;
  floorHalo.position.set(0, 0.03, 0);
  group.add(floorHalo);

  // Floating spinning coin pivot
  const coinPivot = new THREE.Group();
  coinPivot.position.set(0, 0.78, 0);
  group.add(coinPivot);

  const goldRimMat = makeMat(0xfacc15, {
    roughness: 0.18,
    metalness: 0.88,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35
  });
  const faceMat = makeMat(0xffffff, {
    map: getCoinFaceTexture(),
    roughness: 0.22,
    metalness: 0.72,
    emissive: 0xa16207,
    emissiveIntensity: 0.28
  });

  // Main coin cylinder oriented upright
  const coinR = 0.34;
  const coinT = 0.075;
  const coinCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(coinR, coinR, coinT, 24),
    [goldRimMat, faceMat, faceMat]
  );
  coinCyl.rotation.x = Math.PI * 0.5;
  coinPivot.add(coinCyl);

  // Raised beveled metallic rims on both front & back faces
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(coinR - 0.012, 0.024, 10, 26), goldRimMat);
    rim.position.set(0, 0, side * (coinT * 0.5 - 0.005));
    coinPivot.add(rim);
  }

  // Soft golden additive glow ring around coin
  const auraSpriteMat = new THREE.SpriteMaterial({
    map: getSoftGlowTexture('#fde047'),
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const auraSprite = new THREE.Sprite(auraSpriteMat);
  auraSprite.scale.set(1.18, 1.18, 1);
  coinPivot.add(auraSprite);

  // 4 tiny orbiting golden sparkle diamonds
  const sparkles = [];
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending
  });
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const yOff = i % 2 === 0 ? 0.18 : -0.18;
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), sparkMat);
    sp.position.set(Math.cos(angle) * 0.48, 0.78 + yOff, Math.sin(angle) * 0.48);
    group.add(sp);
    sparkles.push({ mesh: sp, angle, yOff });
  }

  function update(dt = 0.016, t = 0) {
    const bobY = 0.78 + Math.sin(t * 3.1) * 0.14;
    coinPivot.position.y = bobY;
    coinPivot.rotation.y = t * 2.6;

    const pulse = 0.5 + 0.5 * Math.sin(t * 4.5);
    const floorScale = 0.88 + pulse * 0.24;
    floorHalo.scale.set(floorScale, floorScale, 1);
    floorHaloMat.opacity = 0.38 + pulse * 0.28;

    const auraSize = 1.05 + pulse * 0.26;
    auraSprite.scale.set(auraSize, auraSize, 1);
    auraSpriteMat.opacity = 0.45 + pulse * 0.30;

    for (const s of sparkles) {
      const a = s.angle + t * 2.2;
      s.mesh.position.set(
        Math.cos(a) * 0.48,
        bobY + s.yOff + Math.sin(t * 4 + s.angle) * 0.08,
        Math.sin(a) * 0.48
      );
      s.mesh.rotation.y = t * 4;
      s.mesh.scale.setScalar(0.65 + Math.abs(Math.sin(t * 5 + s.angle)) * 0.55);
    }
  }

  group.userData.update = update;
  enableShadows(group, true, true);
  return group;
}


/**
 * 6. Multi-tiered sculpted stone garden Fountain with water basin, central pedestal,
 * and animated splashing 3D water stream arcs!
 */
export function createFountain() {
  const proc = getProceduralTextures();
  const group = new THREE.Group();
  group.name = 'Fountain';

  const basinR = 2.0;
  const stoneMat = makeMat(0xb8bec6, { map: withTextureRepeat(proc.stone, 2, 2), roughness: 0.85 });
  const darkStoneMat = makeMat(0x8b929b, { map: proc.stone, roughness: 0.88 });
  const waterTex = withTextureRepeat(proc.water, 2.5, 2.5);
  const waterMat = makeMat(0x38bdf8, {
    map: waterTex,
    roughness: 0.14,
    metalness: 0.15,
    transparent: true,
    opacity: 0.90
  });
  const dropMat = makeMat(0xbae6fd, {
    roughness: 0.1,
    metalness: 0.05,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.82
  });

  // Stepped stone foundation base grounded at y = 0
  const baseSlab = new THREE.Mesh(new THREE.CylinderGeometry(basinR + 0.12, basinR + 0.18, 0.12, 24), darkStoneMat);
  baseSlab.position.set(0, 0.06, 0);
  group.add(baseSlab);

  // Outer carved stone basin wall (hollow ring built via inner + outer rim)
  const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(basinR, basinR, 0.44, 24, 1, true), stoneMat);
  basinWall.material.side = THREE.DoubleSide;
  basinWall.position.set(0, 0.30, 0);
  group.add(basinWall);

  const basinRim = new THREE.Mesh(new THREE.TorusGeometry(basinR - 0.04, 0.10, 10, 28), stoneMat);
  basinRim.rotation.x = Math.PI * 0.5;
  basinRim.position.set(0, 0.50, 0);
  group.add(basinRim);

  // Shimmering basin water disc
  const basinWater = new THREE.Mesh(new THREE.CircleGeometry(basinR - 0.06, 28), waterMat);
  basinWater.rotation.x = -Math.PI * 0.5;
  basinWater.position.set(0, 0.42, 0);
  group.add(basinWater);

  // Fluted central stone pedestal
  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.42, 14), darkStoneMat);
  pedBase.position.set(0, 0.32, 0);
  group.add(pedBase);

  const pedShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.72, 14), stoneMat);
  pedShaft.position.set(0, 0.82, 0);
  group.add(pedShaft);

  // Tier 1 sculpted wide stone bowl (y ~ 1.18)
  const tier1Bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 0.44, 0.24, 20), stoneMat);
  tier1Bowl.position.set(0, 1.16, 0);
  group.add(tier1Bowl);

  const tier1Rim = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.06, 8, 24), stoneMat);
  tier1Rim.rotation.x = Math.PI * 0.5;
  tier1Rim.position.set(0, 1.28, 0);
  group.add(tier1Rim);

  const tier1Water = new THREE.Mesh(new THREE.CircleGeometry(1.00, 22), waterMat);
  tier1Water.rotation.x = -Math.PI * 0.5;
  tier1Water.position.set(0, 1.26, 0);
  group.add(tier1Water);

  // Upper sculpted column -> Tier 2 stone bowl (y ~ 1.84)
  const upperCol = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.52, 12), stoneMat);
  upperCol.position.set(0, 1.52, 0);
  group.add(upperCol);

  const tier2Bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.26, 0.20, 18), stoneMat);
  tier2Bowl.position.set(0, 1.82, 0);
  group.add(tier2Bowl);

  const tier2Rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.048, 8, 20), stoneMat);
  tier2Rim.rotation.x = Math.PI * 0.5;
  tier2Rim.position.set(0, 1.92, 0);
  group.add(tier2Rim);

  const tier2Water = new THREE.Mesh(new THREE.CircleGeometry(0.52, 18), waterMat);
  tier2Water.rotation.x = -Math.PI * 0.5;
  tier2Water.position.set(0, 1.90, 0);
  group.add(tier2Water);

  // Finial pineapple/urn water spout at apex (y ~ 2.34)
  const spoutNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.36, 10), darkStoneMat);
  spoutNeck.position.set(0, 2.08, 0);
  group.add(spoutNeck);

  const spoutUrn = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), stoneMat);
  spoutUrn.scale.set(1, 1.25, 1);
  spoutUrn.position.set(0, 2.30, 0);
  group.add(spoutUrn);

  // Animated 3D splashing water stream arcs!
  const waterDrops = [];
  const dropGeo = new THREE.SphereGeometry(0.042, 6, 6);

  function addArcStreams(count, beadsPerArc, rStart, yStart, rEnd, yEnd, apexBoost, speed) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      for (let b = 0; b < beadsPerArc; b++) {
        const mesh = new THREE.Mesh(dropGeo, dropMat);
        group.add(mesh);
        waterDrops.push({
          mesh,
          angle,
          phase: (b / beadsPerArc) + (i % 2) * 0.08,
          rStart,
          yStart,
          rEnd,
          yEnd,
          apexBoost,
          speed
        });
      }
    }
  }

  // Top fountain crown arcs -> Tier 2 bowl
  addArcStreams(6, 5, 0.06, 2.44, 0.44, 1.90, 0.36, 1.35);
  // Tier 2 spill streams -> Tier 1 bowl
  addArcStreams(8, 5, 0.56, 1.92, 0.86, 1.26, 0.14, 1.50);
  // Tier 1 cascade streams -> main pool basin
  addArcStreams(10, 5, 1.04, 1.28, 1.54, 0.42, 0.16, 1.40);

  // Animated white water splash foam rings on basin surface
  const foamRings = [];
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.38, 1.66, 28), foamMat.clone());
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.set(0, 0.435 + i * 0.002, 0);
    group.add(ring);
    foamRings.push({ mesh: ring, phase: i / 3 });
  }

  function update(dt = 0.016, t = 0) {
    waterTex.offset.x = (t * 0.06) % 1;
    waterTex.offset.y = (t * 0.04) % 1;

    for (const d of waterDrops) {
      const u = (t * d.speed + d.phase) % 1.0;
      const r = d.rStart + (d.rEnd - d.rStart) * u;
      // Smooth parabolic arc from yStart -> apex -> yEnd
      const y = d.yStart + (d.yEnd - d.yStart) * u + Math.sin(u * Math.PI) * d.apexBoost;
      d.mesh.position.set(Math.cos(d.angle) * r, y, Math.sin(d.angle) * r);
      const sc = 0.65 + Math.sin(u * Math.PI) * 0.55;
      d.mesh.scale.set(sc * 0.85, sc * 1.25, sc * 0.85);
    }

    for (const f of foamRings) {
      const u = (t * 0.9 + f.phase) % 1.0;
      const sc = 0.88 + u * 0.24;
      f.mesh.scale.set(sc, sc, 1);
      f.mesh.material.opacity = Math.sin(u * Math.PI) * 0.65;
    }
  }

  group.userData.radius = basinR;
  group.userData.update = update;
  update(0, 0);
  enableShadows(group, true, true);
  return group;
}


/**
 * 7. Fast creepy 3D Mini Spider minion (~0.75m wide):
 * glossy dark-purple/black abdomen & cephalothorax, 4 glowing crimson eyes,
 * 8 articulated skittering spider legs!
 * Returns { group, update(dt, time, isMoving) }
 */
export function createMiniSpider() {
  const group = new THREE.Group();
  group.name = 'MiniSpider';

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.22, 0);
  group.add(bodyPivot);

  const chitinMat = makeMat(0x160a22, { roughness: 0.22, metalness: 0.32 });
  const darkPurpleMat = makeMat(0x2e1045, { roughness: 0.25, metalness: 0.25 });
  const crimsonMarkMat = makeMat(0xdc2626, {
    roughness: 0.3,
    emissive: 0x991b1b,
    emissiveIntensity: 0.75
  });
  const eyeGlowMat = makeMat(0xff1e2d, {
    roughness: 0.1,
    emissive: 0xff1122,
    emissiveIntensity: 2.0
  });

  // Plump glossy dark-purple/black abdomen (-Z)
  const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), chitinMat);
  abdomen.scale.set(1.05, 0.90, 1.32);
  abdomen.position.set(0, 0.04, -0.15);
  bodyPivot.add(abdomen);

  // Subtle crimson spider hourglass mark on abdomen top
  const markA = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.07, 4), crimsonMarkMat);
  markA.rotation.x = Math.PI * 0.5;
  markA.position.set(0, 0.175, -0.18);
  bodyPivot.add(markA);
  const markB = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.07, 4), crimsonMarkMat);
  markB.rotation.x = -Math.PI * 0.5;
  markB.position.set(0, 0.175, -0.11);
  bodyPivot.add(markB);

  // Cephalothorax (+Z)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), darkPurpleMat);
  head.scale.set(1.0, 0.85, 1.05);
  head.position.set(0, 0.01, 0.10);
  bodyPivot.add(head);

  // 4 glowing crimson eyes! (2 larger center + 2 smaller outer)
  const eyeCoords = [
    [-0.036, 0.045, 0.205, 0.024],
    [0.036, 0.045, 0.205, 0.024],
    [-0.078, 0.035, 0.182, 0.018],
    [0.078, 0.035, 0.182, 0.018]
  ];
  for (const [ex, ey, ez, er] of eyeCoords) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(er, 8, 8), eyeGlowMat);
    eye.position.set(ex, ey, ez);
    bodyPivot.add(eye);
  }

  // Twin curved sharp fangs (chelicerae) at front (+Z)
  for (const side of [-1, 1]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.095, 6), crimsonMarkMat);
    fang.rotation.x = Math.PI * 0.82;
    fang.rotation.z = side * 0.22;
    fang.position.set(side * 0.042, -0.045, 0.215);
    bodyPivot.add(fang);
  }

  // 8 Articulated skittering spider legs spanning ~0.75m wide, touching y = 0!
  const spiderLegs = [];
  const spreadAngles = [-0.62, -0.22, 0.22, 0.62];

  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const hipPivot = new THREE.Group();
      hipPivot.position.set(side * 0.085, 0.01, 0.08 - i * 0.055);
      const baseYaw = side > 0 ? spreadAngles[i] : Math.PI - spreadAngles[i];
      hipPivot.rotation.y = baseYaw;

      const femurPivot = new THREE.Group();
      femurPivot.rotation.z = 0.64;
      hipPivot.add(femurPivot);

      const femurLen = 0.20 + (i === 1 || i === 2 ? 0.03 : 0);
      const femur = new THREE.Mesh(
        new THREE.CylinderGeometry(0.013, 0.020, femurLen, 6),
        chitinMat
      );
      femur.rotation.z = -Math.PI * 0.5;
      femur.position.set(femurLen * 0.5, 0, 0);
      femurPivot.add(femur);

      const kneePivot = new THREE.Group();
      kneePivot.position.set(femurLen, 0, 0);
      kneePivot.rotation.z = -1.85;
      femurPivot.add(kneePivot);

      const kneeDot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), crimsonMarkMat);
      kneePivot.add(kneeDot);

      const tibiaLen = 0.36 + (i === 1 || i === 2 ? 0.03 : 0);
      const tibia = new THREE.Mesh(new THREE.ConeGeometry(0.016, tibiaLen, 6), chitinMat);
      tibia.rotation.z = -Math.PI * 0.5;
      tibia.position.set(tibiaLen * 0.5, 0, 0);
      kneePivot.add(tibia);

      bodyPivot.add(hipPivot);
      spiderLegs.push({
        side,
        index: i,
        hipPivot,
        femurPivot,
        kneePivot,
        baseYaw,
        phase: (i + (side > 0 ? 0 : 2)) * (Math.PI * 0.5)
      });
    }
  }

  function update(dt = 0.016, time = 0, isMoving = false) {
    const rate = isMoving ? 22.0 : 5.5;
    const amp = isMoving ? 0.48 : 0.10;

    bodyPivot.position.y = 0.22 + (isMoving ? Math.abs(Math.sin(time * rate)) * 0.035 : Math.sin(time * 3.8) * 0.012);
    bodyPivot.rotation.z = isMoving ? Math.sin(time * rate * 0.5) * 0.08 : Math.sin(time * 2.5) * 0.025;
    bodyPivot.rotation.x = isMoving ? 0.08 + Math.sin(time * rate) * 0.04 : 0;

    // Subtle abdomen pulse & eye glow pulse
    const pulse = 1 + Math.sin(time * 6.5) * 0.05;
    abdomen.scale.set(1.05 * pulse, 0.90 / pulse, 1.32 * pulse);
    eyeGlowMat.emissiveIntensity = 1.6 + Math.sin(time * 10) * 0.5;

    for (const leg of spiderLegs) {
      const s = Math.sin(time * rate + leg.phase);
      const c = Math.cos(time * rate + leg.phase);
      leg.hipPivot.rotation.y = leg.baseYaw + s * amp * 0.65;
      leg.femurPivot.rotation.z = 0.64 + Math.max(0, c) * amp;
      leg.kneePivot.rotation.z = -1.85 - c * amp * 0.45;
    }
  }

  enableShadows(group, true, true);
  return {
    group,
    update
  };
}

/**
 * 8. Atmospheric Sky Environment & Biome Ambient Particle System!
 * - Daytime/sunset: glowing 3D Sun + halo + 10 slow-drifting fluffy multi-puff 3D clouds overhead
 * - Night/graveyard: luminous cratered Moon (blood-red in horrorMode!) + 160 twinkling 3D stars overhead
 * - Plus 55 drifting 3D ambient particles matching the biome!
 * Returns { group, update(dt, time) }
 */
export function createSkyEnvironment(theme = 'backyard', nightMode = false, horrorMode = false) {
  const group = new THREE.Group();
  group.name = 'SkyEnvironment';

  const rawTheme = typeof theme === 'string'
    ? theme
    : (theme?.biome || theme?.propStyle || theme?.name || 'backyard');
  const themeKey = String(rawTheme).toLowerCase();

  const isHorror = Boolean(horrorMode || themeKey.includes('graveyard'));
  const isManor = themeKey.includes('manor') || themeKey.includes('haunted');
  const isNight = Boolean(nightMode || isHorror || isManor || themeKey.includes('night'));
  const isSunset = !isNight && (themeKey.includes('rooftop') || themeKey.includes('sunset'));
  const isCarnival = themeKey.includes('carnival');
  const isForestOrPond = themeKey.includes('forest') || themeKey.includes('pond');
  const isGardenOrBeach =
    themeKey.includes('backyard') ||
    themeKey.includes('garden') ||
    themeKey.includes('beach') ||
    themeKey.includes('salon') ||
    themeKey.includes('suburb') ||
    themeKey.includes('neighborhood');

  // Deterministic PRNG for clean repeatable sky & particles
  let seed = 4201;
  for (let i = 0; i < themeKey.length; i++) {
    seed = ((seed * 31) + themeKey.charCodeAt(i)) >>> 0;
  }
  if (isNight) seed ^= 0x9e3779b9;
  if (isHorror) seed ^= 0xdeadbeef;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const clouds = [];
  const starLayers = [];
  let celestialHalo = null;
  let celestialBody = null;

  if (!isNight) {
    // DAYTIME / SUNSET: Glowing 3D Sun sphere + radiant halo + 10 fluffy multi-puff 3D clouds!
    const sunColorHex = isSunset ? 0xfb923c : 0xfef08a;
    const sunHaloHex = isSunset ? '#f97316' : '#fde047';

    const sunMat = new THREE.MeshBasicMaterial({
      color: sunColorHex,
      fog: false
    });
    const sun = new THREE.Mesh(new THREE.SphereGeometry(4.6, 20, 16), sunMat);
    sun.position.set(44, isSunset ? 28 : 48, -56);
    group.add(sun);
    celestialBody = sun;

    const haloMat = new THREE.SpriteMaterial({
      map: getSoftGlowTexture(sunHaloHex),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.copy(sun.position);
    halo.scale.set(24, 24, 1);
    group.add(halo);
    celestialHalo = halo;

    // 10 fluffy multi-puff 3D clouds high overhead
    const cloudMat = new THREE.MeshStandardMaterial({
      color: isSunset ? 0xffe4d6 : 0xffffff,
      emissive: isSunset ? 0x7c2d12 : 0xdbeafe,
      emissiveIntensity: isSunset ? 0.28 : 0.22,
      roughness: 0.95,
      metalness: 0.0,
      fog: false
    });
    const puffGeo = new THREE.SphereGeometry(1, 10, 8);

    for (let c = 0; c < 10; c++) {
      const cloud = new THREE.Group();
      const puffCount = 4 + (c % 3);
      for (let p = 0; p < puffCount; p++) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        const rx = 1.6 + rand() * 1.6;
        const ry = 1.0 + rand() * 0.9;
        const rz = 1.4 + rand() * 1.3;
        puff.scale.set(rx, ry, rz);
        puff.position.set(
          (p - (puffCount - 1) * 0.5) * 1.9 + (rand() - 0.5) * 0.5,
          (rand() - 0.3) * 0.65,
          (rand() - 0.5) * 1.2
        );
        cloud.add(puff);
      }

      const startX = -68 + (c / 10) * 136 + (rand() - 0.5) * 10;
      const startY = 26 + rand() * 11;
      const startZ = -62 + rand() * 124;
      cloud.position.set(startX, startY, startZ);
      cloud.rotation.y = rand() * Math.PI * 2;
      group.add(cloud);

      clouds.push({
        mesh: cloud,
        speed: 0.45 + rand() * 0.55,
        baseY: startY,
        bobPhase: rand() * Math.PI * 2
      });
    }
  } else {
    // NIGHT / GRAVEYARD / HORROR: Luminous Moon (blood-red in horrorMode!) + 160 twinkling stars!
    const moonMat = new THREE.MeshBasicMaterial({
      map: getMoonTexture(isHorror),
      color: isHorror ? 0xff4444 : 0xf1f5f9,
      fog: false
    });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(4.4, 20, 16), moonMat);
    moon.position.set(-34, 44, -54);
    group.add(moon);
    celestialBody = moon;

    const moonHaloMat = new THREE.SpriteMaterial({
      map: getSoftGlowTexture(isHorror ? '#dc2626' : '#93c5fd'),
      transparent: true,
      opacity: isHorror ? 0.78 : 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    const moonHalo = new THREE.Sprite(moonHaloMat);
    moonHalo.position.copy(moon.position);
    moonHalo.scale.set(isHorror ? 22 : 18, isHorror ? 22 : 18, 1);
    group.add(moonHalo);
    celestialHalo = moonHalo;

    // 160 twinkling 3D stars overhead split into 2 alternating twinkle groups (80 + 80 = 160)
    const starTex = getSoftGlowTexture('#ffffff');
    const starPalette = isHorror
      ? [0xfecaca, 0xfef08a, 0xf8fafc, 0xfca5a5]
      : [0xffffff, 0xe0f2fe, 0xfef08a, 0xc4b5fd];

    for (let layer = 0; layer < 2; layer++) {
      const count = 80;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const tmpColor = new THREE.Color();

      for (let i = 0; i < count; i++) {
        const theta = rand() * Math.PI * 2;
        // High sky dome elevation angle: 18 deg .. 86 deg
        const phi = 0.30 + rand() * 1.18;
        const dist = 68 + rand() * 20;
        positions[i * 3] = Math.cos(theta) * Math.cos(phi) * dist;
        positions[i * 3 + 1] = Math.sin(phi) * dist + 4;
        positions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * dist;

        tmpColor.setHex(starPalette[Math.floor(rand() * starPalette.length)]);
        colors[i * 3] = tmpColor.r;
        colors[i * 3 + 1] = tmpColor.g;
        colors[i * 3 + 2] = tmpColor.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const mat = new THREE.PointsMaterial({
        size: layer === 0 ? 1.35 : 1.05,
        map: starTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false
      });

      const pts = new THREE.Points(geo, mat);
      group.add(pts);
      starLayers.push({ points: pts, mat, phase: layer * Math.PI, baseSize: layer === 0 ? 1.35 : 1.05 });
    }
  }

  // 55 DRIFTING 3D AMBIENT PARTICLES matching the biome!
  let particleMode = 'motes';
  if (isHorror || isManor) {
    particleMode = 'mist';
  } else if (isCarnival) {
    particleMode = 'confetti';
  } else if (isForestOrPond || isNight) {
    particleMode = 'fireflies';
  } else if (isGardenOrBeach) {
    particleMode = 'petals';
  }

  const ambientParticles = [];
  const particleCount = 55;
  const petalColors = [0xf472b6, 0xfef08a, 0x38bdf8, 0xfb7185, 0xffffff, 0xc084fc];
  const confettiColors = [0xec4899, 0x22d3ee, 0xfacc15, 0x4ade80, 0xf97316, 0xa855f7];
  const mistColors = isHorror ? [0xdc2626, 0x991b1b, 0x9ca3af, 0xef4444] : [0x9ca3af, 0x6b7280, 0xc084fc, 0xdc2626];

  const fireflyGeo = new THREE.SphereGeometry(0.055, 6, 6);
  const petalGeo = new THREE.PlaneGeometry(0.16, 0.11);
  const confettiGeo = new THREE.PlaneGeometry(0.14, 0.14);
  const mistGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const moteGeo = new THREE.OctahedronGeometry(0.055, 0);

  for (let i = 0; i < particleCount; i++) {
    let mesh;
    if (particleMode === 'fireflies') {
      const fm = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xfef08a : 0xfacc15,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      mesh = new THREE.Mesh(fireflyGeo, fm);
    } else if (particleMode === 'petals') {
      const col = petalColors[i % petalColors.length];
      const pm = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      });
      mesh = new THREE.Mesh(petalGeo, pm);
    } else if (particleMode === 'confetti') {
      const col = confettiColors[i % confettiColors.length];
      const cm = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide
      });
      mesh = new THREE.Mesh(confettiGeo, cm);
    } else if (particleMode === 'mist') {
      const col = mistColors[i % mistColors.length];
      const mm = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: col === 0x9ca3af || col === 0x6b7280 ? 0.24 : 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      mesh = new THREE.Mesh(mistGeo, mm);
      mesh.scale.set(1.3 + rand() * 1.1, 0.45 + rand() * 0.4, 1.3 + rand() * 1.1);
    } else {
      const mm = new THREE.MeshBasicMaterial({
        color: isSunset ? 0xfdba74 : 0xfef9c3,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      mesh = new THREE.Mesh(moteGeo, mm);
    }

    const bx = (rand() - 0.5) * 44;
    const by = particleMode === 'mist' ? (0.4 + rand() * 3.8) : (0.9 + rand() * 8.2);
    const bz = (rand() - 0.5) * 44;
    mesh.position.set(bx, by, bz);
    group.add(mesh);

    ambientParticles.push({
      mesh,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      speedX: (rand() - 0.5) * (particleMode === 'petals' ? 1.1 : 0.65),
      speedY: particleMode === 'confetti' || particleMode === 'petals' ? -(0.35 + rand() * 0.55) : (rand() - 0.5) * 0.25,
      speedZ: (rand() - 0.5) * (particleMode === 'petals' ? 1.0 : 0.65),
      phase: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 4.2,
      radius: 0.6 + rand() * 1.4
    });
  }

  function update(dt = 0.016, time = 0) {
    const safeDt = Math.min(dt || 0.016, 0.1);

    // Subtle breathing glow on Sun or Moon
    if (celestialHalo && celestialBody) {
      const pulse = 1 + Math.sin(time * 1.4) * 0.05;
      const baseScale = isNight ? (isHorror ? 22 : 18) : 24;
      celestialHalo.scale.set(baseScale * pulse, baseScale * pulse, 1);
      if (isNight) {
        celestialBody.rotation.y = time * 0.04;
      }
    }

    // Slow drifting fluffy 3D clouds
    for (const c of clouds) {
      c.mesh.position.x += c.speed * safeDt;
      if (c.mesh.position.x > 74) c.mesh.position.x = -74;
      c.mesh.position.y = c.baseY + Math.sin(time * 0.5 + c.bobPhase) * 0.35;
    }

    // Twinkling overhead night stars
    for (const sl of starLayers) {
      const tw = 0.5 + 0.5 * Math.sin(time * 2.2 + sl.phase);
      sl.mat.opacity = 0.45 + tw * 0.52;
      sl.mat.size = sl.baseSize * (0.88 + tw * 0.26);
    }

    // Biome ambient particles
    for (const p of ambientParticles) {
      if (particleMode === 'fireflies') {
        p.mesh.position.set(
          p.baseX + Math.sin(time * 0.7 + p.phase) * p.radius,
          p.baseY + Math.sin(time * 1.3 + p.phase * 1.7) * 0.65,
          p.baseZ + Math.cos(time * 0.6 + p.phase) * p.radius
        );
        const glow = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * 3.8 + p.phase * 2.3));
        p.mesh.material.opacity = glow;
        p.mesh.scale.setScalar(0.65 + glow * 0.75);
      } else if (particleMode === 'petals' || particleMode === 'confetti') {
        p.baseX += p.speedX * safeDt;
        p.baseY += p.speedY * safeDt;
        p.baseZ += p.speedZ * safeDt;
        if (p.baseY < 0.35) p.baseY = 9.2;
        if (p.baseX > 24) p.baseX = -24;
        if (p.baseX < -24) p.baseX = 24;
        if (p.baseZ > 24) p.baseZ = -24;
        if (p.baseZ < -24) p.baseZ = 24;

        p.mesh.position.set(
          p.baseX + Math.sin(time * 2.1 + p.phase) * 0.45,
          p.baseY,
          p.baseZ + Math.cos(time * 1.8 + p.phase) * 0.45
        );
        p.mesh.rotation.x += p.spin * safeDt;
        p.mesh.rotation.y += p.spin * 0.8 * safeDt;
        p.mesh.rotation.z = Math.sin(time * 3.2 + p.phase) * 0.8;
      } else if (particleMode === 'mist') {
        p.baseX += p.speedX * safeDt;
        p.baseZ += p.speedZ * safeDt;
        if (p.baseX > 24) p.baseX = -24;
        if (p.baseX < -24) p.baseX = 24;
        if (p.baseZ > 24) p.baseZ = -24;
        if (p.baseZ < -24) p.baseZ = 24;
        p.mesh.position.set(
          p.baseX + Math.sin(time * 0.5 + p.phase) * 0.9,
          p.baseY + Math.sin(time * 0.8 + p.phase) * 0.35,
          p.baseZ + Math.cos(time * 0.45 + p.phase) * 0.9
        );
        p.mesh.rotation.y = time * 0.3 + p.phase;
      } else {
        p.mesh.position.set(
          p.baseX + Math.sin(time * 0.6 + p.phase) * p.radius,
          p.baseY + Math.cos(time * 0.9 + p.phase) * 0.45,
          p.baseZ + Math.cos(time * 0.5 + p.phase) * p.radius
        );
        p.mesh.rotation.y = time + p.phase;
      }
    }
  }

  return {
    group,
    update
  };
}

/**
 * 9. Detailed Multi-Mesh 3D World Props (all grounded cleanly at y = 0):
 * 'bookshelf' | 'tv_stand' | 'couch' | 'flower_garden' | 'streetlight' | 'gnome' | 'picnic_table' | 'lamp_post'
 */
export function createRichProp(type = 'bookshelf') {
  const proc = getProceduralTextures();
  const t = String(type || 'bookshelf').toLowerCase();
  const group = new THREE.Group();
  group.name = `RichProp_${t}`;

  if (t === 'bookshelf') {
    const woodMat = makeMat(0x7c4a26, { map: proc.wood, roughness: 0.72 });
    const darkWoodMat = makeMat(0x522e16, { roughness: 0.78 });
    const goldMat = makeMat(0xfacc15, { roughness: 0.25, metalness: 0.78 });

    const w = 1.36;
    const h = 2.04;
    const d = 0.42;

    // Back panel & side walls grounded at y = 0
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.045), darkWoodMat);
    back.position.set(0, h * 0.5, -d * 0.5 + 0.0225);
    group.add(back);

    for (const side of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.065, h, d), woodMat);
      panel.position.set(side * (w * 0.5 - 0.0325), h * 0.5, 0);
      group.add(panel);
    }

    // Bottom plinth, 3 inner shelves & decorative crown top
    const shelfYs = [0.06, 0.52, 1.00, 1.48, h - 0.035];
    for (const sy of shelfYs) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(w + (sy > 1.9 ? 0.08 : 0), 0.065, d + (sy > 1.9 ? 0.05 : 0)), woodMat);
      plank.position.set(0, sy, 0);
      group.add(plank);
    }

    // Colorful rows of books with varied heights & playful leans!
    const bookColors = [
      0xdc2626, 0x2563eb, 0x16a34a, 0xd97706,
      0x9333ea, 0x0891b2, 0xe11d48, 0x4f46e5,
      0x65a30d, 0xc026d3, 0xea580c, 0x0f766e
    ];
    let colorIdx = 0;
    for (let row = 0; row < 3; row++) {
      const baseY = shelfYs[row] + 0.035;
      let cursorX = -0.56;
      for (let b = 0; b < 8 && cursorX < 0.50; b++) {
        const bw = 0.075 + ((row * 3 + b) % 3) * 0.018;
        const bh = 0.27 + ((row + b * 2) % 4) * 0.036;
        const bd = 0.24 + ((b + row) % 2) * 0.04;
        const bm = makeMat(bookColors[colorIdx++ % bookColors.length], { roughness: 0.65 });
        const book = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bm);
        const lean = b === 7 ? -0.18 : 0;
        book.position.set(cursorX + bw * 0.5 + (lean ? 0.03 : 0), baseY + bh * 0.5, 0.02);
        book.rotation.z = lean;
        group.add(book);
        cursorX += bw + 0.022;
      }
    }

    // Top shelf decorative books + mini golden trophy + miniature blue globe!
    const topBaseY = shelfYs[3] + 0.035;
    for (let b = 0; b < 4; b++) {
      const bm = makeMat(bookColors[colorIdx++ % bookColors.length], { roughness: 0.65 });
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.30 + (b % 2) * 0.04, 0.25), bm);
      bk.position.set(-0.50 + b * 0.10, topBaseY + 0.16, 0.02);
      group.add(bk);
    }

    // Cute miniature globe
    const globeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.06, 10), goldMat);
    globeStand.position.set(0.18, topBaseY + 0.03, 0.02);
    group.add(globeStand);
    const globeBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), makeMat(0x38bdf8, { roughness: 0.35 }));
    globeBall.position.set(0.18, topBaseY + 0.19, 0.02);
    group.add(globeBall);

    // Golden trophy cup
    const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.06, 10), darkWoodMat);
    cupBase.position.set(0.46, topBaseY + 0.03, 0.02);
    group.add(cupBase);
    const cupTop = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.04, 0.18, 12), goldMat);
    cupTop.position.set(0.46, topBaseY + 0.15, 0.02);
    group.add(cupTop);
  } else if (t === 'tv_stand') {
    const woodMat = makeMat(0x8a5a32, { map: proc.wood, roughness: 0.68 });
    const darkTrim = makeMat(0x18181b, { roughness: 0.35, metalness: 0.45 });
    const chromeMat = makeMat(0xdbeafe, { roughness: 0.2, metalness: 0.88 });
    const screenTex = getTvScreenTexture().clone();
    screenTex.needsUpdate = true;
    const screenMat = makeMat(0xffffff, {
      map: screenTex,
      emissive: 0x38bdf8,
      emissiveMap: screenTex,
      emissiveIntensity: 0.95,
      roughness: 0.12
    });

    // Mid-century wooden media cabinet grounded cleanly at y = 0
    for (const [lx, lz] of [[-0.66, 0.20], [0.66, 0.20], [-0.66, -0.20], [0.66, -0.20]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.16, 8), darkTrim);
      leg.position.set(lx, 0.08, lz);
      group.add(leg);
    }

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.42, 0.50), woodMat);
    cab.position.set(0, 0.37, 0);
    group.add(cab);

    // Side cabinet doors with chrome pulls
    for (const side of [-1, 1]) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.025), makeMat(0x6b4222, { roughness: 0.7 }));
      door.position.set(side * 0.48, 0.37, 0.252);
      group.add(door);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), chromeMat);
      knob.position.set(side * 0.32, 0.37, 0.275);
      group.add(knob);
    }

    // Center media bay + mini retro game console with glowing green power LED
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.30, 0.04), darkTrim);
    bay.position.set(0, 0.37, 0.24);
    group.add(bay);
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.24), makeMat(0x334155, { roughness: 0.4 }));
    consoleBox.position.set(0, 0.28, 0.18);
    group.add(consoleBox);
    const pwrLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.018, 0.02),
      makeMat(0x4ade80, { emissive: 0x22c55e, emissiveIntensity: 1.8 })
    );
    pwrLed.position.set(0.10, 0.28, 0.305);
    group.add(pwrLed);

    // Wide TV pedestal & glossy dark bezel sitting on cabinet top (y = 0.58)
    const tvFoot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.24), darkTrim);
    tvFoot.position.set(0, 0.60, 0);
    group.add(tvFoot);
    const tvNeck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), darkTrim);
    tvNeck.position.set(0, 0.68, -0.02);
    group.add(tvNeck);

    const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.76, 0.10), darkTrim);
    tvFrame.position.set(0, 1.08, -0.02);
    group.add(tvFrame);

    // Glowing animated TV screen!
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.64), screenMat);
    screen.position.set(0, 1.08, 0.036);
    group.add(screen);

    // Playful rabbit-ear retro antennas on top of TV
    for (const side of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.36, 6), chromeMat);
      ant.position.set(side * 0.16, 1.60, -0.02);
      ant.rotation.z = side * -0.45;
      group.add(ant);
    }

    group.userData.update = (dt = 0.016, time = 0) => {
      screenTex.offset.x = Math.sin(time * 0.8) * 0.04;
      screenMat.emissiveIntensity = 0.82 + Math.sin(time * 5.2) * 0.22;
    };
  } else if (t === 'couch') {
    // Plush 3-seater living room sofa with throw pillows!
    const woodMat = makeMat(0x522e1d, { roughness: 0.65 });
    const sofaMat = makeMat(0x0f766e, { roughness: 0.86 });
    const cushionMat = makeMat(0x14b8a6, { roughness: 0.84 });
    const pillowYellow = makeMat(0xfacc15, { roughness: 0.82 });
    const pillowCoral = makeMat(0xfb7185, { roughness: 0.82 });

    // 4 sturdy wooden feet grounded at y = 0
    for (const [lx, lz] of [[-1.02, 0.36], [1.02, 0.36], [-1.02, -0.36], [1.02, -0.36]]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.035, 0.14, 10), woodMat);
      foot.position.set(lx, 0.07, lz);
      group.add(foot);
    }

    // Main lower sofa deck
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.30, 0.24, 0.92), sofaMat);
    base.position.set(0, 0.26, 0);
    group.add(base);

    // 3 plump individual seat cushions
    for (let i = -1; i <= 1; i++) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.78), cushionMat);
      seat.position.set(i * 0.66, 0.46, 0.05);
      group.add(seat);
    }

    // Back frame + 3 cozy backrest cushions
    const backFrame = new THREE.Mesh(new THREE.BoxGeometry(2.30, 0.64, 0.18), sofaMat);
    backFrame.position.set(0, 0.68, -0.37);
    group.add(backFrame);

    for (let i = -1; i <= 1; i++) {
      const backCush = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.50, 0.18), cushionMat);
      backCush.position.set(i * 0.66, 0.74, -0.25);
      backCush.rotation.x = -0.10;
      group.add(backCush);
    }

    // Rounded padded side armrests
    for (const side of [-1, 1]) {
      const armWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.92), sofaMat);
      armWall.position.set(side * 1.06, 0.56, 0);
      group.add(armWall);

      const armRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.94, 12), cushionMat);
      armRoll.rotation.x = Math.PI * 0.5;
      armRoll.position.set(side * 1.06, 0.76, 0);
      group.add(armRoll);
    }

    // 2 colorful throw pillows nestled cozily in corners!
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.12), pillowYellow);
    p1.position.set(-0.78, 0.69, -0.06);
    p1.rotation.set(-0.22, 0.45, 0.18);
    group.add(p1);

    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.12), pillowCoral);
    p2.position.set(0.78, 0.69, -0.06);
    p2.rotation.set(-0.22, -0.45, -0.18);
    group.add(p2);
  } else if (t === 'flower_garden') {
    // Lush patch of colorful 3D tulips & layered roses bordered by garden stones!
    const soilMat = makeMat(0x4a3220, { roughness: 0.96 });
    const stoneMat = makeMat(0x9ca3af, { map: proc.stone, roughness: 0.9 });
    const stemMat = makeMat(0x16a34a, { roughness: 0.78 });
    const leafMat = makeMat(0x22c55e, { roughness: 0.75 });
    const centerMat = makeMat(0xfde047, { roughness: 0.45 });

    // Dark raised garden soil bed grounded cleanly at y = 0
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.16, 0.14, 18), soilMat);
    bed.scale.set(1.12, 1, 0.88);
    bed.position.set(0, 0.07, 0);
    group.add(bed);

    // Cute rounded cobblestone border
    const rockCount = 16;
    for (let i = 0; i < rockCount; i++) {
      const a = (i / rockCount) * Math.PI * 2;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14 + (i % 3) * 0.025, 0), stoneMat);
      rock.scale.set(1.2, 0.7, 1.0);
      rock.position.set(Math.cos(a) * 1.18, 0.125, Math.sin(a) * 0.94);
      rock.rotation.y = a;
      group.add(rock);
    }

    // 16 vibrant 3D tulips & layered roses
    const blossomPalette = [0xf43f5e, 0xfacc15, 0xec4899, 0xa855f7, 0xf97316, 0xfb7185, 0xef4444];
    for (let i = 0; i < 16; i++) {
      const ring = i < 6 ? 0.36 : 0.76;
      const ang = (i < 6 ? (i / 6) : ((i - 6) / 10)) * Math.PI * 2 + (i % 2) * 0.25;
      const fx = Math.cos(ang) * ring * 1.08;
      const fz = Math.sin(ang) * ring * 0.84;
      const stemH = 0.36 + (i % 4) * 0.09;

      const fGroup = new THREE.Group();
      fGroup.position.set(fx, 0.13, fz);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, stemH, 6), stemMat);
      stem.position.set(0, stemH * 0.5, 0);
      fGroup.add(stem);

      // Pair of splayed 3D leaves
      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), leafMat);
        leaf.scale.set(0.45, 1.5, 0.25);
        leaf.position.set(side * 0.048, stemH * 0.36, 0);
        leaf.rotation.z = side * -0.75;
        fGroup.add(leaf);
      }

      const petalMat = makeMat(blossomPalette[i % blossomPalette.length], { roughness: 0.45 });
      if (i % 2 === 0) {
        // Cupped 3D tulip bloom
        const tulip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 6), petalMat);
        tulip.rotation.x = Math.PI;
        tulip.position.set(0, stemH + 0.05, 0);
        fGroup.add(tulip);
        const topCup = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), petalMat);
        topCup.position.set(0, stemH + 0.09, 0);
        fGroup.add(topCup);
      } else {
        // Multi-petal rose / daisy rosette
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 6), petalMat);
          petal.scale.set(1, 0.55, 1);
          petal.position.set(Math.cos(pa) * 0.055, stemH + 0.04, Math.sin(pa) * 0.055);
          fGroup.add(petal);
        }
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), centerMat);
        core.position.set(0, stemH + 0.06, 0);
        fGroup.add(core);
      }

      group.add(fGroup);
    }
  } else if (t === 'streetlight') {
    // Tall graceful curved gooseneck streetlamp with warm glowing yellow bulb!
    const ironMat = makeMat(0x27272a, { roughness: 0.42, metalness: 0.78 });
    const bulbMat = makeMat(0xfef9c3, {
      emissive: 0xfde047,
      emissiveIntensity: 1.9,
      roughness: 0.1
    });

    // Fluted cast-iron base grounded at y = 0
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.36, 10), ironMat);
    plinth.position.set(0, 0.18, 0);
    group.add(plinth);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.24, 10), ironMat);
    collar.position.set(0, 0.46, 0);
    group.add(collar);

    // Tall tapered pole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.11, 3.65, 10), ironMat);
    pole.position.set(0, 2.34, 0);
    group.add(pole);

    // Curved gooseneck arm sweeping forward (+Z)
    const curve = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.048, 8, 16, Math.PI), ironMat);
    curve.rotation.y = Math.PI * 0.5;
    curve.position.set(0, 4.12, 0.55);
    group.add(curve);

    // Flared metal lamp shade hood
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 14), ironMat);
    hood.position.set(0, 4.06, 1.10);
    group.add(hood);

    // Warm glowing glass lantern bulb
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), bulbMat);
    bulb.position.set(0, 3.92, 1.10);
    group.add(bulb);

    // Soft additive warm golden halo
    const glowMat = new THREE.SpriteMaterial({
      map: getSoftGlowTexture('#fde047'),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const halo = new THREE.Sprite(glowMat);
    halo.position.set(0, 3.90, 1.10);
    halo.scale.set(1.35, 1.35, 1);
    group.add(halo);

    group.userData.update = (dt = 0.016, time = 0) => {
      const s = 1.28 + Math.sin(time * 3.0) * 0.12;
      halo.scale.set(s, s, 1);
      bulbMat.emissiveIntensity = 1.7 + Math.sin(time * 3.0) * 0.25;
    };
  } else if (t === 'gnome') {
    // Funny iconic red-hatted garden gnome!
    const stoneMat = makeMat(0x94a3b8, { roughness: 0.85 });
    const bootMat = makeMat(0x18181b, { roughness: 0.55 });
    const tunicMat = makeMat(0x2563eb, { roughness: 0.72 });
    const beltMat = makeMat(0x1f2937, { roughness: 0.6 });
    const goldMat = makeMat(0xfacc15, { roughness: 0.28, metalness: 0.75 });
    const skinMat = makeMat(0xf5c3a6, { roughness: 0.68 });
    const rosyMat = makeMat(0xfb7185, { roughness: 0.65 });
    const beardMat = makeMat(0xf8fafc, { roughness: 0.88 });
    const hatMat = makeMat(0xdc2626, { roughness: 0.62 });
    const eyeMat = makeMat(0x0f172a, { roughness: 0.2 });

    // Round garden base grounded cleanly at y = 0
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.07, 14), stoneMat);
    base.position.set(0, 0.035, 0);
    group.add(base);

    // Stubby little black boots
    for (const side of [-1, 1]) {
      const boot = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), bootMat);
      boot.scale.set(0.9, 0.75, 1.45);
      boot.position.set(side * 0.10, 0.11, 0.04);
      group.add(boot);
    }

    // Plump blue tunic torso + belt + gold buckle
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.21, 0.34, 14), tunicMat);
    body.position.set(0, 0.30, 0);
    group.add(body);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.195, 0.055, 14), beltMat);
    belt.position.set(0, 0.27, 0);
    group.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.068, 0.04), goldMat);
    buckle.position.set(0, 0.27, 0.185);
    group.add(buckle);

    // Plump arms resting on belly/hips
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.14, 6, 8), tunicMat);
      arm.position.set(side * 0.195, 0.34, 0.03);
      arm.rotation.z = side * 0.38;
      group.add(arm);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), skinMat);
      hand.position.set(side * 0.18, 0.25, 0.09);
      group.add(hand);
    }

    // Cheerful gnome head + rosy cheeks + big bulbous pink nose + eyes
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
    head.position.set(0, 0.54, 0);
    group.add(head);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), rosyMat);
    nose.position.set(0, 0.535, 0.155);
    group.add(nose);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
      eye.position.set(side * 0.058, 0.575, 0.128);
      group.add(eye);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), rosyMat);
      cheek.scale.set(1, 0.7, 0.4);
      cheek.position.set(side * 0.095, 0.525, 0.12);
      group.add(cheek);
    }

    // Big fluffy snowy-white beard & mustache!
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.28, 10), beardMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.38, 0.11);
    group.add(beard);

    for (const side of [-1, 1]) {
      const stache = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), beardMat);
      stache.scale.set(1.4, 0.65, 0.8);
      stache.position.set(side * 0.055, 0.485, 0.14);
      stache.rotation.z = side * -0.22;
      group.add(stache);
    }

    // Iconic tall slightly-jaunty bright RED pointed gnome hat!
    const hatBase = new THREE.Mesh(new THREE.ConeGeometry(0.175, 0.38, 14), hatMat);
    hatBase.position.set(0, 0.78, -0.01);
    hatBase.rotation.z = -0.08;
    group.add(hatBase);

    const hatTip = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.15, 10), hatMat);
    hatTip.position.set(0.055, 0.99, -0.02);
    hatTip.rotation.z = -0.45;
    group.add(hatTip);
  } else if (t === 'picnic_table') {
    // Classic wood A-frame picnic table with attached benches, checkered cloth & yummy snacks!
    const woodMat = makeMat(0xb67c46, { map: withTextureRepeat(proc.wood, 2, 1), roughness: 0.75 });
    const darkWood = makeMat(0x8c592d, { roughness: 0.8 });
    const clothMat = makeMat(0xffffff, { map: getPicnicClothTexture(), roughness: 0.85 });

    const tableW = 1.92;
    const tableH = 0.76;

    // A-frame angled legs grounded cleanly at y = 0
    for (const sx of [-0.66, 0.66]) {
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.84, 0.09), darkWood);
        leg.position.set(sx, 0.40, side * 0.28);
        leg.rotation.x = side * -0.44;
        group.add(leg);
      }
      // Horizontal bench support crossbar
      const benchBearer = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.56), darkWood);
      benchBearer.position.set(sx, 0.42, 0);
      group.add(benchBearer);
    }

    // Tabletop wooden planks
    for (let i = -2; i <= 2; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.055, 0.155), woodMat);
      plank.position.set(0, tableH, i * 0.175);
      group.add(plank);
    }

    // Attached side benches on +Z and -Z
    for (const side of [-1, 1]) {
      for (const offset of [-0.075, 0.075]) {
        const benchPlank = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.05, 0.135), woodMat);
        benchPlank.position.set(0, 0.47, side * 0.68 + offset);
        group.add(benchPlank);
      }
    }

    // Checkered red-and-white gingham picnic table runner
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.015, 0.92), clothMat);
    cloth.position.set(0, tableH + 0.032, 0);
    group.add(cloth);

    // Yummy 3D picnic snacks!
    // 1. Bright red lemonade/soda pitcher + 2 yellow cups
    const pitcher = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.24, 12), makeMat(0xef4444, { roughness: 0.25 }));
    pitcher.position.set(-0.22, tableH + 0.155, -0.10);
    group.add(pitcher);

    const cupMat = makeMat(0xfacc15, { roughness: 0.35 });
    for (const [cx, cz] of [[-0.02, -0.16], [-0.34, 0.12]]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.034, 0.11, 10), cupMat);
      cup.position.set(cx, tableH + 0.09, cz);
      group.add(cup);
    }

    // 2. White plate with juicy watermelon wedge!
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.022, 16), makeMat(0xffffff, { roughness: 0.2 }));
    plate.position.set(0.16, tableH + 0.05, 0.12);
    group.add(plate);
    const melonRind = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.045, 12, 1, false, 0, Math.PI),
      makeMat(0x16a34a, { roughness: 0.6 })
    );
    melonRind.rotation.z = Math.PI * 0.5;
    melonRind.position.set(0.16, tableH + 0.09, 0.12);
    group.add(melonRind);
    const melonFlesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.102, 0.102, 0.048, 12, 1, false, 0, Math.PI),
      makeMat(0xf43f5e, { roughness: 0.4 })
    );
    melonFlesh.rotation.z = Math.PI * 0.5;
    melonFlesh.position.set(0.16, tableH + 0.092, 0.12);
    group.add(melonFlesh);

    // 3. Cute wicker picnic basket at the end of the table
    const basketMat = makeMat(0xd4a363, { map: proc.crate, roughness: 0.85 });
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.26), basketMat);
    basket.position.set(0.64, tableH + 0.14, -0.06);
    basket.rotation.y = 0.25;
    group.add(basket);
    const bHandle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 6, 14, Math.PI), darkWood);
    bHandle.position.set(0.64, tableH + 0.25, -0.06);
    bHandle.rotation.y = 0.25;
    group.add(bHandle);
  } else if (t === 'lamp_post') {
    // Ornate Victorian cast-iron park/manor lamp post with 4-sided glass carriage lantern!
    const ironMat = makeMat(0x18181b, { roughness: 0.38, metalness: 0.82 });
    const glassMat = makeMat(0xfef3c7, {
      emissive: 0xfbbf24,
      emissiveIntensity: 1.45,
      transparent: true,
      opacity: 0.88,
      roughness: 0.12
    });
    const bulbMat = makeMat(0xffffff, { emissive: 0xfde047, emissiveIntensity: 2.2 });

    // Ornate octagonal iron pedestal base grounded at y = 0
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 0.42, 8), ironMat);
    plinth.position.set(0, 0.21, 0);
    group.add(plinth);

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 16), ironMat);
    ring1.rotation.x = Math.PI * 0.5;
    ring1.position.set(0, 0.44, 0);
    group.add(ring1);

    // Slender iron post with classic horizontal ladder rest crossbar
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 2.76, 10), ironMat);
    post.position.set(0, 1.82, 0);
    group.add(post);

    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), ironMat);
    crossbar.rotation.z = Math.PI * 0.5;
    crossbar.position.set(0, 2.94, 0);
    group.add(crossbar);
    for (const side of [-1, 1]) {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), ironMat);
      finial.position.set(side * 0.32, 2.94, 0);
      group.add(finial);
    }

    // 4-sided Victorian glass carriage lantern housing
    const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.10, 0.12, 4), ironMat);
    lanternBase.rotation.y = Math.PI * 0.25;
    lanternBase.position.set(0, 3.22, 0);
    group.add(lanternBase);

    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.42, 4), glassMat);
    lanternGlass.rotation.y = Math.PI * 0.25;
    lanternGlass.position.set(0, 3.49, 0);
    group.add(lanternGlass);

    // Corner iron mullions around glass
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 6), ironMat);
      bar.position.set(Math.cos(a) * 0.20, 3.49, Math.sin(a) * 0.20);
      group.add(bar);
    }

    // Inner bright amber candle-bulb
    const innerBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), bulbMat);
    innerBulb.position.set(0, 3.48, 0);
    group.add(innerBulb);

    // Stepped pyramid lantern roof & top finial spire
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.22, 4), ironMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.set(0, 3.80, 0);
    group.add(roof);

    const topSpire = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), ironMat);
    topSpire.position.set(0, 3.93, 0);
    group.add(topSpire);

    // Warm golden additive glow halo
    const glowMat = new THREE.SpriteMaterial({
      map: getSoftGlowTexture('#fbbf24'),
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const halo = new THREE.Sprite(glowMat);
    halo.position.set(0, 3.49, 0);
    halo.scale.set(1.35, 1.35, 1);
    group.add(halo);

    group.userData.update = (dt = 0.016, time = 0) => {
      const pulse = Math.sin(time * 4.2) * 0.14;
      halo.scale.set(1.32 + pulse, 1.32 + pulse, 1);
      glassMat.emissiveIntensity = 1.35 + pulse * 1.4;
    };
  } else {
    // Graceful fallback: charming potted decorative shrub/flower urn
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.36, 12), makeMat(0xb45309, { roughness: 0.8 }));
    pot.position.set(0, 0.18, 0);
    group.add(pot);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), makeMat(0x22c55e, { roughness: 0.85 }));
    bush.position.set(0, 0.56, 0);
    group.add(bush);
  }

  enableShadows(group, true, true);
  return group;
}

// ---------------------------------------------------------------------------
// 20. GARDEN SHED WITH FISH FOOD BAG (Required before feeding pond fish!)
// ---------------------------------------------------------------------------

export function createGardenShed() {
  const group = new THREE.Group();
  group.name = 'GardenShed';

  const woodTex = getProceduralTextures().wood;
  const wallMat = makeMat(0xa16207, { map: woodTex, roughness: 0.85 });
  const roofMat = makeMat(0x7f1d1d, { roughness: 0.82 });
  const trimMat = makeMat(0xfef3c7, { roughness: 0.78 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 3.0), makeMat(0x78350f, { roughness: 0.9 }));
  floor.position.set(0, 0.07, 0);
  group.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.7, 0.18), wallMat);
  backWall.position.set(0, 1.42, -1.4);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 3.0), wallMat);
  leftWall.position.set(-1.62, 1.42, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 3.0), wallMat);
  rightWall.position.set(1.62, 1.42, 0);
  const frontL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.7, 0.18), wallMat);
  frontL.position.set(-1.2, 1.42, 1.4);
  const frontR = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.7, 0.18), wallMat);
  frontR.position.set(1.2, 1.42, 1.4);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.5, 0.2), trimMat);
  lintel.position.set(0, 2.52, 1.4);
  group.add(backWall, leftWall, rightWall, frontL, frontR, lintel);

  // Real HINGED 3D Wooden Shed Door that starts CLOSED and swings open when player opens it!
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.78, 0.14, 1.4);
  const doorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(1.54, 2.15, 0.12),
    makeMat(0x7c2d12, { map: woodTex, roughness: 0.82 })
  );
  doorLeaf.position.set(0.77, 1.08, 0);
  const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.98, 0.14), makeMat(0x92400e, { roughness: 0.85 }));
  doorTrim.position.set(0.77, 1.08, 0);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), makeMat(0xfacc15, { metalness: 0.85, roughness: 0.2 }));
  knob.position.set(1.34, 1.02, 0.10);
  const knobBack = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), makeMat(0xfacc15, { metalness: 0.85, roughness: 0.2 }));
  knobBack.position.set(1.34, 1.02, -0.10);
  doorPivot.add(doorLeaf, doorTrim, knob, knobBack);
  group.add(doorPivot);

  let targetDoorAngle = 0;
  group.userData.doorPivot = doorPivot;
  group.userData.setDoorOpen = (open) => {
    targetDoorAngle = open ? -1.85 : 0; // Swings cleanly outward 106 degrees!
  };

  const roofL = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 3.4), roofMat);
  roofL.position.set(-0.92, 3.15, 0);
  roofL.rotation.z = 0.42;
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 3.4), roofMat);
  roofR.position.set(0.92, 3.15, 0);
  roofR.rotation.z = -0.42;
  group.add(roofL, roofR);

  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.7), trimMat);
  shelf.position.set(0, 1.0, -0.85);
  group.add(shelf);

  const bagGroup = new THREE.Group();
  bagGroup.position.set(0, 1.32, -0.78);
  const bag = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.54, 0.22),
    makeMat(0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.4, roughness: 0.5 })
  );
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.16, 0.24),
    makeMat(0xf97316, { emissive: 0xea580c, emissiveIntensity: 0.35 })
  );
  bagGroup.add(bag, band);
  group.add(bagGroup);

  const tag = createNameTagSprite('🏚️ FISH FOOD SHED', { borderColor: '#f59e0b' });
  tag.position.set(0, 4.05, 0.6);
  group.add(tag);

  group.userData.fishFoodBag = bagGroup;
  group.userData.update = (dt = 0.016, time = 0) => {
    doorPivot.rotation.y += (targetDoorAngle - doorPivot.rotation.y) * Math.min(1, dt * 7.5);
    if (bagGroup.visible) {
      bagGroup.position.y = 1.34 + Math.sin(time * 3.6) * 0.08;
      bagGroup.rotation.y = time * 1.4;
    }
  };

  enableShadows(group, true, true);
  return group;
}

// ---------------------------------------------------------------------------
// 21. 3D CO-OP FRIEND AVATAR (For Serverless LAN Multiplayer!)
// ---------------------------------------------------------------------------

export function createFriendPlayer(name = 'Friend', characterId = 'default') {
  const group = new THREE.Group();
  group.name = 'CoopFriend';

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const nameTag = createNameTagSprite(`🤝 ${name}`, { borderColor: '#10b981' });
  nameTag.position.set(0, 2.26, 0);
  group.add(nameTag);

  const reviveTag = createNameTagSprite('🚑 DOWNED! Hold [E] to Revive!', { borderColor: '#ef4444' });
  reviveTag.position.set(0, 1.55, 0);
  reviveTag.visible = false;
  group.add(reviveTag);

  const reviveRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.15, 24),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  reviveRing.rotation.x = -Math.PI / 2;
  reviveRing.position.y = 0.08;
  reviveRing.visible = false;
  group.add(reviveRing);

  let currentCharId = '';
  let charAnimFn = null;
  let downedActive = false;

  function setCharacter(charId = 'default') {
    const id = charId || 'default';
    if (id === currentCharId && bodyPivot.children.length > 0) return;
    currentCharId = id;
    clearGroup(bodyPivot);
    charAnimFn = null;

    if (id === 'ozzy' || id === 'pepper') {
      const dog = createDog(id);
      dog.nameTag.visible = false;
      dog.group.scale.setScalar(1.35);
      bodyPivot.add(dog.group);
      charAnimFn = (dt, t, moving) => dog.update(dt, t, moving, false);
      return;
    }

    if (id === 'molly') {
      const cat = createCat({ furPattern: 'calico', label: '' });
      cat.group.scale.setScalar(1.75);
      bodyPivot.add(cat.group);
      charAnimFn = (dt, t, moving) => cat.update(dt, t, moving);
      return;
    }

    if (id === 'pigeon') {
      // Iconic Pigeon from Pigeon Miner 3D (plump pigeon + yellow mining hard-hat + glowing headlamp!)
      const grayMat = makeMat(0x64748b, { roughness: 0.72 });
      const wingMat = makeMat(0x475569, { roughness: 0.78 });
      const neckIridescent = makeMat(0x10b981, { emissive: 0x7c3aed, emissiveIntensity: 0.25, roughness: 0.4 });
      const beakMat = makeMat(0xf97316, { roughness: 0.5 });
      const hatMat = makeMat(0xfacc15, { roughness: 0.35, metalness: 0.15 });
      const lampMat = makeMat(0xffffff, { emissive: 0xfef08a, emissiveIntensity: 1.5 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), grayMat);
      body.scale.set(0.95, 1.05, 1.25);
      body.position.set(0, 0.78, 0);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.26, 0.28, 12), neckIridescent);
      neck.position.set(0, 1.18, 0.14);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), grayMat);
      head.position.set(0, 1.38, 0.18);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 6), beakMat);
      beak.rotation.x = Math.PI * 0.5;
      beak.position.set(0, 1.36, 0.42);
      // Yellow Mining Hard-Hat + Glowing Headlamp!
      const hatDome = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hatMat);
      hatDome.position.set(0, 1.44, 0.18);
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 14), hatMat);
      hatBrim.position.set(0, 1.44, 0.20);
      const headlamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.08), lampMat);
      headlamp.position.set(0, 1.54, 0.41);

      const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.62), wingMat);
      leftWing.position.set(-0.42, 0.82, -0.02);
      const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 0.62), wingMat);
      rightWing.position.set(0.42, 0.82, -0.02);
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 6), beakMat);
      legL.position.set(-0.14, 0.22, 0);
      const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 6), beakMat);
      legR.position.set(0.14, 0.22, 0);
      bodyPivot.add(body, neck, head, beak, hatDome, hatBrim, headlamp, leftWing, rightWing, legL, legR);

      charAnimFn = (dt, t, moving) => {
        const w = moving ? Math.sin(t * 14) : Math.sin(t * 3) * 0.15;
        leftWing.rotation.z = 0.25 + w * 0.35;
        rightWing.rotation.z = -0.25 - w * 0.35;
        bodyPivot.position.y = moving ? Math.abs(Math.sin(t * 12)) * 0.14 : 0;
      };
      return;
    }

    if (id === 'chinese_dragon') {
      // MAJESTIC NEON-WHITE CELESTIAL CHINESE STAR DRAGON (1,000,000 coins — Can Fly!)
      const pearlWhite = makeMat(0xffffff, { emissive: 0xdbeafe, emissiveIntensity: 0.95, roughness: 0.12, metalness: 0.22 });
      const silkCyan = makeMat(0xe0f2fe, { emissive: 0x38bdf8, emissiveIntensity: 1.15, roughness: 0.15, transparent: true, opacity: 0.88 });
      const goldScale = makeMat(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.85, roughness: 0.18, metalness: 0.88 });
      const eyeCyan = makeMat(0x7dd3fc, { emissive: 0x0ea5e9, emissiveIntensity: 2.0, roughness: 0.08 });

      const makeStarCrystal = (sz, mat) => {
        const sg = new THREE.Group();
        const a = new THREE.Mesh(new THREE.OctahedronGeometry(sz, 0), mat);
        a.scale.set(0.32, 1.55, 0.32);
        const b = new THREE.Mesh(new THREE.OctahedronGeometry(sz, 0), mat);
        b.scale.set(1.55, 0.32, 0.32);
        const c = new THREE.Mesh(new THREE.OctahedronGeometry(sz, 0), mat);
        c.scale.set(0.32, 0.32, 1.55);
        sg.add(a, b, c);
        return sg;
      };

      // Graceful S-curved serpentine body segments + golden belly plates + glowing crystal dorsal crest!
      const spineSegs = [];
      const segCount = 10;
      for (let i = 0; i < segCount; i++) {
        const frac = i / (segCount - 1);
        const seg = new THREE.Group();
        const r = Math.max(0.09, 0.30 * Math.sin(Math.PI * (0.18 + frac * 0.72)) + 0.06);
        const bodyCyl = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), pearlWhite);
        bodyCyl.scale.set(0.95, 0.92, 1.48);
        seg.add(bodyCyl);

        // Shimmering gold belly scale ridge
        const bellyPlate = new THREE.Mesh(new THREE.BoxGeometry(r * 1.1, r * 0.32, r * 1.45), goldScale);
        bellyPlate.position.set(0, -r * 0.72, 0);
        seg.add(bellyPlate);

        // Swept translucent cyan-gold dorsal fin crest
        const fin = new THREE.Mesh(new THREE.ConeGeometry(r * 0.28, r * 1.25, 5), i % 2 === 0 ? silkCyan : goldScale);
        fin.position.set(0, r * 1.02, -r * 0.15);
        fin.rotation.x = -0.58;
        seg.add(fin);

        const yOff = 1.48 - frac * 0.72 + Math.sin(frac * Math.PI * 1.6) * 0.24;
        const zOff = 0.24 - i * 0.27;
        seg.position.set(0, yOff, zOff);
        bodyPivot.add(seg);
        spineSegs.push({ seg, baseY: yOff, zOff, idx: i });
      }

      // Flowing plume tail tip
      const tailPlume = new THREE.Group();
      for (let p = 0; p < 5; p++) {
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.52, 6), p % 2 === 0 ? silkCyan : goldScale);
        plume.rotation.x = -Math.PI * 0.52 + (p - 2) * 0.14;
        plume.rotation.z = (p - 2) * 0.18;
        plume.position.set((p - 2) * 0.05, 0, -0.22);
        tailPlume.add(plume);
      }
      spineSegs[segCount - 1].seg.add(tailPlume);

      // Regal Sculpted Chinese Dragon Head (snout, brow ridges, jaw, branched golden antlers, silk whiskers, flowing mane!)
      const head = new THREE.Group();
      head.position.set(0, 1.78, 0.44);
      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), pearlWhite);
      cranium.scale.set(1.0, 0.86, 1.22);
      const snoutTop = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.15, 0.42), pearlWhite);
      snoutTop.position.set(0, -0.02, 0.30);
      const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.38), goldScale);
      noseBridge.position.set(0, 0.07, 0.30);
      const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.08, 0.34), pearlWhite);
      lowerJaw.position.set(0, -0.12, 0.26);
      head.add(cranium, snoutTop, noseBridge, lowerJaw);

      // Flowing radiant mane plumes framing the head
      for (let m = 0; m < 8; m++) {
        const a = (m / 8) * Math.PI * 2;
        const plume = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.42, 6), m % 2 === 0 ? pearlWhite : silkCyan);
        plume.position.set(Math.cos(a) * 0.23, Math.sin(a) * 0.20 + 0.02, -0.12);
        plume.rotation.x = -Math.PI * 0.42;
        plume.rotation.z = -a + Math.PI * 0.5;
        head.add(plume);
      }

      const whiskerGroups = [];
      for (const side of [-1, 1]) {
        // Luminous cyan dragon eye + golden brow arch
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), eyeCyan);
        eye.position.set(side * 0.15, 0.05, 0.17);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.18), goldScale);
        brow.position.set(side * 0.15, 0.11, 0.15);
        brow.rotation.z = side * -0.25;
        head.add(eye, brow);

        // Branched 3-prong Celestial Golden Antler Horns!
        const antler = new THREE.Group();
        antler.position.set(side * 0.13, 0.18, -0.05);
        const mainBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.036, 0.54, 8), goldScale);
        mainBranch.position.set(side * 0.08, 0.22, -0.14);
        mainBranch.rotation.set(-0.68, 0, side * -0.32);
        const tine1 = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.24, 6), goldScale);
        tine1.position.set(side * 0.15, 0.30, -0.16);
        tine1.rotation.set(-0.22, 0, side * -0.62);
        const tine2 = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.20, 6), goldScale);
        tine2.position.set(side * 0.10, 0.42, -0.28);
        tine2.rotation.set(-0.85, 0, side * -0.18);
        antler.add(mainBranch, tine1, tine2);
        head.add(antler);

        // Long graceful multi-segment flowing golden whiskers
        const wg = new THREE.Group();
        wg.position.set(side * 0.14, -0.05, 0.44);
        for (let w = 0; w < 4; w++) {
          const ws = new THREE.Mesh(new THREE.CylinderGeometry(0.010 - w * 0.0018, 0.012 - w * 0.0018, 0.19, 6), goldScale);
          ws.position.set(side * (0.08 + w * 0.14), Math.sin(w * 0.9) * 0.06, -w * 0.09);
          ws.rotation.z = side * (1.25 - w * 0.12);
          ws.rotation.y = side * -0.45;
          wg.add(ws);
        }
        head.add(wg);
        whiskerGroups.push({ wg, side });
      }
      bodyPivot.add(head);

      // Celestial Flowing Sky-Ribbon Halo + Orbiting 3D Sculpted Starlight Aura!
      const ribbonRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.024, 8, 36), silkCyan);
      ribbonRing.position.set(0, 1.35, -0.35);
      ribbonRing.rotation.x = Math.PI * 0.38;
      const goldRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.015, 8, 36), goldScale);
      goldRing.position.set(0, 1.35, -0.35);
      goldRing.rotation.x = -Math.PI * 0.34;
      bodyPivot.add(ribbonRing, goldRing);

      const starAura = new THREE.Group();
      starAura.position.set(0, 1.35, -0.25);
      for (let s = 0; s < 10; s++) {
        const ang = (s / 10) * Math.PI * 2;
        const st = makeStarCrystal(s % 2 === 0 ? 0.11 : 0.075, s % 2 === 0 ? goldScale : silkCyan);
        st.position.set(Math.cos(ang) * 1.08, Math.sin(s * 1.7) * 0.44, Math.sin(ang) * 1.08);
        starAura.add(st);
      }
      const dragonLight = new THREE.PointLight(0xe0f2fe, 2.8, 13);
      dragonLight.position.set(0, 1.5, 0.1);
      bodyPivot.add(starAura, dragonLight);

      charAnimFn = (dt, t) => {
        bodyPivot.position.y = 0.24 + Math.sin(t * 3.2) * 0.14;
        head.rotation.y = Math.sin(t * 2.2) * 0.14;
        head.rotation.x = Math.sin(t * 3.2) * 0.06;
        for (const item of spineSegs) {
          item.seg.position.x = Math.sin(t * 5.2 - item.idx * 0.58) * (0.04 + item.idx * 0.032);
          item.seg.position.y = item.baseY + Math.cos(t * 4.2 - item.idx * 0.52) * 0.045;
        }
        for (const w of whiskerGroups) {
          w.wg.rotation.y = Math.sin(t * 6.0) * 0.16 * w.side;
        }
        ribbonRing.rotation.z = t * 0.9;
        goldRing.rotation.z = -t * 0.7;
        starAura.rotation.y = t * 1.5;
        starAura.rotation.x = Math.sin(t * 1.1) * 0.18;
      };
      return;
    }

    // Humanoid / Upgraded Protogen Furry!
    const isHeroBlue = false;
    const isProto = id === 'protogen';
    const hoodieMat = makeMat(isHeroBlue ? 0x2563eb : isProto ? 0x1e293b : 0x10b981, { roughness: isProto ? 0.3 : 0.62, metalness: isProto ? 0.55 : 0.05 });
    const accentMat = makeMat(isProto ? 0x22d3ee : 0xfacc15, { emissive: isProto ? 0x06b6d4 : 0x000000, emissiveIntensity: isProto ? 0.85 : 0, roughness: 0.35 });
    const pantsMat = makeMat(isHeroBlue ? 0x1d4ed8 : isProto ? 0x0f172a : 0x1e293b, { roughness: 0.78 });
    const skinMat = makeMat(isProto ? 0x05070c : 0xf1c29b, { roughness: isProto ? 0.12 : 0.7, metalness: isProto ? 0.45 : 0 });
    const hairMat = makeMat(isHeroBlue ? 0xfde047 : 0x3f2305, { roughness: 0.75 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.30), hoodieMat);
    torso.position.y = 1.06;
    bodyPivot.add(torso);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.31), accentMat);
    stripe.position.y = 1.12;
    bodyPivot.add(stripe);

    if (isHeroBlue) {
      // Blond hair tuft + electric-blue hoodie front pocket & strings + golden hero cape!
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.05), makeMat(0x1e40af, { roughness: 0.65 }));
      pocket.position.set(0, 0.88, 0.16);
      const cape = new THREE.Mesh(
        new THREE.PlaneGeometry(0.72, 1.08),
        makeMat(0xfacc15, { emissive: 0xca8a04, emissiveIntensity: 0.28, side: THREE.DoubleSide })
      );
      cape.position.set(0, 1.08, -0.22);
      cape.rotation.x = 0.22;
      bodyPivot.add(pocket, cape);
    }

    const head = new THREE.Group();
    head.position.set(0, 1.66, 0);
    bodyPivot.add(head);

    let protoTail = null;
    if (isProto) {
      // UPGRADED PROTOGEN FURRY: glossy curved aerodynamic visor snout, glowing cyan LED eyes & smile, cheek HUD discs, layered fluffy fox ears, cyber chest core, shoulder pauldrons, armored thighs & neon-ringed fluffy tail!
      const ledCyan = makeMat(0x22d3ee, { emissive: 0x22d3ee, emissiveIntensity: 1.65 });
      const ledPink = makeMat(0xf472b6, { emissive: 0xec4899, emissiveIntensity: 1.35 });
      const furDark = makeMat(0x111827, { roughness: 0.88 });
      const furWhite = makeMat(0xf8fafc, { roughness: 0.9 });
      const armorMat = makeMat(0x334155, { metalness: 0.72, roughness: 0.26 });

      // Curved sleek black visor snout + metallic helmet crest
      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), skinMat);
      visor.scale.set(0.96, 0.88, 1.48);
      visor.position.z = 0.10;
      const helmetBack = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), furDark);
      helmetBack.position.set(0, 0.02, -0.08);
      const neckFluff = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.075, 8, 18), furWhite);
      neckFluff.rotation.x = Math.PI * 0.5;
      neckFluff.position.set(0, -0.22, 0);
      head.add(visor, helmetBack, neckFluff);

      // Glowing cyan LED digital happy visor eyes (> <) + pixel smile!
      for (const side of [-1, 1]) {
        const eyeTop = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.026, 0.03), ledCyan);
        eyeTop.position.set(side * 0.115, 0.065, 0.38);
        eyeTop.rotation.z = side * -0.28;
        const eyeBot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.026, 0.03), ledCyan);
        eyeBot.position.set(side * 0.115, 0.025, 0.38);
        eyeBot.rotation.z = side * 0.28;
        head.add(eyeTop, eyeBot);
      }
      const smileL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.03), ledCyan);
      smileL.position.set(-0.06, -0.06, 0.39);
      smileL.rotation.z = -0.25;
      const smileR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.03), ledCyan);
      smileR.position.set(0.06, -0.06, 0.39);
      smileR.rotation.z = 0.25;
      head.add(smileL, smileR);

      // Circular glowing cheek display pods on both sides of the visor
      for (const side of [-1, 1]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.05, 16), armorMat);
        pod.rotation.z = Math.PI * 0.5;
        pod.position.set(side * 0.25, -0.02, 0.02);
        const podRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 16), ledPink);
        podRing.rotation.y = Math.PI * 0.5;
        podRing.position.set(side * 0.28, -0.02, 0.02);
        head.add(pod, podRing);
      }

      // BIG layered fluffy Protogen fox ears (double-stacked!)
      for (const side of [-1, 1]) {
        const ear = new THREE.Group();
        ear.position.set(side * 0.21, 0.28, -0.05);
        ear.rotation.z = side * -0.34;
        const outer = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.44, 6), furDark);
        outer.position.y = 0.18;
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.32, 6), ledCyan);
        inner.position.set(0, 0.17, 0.048);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 6), furWhite);
        tip.position.y = 0.36;
        ear.add(outer, inner, tip);
        head.add(ear);
      }

      // Armored cyber chest plate with glowing cyan reactor + shoulder pauldrons!
      const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.36), armorMat);
      chestPlate.position.set(0, 1.18, 0.02);
      const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), ledCyan);
      chestCore.position.set(0, 1.18, 0.22);
      bodyPivot.add(chestPlate, chestCore);
      for (const side of [-1, 1]) {
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), armorMat);
        pauldron.position.set(side * 0.38, 1.38, 0);
        const thighArmor = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.34, 0.30), armorMat);
        thighArmor.position.set(side * 0.16, 0.62, 0);
        const thighScreen = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.16), ledPink);
        thighScreen.position.set(side * 0.30, 0.62, 0);
        bodyPivot.add(pauldron, thighArmor, thighScreen);
      }

      // Plush segmented wagging Protogen tail with glowing cyan rings & white tip!
      protoTail = new THREE.Group();
      protoTail.position.set(0, 0.80, -0.18);
      const tSeg1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), furDark);
      tSeg1.scale.set(0.95, 0.95, 1.45);
      tSeg1.position.set(0, 0.04, -0.14);
      const tRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.022, 8, 16), ledCyan);
      tRing1.position.set(0, 0.08, -0.26);
      const tSeg2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), furDark);
      tSeg2.scale.set(0.95, 0.95, 1.45);
      tSeg2.position.set(0, 0.14, -0.38);
      const tTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 8), furWhite);
      tTip.rotation.x = -Math.PI * 0.56;
      tTip.position.set(0, 0.22, -0.58);
      protoTail.add(tSeg1, tRing1, tSeg2, tTip);
      bodyPivot.add(protoTail);
    } else {
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.40), skinMat);
      head.add(skull);
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.44), hairMat);
      hair.position.set(0, 0.22, -0.02);
      head.add(hair);
      if (isHeroBlue) {
        // Stylized blond front hair swoop!
        const swoop = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.12), hairMat);
        swoop.position.set(0, 0.18, 0.20);
        head.add(swoop);
      }
      const shades = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.06), makeMat(0x0f172a, { roughness: 0.2, metalness: 0.6 }));
      shades.position.set(0, 0.04, 0.20);
      head.add(shades);
    }

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.36, 1.32, 0);
    const laMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), hoodieMat);
    laMesh.position.y = -0.26;
    leftArm.add(laMesh);
    bodyPivot.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.36, 1.32, 0);
    const raMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), hoodieMat);
    raMesh.position.y = -0.26;
    rightArm.add(raMesh);
    const gunBarrel = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.10, 0.56),
      makeMat(0x334155, { metalness: 0.75, roughness: 0.3 })
    );
    gunBarrel.position.set(0, -0.46, 0.26);
    rightArm.add(gunBarrel);
    bodyPivot.add(rightArm);

    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.14, 0.70, 0);
    const llMesh = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.70, 0.21), pantsMat);
    llMesh.position.y = -0.35;
    leftLeg.add(llMesh);
    bodyPivot.add(leftLeg);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.14, 0.70, 0);
    const rlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.70, 0.21), pantsMat);
    rlMesh.position.y = -0.35;
    rightLeg.add(rlMesh);
    bodyPivot.add(rightLeg);

    charAnimFn = (dt, t, moving, crouching) => {
      const swing = moving ? Math.sin(t * 9.5) * 0.65 : 0;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.6;
      rightArm.rotation.x = -1.15 + swing * 0.15;
      bodyPivot.scale.y = crouching ? 0.72 : 1.0;
      bodyPivot.position.y = moving ? Math.abs(Math.sin(t * 9.5)) * 0.06 : 0;
      if (protoTail) protoTail.rotation.y = Math.sin(t * 7.5) * 0.35;
    };
  }

  function setName(newName) {
    nameTag.userData?.setText?.(`🤝 ${newName || 'Friend'}`);
  }

  function setDowned(isDowned, secLeft = 5) {
    downedActive = Boolean(isDowned);
    reviveTag.visible = downedActive;
    reviveRing.visible = downedActive;
    if (downedActive) {
      reviveTag.userData?.setText?.(`🚑 REVIVE! (${Math.max(0, secLeft).toFixed(1)}s) [Hold E]`);
      bodyPivot.rotation.x = -Math.PI * 0.42;
      bodyPivot.position.y = 0.25;
    } else {
      bodyPivot.rotation.x = 0;
      bodyPivot.position.y = 0;
    }
  }

  function update(dt = 0.016, time = 0, isMoving = false, isCrouching = false) {
    if (downedActive) {
      const pulse = 1 + Math.sin(time * 8) * 0.15;
      reviveRing.scale.set(pulse, pulse, 1);
      return;
    }
    if (charAnimFn) charAnimFn(dt, time, isMoving, isCrouching);
  }

  setCharacter(characterId);
  enableShadows(group, true, true);
  return { group, nameTag, setName, setCharacter, setDowned, update };
}

// ---------------------------------------------------------------------------
// 22. GELE MANNETJE DECOY (For Level 47 — Find the Real Oma chi!)
// ---------------------------------------------------------------------------

export function createGeleMannetjeDecoy() {
  const group = new THREE.Group();
  group.name = 'GeleMannetjeDecoy';

  const yellowMat = makeMat(0xfacc15, { emissive: 0xca8a04, emissiveIntensity: 0.22, roughness: 0.22 });
  const whiteMat = makeMat(0xffffff, { roughness: 0.3 });
  const eyeMat = makeMat(0x09090b, { roughness: 0.1 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), yellowMat);
  body.scale.set(1.05, 1.38, 0.96);
  body.position.set(0, 0.95, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), yellowMat);
  head.position.set(0, 1.66, 0);
  const ooze = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), whiteMat);
  ooze.position.set(0, 2.02, 0);
  group.add(body, head, ooze);

  for (const sx of [-0.11, 0.11]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
    eye.position.set(sx, 1.72, 0.30);
    group.add(eye);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.022, 6, 12, Math.PI), eyeMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, 1.56, 0.31);
  group.add(smile);

  for (const sx of [-0.46, 0.46]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), yellowMat);
    arm.position.set(sx, 1.04, 0);
    arm.rotation.z = sx > 0 ? -0.45 : 0.45;
    group.add(arm);
  }
  for (const sx of [-0.20, 0.20]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.40, 4, 8), yellowMat);
    leg.position.set(sx, 0.32, 0);
    group.add(leg);
  }

  const hpBar = createHpBarSprite(2, 2, { accentColor: '#f472b6' });
  hpBar.position.set(0, 2.32, 0);
  group.add(hpBar);

  function setHpBar(current, max) {
    hpBar.userData.update(current, max);
  }

  function update(dt = 0.016, time = 0, phase = 0) {
    const sq = 1 + Math.sin(time * 7.2 + phase) * 0.11;
    body.scale.set(1.05 * sq, 1.38 / sq, 0.96 * sq);
    const bounceY = Math.max(0, Math.sin(time * 6.0 + phase) * 0.28);
    group.position.y = bounceY;
    hpBar.position.set(0, 2.32, 0);
  }

  enableShadows(group, true, true);
  return { group, hpBar, setHpBar, update };
}

// ---------------------------------------------------------------------------
// 23. GIANT KITCHEN OVEN (Level 101 Final Level — Put Oma chi in the Oven!)
// ---------------------------------------------------------------------------

export function createGiantOven() {
  const group = new THREE.Group();
  group.name = 'GiantOven';

  const steelMat = makeMat(0xcbd5e1, { roughness: 0.32, metalness: 0.78 });
  const darkMetal = makeMat(0x1e293b, { roughness: 0.45, metalness: 0.7 });
  const redTrim = makeMat(0xdc2626, { roughness: 0.35, metalness: 0.35 });
  const glowMat = makeMat(0xff6a00, { emissive: 0xff4500, emissiveIntensity: 1.8, roughness: 0.2 });
  const coilMat = makeMat(0xffedd5, { emissive: 0xff3b00, emissiveIntensity: 2.2, roughness: 0.15 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffaa55,
    emissive: 0xff4500,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.42,
    roughness: 0.12,
    metalness: 0.2
  });

  // Main oven body shell (hollow front chamber so Oma chi visibly fits inside!)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 0.35), steelMat);
  backWall.position.set(0, 1.6, -1.15);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.2, 2.5), steelMat);
  leftWall.position.set(-1.5, 1.6, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.2, 2.5), steelMat);
  rightWall.position.set(1.5, 1.6, 0);
  const bottomBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.48, 2.5), darkMetal);
  bottomBase.position.set(0, 0.24, 0);
  const topSlab = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.45, 2.65), steelMat);
  topSlab.position.set(0, 3.12, 0);
  group.add(backWall, leftWall, rightWall, bottomBase, topSlab);

  // Glowing hot interior back panel + heating coils + warm oven fire light
  const fireBack = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.25, 0.12), glowMat);
  fireBack.position.set(0, 1.62, -0.92);
  group.add(fireBack);
  for (let i = -1; i <= 1; i++) {
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.35, 8), coilMat);
    coil.rotation.z = Math.PI * 0.5;
    coil.position.set(0, 0.58, -0.35 + i * 0.36);
    group.add(coil);
  }
  const ovenLight = new THREE.PointLight(0xff5500, 3.2, 16);
  ovenLight.position.set(0, 1.65, 0.2);
  group.add(ovenLight);

  // 4 glowing red stovetop burners + control dial panel + chimney hood
  for (const [bx, bz] of [[-0.85, -0.55], [0.85, -0.55], [-0.85, 0.55], [0.85, 0.55]]) {
    const burner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 18), coilMat);
    burner.rotation.x = Math.PI * 0.5;
    burner.position.set(bx, 3.38, bz);
    group.add(burner);
  }
  const dialBar = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.38, 0.18), redTrim);
  dialBar.position.set(0, 3.12, 1.32);
  group.add(dialBar);
  for (let d = -2; d <= 2; d++) {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.14, 12), darkMetal);
    knob.rotation.x = Math.PI * 0.5;
    knob.position.set(d * 0.55, 3.12, 1.44);
    group.add(knob);
  }
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 2.2, 12), darkMetal);
  chimney.position.set(0, 4.4, -0.6);
  group.add(chimney);

  // Hinged 3D Oven Door (pivots on left hinge so it swings wide open & slams shut!)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.32, 1.65, 1.24);
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.28, 0.14), steelMat);
  doorFrameTop.position.set(1.32, 1.06, 0);
  const doorFrameBot = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.28, 0.14), steelMat);
  doorFrameBot.position.set(1.32, -1.06, 0);
  const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.4, 0.14), steelMat);
  doorFrameL.position.set(0.14, 0, 0);
  const doorFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.4, 0.14), steelMat);
  doorFrameR.position.set(2.50, 0, 0);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.86, 0.06), glassMat);
  doorGlass.position.set(1.32, 0, 0);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.8, 10), redTrim);
  handle.rotation.z = Math.PI * 0.5;
  handle.position.set(1.32, 0.92, 0.16);
  doorPivot.add(doorFrameTop, doorFrameBot, doorFrameL, doorFrameR, doorGlass, handle);
  group.add(doorPivot);

  const nameTag = createNameTagSprite('🔥 GIANT KITCHEN OVEN', { borderColor: '#f97316' });
  nameTag.position.set(0, 4.35, 1.0);
  group.add(nameTag);

  let doorTarget = -1.65; // Open by default!
  let shakeAmp = 0;

  function setDoorOpen(open) {
    doorTarget = open ? -1.65 : 0;
  }

  function setShake(amp) {
    shakeAmp = amp;
  }

  function update(dt = 0.016, time = 0) {
    doorPivot.rotation.y += (doorTarget - doorPivot.rotation.y) * Math.min(1, dt * 10);
    ovenLight.intensity = 2.8 + Math.sin(time * 9) * 0.6 + (shakeAmp > 0 ? 2.0 : 0);
    if (shakeAmp > 0) {
      group.rotation.z = Math.sin(time * 42) * 0.045 * shakeAmp;
      group.rotation.x = Math.cos(time * 37) * 0.03 * shakeAmp;
    } else {
      group.rotation.z *= 0.85;
      group.rotation.x *= 0.85;
    }
  }

  enableShadows(group, true, true);
  return { group, doorPivot, nameTag, setDoorOpen, setShake, update };
}

// ---------------------------------------------------------------------------
// 24. COMBAT PET COMPANIONS (Cat, Dog, Wolf, Pigeon, Tiger, Thunder Horse, Phoenix, Star Dragon)
// ---------------------------------------------------------------------------

export function createPetModel(petId = 'cat', petMeta = {}) {
  const id = String(petId || 'cat');
  const group = new THREE.Group();
  group.name = `Pet_${id}`;

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const labelText = `${petMeta.icon || '🐾'} ${petMeta.name || id}`;
  const nameTag = createNameTagSprite(labelText, { borderColor: petMeta.accent || '#38bdf8' });
  nameTag.position.set(0, 1.65, 0);
  group.add(nameTag);

  const maxHp = petMeta.maxHp || 8;
  const hpBar = createHpBarSprite(maxHp, maxHp, { accentColor: petMeta.accent || '#22c55e' });
  hpBar.position.set(0, 1.38, 0);
  group.add(hpBar);

  let animFn = () => {};

  if (id === 'pigeon' || id === 'phoenix') {
    const isPhx = id === 'phoenix';
    const bodyMat = isPhx
      ? makeMat(0xf97316, { emissive: 0xea580c, emissiveIntensity: 1.1, roughness: 0.25 })
      : makeMat(0x64748b, { roughness: 0.72 });
    const wingMat = isPhx
      ? makeMat(0xfacc15, { emissive: 0xf97316, emissiveIntensity: 1.3, roughness: 0.2 })
      : makeMat(0x334155, { roughness: 0.75 });
    const beakMat = makeMat(0xfacc15, { roughness: 0.3 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(isPhx ? 0.34 : 0.24, 12, 10), bodyMat);
    body.scale.set(0.95, 0.85, 1.35);
    body.position.set(0, 0.95, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(isPhx ? 0.20 : 0.16, 10, 8), bodyMat);
    head.position.set(0, 1.16, 0.26);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 6), beakMat);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, 1.14, 0.44);
    const lWing = new THREE.Mesh(new THREE.BoxGeometry(isPhx ? 0.85 : 0.48, 0.07, 0.42), wingMat);
    lWing.position.set(isPhx ? -0.58 : -0.34, 1.0, 0);
    const rWing = new THREE.Mesh(new THREE.BoxGeometry(isPhx ? 0.85 : 0.48, 0.07, 0.42), wingMat);
    rWing.position.set(isPhx ? 0.58 : 0.34, 1.0, 0);
    bodyPivot.add(body, head, beak, lWing, rWing);
    if (isPhx) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 6), wingMat);
      crest.position.set(0, 1.38, 0.20);
      crest.rotation.x = -0.45;
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 6), wingMat);
      tail.rotation.x = -Math.PI * 0.42;
      tail.position.set(0, 0.88, -0.58);
      const glow = new THREE.PointLight(0xf97316, 2.2, 9);
      glow.position.set(0, 1.1, 0);
      bodyPivot.add(crest, tail, glow);
    }
    animFn = (dt, t) => {
      const fl = Math.sin(t * 14) * 0.52;
      lWing.rotation.z = fl;
      rWing.rotation.z = -fl;
      bodyPivot.position.y = Math.sin(t * 4.5) * 0.16 + 0.18;
    };
  } else if (id === 'star_dragon') {
    // GORGEOUS MINI CELESTIAL CHINESE STAR DRAGON PET (Neon-White + Gold Antlers + Flowing Ribbon + Sculpted Stars!)
    const pearlWhite = makeMat(0xffffff, { emissive: 0xdbeafe, emissiveIntensity: 1.05, roughness: 0.12, metalness: 0.22 });
    const silkCyan = makeMat(0xe0f2fe, { emissive: 0x38bdf8, emissiveIntensity: 1.25, roughness: 0.15, transparent: true, opacity: 0.9 });
    const goldScale = makeMat(0xfef08a, { emissive: 0xf59e0b, emissiveIntensity: 0.95, roughness: 0.18, metalness: 0.88 });
    const eyeCyan = makeMat(0x7dd3fc, { emissive: 0x0ea5e9, emissiveIntensity: 2.0, roughness: 0.08 });

    const makeStar = (sz, mat) => {
      const sg = new THREE.Group();
      const a = new THREE.Mesh(new THREE.OctahedronGeometry(sz, 0), mat);
      a.scale.set(0.3, 1.55, 0.3);
      const b = new THREE.Mesh(new THREE.OctahedronGeometry(sz, 0), mat);
      b.scale.set(1.55, 0.3, 0.3);
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(sz, 0), mat);
      c.scale.set(0.3, 0.3, 1.55);
      sg.add(a, b, c);
      return sg;
    };

    const segs = [];
    for (let i = 0; i < 8; i++) {
      const frac = i / 7;
      const seg = new THREE.Group();
      const r = Math.max(0.075, 0.23 * Math.sin(Math.PI * (0.2 + frac * 0.7)) + 0.05);
      const body = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), pearlWhite);
      body.scale.set(0.94, 0.9, 1.45);
      const belly = new THREE.Mesh(new THREE.BoxGeometry(r * 1.05, r * 0.3, r * 1.4), goldScale);
      belly.position.set(0, -r * 0.7, 0);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(r * 0.28, r * 1.25, 5), i % 2 === 0 ? silkCyan : goldScale);
      fin.position.set(0, r * 1.0, -r * 0.12);
      fin.rotation.x = -0.58;
      seg.add(body, belly, fin);
      seg.position.set(0, 1.15 + Math.sin(frac * Math.PI * 1.6) * 0.16, 0.38 - i * 0.24);
      bodyPivot.add(seg);
      segs.push({ seg, baseY: seg.position.y, idx: i });
    }

    // Sculpted Dragon Head + Branched Golden Antlers + Flowing Whiskers + Radiant Mane!
    const head = new THREE.Group();
    head.position.set(0, 1.32, 0.56);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), pearlWhite);
    skull.scale.set(1.0, 0.85, 1.22);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.12, 0.32), pearlWhite);
    snout.position.set(0, -0.02, 0.24);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.30), goldScale);
    ridge.position.set(0, 0.05, 0.24);
    head.add(skull, snout, ridge);
    for (let m = 0; m < 6; m++) {
      const a = (m / 6) * Math.PI * 2;
      const mp = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.30, 5), m % 2 === 0 ? pearlWhite : silkCyan);
      mp.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.15, -0.10);
      mp.rotation.x = -Math.PI * 0.42;
      mp.rotation.z = -a + Math.PI * 0.5;
      head.add(mp);
    }
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), eyeCyan);
      eye.position.set(side * 0.12, 0.04, 0.14);
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.028, 0.40, 7), goldScale);
      horn.position.set(side * 0.12, 0.26, -0.12);
      horn.rotation.set(-0.62, 0, side * -0.32);
      const tine = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.18, 5), goldScale);
      tine.position.set(side * 0.18, 0.32, -0.14);
      tine.rotation.set(-0.2, 0, side * -0.65);
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.42, 5), goldScale);
      whisker.position.set(side * 0.22, -0.04, 0.32);
      whisker.rotation.z = side * 1.2;
      whisker.rotation.y = side * -0.4;
      head.add(eye, horn, tine, whisker);
    }
    bodyPivot.add(head);

    // Flowing Celestial Ribbon Halo + Orbiting Sculpted 3D Stars!
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.018, 8, 32), silkCyan);
    halo.position.set(0, 1.18, -0.15);
    halo.rotation.x = Math.PI * 0.36;
    const starRing = new THREE.Group();
    starRing.position.set(0, 1.18, -0.15);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const st = makeStar(k % 2 === 0 ? 0.095 : 0.065, k % 2 === 0 ? goldScale : silkCyan);
      st.position.set(Math.cos(a) * 0.80, Math.sin(k * 1.6) * 0.28, Math.sin(a) * 0.80);
      starRing.add(st);
    }
    const light = new THREE.PointLight(0xe0f2fe, 2.6, 11);
    light.position.set(0, 1.25, 0.1);
    bodyPivot.add(halo, starRing, light);

    animFn = (dt, t) => {
      bodyPivot.position.y = Math.sin(t * 3.8) * 0.16 + 0.18;
      head.rotation.y = Math.sin(t * 2.5) * 0.15;
      halo.rotation.z = t * 1.1;
      starRing.rotation.y = t * 2.0;
      starRing.rotation.x = Math.sin(t * 1.3) * 0.2;
      for (const s of segs) {
        s.seg.position.x = Math.sin(t * 6.5 - s.idx * 0.62) * (0.04 + s.idx * 0.032);
        s.seg.position.y = s.baseY + Math.cos(t * 4.8 - s.idx * 0.55) * 0.04;
      }
    };
  } else {
    // Quadruped pets: Cat, Dog, Wolf, Tiger, Thunder Horse!
    const palettes = {
      cat:           { body: 0xf97316, accent: 0xffffff, scale: 0.72, glow: 0 },
      dog:           { body: 0xd97706, accent: 0xfde68a, scale: 0.85, glow: 0 },
      wolf:          { body: 0x64748b, accent: 0xe2e8f0, scale: 0.96, glow: 0 },
      tiger:         { body: 0xea580c, accent: 0x18181b, scale: 1.08, glow: 0 },
      thunder_horse: { body: 0x1e3a8a, accent: 0x38bdf8, scale: 1.24, glow: 0x38bdf8 }
    };
    const p = palettes[id] || palettes.cat;
    const bodyMat = makeMat(p.body, { roughness: p.glow ? 0.25 : 0.75, emissive: p.glow || 0x000000, emissiveIntensity: p.glow ? 0.55 : 0 });
    const accMat = makeMat(p.accent, { roughness: p.glow ? 0.2 : 0.8, emissive: p.glow || 0x000000, emissiveIntensity: p.glow ? 1.25 : 0 });
    const eyeMat = makeMat(p.glow ? 0xfef08a : 0x09090b, { emissive: p.glow ? 0xfef08a : 0x000000, emissiveIntensity: p.glow ? 1.4 : 0 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.82), bodyMat);
    torso.position.set(0, 0.58, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.38), bodyMat);
    head.position.set(0, 0.82, 0.46);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, 0.22), accMat);
    snout.position.set(0, 0.76, 0.68);
    bodyPivot.add(torso, head, snout);
    for (const sx of [-0.11, 0.11]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 5), accMat);
      ear.position.set(sx, 1.06, 0.42);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
      eye.position.set(sx, 0.88, 0.66);
      bodyPivot.add(ear, eye);
    }
    const legs = [];
    for (const [lx, lz] of [[-0.16, 0.28], [0.16, 0.28], [-0.16, -0.28], [0.16, -0.28]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), bodyMat);
      leg.position.set(lx, 0.21, lz);
      bodyPivot.add(leg);
      legs.push(leg);
    }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.48, 6), accMat);
    tail.position.set(0, 0.74, -0.52);
    tail.rotation.x = -0.65;
    bodyPivot.add(tail);
    if (id === 'tiger') {
      for (const sz of [-0.22, 0.0, 0.22]) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.39, 0.07), accMat);
        stripe.position.set(0, 0.58, sz);
        bodyPivot.add(stripe);
      }
    }
    if (id === 'thunder_horse') {
      const mane = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.38, 0.52), accMat);
      mane.position.set(0, 0.94, 0.26);
      const boltLight = new THREE.PointLight(0x38bdf8, 2.2, 10);
      boltLight.position.set(0, 1.1, 0);
      bodyPivot.add(mane, boltLight);
    }
    bodyPivot.scale.setScalar(p.scale);
    animFn = (dt, t, moving) => {
      const sw = moving ? Math.sin(t * 13) * 0.55 : 0;
      legs[0].rotation.x = sw;
      legs[3].rotation.x = sw;
      legs[1].rotation.x = -sw;
      legs[2].rotation.x = -sw;
      tail.rotation.z = Math.sin(t * 9) * 0.32;
      bodyPivot.position.y = moving ? Math.abs(Math.sin(t * 13)) * 0.08 : 0;
    };
  }

  function setHpBar(cur, max) {
    hpBar.userData.update(Math.max(0, cur), max);
  }

  function update(dt = 0.016, time = 0, isMoving = false) {
    animFn(dt, time, isMoving);
  }

  enableShadows(group, true, true);
  return { group, nameTag, hpBar, setHpBar, update };
}

// ---------------------------------------------------------------------------
// 25. MYSTERY CLONE DISGUISE RIG & DECOY (For Level 40 — Find Oma chi & Opa Ruud!)
// ---------------------------------------------------------------------------

function createCloneDisguiseRig() {
  const group = new THREE.Group();
  const hoodieMat = makeMat(0x2563eb, { roughness: 0.65 });
  const hoodiePocketMat = makeMat(0x1d4ed8, { roughness: 0.72 });
  const jeansMat = makeMat(0x1d4ed8, { roughness: 0.78 });
  const skinMat = makeMat(0xf1c27d, { roughness: 0.72 });
  const blondMat = makeMat(0xfde047, { roughness: 0.65 });
  const shadesMat = makeMat(0x09090b, { roughness: 0.15, metalness: 0.8 });
  const shoeMat = makeMat(0xf8fafc, { roughness: 0.55 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.32), hoodieMat);
  torso.position.y = 1.06;
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.04), hoodiePocketMat);
  pocket.position.set(0, 0.88, 0.17);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
  head.position.y = 1.66;
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.46), blondMat);
  hairTop.position.set(0, 1.90, 0);
  const hairSwoop = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.12), blondMat);
  hairSwoop.position.set(0, 1.82, 0.20);
  const shades = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.06), shadesMat);
  shades.position.set(0, 1.68, 0.22);
  group.add(torso, pocket, head, hairTop, hairSwoop, shades);

  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), hoodieMat);
  lArm.position.set(-0.38, 1.08, 0);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), hoodieMat);
  rArm.position.set(0.38, 1.08, 0);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.70, 0.21), jeansMat);
  lLeg.position.set(-0.14, 0.35, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.70, 0.21), jeansMat);
  rLeg.position.set(0.14, 0.35, 0);
  const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.30), shoeMat);
  lShoe.position.set(-0.14, 0.06, 0.04);
  const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.30), shoeMat);
  rShoe.position.set(0.14, 0.06, 0.04);
  group.add(lArm, rArm, lLeg, rLeg, lShoe, rShoe);

  function update(dt = 0.016, time = 0, phase = 0) {
    const sw = Math.sin(time * 9.0 + phase) * 0.55;
    lLeg.rotation.x = sw;
    rLeg.rotation.x = -sw;
    lArm.rotation.x = -sw * 0.65;
    rArm.rotation.x = sw * 0.65;
    group.position.y = Math.abs(Math.sin(time * 9.0 + phase)) * 0.09;
  }

  return { group, update };
}

export function createCloneDecoy() {
  const group = new THREE.Group();
  group.name = 'CloneDecoy';
  const rig = createCloneDisguiseRig();
  group.add(rig.group);

  const hpBar = createHpBarSprite(2, 2, { accentColor: '#f472b6' });
  hpBar.position.set(0, 2.32, 0);
  group.add(hpBar);

  function setHpBar(cur, max) {
    hpBar.userData.update(cur, max);
  }

  function update(dt = 0.016, time = 0, phase = 0) {
    rig.update(dt, time, phase);
    hpBar.position.set(0, 2.32 + rig.group.position.y, 0);
  }

  enableShadows(group, true, true);
  return { group, hpBar, setHpBar, update };
}
