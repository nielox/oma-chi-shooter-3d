// Procedural textures, face photo loaders, name tags, speech bubbles, and 3D signage
import * as THREE from '../lib/three.module.js';
import { resolveAssetUrl } from './embeddedAssets.js';

let faceCache = null;
let proceduralCache = null;
let customOmaFaceTexture = null;
let customOmaFaceDataUrl = null;
const customFaceListeners = new Set();
const arrowSignCache = new Map();

const textureLoader = new THREE.TextureLoader();

// Seeded deterministic PRNG so procedural textures look rich and consistent every run
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function configureTexture(tex, repeat = true) {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function makeCanvasTexture(size, drawFn, repeat = true) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, repeat);
}

// Helper to draw wrapped shapes across 256x256 boundaries so tiling is seamless
function drawWrapped(ctx, size, fn) {
  for (let ox = -1; ox <= 1; ox++) {
    for (let oy = -1; oy <= 1; oy++) {
      ctx.save();
      ctx.translate(ox * size, oy * size);
      fn();
      ctx.restore();
    }
  }
}

function loadFaceImage(path) {
  const resolvedUrl = resolveAssetUrl(path);
  const tex = textureLoader.load(resolvedUrl, (loaded) => {
    loaded.needsUpdate = true;
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Lazily loads & caches face THREE.Texture objects with SRGBColorSpace.
 * Returns { omaHead, omaCreepy, opaHead }.
 */
export function getFaceTextures() {
  if (!faceCache) {
    faceCache = {
      omaHead: loadFaceImage('assets/omachi-head.png'),
      omaCreepy: loadFaceImage('assets/omachi-creepy.png'),
      opaHead: loadFaceImage('assets/oparuud-face.png')
    };
  }
  return faceCache;
}

/**
 * Stores a custom drawn face image (from Level 4) as a live THREE.Texture.
 */
export function setCustomOmaFace(dataUrl) {
  if (!dataUrl) {
    if (customOmaFaceTexture) {
      customOmaFaceTexture.dispose();
    }
    customOmaFaceTexture = null;
    customOmaFaceDataUrl = null;
    customFaceListeners.forEach((cb) => cb(null));
    return null;
  }

  customOmaFaceDataUrl = dataUrl;
  const img = new Image();
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.userData = { dataUrl };

  img.onload = () => {
    tex.needsUpdate = true;
    customFaceListeners.forEach((cb) => cb(tex));
  };
  img.src = dataUrl;

  if (customOmaFaceTexture) {
    customOmaFaceTexture.dispose();
  }
  customOmaFaceTexture = tex;
  customFaceListeners.forEach((cb) => cb(tex));
  return tex;
}

/**
 * Returns the cached custom Oma Chi face THREE.Texture (or null if none set).
 */
export function getCustomOmaFace() {
  return customOmaFaceTexture;
}

/**
 * Returns the raw data URL for the custom Oma Chi face (or null).
 */
export function getCustomOmaFaceDataUrl() {
  return customOmaFaceDataUrl;
}

/**
 * Subscribes a callback to custom face updates (used internally by models.js).
 */
export function onCustomFaceChange(listener) {
  customFaceListeners.add(listener);
  return () => customFaceListeners.delete(listener);
}

/**
 * Clones a texture cleanly with independent UV repeat values.
 */
export function withTextureRepeat(tex, rx = 1, ry = 1) {
  const cloned = tex.clone();
  cloned.repeat.set(rx, ry);
  cloned.wrapS = THREE.RepeatWrapping;
  cloned.wrapT = THREE.RepeatWrapping;
  cloned.colorSpace = tex.colorSpace;
  cloned.needsUpdate = true;
  return cloned;
}

/**
 * Generates & caches crisp tileable 256x256 procedural CanvasTextures.
 */
export function getProceduralTextures() {
  if (proceduralCache) return proceduralCache;

  const S = 256;

  // 1. Grass
  const grass = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(101);
    ctx.fillStyle = '#4ea83b';
    ctx.fillRect(0, 0, s, s);

    for (let i = 0; i < 65; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 12 + rand() * 28;
      const shade = rand() > 0.5 ? 'rgba(104, 196, 68, 0.24)' : 'rgba(54, 130, 42, 0.22)';
      drawWrapped(ctx, s, () => {
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    for (let i = 0; i < 680; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const h = 5 + rand() * 11;
      const lean = (rand() - 0.5) * 5;
      const g = Math.floor(135 + rand() * 80);
      const r = Math.floor(55 + rand() * 48);
      const b = Math.floor(38 + rand() * 30);
      ctx.strokeStyle = `rgb(${r},${g},${b})`;
      ctx.lineWidth = 1.2 + rand() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean, y - h);
      ctx.stroke();
    }

    // Subtle sunny clover/daisy specks
    for (let i = 0; i < 18; i++) {
      const x = rand() * s;
      const y = rand() * s;
      ctx.fillStyle = rand() > 0.35 ? 'rgba(255, 250, 195, 0.65)' : 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + rand() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 2. Wood planks
  const wood = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(202);
    const planks = 4;
    const plankH = s / planks;
    const palette = ['#b67d4a', '#a86f3e', '#c08752', '#9d6637'];

    for (let p = 0; p < planks; p++) {
      const y0 = p * plankH;
      ctx.fillStyle = palette[p % palette.length];
      ctx.fillRect(0, y0, s, plankH);

      // Subtle wood grain waves
      for (let g = 0; g < 22; g++) {
        const gy = y0 + rand() * plankH;
        ctx.strokeStyle = rand() > 0.45 ? 'rgba(72, 41, 16, 0.16)' : 'rgba(235, 190, 138, 0.14)';
        ctx.lineWidth = 1 + rand() * 2;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        const amp = 1.5 + rand() * 2.5;
        for (let x = 0; x <= s; x += 16) {
          ctx.lineTo(x, gy + Math.sin((x / s) * Math.PI * 2 + g) * amp);
        }
        ctx.stroke();
      }

      // Knot
      if (rand() > 0.35) {
        const kx = 28 + rand() * (s - 56);
        const ky = y0 + 14 + rand() * (plankH - 28);
        ctx.fillStyle = 'rgba(74, 42, 18, 0.35)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 9, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Plank seams
      ctx.fillStyle = 'rgba(54, 30, 12, 0.65)';
      ctx.fillRect(0, y0, s, 2.5);
      ctx.fillStyle = 'rgba(242, 206, 162, 0.25)';
      ctx.fillRect(0, y0 + 2.5, s, 1.5);

      // Staggered vertical plank joint
      const vx = ((p * 97 + 44) % s);
      ctx.fillStyle = 'rgba(54, 30, 12, 0.55)';
      ctx.fillRect(vx, y0, 2, plankH);
    }
  });

  // 3. Brick
  const brick = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(303);
    ctx.fillStyle = '#c8bfb2'; // mortar
    ctx.fillRect(0, 0, s, s);

    const rows = 8;
    const cols = 4;
    const bh = s / rows;
    const bw = s / cols;
    const mortar = 3.5;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + offset;
        const by = r * bh;
        const red = Math.floor(158 + rand() * 42);
        const green = Math.floor(66 + rand() * 24);
        const blue = Math.floor(50 + rand() * 20);
        ctx.fillStyle = `rgb(${red},${green},${blue})`;
        ctx.fillRect(bx + mortar * 0.5, by + mortar * 0.5, bw - mortar, bh - mortar);

        // Top highlight & bottom shadow for depth
        ctx.fillStyle = 'rgba(255, 220, 195, 0.16)';
        ctx.fillRect(bx + mortar * 0.5, by + mortar * 0.5, bw - mortar, 3);
        ctx.fillStyle = 'rgba(40, 15, 10, 0.22)';
        ctx.fillRect(bx + mortar * 0.5, by + bh - mortar * 0.5 - 3, bw - mortar, 3);
      }
    }

    // Fine masonry speckle
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.07)';
      ctx.fillRect(rand() * s, rand() * s, 2, 2);
    }
  });

  // 4. Tile (crisp kitchen / bathroom ceramic)
  const tile = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(404);
    ctx.fillStyle = '#9aa3ad'; // grout
    ctx.fillRect(0, 0, s, s);

    const grid = 4;
    const cell = s / grid;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const isAlt = (r + c) % 2 === 0;
        ctx.fillStyle = isAlt ? '#f4f1ea' : '#dbe7f0';
        const x = c * cell + 2;
        const y = r * cell + 2;
        const w = cell - 4;
        ctx.fillRect(x, y, w, w);

        // Gloss bevel
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(x, y, w, 3);
        ctx.fillRect(x, y, 3, w);
        ctx.fillStyle = 'rgba(70,85,105,0.16)';
        ctx.fillRect(x, y + w - 3, w, 3);
        ctx.fillRect(x + w - 3, y, 3, w);

        // Subtle ceramic sheen diagonal
        ctx.fillStyle = `rgba(255,255,255,${0.08 + rand() * 0.08})`;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 4);
        ctx.lineTo(x + w * 0.65, y + 4);
        ctx.lineTo(x + 4, y + w * 0.65);
        ctx.closePath();
        ctx.fill();
      }
    }
  });

  // 5. Carpet (cozy home woven carpet)
  const carpet = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(505);
    ctx.fillStyle = '#cbb39b';
    ctx.fillRect(0, 0, s, s);

    // Subtle cozy diamond trellis pattern
    ctx.strokeStyle = 'rgba(155, 118, 92, 0.22)';
    ctx.lineWidth = 3;
    const step = 64;
    for (let x = -s; x < s * 2; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + s, s);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x + s, 0);
      ctx.lineTo(x, s);
      ctx.stroke();
    }

    // Fine woven pile fibers
    for (let i = 0; i < 2400; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const pick = rand();
      ctx.fillStyle =
        pick < 0.33
          ? 'rgba(255, 245, 232, 0.26)'
          : pick < 0.66
            ? 'rgba(130, 98, 76, 0.22)'
            : 'rgba(182, 134, 114, 0.18)';
      ctx.fillRect(x, y, 2, 2);
    }
  });

  // 6. Asphalt
  const asphalt = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(606);
    ctx.fillStyle = '#363940';
    ctx.fillRect(0, 0, s, s);

    for (let i = 0; i < 45; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 10 + rand() * 24;
      drawWrapped(ctx, s, () => {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    for (let i = 0; i < 2800; i++) {
      const v = Math.floor(32 + rand() * 72);
      ctx.fillStyle = `rgb(${v},${v},${v + 3})`;
      ctx.fillRect(rand() * s, rand() * s, 2, 2);
    }
  });

  // 7. Water
  const water = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(707);
    ctx.fillStyle = '#1b8cc4';
    ctx.fillRect(0, 0, s, s);

    // Layered smooth periodic wave bands
    for (let i = 0; i < 28; i++) {
      const yBase = (i / 28) * s;
      const phase = rand() * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(125, 226, 255, 0.34)' : 'rgba(12, 88, 138, 0.25)';
      ctx.lineWidth = 3 + rand() * 4;
      ctx.beginPath();
      for (let x = 0; x <= s; x += 8) {
        const wy = yBase + Math.sin((x / s) * Math.PI * 4 + phase) * 5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Bright caustic ovals
    for (let i = 0; i < 36; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const rx = 8 + rand() * 18;
      const ry = 3 + rand() * 6;
      drawWrapped(ctx, s, () => {
        ctx.strokeStyle = 'rgba(215, 248, 255, 0.38)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
  });

  // 8. Stone
  const stone = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(808);
    ctx.fillStyle = '#757b82';
    ctx.fillRect(0, 0, s, s);

    // Irregular stone blocks/mottling
    for (let i = 0; i < 70; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 10 + rand() * 26;
      const v = Math.floor(88 + rand() * 58);
      drawWrapped(ctx, s, () => {
        ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Subtle stone cracks & speckles
    ctx.strokeStyle = 'rgba(42, 46, 52, 0.32)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 16; i++) {
      let x = rand() * s;
      let y = rand() * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (rand() - 0.5) * 32;
        y += (rand() - 0.5) * 32;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(20,25,30,0.13)';
      ctx.fillRect(rand() * s, rand() * s, 2, 2);
    }
  });

  // 9. Vent metal (brushed galvanized ducting with rivets)
  const ventMetal = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(909);
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#8d97a4');
    grad.addColorStop(0.5, '#a7b1be');
    grad.addColorStop(1, '#7c8693');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Brushed horizontal streaks
    for (let i = 0; i < 320; i++) {
      const y = rand() * s;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(30,38,48,0.09)';
      ctx.fillRect(0, y, s, 1 + rand() * 1.5);
    }

    // Panel border seams
    ctx.strokeStyle = 'rgba(38, 45, 55, 0.75)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, s - 8, s - 8);
    ctx.strokeStyle = 'rgba(235, 243, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, s - 16, s - 16);

    // Corner & edge rivets
    const rivets = [
      [18, 18], [s - 18, 18], [18, s - 18], [s - 18, s - 18],
      [s * 0.5, 18], [s * 0.5, s - 18], [18, s * 0.5], [s - 18, s * 0.5]
    ];
    for (const [rx, ry] of rivets) {
      ctx.fillStyle = '#4b5563';
      ctx.beginPath();
      ctx.arc(rx, ry, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dce4ee';
      ctx.beginPath();
      ctx.arc(rx - 1.2, ry - 1.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 10. Bark
  const bark = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(1010);
    ctx.fillStyle = '#5c3f2b';
    ctx.fillRect(0, 0, s, s);

    for (let i = 0; i < 64; i++) {
      const x = (i / 64) * s;
      const w = 2 + rand() * 5;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(42, 25, 15, 0.55)' : 'rgba(122, 88, 60, 0.42)';
      ctx.fillRect(x, 0, w, s);
    }

    // Furrow cracks
    for (let i = 0; i < 95; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const h = 16 + rand() * 48;
      ctx.strokeStyle = 'rgba(28, 16, 10, 0.65)';
      ctx.lineWidth = 1.5 + rand() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 6, y + h);
      ctx.stroke();
    }
  });

  // 11. Wallpaper (cozy grandma vintage floral stripe)
  const wallpaper = makeCanvasTexture(S, (ctx, s) => {
    ctx.fillStyle = '#f5ecd9';
    ctx.fillRect(0, 0, s, s);

    // Soft pastel vertical stripes
    const stripes = 8;
    const sw = s / stripes;
    for (let i = 0; i < stripes; i++) {
      if (i % 2 === 0) {
        ctx.fillStyle = 'rgba(225, 206, 224, 0.42)';
        ctx.fillRect(i * sw, 0, sw, s);
      }
      ctx.fillStyle = 'rgba(190, 164, 186, 0.25)';
      ctx.fillRect(i * sw, 0, 2, s);
    }

    // Little vintage floral motifs
    const drawFlower = (cx, cy) => {
      ctx.fillStyle = 'rgba(116, 164, 114, 0.55)';
      ctx.beginPath();
      ctx.ellipse(cx - 8, cy + 5, 6, 3, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + 8, cy + 5, 6, 3, 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(232, 134, 168, 0.72)';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 5.5, cy + Math.sin(a) * 5.5, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f7d560';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    };

    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const ox = (r % 2) * 32;
        drawFlower((c * 64 + ox + 16) % s, r * 64 + 32);
      }
    }
  });

  // 12. Grave soil
  const graveSoil = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(1212);
    ctx.fillStyle = '#24201c';
    ctx.fillRect(0, 0, s, s);

    for (let i = 0; i < 85; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 8 + rand() * 26;
      const mossy = rand() > 0.65;
      drawWrapped(ctx, s, () => {
        ctx.fillStyle = mossy
          ? 'rgba(44, 66, 38, 0.36)'
          : 'rgba(58, 46, 36, 0.35)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Damp pebbles & dirt grit
    for (let i = 0; i < 1600; i++) {
      const x = rand() * s;
      const y = rand() * s;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 82, 72, 0.35)' : 'rgba(12, 10, 9, 0.48)';
      ctx.fillRect(x, y, 2.2, 2.2);
    }
  });

  // 13. Sand
  const sand = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(1313);
    ctx.fillStyle = '#e8cf96';
    ctx.fillRect(0, 0, s, s);

    // Soft periodic wind ripples
    for (let i = 0; i < 14; i++) {
      const yBase = (i / 14) * s;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 245, 214, 0.42)' : 'rgba(196, 162, 104, 0.3)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let x = 0; x <= s; x += 8) {
        const wy = yBase + Math.sin((x / s) * Math.PI * 2 + i * 0.6) * 4;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,252,235,0.35)' : 'rgba(168,132,78,0.28)';
      ctx.fillRect(rand() * s, rand() * s, 1.8, 1.8);
    }
  });

  // 14. Roof tile (terracotta scalloped shingles)
  const roofTile = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(1414);
    ctx.fillStyle = '#8b3a24';
    ctx.fillRect(0, 0, s, s);

    const rows = 8;
    const cols = 6;
    const rh = s / rows;
    const cw = s / cols;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        const y = r * rh;
        const rr = Math.floor(172 + rand() * 34);
        const gg = Math.floor(72 + rand() * 22);
        const bb = Math.floor(42 + rand() * 16);

        ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cw, y);
        ctx.lineTo(x + cw, y + rh * 0.68);
        ctx.quadraticCurveTo(x + cw * 0.5, y + rh * 1.18, x, y + rh * 0.68);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(65, 22, 12, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Highlight ridge
        ctx.fillStyle = 'rgba(255, 198, 160, 0.2)';
        ctx.fillRect(x + cw * 0.25, y + 3, cw * 0.5, 4);
      }
    }
  });

  // 15. Slime (vibrant neon green goo)
  const slime = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(1515);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(0, 0, s, s);

    // Bright radioactive swirls
    for (let i = 0; i < 42; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 14 + rand() * 32;
      const pick = rand();
      const color =
        pick < 0.45
          ? 'rgba(132, 255, 48, 0.42)'
          : pick < 0.8
            ? 'rgba(20, 145, 55, 0.38)'
            : 'rgba(205, 255, 100, 0.35)';
      drawWrapped(ctx, s, () => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Glossy slime bubbles
    for (let i = 0; i < 36; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 4 + rand() * 11;
      drawWrapped(ctx, s, () => {
        ctx.fillStyle = 'rgba(163, 255, 71, 0.55)';
        ctx.strokeStyle = 'rgba(16, 110, 42, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Specular dot
        ctx.fillStyle = 'rgba(255, 255, 230, 0.85)';
        ctx.beginPath();
        ctx.arc(x - r * 0.32, y - r * 0.32, Math.max(1.5, r * 0.28), 0, Math.PI * 2);
        ctx.fill();
      });
    }
  });

  // 16. Crate (wooden supply crate with frame + diagonal brace + nails)
  const crate = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(1616);
    ctx.fillStyle = '#c49154';
    ctx.fillRect(0, 0, s, s);

    // Inner horizontal slats
    for (let i = 0; i < 5; i++) {
      const y = i * (s / 5);
      ctx.fillStyle = i % 2 === 0 ? '#be894c' : '#b27d42';
      ctx.fillRect(0, y, s, s / 5);
      ctx.fillStyle = 'rgba(68, 38, 14, 0.55)';
      ctx.fillRect(0, y, s, 2.5);
    }

    // Grain lines
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(65,36,12,0.12)' : 'rgba(255,222,175,0.12)';
      ctx.fillRect(0, rand() * s, s, 1.5);
    }

    // Diagonal brace
    ctx.save();
    ctx.strokeStyle = '#d19e5e';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(22, s - 22);
    ctx.lineTo(s - 22, 22);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(72, 42, 16, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, s - 31);
    ctx.lineTo(s - 31, 13);
    ctx.moveTo(31, s - 13);
    ctx.lineTo(s - 13, 31);
    ctx.stroke();
    ctx.restore();

    // Outer thick wooden frame
    const b = 26;
    ctx.fillStyle = '#d4a363';
    ctx.fillRect(0, 0, s, b);
    ctx.fillRect(0, s - b, s, b);
    ctx.fillRect(0, 0, b, s);
    ctx.fillRect(s - b, 0, b, s);

    ctx.strokeStyle = '#5c3617';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, s - 4, s - 4);
    ctx.strokeRect(b, b, s - b * 2, s - b * 2);

    // Nail heads
    const nails = [
      [13, 13], [s - 13, 13], [13, s - 13], [s - 13, s - 13],
      [s * 0.5, 13], [s * 0.5, s - 13], [13, s * 0.5], [s - 13, s * 0.5]
    ];
    for (const [nx, ny] of nails) {
      ctx.fillStyle = '#3b2d22';
      ctx.beginPath();
      ctx.arc(nx, ny, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Bonus helper texture: Opa Ruud's signature navy-blue fine checkered shirt!
  const opaShirt = makeCanvasTexture(S, (ctx, s) => {
    ctx.fillStyle = '#3d4670';
    ctx.fillRect(0, 0, s, s);
    const step = 12;
    ctx.fillStyle = 'rgba(218, 224, 245, 0.28)';
    for (let x = 0; x < s; x += step) {
      ctx.fillRect(x, 0, 2, s);
    }
    for (let y = 0; y < s; y += step) {
      ctx.fillRect(0, y, s, 2);
    }
    ctx.fillStyle = 'rgba(22, 26, 48, 0.28)';
    for (let x = step * 0.5; x < s; x += step) {
      ctx.fillRect(x, 0, 2, s);
    }
    for (let y = step * 0.5; y < s; y += step) {
      ctx.fillRect(0, y, s, 2);
    }
  });

  // 17. Snow (sparkling powdery white / pale-blue winter snow with subtle drifts)
  const snow = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(1717);
    ctx.fillStyle = '#eef6ff';
    ctx.fillRect(0, 0, s, s);

    // Soft seamless wind-sculpted snowdrift billows
    for (let i = 0; i < 42; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const rx = 20 + rand() * 38;
      const ry = 10 + rand() * 18;
      const isHighlight = rand() > 0.45;
      drawWrapped(ctx, s, () => {
        ctx.fillStyle = isHighlight
          ? 'rgba(255, 255, 255, 0.46)'
          : 'rgba(176, 214, 248, 0.26)';
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, -0.18, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Subtle periodic snowdrift contour wave ribbons
    for (let i = 0; i < 10; i++) {
      const yBase = (i / 10) * s;
      const phase = rand() * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0
        ? 'rgba(255, 255, 255, 0.55)'
        : 'rgba(147, 197, 253, 0.25)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      for (let x = 0; x <= s; x += 8) {
        const wy = yBase + Math.sin((x / s) * Math.PI * 2 + phase) * 6;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Powdery fine frost grain
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = rand() > 0.42
        ? 'rgba(255, 255, 255, 0.52)'
        : 'rgba(165, 206, 246, 0.28)';
      ctx.fillRect(rand() * s, rand() * s, 2, 2);
    }

    // Crisp sparkling crystalline snow glints
    for (let i = 0; i < 44; i++) {
      const gx = rand() * s;
      const gy = rand() * s;
      const r = 2.2 + rand() * 2.8;
      drawWrapped(ctx, s, () => {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(gx - r, gy);
        ctx.lineTo(gx + r, gy);
        ctx.moveTo(gx, gy - r);
        ctx.lineTo(gx, gy + r);
        ctx.stroke();
        ctx.fillStyle = rand() > 0.35 ? '#ffffff' : '#bae6fd';
        ctx.beginPath();
        ctx.arc(gx, gy, 1.35, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  });

  // 18. Lava (glowing molten magma cracks over dark volcanic basalt rock)
  const lava = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(1818);
    ctx.fillStyle = '#1b1619';
    ctx.fillRect(0, 0, s, s);

    // Rough dark volcanic basalt rock plates & mottling
    for (let i = 0; i < 85; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 10 + rand() * 24;
      const v = Math.floor(22 + rand() * 34);
      drawWrapped(ctx, s, () => {
        ctx.fillStyle = `rgba(${v + 8},${v + 2},${v + 4},0.55)`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Seamless jagged magma crack paths (horizontal & vertical periodic networks + branches)
    const crackPaths = [];
    for (let row = 0; row < 3; row++) {
      const yBase = (row + 0.5) * (s / 3);
      const pts = [];
      const steps = 16;
      const ph1 = rand() * Math.PI * 2;
      const ph2 = rand() * Math.PI * 2;
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        const x = u * s;
        const y = yBase + Math.sin(u * Math.PI * 2 + ph1) * 16 + Math.sin(u * Math.PI * 4 + ph2) * 7;
        pts.push([x, y]);
      }
      crackPaths.push(pts);
    }
    for (let col = 0; col < 3; col++) {
      const xBase = (col + 0.5) * (s / 3);
      const pts = [];
      const steps = 16;
      const ph1 = rand() * Math.PI * 2;
      const ph2 = rand() * Math.PI * 2;
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        const y = u * s;
        const x = xBase + Math.sin(u * Math.PI * 2 + ph1) * 15 + Math.cos(u * Math.PI * 4 + ph2) * 7;
        pts.push([x, y]);
      }
      crackPaths.push(pts);
    }

    const strokeCracks = (color, width) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const pts of crackPaths) {
        drawWrapped(ctx, s, () => {
          ctx.beginPath();
          for (let i = 0; i < pts.length; i++) {
            if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
            else ctx.lineTo(pts[i][0], pts[i][1]);
          }
          ctx.stroke();
        });
      }
    };

    // Multi-pass glowing magma fissures: deep crimson halo -> fiery orange -> blazing yellow-white core!
    strokeCracks('rgba(185, 28, 28, 0.45)', 14);
    strokeCracks('rgba(234, 88, 12, 0.78)', 7.5);
    strokeCracks('#f97316', 4.2);
    strokeCracks('#fde047', 2.0);
    strokeCracks('#fffbeb', 0.9);

    // Hot glowing magma pockets & volcanic grit
    for (let i = 0; i < 26; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const r = 2 + rand() * 3.5;
      drawWrapped(ctx, s, () => {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.55)';
        ctx.beginPath();
        ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(x, y, r * 0.75, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(95,72,68,0.16)';
      ctx.fillRect(rand() * s, rand() * s, 2, 2);
    }
  });

  // 19. Candy (cheerful pastel pink / mint / white diagonal candy-cane stripes & sprinkles)
  const candy = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(1919);
    ctx.fillStyle = '#fff7fb';
    ctx.fillRect(0, 0, s, s);

    // Seamless 45-degree pastel candy-cane stripes (period = 128px divides 256px cleanly)
    const stripePeriod = 128;
    const bandWidth = 32;
    const bands = ['#fff9fc', '#f9a8d4', '#fff9fc', '#99f6e4'];

    for (let offset = -s; offset < s * 2; offset += stripePeriod) {
      for (let b = 0; b < 4; b++) {
        const x0 = offset + b * bandWidth;
        ctx.fillStyle = bands[b];
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        ctx.lineTo(x0 + bandWidth, 0);
        ctx.lineTo(x0 + bandWidth - s, s);
        ctx.lineTo(x0 - s, s);
        ctx.closePath();
        ctx.fill();

        // Delicate glossy sugar-ribbon edge pinstripe
        if (b === 1 || b === 3) {
          ctx.strokeStyle = b === 1 ? 'rgba(244, 114, 182, 0.55)' : 'rgba(45, 212, 191, 0.55)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(x0 + 4, 0);
          ctx.lineTo(x0 + 4 - s, s);
          ctx.stroke();
        }
      }
    }

    // Playful scattered glossy pastel rainbow sprinkles (wrapped seamlessly)
    const sprinkleColors = ['#ec4899', '#38bdf8', '#facc15', '#a855f7', '#fb7185', '#34d399', '#fb923c'];
    ctx.lineCap = 'round';
    for (let i = 0; i < 68; i++) {
      const cx = rand() * s;
      const cy = rand() * s;
      const ang = rand() * Math.PI * 2;
      const len = 5 + rand() * 5;
      const col = sprinkleColors[i % sprinkleColors.length];
      const dx = Math.cos(ang) * len * 0.5;
      const dy = Math.sin(ang) * len * 0.5;

      drawWrapped(ctx, s, () => {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(cx - dx + 1, cy - dy + 1.5);
        ctx.lineTo(cx + dx + 1, cy + dy + 1.5);
        ctx.stroke();

        ctx.strokeStyle = col;
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.moveTo(cx - dx, cy - dy);
        ctx.lineTo(cx + dx, cy + dy);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - dx * 0.5, cy - dy * 0.5 - 0.7);
        ctx.lineTo(cx + dx * 0.5, cy + dy * 0.5 - 0.7);
        ctx.stroke();
      });
    }
  });

  // 20. Neon Grid (dark synthwave floor with glowing magenta / cyan grid lines)
  const neonGrid = makeCanvasTexture(S, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#090717');
    grad.addColorStop(0.5, '#120b26');
    grad.addColorStop(1, '#080614');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Subtle dark cyber sub-grid (32px spacing)
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.18)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i <= s; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, s);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(s, i);
      ctx.stroke();
    }

    // Glowing major synthwave grid lines (64px tiles)
    const drawGlowLine = (x1, y1, x2, y2, outerCol, midCol, coreCol) => {
      ctx.strokeStyle = outerCol;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = midCol;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = coreCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    const step = 64;
    for (let i = 0; i <= s; i += step) {
      const isCyan = (i / step) % 2 === 0;
      // Vertical lines alternate cyan & magenta (edges 0 and 256 match for seamless wrap!)
      const vOuter = isCyan ? 'rgba(34, 211, 238, 0.25)' : 'rgba(236, 72, 153, 0.25)';
      const vMid = isCyan ? '#22d3ee' : '#ec4899';
      const vCore = isCyan ? '#ecfeff' : '#fdf2f8';
      drawGlowLine(i, 0, i, s, vOuter, vMid, vCore);

      // Horizontal lines alternate magenta & cyan
      const hCyan = !isCyan;
      const hOuter = hCyan ? 'rgba(34, 211, 238, 0.25)' : 'rgba(236, 72, 153, 0.25)';
      const hMid = hCyan ? '#22d3ee' : '#ec4899';
      const hCore = hCyan ? '#ecfeff' : '#fdf2f8';
      drawGlowLine(0, i, s, i, hOuter, hMid, hCore);
    }

    // Glowing diamond intersection nodes
    for (let x = 0; x <= s; x += step) {
      for (let y = 0; y <= s; y += step) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // 21. Space Metal (sci-fi brushed titanium floor panels with rivets & cyan light seams)
  const spaceMetal = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(2121);
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#475569');
    grad.addColorStop(0.5, '#64748b');
    grad.addColorStop(1, '#3b4758');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Fine brushed titanium micro-grain
    for (let i = 0; i < 420; i++) {
      const y = rand() * s;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(226, 232, 240, 0.08)' : 'rgba(15, 23, 42, 0.11)';
      ctx.fillRect(0, y, s, 1 + rand() * 1.4);
    }

    // 2x2 Interlocking sci-fi hull deck panels
    const half = s * 0.5;
    const panels = [
      [0, 0, half, half],
      [half, 0, half, half],
      [0, half, half, half],
      [half, half, half, half]
    ];

    for (const [px, py, pw, ph] of panels) {
      // Recessed metallic bevel
      ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.fillRect(px + 5, py + 5, pw - 10, 3);
      ctx.fillRect(px + 5, py + 5, 3, ph - 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.fillRect(px + 5, py + ph - 8, pw - 10, 3);
      ctx.fillRect(px + pw - 8, py + 5, 3, ph - 10);

      // Subtle inner tech plate
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 18, py + 18, pw - 36, ph - 36);

      // Corner titanium rivets
      const corners = [
        [px + 13, py + 13],
        [px + pw - 13, py + 13],
        [px + 13, py + ph - 13],
        [px + pw - 13, py + ph - 13]
      ];
      for (const [rx, ry] of corners) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(rx - 1, ry - 1, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Dark recessed hull seam channels along outer edges & center cross
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, half); ctx.lineTo(s, half);
    ctx.moveTo(half, 0); ctx.lineTo(half, s);
    ctx.stroke();
    ctx.strokeRect(0, 0, s, s);

    // Glowing electric-cyan sci-fi light seams!
    const drawCyanSeam = (x1, y1, x2, y2) => {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = '#ecfeff';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    drawCyanSeam(0, half, s, half);
    drawCyanSeam(half, 0, half, s);
    // Glowing cyan corner status LED pips
    for (const [lx, ly] of [[half, half], [24, half], [s - 24, half], [half, 24], [half, s - 24]]) {
      ctx.fillStyle = '#a5f3fc';
      ctx.beginPath();
      ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 22. Sandstone (warm ancient temple stone blocks with weathered cracks)
  const sandstone = makeCanvasTexture(S, (ctx, s) => {
    const rand = mulberry32(2222);
    ctx.fillStyle = '#8f6940'; // warm dark mortar
    ctx.fillRect(0, 0, s, s);

    const rows = 4;
    const cols = 2;
    const bh = s / rows;
    const bw = s / cols;
    const mortar = 4;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + offset;
        const by = r * bh;
        const x = bx + mortar * 0.5;
        const y = by + mortar * 0.5;
        const w = bw - mortar;
        const h = bh - mortar;

        const red = Math.floor(204 + rand() * 30);
        const green = Math.floor(162 + rand() * 28);
        const blue = Math.floor(104 + rand() * 24);
        ctx.fillStyle = `rgb(${red},${green},${blue})`;
        ctx.fillRect(x, y, w, h);

        // Warm sedimentary sandstone horizontal strata bands
        for (let st = 0; st < 4; st++) {
          const sy = y + 6 + rand() * (h - 12);
          ctx.fillStyle = rand() > 0.5
            ? 'rgba(255, 236, 198, 0.16)'
            : 'rgba(130, 88, 44, 0.15)';
          ctx.fillRect(x + 2, sy, w - 4, 2 + rand() * 3);
        }

        // Carved bevel highlight & weathered bottom shadow
        ctx.fillStyle = 'rgba(255, 240, 206, 0.28)';
        ctx.fillRect(x, y, w, 3.5);
        ctx.fillRect(x, y, 3, h);
        ctx.fillStyle = 'rgba(82, 52, 22, 0.26)';
        ctx.fillRect(x, y + h - 3.5, w, 3.5);
        ctx.fillRect(x + w - 3, y, 3, h);

        // Subtle recessed ancient carved temple border groove
        ctx.strokeStyle = 'rgba(116, 78, 38, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
      }
    }

    // Weathered jagged temple stone cracks
    ctx.strokeStyle = 'rgba(72, 46, 20, 0.52)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 14; i++) {
      let cx = rand() * s;
      let cy = rand() * s;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let k = 0; k < 4; k++) {
        cx += (rand() - 0.5) * 28;
        cy += (rand() - 0.5) * 24;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    // Warm dusty sandstone pitting & erosion speckles
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = rand() > 0.48
        ? 'rgba(255, 242, 212, 0.16)'
        : 'rgba(92, 60, 28, 0.18)';
      ctx.fillRect(rand() * s, rand() * s, 2, 2);
    }
  });

  proceduralCache = {
    grass,
    wood,
    brick,
    tile,
    carpet,
    asphalt,
    water,
    stone,
    ventMetal,
    bark,
    wallpaper,
    graveSoil,
    sand,
    roofTile,
    slime,
    crate,
    opaShirt,
    snow,
    lava,
    candy,
    neonGrid,
    spaceMetal,
    sandstone
  };

  return proceduralCache;
}

/**
 * Creates a crisp high-DPI floating THREE.Sprite pill badge with bold white text.
 * Always legible over bright and pitch-dark scenes (depthTest: false, fog: false, high renderOrder).
 */
export function createNameTagSprite(text, options = {}) {
  const {
    borderColor = '#f472b6',
    bgColor = 'rgba(15, 23, 42, 0.88)',
    textColor = '#ffffff',
    scale = 1.0,
    fontSize = 54
  } = options;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  const drawLabel = (labelText) => {
    const str = String(labelText ?? '');
    const font = `900 ${fontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    ctx.font = font;
    const measured = ctx.measureText(str).width;
    const padX = 44;
    const width = Math.max(180, Math.ceil(measured + padX * 2));
    const height = Math.ceil(fontSize * 1.95);

    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);

    const m = 8;
    const rw = width - m * 2;
    const rh = height - m * 2;
    const radius = rh * 0.5;

    // Soft outer glow/shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    drawRoundedRectPath(ctx, m, m, rw, rh, radius);
    ctx.fillStyle = bgColor;
    ctx.fill();
    ctx.restore();

    // Subtle top sheen inside pill
    ctx.save();
    drawRoundedRectPath(ctx, m + 3, m + 3, rw - 6, rh * 0.45, radius * 0.85);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.fill();
    ctx.restore();

    // Crisp colored border
    drawRoundedRectPath(ctx, m, m, rw, rh, radius);
    ctx.lineWidth = 6;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    // Bold readable text with dark outline
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.strokeText(str, width * 0.5, height * 0.52);
    ctx.fillStyle = textColor;
    ctx.fillText(str, width * 0.5, height * 0.52);

    return { width, height };
  };

  const dims = drawLabel(text);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false
  });

  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 999;
  const worldH = 0.34 * scale;
  sprite.scale.set(worldH * (dims.width / dims.height), worldH, 1);

  sprite.userData.setText = (nextText) => {
    const nextDims = drawLabel(nextText);
    texture.needsUpdate = true;
    sprite.scale.set(worldH * (nextDims.width / nextDims.height), worldH, 1);
  };

  return sprite;
}

/**
 * Creates a charming comic white rounded speech bubble THREE.Sprite
 * with black border, downward pointer tail, and word-wrapped bold dark text.
 */
export function createSpeechBubbleSprite(text, options = {}) {
  const {
    maxWidth = 480,
    fontSize = 34,
    scale = 1.0
  } = options;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = `800 ${fontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  const str = String(text ?? '').trim() || '...';
  ctx.font = font;

  // Word wrap
  const words = str.split(/\s+/);
  const lines = [];
  let current = '';
  const innerMaxW = maxWidth - 72;

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > innerMaxW && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);

  let widestLine = 120;
  for (const line of lines) {
    widestLine = Math.max(widestLine, ctx.measureText(line).width);
  }

  const padX = 38;
  const padY = 26;
  const lineH = Math.ceil(fontSize * 1.28);
  const tailH = 34;
  const margin = 12;

  const boxW = Math.ceil(widestLine + padX * 2);
  const boxH = Math.ceil(lines.length * lineH + padY * 2);
  canvas.width = boxW + margin * 2;
  canvas.height = boxH + tailH + margin * 2;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const bx = margin;
  const by = margin;
  const r = 28;
  const tailX = canvas.width * 0.5;
  const tailBaseY = by + boxH;

  // Draw unified speech bubble + pointer tail path
  const traceBubble = () => {
    ctx.beginPath();
    ctx.moveTo(bx + r, by);
    ctx.lineTo(bx + boxW - r, by);
    ctx.quadraticCurveTo(bx + boxW, by, bx + boxW, by + r);
    ctx.lineTo(bx + boxW, by + boxH - r);
    ctx.quadraticCurveTo(bx + boxW, by + boxH, bx + boxW - r, by + boxH);
    ctx.lineTo(tailX + 20, tailBaseY);
    ctx.lineTo(tailX - 4, tailBaseY + tailH);
    ctx.lineTo(tailX - 18, tailBaseY);
    ctx.lineTo(bx + r, by + boxH);
    ctx.quadraticCurveTo(bx, by + boxH, bx, by + boxH - r);
    ctx.lineTo(bx, by + r);
    ctx.quadraticCurveTo(bx, by, bx + r, by);
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  traceBubble();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  traceBubble();
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();

  // Bold dark comic text
  ctx.font = font;
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const startY = by + padY + lineH * 0.5;
  lines.forEach((line, idx) => {
    ctx.fillText(line, canvas.width * 0.5, startY + idx * lineH);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false
  });

  const sprite = new THREE.Sprite(material);
  sprite.center.set(0.5, 0.0); // Anchor at bottom tail tip
  sprite.renderOrder = 998;
  const worldH = (0.36 + lines.length * 0.16) * scale;
  sprite.scale.set(worldH * (canvas.width / canvas.height), worldH, 1);

  return sprite;
}

/**
 * Creates a glowing neon-green directional arrow sign texture for Level 99 air vents.
 * Directions: 'forward' | 'left' | 'right' | 'exit'
 */
export function createArrowSignTexture(direction = 'forward') {
  const dir = String(direction || 'forward').toLowerCase();
  if (arrowSignCache.has(dir)) {
    return arrowSignCache.get(dir);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Dark brushed industrial metal panel
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#0b1318');
  grad.addColorStop(0.5, '#111d24');
  grad.addColorStop(1, '#081014');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Outer neon border
  drawRoundedRectPath(ctx, 12, 12, 488, 232, 20);
  ctx.strokeStyle = '#39ff14';
  ctx.lineWidth = 6;
  ctx.shadowColor = '#39ff14';
  ctx.shadowBlur = 18;
  ctx.stroke();

  // Corner mounting bolts
  ctx.shadowBlur = 0;
  for (const [bx, by] of [[32, 32], [480, 32], [32, 224], [480, 224]]) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(bx, by, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const drawNeonArrow = (angleRad, cx, cy, size = 66) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad);

    const traceArrow = () => {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.85, -size * 0.05);
      ctx.lineTo(size * 0.34, -size * 0.05);
      ctx.lineTo(size * 0.34, size * 0.88);
      ctx.lineTo(-size * 0.34, size * 0.88);
      ctx.lineTo(-size * 0.34, -size * 0.05);
      ctx.lineTo(-size * 0.85, -size * 0.05);
      ctx.closePath();
    };

    ctx.shadowColor = '#39ff14';
    ctx.shadowBlur = 28;
    traceArrow();
    ctx.fillStyle = '#39ff14';
    ctx.fill();

    ctx.shadowBlur = 8;
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#d9ffcf';
    ctx.stroke();
    ctx.restore();
  };

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (dir === 'exit') {
    ctx.save();
    ctx.shadowColor = '#39ff14';
    ctx.shadowBlur = 24;
    ctx.font = '900 84px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText('EXIT', 195, 118);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ecfccb';
    ctx.strokeText('EXIT', 195, 118);

    ctx.font = '800 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = '#bef264';
    ctx.fillText('VENT ESCAPE', 195, 186);
    ctx.restore();

    drawNeonArrow(Math.PI * 0.5, 395, 128, 56);
  } else {
    let angle = 0; // forward = pointing UP
    let label = 'GO FORWARD';
    if (dir === 'left') {
      angle = -Math.PI * 0.5;
      label = 'TURN LEFT';
    } else if (dir === 'right') {
      angle = Math.PI * 0.5;
      label = 'TURN RIGHT';
    } else if (dir === 'back' || dir === 'down') {
      angle = Math.PI;
      label = 'GO BACK';
    }

    drawNeonArrow(angle, 142, 128, 60);

    ctx.save();
    ctx.shadowColor = '#39ff14';
    ctx.shadowBlur = 20;
    ctx.font = '900 44px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = '#4ade80';
    ctx.fillText(label, 342, 112);

    ctx.font = '700 24px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText('AIR VENT ROUTE', 342, 162);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  configureTexture(tex, false);
  arrowSignCache.set(dir, tex);
  return tex;
}

/**
 * Creates a crisp wooden & warm-neon tutorial signboard texture (Level 1 hints, etc.).
 */
export function createTutorialSignTexture(title, lines = []) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  // Rich warm wooden plank backing
  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(0, 0, 640, 384);

  const plankColors = ['#7c4f2b', '#704524', '#83542e', '#6d4322', '#7a4d2a'];
  for (let i = 0; i < 5; i++) {
    const py = i * (384 / 5);
    ctx.fillStyle = plankColors[i];
    ctx.fillRect(0, py, 640, 384 / 5);
    ctx.fillStyle = 'rgba(35, 18, 8, 0.55)';
    ctx.fillRect(0, py, 640, 3);
  }

  // Dark inner chalk/neon panel
  drawRoundedRectPath(ctx, 22, 22, 596, 340, 20);
  ctx.fillStyle = 'rgba(18, 22, 34, 0.88)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#f59e0b';
  ctx.stroke();

  // Subtle corner rivets
  for (const [rx, ry] of [[44, 44], [596, 44], [44, 340], [596, 340]]) {
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath();
    ctx.arc(rx, ry, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Header banner
  drawRoundedRectPath(ctx, 56, 42, 528, 72, 14);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = 'rgba(251, 191, 36, 0.65)';
  ctx.shadowBlur = 14;
  ctx.font = '900 38px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(title ?? 'TUTORIAL'), 320, 79);
  ctx.restore();

  // Body lines (support array or newline string, with word wrapping)
  const rawLines = Array.isArray(lines)
    ? lines
    : String(lines ?? '').split('\n');

  const bodyFont = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.font = bodyFont;
  const wrapped = [];
  for (const raw of rawLines) {
    const words = String(raw).trim().split(/\s+/);
    let curr = '';
    for (const w of words) {
      const cand = curr ? `${curr} ${w}` : w;
      if (ctx.measureText(cand).width > 520 && curr) {
        wrapped.push(curr);
        curr = w;
      } else {
        curr = cand;
      }
    }
    if (curr) wrapped.push(curr);
  }

  const maxVisible = wrapped.slice(0, 5);
  const lineH = 42;
  const blockH = maxVisible.length * lineH;
  const startY = 236 - blockH * 0.5 + lineH * 0.5;

  ctx.font = bodyFont;
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  maxVisible.forEach((line, i) => {
    ctx.fillText(line, 320, startY + i * lineH);
  });

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, false);
}

/**
 * Creates a crisp floating 3D HP bar sprite designed to sit right below character name tags.
 * Automatically visible when max > 1 && current > 0, hidden when current <= 0 || max <= 1.
 */
export function createHpBarSprite(current = 1, max = 1, options = {}) {
  const {
    accentColor = '#f472b6',
    scale = 1.0
  } = options;

  const width = 280;
  const height = 58;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  let lastCur = -1;
  let lastMax = -1;

  const drawBar = (curVal, maxVal) => {
    const mx = Math.max(1, Math.round(Number(maxVal) || 1));
    const cur = Math.max(0, Math.min(mx, Number(curVal) || 0));
    const ratio = mx > 0 ? cur / mx : 0;

    ctx.clearRect(0, 0, width, height);

    const pad = 6;
    const bw = width - pad * 2;
    const bh = height - pad * 2;
    const r = bh * 0.45;

    // Outer dark pill backdrop
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    drawRoundedRectPath(ctx, pad, pad, bw, bh, r);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.fill();
    ctx.restore();

    // Inner recessed track
    const innerPad = 11;
    const trackX = innerPad;
    const trackY = innerPad;
    const trackW = width - innerPad * 2;
    const trackH = height - innerPad * 2;
    const trackR = trackH * 0.45;

    drawRoundedRectPath(ctx, trackX, trackY, trackW, trackH, trackR);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
    ctx.fill();

    // Dynamic health gradient fill
    if (ratio > 0) {
      const fillW = Math.max(trackH * 0.65, trackW * ratio);
      ctx.save();
      drawRoundedRectPath(ctx, trackX, trackY, trackW, trackH, trackR);
      ctx.clip();

      const grad = ctx.createLinearGradient(trackX, trackY, trackX, trackY + trackH);
      if (ratio > 0.55) {
        grad.addColorStop(0, '#4ade80');
        grad.addColorStop(0.5, '#22c55e');
        grad.addColorStop(1, '#15803d');
      } else if (ratio > 0.28) {
        grad.addColorStop(0, '#fde047');
        grad.addColorStop(0.5, '#f59e0b');
        grad.addColorStop(1, '#b45309');
      } else {
        grad.addColorStop(0, '#fb7185');
        grad.addColorStop(0.5, '#ef4444');
        grad.addColorStop(1, '#991b1b');
      }

      drawRoundedRectPath(ctx, trackX, trackY, fillW, trackH, trackR);
      ctx.fillStyle = grad;
      ctx.fill();

      // Glossy top sheen across filled region
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.fillRect(trackX, trackY, fillW, trackH * 0.40);
      ctx.restore();
    }

    // Segment tick dividers for multi-hit clarity (up to 12 segments)
    if (mx > 1 && mx <= 12) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.lineWidth = 2.5;
      for (let i = 1; i < mx; i++) {
        const tx = trackX + (i / mx) * trackW;
        ctx.beginPath();
        ctx.moveTo(tx, trackY + 2);
        ctx.lineTo(tx, trackY + trackH - 2);
        ctx.stroke();
      }
    }

    // Crisp outer colored pill border
    drawRoundedRectPath(ctx, pad, pad, bw, bh, r);
    ctx.lineWidth = 4;
    ctx.strokeStyle = ratio <= 0.28 ? '#f87171' : accentColor;
    ctx.stroke();

    // Bold numeric HP text
    const displayCur = Number.isInteger(cur) ? String(cur) : cur.toFixed(1);
    const label = `${displayCur} / ${mx} HP`;
    ctx.font = '900 24px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText(label, width * 0.5, height * 0.52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, width * 0.5, height * 0.52);
  };

  drawBar(current, max);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false
  });

  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 999;
  const worldH = 0.21 * scale;
  sprite.scale.set(worldH * (width / height), worldH, 1);

  const update = (curVal, maxVal) => {
    const mx = Number(maxVal) || 0;
    const cur = Number(curVal) || 0;
    const shouldShow = mx > 1 && cur > 0;
    sprite.visible = shouldShow;
    if (!shouldShow) {
      lastCur = cur;
      lastMax = mx;
      return;
    }
    if (cur !== lastCur || mx !== lastMax) {
      lastCur = cur;
      lastMax = mx;
      drawBar(cur, mx);
      texture.needsUpdate = true;
    }
  };

  sprite.userData.update = update;
  update(current, max);
  return sprite;
}
