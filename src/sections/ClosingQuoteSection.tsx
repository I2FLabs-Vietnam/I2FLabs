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

interface ClosingQuoteSectionProps {
  onBackToTop: () => void;
}

export default function ClosingQuoteSection({ onBackToTop }: ClosingQuoteSectionProps) {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const quoteRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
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
      mm.add('(prefers-reduced-motion: no-preference)', () => {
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

  // Tightly-packed micro-square grid with fluid 60-120fps diagonal wave & cursor spotlight
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = prefersReducedQuery.matches;
    let isVisible = false;
    let isDocHidden = document.hidden;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    const step = 10; // 8px square + 2px hairline gap
    const boxSize = 8;
    const spotlightRadius = 210;
    const spotlightRadiusSq = spotlightRadius * spotlightRadius;
    const crumbleRadius = 132;
    const crumbleRadiusSq = crumbleRadius * crumbleRadius;

    let rowEdgeFade = new Float32Array(0);
    let rowDiag = new Float32Array(0);
    let colDiag = new Float32Array(0);
    let cellFall = new Float32Array(0);
    let cellVel = new Float32Array(0);
    let cellWait = new Float32Array(0);
    let cellSeed = new Float32Array(0);
    const bucketCounts = new Int32Array(QUOTE_ALPHA_BUCKETS);
    // Stride 3 per cell: [x, y, size]
    let bucketCoords: Int16Array[] = Array.from({ length: QUOTE_ALPHA_BUCKETS }, () => new Int16Array(0));

    const hashCell = (r: number, c: number): number => {
      const h = Math.sin(r * 127.1 + c * 311.7) * 43758.5453123;
      return h - Math.floor(h);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / step);
      rows = Math.ceil(height / step);

      rowEdgeFade = new Float32Array(rows);
      rowDiag = new Float32Array(rows);
      for (let r = 0; r < rows; r++) {
        const ny = (r * step + boxSize * 0.5) / height;
        const fade = Math.min(1, ny * 4.2) * Math.min(1, (1 - ny) * 3.6);
        rowEdgeFade[r] = fade > 0.02 ? fade : 0;
        rowDiag[r] = ny * 0.65;
      }

      colDiag = new Float32Array(cols);
      for (let c = 0; c < cols; c++) {
        const nx = (c * step + boxSize * 0.5) / width;
        colDiag[c] = nx * 0.9;
      }

      const maxCells = rows * cols;
      if (cellSeed.length !== maxCells) {
        cellFall = new Float32Array(maxCells);
        cellVel = new Float32Array(maxCells);
        cellWait = new Float32Array(maxCells);
        cellSeed = new Float32Array(maxCells);
        for (let r = 0; r < rows; r++) {
          const rowBase = r * cols;
          for (let c = 0; c < cols; c++) {
            cellSeed[rowBase + c] = hashCell(r, c);
          }
        }
      }

      const needed = maxCells * 3;
      if (bucketCoords[0].length < needed) {
        bucketCoords = Array.from({ length: QUOTE_ALPHA_BUCKETS }, () => new Int16Array(needed));
      }
    };

    const drawFrame = (dt: number) => {
      if (width <= 0 || height <= 0) return;

      // Responsive pointer tracking for crisp fracture trail + smooth intensity decay
      const posDamp = 1 - Math.exp(-20 * dt);
      const fadeDamp = 1 - Math.exp(-8.5 * dt);
      const p = pointerRef.current;
      p.x += (p.targetX - p.x) * posDamp;
      p.y += (p.targetY - p.y) * posDamp;
      p.intensity += (p.targetIntensity - p.intensity) * fadeDamp;

      ctx.clearRect(0, 0, width, height);
      bucketCounts.fill(0);

      const hasPointer = p.intensity > 0.005 && !reducedMotion;
      const canCrumble = p.targetIntensity > 0.5 && p.intensity > 0.12 && !reducedMotion;
      const px = p.x * width;
      const py = p.y * height;
      const phaseShift = elapsed * 0.95;
      const velDecay = Math.exp(-10 * dt);

      for (let r = 0; r < rows; r++) {
        const edgeFade = rowEdgeFade[r];
        if (edgeFade === 0) continue;

        const y = r * step;
        const dy = y + boxSize * 0.5 - py;
        const dySq = dy * dy;
        const rowCheckSpot = hasPointer && dySq < spotlightRadiusSq;
        const rowCheckCrumble = canCrumble && dySq < crumbleRadiusSq;
        const diagRow = rowDiag[r];
        const rowBase = r * cols;

        for (let c = 0; c < cols; c++) {
          const x = c * step;
          const idx = rowBase + c;
          const seed = cellSeed[idx];
          const diag = colDiag[c] + diagRow;
          const wave = Math.pow(0.5 + 0.5 * Math.sin(diag * 6.4 - phaseShift), 2.2);

          let pointerGlow = 0;
          let inCrumbleZone = false;

          if (rowCheckSpot) {
            const dx = x + boxSize * 0.5 - px;
            const distSq = dx * dx + dySq;
            if (distSq < spotlightRadiusSq) {
              const dist = Math.sqrt(distSq);
              pointerGlow = (1 - dist / spotlightRadius) * p.intensity;

              if (rowCheckCrumble && distSq < crumbleRadiusSq) {
                const proximity = 1 - dist / crumbleRadius;
                if (proximity * 1.15 - seed * 0.24 > 0.08) {
                  inCrumbleZone = true;
                  cellVel[idx] = Math.min(4.6, cellVel[idx] + (6.8 + proximity * 9.2) * dt);
                  cellFall[idx] = Math.min(1, cellFall[idx] + cellVel[idx] * dt);
                  cellWait[idx] = 0.24 + seed * 0.36;
                }
              }
            }
          }

          if (!inCrumbleZone) {
            if (cellWait[idx] > 0) {
              cellWait[idx] = Math.max(0, cellWait[idx] - dt);
            } else if (cellFall[idx] > 0) {
              cellFall[idx] = Math.max(0, cellFall[idx] - (1.28 + seed * 0.62) * dt);
              cellVel[idx] *= velDecay;
            }
          }

          const fall = cellFall[idx];
          if (fall >= 0.985) continue;

          let drawX = x;
          let drawY = y;
          let drawSize = boxSize;
          let fractureEdgeBoost = 0;
          let fallAlphaFactor = 1;

          if (fall > 0.002) {
            const easeFall = fall * fall;
            const dropY = easeFall * (34 + seed * 22);
            const driftX = easeFall * (seed - 0.5) * 16;
            const scale = Math.max(0.15, 1 - fall * 0.85);
            drawSize = Math.max(1, Math.round(boxSize * scale));
            const halfOffset = (boxSize - drawSize) * 0.5;
            drawX = Math.round(x + driftX + halfOffset);
            drawY = Math.round(y + dropY + halfOffset);
            // Highlight squares right at the crumbling rim before fading away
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

    const tickLoop = (now: number) => {
      if (!isVisible || isDocHidden || reducedMotion) {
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
      const shouldRun = isVisible && !isDocHidden && !reducedMotion;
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
      { threshold: 0.02 }
    );
    intersectionObserver.observe(section);

    const onVisibility = () => {
      isDocHidden = document.hidden;
      syncLoop();
    };
    const onReducedChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      drawFrame(0.016);
      syncLoop();
    };

    document.addEventListener('visibilitychange', onVisibility);
    prefersReducedQuery.addEventListener('change', onReducedChange);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      prefersReducedQuery.removeEventListener('change', onReducedChange);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerRef.current.targetX = (e.clientX - rect.left) / rect.width;
    pointerRef.current.targetY = (e.clientY - rect.top) / rect.height;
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
      {/* Tight Micro-Square Wave Grid Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Diagonal Staggered Quote Stage */}
      <div
        ref={quoteRef}
        data-convex
        className="relative z-10 max-w-[1160px] mx-auto px-6 sm:px-10 py-36 sm:py-48 lg:py-56 will-change-transform"
      >
        <blockquote className="flex flex-col">
          <div className="closing-quote-left self-start max-w-4xl">
            <span
              aria-hidden="true"
              className="block font-display text-6xl sm:text-7xl leading-[0.6] text-ink-primary/[0.08] select-none mb-4"
            >
              &ldquo;
            </span>
            <p className="font-display text-3xl sm:text-5xl lg:text-[58px] xl:text-[66px] font-normal tracking-[-0.035em] leading-[1.08] text-ink-primary/80">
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

          <p className="closing-quote-right self-end text-right mt-3 sm:mt-5 lg:mt-6 max-w-4xl font-display text-3xl sm:text-5xl lg:text-[58px] xl:text-[66px] font-normal tracking-[-0.035em] leading-[1.08] text-ink-primary">
            {t('closingQuote.punch')}
          </p>
        </blockquote>

        {/* Brand Sign-off: Clean Text Only */}
        <div className="closing-quote-sign mt-10 sm:mt-14 flex justify-end">
          <span className="font-display text-sm sm:text-[15px] tracking-[0.02em] text-ink-secondary">
            <span className="font-medium text-ink-primary">I2FLabs</span>{' '}
            <span className="font-light text-ink-secondary">
              Viet Nam - Innovation To Future
            </span>
          </span>
        </div>
      </div>

      {/* Minimal 1-Line Human Footer */}
      <footer className="relative z-10 border-t border-hairline">
        <div className="max-w-[1200px] mx-auto px-6 sm:px-10 pt-8 pb-20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-muted">
          <p>
            &copy; {new Date().getFullYear()} {t('footer.copyright')}
          </p>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onBackToTop}
              className="hover:text-ink-primary transition-colors inline-flex items-center gap-1"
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
