import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { lusitana } from '@/app/ui/fonts';
import { getDictionary } from '@/app/lib/i18n/server';
import LanguageSwitcher from '@/app/ui/language-switcher';
import { logout } from '@/app/lib/actions';
import { ArrowRightOnRectangleIcon } from '@heroicons/react/24/outline';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const [session, { locale, t }] = await Promise.all([auth(), getDictionary()]);

  if (!session?.user) {
    redirect('/login');
  }

  return (
    <main className="max-w-2xl space-y-6">
      <div>
        <h1 className={`${lusitana.className} text-2xl text-gray-900`}>
          {t.settingsPage.title}
        </h1>
        <p className="mt-1 text-sm text-gray-500">{t.settingsPage.subtitle}</p>
      </div>

      {/* Language Settings */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-gray-900">
          {t.settingsPage.languageTitle}
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {t.settingsPage.languageDesc}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 p-4">
          <div className="text-sm text-gray-700">
            {t.settingsPage.currentLanguage}{' '}
            <strong className="font-semibold text-gray-900">
              {locale === 'id' ? t.common.indonesia : t.common.english}
            </strong>
          </div>
          <LanguageSwitcher />
        </div>
      </section>

      {/* Account Session */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-gray-900">
          {t.settingsPage.accountTitle}
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          {t.settingsPage.accountDesc}
        </p>
        <form action={logout} className="mt-4">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-500"
          >
            <ArrowRightOnRectangleIcon className="h-4 w-4" />
            <span>{t.accountMenu.logout}</span>
          </button>
        </form>
      </section>
    </main>
  );
}
