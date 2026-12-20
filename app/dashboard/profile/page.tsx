import Link from 'next/link';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { lusitana } from '@/app/ui/fonts';
import { getDictionary } from '@/app/lib/i18n/server';
import { UserCircleIcon } from '@heroicons/react/24/outline';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const [session, { t }] = await Promise.all([auth(), getDictionary()]);

  if (!session?.user) {
    redirect('/login');
  }

  const user = session.user;

  return (
    <main className="max-w-2xl">
      <h1 className={`${lusitana.className} text-2xl text-gray-900`}>
        {t.profilePage.title}
      </h1>
      <p className="mt-1 text-sm text-gray-500">{t.profilePage.subtitle}</p>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt={user.name ?? 'User'}
              className="h-20 w-20 rounded-full border border-gray-200 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <UserCircleIcon className="h-12 w-12" />
            </div>
          )}
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {user.name ?? 'User'}
            </h2>
            <p className="text-sm text-gray-500">{user.email}</p>
            <span className="mt-2 inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              {t.profilePage.statusActive}
            </span>
          </div>
        </div>

        <div className="mt-6 border-t border-gray-100 pt-5">
          <h3 className="text-sm font-semibold text-gray-800">
            {t.profilePage.accountInfo}
          </h3>
          <dl className="mt-4 divide-y divide-gray-100 text-sm">
            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
              <dt className="font-medium text-gray-500">
                {t.profilePage.fullName}
              </dt>
              <dd className="text-gray-900 sm:col-span-2">
                {user.name ?? '-'}
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
              <dt className="font-medium text-gray-500">
                {t.profilePage.email}
              </dt>
              <dd className="text-gray-900 sm:col-span-2">
                {user.email ?? '-'}
              </dd>
            </div>
            <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3">
              <dt className="font-medium text-gray-500">
                {t.profilePage.status}
              </dt>
              <dd className="text-emerald-700 sm:col-span-2">
                {t.profilePage.statusActive}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-6 flex justify-end">
          <Link
            href="/dashboard"
            className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200"
          >
            {t.profilePage.backToDashboard}
          </Link>
        </div>
      </div>
    </main>
  );
}
