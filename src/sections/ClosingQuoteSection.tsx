import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUp } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const QUOTE_ALPHA_BUCKETS = 24;
const QUOTE_ALPHA_MIN = 0.01;
const QUOTE_ALPHA_MAX = 0.192;
const QUOTE_ALPHA_SPAN = QUOTE_ALPHA_MAX - QUOTE_ALPHA_MIN;
const QUOTE_PALETTE = Array.from({ length: QUOTE_ALPHA_BUCKETS }, (_, i) => {
  const alpha = QUOTE_ALPHA_MIN + (i / (QUOTE_ALPHA_BUCKETS - 1)) * QUOTE_ALPHA_SPAN;
  return `rgba(220, 225, 235, ${alpha.toFixed(3)})`;
});

const GRID_VERT_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;

uniform vec2 uViewportPx;
uniform vec2 uGrid;
uniform float uStep;
uniform float uBoxSize;
uniform float uDpr;
uniform float uPhase;
uniform vec2 uPointerPx;
uniform float uPointerInt;
uniform float uSpotRadius;
uniform sampler2D uFallTex;

out float vAlpha;

float hashCell(float r, float c) {
  float h = sin(r * 127.1 + c * 311.7) * 43758.5453123;
  return fract(h);
}

void main() {
  float idx = float(gl_InstanceID);
  float cols = uGrid.x;
  float r = floor(idx / cols);
  float c = idx - r * cols;

  float x = c * uStep;
  float y = r * uStep;
  float ny = (y + uBoxSize * 0.5) / max(uViewportPx.y, 1.0);
  float edgeFade = clamp(ny * 4.2, 0.0, 1.0) * clamp((1.0 - ny) * 3.6, 0.0, 1.0);
  if (edgeFade <= 0.02) {
    vAlpha = 0.0;
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    return;
  }

  float fall = texelFetch(uFallTex, ivec2(int(c), int(r)), 0).r;
  if (fall >= 0.985) {
    vAlpha = 0.0;
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    return;
  }

  float nx = (x + uBoxSize * 0.5) / max(uViewportPx.x, 1.0);
  float diag = nx * 0.9 + ny * 0.65;
  float wave = pow(0.5 + 0.5 * sin(diag * 6.4 - uPhase), 2.2);

  float pointerGlow = 0.0;
  if (uPointerInt > 0.005) {
    vec2 d = vec2(x, y) + uBoxSize * 0.5 - uPointerPx;
    float dist = length(d);
    pointerGlow = max(0.0, 1.0 - dist / uSpotRadius) * uPointerInt;
  }

  float drawX = x;
  float drawY = y;
  float drawSize = uBoxSize;
  float fractureEdgeBoost = 0.0;
  float fallAlphaFactor = 1.0;

  if (fall > 0.002) {
    float seed = hashCell(r, c);
    float easeFall = fall * fall;
    float dropY = easeFall * (34.0 + seed * 22.0) * uDpr;
    float driftX = easeFall * (seed - 0.5) * 16.0 * uDpr;
    float scale = max(0.15, 1.0 - fall * 0.85);
    drawSize = max(1.0, floor(uBoxSize * scale + 0.5));
    float halfOffset = (uBoxSize - drawSize) * 0.5;
    drawX = floor(x + driftX + halfOffset + 0.5);
    drawY = floor(y + dropY + halfOffset + 0.5);
    fractureEdgeBoost = fall < 0.45 ? (1.0 - fall / 0.45) * 0.075 : 0.0;
    fallAlphaFactor = 1.0 - fall;
  }

  float alpha = (0.014 + wave * 0.048 + pointerGlow * 0.11 + fractureEdgeBoost) * edgeFade * fallAlphaFactor;
  if (alpha < 0.01) {
    vAlpha = 0.0;
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    return;
  }

  vAlpha = alpha;
  vec2 pxPos = vec2(drawX, drawY) + aPos * drawSize;
  vec2 ndc = (pxPos / uViewportPx) * 2.0 - 1.0;
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
}
`;

const GRID_FRAG_SHADER = `#version 300 es
precision mediump float;

in float vAlpha;
out vec4 outColor;

void main() {
  if (vAlpha <= 0.0) discard;
  outColor = vec4(vec3(0.862745, 0.882353, 0.921569) * vAlpha, vAlpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createGridProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vert = compileShader(gl, gl.VERTEX_SHADER, GRID_VERT_SHADER);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, GRID_FRAG_SHADER);
  if (!vert || !frag) {
    if (vert) gl.deleteShader(vert);
    if (frag) gl.deleteShader(frag);
    return null;
  }
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vert);
    gl.deleteShader(frag);
    return null;
  }
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

interface ClosingQuoteSectionProps {
  onBackToTop: () => void;
}

export default function ClosingQuoteSection({ onBackToTop }: ClosingQuoteSectionProps) {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const quoteRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cachedRectRef = useRef<{ left: number; top: number; width: number; height: number; dirty: boolean }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    dirty: true,
  });
  const pointerRef = useRef({
    x: 0.5,
    y: 0.5,
    targetX: 0.5,
    targetY: 0.5,
    intensity: 0,
    targetIntensity: 0,
  });

  // Smooth GSAP diagonal entrance (GPU transform + opacity only, zero text reflow)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
        if (!quoteRef.current) return;

        gsap.fromTo(
          '.closing-quote-left',
          { opacity: 0, x: -20, y: 24 },
          {
            opacity: 1,
            x: 0,
            y: 0,
            duration: 0.85,
            force3D: true,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: quoteRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );

        gsap.fromTo(
          '.closing-quote-right',
          { opacity: 0, x: 20, y: 24 },
          {
            opacity: 1,
            x: 0,
            y: 0,
            duration: 0.85,
            delay: 0.12,
            force3D: true,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: quoteRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );

        gsap.fromTo(
          '.closing-quote-sign',
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            delay: 0.24,
            force3D: true,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: quoteRef.current,
              start: 'top 84%',
              once: true,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: quoteRef }
  );

  // 1-Draw-Call WebGL2 Instanced Micro-Square Grid + Sparse Crumble Physics (Canvas 2D fallback)
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      premultipliedAlpha: true,
    });
    const program = gl ? createGridProgram(gl) : null;
    const ctx = !gl || !program ? canvas.getContext('2d') : null;
    if ((!gl || !program) && !ctx) return;

    const prefersReducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = prefersReducedQuery.matches;
    let isVisible = false;
    let isDocHidden = document.hidden;
    let isContextLost = false;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    let width = 0;
    let height = 0;
    let fbWidth = 0;
    let fbHeight = 0;
    let currentDpr = 1;
    let cols = 0;
    let rows = 0;
    let stepDev = 10;
    let boxDev = 9;
    let step = 10;
    let boxSize = 9;
    const spotlightRadius = 210;
    const crumbleRadius = 132;
    const crumbleRadiusSq = crumbleRadius * crumbleRadius;

    let cellFall = new Float32Array(0);
    let cellVel = new Float32Array(0);
    let cellWait = new Float32Array(0);
    let cellSeed = new Float32Array(0);
    let cellActiveFlag = new Uint8Array(0);
    const activeCells: number[] = [];
    let fallTexBytes = new Uint8Array(0);
    let fallTexDirty = false;

    // Fallback Canvas 2D buffers (unused when WebGL2 is active)
    let rowEdgeFade = new Float32Array(0);
    let rowDiag = new Float32Array(0);
    let colDiag = new Float32Array(0);
    const bucketCounts = new Int32Array(QUOTE_ALPHA_BUCKETS);
    let bucketCoords: Int16Array[] = [];

    // WebGL2 handles
    let vao: WebGLVertexArrayObject | null = null;
    let vbo: WebGLBuffer | null = null;
    let fallTex: WebGLTexture | null = null;
    let uViewportPxLoc: WebGLUniformLocation | null = null;
    let uGridLoc: WebGLUniformLocation | null = null;
    let uStepLoc: WebGLUniformLocation | null = null;
    let uBoxSizeLoc: WebGLUniformLocation | null = null;
    let uDprLoc: WebGLUniformLocation | null = null;
    let uPhaseLoc: WebGLUniformLocation | null = null;
    let uPointerPxLoc: WebGLUniformLocation | null = null;
    let uPointerIntLoc: WebGLUniformLocation | null = null;
    let uSpotRadiusLoc: WebGLUniformLocation | null = null;
    let uFallTexLoc: WebGLUniformLocation | null = null;

    if (gl && program) {
      vao = gl.createVertexArray();
      vbo = gl.createBuffer();
      fallTex = gl.createTexture();

      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]),
        gl.STATIC_DRAW
      );
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      gl.bindTexture(gl.TEXTURE_2D, fallTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      uViewportPxLoc = gl.getUniformLocation(program, 'uViewportPx');
      uGridLoc = gl.getUniformLocation(program, 'uGrid');
      uStepLoc = gl.getUniformLocation(program, 'uStep');
      uBoxSizeLoc = gl.getUniformLocation(program, 'uBoxSize');
      uDprLoc = gl.getUniformLocation(program, 'uDpr');
      uPhaseLoc = gl.getUniformLocation(program, 'uPhase');
      uPointerPxLoc = gl.getUniformLocation(program, 'uPointerPx');
      uPointerIntLoc = gl.getUniformLocation(program, 'uPointerInt');
      uSpotRadiusLoc = gl.getUniformLocation(program, 'uSpotRadius');
      uFallTexLoc = gl.getUniformLocation(program, 'uFallTex');

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
    }

    const hashCell = (r: number, c: number): number => {
      const h = Math.sin(r * 127.1 + c * 311.7) * 43758.5453123;
      return h - Math.floor(h);
    };

    const resize = () => {
      currentDpr = Math.min(window.devicePixelRatio || 1, gl ? 2 : 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;

      fbWidth = Math.round(width * currentDpr);
      fbHeight = Math.round(height * currentDpr);
      canvas.width = fbWidth;
      canvas.height = fbHeight;
      cachedRectRef.current.dirty = true;

      // Snap both square size and hairline gap to exact integer device pixels (zero subpixel banding)
      stepDev = Math.max(3, Math.round(9.5 * currentDpr));
      const gapDev = Math.max(1, Math.round(1.25 * currentDpr));
      boxDev = Math.max(2, stepDev - gapDev);
      step = stepDev / currentDpr;
      boxSize = boxDev / currentDpr;

      cols = Math.ceil(fbWidth / stepDev);
      rows = Math.ceil(fbHeight / stepDev);
      const maxCells = rows * cols;

      if (cellSeed.length !== maxCells) {
        cellFall = new Float32Array(maxCells);
        cellVel = new Float32Array(maxCells);
        cellWait = new Float32Array(maxCells);
        cellSeed = new Float32Array(maxCells);
        cellActiveFlag = new Uint8Array(maxCells);
        activeCells.length = 0;
        fallTexBytes = new Uint8Array(maxCells);
        for (let r = 0; r < rows; r++) {
          const rowBase = r * cols;
          for (let c = 0; c < cols; c++) {
            cellSeed[rowBase + c] = hashCell(r, c);
          }
        }
      }

      if (gl && program && fallTex) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.bindTexture(gl.TEXTURE_2D, fallTex);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.R8,
          cols,
          rows,
          0,
          gl.RED,
          gl.UNSIGNED_BYTE,
          fallTexBytes
        );
        fallTexDirty = false;
      } else if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        rowEdgeFade = new Float32Array(rows);
        rowDiag = new Float32Array(rows);
        for (let r = 0; r < rows; r++) {
          const ny = (r * stepDev + boxDev * 0.5) / fbHeight;
          const fade = Math.min(1, ny * 4.2) * Math.min(1, (1 - ny) * 3.6);
          rowEdgeFade[r] = fade > 0.02 ? fade : 0;
          rowDiag[r] = ny * 0.65;
        }
        colDiag = new Float32Array(cols);
        for (let c = 0; c < cols; c++) {
          const nx = (c * stepDev + boxDev * 0.5) / fbWidth;
          colDiag[c] = nx * 0.9;
        }
        const needed = maxCells * 3;
        if (bucketCoords.length === 0 || bucketCoords[0].length < needed) {
          bucketCoords = Array.from({ length: QUOTE_ALPHA_BUCKETS }, () => new Int16Array(needed));
        }
      }
    };

    const stepSparseCrumble = (dt: number, px: number, py: number, canCrumble: boolean) => {
      const velDecay = Math.exp(-10 * dt);

      // 1. Trigger ONLY cells inside the small pointer crumble bounding box (~27x27 max)
      if (canCrumble) {
        const cMin = Math.max(0, Math.floor((px - crumbleRadius) / step));
        const cMax = Math.min(cols - 1, Math.ceil((px + crumbleRadius) / step));
        const rMin = Math.max(0, Math.floor((py - crumbleRadius) / step));
        const rMax = Math.min(rows - 1, Math.ceil((py + crumbleRadius) / step));

        for (let r = rMin; r <= rMax; r++) {
          const dy = r * step + boxSize * 0.5 - py;
          const dySq = dy * dy;
          if (dySq >= crumbleRadiusSq) continue;
          const rowBase = r * cols;

          for (let c = cMin; c <= cMax; c++) {
            const dx = c * step + boxSize * 0.5 - px;
            const distSq = dx * dx + dySq;
            if (distSq >= crumbleRadiusSq) continue;

            const idx = rowBase + c;
            const seed = cellSeed[idx];
            const proximity = 1 - Math.sqrt(distSq) / crumbleRadius;
            if (proximity * 1.15 - seed * 0.24 > 0.08) {
              if (cellActiveFlag[idx] === 0) {
                cellActiveFlag[idx] = 1;
                activeCells.push(idx);
              }
              cellVel[idx] = Math.min(4.6, cellVel[idx] + (6.8 + proximity * 9.2) * dt);
              cellFall[idx] = Math.min(1, cellFall[idx] + cellVel[idx] * dt);
              cellWait[idx] = 0.24 + seed * 0.36;
              fallTexBytes[idx] = Math.round(cellFall[idx] * 255);
              fallTexDirty = true;
            }
          }
        }
      }

      // 2. Recover ONLY active cells (0 iterations when idle!)
      for (let i = activeCells.length - 1; i >= 0; i--) {
        const idx = activeCells[i];
        const seed = cellSeed[idx];

        // Skip boost tick if currently inside active crumble cone (already boosted above)
        let inCone = false;
        if (canCrumble) {
          const r = Math.floor(idx / cols);
          const c = idx - r * cols;
          const dx = c * step + boxSize * 0.5 - px;
          const dy = r * step + boxSize * 0.5 - py;
          const distSq = dx * dx + dy * dy;
          if (distSq < crumbleRadiusSq) {
            const proximity = 1 - Math.sqrt(distSq) / crumbleRadius;
            inCone = proximity * 1.15 - seed * 0.24 > 0.08;
          }
        }

        if (!inCone) {
          if (cellWait[idx] > 0) {
            cellWait[idx] = Math.max(0, cellWait[idx] - dt);
          } else if (cellFall[idx] > 0) {
            cellFall[idx] = Math.max(0, cellFall[idx] - (1.28 + seed * 0.62) * dt);
            cellVel[idx] *= velDecay;
          }
        }

        const nextFall = cellFall[idx];
        const nextByte = Math.round(nextFall * 255);
        if (fallTexBytes[idx] !== nextByte) {
          fallTexBytes[idx] = nextByte;
          fallTexDirty = true;
        }

        if (nextFall <= 0 && cellWait[idx] <= 0) {
          cellFall[idx] = 0;
          cellVel[idx] = 0;
          cellWait[idx] = 0;
          fallTexBytes[idx] = 0;
          cellActiveFlag[idx] = 0;
          activeCells[i] = activeCells[activeCells.length - 1];
          activeCells.pop();
          fallTexDirty = true;
        }
      }
    };

    const drawCanvas2DFallback = (px: number, py: number, hasPointer: boolean, phaseShift: number) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, fbWidth, fbHeight);
      bucketCounts.fill(0);
      const pxDev = px * currentDpr;
      const pyDev = py * currentDpr;
      const spotDev = spotlightRadius * currentDpr;
      const spotDevSq = spotDev * spotDev;

      for (let r = 0; r < rows; r++) {
        const edgeFade = rowEdgeFade[r];
        if (edgeFade === 0) continue;

        const y = r * stepDev;
        const dy = y + boxDev * 0.5 - pyDev;
        const dySq = dy * dy;
        const rowCheckSpot = hasPointer && dySq < spotDevSq;
        const diagRow = rowDiag[r];
        const rowBase = r * cols;

        for (let c = 0; c < cols; c++) {
          const idx = rowBase + c;
          const fall = cellFall[idx];
          if (fall >= 0.985) continue;

          const x = c * stepDev;
          const diag = colDiag[c] + diagRow;
          const wave = Math.pow(0.5 + 0.5 * Math.sin(diag * 6.4 - phaseShift), 2.2);

          let pointerGlow = 0;
          if (rowCheckSpot) {
            const dx = x + boxDev * 0.5 - pxDev;
            const distSq = dx * dx + dySq;
            if (distSq < spotDevSq) {
              pointerGlow = (1 - Math.sqrt(distSq) / spotDev) * pointerRef.current.intensity;
            }
          }

          let drawX = x;
          let drawY = y;
          let drawSize = boxDev;
          let fractureEdgeBoost = 0;
          let fallAlphaFactor = 1;

          if (fall > 0.002) {
            const seed = cellSeed[idx];
            const easeFall = fall * fall;
            const dropY = easeFall * (34 + seed * 22) * currentDpr;
            const driftX = easeFall * (seed - 0.5) * 16 * currentDpr;
            const scale = Math.max(0.15, 1 - fall * 0.85);
            drawSize = Math.max(1, Math.round(boxDev * scale));
            const halfOffset = (boxDev - drawSize) * 0.5;
            drawX = Math.round(x + driftX + halfOffset);
            drawY = Math.round(y + dropY + halfOffset);
            fractureEdgeBoost = fall < 0.45 ? (1 - fall / 0.45) * 0.075 : 0;
            fallAlphaFactor = 1 - fall;
          }

          const alpha =
            (0.014 + wave * 0.048 + pointerGlow * 0.11 + fractureEdgeBoost) *
            edgeFade *
            fallAlphaFactor;
          if (alpha < 0.01) continue;

          const norm = Math.max(0, Math.min(1, (alpha - QUOTE_ALPHA_MIN) / QUOTE_ALPHA_SPAN));
          const bucket = Math.round(norm * (QUOTE_ALPHA_BUCKETS - 1));
          const writePos = bucketCounts[bucket] * 3;
          const coords = bucketCoords[bucket];
          coords[writePos] = drawX;
          coords[writePos + 1] = drawY;
          coords[writePos + 2] = drawSize;
          bucketCounts[bucket] += 1;
        }
      }

      for (let b = 0; b < QUOTE_ALPHA_BUCKETS; b++) {
        const count = bucketCounts[b];
        if (count === 0) continue;
        const coords = bucketCoords[b];
        ctx.fillStyle = QUOTE_PALETTE[b];
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const base = i * 3;
          const sz = coords[base + 2];
          ctx.rect(coords[base], coords[base + 1], sz, sz);
        }
        ctx.fill();
      }
    };

    const drawFrame = (dt: number) => {
      if (width <= 0 || height <= 0 || isContextLost) return;

      const posDamp = 1 - Math.exp(-20 * dt);
      const fadeDamp = 1 - Math.exp(-8.5 * dt);
      const p = pointerRef.current;
      p.x += (p.targetX - p.x) * posDamp;
      p.y += (p.targetY - p.y) * posDamp;
      p.intensity += (p.targetIntensity - p.intensity) * fadeDamp;

      const hasPointer = p.intensity > 0.005 && !reducedMotion;
      const canCrumble = p.targetIntensity > 0.5 && p.intensity > 0.12 && !reducedMotion;
      const px = p.x * width;
      const py = p.y * height;

      if (canCrumble || activeCells.length > 0) {
        stepSparseCrumble(dt, px, py, canCrumble);
      }

      if (gl && program && vao && fallTex) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.bindVertexArray(vao);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fallTex);
        if (fallTexDirty) {
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
          gl.texSubImage2D(
            gl.TEXTURE_2D,
            0,
            0,
            0,
            cols,
            rows,
            gl.RED,
            gl.UNSIGNED_BYTE,
            fallTexBytes
          );
          fallTexDirty = false;
        }

        gl.uniform2f(uViewportPxLoc, fbWidth, fbHeight);
        gl.uniform2f(uGridLoc, cols, rows);
        gl.uniform1f(uStepLoc, stepDev);
        gl.uniform1f(uBoxSizeLoc, boxDev);
        gl.uniform1f(uDprLoc, currentDpr);
        gl.uniform1f(uPhaseLoc, elapsed * 0.95);
        gl.uniform2f(uPointerPxLoc, px * currentDpr, py * currentDpr);
        gl.uniform1f(uPointerIntLoc, hasPointer ? p.intensity : 0);
        gl.uniform1f(uSpotRadiusLoc, spotlightRadius * currentDpr);
        gl.uniform1i(uFallTexLoc, 0);

        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, cols * rows);
        gl.bindVertexArray(null);
      } else {
        drawCanvas2DFallback(px, py, hasPointer, elapsed * 0.95);
      }
    };

    const tickLoop = (now: number) => {
      if (!isVisible || isDocHidden || reducedMotion || isContextLost) {
        rafId = null;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      drawFrame(dt);
      rafId = requestAnimationFrame(tickLoop);
    };

    const syncLoop = () => {
      const shouldRun = isVisible && !isDocHidden && !reducedMotion && !isContextLost;
      if (shouldRun && rafId === null) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tickLoop);
      } else if (!shouldRun && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    resize();
    drawFrame(0.016);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reducedMotion || !isVisible) drawFrame(0.016);
    });
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = !!entry?.isIntersecting;
        syncLoop();
      },
      { rootMargin: '220px 0px', threshold: 0.01 }
    );
    intersectionObserver.observe(section);

    const onScroll = () => {
      cachedRectRef.current.dirty = true;
    };
    const onVisibility = () => {
      isDocHidden = document.hidden;
      syncLoop();
    };
    const onReducedChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      drawFrame(0.016);
      syncLoop();
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      syncLoop();
    };
    const onContextRestored = () => {
      isContextLost = false;
      resize();
      syncLoop();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    prefersReducedQuery.addEventListener('change', onReducedChange);
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      prefersReducedQuery.removeEventListener('change', onReducedChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (gl) {
        if (vao) gl.deleteVertexArray(vao);
        if (vbo) gl.deleteBuffer(vbo);
        if (fallTex) gl.deleteTexture(fallTex);
        if (program) gl.deleteProgram(program);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cached = cachedRectRef.current;
    if (cached.dirty) {
      const rect = canvas.getBoundingClientRect();
      cached.left = rect.left;
      cached.top = rect.top;
      cached.width = rect.width;
      cached.height = rect.height;
      cached.dirty = false;
    }
    if (cached.width <= 0 || cached.height <= 0) return;
    pointerRef.current.targetX = (e.clientX - cached.left) / cached.width;
    pointerRef.current.targetY = (e.clientY - cached.top) / cached.height;
    pointerRef.current.targetIntensity = 1;
  };

  const handlePointerLeave = () => {
    pointerRef.current.targetIntensity = 0;
  };

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative bg-transparent overflow-hidden"
    >
      {/* Tight Micro-Square Wave Grid Canvas (1-Draw-Call WebGL2 Instanced) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none will-change-transform"
      />

      {/* Diagonal Staggered Quote Stage */}
      <div
        ref={quoteRef}
        data-convex
        className="relative z-10 max-w-[1160px] mx-auto px-4 sm:px-10 py-16 sm:py-36 lg:py-56 md:will-change-transform"
      >
        <blockquote className="flex flex-col">
          <div className="closing-quote-left self-start max-w-4xl">
            <span
              aria-hidden="true"
              className="block font-display text-4xl sm:text-7xl leading-[0.6] text-ink-primary/[0.08] select-none mb-2 sm:mb-4"
            >
              &ldquo;
            </span>
            <p className="font-display text-2xl sm:text-5xl lg:text-[58px] xl:text-[66px] font-normal tracking-[-0.03em] sm:tracking-[-0.035em] leading-[1.15] sm:leading-[1.08] text-ink-primary/80">
              {t('closingQuote.lead')
                .split(/(2035)/)
                .map((part, idx) =>
                  part === '2035' ? (
                    <span key={idx} className="text-ink-primary font-medium">
                      {part}
                    </span>
                  ) : (
                    part
                  )
                )}
            </p>
          </div>

          <p className="closing-quote-right self-end text-right mt-2.5 sm:mt-5 lg:mt-6 max-w-4xl font-display text-2xl sm:text-5xl lg:text-[58px] xl:text-[66px] font-normal tracking-[-0.03em] sm:tracking-[-0.035em] leading-[1.15] sm:leading-[1.08] text-ink-primary">
            {t('closingQuote.punch')}
          </p>
        </blockquote>

        {/* Brand Sign-off: Clean Text Only */}
        <div className="closing-quote-sign mt-6 sm:mt-14 flex justify-end">
          <span className="font-display text-xs sm:text-[15px] tracking-[0.02em] text-ink-secondary">
            <span className="font-medium text-ink-primary">I2FLabs</span>{' '}
            <span className="font-light text-ink-secondary">
              Viet Nam - Innovation To Future
            </span>
          </span>
        </div>
      </div>

      {/* Minimal 1-Line Human Footer (safe-area aware above bottom bar) */}
      <footer className="relative z-10 border-t border-hairline">
        <div
          className="max-w-[1200px] mx-auto px-4 sm:px-10 pt-6 sm:pt-8 pb-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 text-xs text-ink-muted"
          style={{ paddingBottom: 'calc(5rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <p>
            &copy; {new Date().getFullYear()} {t('footer.copyright')}
          </p>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onBackToTop}
              className="min-h-[40px] hover:text-ink-primary active:opacity-75 transition-colors inline-flex items-center gap-1"
            >
              <span>{t('footer.backToTop')}</span>
              <ArrowUp className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </footer>
    </section>
  );
}
