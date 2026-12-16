import * as THREE from 'three';

interface TextSlideSpec {
  lines: string[];
  fontSize: number;
  lineHeight: number;
}

const TEXT_SLIDES: TextSlideSpec[] = [
  { lines: ['VIET', 'NAM'], fontSize: 168, lineHeight: 166 },
  { lines: ['NO', 'SLIDES'], fontSize: 144, lineHeight: 150 },
  { lines: ['BREAK', 'LIMITS'], fontSize: 138, lineHeight: 148 },
  { lines: ['COFFEE', 'TO', 'CODE'], fontSize: 122, lineHeight: 128 },
  { lines: ['SHIP', 'REAL'], fontSize: 158, lineHeight: 160 },
];

const HOLD_DURATION = 3.2; // seconds holding each shape
const MORPH_DURATION = 0.85; // seconds morphing between shapes
const CYCLE_STEP = HOLD_DURATION + MORPH_DURATION;

const MORPH_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MORPH_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uMix;

  void main() {
    float bell = sin(uMix * 3.14159265);
    float wave = sin(vUv.y * 26.0 + uMix * 14.0) * bell * 0.042;
    vec2 uvA = vec2(vUv.x + wave, vUv.y);
    vec2 uvB = vec2(vUv.x - wave, vUv.y);

    float lumA = texture2D(uTexA, uvA).r;
    float lumB = texture2D(uTexB, uvB).r;

    // Smoothly dissolve & reform between shapes
    float lum = mix(lumA, lumB, uMix);
    gl_FragColor = vec4(lum, lum, lum, 1.0);
  }
`;

function drawTextSlideCanvas(canvas: HTMLCanvasElement, spec: TextSlideSpec): void {
  const size = 512;
  if (canvas.width !== size) canvas.width = size;
  if (canvas.height !== size) canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${spec.fontSize}px "Space Grotesk", Inter, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const totalH = (spec.lines.length - 1) * spec.lineHeight;
  const startY = size * 0.5 - totalH * 0.5;

  for (let i = 0; i < spec.lines.length; i++) {
    ctx.fillText(spec.lines[i], size * 0.5, startY + i * spec.lineHeight);
  }
}

/**
 * Offscreen 3D Kinetic Mask Scene rendered into a WebGLRenderTarget.
 * Smoothly morphs the iconic I2F logo through bold, witty lab statements:
 * I2F -> VIET NAM -> NO SLIDES -> BREAK LIMITS -> COFFEE TO CODE -> SHIP REAL.
 * Zero per-frame heap allocations.
 */
export class EmblemMaskScene {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderTarget: THREE.WebGLRenderTarget;

  private readonly rootGroup: THREE.Group;
  private readonly planeGeo: THREE.PlaneGeometry;
  private readonly morphMat: THREE.ShaderMaterial;
  private readonly slideTextures: THREE.Texture[] = [];
  private readonly textCanvases: Array<{ canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; spec: TextSlideSpec }> = [];

  private currentTiltX = 0;
  private currentTiltY = 0;
  private disposed = false;

  constructor(resolution = 256) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000000);

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
    this.camera.position.set(0, 0, 4.6);

    this.renderTarget = new THREE.WebGLRenderTarget(resolution, resolution, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: false,
    });

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    // Slide 0: Official I2F Logo Mark
    const loader = new THREE.TextureLoader();
    const logoTex = loader.load('/i2flabs-logo-mark.png');
    logoTex.minFilter = THREE.LinearFilter;
    logoTex.magFilter = THREE.LinearFilter;
    logoTex.generateMipmaps = false;
    this.slideTextures.push(logoTex);

    // Slides 1..N: Bold kinetic lab statements
    for (const spec of TEXT_SLIDES) {
      const canvas = document.createElement('canvas');
      drawTextSlideCanvas(canvas, spec);
      const tex = new THREE.CanvasTexture(canvas);
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      this.slideTextures.push(tex);
      this.textCanvases.push({ canvas, tex, spec });
    }

    // Re-bake text slides once Space Grotesk webfont finishes loading
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (this.disposed) return;
        for (const entry of this.textCanvases) {
          drawTextSlideCanvas(entry.canvas, entry.spec);
          entry.tex.needsUpdate = true;
        }
      });
    }

    this.planeGeo = new THREE.PlaneGeometry(2.75, 2.75);
    this.morphMat = new THREE.ShaderMaterial({
      vertexShader: MORPH_VERT,
      fragmentShader: MORPH_FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        uTexA: { value: this.slideTextures[0] },
        uTexB: { value: this.slideTextures[1] ?? this.slideTextures[0] },
        uMix: { value: 0 },
      },
    });

    const morphPlane = new THREE.Mesh(this.planeGeo, this.morphMat);
    this.rootGroup.add(morphPlane);
  }

  public update(
    dt: number,
    elapsed: number,
    pointerX: number,
    pointerY: number,
    scrollProgress: number,
    reducedMotion: boolean
  ): void {
    if (reducedMotion) {
      this.morphMat.uniforms.uTexA.value = this.slideTextures[0];
      this.morphMat.uniforms.uTexB.value = this.slideTextures[0];
      this.morphMat.uniforms.uMix.value = 0;
      this.rootGroup.rotation.set(0, 0, 0);
      this.rootGroup.position.set(0, 0.08, 0);
      return;
    }

    const totalSlides = this.slideTextures.length;
    const totalCycle = totalSlides * CYCLE_STEP;
    const cycleTime = elapsed % totalCycle;
    const slideIdx = Math.floor(cycleTime / CYCLE_STEP);
    const localTime = cycleTime - slideIdx * CYCLE_STEP;
    const nextIdx = (slideIdx + 1) % totalSlides;

    let mix = 0;
    if (localTime > HOLD_DURATION) {
      const raw = Math.min(1, (localTime - HOLD_DURATION) / MORPH_DURATION);
      // C2-continuous quintic smootherstep for silky morph entry and settle
      mix = raw * raw * raw * (raw * (raw * 6 - 15) + 10);
    }

    this.morphMat.uniforms.uTexA.value = this.slideTextures[slideIdx];
    this.morphMat.uniforms.uTexB.value = this.slideTextures[nextIdx];
    this.morphMat.uniforms.uMix.value = mix;

    const dampFactor = 1 - Math.exp(-5.5 * dt);
    const targetTiltY = (pointerX - 0.5) * 0.4;
    const targetTiltX = -(pointerY - 0.5) * 0.25;

    this.currentTiltX = THREE.MathUtils.lerp(this.currentTiltX, targetTiltX, dampFactor);
    this.currentTiltY = THREE.MathUtils.lerp(this.currentTiltY, targetTiltY, dampFactor);

    // Subtle 3D flourish twist during morph transitions
    const morphTwist = Math.sin(mix * Math.PI) * 0.34;
    this.rootGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.1 + this.currentTiltY + morphTwist;
    this.rootGroup.rotation.x = Math.cos(elapsed * 0.35) * 0.05 + this.currentTiltX;
    this.rootGroup.position.y = 0.06 + Math.sin(elapsed * 0.7) * 0.035;
    this.rootGroup.position.z = -scrollProgress * 1.05;
  }

  public render(renderer: THREE.WebGLRenderer): void {
    renderer.setRenderTarget(this.renderTarget);
    renderer.render(this.scene, this.camera);
    renderer.setRenderTarget(null);
  }

  public dispose(): void {
    this.disposed = true;
    this.planeGeo.dispose();
    this.morphMat.dispose();
    for (const tex of this.slideTextures) {
      tex.dispose();
    }
    this.renderTarget.dispose();
  }
}
