import { Suspense } from 'react';
import Image from 'next/image';
import LoginForm from '@/app/ui/login-form';
import LanguageSwitcher from '@/app/ui/language-switcher';
import { getDictionary } from '@/app/lib/i18n/server';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const { t } = await getDictionary();

  return (
    <main className="flex min-h-screen flex-col p-6">
      <div className="flex h-20 shrink-0 items-start justify-between rounded-lg bg-blue-500 p-4 md:h-52">
        <div className="self-end">
          <Image
            src="/logo/uia-logo.png"
            width={500}
            height={360}
            className="hidden md:block"
            alt="Banner UIA"
          />
        </div>
        <LanguageSwitcher />
      </div>
      <div className="m-auto w-full py-6 md:w-2/5">
        <Suspense
          fallback={
            <div className="p-6 text-center text-sm text-gray-500">
              {t.login.loadingForm}
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
