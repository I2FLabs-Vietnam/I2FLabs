import i18n, { type BackendModule, type ReadCallback } from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { loadLocaleBundle, prewarmLocale, type SupportedLang } from '../utils/hfoldClient';

const STORAGE_KEY = 'i2f-lang';

function syncDocumentLang(lng: string) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lng === 'en' ? 'en' : 'vi';
  }
}

export function detectInitialLanguage(): SupportedLang {
  if (typeof window === 'undefined') return 'vi';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored?.startsWith('en')) return 'en';
    if (stored?.startsWith('vi')) return 'vi';
  } catch {
    // localStorage unavailable
  }
  const navLang = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  return navLang.toLowerCase().startsWith('en') ? 'en' : 'vi';
}

const hyperFoldBackend: BackendModule = {
  type: 'backend',
  init() {},
  read(language: string, _namespace: string, callback: ReadCallback) {
    const target: SupportedLang = language.startsWith('en') ? 'en' : 'vi';
    loadLocaleBundle(target)
      .then((bundle) => callback(null, bundle))
      .catch((err) => callback(err as Error, false));
  },
};

let initPromise: Promise<typeof i18n> | null = null;

export function initI18n(): Promise<typeof i18n> {
  if (initPromise) return initPromise;

  const initialLang = detectInitialLanguage();
  syncDocumentLang(initialLang);

  i18n.on('languageChanged', (lng) => {
    syncDocumentLang(lng);
  });

  initPromise = i18n
    .use(LanguageDetector)
    .use(hyperFoldBackend)
    .use(initReactI18next)
    .init({
      fallbackLng: 'vi',
      supportedLngs: ['vi', 'en'],
      load: 'languageOnly',
      nonExplicitSupportedLngs: true,
      interpolation: { escapeValue: false },
      react: { useSuspense: false },
      detection: {
        order: ['localStorage', 'navigator', 'htmlTag'],
        caches: ['localStorage'],
        lookupLocalStorage: STORAGE_KEY,
      },
    })
    .then(() => i18n);

  return initPromise;
}

export function prewarmSecondaryLocale(): void {
  if (typeof window === 'undefined') return;
  const active: SupportedLang = (i18n.language || detectInitialLanguage()).startsWith('en')
    ? 'en'
    : 'vi';
  const secondary: SupportedLang = active === 'vi' ? 'en' : 'vi';
  prewarmLocale(secondary);
}

export { STORAGE_KEY };
export default i18n;
