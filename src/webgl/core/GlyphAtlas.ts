import * as THREE from 'three';

export const ATLAS_COLS = 16;
export const ATLAS_ROWS = 6;
export const FIRST_CHAR_CODE = 32; // Space (ASCII 32..127 -> 96 glyphs)

export const BRAND_CHARSET = 'I2FLABSAEVUMPIPERNET';

const AMBIENT_CODE_LINES = [
  'I2F LABS VIETNAM   NEUROTECHNOLOGY   SYSTEMS RESEARCH LAB   ',
  'MULTI-AGENT SYSTEMS   INTERNET OF AGENTS   AUTONOMOUS RUNTIMES   ',
  'ADLIF   HYPERFOLD   MACH PROTOCOL   PBCE   A2A PROTOCOL   ',
  'AEVUM OS   PIPERNET   PIPERFLOW   I2F LABS VIETNAM   ',
];

export const CODE_TEX_WIDTH = 96;
export const CODE_TEX_HEIGHT = AMBIENT_CODE_LINES.length;

export const EASTER_PHRASES = [
  'YAHOO!',
  'AI NO SLOP',
  'NEED COFFEE',
  'SHIPPED AT 3AM',
  'WORKS ON MY MACHINE',
  'NO WRAPPER HERE',
  'CAFFEINE OVERFLOW',
  'HELLO HUMAN :)',
  '0 BUGS (PROBABLY)',
  'SLEEP IS OPTIONAL',
  'YEAR 2035 LOADING...',
  'TOUCH GRASS LATER',
  '404 SLEEP NOT FOUND',
  'TRUST THE MATH',
  'MORE ESPRESSO PLZ',
  'AGENTS ARE AWAKE',
  'CTRL+Z EVERYTHING',
  'IT COMPILED FIRST TRY',
  'DIA DIA :)))',
];

export const EASTER_TEX_WIDTH = 24;
export const EASTER_TEX_HEIGHT = EASTER_PHRASES.length;

/**
 * Draws or refreshes the monospace glyph atlas onto an existing canvas.
 * Separated so font-ready events can re-bake without reallocating GPU textures.
 */
export function drawGlyphAtlas(canvas: HTMLCanvasElement): void {
  const cellW = 40;
  const cellH = 52;
  if (canvas.width !== ATLAS_COLS * cellW) canvas.width = ATLAS_COLS * cellW;
  if (canvas.height !== ATLAS_ROWS * cellH) canvas.height = ATLAS_ROWS * cellH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 46px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < ATLAS_COLS * ATLAS_ROWS; i++) {
    const charCode = FIRST_CHAR_CODE + i;
    const ch = String.fromCharCode(charCode);
    const col = i % ATLAS_COLS;
    const row = Math.floor(i / ATLAS_COLS);
    const x = col * cellW + cellW * 0.5;
    const y = row * cellH + cellH * 0.52;
    ctx.fillText(ch, x, y);
  }
}

/**
 * Generates a crisp 2x monospace glyph atlas CanvasTexture for ASCII 32..127.
 */
export function createGlyphAtlasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  drawGlyphAtlas(canvas);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Packs the ambient code lines into a DataTexture (R channel = glyph index 0..95).
 */
export function createCodeStreamDataTexture(): THREE.DataTexture {
  const data = new Uint8Array(CODE_TEX_WIDTH * CODE_TEX_HEIGHT * 4);

  for (let row = 0; row < CODE_TEX_HEIGHT; row++) {
    const line = AMBIENT_CODE_LINES[row];
    for (let col = 0; col < CODE_TEX_WIDTH; col++) {
      const ch = line.charCodeAt(col % line.length);
      const glyphIdx = Math.max(0, Math.min(95, ch - FIRST_CHAR_CODE));
      const offset = (row * CODE_TEX_WIDTH + col) * 4;
      data[offset] = glyphIdx;
      data[offset + 1] = 0;
      data[offset + 2] = 0;
      data[offset + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(
    data,
    CODE_TEX_WIDTH,
    CODE_TEX_HEIGHT,
    THREE.RGBAFormat,
    THREE.UnsignedByteType
  );
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Packs the brand alphabet (I2FLABSAEVUM...) into a 1D DataTexture for deterministic mask scrambling.
 */
export function createBrandCharsetTexture(): THREE.DataTexture {
  const len = BRAND_CHARSET.length;
  const data = new Uint8Array(len * 4);
  for (let i = 0; i < len; i++) {
    const glyphIdx = Math.max(0, Math.min(95, BRAND_CHARSET.charCodeAt(i) - FIRST_CHAR_CODE));
    data[i * 4] = glyphIdx;
    data[i * 4 + 1] = 0;
    data[i * 4 + 2] = 0;
    data[i * 4 + 3] = 255;
  }

  const tex = new THREE.DataTexture(data, len, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Packs occasional funny lab Easter-egg phrases into a DataTexture (R = glyph index, 0 = space).
 */
export function createEasterPhrasesTexture(): THREE.DataTexture {
  const data = new Uint8Array(EASTER_TEX_WIDTH * EASTER_TEX_HEIGHT * 4);

  for (let row = 0; row < EASTER_TEX_HEIGHT; row++) {
    const phrase = EASTER_PHRASES[row];
    for (let col = 0; col < EASTER_TEX_WIDTH; col++) {
      const ch = col < phrase.length ? phrase.charCodeAt(col) : 32;
      const glyphIdx = Math.max(0, Math.min(95, ch - FIRST_CHAR_CODE));
      const offset = (row * EASTER_TEX_WIDTH + col) * 4;
      data[offset] = glyphIdx;
      data[offset + 1] = 0;
      data[offset + 2] = 0;
      data[offset + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(
    data,
    EASTER_TEX_WIDTH,
    EASTER_TEX_HEIGHT,
    THREE.RGBAFormat,
    THREE.UnsignedByteType
  );
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}
