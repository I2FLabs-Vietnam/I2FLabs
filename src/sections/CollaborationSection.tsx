import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

interface CollaborationTrack {
  id: string;
  title: string;
  description: string;
  action: string;
  href: string;
}

export default function CollaborationSection() {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const tracks = t('cta.tracks', { returnObjects: true }) as CollaborationTrack[];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
        const rows = gsap.utils.toArray<HTMLElement>('.collab-row-reveal');
        if (rows.length > 0) {
          gsap.fromTo(
            rows,
            { opacity: 0, y: 20 },
            {
              opacity: 1,
              y: 0,
              duration: 0.65,
              stagger: 0.09,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: '.collab-list-wrap',
                start: 'top 84%',
                once: true,
              },
            }
          );
        }
      });
      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section ref={sectionRef} id="collaborate" className="bg-canvas py-14 sm:py-28 lg:py-40">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-10">
        <div className="max-w-2xl reveal-block">
          <div data-convex className="md:will-change-transform">
            <p className="text-xs sm:text-sm font-medium text-ink-secondary mb-2.5 sm:mb-4">{t('cta.label')}</p>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-normal tracking-[-0.03em] leading-[1.15] sm:leading-[1.12] text-ink-primary">
              {t('cta.title')}
            </h2>
            <p className="mt-3.5 sm:mt-5 text-[15px] sm:text-lg text-ink-secondary leading-[1.65] sm:leading-[1.7]">
              {t('cta.subtitle')}
            </p>
          </div>
        </div>

        {/* Clean Unboxed Typographic Rows */}
        <div className="collab-list-wrap mt-8 sm:mt-16 border-t border-hairline divide-y divide-hairline">
          {Array.isArray(tracks) &&
            tracks.map((track) => (
              <div key={track.id} className="collab-row-reveal">
                <a
                  data-convex
                  href={track.href}
                  target={track.href.startsWith('http') ? '_blank' : undefined}
                  rel={track.href.startsWith('http') ? 'noreferrer' : undefined}
                  className="group py-5 sm:py-8 grid grid-cols-1 md:grid-cols-12 gap-2 sm:gap-3 md:gap-8 items-baseline active:bg-white/[0.03] md:will-change-transform"
                >
                  <h3 className="md:col-span-4 font-display text-lg sm:text-2xl font-normal text-ink-primary md:transition-transform duration-200 ease-architectural md:group-hover:translate-x-2">
                    {track.title}
                  </h3>
                  <p className="md:col-span-5 text-sm sm:text-base text-ink-secondary leading-relaxed md:transition-transform duration-200 ease-architectural md:group-hover:translate-x-1">
                    {track.description}
                  </p>
                  <div className="md:col-span-3 pt-1 md:pt-0 flex md:justify-end items-center gap-1.5 text-sm text-ink-primary">
                    <span>{track.action}</span>
                    <ArrowUpRight
                      className="w-4 h-4 text-ink-muted group-hover:text-ink-primary md:group-hover:translate-x-0.5 md:group-hover:-translate-y-0.5 transition-transform duration-200"
                      strokeWidth={1.5}
                    />
                  </div>
                </a>
              </div>
            ))}
        </div>
      </div>
    </section>
  );
}
