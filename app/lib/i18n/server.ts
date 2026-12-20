import { cookies } from 'next/headers';
import {
  dictionaries,
  LOCALE_COOKIE_NAME,
  normalizeLocale,
  type Dictionary,
  type Locale,
} from './dictionaries';

export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  return normalizeLocale(raw);
}

export async function getDictionary(): Promise<{
  locale: Locale;
  t: Dictionary;
}> {
  const locale = await getLocale();
  return {
    locale,
    t: dictionaries[locale],
  };
}
