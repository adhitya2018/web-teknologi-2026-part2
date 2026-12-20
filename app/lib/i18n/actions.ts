'use server';

import { cookies } from 'next/headers';
import {
  LOCALE_COOKIE_NAME,
  normalizeLocale,
  type Locale,
} from './dictionaries';

export async function setLocaleAction(locale: Locale) {
  const safeLocale = normalizeLocale(locale);
  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE_NAME, safeLocale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
}
