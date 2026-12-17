import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu, X } from 'lucide-react';
import { prewarmLocale } from '../utils/hfoldClient';

interface InstitutionalHeaderProps {
  onNavigate: (sectionId: string) => void;
}

const SECTION_IDS = ['who-we-are', 'mission', 'products', 'algorithms', 'roadmap', 'collaborate'];

export default function InstitutionalHeader({ onNavigate }: InstitutionalHeaderProps) {
  const { t, i18n } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>('');

  const currentLang = i18n.language?.startsWith('en') ? 'en' : 'vi';

  const navItems = [
    { id: 'who-we-are', label: t('nav.whoWeAre') },
    { id: 'mission', label: t('nav.mission') },
    { id: 'products', label: t('nav.products') },
    { id: 'algorithms', label: t('nav.algorithms') },
    { id: 'roadmap', label: t('nav.roadmap') },
    { id: 'collaborate', label: t('nav.contact') },
  ];

  // Track active section passively via IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-40% 0px -45% 0px', threshold: 0 }
    );

    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    const onTopReset = () => {
      if (window.scrollY < window.innerHeight * 0.4) {
        setActiveId('');
      }
    };
    window.addEventListener('scroll', onTopReset, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onTopReset);
    };
  }, []);

  // Close mobile sheet on Escape key
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  const toggleLanguage = () => {
    void i18n.changeLanguage(currentLang === 'vi' ? 'en' : 'vi');
  };

  const warmOtherLanguage = () => {
    prewarmLocale(currentLang === 'vi' ? 'en' : 'vi');
  };

  return (
    <>
      {/* Smooth Apple-style Dimmed Frosted Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
        className={`md:hidden fixed inset-0 z-30 bg-black/55 backdrop-blur-[4px] transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <header
        className={`fixed bottom-0 left-0 right-0 z-40 bg-canvas/92 backdrop-blur-2xl border-t transition-[border-radius,border-color,box-shadow] duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)] md:rounded-none md:border-hairline md:shadow-none ${
          mobileOpen
            ? 'rounded-t-[24px] border-white/[0.12] shadow-[0_-18px_48px_rgba(0,0,0,0.55)]'
            : 'rounded-t-none border-hairline shadow-none'
        }`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {/* Mobile Upward Apple-style Sheet Drawer (smooth spring-curve expand + staggered links) */}
        <div
          aria-hidden={!mobileOpen}
          className={`md:hidden grid transition-[grid-template-rows,opacity] duration-[380ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${
            mobileOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
          }`}
        >
          <div className="overflow-hidden">
            <nav
              aria-label="Mobile Navigation"
              className="border-b border-white/[0.07] px-3.5 pt-2.5 pb-2.5"
            >
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-white/20" aria-hidden="true" />
              <div className="space-y-0.5">
                {navItems.map((item, idx) => {
                  const isActive = activeId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => handleLinkClick(item.id)}
                      style={{
                        transitionDelay: mobileOpen ? `${40 + idx * 28}ms` : '0ms',
                      }}
                      className={`flex w-full min-h-[44px] items-center justify-between px-3 text-left text-[15px] rounded-xl transition-[opacity,transform,background-color,color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.985] ${
                        mobileOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                      } ${
                        isActive
                          ? 'bg-white/[0.06] text-ink-primary font-medium'
                          : 'text-ink-secondary hover:text-ink-primary active:bg-white/[0.05]'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isActive && (
                        <span className="h-1.5 w-1.5 rounded-full bg-ink-primary" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </nav>
          </div>
        </div>

        {/* Compact Full-Width Flush Bottom Bar */}
        <div className="max-w-[1200px] mx-auto px-4 sm:px-10 h-[52px] sm:h-12 flex items-center justify-between">
          {/* Compact I2F Mark + Viet Nam */}
          <button
            type="button"
            onClick={() => handleLinkClick('top')}
            className="inline-flex min-h-[44px] items-center gap-2 hover:opacity-90 active:opacity-75 transition-opacity focus:outline-none"
            aria-label="I2FLabs Viet Nam"
          >
            <img
              src="/i2f-brand-mark.png"
              alt="I2FLabs Viet Nam"
              className="h-6 sm:h-7 w-auto object-contain"
            />
            <span className="font-display text-[13px] sm:text-sm font-normal tracking-[0.01em] leading-none translate-y-[1px] text-ink-secondary">
              Viet Nam
            </span>
          </button>

        {/* Desktop Compact Nav Links (constant font-normal -> zero layout shift) */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`relative h-12 inline-flex items-center text-[13px] font-normal transition-colors duration-200 ${
                  isActive
                    ? 'text-ink-primary'
                    : 'text-ink-muted hover:text-ink-primary'
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute top-0 left-0 right-0 h-[1.5px] bg-ink-primary transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Language Toggle & Mobile Menu Trigger */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={toggleLanguage}
            onMouseEnter={warmOtherLanguage}
            onFocus={warmOtherLanguage}
            className="min-h-[44px] px-2 inline-flex items-center text-xs font-medium text-ink-muted hover:text-ink-primary active:opacity-75 transition-colors duration-200"
            aria-label={t('lang.switch')}
          >
            <span className={currentLang === 'vi' ? 'text-ink-primary' : 'text-ink-muted'}>VI</span>
            <span className="mx-1.5 opacity-40">/</span>
            <span className={currentLang === 'en' ? 'text-ink-primary' : 'text-ink-muted'}>EN</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden relative h-11 w-11 -mr-1.5 flex items-center justify-center rounded-xl text-ink-secondary hover:text-ink-primary active:bg-white/[0.06] transition-colors"
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
          >
            <Menu
              className={`absolute w-5 h-5 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                mobileOpen ? 'opacity-0 rotate-90 scale-75' : 'opacity-100 rotate-0 scale-100'
              }`}
              strokeWidth={1.5}
            />
            <X
              className={`absolute w-5 h-5 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                mobileOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-75'
              }`}
              strokeWidth={1.5}
            />
          </button>
        </div>
      </div>
      </header>
    </>
  );
}
