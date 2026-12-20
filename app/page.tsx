import { ArrowRightIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import LanguageSwitcher from '@/app/ui/language-switcher';
import { getDictionary } from '@/app/lib/i18n/server';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const { t } = await getDictionary();

  return (
    <main className="flex min-h-screen flex-col p-6">
      <div className="flex h-20 shrink-0 items-start justify-end rounded-lg bg-blue-500 p-4 md:h-52">
        <LanguageSwitcher />
      </div>
      <div className="mt-4 flex grow flex-col gap-4 md:flex-row">
        <div className="flex flex-col justify-center gap-6 rounded-lg bg-gray-50 px-6 py-10 md:w-2/5 md:px-20">
          <p className="text-xl text-gray-800 md:text-3xl md:leading-normal">
            <strong>{t.landing.welcomeStrong}</strong> {t.landing.welcomeBefore}
            <a href="https://nextjs.org/learn/" className="text-blue-500">
              {t.landing.welcomeCourse}
            </a>
            {t.landing.welcomeAfter}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/login"
              className="flex items-center gap-5 self-start rounded-lg bg-blue-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-blue-400 md:text-base"
            >
              <span>{t.landing.login}</span>{' '}
              <ArrowRightIcon className="w-5 md:w-6" />
            </Link>
            <Link
              href="/register"
              className="flex items-center gap-3 self-start rounded-lg border border-blue-500 bg-white px-6 py-3 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 md:text-base"
            >
              <span>{t.landing.register}</span>
            </Link>
          </div>
        </div>
        <div className="flex items-center justify-center p-6 md:w-3/5 md:px-28 md:py-12">
          {/* Add Hero Images Here */}
        </div>
      </div>
    </main>
  );
}
