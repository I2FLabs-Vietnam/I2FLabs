import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowDownRight } from 'lucide-react';
import KineticMonospaceCanvas from '../webgl/bridge/KineticMonospaceCanvas';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  scrollProgressRef: { current: number };
  onExploreResearch: () => void;
  onExploreProducts: () => void;
}

export default function HeroSection({
  scrollProgressRef,
  onExploreResearch,
  onExploreProducts,
}: HeroSectionProps) {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (!sectionRef.current || !heroStageRef.current) return;
        gsap.to(heroStageRef.current, {
          y: -52,
          opacity: 0.12,
          ease: 'none',
          force3D: true,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom 25%',
            scrub: true,
          },
        });
      });
      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="top"
      className="relative min-h-[108vh] lg:min-h-[112vh] flex items-end lg:items-center overflow-hidden bg-canvas"
    >
      {/* Full-bleed WebGL Kinetic Monospace Field + Golden-Ratio-Anchored 3D I2F Emblem */}
      <div className="absolute inset-0 z-0">
        <KineticMonospaceCanvas scrollProgressRef={scrollProgressRef} maskScale={0.64} />

        {/* Directional soft scrim on the left 61.8% reading plane so text stays crystal clear while right 38.2% sculpture shines */}
        <div
          className="absolute inset-0 pointer-events-none hidden lg:block"
          style={{
            background:
              'linear-gradient(90deg, rgba(19,20,23,0.78) 0%, rgba(19,20,23,0.56) 44%, rgba(19,20,23,0.08) 68%, transparent 100%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none lg:hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(19,20,23,0.22) 0%, rgba(19,20,23,0.18) 38%, rgba(19,20,23,0.82) 66%, rgba(23,24,28,0.96) 90%, rgba(23,24,28,1) 100%)',
          }}
        />
        {/* Tall multi-stop bottom dissolve blending seamlessly into WhoWeAreSection (#17181C) */}
        <div
          className="absolute inset-x-0 bottom-0 h-60 sm:h-80 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(23,24,28,0) 0%, rgba(23,24,28,0.28) 38%, rgba(23,24,28,0.74) 72%, rgba(23,24,28,1) 100%)',
          }}
        />
        <div className="absolute inset-0 pointer-events-none ambient-hero-glow" />
      </div>

      {/* Fibonacci 61.8 / 38.2 Composition: Typography occupies left Golden Zone, Emblem occupies right Golden Zone */}
      <div className="relative z-10 max-w-[1200px] w-full mx-auto px-6 sm:px-10 pt-64 sm:pt-72 lg:pt-16 pb-28 sm:pb-36 lg:pb-44">
        <div ref={heroStageRef} className="lg:w-[58%] max-w-[660px] will-change-transform">
          <div data-convex className="will-change-transform">
          <div className="mb-[21px] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
            <span className="font-display font-medium tracking-[-0.01em] text-ink-primary">
              I2F Labs <span className="font-light text-ink-secondary">Viet Nam</span>
            </span>
            <span className="text-ink-muted opacity-40">/</span>
            <span className="text-ink-secondary">
              {t('hero.eyebrow').split('·')[1]?.trim() || t('hero.eyebrow')}
            </span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[52px] font-normal tracking-[-0.03em] leading-[1.1] text-ink-primary [text-wrap:balance]">
            {t('hero.headline')}
          </h1>

          <p className="mt-[21px] text-base sm:text-[17px] text-ink-secondary leading-[1.72] max-w-[48ch]">
            {t('hero.subheadline')}
          </p>

          <div className="mt-[34px] flex flex-wrap items-center gap-[13px]">
            <button
              type="button"
              onClick={onExploreResearch}
              className="h-11 px-6 rounded-full bg-ink-primary text-canvas hover:bg-optical transition-colors duration-200 ease-architectural text-sm font-medium inline-flex items-center gap-2"
            >
              <span>{t('hero.primaryCta')}</span>
              <ArrowDownRight className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <button
              type="button"
              onClick={onExploreProducts}
              className="soft-pill h-11 px-5 rounded-full bg-canvas/75 hover:bg-surface text-sm text-ink-secondary hover:text-ink-primary"
            >
              {t('hero.secondaryCta')}
            </button>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
