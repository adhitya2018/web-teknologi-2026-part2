'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useTransition,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  dictionaries,
  type Dictionary,
  type Locale,
} from '@/app/lib/i18n/dictionaries';
import { setLocaleAction } from '@/app/lib/i18n/actions';

type LanguageContextValue = {
  locale: Locale;
  t: Dictionary;
  changeLocale: (nextLocale: Locale) => void;
  isPending: boolean;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setLocale(initialLocale);
  }, [initialLocale]);

  function changeLocale(nextLocale: Locale) {
    if (nextLocale === locale) return;
    setLocale(nextLocale);
    startTransition(async () => {
      await setLocaleAction(nextLocale);
      router.refresh();
    });
  }

  return (
    <LanguageContext.Provider
      value={{
        locale,
        t: dictionaries[locale],
        changeLocale,
        isPending,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
