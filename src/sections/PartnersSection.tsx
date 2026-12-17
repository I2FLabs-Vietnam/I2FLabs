import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { partnerLogos } from '../data/partnersData';

const REPEAT_GROUPS = 3;
const BASE_SPEED_PX = 46;
const HALF_SET = Array.from({ length: REPEAT_GROUPS }, () => partnerLogos).flat();

export default function PartnersSection() {
  const { t } = useTranslation();
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const halfRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const iconRefs = useRef<(HTMLImageElement | null)[]>([]);
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const isHoveredRef = useRef(false);
  const measureRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const half = halfRef.current;
    if (!viewport || !track || !half) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileQuery = window.matchMedia('(max-width: 767px), (hover: none) and (pointer: coarse)');
    let prefersReducedMotion = reducedMotionQuery.matches;
    let isMobile = mobileQuery.matches;
    let isVisible = false;
    let isDocHidden = document.hidden;
    let disposed = false;
    let loopWidth = 1;
    let viewportWidth = 1;
    let itemCenters: number[] = [];
    const totalItems = HALF_SET.length * 2;
    const wasInView = new Uint8Array(totalItems);

    const measure = () => {
      // getComputedStyle width preserves fractional px without ancestor scale() distortion
      const computedW = parseFloat(getComputedStyle(half).width);
      loopWidth = Number.isFinite(computedW) && computedW > 0 ? computedW : half.offsetWidth || 1;
      viewportWidth = viewport.clientWidth || 1;
      const baseCenters = HALF_SET.map((_, idx) => {
        const el = itemRefs.current[idx];
        return el ? el.offsetLeft + el.offsetWidth * 0.5 : 0;
      });
      itemCenters = [...baseCenters, ...baseCenters.map((c) => c + loopWidth)];
    };
    measureRef.current = measure;

    let x = 0;
    let currentSpeed = BASE_SPEED_PX;
    let rafId: number | null = null;
    let lastTime = performance.now();

    const applyTransforms = () => {
      const midX = viewportWidth * 0.5;
      const influenceRadius = Math.max(180, viewportWidth * 0.44);
      const cullMargin = 160;

      for (let i = 0; i < itemCenters.length; i++) {
        const itemEl = itemRefs.current[i];
        const iconEl = iconRefs.current[i];
        const labelEl = labelRefs.current[i];
        if (!itemEl || !iconEl || !labelEl) continue;

        const visualX = itemCenters[i] + x;
        const inView = visualX >= -cullMargin && visualX <= viewportWidth + cullMargin;

        if (!inView) {
          if (wasInView[i] === 1) {
            wasInView[i] = 0;
            itemEl.style.transform = '';
            iconEl.style.transform = '';
            iconEl.style.opacity = '0.5';
            labelEl.style.transform = '';
            labelEl.style.opacity = '0.5';
          }
          continue;
        }
        wasInView[i] = 1;

        const signedNorm = Math.max(-1, Math.min(1, (visualX - midX) / influenceRadius));
        const absNorm = Math.abs(signedNorm);
        const bell = 0.5 * (1 + Math.cos(Math.PI * absNorm));

        const flatMode = prefersReducedMotion || isMobile;
        const zPx = flatMode ? 0 : (bell - 0.35) * 64;
        const rotY = flatMode ? 0 : signedNorm * 24;
        // Subtle cylindrical arc convergence toward edges so 3D wrap reads naturally
        const arcX = flatMode ? 0 : -signedNorm * (1 - bell) * 8;
        const iconScale = flatMode ? 1 : 1 + bell * 0.38;
        const labelScale = flatMode ? 1 : 1 + bell * 0.06;
        const iconShiftX = flatMode ? 0 : -bell * 2.5;
        const labelShiftX = flatMode ? 0 : bell * 2.5;
        const opacity = flatMode ? 0.82 : 0.5 + bell * 0.5;

        itemEl.style.transform = flatMode
          ? ''
          : `perspective(820px) translate3d(${arcX.toFixed(2)}px, 0, ${zPx.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg)`;
        iconEl.style.transform = flatMode ? '' : `translate3d(${iconShiftX.toFixed(2)}px, 0, 0) scale(${iconScale.toFixed(3)})`;
        iconEl.style.opacity = opacity.toFixed(3);
        labelEl.style.transform = flatMode ? '' : `translate3d(${labelShiftX.toFixed(2)}px, 0, 0) scale(${labelScale.toFixed(3)})`;
        labelEl.style.opacity = opacity.toFixed(3);
      }
    };

    const ro = new ResizeObserver(() => {
      measure();
      if (!isVisible || prefersReducedMotion) applyTransforms();
    });
    ro.observe(viewport);
    ro.observe(half);

    const updateFrame = (now: number) => {
      if (!isVisible || isDocHidden || prefersReducedMotion) {
        rafId = null;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const targetSpeed = isHoveredRef.current ? BASE_SPEED_PX * 0.22 : BASE_SPEED_PX;
      currentSpeed += (targetSpeed - currentSpeed) * (1 - Math.exp(-5.5 * dt));
      x -= currentSpeed * dt;
      if (loopWidth > 0 && x <= -loopWidth) {
        x += loopWidth;
      }
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;

      applyTransforms();
      rafId = requestAnimationFrame(updateFrame);
    };

    const syncLoop = () => {
      const shouldRun = isVisible && !isDocHidden && !prefersReducedMotion;
      if (shouldRun && rafId === null) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(updateFrame);
      } else if (!shouldRun && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    measure();
    applyTransforms();

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = !!entries[0]?.isIntersecting;
        syncLoop();
      },
      { rootMargin: '120px 0px', threshold: 0.01 }
    );
    io.observe(viewport);

    const onVisibility = () => {
      isDocHidden = document.hidden;
      syncLoop();
    };
    const onReducedChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      applyTransforms();
      syncLoop();
    };
    const onMobileChange = (e: MediaQueryListEvent) => {
      isMobile = e.matches;
      applyTransforms();
    };

    document.addEventListener('visibilitychange', onVisibility);
    reducedMotionQuery.addEventListener('change', onReducedChange);
    mobileQuery.addEventListener('change', onMobileChange);
    document.fonts?.ready?.then(() => {
      if (disposed) return;
      measure();
      applyTransforms();
    });

    return () => {
      disposed = true;
      measureRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      reducedMotionQuery.removeEventListener('change', onReducedChange);
      mobileQuery.removeEventListener('change', onMobileChange);
    };
  }, []);

  return (
    <section id="partners" className="bg-canvas border-b border-hairline py-7 sm:py-12">
      <div className="reveal-block">
        <div
          data-convex
          className="max-w-[1200px] mx-auto px-4 sm:px-10 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 md:will-change-transform"
        >
        <p className="text-xs sm:text-sm font-medium text-ink-muted shrink-0">{t('partners.label')}</p>

        <div
          ref={viewportRef}
          onMouseEnter={() => {
            isHoveredRef.current = true;
          }}
          onMouseLeave={() => {
            isHoveredRef.current = false;
          }}
          className="relative flex-1 min-w-0 overflow-hidden py-2 sm:py-5"
          style={{
            maskImage:
              'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)',
          }}
        >
          <div ref={trackRef} className="flex items-center w-max will-change-transform">
            {[false, true].map((isClone) => (
              <div
                key={isClone ? 'clone' : 'primary'}
                ref={isClone ? undefined : halfRef}
                aria-hidden={isClone || undefined}
                className="relative flex items-center shrink-0"
              >
                {HALF_SET.map((partner, idx) => {
                  const refIdx = (isClone ? HALF_SET.length : 0) + idx;
                  return (
                    <div
                      key={`${isClone ? 'b' : 'a'}-${partner.id}-${idx}`}
                      ref={(el) => {
                        itemRefs.current[refIdx] = el;
                      }}
                      className="inline-flex items-center gap-2.5 sm:gap-4 px-5 sm:px-11 shrink-0 select-none"
                    >
                      <img
                        ref={(el) => {
                          iconRefs.current[refIdx] = el;
                        }}
                        src={partner.src}
                        alt={isClone ? '' : partner.alt}
                        decoding="async"
                        onLoad={() => measureRef.current?.()}
                        className={`${partner.imgClassName ?? 'h-6 sm:h-7'} w-auto object-contain grayscale origin-center md:will-change-transform`}
                      />
                      <span
                        ref={(el) => {
                          labelRefs.current[refIdx] = el;
                        }}
                        className="font-display text-sm sm:text-base font-normal tracking-[-0.01em] text-ink-primary whitespace-nowrap origin-left md:will-change-transform"
                      >
                        {partner.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
