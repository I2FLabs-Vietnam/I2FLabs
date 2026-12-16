import { useCallback, useEffect, useRef } from 'react';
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
  const rootRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const scrollProgressRef = useRef<number>(0);

  // Sync Lenis smooth vertical scroll with GSAP ticker
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      const onNativeScroll = () => {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        scrollProgressRef.current = window.scrollY / max;
      };
      window.addEventListener('scroll', onNativeScroll, { passive: true });
      return () => window.removeEventListener('scroll', onNativeScroll);
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', (e: { progress?: number }) => {
      if (typeof e.progress === 'number') {
        scrollProgressRef.current = e.progress;
      }
      ScrollTrigger.update();
    });

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Subtle editorial fade-in on scroll
  useGSAP(
    () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) return;

      const blocks = gsap.utils.toArray<HTMLElement>('.reveal-block');
      blocks.forEach((block) => {
        gsap.fromTo(
          block,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: block,
              start: 'top 88%',
              once: true,
            },
          }
        );
      });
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
    <div ref={rootRef} className="min-h-screen bg-canvas text-ink-primary font-sans relative">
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
        <CollaborationSection />
        <ClosingQuoteSection onBackToTop={() => handleNavigate('top')} />
      </main>
    </div>
  );
}
