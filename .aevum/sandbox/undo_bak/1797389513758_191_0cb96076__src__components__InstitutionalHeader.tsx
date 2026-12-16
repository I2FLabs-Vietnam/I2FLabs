import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu, X } from 'lucide-react';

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

  return (
    <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)]">
      {/* Mobile Upward Menu */}
      {mobileOpen && (
        <div className="md:hidden mb-2.5 p-2 rounded-2xl bg-surface/95 border border-hairline-active shadow-[0_16px_40px_rgba(0,0,0,0.55)] min-w-[210px]">
          <div className="flex flex-col gap-0.5">
            {navItems.map((item) => {
              const isActive = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLinkClick(item.id)}
                  className={`w-full px-3 py-2 rounded-xl text-left text-[13px] transition-colors ${
                    isActive
                      ? 'bg-elevated text-ink-primary font-medium'
                      : 'text-ink-secondary hover:text-ink-primary hover:bg-elevated/50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Floating Bottom Navigation Pill */}
      <header className="h-11 px-2.5 sm:px-3 rounded-full bg-surface/95 border border-hairline-active shadow-[0_14px_36px_rgba(0,0,0,0.5)] flex items-center gap-1.5 sm:gap-2">
        {/* Compact I2F Brand Button */}
        <button
          type="button"
          onClick={() => handleLinkClick('top')}
          className="inline-flex items-center gap-1.5 pl-1 pr-1.5 py-1 rounded-full hover:opacity-85 transition-opacity focus:outline-none shrink-0"
          aria-label="I2FLabs Viet Nam"
        >
          <img
            src="/i2f-brand-mark.png"
            alt="I2FLabs Viet Nam"
            className="h-6 w-auto object-contain"
          />
          <span className="hidden sm:inline font-display text-[12px] font-normal tracking-[0.01em] leading-none translate-y-[1px] text-ink-secondary">
            Viet Nam
          </span>
        </button>

        <span className="w-px h-4 bg-white/10 shrink-0" aria-hidden="true" />

        {/* Desktop Compact Nav Links */}
        <nav className="hidden md:flex items-center gap-0.5" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`px-2.5 py-1.5 rounded-full text-[12.5px] leading-none whitespace-nowrap transition-colors duration-200 ${
                  isActive
                    ? 'bg-elevated text-ink-primary font-medium'
                    : 'text-ink-secondary hover:text-ink-primary hover:bg-elevated/45'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <span className="hidden md:block w-px h-4 bg-white/10 shrink-0" aria-hidden="true" />

        {/* Language Toggle */}
        <button
          type="button"
          onClick={toggleLanguage}
          className="px-2 py-1.5 rounded-full text-[11px] leading-none text-ink-muted hover:text-ink-primary hover:bg-elevated/45 transition-colors duration-200 shrink-0"
          aria-label={t('lang.switch')}
        >
          <span className={currentLang === 'vi' ? 'text-ink-primary font-medium' : ''}>VI</span>
          <span className="mx-1 opacity-40">/</span>
          <span className={currentLang === 'en' ? 'text-ink-primary font-medium' : ''}>EN</span>
        </button>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden h-7 w-7 rounded-full flex items-center justify-center text-ink-secondary hover:text-ink-primary hover:bg-elevated/60 transition-colors"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? (
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
          ) : (
            <Menu className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
        </button>
      </header>
    </div>
  );
}
