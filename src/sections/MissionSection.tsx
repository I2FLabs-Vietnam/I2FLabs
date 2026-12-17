import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger);

interface MissionPillar {
  title: string;
  description: string;
}

export default function MissionSection() {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const pillars = t('mission.pillars', { returnObjects: true }) as MissionPillar[];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.mission-head-reveal',
          { opacity: 0, x: -18 },
          {
            opacity: 1,
            x: 0,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 80%',
              once: true,
            },
          }
        );

        const rows = gsap.utils.toArray<HTMLElement>('.mission-pillar-reveal');
        rows.forEach((row) => {
          gsap.fromTo(
            row,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.7,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: row,
                start: 'top 86%',
                once: true,
              },
            }
          );
        });
      });
      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} id="mission" className="bg-canvas py-14 sm:py-28 lg:py-40">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-10">
        {/* Asymmetric Sticky Left + Borderless Editorial Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="mission-head-reveal">
              <div data-convex="subtle" className="md:will-change-transform">
                <p className="text-xs sm:text-sm font-medium text-ink-secondary mb-2.5 sm:mb-4">{t('mission.label')}</p>
                <h2 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-normal tracking-[-0.025em] leading-[1.16] sm:leading-[1.14] text-ink-primary">
                  {t('mission.title')}
                </h2>
                <p className="mt-3.5 sm:mt-5 text-[15px] sm:text-base text-ink-secondary leading-[1.65] sm:leading-[1.7] max-w-[42ch]">
                  {t('mission.lead')}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-hairline border-t border-hairline">
            {Array.isArray(pillars) &&
              pillars.map((pillar) => (
                <div key={pillar.title} className="mission-pillar-reveal py-6 sm:py-10 first:pt-5 sm:first:pt-8 last:pb-2">
                  <div data-convex className="md:will-change-transform">
                    <h3 className="font-display text-lg sm:text-2xl font-normal text-ink-primary tracking-[-0.02em]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 sm:mt-3 text-sm sm:text-base text-ink-secondary leading-[1.65] sm:leading-[1.72] max-w-[54ch]">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}
