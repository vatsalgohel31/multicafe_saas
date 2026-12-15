import { createContext, useContext, useMemo, useState } from 'react';
import { translations } from '../i18n/translations.js';

const LocaleContext = createContext(null);

export function LocaleProvider({ children }) {
  const [locale, setLocaleState] = useState(() => {
    try {
      const saved = localStorage.getItem('fika_locale');
      return saved === 'sv' ? 'sv' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLocale = (next) => {
    const val = next === 'sv' ? 'sv' : 'en';
    setLocaleState(val);
    try {
      localStorage.setItem('fika_locale', val);
    } catch {
      // Ignore storage failures
    }
  };

  const value = useMemo(() => {
    const t = translations[locale] || translations.en;
    return { locale, setLocale, t };
  }, [locale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return ctx;
}
