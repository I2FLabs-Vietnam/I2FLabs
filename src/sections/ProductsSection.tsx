import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight } from 'lucide-react';
import ProductArchitectureCanvas from '../components/ProductArchitectureCanvas';

gsap.registerPlugin(ScrollTrigger);

interface ProductItem {
  id: string;
  name: string;
  role: string;
  status: 'ACTIVE' | 'IN_LABS';
  summary: string;
  detail: string;
  url?: string;
  repoUrl?: string;
}

export default function ProductsSection() {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const items = t('products.items', { returnObjects: true }) as ProductItem[];
  const [selectedId, setSelectedId] = useState<string>('aevumos');

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const listItems = gsap.utils.toArray<HTMLElement>('.product-index-reveal');
        if (listItems.length > 0) {
          gsap.fromTo(
            listItems,
            { opacity: 0, x: -16 },
            {
              opacity: 1,
              x: 0,
              duration: 0.65,
              stagger: 0.08,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: '.products-stage',
                start: 'top 84%',
                once: true,
              },
            }
          );
        }

        gsap.fromTo(
          '.product-pane-reveal',
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            delay: 0.1,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: '.products-stage',
              start: 'top 84%',
              once: true,
            },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const productList = Array.isArray(items) ? items : [];
  const activeIndex = Math.max(
    0,
    productList.findIndex((i) => i.id === selectedId)
  );
  const activeItem = productList[activeIndex] || productList[0];

  const primaryHref = activeItem?.url || activeItem?.repoUrl || '';

  return (
    <section ref={sectionRef} id="products" className="bg-subtle py-32 sm:py-40">
      <div className="max-w-[1200px] mx-auto px-6 sm:px-10">
        {/* Section Intro */}
        <div className="max-w-2xl reveal-block">
          <div data-convex className="will-change-transform">
            <p className="text-sm font-medium text-ink-secondary mb-4">{t('products.label')}</p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-normal tracking-[-0.025em] leading-[1.14] text-ink-primary">
              {t('products.title')}
            </h2>
            <p className="mt-4 text-base text-ink-secondary leading-[1.7]">
              {t('products.subtitle')}
            </p>
          </div>
        </div>

        {/* Interactive Master-Detail Editorial Layout (Zero Box Clutter) */}
        <div className="products-stage mt-16 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left: Numbered Architectural Layer Index (01..05) */}
          <div
            data-convex
            className="lg:col-span-5 divide-y divide-hairline border-t border-b border-hairline will-change-transform"
          >
            {productList.map((item, idx) => {
              const isSelected = activeItem?.id === item.id;
              const code = `0${idx + 1}`;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  onMouseEnter={() => setSelectedId(item.id)}
                  className={`product-index-reveal relative w-full py-5 text-left flex items-baseline justify-between gap-4 transition-colors duration-200 ease-architectural ${
                    isSelected ? 'text-ink-primary' : 'text-ink-muted hover:text-ink-secondary'
                  }`}
                >
                  <span
                    className={`inline-flex items-baseline gap-3.5 transition-transform duration-200 ease-architectural ${
                      isSelected ? 'translate-x-2.5' : ''
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] tabular-nums transition-colors duration-200 ${
                        isSelected ? 'text-ink-primary' : 'text-ink-muted/60'
                      }`}
                    >
                      {code}
                    </span>
                    <span className="font-display text-xl sm:text-2xl font-normal tracking-[-0.02em]">
                      {item.name}
                    </span>
                  </span>
                  <span className="text-sm text-ink-secondary shrink-0">{item.role}</span>
                </button>
              );
            })}
          </div>

          {/* Right: Editorial Reading Pane + 5-Layer Interactive Isometric Canvas */}
          <div className="product-pane-reveal lg:col-span-7 lg:pl-2 min-h-[320px]">
            <div data-convex className="will-change-transform">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-7 min-h-[260px] flex flex-col justify-center">
                  {activeItem && (
                    <div key={activeItem.id} className="product-panel-enter">
                      <div className="flex items-center gap-2.5 text-xs text-ink-muted mb-5">
                        <span className="font-mono tabular-nums text-ink-secondary">
                          0{activeIndex + 1} / 0{productList.length}
                        </span>
                        <span className="opacity-40">&middot;</span>
                        <span>
                          {activeItem.status === 'ACTIVE'
                            ? t('products.activeLabel')
                            : t('products.inLabsLabel')}
                        </span>
                      </div>

                      <h3 className="font-display text-3xl sm:text-4xl font-normal tracking-[-0.025em] text-ink-primary">
                        {activeItem.name}
                      </h3>

                      <p className="mt-4 text-base sm:text-[17px] text-ink-primary/90 leading-[1.68]">
                        {activeItem.summary}
                      </p>

                      <p className="mt-3.5 text-sm sm:text-[15px] text-ink-secondary leading-[1.72]">
                        {activeItem.detail}
                      </p>

                      {primaryHref && (
                        <div className="mt-7">
                          <a
                            href={primaryHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm text-ink-primary border-b border-hairline-active pb-1 hover:border-ink-primary transition-colors duration-200"
                          >
                            <span>{t('products.visitLink')}</span>
                            <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="md:col-span-5">
                  <ProductArchitectureCanvas
                    activeIndex={activeIndex}
                    totalLayers={productList.length || 5}
                    onSelectLayer={(idx) => {
                      const target = productList[idx];
                      if (target) setSelectedId(target.id);
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
