import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import './globals.css';
import { I18nProvider } from './lib/i18n';
import SiteShell from './components/SiteShell';
import { ProductCacheProvider } from './components/ProductCacheProvider';

export const metadata: Metadata = {
  title: 'NORTHFORM — Men’s Goods',
  description: 'A considered wardrobe for modern men. Une sélection de vêtements masculins.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const initialLocale = cookieStore.get('market-locale')?.value === 'ar' ? 'ar' : 'fr';
  return <html lang={initialLocale} dir={initialLocale === 'ar' ? 'rtl' : 'ltr'}>
    <body>
      <I18nProvider initialLocale={initialLocale}><ProductCacheProvider><SiteShell>{children}</SiteShell></ProductCacheProvider></I18nProvider>
    </body>
  </html>;
}
