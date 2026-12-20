'use client';

import { lusitana } from '@/app/ui/fonts';
import {
  UserIcon,
  AtSymbolIcon,
  KeyIcon,
  PhotoIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import { ArrowRightIcon } from '@heroicons/react/20/solid';
import { Button } from './button';
import { useActionState, useEffect, useState } from 'react';
import { register, type RegisterState } from '@/app/lib/actions';
import Link from 'next/link';
import { useLanguage } from '@/app/ui/language-provider';

const initialState: RegisterState = { message: null, errors: {} };

export default function RegisterForm() {
  const { t } = useLanguage();
  const [state, formAction, isPending] = useActionState(register, initialState);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFileInfo, setPhotoFileInfo] = useState<string | null>(null);
  const [photoClientError, setPhotoClientError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setPhotoClientError(null);

    if (!file) {
      setPhotoPreview(null);
      setPhotoFileInfo(null);
      return;
    }

    if (!file.type.startsWith('image/')) {
      setPhotoClientError(t.register.invalidImage);
      setPhotoPreview(null);
      setPhotoFileInfo(null);
      event.target.value = '';
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);
    const sizeKB = (file.size / 1024).toFixed(1);
    setPhotoFileInfo(`${file.name} (${sizeKB} KB)`);
  }

  return (
    <form action={formAction} className="space-y-3">
      <div className="flex-1 rounded-lg bg-gray-50 px-6 pb-6 pt-8">
        <h1 className={`${lusitana.className} mb-3 text-2xl`}>
          {t.register.title}
        </h1>
        <div className="w-full">
          <div>
            <label
              className="mb-3 mt-5 block text-xs font-medium text-gray-900"
              htmlFor="name"
            >
              {t.register.fullName}
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-gray-200 py-[9px] pl-10 text-sm outline-2 placeholder:text-gray-500"
                id="name"
                type="text"
                name="name"
                placeholder={t.register.fullNamePlaceholder}
                required
                minLength={2}
                aria-describedby="name-error"
              />
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
            </div>
            <div id="name-error" aria-live="polite" aria-atomic="true">
              {state.errors?.name?.map((error) => (
                <p className="mt-1 text-xs text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <label
              className="mb-3 mt-5 block text-xs font-medium text-gray-900"
              htmlFor="email"
            >
              {t.register.email}
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-gray-200 py-[9px] pl-10 text-sm outline-2 placeholder:text-gray-500"
                id="email"
                type="email"
                name="email"
                placeholder={t.register.emailPlaceholder}
                required
                aria-describedby="email-error"
              />
              <AtSymbolIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
            </div>
            <div id="email-error" aria-live="polite" aria-atomic="true">
              {state.errors?.email?.map((error) => (
                <p className="mt-1 text-xs text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <label
              className="mb-3 mt-5 block text-xs font-medium text-gray-900"
              htmlFor="password"
            >
              {t.register.password}
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-gray-200 py-[9px] pl-10 text-sm outline-2 placeholder:text-gray-500"
                id="password"
                type="password"
                name="password"
                placeholder={t.register.passwordPlaceholder}
                required
                minLength={6}
                aria-describedby="password-error"
              />
              <KeyIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
            </div>
            <div id="password-error" aria-live="polite" aria-atomic="true">
              {state.errors?.password?.map((error) => (
                <p className="mt-1 text-xs text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <label
              className="mb-3 mt-5 block text-xs font-medium text-gray-900"
              htmlFor="confirmPassword"
            >
              {t.register.confirmPassword}
            </label>
            <div className="relative">
              <input
                className="peer block w-full rounded-md border border-gray-200 py-[9px] pl-10 text-sm outline-2 placeholder:text-gray-500"
                id="confirmPassword"
                type="password"
                name="confirmPassword"
                placeholder={t.register.confirmPasswordPlaceholder}
                required
                minLength={6}
                aria-describedby="confirm-password-error"
              />
              <KeyIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
            </div>
            <div
              id="confirm-password-error"
              aria-live="polite"
              aria-atomic="true"
            >
              {state.errors?.confirmPassword?.map((error) => (
                <p className="mt-1 text-xs text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>

          {/* Photo Profile */}
          <div className="mt-4">
            <label
              className="mb-2 mt-5 block text-xs font-medium text-gray-900"
              htmlFor="photo"
            >
              {t.register.photoProfile}
            </label>
            <div className="flex items-center gap-3 rounded-md border border-gray-200 bg-white p-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-100">
                {photoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoPreview}
                    alt="Preview photo profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <PhotoIcon className="h-6 w-6 text-gray-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <input
                  id="photo"
                  name="photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  onChange={handlePhotoChange}
                  className="block w-full text-xs text-gray-700 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-blue-700 hover:file:bg-blue-100"
                  aria-describedby="photo-error"
                />
                <p className="mt-1 text-[11px] text-gray-500">
                  {t.register.photoHint}
                </p>
                {photoFileInfo && (
                  <p className="mt-0.5 truncate text-[11px] font-medium text-blue-600">
                    {photoFileInfo}
                  </p>
                )}
              </div>
            </div>
            <div id="photo-error" aria-live="polite" aria-atomic="true">
              {photoClientError && (
                <p className="mt-1 text-xs text-red-500">{photoClientError}</p>
              )}
              {state.errors?.photo?.map((error) => (
                <p className="mt-1 text-xs text-red-500" key={error}>
                  {error}
                </p>
              ))}
            </div>
          </div>
        </div>

        <Button
          className="mt-6 w-full"
          aria-disabled={isPending}
          disabled={isPending}
        >
          {isPending ? t.register.submitting : t.register.submit}{' '}
          <ArrowRightIcon className="ml-auto h-5 w-5 text-gray-50" />
        </Button>

        <div
          className="flex min-h-8 items-end space-x-1 pt-2"
          aria-live="polite"
          aria-atomic="true"
        >
          {state.message && (
            <>
              <ExclamationCircleIcon className="h-5 w-5 shrink-0 text-red-500" />
              <p className="text-sm text-red-500">{state.message}</p>
            </>
          )}
        </div>

        <p className="mt-4 text-center text-sm text-gray-600">
          {t.register.hasAccount}{' '}
          <Link
            href="/login"
            className="font-medium text-blue-600 hover:underline"
          >
            {t.register.loginHere}
          </Link>
        </p>
      </div>
    </form>
  );
}
