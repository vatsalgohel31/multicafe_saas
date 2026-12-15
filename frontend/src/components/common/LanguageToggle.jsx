import { Globe } from 'lucide-react';
import { useLocale } from '../../context/LocaleContext.jsx';

export function LanguageToggle({ className = '' }) {
  const { locale, setLocale } = useLocale();

  return (
    <div
      className={`inline-flex items-center rounded-full border border-slate-200/80 bg-white/90 p-0.5 shadow-sm backdrop-blur ${className}`}
      role="group"
      aria-label="Language switcher"
    >
      <Globe className="ml-2 mr-1 h-3.5 w-3.5 text-slate-500 hidden sm:block" />
      <button
        type="button"
        onClick={() => setLocale('sv')}
        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition min-h-[30px] ${
          locale === 'sv'
            ? 'bg-slate-900 text-white shadow-sm'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        SV
      </button>
      <button
        type="button"
        onClick={() => setLocale('en')}
        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition min-h-[30px] ${
          locale === 'en'
            ? 'bg-slate-900 text-white shadow-sm'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        EN
      </button>
    </div>
  );
}
