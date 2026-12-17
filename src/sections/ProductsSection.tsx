import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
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
      mm.add('(min-width: 768px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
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

  // Mobile horizontal snap carousel refs & bidirectional sync
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);
  const mobileSlideRefs = useRef<Array<HTMLElement | null>>([]);
  const scrollRafRef = useRef<number | null>(null);
  const programmaticScrollUntilRef = useRef<number>(0);

  const scrollToMobileSlide = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(productList.length - 1, idx));
      const targetItem = productList[clamped];
      if (!targetItem) return;
      setSelectedId(targetItem.id);

      const track = mobileTrackRef.current;
      const card = mobileSlideRefs.current[clamped];
      if (!track || !card) return;

      programmaticScrollUntilRef.current = performance.now() + 450;
      const targetLeft = card.offsetLeft - (track.clientWidth - card.clientWidth) / 2;
      track.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: 'smooth',
      });
    },
    [productList]
  );

  const handleMobileTrackScroll = useCallback(() => {
    if (performance.now() < programmaticScrollUntilRef.current) return;
    if (scrollRafRef.current !== null) return;

    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const track = mobileTrackRef.current;
      if (!track) return;

      const trackCenter = track.scrollLeft + track.clientWidth / 2;
      let nearestIdx = 0;
      let nearestDist = Number.POSITIVE_INFINITY;

      for (let i = 0; i < productList.length; i += 1) {
        const card = mobileSlideRefs.current[i];
        if (!card) continue;
        const cardCenter = card.offsetLeft + card.clientWidth / 2;
        const dist = Math.abs(cardCenter - trackCenter);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIdx = i;
        }
      }

      const target = productList[nearestIdx];
      if (target && target.id !== selectedId) {
        setSelectedId(target.id);
      }
    });
  }, [productList, selectedId]);

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  return (
    <section ref={sectionRef} id="products" className="bg-subtle py-14 sm:py-28 lg:py-40">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-10">
        {/* Section Intro */}
        <div className="max-w-2xl reveal-block">
          <div data-convex className="md:will-change-transform">
            <p className="text-xs sm:text-sm font-medium text-ink-secondary mb-2.5 sm:mb-4">{t('products.label')}</p>
            <h2 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-normal tracking-[-0.025em] leading-[1.16] sm:leading-[1.14] text-ink-primary">
              {t('products.title')}
            </h2>
            <p className="mt-3 sm:mt-4 text-[15px] sm:text-base text-ink-secondary leading-[1.65] sm:leading-[1.7]">
              {t('products.subtitle')}
            </p>
          </div>
        </div>

        {/* Mobile Interactive Horizontal Snap Slide Carousel (Compact, Live-Synced with 5-Layer Isometric Stack) */}
        <div className="mt-6 lg:hidden">
          {/* Compact 5-Layer Isometric Diagram synced live to active slide */}
          <div className="max-w-[230px] mx-auto">
            <ProductArchitectureCanvas
              activeIndex={activeIndex}
              totalLayers={productList.length || 5}
              onSelectLayer={scrollToMobileSlide}
              className="w-full h-[176px] cursor-pointer touch-pan-y select-none"
            />
          </div>

          {/* Slide Track: native 120fps CSS scroll-snap with next-card peek */}
          <div
            ref={mobileTrackRef}
            onScroll={handleMobileTrackScroll}
            className="mt-2 -mx-4 px-4 flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="region"
            aria-roledescription="carousel"
            aria-label={t('products.label')}
          >
            {productList.map((item, idx) => {
              const isSelected = activeIndex === idx;
              const code = `0${idx + 1}`;
              const href = item.url || item.repoUrl || '';
              return (
                <article
                  key={item.id}
                  ref={(el) => {
                    mobileSlideRefs.current[idx] = el;
                  }}
                  onClick={() => {
                    if (!isSelected) scrollToMobileSlide(idx);
                  }}
                  className={`w-[86vw] max-w-[360px] shrink-0 snap-center rounded-lg bg-canvas/80 p-5 flex flex-col justify-between transition-opacity duration-300 ${
                    isSelected ? 'opacity-100' : 'opacity-65'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <span className="font-mono tabular-nums text-ink-secondary">
                        {code} / 0{productList.length}
                      </span>
                      <span className="truncate">
                        {item.status === 'ACTIVE'
                          ? t('products.activeLabel')
                          : t('products.inLabsLabel')}
                      </span>
                    </div>

                    <h3 className="mt-2.5 font-display text-2xl font-normal tracking-[-0.025em] text-ink-primary">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-ink-secondary">{item.role}</p>

                    <p className="mt-3 text-[14px] text-ink-primary/90 leading-[1.6]">
                      {item.summary}
                    </p>
                    <p className="mt-2 text-[13px] text-ink-muted leading-[1.6]">
                      {item.detail}
                    </p>
                  </div>

                  {href && (
                    <div className="mt-4 pt-3 border-t border-hairline">
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-ink-primary"
                      >
                        <span>{t('products.visitLink')}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Slide Navigation Bar: Quick-jump segmented indicators + prev/next buttons */}
          <div className="mt-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5" role="tablist" aria-label={t('products.label')}>
              {productList.map((item, idx) => {
                const isSelected = activeIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`${item.name}`}
                    onClick={() => scrollToMobileSlide(idx)}
                    className="py-2 px-0.5 focus:outline-none"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isSelected ? 'w-6 bg-ink-primary' : 'w-1.5 bg-white/20'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollToMobileSlide(activeIndex - 1)}
                disabled={activeIndex <= 0}
                aria-label="Previous product"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/[0.05] text-ink-secondary active:bg-white/[0.12] disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => scrollToMobileSlide(activeIndex + 1)}
                disabled={activeIndex >= productList.length - 1}
                aria-label="Next product"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/[0.05] text-ink-secondary active:bg-white/[0.12] disabled:opacity-30 transition-colors"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Interactive Master-Detail Editorial Layout (Zero Box Clutter) */}
        <div className="products-stage hidden lg:grid mt-16 grid-cols-12 gap-16 items-start">
          {/* Left: Numbered Architectural Layer Index (01..05) */}
          <div
            data-convex
            className="lg:col-span-5 divide-y divide-hairline border-t border-b border-hairline md:will-change-transform"
          >
            {productList.map((item, idx) => {
              const isSelected = activeItem?.id === item.id;
              const code = `0${idx + 1}`;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  onMouseEnter={() => {
                    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                      setSelectedId(item.id);
                    }
                  }}
                  className={`product-index-reveal relative w-full min-h-[48px] py-3.5 sm:py-5 text-left flex items-baseline justify-between gap-3 sm:gap-4 active:bg-white/[0.03] transition-colors duration-200 ease-architectural ${
                    isSelected ? 'text-ink-primary' : 'text-ink-muted hover:text-ink-secondary'
                  }`}
                >
                  <span
                    className={`inline-flex items-baseline gap-2.5 sm:gap-3.5 transition-transform duration-200 ease-architectural ${
                      isSelected ? 'translate-x-1.5 sm:translate-x-2.5' : ''
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] tabular-nums transition-colors duration-200 ${
                        isSelected ? 'text-ink-primary' : 'text-ink-muted/60'
                      }`}
                    >
                      {code}
                    </span>
                    <span className="font-display text-lg sm:text-2xl font-normal tracking-[-0.02em]">
                      {item.name}
                    </span>
                  </span>
                  <span className="text-xs sm:text-sm text-ink-secondary shrink-0">{item.role}</span>
                </button>
              );
            })}
          </div>

          {/* Right: Editorial Reading Pane + 5-Layer Interactive Isometric Canvas */}
          <div className="product-pane-reveal lg:col-span-7 lg:pl-2 sm:min-h-[320px]">
            <div data-convex className="md:will-change-transform">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-center">
                <div className="md:col-span-7 md:min-h-[260px] flex flex-col justify-center">
                  {activeItem && (
                    <div key={activeItem.id} className="product-panel-enter">
                      <div className="flex items-center gap-2.5 text-xs text-ink-muted mb-3 sm:mb-5">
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

                      <h3 className="font-display text-2xl sm:text-4xl font-normal tracking-[-0.025em] text-ink-primary">
                        {activeItem.name}
                      </h3>

                      <p className="mt-3 sm:mt-4 text-[15px] sm:text-[17px] text-ink-primary/90 leading-[1.62] sm:leading-[1.68]">
                        {activeItem.summary}
                      </p>

                      <p className="mt-2.5 sm:mt-3.5 text-sm sm:text-[15px] text-ink-secondary leading-[1.65] sm:leading-[1.72]">
                        {activeItem.detail}
                      </p>

                      {primaryHref && (
                        <div className="mt-5 sm:mt-7">
                          <a
                            href={primaryHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-ink-primary border-b border-hairline-active pb-1 hover:border-ink-primary transition-colors duration-200"
                          >
                            <span>{t('products.visitLink')}</span>
                            <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="md:col-span-5 max-w-[280px] sm:max-w-none mx-auto w-full">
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
