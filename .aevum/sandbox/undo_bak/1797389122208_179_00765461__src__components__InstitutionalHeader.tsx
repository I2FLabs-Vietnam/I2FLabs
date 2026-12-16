import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Menu, X } from 'lucide-react';

interface InstitutionalHeaderProps {
  onNavigate: (sectionId: string) => void;
}

export default function InstitutionalHeader({ onNavigate }: InstitutionalHeaderProps) {
  const { t, i18n } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentLang = i18n.language?.startsWith('en') ? 'en' : 'vi';

  const navItems = [
    { id: 'who-we-are', label: t('nav.whoWeAre') },
    { id: 'mission', label: t('nav.mission') },
    { id: 'products', label: t('nav.products') },
    { id: 'algorithms', label: t('nav.algorithms') },
    { id: 'roadmap', label: t('nav.roadmap') },
    { id: 'collaborate', label: t('nav.contact') },
  ];

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  const toggleLanguage = () => {
    void i18n.changeLanguage(currentLang === 'vi' ? 'en' : 'vi');
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-canvas/95 border-b border-hairline">
      <div className="max-w-[1200px] mx-auto px-6 sm:px-10 h-16 flex items-center justify-between">
        {/* Wordmark + Full Transparent I2F Logo Mark */}
        <button
          type="button"
          onClick={() => handleLinkClick('top')}
          className="inline-flex items-center gap-3 hover:opacity-90 transition-opacity focus:outline-none"
        >
          <img
            src="/i2f-brand-mark.png"
            alt="I2F Labs Vietnam"
            className="h-9 sm:h-10 w-auto object-contain"
          />
          <span className="font-display text-base sm:text-[17px] tracking-[-0.02em] text-ink-primary">
            <span className="font-medium">I2F Labs</span>{' '}
            <span className="font-light text-ink-secondary">Vietnam</span>
          </span>
        </button>

        {/* Clean Human Navigation */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className="text-sm text-ink-secondary hover:text-ink-primary transition-colors duration-200"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Language Toggle & Mobile Menu */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggleLanguage}
            className="text-xs text-ink-muted hover:text-ink-primary transition-colors duration-200"
            aria-label={t('lang.switch')}
          >
            <span className={currentLang === 'vi' ? 'text-ink-primary font-medium' : ''}>VI</span>
            <span className="mx-1.5 opacity-40">/</span>
            <span className={currentLang === 'en' ? 'text-ink-primary font-medium' : ''}>EN</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden h-8 w-8 flex items-center justify-center text-ink-secondary hover:text-ink-primary"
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

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-hairline bg-canvas/95 px-6 py-5 space-y-3">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className="block w-full py-1.5 text-left text-sm text-ink-secondary hover:text-ink-primary"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
