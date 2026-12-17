import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger);

interface RoadmapMilestone {
  year: string;
  status: string;
  title: string;
  description: string;
}

export default function RoadmapSection() {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const milestones = t('roadmap.milestones', { returnObjects: true }) as RoadmapMilestone[];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.roadmap-head-reveal',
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

        if (trackRef.current) {
          gsap.fromTo(
            '.roadmap-spine-progress',
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: trackRef.current,
                start: 'top 72%',
                end: 'bottom 60%',
                scrub: 0.4,
              },
            }
          );
        }

        const items = gsap.utils.toArray<HTMLElement>('.roadmap-item-reveal');
        items.forEach((item) => {
          gsap.fromTo(
            item,
            { opacity: 0, x: 18 },
            {
              opacity: 1,
              x: 0,
              duration: 0.65,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: item,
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
    <section ref={sectionRef} id="roadmap" className="bg-subtle py-14 sm:py-28 lg:py-40">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-10">
        {/* Asymmetric Split: Sticky Intro Left + Minimal Vertical Timeline Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="roadmap-head-reveal">
              <div data-convex="subtle" className="md:will-change-transform">
                <p className="text-xs sm:text-sm font-medium text-ink-secondary mb-2.5 sm:mb-4">{t('roadmap.label')}</p>
                <h2 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-normal tracking-[-0.025em] leading-[1.16] sm:leading-[1.14] text-ink-primary">
                  {t('roadmap.title')}
                </h2>
              </div>
            </div>
          </div>

          {/* Vertical Minimal Timeline (1px left track + animated progress spine on desktop) */}
          <div
            ref={trackRef}
            className="lg:col-span-7 relative pl-6 sm:pl-10 border-l border-hairline space-y-8 sm:space-y-14"
          >
            <div
              aria-hidden="true"
              className="roadmap-spine-progress hidden md:block absolute -left-px top-0 bottom-0 w-px bg-ink-primary/45 origin-top"
            />
            {Array.isArray(milestones) &&
              milestones.map((m, idx) => {
                const isCurrent = idx === 1;
                return (
                  <div key={m.year} className="roadmap-item-reveal relative">
                    <div data-convex className="md:will-change-transform">
                      <span
                        className={`absolute -left-[29px] sm:-left-[45px] top-2 sm:top-2.5 w-2 h-2 rounded-full ${
                          isCurrent ? 'bg-ink-primary' : 'bg-subtle border border-ink-muted'
                        }`}
                      />

                      <div className="flex items-baseline gap-3 sm:gap-4">
                        <span className="font-display text-2xl sm:text-4xl font-light tracking-[-0.03em] text-ink-primary tabular-nums">
                          {m.year}
                        </span>
                        <span className="text-xs sm:text-sm text-ink-secondary">{m.status}</span>
                      </div>

                      <h3 className="mt-2 sm:mt-3 font-display text-lg sm:text-xl font-normal text-ink-primary">
                        {m.title}
                      </h3>

                      <p className="mt-2 sm:mt-2.5 text-sm sm:text-base text-ink-secondary leading-[1.65] sm:leading-[1.72] max-w-[52ch]">
                        {m.description}
                      </p>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
    </section>
  );
}
