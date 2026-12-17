import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import Lenis from '@studio-freight/lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import InstitutionalHeader from './components/InstitutionalHeader';
import HeroSection from './sections/HeroSection';
import WhoWeAreSection from './sections/WhoWeAreSection';
import MissionSection from './sections/MissionSection';
import ProductsSection from './sections/ProductsSection';
import AlgorithmsSection from './sections/AlgorithmsSection';
import RoadmapSection from './sections/RoadmapSection';
import PartnersSection from './sections/PartnersSection';
import CollaborationSection from './sections/CollaborationSection';
import ClosingQuoteSection from './sections/ClosingQuoteSection';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const { i18n } = useTranslation();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const scrollProgressRef = useRef<number>(0);

  // Sync Lenis smooth vertical scroll + page-wide 3D convex screen curve (Desktop fine-pointer only; native scroll on mobile/touch)
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobileOrTouch = window.matchMedia('(max-width: 767px), (hover: none) and (pointer: coarse)').matches;
    if (prefersReduced || isMobileOrTouch) {
      const onNativeScroll = () => {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        scrollProgressRef.current = window.scrollY / max;
      };
      onNativeScroll();
      window.addEventListener('scroll', onNativeScroll, { passive: true });
      return () => window.removeEventListener('scroll', onNativeScroll);
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let smoothVelocity = 0;
    let targetVelocity = 0;
    let lastScrollY = window.scrollY;
    let isDirty = true;
    let scrubSettleRemaining = 0;
    let disposed = false;

    lenis.on('scroll', (e: { progress?: number; velocity?: number }) => {
      if (typeof e.progress === 'number') {
        scrollProgressRef.current = e.progress;
      }
      if (typeof e.velocity === 'number') {
        targetVelocity = e.velocity;
      }
      // Keep convex curve synced while GSAP ScrollTrigger scrub tails (up to ~0.85s) settle
      scrubSettleRemaining = 0.92;
      isDirty = true;
      ScrollTrigger.update();
    });

    interface ConvexEntry {
      el: HTMLElement;
      factor: number;
      measureEl: HTMLElement | null;
      docTop: number;
      docHeight: number;
    }

    const computeDocTop = (node: HTMLElement): number => {
      let top = 0;
      let cur: HTMLElement | null = node;
      while (cur) {
        top += cur.offsetTop;
        cur = cur.offsetParent as HTMLElement | null;
      }
      return top;
    };

    const convexEntries: ConvexEntry[] = Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>('[data-convex]') ?? []
    ).map((el) => {
      const parent = el.parentElement;
      const hasSingleChildWrapper = !!parent && parent.childElementCount === 1;
      return {
        el,
        factor: el.dataset.convex === 'subtle' ? 0.36 : 1,
        measureEl: hasSingleChildWrapper ? parent : null,
        docTop: hasSingleChildWrapper ? 0 : computeDocTop(el),
        docHeight: hasSingleChildWrapper ? 0 : el.offsetHeight,
      };
    });

    const refreshStaticMetrics = () => {
      for (let i = 0; i < convexEntries.length; i++) {
        const entry = convexEntries[i];
        if (!entry.measureEl) {
          entry.docTop = computeDocTop(entry.el);
          entry.docHeight = entry.el.offsetHeight;
        }
      }
      isDirty = true;
    };

    const rects = new Array<{ top: number; height: number }>(convexEntries.length);
    const lastTransforms = new Array<string>(convexEntries.length).fill('');

    const applyConvexScreenCurve = () => {
      const vh = window.innerHeight || 1;
      const scrollY = window.scrollY;
      const midY = vh * 0.5;
      const radiusY = vh * 0.62;
      // Soft-knee tanh saturation prevents abrupt tilt clipping on fast wheel flicks
      const velBoost = 3.6 * Math.tanh((smoothVelocity * 0.11) / 3.6);

      // Pass 1: batch reads from untransformed wrappers or cached doc offsets (0 transform feedback)
      for (let i = 0; i < convexEntries.length; i++) {
        const entry = convexEntries[i];
        if (entry.measureEl) {
          const r = entry.measureEl.getBoundingClientRect();
          rects[i] = { top: r.top, height: r.height };
        } else {
          rects[i] = { top: entry.docTop - scrollY, height: entry.docHeight };
        }
      }

      // Pass 2: C1-smooth 3D convex barrel curvature with flat central sweet spot
      for (let i = 0; i < convexEntries.length; i++) {
        const { el, factor } = convexEntries[i];
        const { top, height } = rects[i];
        const bottom = top + height;

        if (bottom < -160 || top > vh + 160) {
          if (lastTransforms[i] !== '') {
            el.style.transform = '';
            lastTransforms[i] = '';
          }
          continue;
        }

        const centerY = top + height * 0.5;
        const norm = Math.max(-1, Math.min(1, (centerY - midY) / radiusY));
        const absNorm = Math.abs(norm);
        const signedCurve = Math.sign(norm) * Math.pow(absNorm, 1.32);
        const bell = 0.5 * (1 + Math.cos(Math.PI * absNorm));
        const heightFactor = Math.min(1, 360 / Math.max(180, height)) * factor;

        const rotateX = (-signedCurve * 12.0 + velBoost) * heightFactor;
        const zPx = (bell - 0.34) * 46 * heightFactor;
        const scale = 1 - (1 - bell) * 0.068 * heightFactor;

        const nextTransform = `perspective(1180px) translate3d(0, 0, ${zPx.toFixed(1)}px) rotateX(${rotateX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        if (lastTransforms[i] !== nextTransform) {
          el.style.transform = nextTransform;
          lastTransforms[i] = nextTransform;
        }
      }
    };

    applyConvexScreenCurve();
    isDirty = false;

    const ro = new ResizeObserver(refreshStaticMetrics);
    if (rootRef.current) ro.observe(rootRef.current);

    const onTick = (time: number, deltaTime: number) => {
      lenis.raf(time * 1000);
      const dt = Math.min(0.05, Math.max(0.001, (deltaTime || 16.67) / 1000));
      targetVelocity *= Math.exp(-10 * dt);
      if (Math.abs(targetVelocity) < 0.004) targetVelocity = 0;
      const prevSmooth = smoothVelocity;
      smoothVelocity += (targetVelocity - smoothVelocity) * (1 - Math.exp(-14 * dt));
      if (Math.abs(smoothVelocity) < 0.004 && targetVelocity === 0) {
        smoothVelocity = 0;
      }

      const currentScrollY = window.scrollY;
      if (currentScrollY !== lastScrollY) {
        scrubSettleRemaining = 0.92;
      } else if (scrubSettleRemaining > 0) {
        scrubSettleRemaining = Math.max(0, scrubSettleRemaining - dt);
      }

      const settledThisTick = prevSmooth !== 0 && smoothVelocity === 0;
      if (
        isDirty ||
        currentScrollY !== lastScrollY ||
        smoothVelocity !== 0 ||
        settledThisTick ||
        scrubSettleRemaining > 0
      ) {
        lastScrollY = currentScrollY;
        isDirty = false;
        applyConvexScreenCurve();
      }
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);
    window.addEventListener('resize', refreshStaticMetrics, { passive: true });
    let langRafId: number | null = null;
    const onLanguageChanged = () => {
      if (langRafId !== null) cancelAnimationFrame(langRafId);
      langRafId = requestAnimationFrame(() => {
        if (disposed) return;
        refreshStaticMetrics();
        applyConvexScreenCurve();
        isDirty = false;
        ScrollTrigger.refresh();
      });
    };
    i18n.on('languageChanged', onLanguageChanged);
    document.fonts?.ready?.then(() => {
      if (disposed) return;
      refreshStaticMetrics();
      applyConvexScreenCurve();
      isDirty = false;
      ScrollTrigger.refresh();
    });

    return () => {
      disposed = true;
      if (langRafId !== null) cancelAnimationFrame(langRafId);
      i18n.off('languageChanged', onLanguageChanged);
      ro.disconnect();
      window.removeEventListener('resize', refreshStaticMetrics);
      gsap.ticker.remove(onTick);
      for (let i = 0; i < convexEntries.length; i++) {
        convexEntries[i].el.style.transform = '';
      }
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [i18n]);

  // Subtle editorial fade-in on scroll (Desktop fine-pointer only; mobile shows content immediately without swipe animation)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
        const blocks = gsap.utils.toArray<HTMLElement>('.reveal-block');
        blocks.forEach((block) => {
          gsap.fromTo(
            block,
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              force3D: true,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: block,
                start: 'top 88%',
                once: true,
              },
            }
          );
        });
      });
      return () => mm.revert();
    },
    { scope: rootRef }
  );

  const handleNavigate = useCallback((sectionId: string) => {
    if (sectionId === 'top') {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const el = document.getElementById(sectionId);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -16 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  return (
    <div ref={rootRef} className="min-h-screen bg-canvas text-ink-primary font-sans relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="hidden md:block fixed inset-x-0 top-0 h-20 pointer-events-none z-20"
        style={{
          background: 'linear-gradient(180deg, rgba(11,12,15,0.52) 0%, rgba(11,12,15,0) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="hidden md:block fixed inset-x-0 bottom-0 h-28 pointer-events-none z-20"
        style={{
          background: 'linear-gradient(0deg, rgba(11,12,15,0.62) 0%, rgba(11,12,15,0) 100%)',
        }}
      />
      <InstitutionalHeader onNavigate={handleNavigate} />

      <main>
        <HeroSection
          scrollProgressRef={scrollProgressRef}
          onExploreResearch={() => handleNavigate('algorithms')}
          onExploreProducts={() => handleNavigate('products')}
        />
        <WhoWeAreSection />
        <MissionSection />
        <ProductsSection />
        <AlgorithmsSection />
        <RoadmapSection />
        <PartnersSection />
        <CollaborationSection />
        <ClosingQuoteSection onBackToTop={() => handleNavigate('top')} />
      </main>
    </div>
  );
}
