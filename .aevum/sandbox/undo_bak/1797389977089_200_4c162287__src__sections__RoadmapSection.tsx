import { useTranslation } from 'react-i18next';
import { partnerLogos } from '../data/partnersData';

interface RoadmapMilestone {
  year: string;
  status: string;
  title: string;
  description: string;
}

export default function RoadmapSection() {
  const { t } = useTranslation();
  const milestones = t('roadmap.milestones', { returnObjects: true }) as RoadmapMilestone[];

  return (
    <section id="roadmap" className="bg-subtle py-32 sm:py-40">
      <div className="max-w-[1200px] mx-auto px-6 sm:px-10">
        {/* Asymmetric Split: Sticky Intro Left + Minimal Vertical Timeline Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start reveal-block">
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <p className="text-sm font-medium text-ink-secondary mb-4">{t('roadmap.label')}</p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-normal tracking-[-0.025em] leading-[1.14] text-ink-primary">
              {t('roadmap.title')}
            </h2>
          </div>

          {/* Vertical Minimal Timeline (1px left track, generous whitespace) */}
          <div className="lg:col-span-7 relative pl-8 sm:pl-10 border-l border-hairline space-y-14">
            {Array.isArray(milestones) &&
              milestones.map((m, idx) => {
                const isCurrent = idx === 1;
                return (
                  <div key={m.year} className="relative">
                    <span
                      className={`absolute -left-[37px] sm:-left-[45px] top-2.5 w-2 h-2 rounded-full ${
                        isCurrent ? 'bg-ink-primary' : 'bg-subtle border border-ink-muted'
                      }`}
                    />

                    <div className="flex items-baseline gap-4">
                      <span className="font-display text-3xl sm:text-4xl font-light tracking-[-0.03em] text-ink-primary tabular-nums">
                        {m.year}
                      </span>
                      <span className="text-sm text-ink-secondary">{m.status}</span>
                    </div>

                    <h3 className="mt-3 font-display text-xl font-normal text-ink-primary">
                      {m.title}
                    </h3>

                    <p className="mt-2.5 text-sm sm:text-base text-ink-secondary leading-[1.72] max-w-[52ch]">
                      {m.description}
                    </p>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Quiet Unboxed Partners Line */}
        <div className="mt-28 pt-12 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-8 reveal-block">
          <p className="text-sm text-ink-muted shrink-0">{t('partners.label')}</p>
          <div className="flex flex-wrap items-center gap-10 sm:gap-14">
            {partnerLogos.map((partner) => {
              const img = (
                <img
                  src={partner.src}
                  alt={partner.alt}
                  loading="lazy"
                  decoding="async"
                  className="h-7 sm:h-8 w-auto object-contain grayscale opacity-60 hover:opacity-100 transition-opacity duration-200"
                />
              );

              return partner.url ? (
                <a
                  key={partner.id}
                  href={partner.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={partner.alt}
                >
                  {img}
                </a>
              ) : (
                <span key={partner.id}>{img}</span>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
