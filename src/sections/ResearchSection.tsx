import { useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Plus, Minus, ArrowUpRight } from 'lucide-react';
import { partnerLogos } from '../data/partnersData';

interface ResearchItem {
  code: string;
  domain: string;
  summary: string;
  tags: string[];
}

export default function ResearchSection() {
  const { t } = useTranslation();
  const items = t('research.items', { returnObjects: true }) as ResearchItem[];
  const [openCode, setOpenCode] = useState<string>('RDD-01');

  return (
    <section id="research" className="border-b border-hairline bg-void py-24 sm:py-32">
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 reveal-block">
          <div className="lg:col-span-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              {t('research.label')}
            </p>
          </div>
          <div className="lg:col-span-8">
            <h2 className="font-display text-3xl sm:text-5xl font-normal tracking-[-0.03em] leading-[1.08] text-ink-primary">
              {t('research.title')}
            </h2>
            <p className="mt-5 text-base sm:text-lg text-ink-secondary leading-[1.65] max-w-[62ch]">
              {t('research.lead')}
            </p>
          </div>
        </div>

        {/* Interactive Research Accordion */}
        <div className="mt-16 border-t border-hairline divide-y divide-hairline reveal-block">
          {Array.isArray(items) &&
            items.map((item) => {
              const isOpen = openCode === item.code;
              return (
                <div key={item.code}>
                  <button
                    type="button"
                    onClick={() => setOpenCode(isOpen ? '' : item.code)}
                    className="w-full py-6 flex items-center justify-between gap-4 text-left group"
                    aria-expanded={isOpen}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-8">
                      <span className="font-mono text-xs tracking-[0.16em] text-ink-muted w-20 shrink-0">
                        {item.code}
                      </span>
                      <span className="font-display text-xl sm:text-2xl font-normal text-ink-primary group-hover:text-optical transition-colors">
                        {item.domain}
                      </span>
                    </div>
                    <span className="w-8 h-8 border border-hairline flex items-center justify-center text-ink-secondary group-hover:border-hairline-active group-hover:text-ink-primary shrink-0">
                      {isOpen ? (
                        <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
                      ) : (
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                      )}
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <m.div
                        key="content"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="pb-7 sm:pl-28 pr-4 max-w-3xl">
                          <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                            {item.summary}
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {item.tags.map((tag) => (
                              <span
                                key={tag}
                                className="border border-hairline px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </m.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
        </div>

        {/* Partners Monochrome Hairline Strip */}
        <div className="mt-20 pt-10 border-t border-hairline reveal-block">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted mb-6">
            {t('research.partnersLabel')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-l border-hairline">
            {partnerLogos.map((partner) => {
              const content = (
                <div className="h-24 px-6 border-r border-b border-hairline bg-surface/40 hover:bg-elevated transition-colors duration-200 flex items-center justify-between">
                  <img
                    src={partner.src}
                    alt={partner.alt}
                    loading="lazy"
                    decoding="async"
                    className="max-h-9 w-auto object-contain grayscale opacity-75 hover:opacity-100 transition-opacity"
                  />
                  {partner.url && (
                    <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.5} />
                  )}
                </div>
              );

              return partner.url ? (
                <a
                  key={partner.id}
                  href={partner.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={partner.alt}
                >
                  {content}
                </a>
              ) : (
                <div key={partner.id}>{content}</div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
