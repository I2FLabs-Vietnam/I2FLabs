import * as THREE from 'three';
import { DeviceTier, hardwareGovernor } from '../../engine/omega';
import {
  BRAND_CHARSET,
  CODE_TEX_HEIGHT,
  CODE_TEX_WIDTH,
  EASTER_PHRASES,
  EASTER_TEX_HEIGHT,
  EASTER_TEX_WIDTH,
  createBrandCharsetTexture,
  createCodeStreamDataTexture,
  createEasterPhrasesTexture,
  createGlyphAtlasTexture,
  drawGlyphAtlas,
} from './GlyphAtlas';
import {
  KINETIC_ASCII_FRAGMENT_SHADER,
  KINETIC_ASCII_VERTEX_SHADER,
} from '../shaders/kineticAsciiShaders';
import { EmblemMaskScene } from '../scenes/EmblemMaskScene';

export interface KineticSceneOptions {
  container: HTMLElement;
  scrollProgressRef?: { current: number };
  maskScale?: number;
}

/**
 * Decoupled Three.js runtime for the 1-Draw-Call Kinetic Monospace Mask + 3D FBO.
 * Zero React state updates inside rAF. Auto-pauses when offscreen or tab hidden.
 */
export class KineticSceneManager {
  private readonly container: HTMLElement;
  private readonly scrollProgressRef: { current: number };
  private readonly renderer: THREE.WebGLRenderer;
  private readonly postScene: THREE.Scene;
  private readonly postCamera: THREE.OrthographicCamera;
  private readonly quadGeo: THREE.PlaneGeometry;
  private readonly quadMat: THREE.ShaderMaterial;
  private readonly emblemScene: EmblemMaskScene;
  private readonly glyphAtlas: THREE.CanvasTexture;
  private readonly codeTex: THREE.DataTexture;
  private readonly brandTex: THREE.DataTexture;
  private readonly easterTex: THREE.DataTexture;

  private easterActive = false;
  private easterAge = 0;
  private easterDuration = 5.2;
  private easterCooldown = 2.0; // First playful phrase glides across after ~2s
  private easterRow = 8;
  private easterPhraseIdx = 0;
  private easterDir = 1;
  private easterStartCol = -20;
  private easterEndCol = 100;

  private readonly resizeObserver: ResizeObserver;
  private readonly intersectionObserver: IntersectionObserver;
  private readonly reducedMotionQuery: MediaQueryList;

  private rafId: number | null = null;
  private isVisible = true;
  private isDocumentHidden = false;
  private isPaused = false;
  private isContextLost = false;
  private isDisposed = false;
  private reducedMotion = false;

  private readonly minFrameInterval: number;
  private frameAccumulator = 0;
  private lastTimestamp = 0;
  private elapsed = 0;
  private pointerX = 0.5;
  private pointerY = 0.5;
  private targetPointerX = 0.5;
  private targetPointerY = 0.5;
  private smoothScrollExit = 0;
  private rectLeft = 0;
  private rectTop = 0;
  private rectWidth = 1;
  private rectHeight = 1;
  private rectDirty = true;

  constructor(options: KineticSceneOptions) {
    this.container = options.container;
    this.scrollProgressRef = options.scrollProgressRef ?? { current: 0 };

    const tier = hardwareGovernor.getTier();
    const dpr = hardwareGovernor.getRecommendedPixelRatio();
    const powerPreference = hardwareGovernor.getPowerPreference() as WebGLPowerPreference;
    // Cap ECO tier at ~30fps to preserve thermal/battery headroom; ULTRA/BALANCED run native 60-144Hz
    this.minFrameInterval = tier === DeviceTier.ECO ? 1 / 30 : 0;
    const fboSize = tier === DeviceTier.ULTRA ? 256 : tier === DeviceTier.BALANCED ? 192 : 128;

    this.renderer = new THREE.WebGLRenderer({
      antialias: false, // Post-quad ASCII shader handles crisp glyph sampling
      alpha: false,
      powerPreference,
      stencil: false,
    });
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setClearColor(0x131417, 1);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    // Offscreen 3D FBO sculpture scaled by HardwareGovernor tier
    this.emblemScene = new EmblemMaskScene(fboSize);

    // Pre-baked monospace glyph atlas & data textures
    this.glyphAtlas = createGlyphAtlasTexture();
    this.codeTex = createCodeStreamDataTexture();
    this.brandTex = createBrandCharsetTexture();
    this.easterTex = createEasterPhrasesTexture();

    // Re-bake atlas once JetBrains Mono finishes async webfont load
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (this.isDisposed) return;
        const canvas = this.glyphAtlas.image as HTMLCanvasElement | undefined;
        if (canvas) {
          drawGlyphAtlas(canvas);
          this.glyphAtlas.needsUpdate = true;
          if (this.reducedMotion || this.isPaused) {
            this.renderSingleFrame(0);
          }
        }
      });
    }

    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = this.reducedMotionQuery.matches;

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.quadMat = new THREE.ShaderMaterial({
      vertexShader: KINETIC_ASCII_VERTEX_SHADER,
      fragmentShader: KINETIC_ASCII_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uGlyphAtlas: { value: this.glyphAtlas },
        uCodeTex: { value: this.codeTex },
        uBrandTex: { value: this.brandTex },
        uMaskTex: { value: this.emblemScene.renderTarget.texture },
        uEasterTex: { value: this.easterTex },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uGridSize: { value: new THREE.Vector2(96, 48) },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uTime: { value: 0 },
        uReducedMotion: { value: this.reducedMotion ? 1 : 0 },
        uScrollExit: { value: 0 },
        uBrandLen: { value: BRAND_CHARSET.length },
        uCodeRows: { value: CODE_TEX_HEIGHT },
        uCodeCols: { value: CODE_TEX_WIDTH },
        uMaskScale: { value: options.maskScale ?? 0.64 },
        uMaskCenter: { value: new THREE.Vector2(0.73, 0.52) },
        uEasterRect: { value: new THREE.Vector4(-50, 0, 0, 0) },
        uEasterMeta: { value: new THREE.Vector2(EASTER_TEX_WIDTH, EASTER_TEX_HEIGHT) },
        uEasterAlpha: { value: 0 },
      },
    });

    const quadMesh = new THREE.Mesh(this.quadGeo, this.quadMat);
    this.postScene.add(quadMesh);

    this.handleResize();

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(this.container);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        this.isVisible = entry ? entry.isIntersecting : true;
        this.syncLoopState();
      },
      { threshold: 0.01 }
    );
    this.intersectionObserver.observe(this.container);

    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('scroll', this.handleScroll, { passive: true });
    this.reducedMotionQuery.addEventListener('change', this.handleReducedMotionChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
      false
    );

    // Render initial frame immediately (important for reduced-motion static state)
    this.renderSingleFrame(0.016);
    this.syncLoopState();
  }

  private readonly handleResize = (): void => {
    if (this.isDisposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height, false);

    // Larger, tighter-packed monospace cells for crisp editorial density
    const cellW = width < 640 ? 11.0 : 12.5;
    const cellH = width < 640 ? 14.5 : 16.5;
    const cols = Math.max(36, Math.round(width / cellW));
    const rows = Math.max(24, Math.round(height / cellH));

    this.quadMat.uniforms.uResolution.value.set(width, height);
    this.quadMat.uniforms.uGridSize.value.set(cols, rows);

    // Golden Ratio (Fibonacci 61.8 / 38.2) focal placement: zero collision with Hero typography
    if (width >= 1024) {
      this.quadMat.uniforms.uMaskCenter.value.set(0.75, 0.50);
      this.quadMat.uniforms.uMaskScale.value = 0.78;
    } else {
      this.quadMat.uniforms.uMaskCenter.value.set(0.50, 0.75);
      this.quadMat.uniforms.uMaskScale.value = 0.52;
    }

    this.updateCachedRect();
  };

  private updateCachedRect(): void {
    const rect = this.container.getBoundingClientRect();
    this.rectLeft = rect.left;
    this.rectTop = rect.top;
    this.rectWidth = rect.width;
    this.rectHeight = rect.height;
    this.rectDirty = false;
  }

  private readonly handleScroll = (): void => {
    this.rectDirty = true;
  };

  private readonly handleVisibilityChange = (): void => {
    this.isDocumentHidden = document.hidden;
    this.syncLoopState();
  };

  private readonly handlePointerMove = (e: PointerEvent): void => {
    if (this.isPaused || !this.isVisible) return;
    if (this.rectDirty) {
      this.updateCachedRect();
    }
    if (this.rectWidth <= 0 || this.rectHeight <= 0) return;
    this.targetPointerX = THREE.MathUtils.clamp((e.clientX - this.rectLeft) / this.rectWidth, 0, 1);
    this.targetPointerY = THREE.MathUtils.clamp(
      1 - (e.clientY - this.rectTop) / this.rectHeight,
      0,
      1
    );
  };

  private readonly handleReducedMotionChange = (e: MediaQueryListEvent): void => {
    this.reducedMotion = e.matches;
    this.quadMat.uniforms.uReducedMotion.value = this.reducedMotion ? 1 : 0;
    this.renderSingleFrame(0.016);
    this.syncLoopState();
  };

  private readonly handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.isContextLost = true;
    this.stopLoop();
  };

  private readonly handleContextRestored = (): void => {
    this.isContextLost = false;
    this.syncLoopState();
  };

  public setPaused(paused: boolean): void {
    if (this.isPaused === paused) return;
    this.isPaused = paused;
    this.syncLoopState();
  }

  private syncLoopState(): void {
    const shouldRun =
      !this.isDisposed &&
      !this.isContextLost &&
      !this.isDocumentHidden &&
      !this.isPaused &&
      this.isVisible &&
      !this.reducedMotion;

    if (shouldRun && this.rafId === null) {
      this.lastTimestamp = performance.now();
      this.frameAccumulator = 0;
      this.rafId = requestAnimationFrame(this.tick);
    } else if (!shouldRun && this.rafId !== null) {
      this.stopLoop();
    }
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private readonly tick = (now: number): void => {
    if (this.isDisposed) return;
    const rawDt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
    this.lastTimestamp = now;

    if (this.minFrameInterval > 0) {
      this.frameAccumulator += rawDt;
      if (this.frameAccumulator < this.minFrameInterval) {
        this.rafId = requestAnimationFrame(this.tick);
        return;
      }
      const stepDt = Math.min(this.frameAccumulator, 0.067);
      this.frameAccumulator = 0;
      this.elapsed += stepDt;
      this.renderSingleFrame(stepDt);
    } else {
      this.elapsed += rawDt;
      this.renderSingleFrame(rawDt);
    }

    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderSingleFrame(dt: number): void {
    const damp = 1 - Math.exp(-8.0 * dt);
    this.pointerX = THREE.MathUtils.lerp(this.pointerX, this.targetPointerX, damp);
    this.pointerY = THREE.MathUtils.lerp(this.pointerY, this.targetPointerY, damp);
    const targetScrollExit = THREE.MathUtils.clamp(this.scrollProgressRef.current * 6.5, 0, 1);
    this.smoothScrollExit = THREE.MathUtils.lerp(this.smoothScrollExit, targetScrollExit, damp);

    this.emblemScene.update(
      dt,
      this.elapsed,
      this.pointerX,
      this.pointerY,
      this.smoothScrollExit,
      this.reducedMotion
    );
    this.emblemScene.render(this.renderer);

    this.quadMat.uniforms.uTime.value = this.elapsed;
    this.quadMat.uniforms.uPointer.value.set(this.pointerX, this.pointerY);
    this.quadMat.uniforms.uScrollExit.value = this.smoothScrollExit;

    // Update occasional funny Easter-egg phrase gliding across a random row
    if (!this.reducedMotion) {
      if (!this.easterActive) {
        this.easterCooldown -= dt;
        if (this.easterCooldown <= 0) {
          const grid = this.quadMat.uniforms.uGridSize.value as THREE.Vector2;
          const cols = Math.max(36, Math.round(grid.x));
          const rows = Math.max(24, Math.round(grid.y));
          this.easterPhraseIdx = Math.floor(Math.random() * EASTER_PHRASES.length);
          const phraseLen = EASTER_PHRASES[this.easterPhraseIdx].length;
          // Pick a random row across upper/lower/side bands
          this.easterRow = 2 + Math.floor(Math.random() * Math.max(4, rows - 5));
          this.easterDir = Math.random() < 0.5 ? 1 : -1;
          this.easterStartCol = this.easterDir === 1 ? -phraseLen : cols + 2;
          this.easterEndCol = this.easterDir === 1 ? cols + 2 : -phraseLen;
          this.easterDuration = 4.6 + Math.random() * 1.8;
          this.easterAge = 0;
          this.easterActive = true;
        }
        this.quadMat.uniforms.uEasterAlpha.value = 0;
      } else {
        this.easterAge += dt;
        const progress = Math.min(1, this.easterAge / this.easterDuration);
        const col = THREE.MathUtils.lerp(this.easterStartCol, this.easterEndCol, progress);
        const phraseLen = EASTER_PHRASES[this.easterPhraseIdx].length;
        // Soft fade in/out envelope
        const env = Math.sin(progress * Math.PI);
        this.quadMat.uniforms.uEasterRect.value.set(
          col,
          this.easterRow,
          this.easterPhraseIdx,
          phraseLen
        );
        this.quadMat.uniforms.uEasterAlpha.value = Math.min(1, env * 1.6);

        if (progress >= 1) {
          this.easterActive = false;
          this.easterCooldown = 4.2 + Math.random() * 4.2;
          this.quadMat.uniforms.uEasterAlpha.value = 0;
        }
      }
    } else {
      this.quadMat.uniforms.uEasterAlpha.value = 0;
    }

    this.renderer.render(this.postScene, this.postCamera);
  }

  public dispose(): void {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.stopLoop();

    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('scroll', this.handleScroll);
    this.reducedMotionQuery.removeEventListener('change', this.handleReducedMotionChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    this.emblemScene.dispose();
    this.quadGeo.dispose();
    this.quadMat.dispose();
    this.glyphAtlas.dispose();
    this.codeTex.dispose();
    this.brandTex.dispose();
    this.easterTex.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
