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
      mm.add('(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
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
      className="relative min-h-[80svh] sm:min-h-[100vh] lg:min-h-[112vh] flex items-end lg:items-center overflow-hidden bg-canvas"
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
              'linear-gradient(180deg, rgba(19,20,23,0.14) 0%, rgba(19,20,23,0.22) 32%, rgba(19,20,23,0.88) 54%, rgba(23,24,28,0.97) 78%, rgba(23,24,28,1) 100%)',
          }}
        />
        {/* Tall multi-stop bottom dissolve blending seamlessly into WhoWeAreSection (#17181C) */}
        <div
          className="absolute inset-x-0 bottom-0 h-56 sm:h-80 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(23,24,28,0) 0%, rgba(23,24,28,0.28) 38%, rgba(23,24,28,0.74) 72%, rgba(23,24,28,1) 100%)',
          }}
        />
        <div className="absolute inset-0 pointer-events-none ambient-hero-glow" />
      </div>

      {/* Fibonacci 61.8 / 38.2 Composition: Typography occupies left Golden Zone, Emblem occupies right Golden Zone */}
      <div className="relative z-10 max-w-[1200px] w-full mx-auto px-4 sm:px-10 pt-44 sm:pt-60 lg:pt-16 pb-10 sm:pb-32 lg:pb-44">
        <div ref={heroStageRef} className="lg:w-[58%] max-w-[660px] md:will-change-transform">
          <div data-convex className="md:will-change-transform">
          <div className="mb-2.5 sm:mb-[21px] flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm">
            <span className="font-display font-medium tracking-[-0.01em] text-ink-primary">
              I2F Labs <span className="font-light text-ink-secondary">Viet Nam</span>
            </span>
            <span className="text-ink-muted opacity-40">/</span>
            <span className="text-ink-secondary">
              {t('hero.eyebrow').split('·')[1]?.trim() || t('hero.eyebrow')}
            </span>
          </div>

          <h1 className="font-display text-[28px] sm:text-5xl lg:text-[52px] font-normal tracking-[-0.03em] leading-[1.12] sm:leading-[1.1] text-ink-primary [text-wrap:balance]">
            {t('hero.headline')}
          </h1>

          {/* Compact 2-line pitch on mobile; full institutional statement on sm+ */}
          <p className="sm:hidden mt-3 text-[14px] text-ink-secondary leading-[1.58] max-w-[38ch]">
            {t('hero.subheadlineMobile', { defaultValue: t('hero.subheadline') })}
          </p>
          <p className="hidden sm:block mt-[21px] text-[17px] text-ink-secondary leading-[1.72] max-w-[48ch]">
            {t('hero.subheadline')}
          </p>

          <div className="mt-5 sm:mt-[34px] grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-[13px]">
            <button
              type="button"
              onClick={onExploreResearch}
              className="h-11 px-4 sm:px-6 rounded-full bg-ink-primary text-canvas hover:bg-optical active:scale-[0.98] transition-colors duration-200 ease-architectural text-[13px] sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap"
            >
              <span className="sm:hidden">{t('hero.primaryCtaMobile', { defaultValue: t('hero.primaryCta') })}</span>
              <span className="hidden sm:inline">{t('hero.primaryCta')}</span>
              <ArrowDownRight className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            </button>

            <button
              type="button"
              onClick={onExploreProducts}
              className="soft-pill h-11 px-4 sm:px-5 rounded-full bg-canvas/75 hover:bg-surface active:bg-surface text-[13px] sm:text-sm text-ink-secondary hover:text-ink-primary inline-flex items-center justify-center whitespace-nowrap"
            >
              <span className="sm:hidden">{t('hero.secondaryCtaMobile', { defaultValue: t('hero.secondaryCta') })}</span>
              <span className="hidden sm:inline">{t('hero.secondaryCta')}</span>
            </button>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
