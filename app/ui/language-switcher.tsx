'use client';

import clsx from 'clsx';
import { useLanguage } from '@/app/ui/language-provider';
import type { Locale } from '@/app/lib/i18n/dictionaries';

const COUNTRY_OPTIONS: Array<{
  locale: Locale;
  flagSrc: string;
  label: string;
  shortCode: string;
}> = [
  {
    locale: 'id',
    flagSrc: '/countries/id.svg',
    label: 'Bahasa Indonesia',
    shortCode: 'ID',
  },
  {
    locale: 'en',
    flagSrc: '/countries/en.svg',
    label: 'English',
    shortCode: 'EN',
  },
];

export default function LanguageSwitcher() {
  const { locale, changeLocale, isPending } = useLanguage();

  return (
    <div
      className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1"
      role="group"
      aria-label="Language switcher"
    >
      {COUNTRY_OPTIONS.map((item) => {
        const isActive = locale === item.locale;
        return (
          <button
            key={item.locale}
            type="button"
            disabled={isPending}
            onClick={() => changeLocale(item.locale)}
            title={item.label}
            aria-label={item.label}
            aria-pressed={isActive}
            className={clsx(
              'flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold transition-all',
              isActive
                ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-500'
                : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800',
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.flagSrc}
              alt={item.label}
              width={22}
              height={15}
              className="h-[15px] w-[22px] rounded-[2px] object-cover"
            />
            <span className="hidden sm:inline">{item.shortCode}</span>
          </button>
        );
      })}
    </div>
  );
}
