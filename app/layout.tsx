import '@/app/ui/global.css';
import { inter } from '@/app/ui/fonts';
import { getLocale } from '@/app/lib/i18n/server';
import { LanguageProvider } from '@/app/ui/language-provider';

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();

  return (
    <html lang={locale}>
      <body className={`${inter.className} antialiased`}>
        <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
