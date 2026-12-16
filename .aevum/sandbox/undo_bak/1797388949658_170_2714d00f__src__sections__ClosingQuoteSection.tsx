import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUp } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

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

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / step);
      rows = Math.ceil(height / step);
    };

    const drawFrame = (dt: number) => {
      if (width <= 0 || height <= 0) return;

      // Exponential pointer damping for smooth cursor spotlight
      const damp = 1 - Math.exp(-7.5 * dt);
      const p = pointerRef.current;
      p.x += (p.targetX - p.x) * damp;
      p.y += (p.targetY - p.y) * damp;
      p.intensity += (p.targetIntensity - p.intensity) * damp;

      ctx.clearRect(0, 0, width, height);

      const px = p.x * width;
      const py = p.y * height;

      for (let r = 0; r < rows; r++) {
        const y = r * step;
        const ny = (y + boxSize * 0.5) / height;
        // Soft top & bottom fade into surrounding surfaces
        const edgeFade = Math.min(1, ny * 4.2) * Math.min(1, (1 - ny) * 3.6);
        if (edgeFade <= 0.02) continue;

        for (let c = 0; c < cols; c++) {
          const x = c * step;
          const nx = (x + boxSize * 0.5) / width;

          // Smooth diagonal wave aligned with the staggered quote
          const diag = nx * 0.9 + ny * 0.65;
          const wave = Math.pow(0.5 + 0.5 * Math.sin(diag * 6.4 - elapsed * 0.95), 2.2);

          let pointerGlow = 0;
          if (p.intensity > 0.005 && !reducedMotion) {
            const dx = x + boxSize * 0.5 - px;
            const dy = y + boxSize * 0.5 - py;
            const dist = Math.sqrt(dx * dx + dy * dy);
            pointerGlow = Math.max(0, 1 - dist / 210) * p.intensity;
          }

          const alpha = (0.014 + wave * 0.048 + pointerGlow * 0.13) * edgeFade;
          if (alpha < 0.01) continue;

          ctx.fillStyle = `rgba(220, 225, 235, ${alpha.toFixed(3)})`;
          ctx.fillRect(x, y, boxSize, boxSize);
        }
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
        className="relative z-10 max-w-[1160px] mx-auto px-6 sm:px-10 py-36 sm:py-48 lg:py-56"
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
            <span className="font-light text-ink-secondary">Vietnam</span>
          </span>
        </div>
      </div>

      {/* Minimal 1-Line Human Footer */}
      <footer className="relative z-10 border-t border-hairline">
        <div className="max-w-[1200px] mx-auto px-6 sm:px-10 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ink-muted">
          <p>
            &copy; {new Date().getFullYear()} {t('footer.copyright')}
          </p>

          <div className="flex items-center gap-6">
            <a
              href="https://github.com/hainguyen011"
              target="_blank"
              rel="noreferrer"
              className="hover:text-ink-primary transition-colors"
            >
              GitHub
            </a>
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
