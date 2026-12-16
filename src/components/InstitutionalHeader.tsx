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
    <header className="fixed bottom-0 left-0 right-0 z-40 bg-canvas border-t border-hairline">
      {/* Mobile Upward Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-b border-hairline bg-canvas px-6 py-4 space-y-1">
          {navItems.map((item) => {
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`block w-full py-2 text-left text-sm transition-colors ${
                  isActive
                    ? 'text-ink-primary'
                    : 'text-ink-muted hover:text-ink-primary'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Compact Full-Width Flush Bottom Bar */}
      <div className="max-w-[1200px] mx-auto px-6 sm:px-10 h-12 flex items-center justify-between">
        {/* Compact I2F Mark + Viet Nam */}
        <button
          type="button"
          onClick={() => handleLinkClick('top')}
          className="inline-flex items-center gap-2 hover:opacity-90 transition-opacity focus:outline-none"
          aria-label="I2FLabs Viet Nam"
        >
          <img
            src="/i2f-brand-mark.png"
            alt="I2FLabs Viet Nam"
            className="h-7 w-auto object-contain"
          />
          <span className="font-display text-sm font-normal tracking-[0.01em] leading-none translate-y-[1px] text-ink-secondary">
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
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleLanguage}
            onMouseEnter={warmOtherLanguage}
            onFocus={warmOtherLanguage}
            className="text-xs font-medium text-ink-muted hover:text-ink-primary transition-colors duration-200"
            aria-label={t('lang.switch')}
          >
            <span className={currentLang === 'vi' ? 'text-ink-primary' : 'text-ink-muted'}>VI</span>
            <span className="mx-1.5 opacity-40">/</span>
            <span className={currentLang === 'en' ? 'text-ink-primary' : 'text-ink-muted'}>EN</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden h-7 w-7 flex items-center justify-center text-ink-secondary hover:text-ink-primary"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
